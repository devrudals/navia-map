import { useEffect } from 'react';
import type { FlowAction, FlowState } from '../app/flow';
import { speak, stopSpeech } from '../app/speech';
import { hasRealRoute } from '../app/route';
import { COPY } from '../copy';
import { DEMO_USER, getDestinationById } from '../demo';
import { Button } from '../components/Button';
import { InfoPanel } from '../components/InfoPanel';
import { OpenMap } from '../components/OpenMap';
import { TopBar } from '../components/TopBar';
import './G2.css';

export interface G2Props {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function G2({ state, dispatch, onLongPressLogo }: G2Props) {
  const dest = getDestinationById(state.guideDestinationId);

  useEffect(() => {
    if (state.soundOn) {
      speak(COPY.g2.speakPrompt(dest.destinationWithParticle, dest.durationLabel, dest.distanceLabel), {
        onBlocked: () => dispatch({ type: 'SET_SOUND_BLOCKED', blocked: true }),
      });
    }
    return () => stopSpeech();
  }, [dest.destinationWithParticle, dest.distanceLabel, dest.durationLabel, dispatch, state.soundOn]);

  const handleOtherPlace = () => {
    const prev = state.history[state.history.length - 1];
    if (prev === 'N1') {
      dispatch({ type: 'BACK' });
    } else {
      dispatch({ type: 'NAVIGATE', to: 'G1', pushHistory: false });
    }
  };

  return (
    <div className="screen g2-screen">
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

      <h1 className="screen-title">{COPY.g2.title(dest.destinationWithParticle)}</h1>

      <div className="screen-body">
        <InfoPanel
          label={dest.name}
          value={`${dest.durationLabel} · ${dest.distanceLabel}`}
          note={COPY.g2.startNote(DEMO_USER.homeShort)}
        />
        <div className="g2-overview">
          <h2>{COPY.g2.overviewTitle}</h2>
          <p>{COPY.g2.firstStep(dest.steps[0])}</p>
          {hasRealRoute(dest.id) ? (
            <OpenMap stepIndex={0} destinationName={dest.name} useRealRoute />
          ) : null}
        </div>
      </div>

      <div className="screen-actions">
        <Button variant="primary" onClick={() => dispatch({ type: 'START_GUIDE' })}>
          {COPY.g2.goBtn}
        </Button>
        <Button variant="secondary" onClick={handleOtherPlace}>
          {COPY.g2.otherBtn}
        </Button>
      </div>
    </div>
  );
}
