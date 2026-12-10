import type { FlowAction } from '../app/flow';
import { COPY } from '../copy';
import { DEMO_DEVICE } from '../demo';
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
        <img className="s4-symbol" src={`${import.meta.env.BASE_URL}logos/navia-symbol2-white.svg`} alt="" />
        <h1 className="screen-title">{COPY.s4.title}</h1>
        <p className="small-note">{COPY.s4.nextHint}</p>
        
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
