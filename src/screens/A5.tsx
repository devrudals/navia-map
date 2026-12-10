import { useState } from 'react';
import { Button } from '../components/Button';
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
  const [confirm,setConfirm]=useState(false);
  const handleNaverPay = () => {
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
          onClick={()=>setConfirm(true)}
        />
        <ChoiceRow
          title={COPY.a5.bankTitle}
          description={COPY.a5.bankDesc}
          onClick={() => dispatch({ type: 'NAVIGATE', to: 'A6' })}
        />
      </div>

      <div className="screen-actions">
        {confirm&&<><p className="small-note">교체 비용 9,900원 · 네이버페이 결제 확인 후 진행해요.</p><Button variant="primary" onClick={handleNaverPay}>결제 완료 (시연)</Button></>}
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
