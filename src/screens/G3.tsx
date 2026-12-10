import { useEffect, useRef, useState } from 'react';
import { ArrowUp, CornerUpLeft, CornerUpRight, Volume2 } from 'lucide-react';
import type { FlowAction, FlowState } from '../app/flow';
import {
  ORIENT_MS,
  ORIENT_START_OFFSET,
  hasRealRoute,
  segmentMeters,
  turnAtStep,
} from '../app/route';
import { afterSpeech, speak, stopSpeech } from '../app/speech';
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
  const visualStep = dest.visualSteps[state.guideStep] ?? dest.visualSteps[0];
  const remainingMin = dest.remainingMinutes[state.guideStep] ?? 1;
  const realRoute = hasRealRoute(dest.id);
  const orienting = !state.oriented;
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

  /* ---------- 방향 맞추기 ----------
     실제 앱에서는 폰 나침반으로 '지금 보는 방향'과 첫 길 방향의 차이를 화살표로 보여 준다.
     프로토타입은 사람이 천천히 몸을 돌리는 모습을 흉내 낸다(ORIENT_MS 동안). */
  const [orientLeft, setOrientLeft] = useState(ORIENT_START_OFFSET);
  useEffect(() => {
    if (!orienting) return undefined;
    setOrientLeft(ORIENT_START_OFFSET);
    if (state.soundOn) {
      speak(COPY.g3.orientSpeak, {
        onBlocked: () => dispatch({ type: 'SET_SOUND_BLOCKED', blocked: true }),
      });
    }
    let raf = 0;
    let cancelWait = () => undefined as void;
    const t0 = performance.now();
    const tick = (now: number) => {
      const u = Math.min(1, (now - t0) / ORIENT_MS);
      const eased = 1 - (1 - u) ** 3;
      setOrientLeft(ORIENT_START_OFFSET * (1 - eased));
      if (u < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        // 앞 안내가 끝까지 나온 뒤 '좋아요'를 말하고, 그 말도 끝나면 첫 안내로 넘어간다
        if (state.soundOn) speak(COPY.g3.orientDoneSpeak, { queue: true });
        cancelWait = afterSpeech(1200, () => dispatch({ type: 'SET_ORIENTED' }));
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      cancelWait();
      stopSpeech();
    };
    // 방향 맞추기는 안내를 시작할 때 한 번
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orienting]);

  /* ---------- 단계 안내 음성 ---------- */
  useEffect(() => {
    if (orienting) return undefined;
    if (state.soundOn) {
      speak(stepText, {
        onBlocked: () => dispatch({ type: 'SET_SOUND_BLOCKED', blocked: true }),
      });
    }
    return () => stopSpeech();
  }, [dispatch, orienting, state.guideStep, state.soundOn, state.speechTrigger, stepText]);

  /* ---------- 위 버튼: 잘 가고 있는지 확인 ---------- */
  const lastConfirm = useRef(state.confirmKey);
  useEffect(() => {
    if (state.confirmKey === lastConfirm.current) return;
    lastConfirm.current = state.confirmKey;
    if (orienting) {
      if (state.soundOn) speak(COPY.g3.orientSpeak);
      return;
    }
    dispatch({ type: 'TRIGGER_WING' });
    if (state.soundOn) speak(COPY.g3.confirmSpeak(stepText));
  }, [dispatch, orienting, state.confirmKey, state.soundOn, stepText]);

  const handleReplay = () => {
    dispatch({ type: 'SET_SOUND_BLOCKED', blocked: false });
    if (!state.soundOn) {
      dispatch({ type: 'TOGGLE_SOUND' });
    }
    speak(orienting ? COPY.g3.orientSpeak : stepText);
  };

  const turn = turnAtStep(state.guideStep);
  const TurnIcon = turn === 'right' ? CornerUpRight : turn === 'left' ? CornerUpLeft : ArrowUp;
  const aligned = orientLeft < 4;

  return (
    <div className="screen g3-screen">
      <TopBar
        onLongPressLogo={onLongPressLogo}
        soundOn={state.soundOn}
        soundBlocked={state.soundBlocked}
        onToggleSound={() => {
          stopSpeech();
          dispatch({ type: 'TOGGLE_SOUND' });
        }}
      />

      {orienting ? (
        <>
          <p className="g3-progress">{COPY.g3.orientLabel}</p>
          <div className="g3-compass" aria-hidden="true">
            <div className={['g3-compass__dial', aligned ? 'is-aligned' : ''].join(' ')}>
              <ArrowUp
                size={96}
                strokeWidth={2.4}
                className="g3-compass__arrow"
                style={{ transform: `rotate(${-orientLeft}deg)` }}
              />
            </div>
          </div>
          <p className="g3-step">{aligned ? COPY.g3.orientAligned : COPY.g3.orientTitle}</p>
          <p className="g3-sub">{aligned ? COPY.g3.orientAlignedSub : COPY.g3.orientHint}</p>
        </>
      ) : (
        <>
          <p className="g3-progress">
            {COPY.g3.progress(state.guideStep + 1, dest.steps.length, remainingMin)}
          </p>

          <div className="g3-wing-slot">
            <WingMoment visible={wingVisible} triggerKey={state.wingKey} />
          </div>

          <p className="g3-action-label">{COPY.g3.actionLabel}</p>
          <p className="g3-step">{visualStep.action}</p>
          <p className="g3-landmark">{visualStep.landmark}</p>
          {realRoute ? (
            <p className="g3-turn">
              <TurnIcon size={26} strokeWidth={2.4} aria-hidden="true" />
              <span>{COPY.g3.segment(turn, segmentMeters(state.guideStep))}</span>
            </p>
          ) : null}
        </>
      )}

      <div className="g3-controls">
        <Button variant="secondary" onClick={handleReplay}>
          <Volume2 size={22} strokeWidth={2} aria-hidden="true" />
          <span>{COPY.g3.replayBtn}</span>
        </Button>

        {orienting ? null : realRoute ? (
          <div className="g3-map-section">
            <p>{COPY.g3.mapLabel}</p>
            <OpenMap stepIndex={state.guideStep} destinationName={dest.name} useRealRoute />
          </div>
        ) : null}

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
