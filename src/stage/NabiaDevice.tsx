import { Search } from 'lucide-react';
import type { CSSProperties, PointerEvent } from 'react';
import { COPY } from '../copy';
import { crescentPath } from './crescent';
import { DEVICE_SPEC } from './device';
import { DEVICE_METRICS } from './stageGeometry';

export type DeviceTransitionKind = 'none' | 'snap' | 'return';
export type DeviceButtonPosition = 'top' | 'bottom';

export interface NabiaDeviceProps {
  x: number;
  y: number;
  isDragging: boolean;
  attached: boolean;
  isPulsing: boolean;
  transitionKind: DeviceTransitionKind;
  /** 지금 눌린 버튼(눌림 모양) */
  pressed: DeviceButtonPosition | null;
  /** NFC 읽힘 물결: 값이 바뀔 때마다 한 번 퍼진다 */
  nfcWave: { key: number; position: DeviceButtonPosition } | null;
  onPress: (position: DeviceButtonPosition) => void;
  onPointerDown: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (e: PointerEvent<HTMLDivElement>) => void;
}

const M = DEVICE_METRICS;

export function NabiaDevice({
  x,
  y,
  isDragging,
  attached,
  isPulsing,
  transitionKind,
  pressed,
  nfcWave,
  onPress,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: NabiaDeviceProps) {
  const wrapperStyle = {
    width: `${M.width}px`,
    height: `${M.height}px`,
    transform: `translate3d(${x}px, ${y}px, 0)`,
  } satisfies CSSProperties;

  const bodyStyle = {
    borderRadius: `${M.radius}px`,
  } satisfies CSSProperties;

  const wellStyle = {
    inset: `${M.rimInset}px`,
    borderRadius: `${M.radius - M.rimInset}px`,
  } satisfies CSSProperties;

  const topBtnStyle = {
    width: `${M.topBtnDiameter}px`,
    height: `${M.topBtnDiameter}px`,
    top: `${M.topBtnTop}px`,
    left: `${(M.width - M.topBtnDiameter) / 2}px`,
  } satisfies CSSProperties;

  const bottomBtnStyle = {
    width: `${M.bottomBtnWidth}px`,
    height: `${M.bottomBtnHeight}px`,
    top: `${M.bottomBtnTop}px`,
    left: `${(M.width - M.bottomBtnWidth) / 2}px`,
  } satisfies CSSProperties;

  const waveCenterY =
    nfcWave?.position === 'bottom'
      ? M.bottomBtnTop + M.bottomBtnHeight * 0.6
      : M.topBtnTop + M.topBtnDiameter / 2;

  const wrapperClass = [
    'stage-device',
    isDragging ? 'is-dragging' : '',
    attached ? 'is-attached' : '',
    transitionKind === 'snap' ? 'is-snapping' : '',
    transitionKind === 'return' ? 'is-returning' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const bodyClass = ['stage-device__body', isPulsing ? 'is-pulsing' : ''].filter(Boolean).join(' ');

  // 붙어 있을 때만 버튼이 눌린다. 탁자 위에서는 본체 전체가 끌기 손잡이.
  const dragHandlers = attached
    ? {}
    : { onPointerDown, onPointerMove, onPointerUp, onPointerCancel };

  const crescent = crescentPath(M.bottomBtnWidth, M.bottomBtnHeight);

  return (
    <div
      className={wrapperClass}
      style={wrapperStyle}
      data-attached={attached ? 'true' : 'false'}
      data-dragging={isDragging ? 'true' : 'false'}
      role="group"
      aria-label={attached ? COPY.stage.deviceAriaAttached : COPY.stage.deviceAriaLoose}
      {...dragHandlers}
    >
      <div className={bodyClass} style={bodyStyle}>
        {DEVICE_SPEC.renderMode === 'image' && DEVICE_SPEC.imageUrl ? (
          <img
            src={DEVICE_SPEC.imageUrl}
            alt=""
            className="stage-device__image"
            draggable={false}
          />
        ) : (
          <span className="stage-device__well" style={wellStyle} aria-hidden="true" />
        )}

        <button
          type="button"
          className={['stage-device__btn', 'stage-device__btn--top', pressed === 'top' ? 'is-pressed' : '']
            .filter(Boolean)
            .join(' ')}
          style={topBtnStyle}
          tabIndex={attached ? 0 : -1}
          aria-label={COPY.stage.deviceTopLabel}
          data-device-btn="top"
          onClick={(e) => {
            e.currentTarget.blur();
            onPress('top');
          }}
        >
          <img
            src={`${import.meta.env.BASE_URL}logos/nabia-symbol-white.svg`}
            alt=""
            className="stage-device__symbol"
            draggable={false}
          />
        </button>

        <button
          type="button"
          className={[
            'stage-device__btn',
            'stage-device__btn--bottom',
            pressed === 'bottom' ? 'is-pressed' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={bottomBtnStyle}
          tabIndex={attached ? 0 : -1}
          aria-label={COPY.stage.deviceBottomLabel}
          data-device-btn="bottom"
          onClick={(e) => {
            e.currentTarget.blur();
            onPress('bottom');
          }}
        >
          <svg
            className="stage-device__crescent"
            width={M.bottomBtnWidth}
            height={M.bottomBtnHeight}
            viewBox={`0 0 ${M.bottomBtnWidth} ${M.bottomBtnHeight}`}
            aria-hidden="true"
          >
            <path d={crescent} />
          </svg>
          <Search
            size={Math.round(M.bottomBtnHeight * 0.42)}
            strokeWidth={2.6}
            className="stage-device__search"
            aria-hidden="true"
          />
        </button>
      </div>

      {nfcWave ? (
        <span
          key={nfcWave.key}
          className="stage-device__nfc"
          style={{ top: `${waveCenterY}px` }}
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
