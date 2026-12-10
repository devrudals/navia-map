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
  captureMode: boolean;
  onLongPressLogo: () => void;
}

export function G1({ state, dispatch, captureMode, onLongPressLogo }: G1Props) {
  const [phase, setPhase] = useState<'idle' | 'listening' | 'heard'>('idle');
  const startTimerRef = useRef<number | null>(null);
  const fillTimerRef = useRef<number | null>(null);
  const navTimerRef = useRef<number | null>(null);
  const startedRef = useRef(false);

  const clearTimers = () => {
    if (startTimerRef.current !== null) {
      window.clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    if (fillTimerRef.current !== null) {
      window.clearTimeout(fillTimerRef.current);
      fillTimerRef.current = null;
    }
    if (navTimerRef.current !== null) {
      window.clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
  };

  const finishVoiceFlow = useCallback(() => {
    clearTimers();
    dispatch({ type: 'SELECT_DESTINATION', destinationId: DEFAULT_DESTINATION.id });
    dispatch({ type: 'NAVIGATE', to: 'G2' });
  }, [dispatch]);

  const beginListening = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    clearTimers();
    setPhase('listening');

    fillTimerRef.current = window.setTimeout(() => {
      setPhase('heard');
      dispatch({ type: 'SELECT_DESTINATION', destinationId: DEFAULT_DESTINATION.id });
      if (state.soundOn) {
        speak(COPY.g1.heardSpeak(DEFAULT_DESTINATION.name), {
          onBlocked: () => dispatch({ type: 'SET_SOUND_BLOCKED', blocked: true }),
        });
      }
      navTimerRef.current = window.setTimeout(finishVoiceFlow, 1000);
    }, 2500);
  }, [dispatch, finishVoiceFlow, state.soundOn]);

  useEffect(() => {
    if (state.soundOn) {
      speak(COPY.g1.speakPrompt, {
        onBlocked: () => dispatch({ type: 'SET_SOUND_BLOCKED', blocked: true }),
      });
    }
    if (!captureMode) {
      startTimerRef.current = window.setTimeout(beginListening, 1500);
    }
    return () => {
      clearTimers();
      stopSpeech();
    };
  }, [beginListening, captureMode, dispatch, state.soundOn]);

  const handlePressRing = useCallback(() => {
    dispatch({ type: 'SET_SOUND_BLOCKED', blocked: false });
    if (phase === 'idle') {
      beginListening();
      return;
    }
    finishVoiceFlow();
  }, [beginListening, dispatch, finishVoiceFlow, phase]);

  useEffect(() => {
    if (state.g1DemoTrigger > 0) {
      handlePressRing();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.g1DemoTrigger]);

  const label = phase === 'listening' ? COPY.g1.listeningLabel : COPY.g1.idleLabel;
  const transcript = phase === 'heard' ? DEMO_SUPPORT.speechSample : undefined;

  return (
    <div className="screen g1-screen">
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

      <h1 className="screen-title">{COPY.g1.title}</h1>

      <div className="g1-center">
        <ListeningRing
          listening={phase === 'listening'}
          label={label}
          transcript={transcript}
          onPress={handlePressRing}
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
