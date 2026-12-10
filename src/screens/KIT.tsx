import { useState } from 'react';
import type { FlowAction, FlowState } from '../app/flow';
import { speak } from '../app/speech';
import { COPY } from '../copy';
import { DEFAULT_DESTINATION, DEMO_AS, DEMO_NEARBY_PLACES } from '../demo';
import { Button } from '../components/Button';
import { CallLink } from '../components/CallLink';
import { ChoiceRow } from '../components/ChoiceRow';
import { DeviceBack } from '../components/DeviceBack';
import { InfoPanel } from '../components/InfoPanel';
import { ListeningRing } from '../components/ListeningRing';
import { MiniMap } from '../components/MiniMap';
import { StepTracker } from '../components/StepTracker';
import { TopBar } from '../components/TopBar';
import { WingMoment } from '../components/WingMoment';
import './KIT.css';

export interface KitScreenProps {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  onLongPressLogo: () => void;
}

export function KIT({ state, dispatch, onLongPressLogo }: KitScreenProps) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState<string | undefined>(undefined);
  const [topChecked, setTopChecked] = useState(true);
  const [bottomChecked, setBottomChecked] = useState(false);
  const [wingKey, setWingKey] = useState(1);

  const handleToggleListening = () => {
    const next = !listening;
    setListening(next);
    if (next) {
      setTranscript(COPY.kit.listeningDone);
      if (state.soundOn) {
        speak(COPY.kit.listeningDone);
      }
    } else {
      setTranscript(undefined);
    }
  };

  return (
    <div className="screen kit-screen">
      <TopBar
        showLogo
        onLongPressLogo={onLongPressLogo}
        soundOn={state.soundOn}
        onToggleSound={() => dispatch({ type: 'TOGGLE_SOUND' })}
      />

      <h1 className="screen-title">{COPY.kit.title}</h1>
      <p className="screen-desc">{COPY.kit.subtitle}</p>

      <div className="kit-list">
        <section className="kit-section">
          <h2 className="kit-section__heading">{COPY.kit.sections.logo}</h2>
          <div className="kit-logos">
            <img src={`${import.meta.env.BASE_URL}logos/nabia-logo.svg`} alt="나비아 로고" className="kit-logos__main" />
            <img src={`${import.meta.env.BASE_URL}logos/nabia-symbol.svg`} alt="나비아 심볼" className="kit-logos__symbol" />
          </div>
        </section>

        <section className="kit-section">
          <h2 className="kit-section__heading">{COPY.kit.sections.topBar}</h2>
          <div className="kit-surface">
            <TopBar
              onBack={() => dispatch({ type: 'SHOW_TOAST', message: '뒤로 버튼을 눌렀어요' })}
              soundOn={state.soundOn}
              onToggleSound={() => dispatch({ type: 'TOGGLE_SOUND' })}
            />
          </div>
        </section>

        <section className="kit-section">
          <h2 className="kit-section__heading">{COPY.kit.sections.buttons}</h2>
          <div className="kit-stack">
            <Button
              variant="primary"
              onClick={() => dispatch({ type: 'SHOW_TOAST', message: '주 버튼을 눌렀어요' })}
            >
              {COPY.kit.primaryBtn}
            </Button>
            <Button
              variant="secondary"
              onClick={() => dispatch({ type: 'SHOW_TOAST', message: '보조 버튼을 눌렀어요' })}
            >
              {COPY.kit.secondaryBtn}
            </Button>
            <Button
              variant="text"
              onClick={() => dispatch({ type: 'SHOW_TOAST', message: '글자 버튼을 눌렀어요' })}
            >
              {COPY.kit.textBtn}
            </Button>
          </div>
        </section>

        <section className="kit-section">
          <h2 className="kit-section__heading">{COPY.kit.sections.infoPanel}</h2>
          <InfoPanel
            label={DEFAULT_DESTINATION.name}
            value={`${DEFAULT_DESTINATION.durationLabel} · ${DEFAULT_DESTINATION.distanceLabel}`}
            note="이 기록은 이 폰에만 저장돼요"
          />
        </section>

        <section className="kit-section">
          <h2 className="kit-section__heading">{COPY.kit.sections.choiceRow}</h2>
          <div className="kit-stack">
            {DEMO_NEARBY_PLACES.map((place) => (
              <ChoiceRow
                key={place.id}
                title={place.name}
                meta={place.walkLabel}
                description={place.reason}
                onClick={() =>
                  dispatch({
                    type: 'SHOW_TOAST',
                    message: `${place.name}을 선택했어요`,
                  })
                }
              />
            ))}
          </div>
        </section>

        <section className="kit-section">
          <h2 className="kit-section__heading">{COPY.kit.sections.listening}</h2>
          <ListeningRing
            listening={listening}
            label={listening ? COPY.kit.listeningActive : COPY.kit.listeningIdle}
            transcript={transcript}
            onPress={handleToggleListening}
          />
        </section>

        <section className="kit-section">
          <h2 className="kit-section__heading">{COPY.kit.sections.wing}</h2>
          <div className="kit-stack">
            <WingMoment visible triggerKey={wingKey + state.wingKey} />
            <Button variant="secondary" onClick={() => setWingKey((prev) => prev + 1)}>
              {COPY.kit.replayWing}
            </Button>
          </div>
        </section>

        <section className="kit-section">
          <h2 className="kit-section__heading">{COPY.kit.sections.map}</h2>
          <MiniMap stepIndex={state.guideStep} destinationName={DEFAULT_DESTINATION.name} />
        </section>

        <section className="kit-section">
          <h2 className="kit-section__heading">{COPY.kit.sections.device}</h2>
          <DeviceBack
            checkedTop={topChecked}
            checkedBottom={bottomChecked}
            onPressTop={() => setTopChecked((v) => !v)}
            onPressBottom={() => setBottomChecked((v) => !v)}
          />
        </section>

        <section className="kit-section">
          <h2 className="kit-section__heading">{COPY.kit.sections.tracker}</h2>
          <StepTracker steps={DEMO_AS.normalSteps} currentIndex={1} />
        </section>

        <section className="kit-section">
          <h2 className="kit-section__heading">{COPY.kit.sections.call}</h2>
          <CallLink
            onCall={() =>
              dispatch({
                type: 'SHOW_TOAST',
                message: COPY.common.callToast,
              })
            }
          />
        </section>
      </div>
    </div>
  );
}
