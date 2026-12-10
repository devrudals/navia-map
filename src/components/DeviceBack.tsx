import { Check } from 'lucide-react';
import { COPY } from '../copy';
import './DeviceBack.css';

export interface DeviceBackProps {
  highlight?: 'top' | 'bottom' | 'both' | 'none';
  checkedTop?: boolean;
  checkedBottom?: boolean;
  onPressTop?: () => void;
  onPressBottom?: () => void;
}

export function DeviceBack({
  highlight = 'none',
  checkedTop = false,
  checkedBottom = false,
  onPressTop,
  onPressBottom,
}: DeviceBackProps) {
  return (
    <div className="device-back" aria-label="스마트폰 뒷면과 나비아 두 버튼">
      <div className="device-back__phone">
        <div className="device-back__camera" aria-hidden="true">
          <span className="device-back__lens" />
          <span className="device-back__lens" />
        </div>

        <div className="device-back__sticker">
          <button
            type="button"
            className={[
              'device-back__btn',
              highlight === 'top' || highlight === 'both' ? 'is-highlighted' : '',
              checkedTop ? 'is-checked' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={onPressTop}
          >
            {checkedTop ? <Check size={20} strokeWidth={2} aria-hidden="true" /> : null}
            <span>{COPY.common.phoneTopButton}</span>
          </button>

          <button
            type="button"
            className={[
              'device-back__btn',
              highlight === 'bottom' || highlight === 'both' ? 'is-highlighted' : '',
              checkedBottom ? 'is-checked' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={onPressBottom}
          >
            {checkedBottom ? <Check size={20} strokeWidth={2} aria-hidden="true" /> : null}
            <span>{COPY.common.phoneBottomButton}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
