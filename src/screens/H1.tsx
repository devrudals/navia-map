import type { FlowAction, FlowState } from '../app/flow';
import { COPY } from '../copy';
import { BUTTON_ROLES, DEMO_DEVICE, getWarrantyEndLabel } from '../demo';
import { Button } from '../components/Button';
import { ChoiceRow } from '../components/ChoiceRow';
import { InfoPanel } from '../components/InfoPanel';
import { TopBar } from '../components/TopBar';
import './H1.css';

export interface H1Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function H1({ state, dispatch, onLongPressLogo }: H1Props) {
  const isFree = state.scenario === 'warranty_in' || state.warrantyRenewed;
  const warrantyDate = getWarrantyEndLabel(state.scenario, state.warrantyRenewed, state.asReason);

  return (
    <div className="screen h1-screen">
      <TopBar showLogo onLongPressLogo={onLongPressLogo} />

      <h1 className="screen-title">{COPY.h1.title}</h1>

      <div className="screen-body">
        <InfoPanel value={COPY.h1.buttonHintTop(BUTTON_ROLES.top)} />

        {state.asActive ? (
          <ChoiceRow
            title={COPY.h1.activeAsTitle}
            description={COPY.h1.activeAsDesc}
            onClick={() => dispatch({ type: 'NAVIGATE', to: 'A8' })}
          />
        ) : null}

        <section className="h1-section">
          <h2 className="h1-section__title">{COPY.h1.sectionButtons}</h2>
          <div className="h1-rows">
            <div className="h1-row">
              <span className="h1-row__name">{COPY.h1.topButtonLabel(BUTTON_ROLES.top)}</span>
              <span className="h1-row__status">{COPY.h1.statusNormal}</span>
            </div>
            <div className="h1-row">
              <span className="h1-row__name">{COPY.h1.bottomButtonLabel(BUTTON_ROLES.bottom)}</span>
              <span className="h1-row__status">{COPY.h1.statusNormal}</span>
            </div>
          </div>
          <p className="small-note">{COPY.h1.lastPressed(DEMO_DEVICE.lastPressed)}</p>
        </section>

        <section className="h1-section">
          <h2 className="h1-section__title">{COPY.h1.sectionWarranty}</h2>
          <div className="h1-warranty">
            {isFree ? (
              <p className="h1-warranty__main">{COPY.h1.warrantyIn(warrantyDate)}</p>
            ) : (
              <>
                <p className="h1-warranty__expired">{COPY.h1.warrantyOut(warrantyDate)}</p>
                <p className="h1-warranty__sub">{COPY.h1.warrantyOutSub}</p>
              </>
            )}
            <p className="small-note">{COPY.h1.serialLabel(DEMO_DEVICE.serial)}</p>
          </div>
        </section>

        <section className="h1-section">
          <h2 className="h1-section__title">{COPY.h1.sectionVisited}</h2>
          <ul className="h1-visited">
            {state.visitedPlaces.map((item) => (
              <li key={`${item.date}-${item.name}`} className="h1-visited__item">
                <span className="h1-visited__date">{item.date}</span>
                <span className="h1-visited__name">{item.name}</span>
              </li>
            ))}
          </ul>
          <p className="small-note">{COPY.h1.localOnlyNote}</p>
        </section>
      </div>

      <div className="screen-actions">
        <Button variant="secondary" onClick={() => dispatch({ type: 'NAVIGATE', to: 'A1' })}>
          {COPY.h1.brokenBtn}
        </Button>
      </div>
    </div>
  );
}
