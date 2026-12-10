export interface SpeakOptions {
  onEnd?: () => void;
  onBlocked?: () => void;
}

export function stopSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
  } catch {
    // 음성 합성이 차단된 환경에서는 조용히 건너뜀
  }
}

export function speak(text: string, opts: SpeakOptions = {}): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    opts.onEnd?.();
    return;
  }
  if (new URLSearchParams(window.location.search).get('capture') === '1') {
    opts.onEnd?.();
    return;
  }

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ko-KR';
    utterance.rate = 0.9;

    let finished = false;
    utterance.onend = () => {
      if (!finished) {
        finished = true;
        opts.onEnd?.();
      }
    };
    utterance.onerror = (event) => {
      if (!finished) {
        finished = true;
        if (event.error === 'not-allowed') {
          opts.onBlocked?.();
        } else {
          opts.onEnd?.();
        }
      }
    };

    synth.speak(utterance);
  } catch {
    opts.onBlocked?.();
  }
}
