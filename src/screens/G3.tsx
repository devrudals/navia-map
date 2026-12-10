import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import type { FlowAction, FlowState } from '../app/flow';
import { speak, stopSpeech } from '../app/speech';
import { COPY } from '../copy';
import { getDestinationById } from '../demo';
import { Button } from '../components/Button';
import { OpenMap } from '../components/OpenMap';
import { TopBar } from '../components/TopBar';
import { WingMoment } from '../components/WingMoment';
import './G3.css';

export interface G3Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function G3({ state, dispatch, onLongPressLogo }: G3Props) {
  const dest = getDestinationById(state.guideDestinationId);
  const stepText = dest.steps[state.guideStep] ?? dest.steps[0];
  const remainingMin = dest.remainingMinutes[state.guideStep] ?? 1;
  const [wingVisible, setWingVisible] = useState(state.wingPinned);

  useEffect(() => {
    if (state.wingPinned) {
      setWingVisible(true);
      return;
    }
    if (state.wingKey === 0) {
      setWingVisible(false);
      return;
    }
    setWingVisible(true);
    const timer = window.setTimeout(() => setWingVisible(false), 2000);
    return () => window.clearTimeout(timer);
  }, [state.wingKey, state.wingPinned]);

  useEffect(() => {
    if (state.soundOn) {
      speak(stepText, {
        onBlocked: () => dispatch({ type: 'SET_SOUND_BLOCKED', blocked: true }),
      });
    }
    return () => stopSpeech();
  }, [dispatch, state.guideStep, state.soundOn, state.speechTrigger, stepText]);

  const handleReplay = () => {
    dispatch({ type: 'SET_SOUND_BLOCKED', blocked: false });
    if (!state.soundOn) {
      dispatch({ type: 'TOGGLE_SOUND' });
    }
    speak(stepText);
  };

  return (
    <div className="screen g3-screen">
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

      <p className="g3-progress">
        {COPY.g3.progress(state.guideStep + 1, dest.steps.length, remainingMin)}
      </p>

      <div className="g3-wing-slot">
        <WingMoment visible={wingVisible} triggerKey={state.wingKey} />
      </div>

      <p className="g3-step">{stepText}</p>

      <div className="g3-controls">
        <Button variant="secondary" onClick={handleReplay}>
          <Volume2 size={22} strokeWidth={2} aria-hidden="true" />
          <span>{COPY.g3.replayBtn}</span>
        </Button>

        <OpenMap
          stepIndex={state.guideStep}
          destinationName={dest.name}
          useRealRoute={dest.id === 'aramnuri' || dest.id === 'aram-museum'}
        />

        <Button
          variant="text"
          onClick={() => {
            stopSpeech();
            dispatch({ type: 'OPEN_APP_ICON' });
          }}
        >
          {COPY.g3.stopBtn}
        </Button>
      </div>
    </div>
  );
}
