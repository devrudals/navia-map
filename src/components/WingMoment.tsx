import { COPY } from '../copy';
import './WingMoment.css';

export interface WingMomentProps {
  visible: boolean;
  triggerKey?: number;
}

export function WingMoment({ visible, triggerKey = 0 }: WingMomentProps) {
  if (!visible) return null;

  return (
    <div key={triggerKey} className="wing-moment" role="status" aria-live="polite">
      <img src={`${import.meta.env.BASE_URL}logos/nabia-wing.svg`} alt="" className="wing-moment__wing" aria-hidden="true" />
      <span className="wing-moment__text">{COPY.common.wingMessage}</span>
    </div>
  );
}
