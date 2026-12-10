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
    secs: 60,
  },
  {
    kind: 'walking',
    title: '걷는 중에 생기는 일',
    desc: '확인 버튼 → 길 이탈 → 화면 꺼짐',
    secs: 40,
  },
  { kind: 'as', title: '고장 났을 때', desc: '점검 → 무료 교체 → 우체통 반송', secs: 30 },
];

export interface ScenarioPanelProps {
  running: ScenarioKind | null;
  onRun: (kind: ScenarioKind) => void;
  onStop: () => void;
  onReset: () => void;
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
    </section>
  );
}
