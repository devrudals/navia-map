import { useEffect, useReducer, useState } from 'react';
import { createInitialState, flowReducer } from './app/flow';
import { PhoneFrame } from './components/PhoneFrame';
import { STAGE_BREAKPOINT_PX } from './stage/stageGeometry';
import { StageShell } from './stage/StageShell';
import { A1 } from './screens/A1';
import { A2 } from './screens/A2';
import { A3 } from './screens/A3';
import { A4 } from './screens/A4';
import { A5 } from './screens/A5';
import { A6 } from './screens/A6';
import { A7 } from './screens/A7';
import { A8 } from './screens/A8';
import { A9 } from './screens/A9';
import { G1 } from './screens/G1';
import { G2 } from './screens/G2';
import { G3 } from './screens/G3';
import { G4 } from './screens/G4';
import { G5 } from './screens/G5';
import { H1 } from './screens/H1';
import { KIT } from './screens/KIT';
import { N1 } from './screens/N1';
import { S1 } from './screens/S1';
import { S2 } from './screens/S2';
import { S3 } from './screens/S3';
import { S4 } from './screens/S4';

export function App() {
  const search = typeof window !== 'undefined' ? window.location.search : '';
  const params = new URLSearchParams(search);
  const captureMode = params.get('capture') === '1';
  const captureFull = params.get('full') === '1';
  const forcePanel = params.get('mode') === 'panel';
  const forceStage = params.get('stage') === '1';
  const initialAppRequested = Boolean(
    params.get('screen') || params.get('b') || params.get('open') || params.get('kit'),
  );

  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : STAGE_BREAKPOINT_PX,
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const stageMode = !captureMode && !forcePanel && (forceStage || viewportWidth >= STAGE_BREAKPOINT_PX);

  const [state, dispatch] = useReducer(flowReducer, search, createInitialState);
  const [sheetOpen, setSheetOpen] = useState(false);

  const openSheet = () => setSheetOpen(true);
  const toggleSheet = () => setSheetOpen((prev) => !prev);

  const renderScreen = () => {
    switch (state.screen) {
      case 'S1':
        return <S1 dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'S2':
        return <S2 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'S3':
        return <S3 dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'S4':
        return <S4 dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'H1':
        return <H1 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'G1':
        return (
          <G1
            state={state}
            dispatch={dispatch}
            captureMode={captureMode}
            onLongPressLogo={openSheet}
          />
        );
      case 'G2':
        return <G2 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'G3':
        return <G3 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'G4':
        return (
          <G4
            state={state}
            dispatch={dispatch}
            captureMode={captureMode}
            onLongPressLogo={openSheet}
          />
        );
      case 'G5':
        return <G5 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'N1':
        return <N1 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'A1':
        return <A1 dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'A2':
        return <A2 dispatch={dispatch} captureMode={captureMode} onLongPressLogo={openSheet} />;
      case 'A3':
        return <A3 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'A4':
        return <A4 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'A5':
        return <A5 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'A6':
        return <A6 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'A7':
        return <A7 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'A8':
        return <A8 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'A9':
        return <A9 state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
      case 'KIT':
        return <KIT state={state} dispatch={dispatch} onLongPressLogo={openSheet} />;
    }
  };

  if (stageMode) {
    return (
      <StageShell
        state={state}
        dispatch={dispatch}
        initialAppRequested={initialAppRequested}
        sheetOpen={sheetOpen}
        onToggleSheet={toggleSheet}
        onCloseSheet={() => setSheetOpen(false)}
      >
        {renderScreen()}
      </StageShell>
    );
  }

  return (
    <PhoneFrame
      state={state}
      dispatch={dispatch}
      captureMode={captureMode}
      captureFull={captureFull}
      sheetOpen={sheetOpen}
      onCloseSheet={() => setSheetOpen(false)}
    >
      {renderScreen()}
    </PhoneFrame>
  );
}

export default App;
