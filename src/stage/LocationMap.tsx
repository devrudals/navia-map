import { Map as MapLibreMap, type GeoJSONSource } from 'maplibre-gl';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  METERS_PER_MIN,
  ORIENT_MS,
  ORIENT_START_OFFSET,
  ROUTE_BOUNDS,
  ROUTE_COORDS,
  ROUTE_DEST_NAME,
  ROUTE_ORIGIN_NAME,
  ROUTE_TOTAL,
  headingAt,
  offsetPoint,
  pathUntil,
  pointAt,
  segmentRange,
  type LngLat,
} from '../app/route';
import { buildNabiaStyle, getCssToken } from '../components/OpenMap';

/**
 * 무대 왼쪽 '길 위 · 지금 위치': 걷는 사람이 실제 경로 위 어디쯤이고 어느 쪽을 보고 있는지.
 * - 경로·거리는 route.json(Valhalla · OSM 보행 경로) 그대로.
 * - 사람 점 앞의 부채꼴 = 지금 보고 있는 방향. 안내 시작 때 방향 맞추기와 같이 돈다.
 * - 길을 벗어나면(이탈) 점이 경로 밖으로 나갔다가, 다시 안내를 받으면 돌아온다.
 * - 지도 타일(OpenFreeMap)을 못 받으면 같은 경로를 그린 그림으로 대신한다.
 */

export type WalkPhase =
  | { kind: 'hold' }
  | { kind: 'orienting' }
  | { kind: 'guiding'; step: number }
  | { kind: 'offroute'; step: number }
  | { kind: 'arrived' };

interface WalkerPose {
  dist: number;
  offset: number;
  heading: number;
}

const OFFROUTE_METERS = 45;

function startPose(): WalkerPose {
  return { dist: 0, offset: 0, heading: headingAt(0) + ORIENT_START_OFFSET };
}

function poseLngLat(p: WalkerPose): LngLat {
  const base = pointAt(p.dist);
  if (p.offset < 0.5) return base;
  return offsetPoint(base, headingAt(p.dist) + 90, p.offset);
}

function cone(p: LngLat, heading: number): LngLat[] {
  return [p, offsetPoint(p, heading - 26, 85), offsetPoint(p, heading + 26, 85), p];
}

