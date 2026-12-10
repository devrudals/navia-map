import { useEffect } from 'react';
import type { FlowAction, FlowState } from '../app/flow';
import { speak, stopSpeech } from '../app/speech';
import { COPY } from '../copy';
import { DEMO_NEARBY_PLACES } from '../demo';
import { Button } from '../components/Button';
import { ChoiceRow } from '../components/ChoiceRow';
import { TopBar } from '../components/TopBar';
import './N1.css';

export interface N1Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function N1({ state, dispatch, onLongPressLogo }: N1Props) {
  useEffect(() => {
    if (state.soundOn) {
      speak(
        COPY.n1.speakPrompt(DEMO_NEARBY_PLACES.map((p) => p.name)),
        { onBlocked: () => dispatch({ type: 'SET_SOUND_BLOCKED', blocked: true }) },
      );
    }
    return () => stopSpeech();
  }, [dispatch, state.soundOn]);

  return (
    <div className="screen n1-screen">
      <TopBar
        onBack={state.history.length > 0 ? () => dispatch({ type: 'BACK' }) : undefined}
        onLongPressLogo={onLongPressLogo}
        soundOn={state.soundOn}
        soundBlocked={state.soundBlocked}
        onToggleSound={() => {
          stopSpeech();
          dispatch({ type: 'TOGGLE_SOUND' });
        }}
      />

      <h1 className="screen-title">{COPY.n1.title}</h1>
      <p className="small-note n1-hint">{COPY.n1.choiceHint}</p>

      <div className="screen-body">
        {DEMO_NEARBY_PLACES.map((place) => (
          <ChoiceRow
            key={place.id}
            title={place.name}
            meta={place.walkLabel}
            description={place.reason}
            onClick={() => {
              dispatch({ type: 'SELECT_DESTINATION', destinationId: place.id });
              dispatch({ type: 'NAVIGATE', to: 'G2' });
            }}
          />
        ))}
      </div>

      <div className="screen-actions">
        <Button
          variant="secondary"
          onClick={() => dispatch({ type: 'NAVIGATE', to: 'G1' })}
        >
          {COPY.n1.moreBtn}
        </Button>
      </div>
    </div>
  );
}
