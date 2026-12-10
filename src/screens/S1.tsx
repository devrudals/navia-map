import { useRef } from 'react';
import type { FlowAction } from '../app/flow';
import { COPY } from '../copy';
import { Button } from '../components/Button';
import './S1.css';

export interface S1Props {
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function S1({ dispatch, onLongPressLogo }: S1Props) {
  const timerRef = useRef<number | null>(null);

  const startLongPress = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(onLongPressLogo, 1500);
  };

  const clearLongPress = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  return (
    <div className="screen s1-screen">
      <div className="s1-brand">
        <button
          type="button"
          className="s1-logo-btn"
          aria-label="나비아"
          onPointerDown={startLongPress}
          onPointerUp={clearLongPress}
          onPointerLeave={clearLongPress}
          onPointerCancel={clearLongPress}
        >
          <img src={`${import.meta.env.BASE_URL}logos/navia-wordmark-white.svg`} alt="나비아" className="s1-logo" />
        </button>
      </div>

      <h1 className="screen-title">{COPY.s1.title}</h1>
      <p className="screen-desc">{COPY.s1.desc}</p>

      <div className="screen-actions">
        <Button variant="primary" onClick={() => dispatch({ type: 'START_SETUP' })}>
          {COPY.s1.startBtn}
        </Button>
      </div>
    </div>
  );
}
