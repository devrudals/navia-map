import routeData from './data/route.json';

export type ButtonRole = 'guide' | 'nearby';

export const BUTTON_ROLES: { top: ButtonRole; bottom: ButtonRole } = {
  top: 'guide',
  bottom: 'nearby',
};

export interface GuideDestination {
  id: string;
  name: string;
  destinationWithParticle: string;
  durationLabel: string;
  distanceLabel: string;
  totalMinutes: number;
  steps: string[];
  visualSteps: { action: string; landmark: string }[];
  remainingMinutes: number[];
}

export interface NearbyPlace {
  id: string;
  name: string;
  walkLabel: string;
  reason: string;
  destination: GuideDestination;
}

export interface AsStepItem {
  label: string;
  date: string;
}

export interface VisitedPlace {
  date: string;
  name: string;
}

export const DEMO_USER = {
  name: '미숙 님', // [확인 필요] 덱 페르소나 확정 이름
  age: 63,
  address: '경기 고양시 일산동구 마두동',
  homeShort: '마두역', // §7 공개 출발 지점
};

export const DEMO_DEVICE = {
  serial: 'NB-26-01284',
  registeredAt: '2026년 12월 14일(월)',
  warrantyEndIn: '2027년 12월 13일',
  registeredOut: '2025년 11월 3일',
  warrantyEndOut: '2026년 11월 2일',
  today: '2027년 5월 20일(목)',
  lastPressed: '오늘 오전 10:12',
};

export const DEMO_VISITED_PLACES: VisitedPlace[] = [
  { date: '5월 12일', name: '일산호수공원' },
  { date: '5월 6일', name: '라페스타' },
];

function formatDistanceLabel(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)}km`;
  }
  return `${meters}m`;
}

const realDuration = routeData.durationMinutes;
const realDistanceLabel = formatDistanceLabel(routeData.distanceMeters);

export const DEFAULT_DESTINATION: GuideDestination = {
  id: 'aramnuri',
  name: '고양아람누리',
  destinationWithParticle: '고양아람누리로',
  durationLabel: `걸어서 ${realDuration}분`,
  distanceLabel: realDistanceLabel,
  totalMinutes: realDuration,
  steps: [
    '마두역에서 큰길(중앙로)을 따라 정발산역 쪽으로 곧장 걸어가세요',
    '정발산역 앞에서 오른쪽으로 건너 공원 산책길로 들어가세요',
    '산책길을 따라 걷다 갈림길에서 오른쪽으로 이어 가세요',
    '오른쪽으로 돌아 왼편에 고양아람누리가 보이면 다 왔어요',
  ],
  visualSteps: [
    { action: '정발산역 쪽으로 곧장 가세요', landmark: '마두역에서 중앙로를 따라가요' },
    { action: '오른쪽으로 건너세요', landmark: '정발산역 앞에서 공원 산책길로 들어가요' },
    { action: '갈림길에서 오른쪽 길로 가세요', landmark: '산책길을 따라가요' },
    { action: '오른쪽으로 돌아가세요', landmark: '왼편에 고양아람누리가 보여요' },
  ],
  remainingMinutes: [realDuration, Math.max(2, Math.round(realDuration * 0.45)), 4, 1],
};

export const DEMO_NEARBY_PLACES: NearbyPlace[] = [
  {
    id: 'jeongbalsan',
    name: '정발산 둘레길',
    walkLabel: '걸어서 8분',
    reason: '계단 없이 한 바퀴 돌 수 있어요',
    destination: {
      id: 'jeongbalsan',
      name: '정발산 둘레길',
      destinationWithParticle: '정발산 둘레길로',
      durationLabel: '걸어서 8분',
      distanceLabel: '520m',
      totalMinutes: 8,
      steps: [
        '마두역 4번 출구 쪽에서 정발산 방향으로 걸어가세요',
        '작은 사거리에서 나무가 많은 쪽으로 건너세요',
        '오른쪽 흙길 입구가 보이면 곧장 들어가세요',
        '쉼터 벤치가 보이면 다 왔어요',
      ],
      visualSteps: [
        { action: '정발산 쪽으로 가세요', landmark: '마두역 4번 출구 쪽에서 출발해요' },
        { action: '나무가 많은 쪽으로 건너세요', landmark: '작은 사거리에서 길을 건너요' },
        { action: '오른쪽 흙길로 들어가세요', landmark: '입구가 보이면 곧장 가요' },
        { action: '쉼터 벤치까지 가세요', landmark: '벤치가 보이면 다 왔어요' },
      ],
      remainingMinutes: [7, 5, 3, 1],
    },
  },
  {
    id: 'aram-museum',
    name: '아람미술관',
    walkLabel: `걸어서 ${realDuration}분`,
    reason: '평일 오전엔 조용해요',
    destination: {
      id: 'aram-museum',
      name: '아람미술관',
      destinationWithParticle: '아람미술관으로',
      durationLabel: `걸어서 ${realDuration}분`,
      distanceLabel: realDistanceLabel,
      totalMinutes: realDuration,
      steps: DEFAULT_DESTINATION.steps,
      visualSteps: DEFAULT_DESTINATION.visualSteps,
      remainingMinutes: DEFAULT_DESTINATION.remainingMinutes,
    },
  },
];

export const DEMO_SUPPORT = {
  phone: '1600-0000',
  bankAccount: '예시은행 000-000000-00',
  bankHolder: '(주)나비아',
  paidPrice: '9,900원',
  speechSample: '아람누리 가는 길 알려줘',
};

export const DEMO_AS = {
  normalSteps: [
    { label: '교체 접수', date: '5월 20일(목)' },
    { label: '방문 수거', date: '방문 일정 안내 예정' },
    { label: '회사 도착 · 새 기기 발송', date: '수거 후 안내 예정' },
    { label: '새 기기 도착', date: '발송 후 안내 예정' },
  ] satisfies AsStepItem[],
  lostSteps: [
    { label: '접수 · 결제 완료', date: '5월 20일(목)' },
    { label: '새 기기 발송', date: '5월 21일(금)' },
    { label: '새 기기 도착', date: '5월 24일(월)' },
  ] satisfies AsStepItem[],
};

export function getDestinationById(id: string): GuideDestination {
  const nearby = DEMO_NEARBY_PLACES.find((place) => place.id === id);
  return nearby ? nearby.destination : DEFAULT_DESTINATION;
}

export function getWarrantyEndLabel(
  scenario: 'warranty_in' | 'warranty_out',
): string {
  return scenario === 'warranty_in' ? DEMO_DEVICE.warrantyEndIn : DEMO_DEVICE.warrantyEndOut;
}
