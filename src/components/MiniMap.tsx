import './MiniMap.css';

export interface MiniMapProps {
  stepIndex: number;
  destinationName?: string;
}

const WAYPOINTS = [
  { x: 46, y: 154 },
  { x: 118, y: 154 },
  { x: 118, y: 84 },
  { x: 256, y: 52 },
];

export function MiniMap({ stepIndex, destinationName = '고양아람누리' }: MiniMapProps) {
  const safeIndex = Math.max(0, Math.min(stepIndex, WAYPOINTS.length - 1));
  const current = WAYPOINTS[safeIndex];

  return (
    <div className="mini-map" role="img" aria-label={`현재 ${safeIndex + 1}단계 이동 중, 목적지 ${destinationName}`}>
      <svg className="mini-map__svg" viewBox="0 0 312 200" width="312" height="200">
        {/* Background */}
        <rect x="0" y="0" width="312" height="200" rx="14" className="mini-map__ground" />

        {/* Calm road network */}
        <path d="M 16 154 H 296" className="mini-map__road" />
        <path d="M 118 20 V 184" className="mini-map__road" />
        <path d="M 118 84 H 296" className="mini-map__road" />

        {/* Major blocks */}
        <rect x="26" y="34" width="70" height="44" rx="8" className="mini-map__block" />
        <rect x="144" y="106" width="84" height="32" rx="8" className="mini-map__block" />
        <rect x="218" y="24" width="76" height="44" rx="8" className="mini-map__block" />

        {/* Walking route */}
        <polyline
          points="46,154 118,154 118,84 256,52"
          fill="none"
          className="mini-map__route"
        />

        {/* Labels (17px in 312x200 1:1 coordinate space) */}
        <text x="26" y="184" className="mini-map__label">출발</text>
        <text x="130" y="103" className="mini-map__label">정발산역</text>
        <text x="290" y="38" textAnchor="end" className="mini-map__dest">{destinationName}</text>

        {/* Destination pin */}
        <circle cx="256" cy="52" r="7" className="mini-map__dest-dot" />

        {/* Current position */}
        <circle cx={current.x} cy={current.y} r="13" className="mini-map__pulse" />
        <circle cx={current.x} cy={current.y} r="7" className="mini-map__current" />
      </svg>
    </div>
  );
}
