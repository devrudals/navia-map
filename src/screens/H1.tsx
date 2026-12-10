import type { FlowAction, FlowState } from '../app/flow';
import { COPY } from '../copy';
import { BUTTON_ROLES, DEMO_DEVICE, getWarrantyEndLabel } from '../demo';
import { Button } from '../components/Button';
import { ChoiceRow } from '../components/ChoiceRow';
import { TopBar } from '../components/TopBar';
import './H1.css';

export interface H1Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function H1({ state, dispatch, onLongPressLogo }: H1Props) {
  const isFree = state.scenario === 'warranty_in' || state.warrantyRenewed;
  const warrantyDate = getWarrantyEndLabel(state.scenario);

  return (
    <div className="screen h1-screen">
      <TopBar showLogo onLongPressLogo={onLongPressLogo} />

      <h1 className="screen-title">{COPY.h1.title}</h1>
      <p className="small-note h1-hint">{COPY.h1.buttonHint}</p>

      <div className="screen-body">
        {state.asActive ? (
          <ChoiceRow
            title={COPY.h1.activeAsTitle}
            description={COPY.h1.activeAsDesc}
            onClick={() => dispatch({ type: 'NAVIGATE', to: 'A8' })}
          />
        ) : null}

        <section className="h1-section h1-section--start" aria-labelledby="h1-start-title">
          <h2 id="h1-start-title" className="h1-section__title">{COPY.h1.sectionButtons}</h2>
          <div className="h1-product-actions">
            <img src={`${import.meta.env.BASE_URL}products/navia-device.png`} alt="나비아 기기" />
            <div className="h1-roles">
              <button className="h1-role" onClick={()=>dispatch({type:'PRESS_PHYSICAL_BUTTON',position:'top'})}><span className="h1-role__position">나비 버튼</span><strong>{COPY.h1.topAction(BUTTON_ROLES.top)}</strong></button>
              <button className="h1-role" onClick={()=>dispatch({type:'PRESS_PHYSICAL_BUTTON',position:'bottom'})}><span className="h1-role__position">돋보기 버튼</span><strong>{COPY.h1.bottomAction(BUTTON_ROLES.bottom)}</strong></button>
            </div>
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

        <section className="h1-section h1-section--device">
          <h2 className="h1-section__title">{COPY.h1.sectionWarranty}</h2>
          <p className={isFree ? 'h1-warranty__main' : 'h1-warranty__expired'}>
            {state.warrantyRenewed
              ? COPY.h1.warrantyRenewed
              : isFree ? COPY.h1.warrantyIn(warrantyDate) : COPY.h1.warrantyOut(warrantyDate)}
          </p>
          {!isFree ? <p className="small-note">{COPY.h1.warrantyOutSub}</p> : null}
          <p className="small-note">{COPY.h1.serialLabel(DEMO_DEVICE.serial)}</p>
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
