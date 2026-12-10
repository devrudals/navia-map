import { useCallback, useEffect, useRef, useState } from 'react';
import type { FlowAction, FlowState } from '../app/flow';
import { speak, stopSpeech } from '../app/speech';
import { COPY } from '../copy';
import { DEFAULT_DESTINATION, DEMO_SUPPORT } from '../demo';
import { Button } from '../components/Button';
import { ListeningRing } from '../components/ListeningRing';
import { TopBar } from '../components/TopBar';
import './G1.css';

export interface G1Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function G1({ state, dispatch, onLongPressLogo }: G1Props) {
  const [phase, setPhase] = useState<'idle' | 'listening' | 'heard'>('idle');
  const timerRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (doneTimerRef.current !== null) {
      window.clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (state.soundOn) {
      speak(COPY.g1.speakPrompt, {
        onBlocked: () => dispatch({ type: 'SET_SOUND_BLOCKED', blocked: true }),
      });
    }
    return () => {
      clearTimers();
      stopSpeech();
    };
  }, [dispatch, state.soundOn]);

  const finishVoiceFlow = useCallback(() => {
    clearTimers();
    dispatch({ type: 'SELECT_DESTINATION', destinationId: DEFAULT_DESTINATION.id });
    dispatch({ type: 'NAVIGATE', to: 'G2' });
  }, [dispatch]);

  const startVoiceFlow = useCallback(() => {
    if (phase === 'listening') {
      setPhase('heard');
      finishVoiceFlow();
      return;
    }
    if (phase === 'heard') {
      finishVoiceFlow();
      return;
    }

    clearTimers();
    stopSpeech();
    dispatch({ type: 'SET_SOUND_BLOCKED', blocked: false });
    setPhase('listening');

    timerRef.current = window.setTimeout(() => {
      setPhase('heard');
      dispatch({ type: 'SELECT_DESTINATION', destinationId: DEFAULT_DESTINATION.id });
      if (state.soundOn) {
        speak(COPY.g1.heardSpeak(DEFAULT_DESTINATION.name), {
          onEnd: () => {
            doneTimerRef.current = window.setTimeout(finishVoiceFlow, 400);
          },
        });
        doneTimerRef.current = window.setTimeout(finishVoiceFlow, 1400);
      } else {
        doneTimerRef.current = window.setTimeout(finishVoiceFlow, 900);
      }
    }, 1400);
  }, [dispatch, finishVoiceFlow, phase, state.soundOn]);

  useEffect(() => {
    if (state.g1DemoTrigger > 0) {
      startVoiceFlow();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.g1DemoTrigger]);

  const label = phase === 'listening' ? COPY.g1.listeningLabel : COPY.g1.idleLabel;
  const transcript = phase === 'heard' ? DEMO_SUPPORT.speechSample : undefined;

  return (
    <div className="screen g1-screen">
      <TopBar
        onBack={state.history.length > 0 ? () => dispatch({ type: 'BACK' }) : undefined}
        showLogo={state.history.length === 0}
        onLongPressLogo={onLongPressLogo}
        soundOn={state.soundOn}
        soundBlocked={state.soundBlocked}
        onToggleSound={() => {
          stopSpeech();
          dispatch({ type: 'TOGGLE_SOUND' });
        }}
      />

      <h1 className="screen-title">{COPY.g1.title}</h1>

      <div className="g1-center">
        <ListeningRing
          listening={phase === 'listening'}
          label={label}
          transcript={transcript}
          onPress={startVoiceFlow}
        />
      </div>

      <div className="screen-actions">
        <Button
          variant="secondary"
          onClick={() => dispatch({ type: 'SHOW_TOAST', message: COPY.g1.favoritesToast })}
        >
          {COPY.g1.favoritesBtn}
        </Button>
      </div>
    </div>
  );
}
