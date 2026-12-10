import { BatteryMedium } from 'lucide-react';
import { COPY } from '../copy';

export interface PhoneHomeScreenProps {
  registered: boolean;
  onOpenNabia: () => void;
}

const GENERIC_GRID_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7];
const GENERIC_DOCK_SLOTS = [0, 1, 2, 3];

export function PhoneHomeScreen({ registered, onOpenNabia }: PhoneHomeScreenProps) {
  return (
    <div className="phone-home" aria-label="스마트폰 홈 화면">
      <div className="phone-status-bar">
        <span className="phone-status-bar__time">{COPY.stage.lockTime}</span>
        <BatteryMedium size={22} strokeWidth={2} className="phone-status-bar__battery" aria-hidden="true" />
      </div>

      <div className="phone-home__grid" aria-hidden="true">
        {GENERIC_GRID_SLOTS.map((slot) => (
          <div key={slot} className="phone-home__app-tile" />
        ))}
      </div>

      <div className="phone-home__nabia-slot">
        {registered ? (
          <button
            type="button"
            className="phone-home__nabia-btn"
            onClick={onOpenNabia}
          >
            <span className="phone-home__nabia-icon">
              <img src={`${import.meta.env.BASE_URL}logos/nabia-symbol.svg`} alt="" width={40} height={40} />
            </span>
            <span className="phone-home__nabia-label">{COPY.stage.homeNabiaIcon}</span>
          </button>
        ) : null}
      </div>

      <div className="phone-home__dock" aria-hidden="true">
        {GENERIC_DOCK_SLOTS.map((slot) => (
          <div key={slot} className="phone-home__dock-tile" />
        ))}
      </div>
    </div>
  );
}
