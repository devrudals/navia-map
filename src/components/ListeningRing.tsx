import { Mic } from 'lucide-react';
import './ListeningRing.css';

export interface ListeningRingProps {
  listening: boolean;
  label: string;
  transcript?: string;
  onPress: () => void;
}

export function ListeningRing({ listening, label, transcript, onPress }: ListeningRingProps) {
  return (
    <div className="listening-wrap">
      <button
        type="button"
        className={`listening-ring ${listening ? 'is-listening' : ''}`}
        onClick={onPress}
        aria-pressed={listening}
        aria-label={label}
      >
        <span className="listening-ring__halo listening-ring__halo--outer" aria-hidden="true" />
        <span className="listening-ring__halo listening-ring__halo--inner" aria-hidden="true" />
        <span className="listening-ring__core">
          <Mic size={36} strokeWidth={2} aria-hidden="true" />
        </span>
      </button>
      <p className="listening-wrap__label">{label}</p>
      {transcript ? <p className="listening-wrap__transcript">{transcript}</p> : null}
    </div>
  );
}
