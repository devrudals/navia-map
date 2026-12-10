import { useEffect, useState } from 'react';
import {
  currentVoice,
  koreanVoices,
  onVoicesChanged,
  setVoicePreference,
  speak,
  voicePreference,
} from '../app/speech';
import { COPY } from '../copy';

export type ScenarioKind = 'setup' | 'guide' | 'walking' | 'as' | 'all';

export interface ScenarioDef {
  kind: ScenarioKind;
  title: string;
  desc: string;
  secs: number;
}

/** 발표용 시나리오. 숫자 키 1~4로도 시작한다. */
export const SCENARIOS: ScenarioDef[] = [
  {
    kind: 'setup',
    title: '처음 붙이고 등록하기',
    desc: '붙이기 → 첫 버튼 → 두 버튼 등록',
    secs: 30,
  },
  {
    kind: 'guide',
    title: '말로 목적지 정하고 도착까지',
    desc: '방향 맞추기 → 걷기 → 도착 → 탐색',
    secs: 80,
  },
  {
    kind: 'walking',
    title: '걷는 중에 생기는 일',
    desc: '확인 버튼 → 길 이탈 → 화면 꺼짐',
    secs: 50,
  },
  { kind: 'as', title: '고장 났을 때', desc: '점검 → 무료 교체 → 우체통 반송', secs: 30 },
];

export interface ScenarioPanelProps {
  running: ScenarioKind | null;
  onRun: (kind: ScenarioKind) => void;
  onStop: () => void;
  onReset: () => void;
}

/** 'Microsoft SunHi Online (Natural) - Korean (Korea)' → 'SunHi (Natural)' */
function shortVoiceName(name: string): string {
  return name
    .replace(/\s*[-–]\s*(Korean|한국어).*$/i, '')
    .replace(/\s*\((Korean|한국어)[^)]*\)\s*$/i, '')
    .replace(/^Microsoft\s+/i, '')
    .replace(/\s+Online\s+/i, ' ');
}

/** 발표하는 컴퓨터에서 가장 자연스러운 목소리를 고른다 */
function VoicePicker() {
  const [voices, setVoices] = useState(() => koreanVoices());
  const [pref, setPref] = useState(() => voicePreference());
  useEffect(() => {
    const refresh = () => setVoices(koreanVoices());
    const off = onVoicesChanged(refresh);
    const timer = window.setTimeout(refresh, 800); // 목록을 늦게 주는 브라우저 대비
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, []);

  if (voices.length === 0) {
    return <p className="scenario-panel__voice-empty">{COPY.stage.voiceNone}</p>;
  }
  const value = pref && voices.some((v) => v.name === pref) ? pref : '';
  const auto = shortVoiceName(voices[0].name);
  return (
    <div className="scenario-panel__voice">
      <label className="scenario-panel__voice-label">
        <span>{COPY.stage.voiceLabel}</span>
        <select
          className="scenario-panel__voice-select"
          value={value}
          title={currentVoice()?.name}
          onChange={(e) => {
            const next = e.target.value || null;
            setVoicePreference(next);
            setPref(next);
            e.currentTarget.blur();
            speak(COPY.stage.voiceSample);
          }}
        >
          <option value="">{COPY.stage.voiceAuto(auto)}</option>
          {voices.map((v) => (
            <option key={v.voiceURI || v.name} value={v.name}>
              {shortVoiceName(v.name)}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="scenario-panel__voice-try"
        onClick={(e) => {
          e.currentTarget.blur();
          speak(COPY.stage.voiceSample);
        }}
      >
        {COPY.stage.voiceTry}
      </button>
    </div>
  );
}

export function ScenarioPanel({ running, onRun, onStop, onReset }: ScenarioPanelProps) {
  return (
    <section className="scenario-panel" aria-label={COPY.stage.scenarioTitle}>
      <header className="scenario-panel__head">
        <h2 className="scenario-panel__title">{COPY.stage.scenarioTitle}</h2>
        <span className="scenario-panel__hint">{COPY.stage.scenarioHint}</span>
      </header>
      <ol className="scenario-panel__list">
        {SCENARIOS.map((sc, i) => {
          const active = running === sc.kind;
          return (
            <li key={sc.kind}>
              <button
                type="button"
                className={['scenario-panel__item', active ? 'is-active' : ''].join(' ')}
                onClick={() => (active ? onStop() : onRun(sc.kind))}
              >
                <span className="scenario-panel__num">{i + 1}</span>
                <span className="scenario-panel__text">
                  <span className="scenario-panel__name">
                    {sc.title}
                    <span className="scenario-panel__secs">{sc.secs}초</span>
                  </span>
                  <span className="scenario-panel__desc">
                    {active ? COPY.stage.scenarioStop : sc.desc}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <footer className="scenario-panel__foot">
        <button
          type="button"
          className={['scenario-panel__all', running === 'all' ? 'is-active' : ''].join(' ')}
          onClick={() => (running === 'all' ? onStop() : onRun('all'))}
        >
          {running === 'all' ? COPY.stage.scenarioStopAll : COPY.stage.scenarioAll}
        </button>
        <button type="button" className="scenario-panel__reset" onClick={onReset}>
          {COPY.stage.scenarioReset}
        </button>
      </footer>
      <VoicePicker />
    </section>
  );
}
