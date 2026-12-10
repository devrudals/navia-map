import { useEffect, useState } from 'react';
import type { FlowAction } from '../app/flow';
import { COPY } from '../copy';
import { CallLink } from '../components/CallLink';
import { DeviceBack } from '../components/DeviceBack';
import { InfoPanel } from '../components/InfoPanel';
import { TopBar } from '../components/TopBar';
import './A2.css';

export interface A2Props {
  dispatch: React.Dispatch<FlowAction>;
  captureMode: boolean;
  onLongPressLogo: () => void;
}

export function A2({ dispatch, captureMode, onLongPressLogo }: A2Props) {
  const [seconds, setSeconds] = useState(10);

  useEffect(() => {
    if (captureMode) return;
    if (seconds <= 0) {
      dispatch({ type: 'COMPLETE_A2_TIMEOUT' });
      return;
    }
    const timer = window.setTimeout(() => setSeconds((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [captureMode, dispatch, seconds]);

  return (
    <div className="screen a2-screen">
      <TopBar onBack={() => dispatch({ type: 'BACK' })} onLongPressLogo={onLongPressLogo} />

      <h1 className="screen-title">{COPY.a2.title}</h1>
      <p className="screen-desc">{COPY.a2.desc}</p>

      <div className="screen-body">
        <DeviceBack
          highlight="both"
          onPressTop={() => dispatch({ type: 'PRESS_PHYSICAL_BUTTON', position: 'top' })}
          onPressBottom={() => dispatch({ type: 'PRESS_PHYSICAL_BUTTON', position: 'bottom' })}
        />

        <InfoPanel
          value={COPY.a2.countdown(seconds)}
          note={COPY.a2.countdownNote}
        />
      </div>

      <div className="screen-actions">
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
