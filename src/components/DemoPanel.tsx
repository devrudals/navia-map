import type { FlowAction, FlowState, ScreenId } from '../app/flow';
import './DemoPanel.css';

export interface DemoPanelProps {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  variant: 'sidebar' | 'sheet';
  onClose?: () => void;
}

const FLOW: { title: string; screens: { id: ScreenId; name: string; detail: string }[] }[] = [
  { title: '처음 사용', screens: [
    { id: 'S1', name: '시작', detail: '나비아를 만나고 등록 시작' },
    { id: 'S2', name: '버튼 연결', detail: '폰 뒤 버튼 두 개 확인' },
    { id: 'S3', name: '집 주소 등록', detail: '귀가 안내에 사용할 주소' },
    { id: 'S4', name: '등록 완료', detail: '버튼 역할과 보증 안내' },
  ] },
  { title: '일상과 길 안내', screens: [
    { id: 'H1', name: '내 나비아', detail: '두 버튼의 역할과 방문 기록' },
    { id: 'G1', name: '목적지 말하기', detail: '가고 싶은 곳 찾기' },
    { id: 'G2', name: '출발 전 확인', detail: '목적지와 첫 경로 살피기' },
    { id: 'G3', name: '걷는 중 안내', detail: '지금 할 일과 남은 길' },
    { id: 'G4', name: '길을 벗어났을 때', detail: '현재 위치에서 다시 안내' },
    { id: 'G5', name: '도착', detail: '도착 확인과 다음 탐색' },
  ] },
  { title: '주변 탐색 · 길 안내로 연결', screens: [
    { id: 'N1', name: '근처 장소 고르기', detail: '장소 선택 후 출발 전 확인으로' },
  ] },
  { title: '고장과 기기 교체', screens: [
    { id: 'A1', name: '고장 신고', detail: '문제 확인 시작' },
    { id: 'A2', name: '버튼 점검', detail: '기기 반응 확인' },
    { id: 'A3', name: '점검 결과', detail: '교체 필요 여부 확인' },
    { id: 'A4', name: '교체 안내', detail: '무료 또는 유상 교체' },
    { id: 'A5', name: '결제 선택', detail: '유상 교체 시' },
    { id: 'A6', name: '계좌로 보내기', detail: '유상 교체 시' },
    { id: 'A7', name: '방문 수거', detail: '기기 포장과 수거 안내' },
    { id: 'A8', name: '교체 진행', detail: '수거와 배송 상태' },
    { id: 'A9', name: '새 기기 등록', detail: '새 버튼 연결과 보증 갱신' },
  ] },
];

export function DemoPanel({ state, dispatch, variant, onClose }: DemoPanelProps) {
  const jump = (id: ScreenId) => {
    dispatch({ type: 'JUMP_TO_SCREEN', to: id });
    if (variant === 'sheet') onClose?.();
  };

  return (
    <aside className={`demo-panel demo-panel--${variant}`} aria-label="나비아 화면 흐름">
      <div className="demo-panel__header">
        <div>
          <p className="demo-panel__eyebrow">NAVIA · 화면 둘러보기</p>
          <h2 className="demo-panel__title">나비아 사용 흐름</h2>
          <p className="demo-panel__intro">항목을 누르면 해당 화면을 바로 볼 수 있어요.</p>
        </div>
        {variant === 'sheet' && onClose ? (
          <button type="button" className="demo-panel__close" onClick={onClose} aria-label="화면 목록 닫기">닫기</button>
        ) : null}
      </div>

      <nav className="demo-panel__flow" aria-label="화면 순서">
        {FLOW.map((group) => (
          <section className="demo-panel__section" key={group.title} aria-label={group.title}>
            <h3>{group.title}</h3>
            <ol>
              {group.screens.map(({ id, name, detail }) => (
                <li key={id}>
                  <button
                    type="button"
                    className={`demo-panel__step${state.screen === id ? ' is-active' : ''}`}
                    aria-current={state.screen === id ? 'step' : undefined}
                    onClick={() => jump(id)}
                  >
                    <span className="demo-panel__dot" aria-hidden="true" />
                    <span className="demo-panel__step-copy">
                      <span className="demo-panel__step-name">{name}<span className="demo-panel__code">{id}</span></span>
                      <span className="demo-panel__step-detail">{detail}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </nav>

      <details className="demo-panel__tools">
        <summary>시연 조절 · 버튼과 상태</summary>
        <div className="demo-panel__tool-row">
          <button type="button" onClick={() => dispatch({ type: 'PRESS_PHYSICAL_BUTTON', position: 'top' })}>위 버튼</button>
          <button type="button" onClick={() => dispatch({ type: 'PRESS_PHYSICAL_BUTTON', position: 'bottom' })}>아래 버튼</button>
          <button type="button" onClick={() => dispatch({ type: 'OPEN_APP_ICON' })}>홈</button>
          <button type="button" onClick={() => dispatch({ type: 'NEXT_STEP' })}>다음 안내</button>
          <button type="button" onClick={() => dispatch({ type: 'OFF_ROUTE' })}>길 이탈</button>
          <button type="button" onClick={() => dispatch({ type: 'SET_CHECK_MODE', mode: 'ok' })}>버튼 인식</button>
          <button type="button" onClick={() => dispatch({ type: 'SET_CHECK_MODE', mode: 'ng' })}>인식 안 됨</button>
          <button type="button" onClick={() => dispatch({ type: 'SET_SCENARIO', scenario: 'warranty_in' })}>무료 교체</button>
          <button type="button" onClick={() => dispatch({ type: 'SET_SCENARIO', scenario: 'warranty_out' })}>유상 교체</button>
          <button type="button" onClick={() => jump('KIT')}>UI 견본</button>
        </div>
      </details>
    </aside>
  );
}
