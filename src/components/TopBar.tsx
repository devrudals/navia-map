import { useRef } from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { COPY } from '../copy';
import './TopBar.css';

export interface TopBarProps {
  onBack?: () => void;
  showLogo?: boolean;
  onLongPressLogo?: () => void;
  soundOn?: boolean;
  soundBlocked?: boolean;
  onToggleSound?: () => void;
}

export function TopBar({
  onBack,
  showLogo = false,
  onLongPressLogo,
  soundOn,
  soundBlocked = false,
  onToggleSound,
}: TopBarProps) {
  const timerRef = useRef<number | null>(null);

  const startLongPress = () => {
    if (!onLongPressLogo) return;
    clearLongPress();
    timerRef.current = window.setTimeout(() => {
      onLongPressLogo();
    }, 1500);
  };

  const clearLongPress = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const isActiveSound = Boolean(soundOn && !soundBlocked);
  const soundLabel = isActiveSound ? COPY.common.soundOn : COPY.common.soundOff;

  return (
    <header className="top-bar">
      <div className="top-bar__left">
        {onBack ? (
          <button type="button" className="top-bar__back" onClick={onBack}>
            <ArrowLeft size={22} strokeWidth={2} aria-hidden="true" />
            <span>{COPY.common.back}</span>
          </button>
        ) : showLogo ? (
          <button
            type="button"
            className="top-bar__logo-btn"
            aria-label="나비아"
            onPointerDown={startLongPress}
            onPointerUp={clearLongPress}
            onPointerLeave={clearLongPress}
            onPointerCancel={clearLongPress}
          >
            <img src={`${import.meta.env.BASE_URL}logos/navia-symbol2.svg`} alt="나비아" className="top-bar__symbol" />
          </button>
        ) : onLongPressLogo ? (
          <button
            type="button"
            className="top-bar__secret-btn"
            aria-label="시연 메뉴 열기"
            onPointerDown={startLongPress}
            onPointerUp={clearLongPress}
            onPointerLeave={clearLongPress}
            onPointerCancel={clearLongPress}
          />
        ) : (
          <span />
        )}
      </div>

      <div className="top-bar__right">
        {onToggleSound !== undefined && soundOn !== undefined ? (
          <button
            type="button"
            className="top-bar__sound"
            onClick={onToggleSound}
            aria-pressed={isActiveSound}
          >
            {isActiveSound ? (
              <Volume2 size={20} strokeWidth={2} aria-hidden="true" />
            ) : (
              <VolumeX size={20} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{soundLabel}</span>
          </button>
        ) : null}
      </div>
    </header>
  );
}
