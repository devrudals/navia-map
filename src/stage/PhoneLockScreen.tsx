import { BatteryMedium } from 'lucide-react';
import { useRef, useState, type PointerEvent } from 'react';
import { COPY } from '../copy';

export interface PhoneLockScreenProps {
  notification?: { title: string; body: string } | null;
  /** 아래쪽 안내 문구. 기본은 '위로 밀어서 열기' */
  hint?: string;
  onUnlock: () => void;
}

export function PhoneLockScreen({
  notification = null,
  hint = COPY.stage.lockSwipeHint,
  onUnlock,
}: PhoneLockScreenProps) {
  const [dragY, setDragY] = useState(0);
  const swipeRef = useRef<{ pointerId: number; startY: number } | null>(null);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    swipeRef.current = { pointerId: e.pointerId, startY: e.clientY };
    setDragY(0);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const swipe = swipeRef.current;
    if (!swipe || e.pointerId !== swipe.pointerId) return;
    const dy = e.clientY - swipe.startY;
    setDragY(dy < 0 ? Math.max(dy, -120) : 0);
  };

  const finishSwipe = (e: PointerEvent<HTMLDivElement>) => {
    const swipe = swipeRef.current;
    if (!swipe || e.pointerId !== swipe.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const dy = e.clientY - swipe.startY;
    swipeRef.current = null;
    setDragY(0);

    // Unlock either on an upward swipe (dy <= -36) or a clean click/tap (|dy| <= 8)
    if (dy <= -36 || Math.abs(dy) <= 8) {
      onUnlock();
    }
  };

  return (
    <div
      className="phone-lock"
      role="button"
      tabIndex={0}
      aria-label={`${COPY.stage.lockTime} ${COPY.stage.lockDate} · ${hint}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishSwipe}
      onPointerCancel={finishSwipe}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onUnlock();
        }
      }}
    >
      <div className="phone-status-bar">
        <span className="phone-status-bar__spacer" />
        <BatteryMedium size={22} strokeWidth={2} className="phone-status-bar__battery" aria-hidden="true" />
      </div>

      <div
        className="phone-lock__body"
        style={dragY < 0 ? { transform: `translateY(${dragY * 0.45}px)` } : undefined}
      >
        <div className="phone-lock__clock-group">
          <div className="phone-lock__period">{COPY.stage.lockPeriod}</div>
          <div className="phone-lock__clock">{COPY.stage.lockClockHour}</div>
          <div className="phone-lock__date">{COPY.stage.lockDate}</div>
        </div>

        {notification ? (
          <div className="phone-lock__notif">
            <div className="phone-lock__notif-title">{notification.title}</div>
            <div className="phone-lock__notif-body">{notification.body}</div>
          </div>
        ) : null}

        <div className="phone-lock__unlock">
          <span className="phone-lock__handle" aria-hidden="true" />
          <span className="phone-lock__hint">{hint}</span>
        </div>
      </div>
    </div>
  );
}
