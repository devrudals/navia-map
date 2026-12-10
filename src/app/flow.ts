import {
  BUTTON_ROLES,
  DEMO_AS,
  DEMO_VISITED_PLACES,
  getDestinationById,
  type VisitedPlace,
} from '../demo';

export type ScreenId =
  | 'KIT'
  | 'S1'
  | 'S2'
  | 'S3'
  | 'S4'
  | 'H1'
  | 'G1'
  | 'G2'
  | 'G3'
  | 'G4'
  | 'G5'
  | 'N1'
  | 'A1'
  | 'A2'
  | 'A3'
  | 'A4'
  | 'A5'
  | 'A6'
  | 'A7'
  | 'A8'
  | 'A9';

export type WarrantyScenario = 'warranty_in' | 'warranty_out';
export type CheckMode = 'ok' | 'ng';
export type AsReason = 'no_response' | 'broken' | 'lost';

const VALID_SCREENS = new Set<ScreenId>([
  'KIT', 'S1', 'S2', 'S3', 'S4', 'H1', 'G1', 'G2', 'G3', 'G4', 'G5', 'N1',
  'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9',
]);

export interface FlowState {
  screen: ScreenId;
  history: ScreenId[];
  scenario: WarrantyScenario;
  checkMode: CheckMode;
  asReason: AsReason;
  asActive: boolean;
  asStep: number;
  a9Registered: boolean;
  warrantyRenewed: boolean;
  guideDestinationId: string;
  guideStep: number;
  /** 길 안내 시작 때 방향 맞추기를 마쳤는지 */
  oriented: boolean;
  /** 안내 중 위 버튼(길 안내)을 눌러 '잘 가고 있어요' 확인을 요청한 횟수 */
  confirmKey: number;
  visitedPlaces: VisitedPlace[];
  soundOn: boolean;
  soundBlocked: boolean;
  toast: string | null;
  wingKey: number;
  wingPinned: boolean;
  speechTrigger: number;
  g1DemoTrigger: number;
  setupTopDone: boolean;
  setupBottomDone: boolean;
  checkResult: 'idle' | 'ok' | 'ng';
}

export type FlowAction =
  | { type: 'NAVIGATE'; to: ScreenId; pushHistory?: boolean }
  | { type: 'JUMP_TO_SCREEN'; to: ScreenId }
  | { type: 'BACK' }
  | { type: 'PRESS_PHYSICAL_BUTTON'; position: 'top' | 'bottom' }
  | { type: 'OPEN_APP_ICON' }
  | { type: 'START_SETUP' }
  | { type: 'COMPLETE_A2_TIMEOUT' }
  | { type: 'CANCEL_AS' }
  | { type: 'ENTER_A7' }
  | { type: 'ENTER_A8'; step?: number }
  | { type: 'ENTER_A9' }
  | { type: 'FINISH_AS_RENEWAL' }
  | { type: 'SET_SCENARIO'; scenario: WarrantyScenario }
  | { type: 'SET_CHECK_MODE'; mode: CheckMode }
  | { type: 'START_GUIDE' }
  | { type: 'SET_ORIENTED' }
  | { type: 'NEXT_STEP' }
  | { type: 'OFF_ROUTE' }
  | { type: 'RETURN_FROM_G4' }
  | { type: 'SELECT_DESTINATION'; destinationId: string }
  | { type: 'SET_AS_REASON'; reason: AsReason }
  | { type: 'SHOW_TOAST'; message: string }
  | { type: 'CLEAR_TOAST' }
  | { type: 'TOGGLE_SOUND' }
  | { type: 'SET_SOUND_BLOCKED'; blocked: boolean }
  | { type: 'TRIGGER_WING' }
  | { type: 'RESET'; initialScreen?: ScreenId };

function getInitialScreenFromSearch(search: string): ScreenId {
  const params = new URLSearchParams(search);
  const explicitScreen = params.get('screen') as ScreenId | null;
  if (explicitScreen && VALID_SCREENS.has(explicitScreen)) return explicitScreen;

  const b = params.get('b');
  if (b === 'top') return BUTTON_ROLES.top === 'guide' ? 'G1' : 'N1';
  if (b === 'bottom') return BUTTON_ROLES.bottom === 'nearby' ? 'N1' : 'G1';
  if (params.get('open') === 'app') return 'H1';
  if (params.get('kit') === '1') return 'KIT';
  return 'S1';
}

