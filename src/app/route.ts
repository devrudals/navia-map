import routeData from '../data/route.json';

/**
 * 실제 보행 경로(route.json · Valhalla, 마두역 → 고양아람누리) 계산 모음.
 * 앱 화면(G3: 방향·거리)과 시연 무대(지금 위치 지도)가 같이 쓴다. 숫자는 모두 이 자료에서 나온다.
 */

export type LngLat = [number, number];

export const ROUTE_COORDS = routeData.coordinates as LngLat[];
export const ROUTE_ORIGIN_NAME = routeData.origin.name;
export const ROUTE_DEST_NAME = routeData.destination.name;
export const ROUTE_BOUNDS = routeData.bounds as [number, number, number, number];

/** 경로 자료가 있는 목적지 (아람미술관은 고양아람누리 안이라 같은 경로) */
export function hasRealRoute(destinationId: string): boolean {
  return destinationId === 'aramnuri' || destinationId === 'aram-museum';
}

/** 방향 맞추기 연출 시간(ms). 앱 화면의 화살표와 무대 지도의 시선 방향이 같이 돈다. */
export const ORIENT_MS = 4200;
/** 방향 맞추기 시작 때 사람이 보고 있던 방향(경로 기준, 시계 방향 +). 시연용 가정값. */
export const ORIENT_START_OFFSET = 140;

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

const RAW_CUM = ROUTE_COORDS.reduce<number[]>((acc, c, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + haversine(ROUTE_COORDS[i - 1], c));
  return acc;
}, []);
const K = routeData.distanceMeters / RAW_CUM[RAW_CUM.length - 1];
/** 누적 거리(m) — 합계를 Valhalla 거리에 맞춤 */
export const ROUTE_CUM = RAW_CUM.map((d) => d * K);
export const ROUTE_TOTAL = ROUTE_CUM[ROUTE_CUM.length - 1];
export const METERS_PER_MIN = routeData.distanceMeters / routeData.durationMinutes;

function nearestIndex(p: LngLat): number {
  let best = 0;
  let bestD = Infinity;
  ROUTE_COORDS.forEach((c, i) => {
    const d = haversine(c, p);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/** 앱 안내 단계 i가 시작되는 거리(m) */
export const STEP_START = (routeData.stepPoints as LngLat[]).map((p) => ROUTE_CUM[nearestIndex(p)]);

export function segmentRange(step: number): [number, number] {
  const start = STEP_START[step] ?? 0;
  const end = STEP_START[step + 1] ?? ROUTE_TOTAL;
  return [start, end];
}

/** 이 단계에서 걸을 거리(m), 10m 단위 */
export function segmentMeters(step: number): number {
  const [a, b] = segmentRange(step);
  return Math.max(10, Math.round((b - a) / 10) * 10);
}

export function pointAt(d: number): LngLat {
  const dd = Math.max(0, Math.min(ROUTE_TOTAL, d));
  let i = 1;
  while (i < ROUTE_CUM.length - 1 && ROUTE_CUM[i] < dd) i += 1;
  const seg = ROUTE_CUM[i] - ROUTE_CUM[i - 1] || 1;
  const t = (dd - ROUTE_CUM[i - 1]) / seg;
  const a = ROUTE_COORDS[i - 1];
  const b = ROUTE_COORDS[i];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export function pathUntil(d: number): LngLat[] {
  const out: LngLat[] = [ROUTE_COORDS[0]];
  for (let i = 1; i < ROUTE_COORDS.length && ROUTE_CUM[i] < d; i += 1) out.push(ROUTE_COORDS[i]);
  out.push(pointAt(d));
  return out;
}

/** a → b 방위각(북 = 0, 시계 방향, 도) */
export function bearing(a: LngLat, b: LngLat): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const y = Math.sin(toRad(b[0] - a[0])) * Math.cos(toRad(b[1]));
  const x =
    Math.cos(toRad(a[1])) * Math.sin(toRad(b[1])) -
    Math.sin(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.cos(toRad(b[0] - a[0]));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** 거리 d에서 앞으로 걸어갈 방향 */
export function headingAt(d: number, look = 18): number {
  const a = pointAt(Math.min(d, ROUTE_TOTAL - 1));
  const b = pointAt(Math.min(ROUTE_TOTAL, d + look));
  return bearing(a, b);
}

/** -180 ~ 180 */
export function angleDiff(to: number, from: number): number {
  return ((to - from + 540) % 360) - 180;
}

export type TurnKind = 'straight' | 'right' | 'left';

interface Maneuver {
  instruction: string;
  beginIndex: number;
}
const MANEUVERS = routeData.maneuvers as Maneuver[];
const STEP_INDEX = (routeData.stepPoints as LngLat[]).map(nearestIndex);

/** 단계 시작에서 꺾는 방향 — Valhalla 안내문(우회전·좌회전·오른쪽·왼쪽)에서 읽는다 */
export function turnAtStep(step: number): TurnKind {
  if (step <= 0) return 'straight';
  const idx = STEP_INDEX[step];
  if (idx === undefined) return 'straight';
  let best: Maneuver | null = null;
  for (const m of MANEUVERS) {
    if (
      Math.abs(m.beginIndex - idx) <= 3 &&
      (!best || Math.abs(m.beginIndex - idx) < Math.abs(best.beginIndex - idx))
    ) {
      best = m;
    }
  }
  if (!best) return 'straight';
  if (/우회전|오른쪽/.test(best.instruction)) return 'right';
  if (/좌회전|왼쪽/.test(best.instruction)) return 'left';
  return 'straight';
}

/** 거리(m)만큼 방위각 방향으로 옮긴 점 */
export function offsetPoint(p: LngLat, bearingDeg: number, meters: number): LngLat {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = (meters * Math.cos(toRad(bearingDeg))) / 111320;
  const dLon = (meters * Math.sin(toRad(bearingDeg))) / (111320 * Math.cos(toRad(p[1])));
  return [p[0] + dLon, p[1] + dLat];
}
