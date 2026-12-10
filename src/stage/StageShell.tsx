import { Volume2 } from 'lucide-react';
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react';
import type { FlowAction, FlowState, ScreenId } from '../app/flow';
import { hasRealRoute } from '../app/route';
import { isSpeaking, stopSpeech } from '../app/speech';
import { Toast } from '../components/Toast';
import { COPY } from '../copy';
import { DEMO_SUPPORT, getDestinationById } from '../demo';
import { NabiaDevice, type DeviceButtonPosition, type DeviceTransitionKind } from './NabiaDevice';
import { LocationMap, type WalkPhase } from './LocationMap';
import { SCENARIOS, ScenarioPanel, type ScenarioKind } from './ScenarioPanel';
import { PhoneBack } from './PhoneBack';
import { PhoneHomeScreen } from './PhoneHomeScreen';
import { PhoneLockScreen } from './PhoneLockScreen';
import { webglAvailable } from '../stage3d/webgl';
import './StageShell.css';
import {
  ATTACH_POS,
  DEVICE_H,
  DEVICE_W,
  FRONT_PHONE,
  ON_ROAD_PANEL,
  SNAP_RADIUS,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  SUBTITLE_BAR,
  TABLE_MAT,
  TABLE_POS,
} from './stageGeometry';

/**
 * 시연 무대 (DEV_GUIDE §9)
 * - 폰: 꺼짐 → (전원 L · 화면 탭) 잠금 → 자동 잠금 해제 → 홈 또는 웹앱
 * - 기기는 붙이기 전엔 아무 일도 못 한다. 붙으면 R 키 전까지 그 자리에 고정되고 버튼만 눌린다.
 * - 버튼을 눌러야 폰이 NFC 태그를 읽는다(화면 켜짐 + 잠금 해제일 때만). 붙이기만으로는 화면이 안 바뀐다.
 * - 처음 읽히면 등록(S1)부터. 등록 뒤엔 상단 = 길 안내(G1), 하단 = 장소 탐색(N1).
 * - 목적지를 정한 뒤 화면을 꺼도 웹앱은 남아 있어 음성 안내가 이어진다.
 * - 기기를 떼면(R) 나비아 연결이 끊긴다: 웹앱을 닫고 홈 화면으로.
 */

export type PhoneScreenState = 'off' | 'lock' | 'home' | 'app';

export interface StageSubtitle {
  kind: 'app' | 'user' | 'context';
  text: string;
}

export interface StageShellProps {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  initialAppRequested?: boolean;
  /** 휴대폰 앱 모드용(무대에서는 쓰지 않음 — 무대는 시나리오 패널을 쓴다) */
  sheetOpen?: boolean;
  onToggleSheet?: () => void;
  onCloseSheet?: () => void;
  children: ReactNode;
}

/** 웹앱이 앞에 떠 있을 때 버튼 읽기를 화면 안에서 직접 처리하는 화면 (flow.ts PRESS_PHYSICAL_BUTTON) */
const IN_APP_READ_SCREENS: ReadonlyArray<ScreenId> = ['S2', 'A2', 'A9', 'G3'];
const SETUP_SCREENS: ReadonlyArray<ScreenId> = ['S1', 'S2', 'S3', 'S4'];

// 3D 무대(three.js)는 필요할 때만 불러온다. ?stage=2d 이거나 WebGL이 없으면 2D 무대.
const Stage3D = lazy(() => import('../stage3d/Stage3D'));