export function createInitialState(search = ''): FlowState {
  const params = new URLSearchParams(search);
  const scenarioParam = params.get('scenario');
  const checkParam = params.get('check');
  const reasonParam = params.get('reason');
  const stepParam = Number(params.get('step'));
  const validStep = Number.isInteger(stepParam) && stepParam >= 0 && stepParam <= 3 ? stepParam : 0;
  const asStepParam = Number(params.get('asStep'));
  const validAsStep = Number.isInteger(asStepParam) && asStepParam >= 0 && asStepParam <= 3 ? asStepParam : 0;

  const asReason: AsReason =
    reasonParam === 'broken' ? 'broken' : reasonParam === 'lost' ? 'lost' : 'no_response';

  return {
    screen: getInitialScreenFromSearch(search),
    history: [],
    scenario: scenarioParam === 'warranty_out' ? 'warranty_out' : 'warranty_in',
    checkMode: checkParam === 'ng' ? 'ng' : 'ok',
    asReason,
    asActive: false,
    asStep: validAsStep,
    a9Registered: params.get('a9Done') === '1',
    warrantyRenewed: false,
    guideDestinationId: 'aramnuri',
    guideStep: validStep,
    oriented: params.get('orient') !== '1',
    confirmKey: 0,
    visitedPlaces: [...DEMO_VISITED_PLACES],
    soundOn: true,
    soundBlocked: false,
    toast: null,
    wingKey: 0,
    wingPinned: params.get('wing') === '1',
    speechTrigger: 0,
    g1DemoTrigger: 0,
    setupTopDone: false,
    setupBottomDone: false,
    checkResult: checkParam === 'ng' ? 'ng' : checkParam === 'ok' ? 'ok' : 'idle',
  };
}

function appendTodayVisit(visited: VisitedPlace[], destinationId: string): VisitedPlace[] {
  const dest = getDestinationById(destinationId);
  const alreadyTop = visited[0]?.date === '오늘' && visited[0]?.name === dest.name;
  if (alreadyTop) return visited;
  return [{ date: '오늘', name: dest.name }, ...visited];
}

