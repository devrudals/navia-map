import type { FlowAction, FlowState } from '../app/flow';
import { COPY } from '../copy';
import './DemoPanel.css';

export interface DemoPanelProps {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  variant: 'sidebar' | 'sheet';
  onClose?: () => void;
}

export function DemoPanel({ state, dispatch, variant, onClose }: DemoPanelProps) {
  const act = (action: FlowAction) => {
    dispatch(action);
    if (variant === 'sheet' && onClose) {
      onClose();
    }
  };

  return (
    <aside className={`demo-panel demo-panel--${variant}`} aria-label={COPY.demoPanel.title}>
      <div className="demo-panel__header">
        <span className="demo-panel__title">{COPY.demoPanel.title} · {state.screen}</span>
        {variant === 'sheet' && onClose ? (
          <button type="button" className="demo-panel__close" onClick={onClose}>
            {COPY.demoPanel.mobileClose}
          </button>
        ) : null}
      </div>

      <div className="demo-panel__group">
        <div className="demo-panel__label">{COPY.demoPanel.groupButtons}</div>
        <div className="demo-panel__row">
          <button
            type="button"
            className="demo-panel__btn"
            onClick={() => act({ type: 'PRESS_PHYSICAL_BUTTON', position: 'top' })}
          >
            {COPY.demoPanel.topBtn}
          </button>
          <button
            type="button"
            className="demo-panel__btn"
            onClick={() => act({ type: 'PRESS_PHYSICAL_BUTTON', position: 'bottom' })}
          >
            {COPY.demoPanel.bottomBtn}
          </button>
          <button
            type="button"
            className="demo-panel__btn"
            onClick={() => act({ type: 'OPEN_APP_ICON' })}
          >
            {COPY.demoPanel.appIcon}
          </button>
        </div>
      </div>

      <div className="demo-panel__group">
        <div className="demo-panel__label">{COPY.demoPanel.groupScenario}</div>
        <div className="demo-panel__row">
          <button
            type="button"
            className={`demo-panel__btn ${state.scenario === 'warranty_in' ? 'is-active' : ''}`}
            onClick={() => dispatch({ type: 'SET_SCENARIO', scenario: 'warranty_in' })}
          >
            {COPY.demoPanel.warrantyIn}
          </button>
          <button
            type="button"
            className={`demo-panel__btn ${state.scenario === 'warranty_out' ? 'is-active' : ''}`}
            onClick={() => dispatch({ type: 'SET_SCENARIO', scenario: 'warranty_out' })}
          >
            {COPY.demoPanel.warrantyOut}
          </button>
        </div>
      </div>

      <div className="demo-panel__group">
        <div className="demo-panel__label">{COPY.demoPanel.groupGuide}</div>
        <div className="demo-panel__row">
          <button
            type="button"
            className="demo-panel__btn"
            onClick={() => act({ type: 'NEXT_STEP' })}
          >
            {COPY.demoPanel.nextStep}
          </button>
          <button
            type="button"
            className="demo-panel__btn"
            onClick={() => act({ type: 'OFF_ROUTE' })}
          >
            {COPY.demoPanel.offRoute}
          </button>
        </div>
      </div>

      <div className="demo-panel__group">
        <div className="demo-panel__label">{COPY.demoPanel.groupCheck}</div>
        <div className="demo-panel__row">
          <button
            type="button"
            className={`demo-panel__btn ${state.checkMode === 'ok' ? 'is-active' : ''}`}
            onClick={() => dispatch({ type: 'SET_CHECK_MODE', mode: 'ok' })}
          >
            {COPY.demoPanel.checkOk}
          </button>
          <button
            type="button"
            className={`demo-panel__btn ${state.checkMode === 'ng' ? 'is-active' : ''}`}
            onClick={() => dispatch({ type: 'SET_CHECK_MODE', mode: 'ng' })}
          >
            {COPY.demoPanel.checkNg}
          </button>
        </div>
      </div>

      <div className="demo-panel__group">
        <div className="demo-panel__label">{COPY.demoPanel.groupJump}</div>
        <div className="demo-panel__row">
          <button
            type="button"
            className="demo-panel__btn"
            onClick={() => act({ type: 'NAVIGATE', to: 'S1' })}
          >
            {COPY.demoPanel.firstSetup}
          </button>
          <button
            type="button"
            className="demo-panel__btn"
            onClick={() => act({ type: 'NAVIGATE', to: 'KIT' })}
          >
            {COPY.demoPanel.openKit}
          </button>
          <button
            type="button"
            className="demo-panel__btn"
            onClick={() => act({ type: 'RESET', initialScreen: 'H1' })}
          >
            {COPY.demoPanel.reset}
          </button>
        </div>
      </div>
    </aside>
  );
}
