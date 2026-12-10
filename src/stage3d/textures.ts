import {
  CanvasTexture,
  ClampToEdgeWrapping,
  LinearSRGBColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';

/** CSS 토큰 값 읽기 (색은 tokens.css 한 곳에서만 정한다) */
export function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas unavailable');
  return [c, ctx];
}

/** 높이 지도(회색조) → 노멀 지도. three.js는 +Y 위쪽(OpenGL) 규약, 캔버스는 flipY로 올라간다. */
function heightToNormal(src: CanvasRenderingContext2D, w: number, h: number, strength: number) {
  const hd = src.getImageData(0, 0, w, h).data;
  const [nc, nctx] = canvas(w, h);
  const out = nctx.createImageData(w, h);
  const o = out.data;
  const H = (x: number, y: number) => {
    const xx = Math.min(w - 1, Math.max(0, x));
    const yy = Math.min(h - 1, Math.max(0, y));
    return hd[(yy * w + xx) * 4] / 255;
  };
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const nx = -dx;
      const ny = dy;
      const len = Math.hypot(nx, ny, 1);
      const i = (y * w + x) * 4;
      o[i] = ((nx / len) * 0.5 + 0.5) * 255;
      o[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      o[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      o[i + 3] = 255;
    }
  }
  nctx.putImageData(out, 0, 0);
  return nc;
}

function addGrain(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, seed = 1) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 번개무늬(뇌문) 한 칸: 98 단위 타일 안의 꺾은선 */
const MEANDER: Array<[number, number]> = [
  [6, 92],
  [6, 6],
  [92, 6],
  [92, 70],
  [28, 70],
  [28, 28],
  [70, 28],
  [70, 50],
  [48, 50],
];

export interface LeatherTextures {
  map: Texture;
  normalMap: Texture;
}

const leatherCache = new Map<string, LeatherTextures>();

/**
 * 엠보싱 다이어리 케이스 가죽: 번개무늬 눌림 + 가죽 결 + 가장자리 박음질.
 * worldW/H = 케이스 크기(무대 px). UV는 도형 좌표(가운데 원점)를 그대로 쓰므로 repeat/offset으로 맞춘다.
 */
export function leatherTextures(worldW: number, worldH: number, cornerR: number): LeatherTextures {
  const key = `${worldW}x${worldH}`;
  const hit = leatherCache.get(key);
  if (hit) return hit;

  const ppu = 2.4; // 캔버스 px / 무대 단위
  const W = Math.round(worldW * ppu);
  const H = Math.round(worldH * ppu);
  const tile = 98 * ppu;

  // 높이 지도
  const [, h] = canvas(W, H);
  h.fillStyle = 'rgb(140,140,140)';
  h.fillRect(0, 0, W, H);
  h.filter = `blur(${2.2 * ppu}px)`;
  h.strokeStyle = 'rgb(70,70,70)';
  h.lineWidth = 5.5 * ppu;
  h.lineJoin = 'miter';
  h.lineCap = 'square';
  for (let ty = -tile; ty < H + tile; ty += tile) {
    for (let tx = -tile; tx < W + tile; tx += tile) {
      h.beginPath();
      MEANDER.forEach(([mx, my], i) => {
        const px = tx + (mx - 14) * ppu;
        const py = ty + (my - 10) * ppu;
        if (i === 0) h.moveTo(px, py);
        else h.lineTo(px, py);
      });
      h.stroke();
    }
  }
  h.filter = 'none';
  // 박음질: 가장자리에서 9 단위 안쪽, 살짝 솟은 실
  h.save();
  h.strokeStyle = 'rgb(200,200,200)';
  h.lineWidth = 1.8 * ppu;
  h.setLineDash([6 * ppu, 4 * ppu]);
  roundedRectPath(h, 9 * ppu, 9 * ppu, W - 18 * ppu, H - 18 * ppu, (cornerR - 8) * ppu);
  h.stroke();
  h.restore();
  addGrain(h, W, H, 22, 7);

  const normalCanvas = heightToNormal(h, W, H, 3.2);

  // 색 지도
  const [cc, c] = canvas(W, H);
  c.fillStyle = token('--stage-case');
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 0.45;
  c.filter = `blur(${3 * ppu}px)`;
  c.strokeStyle = token('--stage-case-emboss-dark');
  c.lineWidth = 5 * ppu;
  for (let ty = -tile; ty < H + tile; ty += tile) {
    for (let tx = -tile; tx < W + tile; tx += tile) {
      c.beginPath();
      MEANDER.forEach(([mx, my], i) => {
        const px = tx + (mx - 14) * ppu;
        const py = ty + (my - 10) * ppu;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      });
      c.stroke();
    }
  }
  c.filter = 'none';
  c.globalAlpha = 1;
  c.strokeStyle = token('--stage-case-stitch');
  c.lineWidth = 1.6 * ppu;
  c.setLineDash([6 * ppu, 4 * ppu]);
  roundedRectPath(c, 9 * ppu, 9 * ppu, W - 18 * ppu, H - 18 * ppu, (cornerR - 8) * ppu);
  c.stroke();
  c.setLineDash([]);
  addGrain(c, W, H, 7, 3);

  const map = new CanvasTexture(cc);
  map.colorSpace = SRGBColorSpace;
  const normalMap = new CanvasTexture(normalCanvas);
  normalMap.colorSpace = LinearSRGBColorSpace;
  for (const t of [map, normalMap]) {
    t.wrapS = ClampToEdgeWrapping;
    t.wrapT = ClampToEdgeWrapping;
    t.repeat.set(1 / worldW, 1 / worldH);
    t.offset.set(0.5, 0.5);
    t.anisotropy = 8;
  }
  const result = { map, normalMap };
  leatherCache.set(key, result);
  return result;
}

