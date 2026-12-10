import type { FlowAction, FlowState } from '../app/flow';
import { COPY } from '../copy';
import { DEMO_DEVICE } from '../demo';
import { Button } from '../components/Button';
import { CallLink } from '../components/CallLink';
import { TopBar } from '../components/TopBar';
import './A7.css';

export interface A7Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function A7({ state, dispatch, onLongPressLogo }: A7Props) {
  const isInWarranty = state.scenario === 'warranty_in' || state.warrantyRenewed;
  const warrantyLine = isInWarranty
    ? COPY.a7.warrantyInLine(DEMO_DEVICE.warrantyEndIn)
    : COPY.a7.warrantyOutLine(DEMO_DEVICE.warrantyEndOut);

  return (
    <div className="screen a7-screen">
      <TopBar onBack={() => dispatch({ type: 'BACK' })} onLongPressLogo={onLongPressLogo} />

      <h1 className="screen-title">{COPY.a7.title}</h1>

      <div className="screen-body">
        <div className="a7-envelope" aria-label="반송 봉투 앞면 안내">
          <div className="a7-envelope__top">
            <span className="a7-postage">{COPY.a7.postageTag}</span>
          </div>

          <div className="a7-steps">
            {COPY.a7.envelopeSteps.map((step) => (
              <span key={step} className="a7-step">
                {step}
              </span>
            ))}
          </div>

          <div className="a7-envelope__date">{warrantyLine}</div>
        </div>

        <p className="a7-no-stamp">{COPY.a7.noStampNote}</p>
      </div>

      <div className="screen-actions">
        <Button variant="primary" onClick={() => dispatch({ type: 'ENTER_A8', step: 1 })}>
          {COPY.a7.postedBtn}
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            dispatch({ type: 'SHOW_TOAST', message: COPY.a7.pickupToast });
            dispatch({ type: 'ENTER_A8', step: 1 });
          }}
        >
          {COPY.a7.noEnvelopeBtn}
        </Button>
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
