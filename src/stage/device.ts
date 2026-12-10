export type DeviceRenderMode = 'vector' | 'image';

/**
 * 나비아 본체 모양·크기·붙는 자리를 한 곳에서 정한다.
 * 기준: 팀 최종 렌더링(1.4 '최종 제품과 물리 버튼', '제품 구조와 기술 타당성').
 * - 세로로 긴 캡슐 하우징, 다이어리 케이스 뒷면 위쪽, 세로 카메라 줄 오른쪽에 부착
 * - 상단: 딥그린 원형 버튼(나비 심볼) = 길 안내
 * - 하단: 민트 초승달 버튼(돋보기) = 장소 탐색
 * 비율은 렌더링 정면도(폰 너비·높이 대비)에서 잰 값이다.
 */
export interface DeviceSpec {
  renderMode: DeviceRenderMode;
  imageUrl: string | null;
  /** 폰 너비 대비 본체 너비 */
  widthRatio: number;
  /** 본체 높이 / 본체 너비 */
  aspect: number;
  /** 바깥 테두리(상부 하우징) 두께 px */
  rimInset: number;
  /** 상단 원형 버튼: 본체 너비 대비 지름, 본체 높이 대비 위 끝 */
  topButton: { diameterRatio: number; topRatio: number };
  /** 하단 초승달 버튼: 본체 너비 대비 너비, 본체 높이 대비 높이·위 끝 */
  bottomButton: { widthRatio: number; heightRatio: number; topRatio: number };
  /** 폰 뒷면에서 붙는 자리: 폰 너비 대비 본체 가운데, 폰 높이 대비 본체 위 끝 */
  attach: { centerXRatio: number; topRatio: number };
}

export interface ComputedDeviceMetrics {
  width: number;
  height: number;
  radius: number;
  rimInset: number;
  topBtnDiameter: number;
  topBtnTop: number;
  bottomBtnWidth: number;
  bottomBtnHeight: number;
  bottomBtnTop: number;
}

export const DEVICE_SPEC: DeviceSpec = {
  renderMode: 'vector',
  imageUrl: null,
  widthRatio: 0.39,
  aspect: 1.64,
  rimInset: 8,
  topButton: { diameterRatio: 0.74, topRatio: 0.1 },
  bottomButton: { widthRatio: 0.75, heightRatio: 0.32, topRatio: 0.56 },
  attach: { centerXRatio: 0.645, topRatio: 0.038 },
};

export function computeDeviceMetrics(phoneWidth: number): ComputedDeviceMetrics {
  const width = Math.round(phoneWidth * DEVICE_SPEC.widthRatio);
  const height = Math.round(width * DEVICE_SPEC.aspect);
  return {
    width,
    height,
    radius: Math.round(width / 2),
    rimInset: DEVICE_SPEC.rimInset,
    topBtnDiameter: Math.round(width * DEVICE_SPEC.topButton.diameterRatio),
    topBtnTop: Math.round(height * DEVICE_SPEC.topButton.topRatio),
    bottomBtnWidth: Math.round(width * DEVICE_SPEC.bottomButton.widthRatio),
    bottomBtnHeight: Math.round(height * DEVICE_SPEC.bottomButton.heightRatio),
    bottomBtnTop: Math.round(height * DEVICE_SPEC.bottomButton.topRatio),
  };
}
