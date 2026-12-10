import type { FlowAction } from '../app/flow';
import { COPY } from '../copy';
import { CallLink } from '../components/CallLink';
import { ChoiceRow } from '../components/ChoiceRow';
import { TopBar } from '../components/TopBar';

export interface A1Props {
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function A1({ dispatch, onLongPressLogo }: A1Props) {
  return (
    <div className="screen">
      <TopBar onBack={() => dispatch({ type: 'BACK' })} onLongPressLogo={onLongPressLogo} />

      <h1 className="screen-title">{COPY.a1.title}</h1>

      <div className="screen-body">
        <ChoiceRow
          title={COPY.a1.noResponse}
          onClick={() => {
            dispatch({ type: 'SET_AS_REASON', reason: 'no_response' });
            dispatch({ type: 'NAVIGATE', to: 'A2' });
          }}
        />
        <ChoiceRow
          title={COPY.a1.broken}
          onClick={() => {
            dispatch({ type: 'SET_AS_REASON', reason: 'broken' });
            dispatch({ type: 'NAVIGATE', to: 'A4' });
          }}
        />
        <ChoiceRow
          title={COPY.a1.lost}
          onClick={() => {
            dispatch({ type: 'SET_AS_REASON', reason: 'lost' });
            dispatch({ type: 'NAVIGATE', to: 'A4' });
          }}
        />
      </div>

      <div className="screen-actions">
        <CallLink onCall={() => dispatch({ type: 'SHOW_TOAST', message: COPY.common.callToast })} />
      </div>
    </div>
  );
}
