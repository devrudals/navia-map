import { ChevronRight } from 'lucide-react';
import './ChoiceRow.css';

export interface ChoiceRowProps {
  title: string;
  meta?: string;
  description?: string;
  onClick: () => void;
}

export function ChoiceRow({ title, meta, description, onClick }: ChoiceRowProps) {
  return (
    <button type="button" className="choice-row" onClick={onClick}>
      <span className="choice-row__content">
        <span className="choice-row__head">
          <span className="choice-row__title">{title}</span>
          {meta ? <span className="choice-row__meta">{meta}</span> : null}
        </span>
        {description ? <span className="choice-row__desc">{description}</span> : null}
      </span>
      <ChevronRight size={22} strokeWidth={2} className="choice-row__arrow" aria-hidden="true" />
    </button>
  );
}
