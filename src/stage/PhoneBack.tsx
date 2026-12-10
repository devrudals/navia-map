import type { CSSProperties } from 'react';
import {
  ATTACH_OFFSET_LEFT,
  ATTACH_OFFSET_TOP,
  BACK_PHONE,
  DEVICE_H,
  DEVICE_RADIUS,
  DEVICE_W,
} from './stageGeometry';

export interface PhoneBackProps {
  showTarget: boolean;
  inSnapZone: boolean;
  isShaking: boolean;
}

/** 엠보싱 다이어리 케이스의 번개무늬(뇌문). 어두운 선 + 밝은 선을 1px 엇갈려 눌린 느낌을 낸다. */
const MEANDER = 'M6 92 V6 H92 V70 H28 V28 H70 V50 H48';

export function PhoneBack({ showTarget, inSnapZone, isShaking }: PhoneBackProps) {
  const phoneStyle = {
    left: `${BACK_PHONE.x}px`,
    top: `${BACK_PHONE.y}px`,
    width: `${BACK_PHONE.w}px`,
    height: `${BACK_PHONE.h}px`,
    borderRadius: `${BACK_PHONE.radius}px`,
  } satisfies CSSProperties;

  const { camera } = BACK_PHONE;
  const cameraStyle = {
    left: `${camera.left}px`,
    top: `${camera.top}px`,
    width: `${camera.w}px`,
    height: `${camera.h}px`,
    borderRadius: `${camera.w / 2}px`,
  } satisfies CSSProperties;

  const flashStyle = {
    left: `${BACK_PHONE.flash.cx - BACK_PHONE.flash.d / 2}px`,
    top: `${BACK_PHONE.flash.cy - BACK_PHONE.flash.d / 2}px`,
    width: `${BACK_PHONE.flash.d}px`,
    height: `${BACK_PHONE.flash.d}px`,
  } satisfies CSSProperties;

  const claspStyle = {
    top: `${BACK_PHONE.clasp.top}px`,
    height: `${BACK_PHONE.clasp.h}px`,
    width: `${BACK_PHONE.clasp.w}px`,
    left: `${-BACK_PHONE.clasp.w + 4}px`,
  } satisfies CSSProperties;

  const targetStyle = {
    left: `${ATTACH_OFFSET_LEFT}px`,
    top: `${ATTACH_OFFSET_TOP}px`,
    width: `${DEVICE_W}px`,
    height: `${DEVICE_H}px`,
    borderRadius: `${DEVICE_RADIUS}px`,
  } satisfies CSSProperties;

  const backClass = ['stage-phone-back', isShaking ? 'is-shaking' : ''].filter(Boolean).join(' ');
  const targetClass = [
    'stage-phone-back__target',
    showTarget ? 'is-visible' : '',
    inSnapZone ? 'is-active' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={backClass}
      style={phoneStyle}
      data-shaking={isShaking ? 'true' : 'false'}
      aria-label="스마트폰 뒷면 (다이어리 케이스)"
    >
      <span className="stage-case-clasp" style={claspStyle} aria-hidden="true" />

      <div className="stage-case-surface" style={{ borderRadius: `${BACK_PHONE.radius}px` }}>
        <svg className="stage-case-emboss" width="100%" height="100%" aria-hidden="true">
          <defs>
            <pattern id="stage-meander" width="98" height="98" patternUnits="userSpaceOnUse" x="-14" y="-10">
              <path d={MEANDER} transform="translate(1 1)" className="stage-case-emboss__shade" />
              <path d={MEANDER} transform="translate(-1 -1)" className="stage-case-emboss__light" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="100%" height="100%" fill="url(#stage-meander)" />
        </svg>
        <span className="stage-case-stitch" aria-hidden="true" />
      </div>

      <div className="stage-phone-back__camera" style={cameraStyle} aria-hidden="true">
        {BACK_PHONE.lensCentersY.map((cy) => (
          <span
            key={cy}
            className="stage-lens"
            style={{
              width: `${BACK_PHONE.lensDiameter}px`,
              height: `${BACK_PHONE.lensDiameter}px`,
              left: `${camera.w / 2 - BACK_PHONE.lensDiameter / 2}px`,
              top: `${cy - BACK_PHONE.lensDiameter / 2}px`,
            }}
          />
        ))}
      </div>
      <span className="stage-flash" style={flashStyle} aria-hidden="true" />

      {showTarget ? (
        <div
          className={targetClass}
          style={targetStyle}
          data-in-zone={inSnapZone ? 'true' : 'false'}
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
