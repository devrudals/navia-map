import { Check } from 'lucide-react';
import type { FlowAction, FlowState } from '../app/flow';
import { COPY } from '../copy';
import { Button } from '../components/Button';
import { CallLink } from '../components/CallLink';
import { DeviceBack } from '../components/DeviceBack';
import { TopBar } from '../components/TopBar';
import './A9.css';

export interface A9Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function A9({ state, dispatch, onLongPressLogo }: A9Props) {
  if (!state.a9Registered) {
    return (
      <div className="screen a9-screen">
        <TopBar onBack={() => dispatch({ type: 'BACK' })} onLongPressLogo={onLongPressLogo} />

        <h1 className="screen-title">{COPY.a9.waitTitle}</h1>

        <div className="screen-body">
          <DeviceBack
            highlight={state.setupTopDone?'bottom':'top'}
            checkedTop={state.setupTopDone}
            checkedBottom={state.setupBottomDone}
            onPressTop={() => dispatch({ type: 'PRESS_PHYSICAL_BUTTON', position: 'top' })}
            onPressBottom={() => dispatch({ type: 'PRESS_PHYSICAL_BUTTON', position: 'bottom' })}
          />
          <p className="small-note a9-hint demo-only-hint">{COPY.a9.waitHint}</p>
        </div>

        <div className="screen-actions">
          <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
        </div>
      </div>
    );
  }

  return (
    <div className="screen a9-screen">
      <TopBar onLongPressLogo={onLongPressLogo} />

      <div className="a9-center">
        <div className="a9-badge" aria-hidden="true">
          <Check size={36} strokeWidth={2} />
        </div>
        <h1 className="screen-title">{COPY.a9.doneTitle}</h1>
        <p className="a9-renewed">{COPY.a9.renewedLine}</p>
        <p className="small-note">{COPY.a9.letterNote}</p>
      </div>

      <div className="screen-actions">
        <Button variant="primary" onClick={() => dispatch({ type: 'FINISH_AS_RENEWAL' })}>
          {COPY.a9.doneBtn}
        </Button>
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