/** 걷기 연출: 한 구간을 segSeconds 동안 걷고, 다음 안내 전까지 구간 끝 앞에서 기다린다. */
function useWalker(phase: WalkPhase, resetKey: number, segSeconds: number): WalkerPose {
  const [pose, setPose] = useState<WalkerPose>(startPose);
  const ref = useRef(pose);
  const phaseRef = useRef(phase);
  const orientStart = useRef<number | null>(null);
  phaseRef.current = phase;

  useEffect(() => {
    ref.current = startPose();
    orientStart.current = null;
    setPose(ref.current);
  }, [resetKey]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const ph = phaseRef.current;
      let { dist, offset, heading } = ref.current;

      if (ph.kind === 'orienting') {
        if (orientStart.current === null) orientStart.current = now;
        const u = Math.min(1, (now - orientStart.current) / ORIENT_MS);
        const eased = 1 - (1 - u) ** 3;
        dist = 0;
        offset = 0;
        heading = headingAt(0) + ORIENT_START_OFFSET * (1 - eased);
      } else {
        orientStart.current = null;
      }

      if (ph.kind === 'guiding' || ph.kind === 'offroute') {
        const [start, end] = segmentRange(ph.step);
        const target = start + (end - start) * 0.94;
        if (ph.kind === 'offroute') {
          offset = Math.min(OFFROUTE_METERS, offset + 18 * dt);
          heading = headingAt(dist) + 90;
        } else if (offset > 0.5) {
          offset = Math.max(0, offset - 22 * dt);
          heading = headingAt(dist) - 90;
        } else {
          offset = 0;
          if (dist < start - 1)
            dist = Math.min(start, dist + Math.max(120, (start - dist) * 2) * dt);
          else if (dist < target) dist = Math.min(target, dist + ((end - start) / segSeconds) * dt);
          heading = headingAt(dist);
        }
      } else if (ph.kind === 'arrived') {
        offset = 0;
        dist = Math.min(ROUTE_TOTAL, dist + Math.max(120, (ROUTE_TOTAL - dist) * 1.5) * dt);
        heading = headingAt(Math.min(dist, ROUTE_TOTAL - 2));
      }

      const prev = ref.current;
      if (
        Math.abs(dist - prev.dist) > 0.05 ||
        Math.abs(offset - prev.offset) > 0.05 ||
        Math.abs(heading - prev.heading) > 0.1
      ) {
        ref.current = { dist, offset, heading };
        setPose(ref.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return pose;
}

export interface LocationMapProps {
  phase: WalkPhase;
  /** 바뀌면 사람을 출발점(마두역)으로 되돌린다 — 처음부터·새 안내 시작 */
  resetKey: number;
  /** 경로 자료가 있는 목적지인지 (지금은 고양아람누리만) */
  hasRoute: boolean;
  segSeconds?: number;
}

export function LocationMap({ phase, resetKey, hasRoute, segSeconds = 6.5 }: LocationMapProps) {
  const pose = useWalker(hasRoute ? phase : { kind: 'hold' }, resetKey, segSeconds);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return undefined;
    let cancelled = false;
    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container: containerRef.current,
        style: buildNabiaStyle(),
        interactive: false,
        attributionControl: false,
        bounds: ROUTE_BOUNDS,
        fitBoundsOptions: { padding: 56 },
      });
    } catch {
      setFallback(true);
      return undefined;
    }
    mapRef.current = map;
    let ready = false;
    const timeout = window.setTimeout(() => {
      if (!cancelled && !ready) setFallback(true);
    }, 6000);
    map.on('error', () => {
      if (!cancelled && !ready) setFallback(true);
    });
    map.on('load', () => {
      if (cancelled) return;
      ready = true;
      window.clearTimeout(timeout);
      const text = getCssToken('--text');
      const card = getCssToken('--card');
      map.addSource('route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: ROUTE_COORDS },
        },
      });
      map.addSource('walked', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: [ROUTE_COORDS[0], ROUTE_COORDS[0]] },
        },
      });
      map.addSource('me', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'Point', coordinates: ROUTE_COORDS[0] },
        },
      });
      map.addSource('cone', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'Polygon', coordinates: [cone(ROUTE_COORDS[0], 0)] },
        },
      });
      map.addSource('ends', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { label: ROUTE_ORIGIN_NAME },
              geometry: { type: 'Point', coordinates: ROUTE_COORDS[0] },
            },
            {
              type: 'Feature',
              properties: { label: ROUTE_DEST_NAME },
              geometry: { type: 'Point', coordinates: ROUTE_COORDS[ROUTE_COORDS.length - 1] },
            },
          ],
        },
      });
      map.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': getCssToken('--mint-strong'),
          'line-width': 7,
          'line-opacity': 0.55,
        },
      });
      map.addLayer({
        id: 'walked',
        type: 'line',
        source: 'walked',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': text, 'line-width': 7 },
      });
      map.addLayer({
        id: 'cone',
        type: 'fill',
        source: 'cone',
        paint: { 'fill-color': getCssToken('--orange'), 'fill-opacity': 0.28 },
      });
      map.addLayer({
        id: 'ends-dot',
        type: 'circle',
        source: 'ends',
        paint: {
          'circle-radius': 6,
          'circle-color': card,
          'circle-stroke-color': text,
          'circle-stroke-width': 3,
        },
      });
      map.addLayer({
        id: 'ends-label',
        type: 'symbol',
        source: 'ends',
        layout: {
          'text-font': ['Noto Sans Bold'],
          'text-field': ['get', 'label'],
          'text-size': 14,
          'text-offset': [0, -1.4],
          'text-allow-overlap': true,
        },
        paint: { 'text-color': text, 'text-halo-color': card, 'text-halo-width': 2 },
      });
      map.addLayer({
        id: 'me-dot',
        type: 'circle',
        source: 'me',
        paint: {
          'circle-radius': 9,
          'circle-color': getCssToken('--orange'),
          'circle-stroke-color': card,
          'circle-stroke-width': 3,
        },
      });
      setLoaded(true);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const me = poseLngLat(pose);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    (map.getSource('walked') as GeoJSONSource | undefined)?.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: pathUntil(pose.dist) },
    });
    (map.getSource('me') as GeoJSONSource | undefined)?.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: me },
    });
    (map.getSource('cone') as GeoJSONSource | undefined)?.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: [cone(me, pose.heading)] },
    });
  }, [loaded, me, pose]);

  const remaining = Math.max(0, ROUTE_TOTAL - pose.dist);
  let status: string;
  if (!hasRoute) status = '이 목적지의 경로 자료는 아직 없어요 · 지도는 고양아람누리 기준';
  else if (phase.kind === 'orienting') status = '출발 전 · 가야 할 쪽으로 몸을 돌리는 중';
  else if (phase.kind === 'offroute') status = '경로를 벗어났어요 · 다시 안내하는 중';
  else if (pose.dist < 1) status = `지금 ${ROUTE_ORIGIN_NAME} 앞 · 출발 전`;
  else if (remaining < 15) status = `${ROUTE_DEST_NAME} 도착`;
  else
    status = `남은 길 약 ${Math.round(remaining / 10) * 10}m · 걸어서 약 ${Math.max(
      1,
      Math.ceil(remaining / METERS_PER_MIN),
    )}분`;

  return (
    <div className="location-map">
      <div className="location-map__canvas" ref={containerRef} hidden={fallback} />
      {fallback ? <RouteSketch pose={pose} /> : null}
      <p className="location-map__status">{status}</p>
      <p className="location-map__source">
        주황 부채꼴 = 지금 보고 있는 방향 · 경로: OpenStreetMap 보행 경로(Valhalla) · 지도 ©
        OpenFreeMap · OSM
      </p>
    </div>
  );
}