let deskCache: LeatherTextures | null = null;

/** 탁자: 무광 리넨 종이 결 */
export function deskTextures(): LeatherTextures {
  if (deskCache) return deskCache;
  const S = 512;
  const [, h] = canvas(S, S);
  h.fillStyle = 'rgb(128,128,128)';
  h.fillRect(0, 0, S, S);
  h.globalAlpha = 0.18;
  for (let i = 0; i < S; i += 3) {
    h.fillStyle = i % 2 ? 'rgb(150,150,150)' : 'rgb(110,110,110)';
    h.fillRect(0, i, S, 1);
    h.fillRect(i, 0, 1, S);
  }
  h.globalAlpha = 1;
  addGrain(h, S, S, 26, 11);
  const normalCanvas = heightToNormal(h, S, S, 1.2);

  const [cc, c] = canvas(S, S);
  c.fillStyle = token('--stage-desk');
  c.fillRect(0, 0, S, S);
  c.globalAlpha = 0.25;
  c.strokeStyle = token('--stage-desk-fiber');
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 97) % S;
    const y = (i * 61) % S;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 14 + (i % 7) * 3, y + (i % 5) - 2);
    c.stroke();
  }
  c.globalAlpha = 1;
  addGrain(c, S, S, 6, 5);

  const map = new CanvasTexture(cc);
  map.colorSpace = SRGBColorSpace;
  const normalMap = new CanvasTexture(normalCanvas);
  normalMap.colorSpace = LinearSRGBColorSpace;
  for (const t of [map, normalMap]) {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.repeat.set(9, 6);
    t.anisotropy = 8;
  }
  deskCache = { map, normalMap };
  return deskCache;
}

let searchCache: Texture | null = null;

/** 하단 버튼 돋보기 (lucide Search와 같은 비율) */
export function searchIconTexture(): Texture {
  if (searchCache) return searchCache;
  const S = 256;
  const [cc, c] = canvas(S, S);
  const k = S / 24;
  c.strokeStyle = token('--text');
  c.lineWidth = 2.6 * k;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(11 * k, 11 * k, 8 * k, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.moveTo(21 * k, 21 * k);
  c.lineTo(16.65 * k, 16.65 * k);
  c.stroke();
  searchCache = new CanvasTexture(cc);
  searchCache.colorSpace = SRGBColorSpace;
  searchCache.anisotropy = 8;
  return searchCache;
}
