import type { ReactNode } from 'react';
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
  const shellClass = [
    'app-shell',
    captureMode ? 'capture-mode' : '',
    captureMode && captureFull ? 'capture-full' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={shellClass}>
      <div className="phone-frame">
        <main className="phone-viewport">
          {children}
          <Toast message={state.toast} onDismiss={() => dispatch({ type: 'CLEAR_TOAST' })} />
        </main>
      </div>

      {!captureMode ? <DemoPanel state={state} dispatch={dispatch} variant="sidebar" /> : null}

      {!captureMode && sheetOpen ? (
        <DemoPanel state={state} dispatch={dispatch} variant="sheet" onClose={onCloseSheet} />
      ) : null}
    </div>
  );
}
