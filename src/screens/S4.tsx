import { Check } from 'lucide-react';
import type { FlowAction } from '../app/flow';
import { COPY } from '../copy';
import { BUTTON_ROLES, DEMO_DEVICE } from '../demo';
import { Button } from '../components/Button';
import { TopBar } from '../components/TopBar';
import './S4.css';

export interface S4Props {
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function S4({ dispatch, onLongPressLogo }: S4Props) {
  return (
    <div className="screen s4-screen">
      <TopBar onLongPressLogo={onLongPressLogo} />

      <div className="s4-center">
        <div className="s4-badge" aria-hidden="true">
          <Check size={36} strokeWidth={2} />
        </div>
        <h1 className="screen-title">{COPY.s4.title}</h1>
        <p className="small-note">{COPY.s4.nextHint}</p>
        <div className="s4-roles">
          <p><span>{COPY.h1.topPosition}</span>{COPY.h1.topAction(BUTTON_ROLES.top)}</p>
          <p><span>{COPY.h1.bottomPosition}</span>{COPY.h1.bottomAction(BUTTON_ROLES.bottom)}</p>
        </div>
        <p className="small-note">{COPY.s4.warrantyLine(DEMO_DEVICE.warrantyEndIn)}</p>
        <p className="small-note">{COPY.s4.serialLine(DEMO_DEVICE.serial)}</p>
      </div>

      <div className="screen-actions">
        <Button variant="primary" onClick={() => dispatch({ type: 'OPEN_APP_ICON' })}>
          {COPY.s4.doneBtn}
        </Button>
      </div>
    </div>
  );
}
