import type { FlowAction } from '../app/flow';
import { COPY } from '../copy';
import { DEMO_USER } from '../demo';
import { Button } from '../components/Button';
import { InfoPanel } from '../components/InfoPanel';
import { TopBar } from '../components/TopBar';

export interface S3Props {
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function S3({ dispatch, onLongPressLogo }: S3Props) {
  return (
    <div className="screen">
      <TopBar onBack={() => dispatch({ type: 'BACK' })} onLongPressLogo={onLongPressLogo} />

      <h1 className="screen-title">{COPY.s3.title}</h1>

      <div className="screen-body">
        <InfoPanel
          label={COPY.s3.addressLabel}
          value={DEMO_USER.address}
          note={COPY.s3.localNote}
        />
      </div>

      <div className="screen-actions">
        <Button variant="primary" onClick={() => dispatch({ type: 'NAVIGATE', to: 'S4' })}>
          {COPY.s3.confirmBtn}
        </Button>
        <Button
          variant="secondary"
          onClick={() => dispatch({ type: 'SHOW_TOAST', message: COPY.s3.editToast })}
        >
          {COPY.s3.editBtn}
        </Button>
      </div>
    </div>
  );
}
