import { Phone } from 'lucide-react';
import { COPY } from '../copy';
import './CallLink.css';

export interface CallLinkProps {
  onCall: () => void;
}

export function CallLink({ onCall }: CallLinkProps) {
  return (
    <button type="button" className="call-link" onClick={onCall}>
      <Phone size={20} strokeWidth={2} aria-hidden="true" />
      <span>{COPY.common.callLink}</span>
    </button>
  );
}