/** 3D가 어떤 이유로든 실패하면(모듈 로드·WebGL 오류) 2D 무대로 바로 돌아간다 — 발표 중 빈 화면 방지 */
class Stage3DBoundary extends Component<
  { onFail: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const NFC_BANNER_MS = 700;
const AUTO_UNLOCK_MS = 650;
const FLASH_MS = 2600;
const PRESS_MS = 160;

interface DragOrigin {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startX: number;
  startY: number;
}

function computeStageScale(): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function isPointInSnapZone(nextX: number, nextY: number): boolean {
  const cx = nextX + DEVICE_W / 2;
  const cy = nextY + DEVICE_H / 2;
  return Math.hypot(cx - ATTACH_POS.cx, cy - ATTACH_POS.cy) <= SNAP_RADIUS;
}

export function StageShell({
  state,
  dispatch,
  initialAppRequested = false,
  children,
}: StageShellProps) {
  // URL로 특정 화면을 바로 열면(?screen= 등) 기기가 붙어 있고 앱이 열린 상태로 시작한다.
  const startInApp = initialAppRequested;

  const [use3D, setUse3D] = useState<boolean>(
    () => new URLSearchParams(window.location.search).get('stage') !== '2d' && webglAvailable(),
  );
  const [scale, setScale] = useState<number>(computeStageScale);
  const [phoneScreen, setPhoneScreen] = useState<PhoneScreenState>(startInApp ? 'app' : 'off');
  const [appOpen, setAppOpen] = useState<boolean>(startInApp);
  const [registered, setRegistered] = useState<boolean>(
    () => startInApp && !SETUP_SCREENS.includes(state.screen),
  );
  const [attached, setAttached] = useState<boolean>(startInApp);
  const [pos, setPos] = useState<{ x: number; y: number }>(
    startInApp ? { x: ATTACH_POS.x, y: ATTACH_POS.y } : { x: TABLE_POS.x, y: TABLE_POS.y },
  );
  const [isDragging, setIsDragging] = useState(false);
  const [inSnapZone, setInSnapZone] = useState(false);
  const [isPulsing, setIsPulsing] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [transitionKind, setTransitionKind] = useState<DeviceTransitionKind>('none');
  const [pressed, setPressed] = useState<DeviceButtonPosition | null>(null);
  const [nfcWave, setNfcWave] = useState<{
    key: number;
    position: DeviceButtonPosition;
  } | null>(null);
  const [nfcBanner, setNfcBanner] = useState<string | null>(null);
  const [flash, setFlash] = useState<StageSubtitle | null>(null);
  const [arrived, setArrived] = useState(false);
  const [autoKind, setAutoKind] = useState<ScenarioKind | null>(null);
  const [offRoute, setOffRoute] = useState(false);
  const [walkResetKey, setWalkResetKey] = useState(0);
  const [panelOpen, setPanelOpen] = useState(true);
  const autoRef = useRef<object | null>(null);

  const dragRef = useRef<DragOrigin | null>(null);
  const timersRef = useRef<number[]>([]);
  const flashTimerRef = useRef<number | null>(null);
  const readTokenRef = useRef(0);

  // 타이머·키 처리기에서 최신 상태를 읽기 위한 거울
  const live = useRef({
    phoneScreen,
    appOpen,
    registered,
    attached,
    screen: state.screen,
    flow: state,
  });
  live.current = {
    phoneScreen,
    appOpen,
    registered,
    attached,
    screen: state.screen,
    flow: state,
  };

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = null;
    }
  }, []);

  const showFlash = useCallback((text: string, kind: StageSubtitle['kind'] = 'context') => {
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    setFlash({ kind, text });
    flashTimerRef.current = window.setTimeout(() => {
      setFlash(null);
      flashTimerRef.current = null;
    }, FLASH_MS);
  }, []);

  /** 폰 진동 표현: 앞·뒷면이 짧게 흔들린다 */
  const buzz = useCallback(() => {
    setIsShaking(true);
    schedule(() => setIsShaking(false), 220);
  }, [schedule]);

  useEffect(() => {
    const onResize = () => setScale(computeStageScale());
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      clearTimers();
    };
  }, [clearTimers]);

  // 등록 완료 화면(S4)에 닿으면 이 기기는 등록된 것으로 본다.
  useEffect(() => {
    if (appOpen && state.screen === 'S4') setRegistered(true);
  }, [appOpen, state.screen]);

  // 걷는 사람 위치: 안내를 시작하면 출발, G5에 닿으면 도착
  useEffect(() => {
    if (!appOpen) return;
    if (state.screen === 'G3') setArrived(false);
    if (state.screen === 'G5') setArrived(true);
  }, [appOpen, state.screen]);

  // 새 길 안내(방향 맞추기 시작) → 사람을 출발점으로, 이탈 표시는 G4를 지나면 끝
  const orientingNow = appOpen && state.screen === 'G3' && !state.oriented;
  const wasOrienting = useRef(false);
  useEffect(() => {
    if (orientingNow && !wasOrienting.current) setWalkResetKey((k) => k + 1);
    wasOrienting.current = orientingNow;
  }, [orientingNow]);
  useEffect(() => {
    if (state.screen !== 'G3') setOffRoute(false);
  }, [state.screen]);

  // 길 안내 단계가 바뀔 때마다 진동 — 화면이 꺼져 있어도.
  const prevStepRef = useRef<number | null>(null);
  useEffect(() => {
    if (!(appOpen && state.screen === 'G3')) {
      prevStepRef.current = null;
      return;
    }
    if (prevStepRef.current !== null && prevStepRef.current !== state.guideStep) buzz();
    prevStepRef.current = state.guideStep;
  }, [appOpen, state.screen, state.guideStep, buzz]);

  /* ---------- 폰 화면 ---------- */

  const unlockNow = useCallback(() => {
    setPhoneScreen(live.current.appOpen ? 'app' : 'home');
  }, []);

  const wakePhone = useCallback(() => {
    setPhoneScreen('lock');
    schedule(() => {
      setPhoneScreen((prev) => (prev === 'lock' ? (live.current.appOpen ? 'app' : 'home') : prev));
    }, AUTO_UNLOCK_MS);
  }, [schedule]);

  const pressPower = useCallback(() => {
    if (live.current.phoneScreen === 'off') {
      wakePhone();
      return;
    }
    readTokenRef.current += 1; // 열리던 중이면 취소
    setNfcBanner(null);
    setPhoneScreen('off');
  }, [wakePhone]);

  /* ---------- 기기 버튼 ---------- */

  const pressDevice = useCallback(
    (position: DeviceButtonPosition) => {
      const s = live.current;
      if (!s.attached) return;

      setPressed(position);
      schedule(() => setPressed((p) => (p === position ? null : p)), PRESS_MS);

      // 무전원 태그는 화면이 켜지고 잠금이 풀린 폰만 읽는다.
      if (s.phoneScreen === 'off') {
        showFlash(COPY.stage.subtitleScreenOff);
        return;
      }
      if (s.phoneScreen === 'lock') {
        showFlash(COPY.stage.subtitleLocked);
        return;
      }

      setNfcWave((w) => ({ key: (w?.key ?? 0) + 1, position }));

      if (s.appOpen && s.phoneScreen === 'app') {
        if (IN_APP_READ_SCREENS.includes(s.screen)) {
          if (s.screen === 'G3' && position === 'top' && s.flow.oriented) {
            const d = getDestinationById(s.flow.guideDestinationId);
            showFlash(COPY.g3.confirmSpeak(d.steps[s.flow.guideStep] ?? d.steps[0]), 'app');
          }
          dispatch({ type: 'PRESS_PHYSICAL_BUTTON', position });
          return;
        }
        if (!s.registered) {
          showFlash(COPY.stage.subtitleFinishSetup);
          return;
        }
      }

      // 폰이 태그를 읽음 → 시스템 알림 → 웹앱이 열린다.
      const token = ++readTokenRef.current;
      setNfcBanner(position === 'top' ? COPY.stage.nfcTop : COPY.stage.nfcBottom);
      schedule(() => {
        if (token !== readTokenRef.current) return;
        setNfcBanner(null);
        const cur = live.current;
        if (!cur.attached || cur.phoneScreen === 'off') return;
        if (!cur.registered) {
          dispatch({ type: 'RESET', initialScreen: 'S1' });
        } else {
          if (!cur.appOpen) dispatch({ type: 'RESET', initialScreen: 'H1' });
          dispatch({ type: 'PRESS_PHYSICAL_BUTTON', position });
        }
        setAppOpen(true);
        setPhoneScreen('app');
      }, NFC_BANNER_MS);
    },
    [dispatch, schedule, showFlash],
  );

  const openFromHome = () => {
    if (!live.current.attached) {
      showFlash(COPY.stage.subtitleNeedDevice);
      return;
    }
    dispatch({ type: 'OPEN_APP_ICON' });
    setAppOpen(true);
    setPhoneScreen('app');
  };

  /* ---------- 붙이기 · 떼기 ---------- */

  const detachDevice = useCallback(() => {
    const s = live.current;
    if (!s.attached) return;
    readTokenRef.current += 1;
    dragRef.current = null;
    setIsDragging(false);
    setInSnapZone(false);
    setIsPulsing(false);
    setPressed(null);
    setNfcBanner(null);
    setAttached(false);
    setTransitionKind('return');
    setPos({ x: TABLE_POS.x, y: TABLE_POS.y });
    if (s.appOpen) {
      // 떼면 나비아 연결이 끊긴다: 안내를 멈추고 웹앱을 닫는다.
      stopSpeech();
      setAppOpen(false);
      dispatch({ type: 'RESET', initialScreen: 'H1' });
      if (s.phoneScreen === 'app') setPhoneScreen('home');
    }
    showFlash(COPY.stage.subtitleDetached);
  }, [dispatch, showFlash]);

  /** 무대를 한 번에 원하는 상태로 맞춘다 — 처음부터(0)와 시나리오 준비에 쓴다 */
  const prepare = useCallback(
    (o: {
      registered: boolean;
      attached: boolean;
      appOpen: boolean;
      screen: PhoneScreenState;
      flow?: FlowAction[];
    }) => {
      clearTimers();
      readTokenRef.current += 1;
      stopSpeech();
      dragRef.current = null;
      setIsDragging(false);
      setInSnapZone(false);
      setIsPulsing(false);
      setIsShaking(false);
      setPressed(null);
      setNfcWave(null);
      setNfcBanner(null);
      setFlash(null);
      setOffRoute(false);
      setArrived(false);
      setAttached(o.attached);
      setTransitionKind(o.attached ? 'none' : 'return');
      setPos(
        o.attached ? { x: ATTACH_POS.x, y: ATTACH_POS.y } : { x: TABLE_POS.x, y: TABLE_POS.y },
      );
      setRegistered(o.registered);
      setAppOpen(o.appOpen);
      setPhoneScreen(o.screen);
      setWalkResetKey((k) => k + 1);
      dispatch({ type: 'RESET', initialScreen: 'H1' });
      o.flow?.forEach((a) => dispatch(a));
    },
    [clearTimers, dispatch],
  );

  const resetAll = useCallback(() => {
    prepare({ registered: false, attached: false, appOpen: false, screen: 'off' });
  }, [prepare]);

  /** 길 이탈 연출: 사람 점이 경로 밖으로 나간 뒤 앱이 알아채고(G4) 다시 안내한다 */
  const triggerOffRoute = useCallback(() => {
    const s = live.current;
    if (!s.appOpen || s.screen !== 'G3' || !s.flow.oriented) {
      showFlash(COPY.stage.subtitleOffRouteHint);
      return;
    }
    setOffRoute(true);
    schedule(() => {
      if (live.current.screen !== 'G3') return;
      buzz();
      dispatch({ type: 'OFF_ROUTE' });
    }, 2400);
  }, [buzz, dispatch, schedule, showFlash]);

  /* ---------- 시나리오 자동 시연 ----------
     발표·녹화용. 손으로 하는 조작(전원·붙이기·버튼·떼기)과 같은 함수를 순서대로 부른다. */

  const stopAuto = () => {
    autoRef.current = null;
    setAutoKind(null);
  };

  const runScenario = async (kind: ScenarioKind) => {
    const token = {};
    autoRef.current = token;
    setAutoKind(kind);
    const alive = () => autoRef.current === token;
    const wait = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        window.setTimeout(() => (alive() ? resolve() : reject(new Error('stopped'))), ms);
      });
    const waitFor = async (cond: () => boolean, timeout: number) => {
      const t0 = performance.now();
      while (!cond() && performance.now() - t0 < timeout) await wait(150);
    };
    const attachSlowly = () =>
      new Promise<void>((resolve) => {
        const from = { x: TABLE_POS.x, y: TABLE_POS.y };
        const to = { x: ATTACH_POS.x, y: ATTACH_POS.y };
        setIsDragging(true);
        setTransitionKind('none');
        const t0 = performance.now();
        const dur = 1400;
        const frame = (now: number) => {
          if (!alive()) {
            setIsDragging(false);
            resolve();
            return;
          }
          const u = Math.min(1, (now - t0) / dur);
          const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
          moveDragTo(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e);
          if (u < 1) requestAnimationFrame(frame);
          else {
            endDragAt(to.x, to.y);
            resolve();
          }
        };
        requestAnimationFrame(frame);
      });
    // 안내 음성이 끝날 때까지 기다린다 — 다음 동작이 말을 끊지 않게
    const idle = async () => {
      if (!isSpeaking()) return;
      await waitFor(() => !isSpeaking(), 25000);
      await wait(500);
    };
    /** 최소 ms를 기다리고, 그때 말하는 중이면 끝까지 듣는다 */
    const beat = async (ms: number) => {
      await wait(ms);
      await idle();
    };
    /** 무대 자막. 앱이 말하는 중이면 말이 끝난 뒤에 띄운다 */
    const say = async (text: string, kindOf: StageSubtitle['kind'] = 'context') => {
      await idle();
      showFlash(text, kindOf);
    };

    // ① 처음 붙이고 등록하기
    const setupPart = async () => {
      await say(COPY.stage.autoIntroSetup);
      await beat(2600);
      wakePhone();
      await beat(1800);
      await say(COPY.stage.autoAttach);
      await beat(1200);
      await attachSlowly();
      await beat(2200);
      pressDevice('top');
      await waitFor(() => live.current.appOpen && live.current.screen === 'S1', 3000);
      await beat(2200);
      dispatch({ type: 'START_SETUP' });
      await beat(1800);
      pressDevice('top');
      await beat(1600);
      pressDevice('bottom');
      await beat(2400);
      dispatch({ type: 'NAVIGATE', to: 'S3' });
      await beat(2000);
      dispatch({ type: 'NAVIGATE', to: 'S4' });
      await beat(2400);
      dispatch({ type: 'OPEN_APP_ICON' });
      await beat(2000);
      await say(COPY.stage.autoSetupDone);
      await beat(2600);
    };

    // ② 목적지 말하고 출발 → 방향 맞추기 → 화면 끄고 걷기 → 도착 → 장소 탐색
    const guidePart = async () => {
      await say(COPY.stage.autoIntro);
      await beat(2800);
      await say(COPY.stage.autoGuide);
      await beat(1600);
      pressDevice('top');
      await waitFor(() => live.current.screen === 'G1', 3000);
      await beat(1800);
      await say(DEMO_SUPPORT.speechSample, 'user');
      await waitFor(() => live.current.screen === 'G2', 15000);
      await beat(3400);
      dispatch({ type: 'START_GUIDE' });
      await waitFor(() => live.current.flow.oriented, 20000);
      await beat(3200);
      await say(COPY.stage.autoScreenOff);
      await beat(1600);
      pressPower();
      await beat(3600);
      dispatch({ type: 'NEXT_STEP' });
      await beat(7000);
      dispatch({ type: 'NEXT_STEP' });
      await beat(4200);
      pressPower(); // 다시 켜서 확인
      await beat(3600);
      dispatch({ type: 'NEXT_STEP' });
      await beat(6800);
      dispatch({ type: 'NEXT_STEP' }); // 도착
      await beat(4600);
      await say(COPY.stage.autoNearby);
      await beat(1600);
      pressDevice('bottom');
      await beat(5200);
    };

    // ③ 걷는 중: 잘 가고 있는지 확인 · 길 이탈 · 화면 꺼짐
    const walkingPart = async () => {
      await say(COPY.stage.autoWalkIntro);
      await beat(3000);
      pressDevice('top');
      await beat(5600);
      await say(COPY.stage.autoOffRouteIntro);
      await beat(2000);
      triggerOffRoute();
      await waitFor(() => live.current.screen === 'G4', 4000);
      await waitFor(() => live.current.screen === 'G3', 12000);
      await beat(3600);
      await say(COPY.stage.autoScreenOffTry);
      await beat(1800);
      pressPower();
      await beat(1600);
      pressDevice('top');
      await beat(3400);
      dispatch({ type: 'NEXT_STEP' });
      await beat(5000);
      pressPower();
      await beat(2600);
      pressDevice('top');
      await beat(5400);
    };

    // ④ 고장 났을 때: 점검 → 무료 교체 → 방문 수거 → 진행 확인
    const asPart = async () => {
      await say(COPY.stage.autoAsIntro);
      await beat(2600);
      dispatch({ type: 'NAVIGATE', to: 'A1' });
      await beat(2600);
      dispatch({ type: 'SET_CHECK_MODE', mode: 'ng' });
      dispatch({ type: 'SET_AS_REASON', reason: 'no_response' });
      dispatch({ type: 'NAVIGATE', to: 'A2' });
      await beat(2200);
      await say(COPY.stage.autoAsCheck);
      await beat(1400);
      pressDevice('top');
      await beat(3400);
      dispatch({ type: 'NAVIGATE', to: 'A4' });
      await beat(3200);
      dispatch({ type: 'ENTER_A7' });
      await beat(3400);
      dispatch({ type: 'ENTER_A8', step: 1 });
      await beat(2800);
      dispatch({ type: 'NEXT_STEP' });
      await beat(2600);
      dispatch({ type: 'NEXT_STEP' });
      await beat(3000);
      await say(COPY.stage.autoAsEnd);
      await beat(3000);
    };

    try {
      if (kind === 'setup' || kind === 'all') {
        resetAll();
        await wait(900);
        await setupPart();
      }
      if (kind === 'guide') {
        prepare({ registered: true, attached: true, appOpen: false, screen: 'home' });
        await wait(900);
      }
      if (kind === 'guide' || kind === 'all') await guidePart();
      if (kind === 'walking') {
        prepare({
          registered: true,
          attached: true,
          appOpen: true,
          screen: 'app',
          flow: [{ type: 'START_GUIDE' }, { type: 'SET_ORIENTED' }, { type: 'NEXT_STEP' }],
        });
        await wait(1600);
        await walkingPart();
      }
      if (kind === 'as') {
        prepare({ registered: true, attached: true, appOpen: true, screen: 'app' });
        await wait(1200);
        await asPart();
      }
      if (kind === 'all') {
        detachDevice();
        await wait(3200);
      }
      await say(COPY.stage.autoEnd);
    } catch {
      // 멈춤
    } finally {
      if (alive()) stopAuto();
    }
  };

  /* ---------- 키보드 (발표 리모컨) ---------- */

  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keyHandlerRef.current = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
    switch (e.key) {
      case 'd':
      case 'D':
        e.preventDefault();
        setPanelOpen((v) => !v);
        break;
      case 'l':
      case 'L':
        e.preventDefault();
        pressPower();
        break;
      case 'r':
      case 'R':
        e.preventDefault();
        detachDevice();
        break;
      case '0':
        e.preventDefault();
        stopAuto();
        resetAll();
        break;
      case 'p':
      case 'P':
        e.preventDefault();
        if (autoRef.current) stopAuto();
        else void runScenario('all');
        break;
      case '1':
      case '2':
      case '3':
      case '4':
        e.preventDefault();
        void runScenario(SCENARIOS[Number(e.key) - 1].kind);
        break;
      case 'x':
      case 'X':
        e.preventDefault();
        triggerOffRoute();
        break;
      case 'ArrowRight':
        // 길 안내 중이면 다음 지점으로 — 화면이 꺼져 있어도 동작
        if (live.current.appOpen) {
          e.preventDefault();
          dispatch({ type: 'NEXT_STEP' });
        }
        break;
      default:
        break;
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => keyHandlerRef.current(e);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  /* ---------- 끌기 ---------- */

  // 2D·3D 공용 끌기: 좌표는 무대 기준 기기 왼쪽 위
  const startDrag = () => {
    if (live.current.attached) return false;
    setIsDragging(true);
    setTransitionKind('none');
    setInSnapZone(isPointInSnapZone(pos.x, pos.y));
    return true;
  };

  const moveDragTo = (x: number, y: number) => {
    const nextX = clamp(x, 0, STAGE_WIDTH - DEVICE_W);
    const nextY = clamp(y, 0, STAGE_HEIGHT - DEVICE_H);
    setPos({ x: nextX, y: nextY });
    setInSnapZone(isPointInSnapZone(nextX, nextY));
  };

  const endDragAt = (x: number, y: number) => {
    const finalX = clamp(x, 0, STAGE_WIDTH - DEVICE_W);
    const finalY = clamp(y, 0, STAGE_HEIGHT - DEVICE_H);
    setIsDragging(false);
    setInSnapZone(false);

    if (isPointInSnapZone(finalX, finalY)) {
      // 붙이기만으로는 폰 화면이 바뀌지 않는다 — 버튼을 눌러야 읽힌다.
      setAttached(true);
      setTransitionKind('snap');
      setPos({ x: ATTACH_POS.x, y: ATTACH_POS.y });
      showFlash(COPY.stage.subtitleAttached);
      schedule(() => {
        setIsPulsing(true);
        buzz();
        schedule(() => setIsPulsing(false), 220);
      }, 170);
    } else {
      setTransitionKind('return');
      setPos({ x: TABLE_POS.x, y: TABLE_POS.y });
    }
  };

  // 2D 무대용 포인터 처리기
  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (!startDrag()) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: pos.x,
      startY: pos.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    moveDragTo(
      drag.startX + (e.clientX - drag.startClientX) / scale,
      drag.startY + (e.clientY - drag.startClientY) / scale,
    );
  };

  const finishDrag = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    endDragAt(
      drag.startX + (e.clientX - drag.startClientX) / scale,
      drag.startY + (e.clientY - drag.startClientY) / scale,
    );
  };

  /* ---------- 표시 ---------- */

  const dest = getDestinationById(state.guideDestinationId);
  const guiding = appOpen && state.screen === 'G3';
  const stepText = dest.steps[state.guideStep] ?? dest.steps[0];

  let subtitle: StageSubtitle;
  if (flash) subtitle = flash;
  else if (appOpen && state.screen === 'G4') subtitle = { kind: 'app', text: COPY.g4.title };
  else if (guiding && !state.oriented) subtitle = { kind: 'app', text: COPY.g3.orientSpeak };
  else if (guiding) subtitle = { kind: 'app', text: stepText };
  else if (!attached)
    subtitle = {
      kind: 'context',
      text: phoneScreen === 'off' ? COPY.stage.subtitleDefault : COPY.stage.subtitlePhoneOn,
    };
  else if (!appOpen)
    subtitle = {
      kind: 'context',
      text: phoneScreen === 'off' ? COPY.stage.subtitleReadyOff : COPY.stage.subtitleReady,
    };
  else if (phoneScreen === 'off')
    subtitle = { kind: 'context', text: COPY.stage.subtitleScreenOffRunning };
  else if (state.screen === 'S2') subtitle = { kind: 'context', text: COPY.stage.subtitleSetup };
  else subtitle = { kind: 'context', text: COPY.stage.subtitleDefault };

  const hasRoute = hasRealRoute(dest.id);
  const walkPhase: WalkPhase = arrived
    ? { kind: 'arrived' }
    : appOpen && state.screen === 'G3' && !state.oriented
      ? { kind: 'orienting' }
      : appOpen && (state.screen === 'G4' || (state.screen === 'G3' && offRoute))
        ? { kind: 'offroute', step: state.guideStep }
        : guiding
          ? { kind: 'guiding', step: state.guideStep }
          : { kind: 'hold' };

  const lockNotification = guiding ? { title: COPY.stage.lockGuideNotif, body: stepText } : null;

  const scaleBoxStyle = {
    width: `${STAGE_WIDTH * scale}px`,
    height: `${STAGE_HEIGHT * scale}px`,
  } satisfies CSSProperties;

  const canvasStyle = {
    width: `${STAGE_WIDTH}px`,
    height: `${STAGE_HEIGHT}px`,
    transform: `scale(${scale})`,
  } satisfies CSSProperties;

  const onRoadStyle = {
    left: `${ON_ROAD_PANEL.x}px`,
    top: `${ON_ROAD_PANEL.y}px`,
    width: `${ON_ROAD_PANEL.w}px`,
    height: `${ON_ROAD_PANEL.h}px`,
  } satisfies CSSProperties;

  const frontPhoneStyle = {
    left: `${FRONT_PHONE.x}px`,
    top: `${FRONT_PHONE.y}px`,
    width: `${FRONT_PHONE.w}px`,
    height: `${FRONT_PHONE.h}px`,
    borderRadius: `${FRONT_PHONE.radius}px`,
    padding: `${FRONT_PHONE.bezel}px`,
  } satisfies CSSProperties;

  const tableMatStyle = {
    left: `${TABLE_MAT.x}px`,
    top: `${TABLE_MAT.y}px`,
    width: `${TABLE_MAT.w}px`,
    height: `${TABLE_MAT.h}px`,
  } satisfies CSSProperties;

  const subtitleBarStyle = {
    left: `${SUBTITLE_BAR.x}px`,
    top: `${SUBTITLE_BAR.y}px`,
    width: `${SUBTITLE_BAR.w}px`,
    height: `${SUBTITLE_BAR.h}px`,
  } satisfies CSSProperties;

  return (
    <div
      className={['stage-viewport', use3D ? 'is-3d' : 'is-2d'].join(' ')}
      data-stage-mode={use3D ? '3d' : '2d'}
      data-stage-scale={scale.toFixed(4)}
      data-phone-screen={phoneScreen}
      data-app-open={appOpen ? 'true' : 'false'}
      data-attached={attached ? 'true' : 'false'}
      data-registered={registered ? 'true' : 'false'}
      data-flow-screen={state.screen}
    >
      {use3D ? (
        <Stage3DBoundary onFail={() => setUse3D(false)}>
          <Suspense fallback={null}>
            <Stage3D
              scale={scale}
              devicePos={pos}
              attached={attached}
              isDragging={isDragging}
              inSnapZone={inSnapZone}
              isShaking={isShaking}
              isPulsing={isPulsing}
              pressed={pressed}
              nfcWave={nfcWave}
              onDragStart={() => {
                startDrag();
              }}
              onDragMove={moveDragTo}
              onDragEnd={endDragAt}
              onPress={pressDevice}
            />
          </Suspense>
        </Stage3DBoundary>
      ) : null}
      <div className="stage-scale-box" style={scaleBoxStyle}>
        <div className="stage-canvas" style={canvasStyle}>
          <header className="stage-topbar">
            {autoKind ? <span className="stage-auto-chip">{COPY.stage.autoRunning}</span> : null}
            <span className="stage-key-legend">{COPY.stage.keyLegend}</span>
          </header>

          <aside className="stage-on-road" style={onRoadStyle} aria-label={COPY.stage.onRoadTitle}>
            <div className="stage-on-road__header">
              <h2 className="stage-on-road__title">{COPY.stage.onRoadTitle}</h2>
              {guiding ? (
                <span className="stage-on-road__badge">
                  {phoneScreen === 'off' ? COPY.stage.onRoadScreenOff : COPY.stage.onRoadScreenOn}
                </span>
              ) : null}
            </div>
            <div className="stage-on-road__body">
              <LocationMap phase={walkPhase} resetKey={walkResetKey} hasRoute={hasRoute} />
            </div>
          </aside>

          <section
            className={['stage-phone-front', isShaking ? 'is-shaking' : '']
              .filter(Boolean)
              .join(' ')}
            style={frontPhoneStyle}
            aria-label="스마트폰 앞면"
          >
            <div
              className={['stage-phone-front__screen', phoneScreen === 'off' ? 'is-dark' : '']
                .filter(Boolean)
                .join(' ')}
            >
              {appOpen ? (
                <main className="phone-viewport">
                  {children}
                  <Toast
                    message={state.toast}
                    onDismiss={() => dispatch({ type: 'CLEAR_TOAST' })}
                  />
                </main>
              ) : (
                <PhoneHomeScreen registered={registered} onOpenNabia={openFromHome} />
              )}

              {phoneScreen === 'home' && appOpen ? (
                <div className="stage-os-layer">
                  <PhoneHomeScreen registered={registered} onOpenNabia={openFromHome} />
                </div>
              ) : null}

              {phoneScreen === 'lock' ? (
                <div className="stage-os-layer">
                  <PhoneLockScreen
                    notification={lockNotification}
                    hint={COPY.stage.lockUnlocking}
                    onUnlock={unlockNow}
                  />
                </div>
              ) : null}

              {nfcBanner ? (
                <div className="stage-nfc-banner" role="status">
                  <span className="stage-nfc-banner__icon" aria-hidden="true">
                    <img src={`${import.meta.env.BASE_URL}logos/nabia-symbol-white.svg`} alt="" width={22} height={25} />
                  </span>
                  <span className="stage-nfc-banner__text">
                    <span className="stage-nfc-banner__title">
                      {COPY.stage.nfcTitle} · {nfcBanner}
                    </span>
                    <span className="stage-nfc-banner__body">{COPY.stage.nfcBody}</span>
                  </span>
                </div>
              ) : null}

              {use3D && phoneScreen !== 'off' ? (
                <span className="stage-glass-sheen" aria-hidden="true" />
              ) : null}

              <div
                className={['stage-screen-off', phoneScreen === 'off' ? 'is-off' : '']
                  .filter(Boolean)
                  .join(' ')}
                role={phoneScreen === 'off' ? 'button' : undefined}
                aria-label={phoneScreen === 'off' ? COPY.stage.powerKeyHint : undefined}
                aria-hidden={phoneScreen !== 'off'}
                onClick={phoneScreen === 'off' ? wakePhone : undefined}
              />
            </div>

            <button
              type="button"
              className="stage-power-btn"
              onClick={pressPower}
              aria-label={COPY.stage.powerKeyHint}
              title={COPY.stage.powerKeyHint}
            />
            <button
              type="button"
              className="stage-power-hint"
              onClick={pressPower}
              aria-label={COPY.stage.powerKeyHint}
            >
              {COPY.stage.powerKeyHint}
            </button>
          </section>

          {use3D ? null : (
            <PhoneBack showTarget={isDragging} inSnapZone={inSnapZone} isShaking={isShaking} />
          )}

          <div className="stage-table-mat" style={tableMatStyle} aria-label="탁자 위 기기 자리">
            <p className="stage-table-mat__hint">
              {attached ? COPY.stage.tableAttachedHint : COPY.stage.tableHint}
            </p>
          </div>

          {use3D ? null : (
            <NabiaDevice
              x={pos.x}
              y={pos.y}
              isDragging={isDragging}
              attached={attached}
              isPulsing={isPulsing}
              transitionKind={transitionKind}
              pressed={pressed}
              nfcWave={nfcWave}
              onPress={pressDevice}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
            />
          )}

          {panelOpen ? (
            <ScenarioPanel
              running={autoKind}
              onRun={(k) => void runScenario(k)}
              onStop={stopAuto}
              onReset={() => {
                stopAuto();
                resetAll();
              }}
            />
          ) : null}

          <div
            className={['stage-subtitle-bar', `is-${subtitle.kind}`].join(' ')}
            style={subtitleBarStyle}
            aria-live="polite"
          >
            {subtitle.kind === 'app' ? (
              <Volume2
                size={24}
                strokeWidth={2}
                className="stage-subtitle-bar__icon"
                aria-hidden="true"
              />
            ) : null}
            <p className="stage-subtitle-bar__text">
              {subtitle.kind === 'user' ? `"${subtitle.text}"` : subtitle.text}
            </p>
          </div>

          <footer className="stage-disclaimer">{COPY.stage.disclaimer}</footer>
        </div>
      </div>
    </div>
  );
}
