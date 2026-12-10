import { Map as MapLibreMap, type GeoJSONSource } from 'maplibre-gl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildNabiaStyle, getCssToken } from '../components/OpenMap';
import routeData from '../data/route.json';

/**
 * 무대 왼쪽 '길 위' 패널: 걷는 사람이 지금 실제로 어디쯤인지 보여 주는 지도.
 * - 경로·거리는 route.json(Valhalla · OSM 보행 경로, 마두역 → 고양아람누리) 그대로.
 * - 안내 단계에 맞춰 사람 점이 경로를 따라 걸어간다(화면이 꺼져 있어도).
 * - 지도 타일(OpenFreeMap)을 못 받으면 같은 경로를 그린 그림으로 대신한다(오프라인 대비).
 */

type LngLat = [number, number];

export type WalkPhase = { kind: 'idle' } | { kind: 'guiding'; step: number } | { kind: 'arrived' };

const COORDS = routeData.coordinates as LngLat[];

function haversine(a: LngLat, b: LngLat): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

// 누적 거리(m). 합계를 Valhalla 거리(distanceMeters)에 맞춘다.
const RAW_CUM = COORDS.reduce<number[]>((acc, c, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + haversine(COORDS[i - 1], c));
  return acc;
}, []);
const K = routeData.distanceMeters / RAW_CUM[RAW_CUM.length - 1];
const CUM = RAW_CUM.map((d) => d * K);
const TOTAL = CUM[CUM.length - 1];
const METERS_PER_MIN = routeData.distanceMeters / routeData.durationMinutes;

