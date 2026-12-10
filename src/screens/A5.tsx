import type { FlowAction, FlowState } from '../app/flow';
import { COPY } from '../copy';
import { CallLink } from '../components/CallLink';
import { ChoiceRow } from '../components/ChoiceRow';
import { TopBar } from '../components/TopBar';
import './A5.css';

export interface A5Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function A5({ state, dispatch, onLongPressLogo }: A5Props) {
  const handleNaverPay = () => {
    dispatch({ type: 'SHOW_TOAST', message: COPY.a5.naverToast });
    if (state.asReason === 'lost') {
      dispatch({ type: 'ENTER_A8', step: 0 });
    } else {
      dispatch({ type: 'ENTER_A7' });
    }
  };

  return (
    <div className="screen">
      <TopBar onBack={() => dispatch({ type: 'BACK' })} onLongPressLogo={onLongPressLogo} />

      <h1 className="screen-title">{COPY.a5.title}</h1>

      <div className="screen-body">
        <ChoiceRow
          title={COPY.a5.naverTitle}
          description={COPY.a5.naverDesc}
          onClick={handleNaverPay}
        />
        <ChoiceRow
          title={COPY.a5.bankTitle}
          description={COPY.a5.bankDesc}
          onClick={() => dispatch({ type: 'NAVIGATE', to: 'A6' })}
        />
        <p className="a5-no-cash">{COPY.a5.noCashNote}</p>
      </div>

      <div className="screen-actions">
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
