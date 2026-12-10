import { Check } from 'lucide-react';
import './DeviceBack.css';
export interface DeviceBackProps {
  highlight?: 'top' | 'bottom' | 'both' | 'none';
  checkedTop?: boolean;
  checkedBottom?: boolean;
  onPressTop?: () => void;
  onPressBottom?: () => void;
}
export function DeviceBack({highlight='none',checkedTop=false,checkedBottom=false,onPressTop,onPressBottom}:DeviceBackProps){
  return <div className="device-back">
    <div className="device-back__photo">
      <img src={`${import.meta.env.BASE_URL}products/navia-attached.png`} alt="민트색 다이어리 케이스에 부착된 나비아" />
      {(['top','bottom'] as const).map((part)=>{
        const checked=part==='top'?checkedTop:checkedBottom;
        const active=highlight===part||highlight==='both';
        const fn=part==='top'?onPressTop:onPressBottom;
        return <button key={part} type="button" disabled={!fn} className={`device-hotspot device-hotspot--${part}${active?' is-highlighted':''}${checked?' is-checked':''}`} aria-label={part==='top'?'나비 버튼 · 길 안내':'돋보기 버튼 · 장소 탐색'} onClick={fn}>{checked?<Check size={22} strokeWidth={3}/>:null}</button>;
      })}
    </div>
    <div className="device-back__legend">
      <button type="button" disabled={!onPressTop} onClick={onPressTop} className={checkedTop?'is-checked':''}>{checkedTop?'✓ ':''}나비 버튼 · 길 안내</button>
      <button type="button" disabled={!onPressBottom} onClick={onPressBottom} className={checkedBottom?'is-checked':''}>{checkedBottom?'✓ ':''}돋보기 버튼 · 장소 탐색</button>
    </div>
  </div>
}