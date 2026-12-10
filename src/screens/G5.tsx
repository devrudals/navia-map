import { useEffect } from 'react';
import { Check } from 'lucide-react';
import type { FlowAction, FlowState } from '../app/flow';
import { speak, stopSpeech } from '../app/speech';
import { COPY } from '../copy';
import { getDestinationById } from '../demo';
import { Button } from '../components/Button';
import { TopBar } from '../components/TopBar';
import './G5.css';

export interface G5Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function G5({ state, dispatch, onLongPressLogo }: G5Props) {
  const dest = getDestinationById(state.guideDestinationId);

  useEffect(() => {
    if (state.soundOn) {
      speak(COPY.g5.speakPrompt(dest.name), {
        onBlocked: () => dispatch({ type: 'SET_SOUND_BLOCKED', blocked: true }),
      });
    }
    return () => stopSpeech();
  }, [dest.name, dispatch, state.soundOn]);

  return (
    <div className="screen g5-screen">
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

      <div className="g5-center">
        <div className="g5-badge" aria-hidden="true">
          <Check size={36} strokeWidth={2} />
        </div>
        <h1 className="screen-title">{COPY.g5.title}</h1>
        <p className="g5-place">{dest.name}</p>
        <p className="g5-duration">{COPY.g5.walked(dest.totalMinutes)}</p>
        <p className="small-note">{COPY.g5.savedNote}</p>
      </div>

      <div className="screen-actions">
        <Button variant="primary" onClick={() => dispatch({ type: 'OPEN_APP_ICON' })}>
          {COPY.g5.doneBtn}
        </Button>
        <Button
          variant="secondary"
          onClick={() => dispatch({ type: 'SHOW_TOAST', message: COPY.g5.homeToast })}
        >
          {COPY.g5.homeBtn}
        </Button>
      </div>
    </div>
  );
}
