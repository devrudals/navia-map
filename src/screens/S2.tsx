import { useEffect, useState } from 'react';
import type { FlowAction, FlowState } from '../app/flow';
import { speak, stopSpeech } from '../app/speech';
import { COPY } from '../copy';
import { BUTTON_ROLES } from '../demo';
import { Button } from '../components/Button';
import { DeviceBack } from '../components/DeviceBack';
import { InfoPanel } from '../components/InfoPanel';
import { TopBar } from '../components/TopBar';
import './S2.css';

export interface S2Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function S2({ state, dispatch, onLongPressLogo }: S2Props) {
  const [readyForBottom, setReadyForBottom] = useState(state.setupBottomDone);

  useEffect(() => {
    if (!state.setupTopDone) {
      setReadyForBottom(false);
      return;
    }
    if (state.setupBottomDone) {
      setReadyForBottom(true);
      return;
    }
    const timer = window.setTimeout(() => setReadyForBottom(true), 1000);
    return () => window.clearTimeout(timer);
  }, [state.setupTopDone, state.setupBottomDone]);

  useEffect(() => {
    if (!state.soundOn) return;
    if (state.setupBottomDone && state.setupTopDone) {
      speak(COPY.s2.titleDone);
    } else if (state.setupTopDone && !readyForBottom) {
      speak(COPY.s2.topRole(BUTTON_ROLES.top));
    } else if (state.setupTopDone && readyForBottom) {
      speak(COPY.s2.titleBottom);
    } else {
      speak(COPY.s2.titleTop);
    }
    return () => stopSpeech();
  }, [readyForBottom, state.setupBottomDone, state.setupTopDone, state.soundOn]);

  const bothDone = state.setupTopDone && state.setupBottomDone;

  const title = bothDone
    ? COPY.s2.titleDone
    : state.setupTopDone && readyForBottom
      ? COPY.s2.titleBottom
      : COPY.s2.titleTop;

  const highlight: 'top' | 'bottom' | 'none' = bothDone
    ? 'none'
    : state.setupTopDone && readyForBottom
      ? 'bottom'
      : !state.setupTopDone
        ? 'top'
        : 'none';

  return (
    <div className="screen s2-screen">
      <TopBar
        onBack={() => dispatch({ type: 'BACK' })}
        onLongPressLogo={onLongPressLogo}
        soundOn={state.soundOn}
        soundBlocked={state.soundBlocked}
        onToggleSound={() => {
          stopSpeech();
          dispatch({ type: 'TOGGLE_SOUND' });
        }}
      />

      <h1 className="screen-title">{title}</h1>

      <div className="screen-body">
        <DeviceBack
          highlight={highlight}
          checkedTop={state.setupTopDone}
          checkedBottom={state.setupBottomDone}
          onPressTop={() => dispatch({ type: 'PRESS_PHYSICAL_BUTTON', position: 'top' })}
          onPressBottom={() => dispatch({ type: 'PRESS_PHYSICAL_BUTTON', position: 'bottom' })}
        />

        {state.setupTopDone || state.setupBottomDone ? (
          <InfoPanel
            value={
              state.setupTopDone
                ? COPY.s2.topRole(BUTTON_ROLES.top)
                : COPY.s2.bottomRole(BUTTON_ROLES.bottom)
            }
            note={
              state.setupBottomDone
                ? state.setupTopDone
                  ? COPY.s2.bottomRole(BUTTON_ROLES.bottom)
                  : undefined
                : COPY.s2.tapHint
            }
          />
        ) : (
          <p className="small-note s2-hint">{COPY.s2.tapHint}</p>
        )}
      </div>

      <div className="screen-actions">
        <Button
          variant="primary"
          disabled={!bothDone}
          onClick={() => dispatch({ type: 'NAVIGATE', to: 'S3' })}
        >
          {COPY.s2.nextBtn}
        </Button>
      </div>
    </div>
  );
}
