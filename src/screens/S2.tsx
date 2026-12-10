import { useEffect, useState } from 'react';
import type { FlowAction, FlowState } from '../app/flow';
import { afterSpeech, speak, stopSpeech } from '../app/speech';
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
    // 위 버튼 역할 안내가 끝까지 나온 뒤 아래 버튼 차례로 넘어간다
    return afterSpeech(1000, () => setReadyForBottom(true));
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
      {!state.setupTopDone && <p className="small-note">{COPY.s2.tapHint}</p>}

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
              state.setupTopDone && state.setupBottomDone
                ? COPY.s2.bottomRole(BUTTON_ROLES.bottom)
                : undefined
            }
          />
        ) : (
          <p className="small-note s2-hint demo-only-hint">화면 속 기기 버튼으로 시연할 수 있어요.</p>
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