export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case 'JUMP_TO_SCREEN': {
      const previous: Partial<Record<ScreenId, ScreenId>> = {
        S2: 'S1', S3: 'S2', S4: 'S3', G1: 'H1', G2: 'G1',
        G3: 'G2', G4: 'G3', G5: 'G3', N1: 'H1',
        A1: 'H1', A2: 'A1', A3: 'A2', A4: 'A3', A5: 'A4',
        A6: 'A5', A7: 'A4', A8: 'A7', A9: 'A8',
      };
      const paid = action.to === 'A5' || action.to === 'A6';
      const parent = previous[action.to];
      return {
        ...state,
        screen: action.to,
        history: parent ? [parent] : [],
        scenario: paid ? 'warranty_out' : state.scenario,
        checkResult: ['A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9'].includes(action.to)
          ? 'ng' : state.checkResult,
        asReason: 'no_response',
        asActive: ['A7', 'A8', 'A9'].includes(action.to),
        asStep: action.to === 'A8' ? 1 : action.to === 'A9' ? 3 : 0,
        a9Registered: false,
        setupTopDone: action.to === 'A9' ? false : state.setupTopDone,
        setupBottomDone: action.to === 'A9' ? false : state.setupBottomDone,
        guideStep: 0,
        oriented: action.to === 'G3' || action.to === 'G4' || action.to === 'G5',
        toast: null,
      };
    }
    case 'NAVIGATE': {
      const push = action.pushHistory !== false;
      const nextHistory =
        push && state.screen !== action.to ? [...state.history, state.screen] : state.history;
      return {
        ...state,
        screen: action.to,
        history: nextHistory,
      };
    }

    case 'BACK': {
      if (state.history.length === 0) {
        return state;
      }
      const prev = state.history[state.history.length - 1];
      return {
        ...state,
        screen: prev,
        history: state.history.slice(0, -1),
      };
    }

    case 'PRESS_PHYSICAL_BUTTON': {
      if (state.screen === 'S2') {
        if (action.position === 'top') {
          return { ...state, setupTopDone: true };
        }
        return { ...state, setupBottomDone: true };
      }
      if (state.screen === 'A2') {
        return {
          ...state,
          checkResult: state.checkMode,
          screen: 'A3',
          history: [...state.history, state.screen],
        };
      }
      if (state.screen === 'A9') {
        if(state.a9Registered)return state;
        if(action.position==='top')return {...state,setupTopDone:true,a9Registered:state.setupBottomDone};
        return {...state,setupBottomDone:true,a9Registered:state.setupTopDone};
      }
      if (state.screen === 'G3' && BUTTON_ROLES[action.position] === 'guide') {
        // 안내 중 위 버튼: 잘 가고 있는지 확인하고 지금 할 일을 다시 들려준다
        return {
          ...state,
          confirmKey: state.confirmKey + 1,
        };
      }

      const role = BUTTON_ROLES[action.position];
      const target: ScreenId = role === 'guide' ? 'G1' : 'N1';
      return {
        ...state,
        screen: target,
        history: state.screen === target ? state.history : [...state.history, state.screen],
        guideStep: target === 'G1' ? 0 : state.guideStep,
      };
    }

    case 'OPEN_APP_ICON': {
      return {
        ...state,
        screen: 'H1',
        history: [],
      };
    }

    case 'START_SETUP': {
      return {
        ...state,
        screen: 'S2',
        history: [...state.history, state.screen],
        setupTopDone: false,
        setupBottomDone: false,
      };
    }

    case 'COMPLETE_A2_TIMEOUT': {
      return {
        ...state,
        checkResult: 'ng',
        screen: 'A3',
        history: [...state.history, state.screen],
      };
    }

    case 'CANCEL_AS': {
      return {
        ...state,
        asActive: false,
        screen: 'H1',
        history: [],
      };
    }

    case 'ENTER_A7': {
      return {
        ...state,
        asActive: true,
        screen: 'A7',
        history: [...state.history, state.screen],
      };
    }

    case 'ENTER_A8': {
      const defaultStep = state.asReason === 'lost' ? 0 : 1;
      return {
        ...state,
        asActive: true,
        asStep: action.step ?? defaultStep,
        screen: 'A8',
        history: [...state.history, state.screen],
      };
    }

    case 'ENTER_A9': {
      return {
        ...state,
        setupTopDone:false,
        setupBottomDone:false,
        a9Registered: false,
        screen: 'A9',
        history: [...state.history, state.screen],
      };
    }

    case 'FINISH_AS_RENEWAL': {
      return {
        ...state,
        warrantyRenewed: true,
        asActive: false,
        a9Registered: false,
        screen: 'H1',
        history: [],
      };
    }

    case 'SET_SCENARIO': {
      return {
        ...state,
        scenario: action.scenario,
      };
    }

    case 'SET_CHECK_MODE': {
      return {
        ...state,
        checkMode: action.mode,
      };
    }

    case 'START_GUIDE': {
      return {
        ...state,
        screen: 'G3',
        history: [...state.history, state.screen],
        guideStep: 0,
        wingKey: 0,
        oriented: false,
      };
    }

    case 'SET_ORIENTED': {
      return {
        ...state,
        oriented: true,
        speechTrigger: state.speechTrigger + 1,
      };
    }

    case 'NEXT_STEP': {
      if (state.screen === 'G1') {
        return {
          ...state,
          g1DemoTrigger: state.g1DemoTrigger + 1,
        };
      }
      if (state.screen === 'G3' && !state.oriented) {
        return { ...state, oriented: true, speechTrigger: state.speechTrigger + 1 };
      }
      if (state.screen === 'KIT' || state.screen === 'G3') {
        if (state.guideStep < 3) {
          return {
            ...state,
            guideStep: state.guideStep + 1,
            wingKey: state.wingKey + 1,
            speechTrigger: state.speechTrigger + 1,
          };
        }
        if (state.screen === 'KIT') {
          return {
            ...state,
            guideStep: 0,
            wingKey: state.wingKey + 1,
          };
        }
        return {
          ...state,
          screen: 'G5',
          history: [...state.history, 'G3'],
          visitedPlaces: appendTodayVisit(state.visitedPlaces, state.guideDestinationId),
        };
      }
      if (state.screen === 'A8') {
        const maxIdx =
          (state.asReason === 'lost' ? DEMO_AS.lostSteps.length : DEMO_AS.normalSteps.length) - 1;
        return {
          ...state,
          asStep: Math.min(state.asStep + 1, maxIdx),
        };
      }
      return state;
    }

    case 'OFF_ROUTE': {
      if (state.screen === 'G3') {
        return {
          ...state,
          screen: 'G4',
          history: [...state.history, 'G3'],
        };
      }
      return {
        ...state,
        toast: '길 안내 중일 때 길 벗어나기를 시연할 수 있어요',
      };
    }

    case 'RETURN_FROM_G4': {
      return {
        ...state,
        screen: 'G3',
        history: state.history.filter((id) => id !== 'G4'),
        speechTrigger: state.speechTrigger + 1,
      };
    }

    case 'SELECT_DESTINATION': {
      return {
        ...state,
        guideDestinationId: action.destinationId,
        guideStep: 0,
      };
    }

    case 'SET_AS_REASON': {
      return {
        ...state,
        asReason: action.reason,
        asStep: 0,
      };
    }

    case 'SHOW_TOAST': {
      return {
        ...state,
        toast: action.message,
      };
    }

    case 'CLEAR_TOAST': {
      return {
        ...state,
        toast: null,
      };
    }

    case 'TOGGLE_SOUND': {
      if (state.soundOn && state.soundBlocked) {
        return {
          ...state,
          soundBlocked: false,
        };
      }
      return {
        ...state,
        soundOn: !state.soundOn,
        soundBlocked: false,
      };
    }

    case 'SET_SOUND_BLOCKED': {
      return {
        ...state,
        soundBlocked: action.blocked,
      };
    }

    case 'TRIGGER_WING': {
      return {
        ...state,
        wingKey: state.wingKey + 1,
      };
    }

    case 'RESET': {
      const base = createInitialState('');
      return {
        ...base,
        screen: action.initialScreen ?? 'S1',
      };
    }

    default:
      return state;
  }
}
