/* 음성 안내 (브라우저 Web Speech API)
   - 목소리: 브라우저·컴퓨터에 깔린 한국어 목소리 중 가장 자연스러운 것을 고른다.
     Edge의 'Online (Natural)' 신경망 목소리 > 크롬 'Google 한국의' > macOS 고음질(Premium·Enhanced) > 기본.
     무대 시나리오 패널에서 직접 바꿀 수 있고, 고른 것은 이 브라우저에 기억한다.
   - 문장 단위로 나눠 읽는다. 크롬 Google 목소리는 한 번에 14초가 넘으면 끊기는 문제가 있다.
   - 지금 말하는 중인지(isSpeaking) 알려 준다. 화면 전환·자동 시연이 말을 끊지 않고 기다리는 데 쓴다. */

export interface SpeakOptions {
  onEnd?: () => void;
  onBlocked?: () => void;
  /** true면 지금 하는 말을 끊지 않고 뒤에 이어서 말한다 */
  queue?: boolean;
}

const VOICE_KEY = 'nabia.voice';
const RATE = 0.95;

function synthAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/* ---------- 목소리 고르기 ---------- */

const RANK: RegExp[] = [
  /online.*natural|natural/i, // Edge 신경망 목소리 (Microsoft SunHi Online (Natural) 등)
  /google/i, // 크롬 기본 제공 온라인 목소리
  /premium|프리미엄/i, // macOS 최고 음질 (내려받아야 함)
  /enhanced|향상|고품질/i, // macOS 향상된 음질
];

function rankOf(v: SpeechSynthesisVoice): number {
  const i = RANK.findIndex((re) => re.test(v.name));
  return i === -1 ? RANK.length : i;
}

/** 이 브라우저에서 쓸 수 있는 한국어 목소리, 자연스러운 순서 */
export function koreanVoices(): SpeechSynthesisVoice[] {
  if (!synthAvailable()) return [];
  let list: SpeechSynthesisVoice[] = [];
  try {
    list = window.speechSynthesis.getVoices();
  } catch {
    return [];
  }
  return list
    .filter(
      (v) => typeof v.lang === 'string' && v.lang.toLowerCase().replace('_', '-').startsWith('ko'),
    )
    .sort((a, b) => rankOf(a) - rankOf(b));
}

function readPreference(): string | null {
  try {
    return window.localStorage.getItem(VOICE_KEY);
  } catch {
    return null;
  }
}

/** 목소리를 직접 고른다. null이면 자동으로 돌아간다. */
export function setVoicePreference(name: string | null): void {
  try {
    if (name) window.localStorage.setItem(VOICE_KEY, name);
    else window.localStorage.removeItem(VOICE_KEY);
  } catch {
    // 저장이 막힌 환경에서는 이번 방문에만 적용되지 않는다
  }
}

export function voicePreference(): string | null {
  return synthAvailable() ? readPreference() : null;
}

/** 지금 말할 때 쓰는 목소리 (없으면 브라우저가 lang으로 고른다) */
export function currentVoice(): SpeechSynthesisVoice | null {
  const voices = koreanVoices();
  if (voices.length === 0) return null;
  const pref = readPreference();
  return (pref && voices.find((v) => v.name === pref)) || voices[0];
}

/** 목소리 목록이 늦게 채워질 때(크롬·Edge) 다시 그리도록 알린다 */
export function onVoicesChanged(fn: () => void): () => void {
  if (!synthAvailable()) return () => undefined;
  const synth = window.speechSynthesis;
  synth.addEventListener('voiceschanged', fn);
  return () => synth.removeEventListener('voiceschanged', fn);
}

/* ---------- 말하기 ---------- */

interface Job {
  finish: (blocked?: boolean) => void;
}

const jobs = new Set<Job>();
// 크롬은 붙잡아 두지 않은 utterance를 버려 onend가 안 오는 경우가 있다
const keep = new Set<SpeechSynthesisUtterance>();

export function isSpeaking(): boolean {
  return jobs.size > 0;
}

function finishAll(): void {
  [...jobs].forEach((j) => j.finish());
}

export function stopSpeech(): void {
  if (!synthAvailable()) return;
  finishAll();
  try {
    window.speechSynthesis.cancel();
  } catch {
    // 음성 합성이 차단된 환경에서는 조용히 건너뜀
  }
  keep.clear();
}

/** 문장 끝에서 나눈다. 너무 짧은 조각은 앞 문장에 붙인다. */
function splitSentences(text: string): string[] {
  const parts = text
    .split(/(?<=[.?!。…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const out: string[] = [];
  parts.forEach((p) => {
    if (out.length > 0 && p.length < 6) out[out.length - 1] += ` ${p}`;
    else out.push(p);
  });
  return out.length > 0 ? out : [text];
}

export function speak(text: string, opts: SpeakOptions = {}): void {
  if (!synthAvailable()) {
    opts.onEnd?.();
    return;
  }
  if (new URLSearchParams(window.location.search).get('capture') === '1') {
    opts.onEnd?.();
    return;
  }

  const synth = window.speechSynthesis;
  if (!opts.queue) stopSpeech();

  const chunks = splitSentences(text);
  const voice = currentVoice();
  let watchdog = 0;
  let done = false;
  const job: Job = {
    finish: (blocked = false) => {
      if (done) return;
      done = true;
      window.clearTimeout(watchdog);
      jobs.delete(job);
      if (blocked) opts.onBlocked?.();
      else opts.onEnd?.();
    },
  };
  jobs.add(job);

  // onend가 오지 않는 브라우저 문제에 대비해 넉넉한 예상 시간 뒤에는 끝난 것으로 본다
  const estimate = (text.length * 190) / RATE + chunks.length * 700;
  watchdog = window.setTimeout(() => job.finish(), estimate * 1.8 + 4000);

  try {
    chunks.forEach((chunk, i) => {
      const u = new SpeechSynthesisUtterance(chunk);
      u.lang = voice?.lang ?? 'ko-KR';
      if (voice) u.voice = voice;
      u.rate = RATE;
      u.pitch = 1;
      keep.add(u);
      const last = i === chunks.length - 1;
      u.onend = () => {
        keep.delete(u);
        if (last) job.finish();
      };
      u.onerror = (event) => {
        keep.delete(u);
        job.finish(event.error === 'not-allowed');
      };
      synth.speak(u);
    });
  } catch {
    job.finish(true);
  }
}

/**
 * 최소 minMs가 지나고 말이 끝난 뒤 fn을 부른다 (최대 maxMs까지만 기다림).
 * 화면이 다음으로 넘어가며 안내 음성을 끊지 않게 할 때 쓴다. 취소 함수를 돌려준다.
 */
export function afterSpeech(minMs: number, fn: () => void, maxMs = 20000): () => void {
  let cancelled = false;
  let timer = 0;
  const t0 = performance.now();
  const check = () => {
    if (cancelled) return;
    const waited = performance.now() - t0;
    if (waited >= minMs && (!isSpeaking() || waited >= maxMs)) {
      fn();
      return;
    }
    timer = window.setTimeout(check, waited < minMs ? minMs - waited : 120);
  };
  timer = window.setTimeout(check, Math.max(0, minMs));
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}
