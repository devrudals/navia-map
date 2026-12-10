import { Copy } from 'lucide-react';
import type { FlowAction, FlowState } from '../app/flow';
import { COPY } from '../copy';
import { DEMO_DEVICE, DEMO_SUPPORT, DEMO_USER } from '../demo';
import { Button } from '../components/Button';
import { CallLink } from '../components/CallLink';
import { InfoPanel } from '../components/InfoPanel';
import { TopBar } from '../components/TopBar';
import './A6.css';

export interface A6Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function A6({ state, dispatch, onLongPressLogo }: A6Props) {
  const handleCopy = () => {
    try {
      void navigator.clipboard?.writeText(DEMO_SUPPORT.bankAccount);
    } catch {
      // 클립보드 권한이 없는 환경에서는 토스트만 표시
    }
    dispatch({ type: 'SHOW_TOAST', message: COPY.a6.copiedToast });
  };

  const handleSent = () => {
    if (state.asReason === 'lost') {
      dispatch({ type: 'ENTER_A8', step: 0 });
    } else {
      dispatch({ type: 'ENTER_A7' });
    }
  };

  return (
    <div className="screen a6-screen">
      <TopBar onBack={() => dispatch({ type: 'BACK' })} onLongPressLogo={onLongPressLogo} />

      <h1 className="screen-title">{COPY.a6.title}</h1>

      <div className="screen-body">
        <InfoPanel
          label={COPY.a6.label}
          value={
            <div className="a6-account">
              <div>{DEMO_SUPPORT.bankAccount}</div>
              <div className="a6-account__sub">
                {COPY.a6.holderAndPrice(DEMO_SUPPORT.bankHolder, DEMO_SUPPORT.paidPrice)}
              </div>
            </div>
          }
          note={COPY.a6.guideNote(DEMO_DEVICE.serial, DEMO_USER.name)}
        />

        <Button variant="secondary" onClick={handleCopy}>
          <Copy size={20} strokeWidth={2} aria-hidden="true" />
          <span>{COPY.a6.copyBtn}</span>
        </Button>
      </div>

      <div className="screen-actions">
        <Button variant="primary" onClick={handleSent}>
          {COPY.a6.sentBtn}
        </Button>
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
