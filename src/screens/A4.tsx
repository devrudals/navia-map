import type { FlowAction, FlowState } from '../app/flow';
import { COPY } from '../copy';
import { DEMO_DEVICE } from '../demo';
import { Button } from '../components/Button';
import { CallLink } from '../components/CallLink';
import { InfoPanel } from '../components/InfoPanel';
import { TopBar } from '../components/TopBar';

export interface A4Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function A4({ state, dispatch, onLongPressLogo }: A4Props) {
  const isInWarranty = state.scenario === 'warranty_in' || state.warrantyRenewed;
  const isFree = isInWarranty && state.asReason === 'no_response';

  const reasonLine =
    state.asReason === 'broken'
      ? COPY.a4.reasonBroken
      : state.asReason === 'lost'
        ? COPY.a4.reasonLost
        : isInWarranty
          ? state.warrantyRenewed
            ? COPY.a4.reasonRenewed
            : COPY.a4.reasonFree(DEMO_DEVICE.warrantyEndIn)
          : COPY.a4.reasonExpired(DEMO_DEVICE.warrantyEndOut);

  return (
    <div className="screen">
      <TopBar onBack={() => dispatch({ type: 'BACK' })} onLongPressLogo={onLongPressLogo} />

      <h1 className="screen-title">{isFree ? COPY.a4.freeTitle : COPY.a4.paidTitle}</h1>

      <div className="screen-body">
        <InfoPanel value={reasonLine} note={COPY.a4.commonNote} />
        <p className="small-note">{state.asReason==='lost'?'결제를 확인한 뒤 새 기기를 보내 드려요.':'교체를 접수하면 기존 기기를 방문 수거하고 새 기기를 보내 드려요.'}</p>
      </div>

      <div className="screen-actions">
        {isFree ? (
          <Button variant="primary" onClick={() => dispatch({ type: 'ENTER_A7' })}>
            {COPY.a4.freeBtn}
          </Button>
        ) : (
          <Button variant="primary" onClick={() => dispatch({ type: 'NAVIGATE', to: 'A5' })}>
            {COPY.a4.paidBtn}
          </Button>
        )}
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
