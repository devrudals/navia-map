import type { FlowAction, FlowState } from '../app/flow';
import { COPY } from '../copy';
import { DEMO_USER } from '../demo';
import { Button } from '../components/Button';
import { CallLink } from '../components/CallLink';
import { TopBar } from '../components/TopBar';
import './A7.css';

export interface A7Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function A7({ dispatch, onLongPressLogo }: A7Props) {
  return (
    <div className="screen a7-screen">
      <TopBar onBack={() => dispatch({ type: 'BACK' })} onLongPressLogo={onLongPressLogo} />

      <h1 className="screen-title">{COPY.a7.title}</h1>

      <div className="screen-body">
        <p className="a7-intro">{COPY.a7.pickupIntro}</p>
        <div className="a7-pickup">
          <p>{COPY.a7.pickupDetail}</p>
          <div className="a7-pickup__address">
            <span>{COPY.a7.addressLabel}</span>
            <strong>{DEMO_USER.address}</strong>
          </div>
        </div>
        <ol className="a7-steps">
          {COPY.a7.pickupSteps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </div>

      <div className="screen-actions">
        <Button variant="primary" onClick={() => dispatch({ type: 'ENTER_A8', step: 1 })}>
          {COPY.a7.postedBtn}
        </Button>
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
