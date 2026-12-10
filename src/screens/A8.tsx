import type { FlowAction, FlowState } from '../app/flow';
import { COPY } from '../copy';
import { DEMO_AS } from '../demo';
import { Button } from '../components/Button';
import { CallLink } from '../components/CallLink';
import { StepTracker } from '../components/StepTracker';
import { TopBar } from '../components/TopBar';

export interface A8Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function A8({ state, dispatch, onLongPressLogo }: A8Props) {
  const steps = state.asReason === 'lost' ? DEMO_AS.lostSteps : DEMO_AS.normalSteps;

  return (
    <div className="screen">
      <TopBar
        onBack={
          state.history.length > 0
            ? () => dispatch({ type: 'BACK' })
            : () => dispatch({ type: 'OPEN_APP_ICON' })
        }
        onLongPressLogo={onLongPressLogo}
      />

      <h1 className="screen-title">{COPY.a8.title}</h1>

      <div className="screen-body">
        <StepTracker steps={steps} currentIndex={state.asStep} />
      </div>

      <div className="screen-actions">
        <Button variant="primary" onClick={() => dispatch({ type: 'ENTER_A9' })}>
          {COPY.a8.receivedBtn}
        </Button>
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
