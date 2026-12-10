import { computeDeviceMetrics, DEVICE_SPEC } from './device';

export const STAGE_WIDTH = 1920;
export const STAGE_HEIGHT = 1080;

export const PHONE_WIDTH = 400;
export const PHONE_HEIGHT = 820;

export const ON_ROAD_PANEL = {
  x: 56,
  y: 82,
  w: 480,
  h: PHONE_HEIGHT,
} as const;

export const FRONT_PHONE = {
  x: 592,
  y: 82,
  w: PHONE_WIDTH,
  h: PHONE_HEIGHT,
  bezel: 20,
  radius: 52,
} as const;

/**
 * 폰 뒷면 = 엠보싱 다이어리 케이스 뒷면(최종 렌더링 기준).
 * 카메라: 왼쪽 위 세로 알약형 창 + 렌즈 3개, 오른쪽에 플래시.
 */
export const BACK_PHONE = {
  x: 1100,
  y: 82,
  w: PHONE_WIDTH,
  h: PHONE_HEIGHT,
  radius: 44,
  camera: { left: 33, top: 34, w: 80, h: 221 },
  lensDiameter: 58,
  lensCentersY: [41, 116, 192],
  flash: { cx: 124, cy: 104, d: 14 },
  clasp: { top: 335, h: 70, w: 26 },
} as const;

export const DEVICE_METRICS = computeDeviceMetrics(PHONE_WIDTH);

export const DEVICE_W = DEVICE_METRICS.width;
export const DEVICE_H = DEVICE_METRICS.height;
export const DEVICE_RADIUS = DEVICE_METRICS.radius;

export const ATTACH_OFFSET_TOP = Math.round(PHONE_HEIGHT * DEVICE_SPEC.attach.topRatio);
export const ATTACH_OFFSET_LEFT = Math.round(
  PHONE_WIDTH * DEVICE_SPEC.attach.centerXRatio - DEVICE_W / 2,
);

export const ATTACH_POS = {
  x: BACK_PHONE.x + ATTACH_OFFSET_LEFT,
  y: BACK_PHONE.y + ATTACH_OFFSET_TOP,
  cx: BACK_PHONE.x + ATTACH_OFFSET_LEFT + DEVICE_W / 2,
  cy: BACK_PHONE.y + ATTACH_OFFSET_TOP + DEVICE_H / 2,
} as const;

export const TABLE_MAT = {
  x: 1556,
  y: 492,
  w: 308,
  h: 410,
} as const;

export const TABLE_POS = {
  x: TABLE_MAT.x + Math.round((TABLE_MAT.w - DEVICE_W) / 2),
  y: TABLE_MAT.y + 44,
} as const;

export const SUBTITLE_BAR = {
  x: 56,
  y: 928,
  w: 1808,
  h: 86,
} as const;

export const SNAP_RADIUS = 80;
export const STAGE_BREAKPOINT_PX = 1200;