/** 지도 타일 없이 같은 경로를 그린 그림 */
function RouteSketch({ pose }: { pose: WalkerPose }) {
  const W = 420;
  const H = 560;
  const pad = 48;
  const proj = useMemo(() => {
    const [minLon, minLat, maxLon, maxLat] = ROUTE_BOUNDS;
    const kx = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180));
    const spanX = (maxLon - minLon) * kx;
    const spanY = maxLat - minLat;
    const s = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanY);
    const ox = (W - spanX * s) / 2;
    const oy = (H - spanY * s) / 2;
    return (p: LngLat): [number, number] => [
      ox + (p[0] - minLon) * kx * s,
      oy + (maxLat - p[1]) * s,
    ];
  }, []);
  const line = (pts: LngLat[]) => pts.map((p) => proj(p).join(',')).join(' ');
  const me = poseLngLat(pose);
  const [mx, my] = proj(me);
  const [sx, sy] = proj(ROUTE_COORDS[0]);
  const [ex, ey] = proj(ROUTE_COORDS[ROUTE_COORDS.length - 1]);
  return (
    <svg
      className="location-map__sketch"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="지금 위치"
    >
      <polyline points={line(ROUTE_COORDS)} className="location-map__route" />
      <polyline points={line(pathUntil(pose.dist))} className="location-map__walked" />
      <circle cx={sx} cy={sy} r={6} className="location-map__end" />
      <circle cx={ex} cy={ey} r={6} className="location-map__end" />
      <text x={sx + 12} y={sy + 5} className="location-map__label">
        {ROUTE_ORIGIN_NAME}
      </text>
      <text x={ex} y={ey - 14} textAnchor="middle" className="location-map__label">
        {ROUTE_DEST_NAME}
      </text>
      <polygon points={line(cone(me, pose.heading))} className="location-map__cone" />
      <circle cx={mx} cy={my} r={9} className="location-map__me" />
    </svg>
  );
}
