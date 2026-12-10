import type { AsStepItem } from '../demo';
import './StepTracker.css';

export interface StepTrackerProps {
  steps: AsStepItem[];
  currentIndex: number;
}

export function StepTracker({ steps, currentIndex }: StepTrackerProps) {
  return (
    <ol className="step-tracker">
      {steps.map((step, idx) => {
        const status =
          idx < currentIndex ? 'done' : idx === currentIndex ? 'current' : 'pending';
        return (
          <li key={`${step.label}-${step.date}`} className={`step-tracker__item step-tracker__item--${status}`}>
            <span className="step-tracker__rail" aria-hidden="true">
              <span className="step-tracker__dot" />
              {idx < steps.length - 1 ? <span className="step-tracker__line" /> : null}
            </span>
            <div className="step-tracker__body">
              <div className="step-tracker__label">{step.label}</div>
              <div className="step-tracker__date">{step.date}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
