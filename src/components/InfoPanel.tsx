import type { ReactNode } from 'react';
import './InfoPanel.css';

export interface InfoPanelProps {
  label?: string;
  value: ReactNode;
  note?: string;
}

export function InfoPanel({ label, value, note }: InfoPanelProps) {
  return (
    <div className="info-panel">
      {label ? <div className="info-panel__label">{label}</div> : null}
      <div className="info-panel__value">{value}</div>
      {note ? <div className="info-panel__note">{note}</div> : null}
    </div>
  );
}
