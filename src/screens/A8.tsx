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
  const lost = state.asReason === 'lost';
  const steps = lost ? DEMO_AS.lostSteps : DEMO_AS.normalSteps;
  const arrived = state.asStep >= steps.length - 1;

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

      <h1 className="screen-title">{COPY.a8.title(state.asStep, lost)}</h1>

      <div className="screen-body">
        <StepTracker steps={steps} currentIndex={state.asStep} />
        {!arrived ? <p className="small-note">{state.asStep===1&&!lost?'방문 일정을 안내받으면 포장한 기기를 문 앞에 놓아 주세요.': '새 기기 배송 안내를 기다려 주세요.'} {COPY.a8.nextNote}</p> : null}
      </div>

      <div className="screen-actions">
        {arrived ? (
          <Button variant="primary" onClick={() => dispatch({ type: 'ENTER_A9' })}>
            {COPY.a8.receivedBtn}
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => dispatch({ type: 'OPEN_APP_ICON' })}>
            {COPY.a8.homeBtn}
          </Button>
        )}
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
