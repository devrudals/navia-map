import { useEffect } from 'react';
import type { FlowAction, FlowState } from '../app/flow';
import { speak, stopSpeech } from '../app/speech';
import { COPY } from '../copy';
import { Button } from '../components/Button';
import { InfoPanel } from '../components/InfoPanel';
import { TopBar } from '../components/TopBar';

export interface G4Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  captureMode: boolean;
  onLongPressLogo: () => void;
}

export function G4({ state, dispatch, captureMode, onLongPressLogo }: G4Props) {
  useEffect(() => {
    if (state.soundOn) {
      speak(COPY.g4.title, {
        onBlocked: () => dispatch({ type: 'SET_SOUND_BLOCKED', blocked: true }),
      });
    }
    if (captureMode) {
      return () => stopSpeech();
    }
    const timer = window.setTimeout(() => {
      dispatch({ type: 'RETURN_FROM_G4' });
    }, 2000);
    return () => {
      window.clearTimeout(timer);
      stopSpeech();
    };
  }, [captureMode, dispatch, state.soundOn]);

  return (
    <div className="screen">
      <TopBar
        showLogo
        onLongPressLogo={onLongPressLogo}
        soundOn={state.soundOn}
        soundBlocked={state.soundBlocked}
        onToggleSound={() => {
          stopSpeech();
          dispatch({ type: 'TOGGLE_SOUND' });
        }}
      />

      <h1 className="screen-title">{COPY.g4.title}</h1>

      <div className="screen-body">
        <InfoPanel value={COPY.g4.panelValue} note={COPY.g4.panelNote} />
      </div>

      <div className="screen-actions">
        <Button variant="secondary" onClick={() => dispatch({ type: 'RETURN_FROM_G4' })}>
          {COPY.g4.returnNowBtn}
        </Button>
      </div>
    </div>
  );
}
