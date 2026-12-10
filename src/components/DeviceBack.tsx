import { Check, Search } from 'lucide-react';
import { COPY } from '../copy';
import './DeviceBack.css';

export interface DeviceBackProps {
  highlight?: 'top' | 'bottom' | 'both' | 'none';
  checkedTop?: boolean;
  checkedBottom?: boolean;
  onPressTop?: () => void;
  onPressBottom?: () => void;
}

/**
 * 폰 뒷면(다이어리 케이스) + 나비아 본체 그림. 최종 렌더링 기준:
 * 왼쪽 위 세로 카메라, 그 오른쪽에 캡슐 본체(위 원형 = 나비, 아래 초승달 = 돋보기).
 * 누르는 곳은 오른쪽 목록(높이 56px 이상) — 그림은 어느 버튼인지 보여 주는 역할.
 */
export function DeviceBack({
  highlight = 'none',
  checkedTop = false,
  checkedBottom = false,
  onPressTop,
  onPressBottom,
}: DeviceBackProps) {
  const topOn = highlight === 'top' || highlight === 'both';
  const bottomOn = highlight === 'bottom' || highlight === 'both';

  return (
    <div className="device-back" aria-label="스마트폰 뒷면과 나비아 두 버튼">
      <div className="device-back__phone" aria-hidden="true">
        <span className="device-back__camera">
          <span className="device-back__lens" />
          <span className="device-back__lens" />
          <span className="device-back__lens" />
        </span>
        <span className="device-back__module">
          <span
            className={['device-back__top', topOn ? 'is-highlighted' : '', checkedTop ? 'is-checked' : '']
              .filter(Boolean)
              .join(' ')}
          >
            <img src={`${import.meta.env.BASE_URL}logos/nabia-symbol-white.svg`} alt="" />
          </span>
          <span
            className={[
              'device-back__bottom',
              bottomOn ? 'is-highlighted' : '',
              checkedBottom ? 'is-checked' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <Search size={14} strokeWidth={2.8} />
          </span>
        </span>
      </div>

      <div className="device-back__list">
        <button
          type="button"
          className={['device-back__btn', topOn ? 'is-highlighted' : '', checkedTop ? 'is-checked' : '']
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
            bottomOn ? 'is-highlighted' : '',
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
  );
}
