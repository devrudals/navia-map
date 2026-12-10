import { useEffect, useRef, useState } from 'react';
import {
  Map as MapLibreMap,
  setWorkerUrl,
  type GeoJSONSource,
  type StyleSpecification,
} from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import routeData from '../data/route.json';
import { MiniMap } from './MiniMap';
import './OpenMap.css';

setWorkerUrl(maplibreWorkerUrl);

export interface OpenMapProps {
  stepIndex: number;
  destinationName: string;
  useRealRoute?: boolean;
}

export function getCssToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function buildNabiaStyle(): StyleSpecification {
  const sunken = getCssToken('--sunken');
  const card = getCssToken('--card');
  const line = getCssToken('--line');
  const mint = getCssToken('--mint');
  const text = getCssToken('--text');
  const text2 = getCssToken('--text-2');

  return {
    version: 8,
    sources: {
      openmaptiles: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
      },
    },
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: { 'background-color': sunken },
      },
      {
        id: 'park',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'park',
        paint: { 'fill-color': mint, 'fill-opacity': 0.6 },
      },
      {
        id: 'building',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 13,
        paint: { 'fill-color': line },
      },
      {
        id: 'road-path',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['path', 'footway', 'pedestrian']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': card, 'line-width': 2.5 },
      },
      {
        id: 'road-minor',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'tertiary']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': card, 'line-width': 5 },
      },
      {
        id: 'road-major',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['primary', 'secondary', 'trunk']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': card, 'line-width': 9 },
      },
      {
        id: 'road-label',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'transportation_name',
        filter: ['in', ['get', 'class'], ['literal', ['primary', 'secondary', 'trunk']]],
        layout: {
          'symbol-placement': 'line',
          'text-font': ['Noto Sans Regular'],
          'text-field': ['coalesce', ['get', 'name:ko'], ['get', 'name:nonlatin'], ['get', 'name']],
          'text-size': 12,
        },
        paint: {
          'text-color': text2,
          'text-halo-color': card,
          'text-halo-width': 1.5,
        },
      },
      {
        id: 'poi-station',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'poi',
        minzoom: 13,
        filter: ['in', ['get', 'class'], ['literal', ['railway', 'subway', 'bus']]],
        layout: {
          'text-font': ['Noto Sans Bold'],
          'text-field': ['coalesce', ['get', 'name:ko'], ['get', 'name:nonlatin'], ['get', 'name']],
          'text-size': 13,
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': text,
          'text-halo-color': card,
          'text-halo-width': 2,
        },
      },
    ],
  };
}

function getStepCoord(stepIndex: number): [number, number] {
  const pts = routeData.stepPoints as [number, number][];
  const safe = Math.max(0, Math.min(stepIndex, pts.length - 1));
  return pts[safe] ?? (routeData.coordinates[0] as [number, number]);
}

export function OpenMap({ stepIndex, destinationName, useRealRoute = true }: OpenMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const loadedRef = useRef(false);
  const [fallback, setFallback] = useState(!useRealRoute);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!useRealRoute) {
      setFallback(true);
      return;
    }
    setFallback(false);
    setReady(false);
  }, [useRealRoute]);

  useEffect(() => {
    if (fallback || !useRealRoute || !containerRef.current) return;

    let cancelled = false;
    loadedRef.current = false;

    const mintStrong = getCssToken('--mint-strong');
    const orange = getCssToken('--orange');
    const peach = getCssToken('--peach');
    const text = getCssToken('--text');
    const card = getCssToken('--card');

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container: containerRef.current,
        style: buildNabiaStyle(),
        interactive: false,
        attributionControl: false,
      });
    } catch {
      setFallback(true);
      return;
    }

    mapRef.current = map;

    const timeout = window.setTimeout(() => {
      if (!cancelled && !loadedRef.current) {
        setFallback(true);
      }
    }, 5000);

    map.on('error', () => {
      if (!cancelled && !loadedRef.current) {
        setFallback(true);
      }
    });

    map.on('load', () => {
      if (cancelled) return;
      loadedRef.current = true;
      window.clearTimeout(timeout);

      const coords = routeData.coordinates as [number, number][];
      const destCoord = coords[coords.length - 1];
      const currentCoord = getStepCoord(stepIndex);

      map.addSource('nabia-route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: coords },
        },
      });
      map.addLayer({
        id: 'nabia-route-line',
        type: 'line',
        source: 'nabia-route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': mintStrong, 'line-width': 6 },
      });

      map.addSource('nabia-landmarks', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { label: routeData.origin.name },
              geometry: { type: 'Point', coordinates: coords[0] },
            },
            {
              type: 'Feature',
              properties: { label: destinationName },
              geometry: { type: 'Point', coordinates: destCoord },
            },
          ],
        },
      });
      map.addLayer({
        id: 'nabia-dest-dot',
        type: 'circle',
        source: 'nabia-landmarks',
        paint: {
          'circle-radius': 6,
          'circle-color': text,
          'circle-stroke-color': card,
          'circle-stroke-width': 2,
        },
      });
      map.addLayer({
        id: 'nabia-landmark-labels',
        type: 'symbol',
        source: 'nabia-landmarks',
        layout: {
          'text-font': ['Noto Sans Bold'],
          'text-field': ['get', 'label'],
          'text-size': 13,
          'text-offset': [0, -1.2],
          'text-allow-overlap': true,
        },
        paint: {
          'text-color': text,
          'text-halo-color': card,
          'text-halo-width': 2,
        },
      });

      map.addSource('nabia-current', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'Point', coordinates: currentCoord },
        },
      });
      map.addLayer({
        id: 'nabia-current-halo',
        type: 'circle',
        source: 'nabia-current',
        paint: { 'circle-radius': 12, 'circle-color': peach, 'circle-opacity': 0.75 },
      });
      map.addLayer({
        id: 'nabia-current-dot',
        type: 'circle',
        source: 'nabia-current',
        paint: {
          'circle-radius': 7,
          'circle-color': orange,
          'circle-stroke-color': card,
          'circle-stroke-width': 2.5,
        },
      });

      const [minLon, minLat, maxLon, maxLat] = routeData.bounds as [number, number, number, number];
      map.fitBounds(
        [
          [minLon, minLat],
          [maxLon, maxLat],
        ],
        { padding: { top: 28, bottom: 24, left: 28, right: 28 }, animate: false },
      );
      setReady(true);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallback, useRealRoute, destinationName]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    const source = map.getSource('nabia-current') as GeoJSONSource | undefined;
    if (!source) return;
    source.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: getStepCoord(stepIndex) },
    });
  }, [stepIndex]);

  if (fallback) {
    return <MiniMap stepIndex={stepIndex} destinationName={destinationName} />;
  }

  return (
    <div className="open-map">
      {!ready ? <MiniMap stepIndex={stepIndex} destinationName={destinationName} /> : null}
      <div
        ref={containerRef}
        className={`open-map__canvas${ready ? '' : ' open-map__canvas--loading'}`}
        role="img"
        aria-label={`현재 ${stepIndex + 1}단계 이동 중, 목적지 ${destinationName}`}
      />
      <div className="open-map__attrib">© OpenStreetMap 기여자 · OpenMapTiles</div>
    </div>
  );
}
