/**
 * 하단 초승달 버튼 윤곽 (2D SVG · 3D 공용).
 * 좌표: 왼쪽 위가 (0, 0), 아래로 갈수록 y 증가. 위쪽은 원형 버튼을 감싸며 오목하다.
 */
export type CrescentSegment =
  | { kind: 'M' | 'L'; p: [number, number] }
  | {
      kind: 'C';
      c1: [number, number];
      c2: [number, number];
      p: [number, number];
    };

export function crescentSegments(w: number, h: number): CrescentSegment[] {
  const dip = h * 0.34;
  const r = w / 2;
  return [
    { kind: 'M', p: [w * 0.05, h * 0.1] },
    {
      kind: 'C',
      c1: [w * 0.28, dip + h * 0.12],
      c2: [w * 0.72, dip + h * 0.12],
      p: [w * 0.95, h * 0.1],
    },
    { kind: 'C', c1: [w, h * 0.08], c2: [w, h * 0.16], p: [w, h * 0.24] },
    { kind: 'L', p: [w, h - r * 0.62] },
    { kind: 'C', c1: [w, h - r * 0.2], c2: [w * 0.78, h], p: [w / 2, h] },
    {
      kind: 'C',
      c1: [w * 0.22, h],
      c2: [0, h - r * 0.2],
      p: [0, h - r * 0.62],
    },
    { kind: 'L', p: [0, h * 0.24] },
    { kind: 'C', c1: [0, h * 0.16], c2: [0, h * 0.08], p: [w * 0.05, h * 0.1] },
  ];
}

export function crescentPath(w: number, h: number): string {
  return (
    crescentSegments(w, h)
      .map((s) =>
        s.kind === 'C'
          ? `C ${s.c1[0]} ${s.c1[1]}, ${s.c2[0]} ${s.c2[1]}, ${s.p[0]} ${s.p[1]}`
          : `${s.kind} ${s.p[0]} ${s.p[1]}`,
      )
      .join(' ') + ' Z'
  );
}