function nearestIndex(p: LngLat): number {
  let best = 0;
  let bestD = Infinity;
  COORDS.forEach((c, i) => {
    const d = haversine(c, p);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/** 안내 단계 i가 시작되는 거리 */
const STEP_START = (routeData.stepPoints as LngLat[]).map((p) => CUM[nearestIndex(p)]);

function pointAt(d: number): LngLat {
  const dd = Math.max(0, Math.min(TOTAL, d));
  let i = 1;
  while (i < CUM.length - 1 && CUM[i] < dd) i += 1;
  const seg = CUM[i] - CUM[i - 1] || 1;
  const t = (dd - CUM[i - 1]) / seg;
  const a = COORDS[i - 1];
  const b = COORDS[i];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function pathUntil(d: number): LngLat[] {
  const out: LngLat[] = [COORDS[0]];
  for (let i = 1; i < COORDS.length && CUM[i] < d; i += 1) out.push(COORDS[i]);
  out.push(pointAt(d));
  return out;
}

/** 단계에 맞춰 걷는 거리(m)를 움직인다. 한 구간을 segSeconds 동안 걷고, 다음 안내 전까지 구간 끝 앞에서 기다린다. */
function useWalker(phase: WalkPhase, segSeconds: number): number {
  const [dist, setDist] = useState(0);
  const distRef = useRef(0);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const ph = phaseRef.current;
      let d = distRef.current;
      if (ph.kind === 'idle') {
        d = 0;
      } else if (ph.kind === 'arrived') {
        d = Math.min(TOTAL, d + Math.max(120, (TOTAL - d) * 1.5) * dt);
      } else {
        const start = STEP_START[ph.step] ?? 0;
        const end = STEP_START[ph.step + 1] ?? TOTAL;
        const target = start + (end - start) * 0.94;
        if (d < start - 1) d = Math.min(start, d + Math.max(120, (start - d) * 2) * dt);
        else if (d < target) d = Math.min(target, d + ((end - start) / segSeconds) * dt);
      }
      if (Math.abs(d - distRef.current) > 0.05) {
        distRef.current = d;
        setDist(d);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return dist;
}

export interface LocationMapProps {
  phase: WalkPhase;
  /** 경로 데이터가 있는 목적지인지 (지금은 고양아람누리만) */
  hasRoute: boolean;
  segSeconds?: number;
}

export function LocationMap({ phase, hasRoute, segSeconds = 6.5 }: LocationMapProps) {
  const dist = useWalker(hasRoute ? phase : { kind: 'idle' }, segSeconds);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const loadedRef = useRef(false);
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
        bounds: routeData.bounds as [number, number, number, number],
        fitBoundsOptions: { padding: 56 },
      });
    } catch {
      setFallback(true);
      return undefined;
    }
    mapRef.current = map;
    const timeout = window.setTimeout(() => {
      if (!cancelled && !loadedRef.current) setFallback(true);
    }, 6000);
    map.on('error', () => {
      if (!cancelled && !loadedRef.current) setFallback(true);
    });
    map.on('load', () => {
      if (cancelled) return;
      loadedRef.current = true;
      window.clearTimeout(timeout);
      const text = getCssToken('--text');
      const card = getCssToken('--card');
      map.addSource('route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: COORDS },
        },
      });
      map.addSource('walked', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: [COORDS[0], COORDS[0]] },
        },
      });
      map.addSource('me', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'Point', coordinates: COORDS[0] },
        },
      });
      map.addSource('ends', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { label: routeData.origin.name },
              geometry: { type: 'Point', coordinates: COORDS[0] },
            },
            {
              type: 'Feature',
              properties: { label: routeData.destination.name },
              geometry: { type: 'Point', coordinates: COORDS[COORDS.length - 1] },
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
        id: 'me-halo',
        type: 'circle',
        source: 'me',
        paint: {
          'circle-radius': 20,
          'circle-color': getCssToken('--peach'),
          'circle-opacity': 0.45,
        },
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
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      map.remove();
      mapRef.current = null;
      loadedRef.current = false;
    };
  }, []);

  // 걸은 길과 지금 위치 갱신
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    (map.getSource('walked') as GeoJSONSource | undefined)?.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: pathUntil(dist) },
    });
    (map.getSource('me') as GeoJSONSource | undefined)?.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: pointAt(dist) },
    });
  }, [dist]);

  const remaining = Math.max(0, TOTAL - dist);
  const status = !hasRoute
    ? '경로 자료는 고양아람누리만 준비돼 있어요'
    : phase.kind === 'idle'
      ? `지금 ${routeData.origin.name} 앞 · 출발 전`
      : remaining < 15
        ? `${routeData.destination.name} 도착`
        : `남은 길 약 ${Math.round(remaining / 10) * 10}m · 걸어서 약 ${Math.max(1, Math.ceil(remaining / METERS_PER_MIN))}분`;

  return (
    <div className="location-map">
      <div className="location-map__canvas" ref={containerRef} hidden={fallback} />
      {fallback ? <RouteSketch dist={dist} /> : null}
      <p className="location-map__status">{status}</p>
      <p className="location-map__source">
        경로: OpenStreetMap 보행 경로(Valhalla) · 지도 © OpenFreeMap · OSM
      </p>
    </div>
  );
}

/** 지도 타일 없이 같은 경로를 그린 그림 */
function RouteSketch({ dist }: { dist: number }) {
  const W = 420;
  const H = 560;
  const pad = 48;
  const proj = useMemo(() => {
    const [minLon, minLat, maxLon, maxLat] = routeData.bounds as number[];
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
  const [mx, my] = proj(pointAt(dist));
  const [sx, sy] = proj(COORDS[0]);
  const [ex, ey] = proj(COORDS[COORDS.length - 1]);
  return (
    <svg
      className="location-map__sketch"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="지금 위치"
    >
      <polyline points={line(COORDS)} className="location-map__route" />
      <polyline points={line(pathUntil(dist))} className="location-map__walked" />
      <circle cx={sx} cy={sy} r={6} className="location-map__end" />
      <circle cx={ex} cy={ey} r={6} className="location-map__end" />
      <text x={sx + 12} y={sy + 5} className="location-map__label">
        {routeData.origin.name}
      </text>
      <text x={ex} y={ey - 14} textAnchor="middle" className="location-map__label">
        {routeData.destination.name}
      </text>
      <circle cx={mx} cy={my} r={20} className="location-map__halo" />
      <circle cx={mx} cy={my} r={9} className="location-map__me" />
    </svg>
  );
}
