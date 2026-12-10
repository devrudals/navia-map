import type { FlowAction, FlowState } from '../app/flow';
import { COPY } from '../copy';
import { Button } from '../components/Button';
import { CallLink } from '../components/CallLink';
import { InfoPanel } from '../components/InfoPanel';
import { TopBar } from '../components/TopBar';

export interface A3Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function A3({ state, dispatch, onLongPressLogo }: A3Props) {
  const isOk = state.checkResult === 'ok';

  return (
    <div className="screen">
      <TopBar onBack={() => dispatch({ type: 'BACK' })} onLongPressLogo={onLongPressLogo} />

      <h1 className="screen-title">{isOk ? COPY.a3.okTitle : COPY.a3.ngTitle}</h1>

      <div className="screen-body">
        <InfoPanel
          value={isOk ? COPY.a3.okValue : COPY.a3.ngValue}
          note={isOk ? COPY.a3.okNote : COPY.a3.ngNote}
        />
      </div>

      <div className="screen-actions">
        {isOk ? (
          <>
            <Button variant="primary" onClick={() => dispatch({ type: 'CANCEL_AS' })}>
              {COPY.a3.okDoneBtn}
            </Button>
            <Button variant="secondary" onClick={() => dispatch({ type: 'NAVIGATE', to: 'A4' })}>
              {COPY.a3.okStillBtn}
            </Button>
          </>
        ) : (
          <Button variant="primary" onClick={() => dispatch({ type: 'NAVIGATE', to: 'A4' })}>
            {COPY.a3.ngNextBtn}
          </Button>
        )}
        <Button variant="text" onClick={()=>dispatch({type:'NAVIGATE',to:'A2',pushHistory:false})}>다시 점검하기</Button>
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
