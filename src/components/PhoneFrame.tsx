import { useEffect, useRef, type ReactNode } from 'react';
import type { FlowAction, FlowState } from '../app/flow';
import { DemoPanel } from './DemoPanel';
import { Toast } from './Toast';

export interface PhoneFrameProps {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  captureMode: boolean;
  captureFull?: boolean;
  sheetOpen: boolean;
  onCloseSheet: () => void;
  children: ReactNode;
}

export function PhoneFrame({
  state,
  dispatch,
  captureMode,
  captureFull = false,
  sheetOpen,
  onCloseSheet,
  children,
}: PhoneFrameProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || captureMode) return;
    const fit = () => {
      const scale = Math.min(1, Math.max(0.1, (stage.clientWidth - 48) / 376), Math.max(0.1, (stage.clientHeight - 48) / 796));
      stage.style.setProperty('--preview-scale', String(scale));
    };
    fit();
    window.addEventListener('resize', fit);
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    return () => { observer.disconnect(); window.removeEventListener('resize', fit); };
  }, [captureMode]);
  const shellClass = [
    'app-shell',
    captureMode ? 'capture-mode' : '',
    captureMode && captureFull ? 'capture-full' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={shellClass}>
      {!captureMode ? <DemoPanel state={state} dispatch={dispatch} variant="sidebar" /> : null}
      <div className="preview-stage" ref={stageRef}>
      <div className="phone-frame">
        <main className="phone-viewport" key={state.screen}>
          {children}
          <Toast message={state.toast} onDismiss={() => dispatch({ type: 'CLEAR_TOAST' })} />
        </main>
      </div>

      </div>
      {!captureMode && sheetOpen ? (
        <DemoPanel state={state} dispatch={dispatch} variant="sheet" onClose={onCloseSheet} />
      ) : null}
    </div>
  );
}
