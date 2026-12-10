import { useEffect, useState } from 'react';
import type { FlowAction } from '../app/flow';
import { COPY } from '../copy';
import { CallLink } from '../components/CallLink';
import { DeviceBack } from '../components/DeviceBack';
import { InfoPanel } from '../components/InfoPanel';
import { Button } from '../components/Button';
import { TopBar } from '../components/TopBar';
import './A2.css';

export interface A2Props {
  dispatch: React.Dispatch<FlowAction>;
  captureMode: boolean;
  onLongPressLogo: () => void;
}

export function A2({ dispatch, captureMode, onLongPressLogo }: A2Props) {
  const [seconds, setSeconds] = useState(10);
  const [started,setStarted]=useState(false);

  useEffect(() => {
    if (captureMode || !started) return;
    if (seconds <= 0) {
      dispatch({ type: 'COMPLETE_A2_TIMEOUT' });
      return;
    }
    const timer = window.setTimeout(() => setSeconds((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [captureMode, dispatch, seconds, started]);

  return (
    <div className="screen a2-screen">
      <TopBar onBack={() => dispatch({ type: 'BACK' })} onLongPressLogo={onLongPressLogo} />

      <h1 className="screen-title">{COPY.a2.title}</h1>
      <p className="screen-desc">{COPY.a2.desc}</p>

      <div className="screen-body">
        <DeviceBack
          highlight={started?'both':'none'}
          onPressTop={started?()=>dispatch({type:'PRESS_PHYSICAL_BUTTON',position:'top'}):undefined}
          onPressBottom={started?()=>dispatch({type:'PRESS_PHYSICAL_BUTTON',position:'bottom'}):undefined}
        />

        {started?<InfoPanel value={COPY.a2.countdown(seconds)} note={COPY.a2.countdownNote}/>:null}
      </div>

      <div className="screen-actions">
        {!started&&<Button variant="primary" onClick={()=>{setSeconds(10);setStarted(true)}}>준비됐어요</Button>}
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
