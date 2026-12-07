import type { CityDistrict } from '../protocol';
import { mulberry } from '../theme/tiles';

/**
 * 트렌드 시티 지도 그림. 반복 타일이 아니라 도시 전체를 한 장의 설계도처럼 그린다(구역마다 땅·건물·소품이 모두 다르고 같은 무늬가 되풀이되지 않는다).
 * - 좌표는 정규화(활동 영역 절반 = 1, 지도는 -1~1)라 영역이 커지고 줄어도 그림은 같은 모양으로 늘고 준다. 건물은 서버(CityMap)가 보낸 벽 목록 그대로다.
 * - 그림은 장면 요소 목록(경계 상자 + 그리기 함수)으로 한 번 만들고, 화면에는 줌에 맞는 해상도의 512px 조각(chunk)으로 구워 캐시해 붙인다.
 *   조각이 아직 없으면 더 거친 단계의 조각을 늘려 붙이고, 프레임마다 몇 장씩만 새로 굽는다.
 * - 밤 빛(가로등·네온·전구 줄·경광등 등)은 조각에 굽지 않고 프레임마다 더하기 합성으로 얹는다.
 */
type Ctx = CanvasRenderingContext2D;
type BB = [number, number, number, number];
type Rnd = () => number;
export interface CityWall { kind: string; x0: number; y0: number; x1: number; y1: number }
interface El { b: BB; d: (c: Ctx, bb: BB) => void }
/** 밤 빛: 정규화 좌표, 반지름, 색, 세기. day는 낮에도 보이는 비율(네온) */
interface Light { x: number; y: number; r: number; rgb: string; a: number; day: number; core?: number }

const C = 2 / 3;          // 칸 한 변(정규화)
const U = C / 1000;       // 칸의 1/1000
const ROAD = 70 * U;      // 도로 폭
const WALK = 26 * U;      // 보도 폭
const CHUNK = 512;
const MAX_CHUNKS = 36;
const BAKE_PER_FRAME = 3;

const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const over = (a: BB, b: BB) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function disc(c: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }

/** 구역 대표 색(미니맵) */
export const DISTRICT_COLOR: Record<CityDistrict, string> = {
  plaza: '#8a7f73', hospital: '#9fb3ad', police: '#3e4654', bank: '#b9ab8a', broadcast: '#2c2540',
  downtown: '#3a3946', market: '#6a4d3c', alley: '#23272e', residential: '#4f8a3c',
};

export class CityMapArt {
  private els: El[] = [];
  private lights: Light[] = [];
  private chunks = new Map<string, { cv: HTMLCanvasElement; used: number }>();
  private frame = 0;
  private key = '';

  /** 배치가 바뀌면 장면을 다시 만들고 구운 조각을 버린다 */
  setLayout(grid: CityDistrict[][], walls: CityWall[], jail: [number, number, number]) {
    const key = JSON.stringify([grid, walls, jail]);
    if (key === this.key) return;
    this.key = key;
    this.chunks.clear();
    const b = new SceneBuilder(grid, walls, jail);
    this.els = b.build(); this.lights = b.lights;
  }

  /** 월드 좌표계(이미 줌·카메라가 걸린 ctx)에 지도를 깐다 */
  drawGround(ctx: Ctx, half: number, view: { x: number; y: number }, z: number, w: number, h: number) {
    if (!this.els.length) return;
    this.frame++;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const need = half * z * dpr;                                  // 정규화 1당 필요한 화면 px
    const L = Math.max(0, Math.min(8, Math.ceil(Math.log2(Math.max(1, need) / 256) - 0.25)));
    const vw = w / 2 / z, vh = h / 2 / z;
    const n0x = Math.max(-1, (view.x - vw) / half), n1x = Math.min(1, (view.x + vw) / half);
    const n0y = Math.max(-1, (view.y - vh) / half), n1y = Math.min(1, (view.y + vh) / half);
    if (n1x <= n0x || n1y <= n0y) return;
    this.ensure(0, 0, 0); // 가장 거친 한 장은 늘 있다(빈 곳 메우기)
    let budget = BAKE_PER_FRAME;
    const span = 2 / 2 ** L, pad = 0.6 / z;
    const ix0 = Math.floor((n0x + 1) / span), ix1 = Math.min(2 ** L - 1, Math.floor((n1x + 1) / span));
    const iy0 = Math.floor((n0y + 1) / span), iy1 = Math.min(2 ** L - 1, Math.floor((n1y + 1) / span));
    const smooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;
    for (let iy = iy0; iy <= iy1; iy++) for (let ix = ix0; ix <= ix1; ix++) {
      let ch = this.chunks.get(`${L}:${ix}:${iy}`);
      if (!ch && budget > 0) { budget--; ch = this.ensure(L, ix, iy); }
      const nx = -1 + ix * span, ny = -1 + iy * span;
      if (ch) { ch.used = this.frame; ctx.drawImage(ch.cv, nx * half - pad, ny * half - pad, span * half + pad * 2, span * half + pad * 2); continue; }
      // 아직 굽지 않았다: 가장 가까운 더 거친 조각의 일부를 늘려 붙인다
      for (let l = L - 1; l >= 0; l--) {
        const s = 2 / 2 ** l, jx = Math.floor((nx + 1 + 1e-9) / s), jy = Math.floor((ny + 1 + 1e-9) / s), p = this.chunks.get(`${l}:${jx}:${jy}`);
        if (!p) continue;
        p.used = this.frame;
        const k = CHUNK / s, sx = (nx - (-1 + jx * s)) * k, sy = (ny - (-1 + jy * s)) * k;
        ctx.drawImage(p.cv, sx, sy, span * k, span * k, nx * half - pad, ny * half - pad, span * half + pad * 2, span * half + pad * 2);
        break;
      }
    }
    ctx.imageSmoothingEnabled = smooth;
    if (this.chunks.size > MAX_CHUNKS) { // 오래 안 쓴 것부터 버린다(가장 거친 한 장은 남긴다)
      const old = [...this.chunks.entries()].filter(([k]) => k !== '0:0:0').sort((a, b) => a[1].used - b[1].used);
      for (let i = 0; i < this.chunks.size - MAX_CHUNKS && i < old.length; i++) this.chunks.delete(old[i][0]);
    }
  }

  private ensure(L: number, ix: number, iy: number) {
    const k = `${L}:${ix}:${iy}`;
    let ch = this.chunks.get(k);
    if (ch) return ch;
    const span = 2 / 2 ** L, nx = -1 + ix * span, ny = -1 + iy * span, s = CHUNK / span;
    const cv = document.createElement('canvas'); cv.width = cv.height = CHUNK;
    const c = cv.getContext('2d')!;
    c.setTransform(s, 0, 0, s, -nx * s, -ny * s);
    const bb: BB = [nx, ny, nx + span, ny + span];
    for (const e of this.els) if (over(e.b, bb)) { c.save(); e.d(c, bb); c.restore(); }
    ch = { cv, used: this.frame };
    this.chunks.set(k, ch);
    return ch;
  }

  /** 밤 빛(더하기 합성으로 부른다). night 0~1 */
  drawLights(ctx: Ctx, half: number, view: { x: number; y: number }, z: number, w: number, h: number, night: number) {
    const vw = w / 2 / z, vh = h / 2 / z;
    for (const l of this.lights) {
      const a = l.a * Math.max(night, l.day);
      if (a < 0.02) continue;
      const x = l.x * half, y = l.y * half, r = l.r * half;
      if (x + r < view.x - vw || x - r > view.x + vw || y + r < view.y - vh || y - r > view.y + vh) continue;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${l.rgb},${a})`); g.addColorStop(l.core ?? 0.25, `rgba(${l.rgb},${a * 0.45})`); g.addColorStop(1, `rgba(${l.rgb},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ====================================================================== 장면 만들기

class SceneBuilder {
  private ground: El[] = [];
  private detail: El[] = [];
  private roads: El[] = [];
  private shadows: El[] = [];
  private builds: El[] = [];
  private top: El[] = [];
  lights: Light[] = [];

  constructor(private grid: CityDistrict[][], private walls: CityWall[], private jail: [number, number, number]) {}

  build(): El[] {
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      const d = this.grid[row]?.[col];
      if (!d) continue;
      const x0 = -1 + col * C, y0 = -1 + row * C, rnd = mulberry(1000 + row * 3 + col + d.length * 17);
      const cell: Cell = { d, x0, y0, rnd, P: (fx, fy) => [x0 + fx * C, y0 + fy * C], walls: this.walls.filter((w) => w.x0 >= x0 - 1e-6 && w.x1 <= x0 + C + 1e-6 && w.y0 >= y0 - 1e-6 && w.y1 <= y0 + C + 1e-6) };
      DISTRICTS[d]?.(this, cell);
    }
    this.streets();
    this.jailCell();
    return [...this.ground, ...this.detail, ...this.roads, ...this.shadows, ...this.builds, ...this.top];
  }

  add(layer: 'ground' | 'detail' | 'roads' | 'shadows' | 'builds' | 'top', b: BB, d: (c: Ctx, bb: BB) => void) { this[layer].push({ b, d }); }
  light(x: number, y: number, r: number, rgb: string, a: number, day = 0, core?: number) { this.lights.push({ x, y, r, rgb, a, day, core }); }

  /**
   * 건물 하나(벽): 땅에 드리운 그림자 → 앞쪽(남쪽) 벽면(창문 줄, 지붕보다 어둡다) → 지붕(그리는 함수, 벽면을 뺀 위쪽) → 굵은 윤곽과 지붕 가장자리 빛.
   * 비스듬히 내려다본 것처럼 앞 벽면이 보여서 바닥 무늬와 헷갈리지 않는다. height는 건물 높이 느낌(그림자·벽면 길이 배수)
   */
  building(w: CityWall, roof: (c: Ctx, x: number, y: number, ww: number, hh: number) => void, height = 1, facade = '#3a3f48') {
    const ww = w.x1 - w.x0, hh = w.y1 - w.y0;
    const fh = Math.min(hh * 0.32, 26 * U * Math.max(0.5, height)), sx = 14 * U * height, sy = 20 * U * height;
    this.add('shadows', [w.x0 - 6 * U, w.y0, w.x1 + sx + 6 * U, w.y1 + sy + 6 * U], (c) => {
      c.fillStyle = 'rgba(0,0,0,0.42)';
      c.beginPath(); c.moveTo(w.x1, w.y0 + fh); c.lineTo(w.x1 + sx, w.y0 + fh + sy); c.lineTo(w.x1 + sx, w.y1 + sy); c.lineTo(w.x0 + sx, w.y1 + sy); c.lineTo(w.x0, w.y1); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(w.x0 - 4 * U, w.y0 - 4 * U, ww + 8 * U, hh + 8 * U); // 벽 밑동의 어두운 테
    });
    this.add('builds', [w.x0 - 4 * U, w.y0 - 4 * U, w.x1 + 4 * U, w.y1 + 4 * U], (c) => {
      // 앞 벽면
      const fy = w.y1 - fh;
      const g = c.createLinearGradient(0, fy, 0, w.y1); g.addColorStop(0, facade); g.addColorStop(1, 'rgba(10,12,16,1)');
      c.fillStyle = g; c.fillRect(w.x0, fy, ww, fh);
      c.fillStyle = 'rgba(255,230,170,0.35)'; // 창문 줄
      const win = Math.max(4 * U, Math.min(9 * U, fh * 0.22)), step = win * 2.4;
      for (let x = w.x0 + step * 0.6; x < w.x1 - win; x += step) for (let y = fy + fh * 0.2; y < w.y1 - win * 1.2; y += win * 2) c.fillRect(x, y, win, win * 1.1);
      // 지붕
      c.save(); c.beginPath(); c.rect(w.x0, w.y0, ww, hh - fh); c.clip();
      roof(c, w.x0, w.y0, ww, hh - fh);
      c.restore();
      c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(w.x0, fy - 2.5 * U, ww, 2.5 * U); // 지붕 앞 모서리 빛
      c.strokeStyle = '#0c0e12'; c.lineWidth = 4 * U; c.strokeRect(w.x0, w.y0, ww, hh); // 굵은 윤곽
    });
  }

  /** 정해진 구역 땅: 바탕색 + 크게 번지는 얼룩(같은 무늬가 되풀이되지 않는다) */
  groundFill(cell: Cell, base: string, blobs: [number, number, number][], n = 26, size = [0.08, 0.22]) {
    const { x0, y0, rnd } = cell;
    const spots = Array.from({ length: n }, () => ({ x: x0 + rnd() * C, y: y0 + rnd() * C, r: C * (size[0] + rnd() * (size[1] - size[0])), col: blobs[Math.floor(rnd() * blobs.length)], a: 0.12 + rnd() * 0.18 }));
    this.add('ground', [x0, y0, x0 + C, y0 + C], (c) => {
      c.beginPath(); c.rect(x0, y0, C, C); c.clip();
      c.fillStyle = base; c.fillRect(x0, y0, C, C);
      for (const s of spots) {
        const g = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
        g.addColorStop(0, `rgba(${s.col.join(',')},${s.a})`); g.addColorStop(1, `rgba(${s.col.join(',')},0)`);
        c.fillStyle = g; c.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
      }
    });
  }

  /** 잔 알갱이(돌·풀잎 등): 한 요소로 두고 조각 범위 안의 것만 그린다 */
  speckle(cell: Cell, n: number, draw: (c: Ctx, x: number, y: number, r: Rnd) => void, area?: BB) {
    const [ax0, ay0, ax1, ay1] = area ?? [cell.x0, cell.y0, cell.x0 + C, cell.y0 + C];
    const r = mulberry(Math.floor((ax0 + 3) * 9973 + (ay0 + 3) * 7919));
    const pts = Array.from({ length: n }, () => [ax0 + r() * (ax1 - ax0), ay0 + r() * (ay1 - ay0), r() * 1e9] as const);
    const m = 30 * U;
    this.add('detail', [ax0, ay0, ax1, ay1], (c, bb) => {
      for (const [x, y, s] of pts) if (x > bb[0] - m && x < bb[2] + m && y > bb[1] - m && y < bb[3] + m) draw(c, x, y, mulberry(s));
    });
  }

  /** 칸 경계의 큰길(보도·차선·교차로 횡단보도)과 바깥 둘레 보도 */
  private streets() {
    const ps = [-1 + C, -1 + 2 * C], half = ROAD / 2;
    // 보도
    this.add('roads', [-1, -1, 1, 1], (c) => {
      c.fillStyle = '#9a9ea6';
      for (const p of ps) { c.fillRect(p - half - WALK, -1, ROAD + WALK * 2, 2); c.fillRect(-1, p - half - WALK, 2, ROAD + WALK * 2); }
      c.fillRect(-1, -1, 2, WALK); c.fillRect(-1, 1 - WALK, 2, WALK); c.fillRect(-1, -1, WALK, 2); c.fillRect(1 - WALK, -1, WALK, 2);
      // 보도 블록 줄눈
      c.strokeStyle = 'rgba(60,62,70,0.35)'; c.lineWidth = 1.2 * U;
      c.beginPath();
      for (const p of ps) for (let t = -1; t < 1; t += 18 * U) {
        c.moveTo(p - half - WALK, t); c.lineTo(p - half, t); c.moveTo(p + half, t); c.lineTo(p + half + WALK, t);
        c.moveTo(t, p - half - WALK); c.lineTo(t, p - half); c.moveTo(t, p + half); c.lineTo(t, p + half + WALK);
      }
      c.stroke();
      // 연석
      c.fillStyle = '#6b6f76';
      for (const p of ps) for (const s of [-1, 1]) { c.fillRect(p + s * half - (s < 0 ? 3 * U : 0), -1, 3 * U, 2); c.fillRect(-1, p + s * half - (s < 0 ? 3 * U : 0), 2, 3 * U); }
      // 차도
      c.fillStyle = '#33373e';
      for (const p of ps) { c.fillRect(p - half, -1, ROAD, 2); c.fillRect(-1, p - half, 2, ROAD); }
      c.strokeStyle = 'rgba(255,255,255,0.035)'; c.lineWidth = 6 * U; // 바퀴 자국
      c.beginPath();
      for (const p of ps) for (const o of [-0.25, 0.25]) { c.moveTo(p + o * ROAD, -1); c.lineTo(p + o * ROAD, 1); c.moveTo(-1, p + o * ROAD); c.lineTo(1, p + o * ROAD); }
      c.stroke();
      // 가운데 노란 두 줄, 차로 흰 점선
      c.strokeStyle = '#e0bd45'; c.lineWidth = 2 * U;
      c.beginPath();
      for (const p of ps) for (const o of [-2.2 * U, 2.2 * U]) { c.moveTo(p + o, -1); c.lineTo(p + o, 1); c.moveTo(-1, p + o); c.lineTo(1, p + o); }
      c.stroke();
      c.strokeStyle = 'rgba(240,240,240,0.7)'; c.lineWidth = 2 * U; c.setLineDash([20 * U, 18 * U]);
      c.beginPath();
      for (const p of ps) for (const o of [-ROAD / 4, ROAD / 4]) { c.moveTo(p + o, -1); c.lineTo(p + o, 1); c.moveTo(-1, p + o); c.lineTo(1, p + o); }
      c.stroke(); c.setLineDash([]);
      // 교차로: 차선을 지우고 네 방향 횡단보도와 정지선
      for (const px of ps) for (const py of ps) {
        c.fillStyle = '#33373e'; c.fillRect(px - half, py - half, ROAD, ROAD);
        c.fillStyle = 'rgba(236,240,245,0.85)';
        const cw = 16 * U, bars = 7, bw = ROAD / (bars * 2);
        for (let i = 0; i < bars; i++) {
          const o = -half + bw * (i * 2 + 0.5);
          c.fillRect(px + o, py - half - cw - 4 * U, bw, cw); c.fillRect(px + o, py + half + 4 * U, bw, cw);
          c.fillRect(px - half - cw - 4 * U, py + o, cw, bw); c.fillRect(px + half + 4 * U, py + o, cw, bw);
        }
        c.fillRect(px - half, py - half - cw - 10 * U, half, 2.5 * U); c.fillRect(px, py + half + cw + 8 * U, half, 2.5 * U);
        c.fillRect(px - half - cw - 10 * U, py, 2.5 * U, half); c.fillRect(px + half + cw + 8 * U, py - half, 2.5 * U, half);
      }
    });
    // 가로등(보도에 번갈아, 밤에 빛난다)
    const step = C / 5;
    for (const p of ps) for (let t = -1 + step / 2, i = 0; t < 1; t += step, i++) {
      const side = i % 2 ? 1 : -1, off = half + WALK * 0.55;
      for (const [x, y] of [[p + side * off, t], [t, p - side * off]] as const) {
        this.add('top', [x - 6 * U, y - 6 * U, x + 6 * U, y + 6 * U], (c) => { disc(c, x, y, 4.5 * U, '#2a2d33'); disc(c, x, y, 2.6 * U, '#f3e2b8'); });
        this.light(x, y, 85 * U, '255,205,140', 0.38, 0, 0.12);
      }
    }
    // 길가에 세워 둔 차(교차로를 피해서)
    const r = mulberry(77);
    const cols = ['#c94c4c', '#3f6fb5', '#e6e6e6', '#2b2b2b', '#e2b23c', '#5a9a5a', '#8a5ab0'];
    for (const p of ps) for (let i = 0; i < 9; i++) {
      const t = -1 + r() * 2, vert = r() < 0.5, lane = (r() < 0.5 ? -1 : 1) * ROAD * 0.36;
      if (ps.some((q) => Math.abs(t - q) < ROAD * 1.6)) continue;
      const col = cols[Math.floor(r() * cols.length)], taxi = r() < 0.18;
      const [x, y] = vert ? [p + lane, t] : [t, p + lane];
      car(this, x, y, vert, taxi ? '#f2c230' : col, taxi ? 'taxi' : 'car');
    }
  }

  private jailCell() {
    const [cx, cy, h] = this.jail, x0 = cx - h, y0 = cy - h, s = h * 2;
    this.add('builds', [x0 - 10 * U, y0 - 10 * U, x0 + s + 10 * U, y0 + s + 10 * U], (c) => {
      c.fillStyle = '#2a2e36'; c.fillRect(x0, y0, s, s);
      c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 1.5 * U; c.beginPath(); // 감옥 바닥 타일
      for (let t = x0; t <= x0 + s; t += s / 8) { c.moveTo(t, y0); c.lineTo(t, y0 + s); c.moveTo(x0, t - x0 + y0); c.lineTo(x0 + s, t - x0 + y0); }
      c.stroke();
      for (let i = 0; i < 3; i++) { c.fillStyle = '#4a4f58'; c.fillRect(x0 + s * (0.1 + i * 0.3), y0 + s * 0.08, s * 0.18, s * 0.08); } // 침상
      c.strokeStyle = '#c9ced6'; c.lineWidth = 3.5 * U; c.beginPath();
      for (let i = 1; i < 16; i++) { const x = x0 + (s * i) / 16; c.moveTo(x, y0); c.lineTo(x, y0 + s); }
      c.stroke();
      c.strokeStyle = '#8d939c'; c.lineWidth = 9 * U; c.strokeRect(x0, y0, s, s);
    });
    this.light(cx, cy - h * 0.4, h * 0.9, '200,220,255', 0.18);
  }
}

interface Cell { d: CityDistrict; x0: number; y0: number; rnd: Rnd; P: (fx: number, fy: number) => [number, number]; walls: CityWall[] }

// ====================================================================== 소품

function car(b: SceneBuilder, x: number, y: number, vert: boolean, col: string, kind: 'car' | 'taxi' | 'police' | 'ambulance') {
  const L = 30 * U, W = 15 * U, w = vert ? W : L, h = vert ? L : W;
  b.add('top', [x - w / 2 - 4 * U, y - h / 2 - 4 * U, x + w / 2 + 6 * U, y + h / 2 + 8 * U], (c) => {
    c.fillStyle = 'rgba(0,0,0,0.35)'; rrect(c, x - w / 2 + 2 * U, y - h / 2 + 3 * U, w, h, 4 * U); c.fill();
    c.fillStyle = col; rrect(c, x - w / 2, y - h / 2, w, h, 4 * U); c.fill();
    c.fillStyle = 'rgba(20,30,45,0.75)'; // 앞·뒤 유리
    if (vert) { c.fillRect(x - w * 0.38, y - h * 0.28, w * 0.76, h * 0.14); c.fillRect(x - w * 0.38, y + h * 0.18, w * 0.76, h * 0.1); }
    else { c.fillRect(x - w * 0.28, y - h * 0.38, w * 0.14, h * 0.76); c.fillRect(x + w * 0.18, y - h * 0.38, w * 0.1, h * 0.76); }
    c.fillStyle = 'rgba(255,255,255,0.18)'; rrect(c, x - w * 0.3, y - h * 0.3, w * 0.6, h * 0.6, 3 * U); c.fill(); // 지붕 광택
    if (kind === 'police') {
      c.fillStyle = '#10151f'; if (vert) { c.fillRect(x - w / 2, y - h * 0.5, w, h * 0.22); c.fillRect(x - w / 2, y + h * 0.28, w, h * 0.22); } else { c.fillRect(x - w * 0.5, y - h / 2, w * 0.22, h); c.fillRect(x + w * 0.28, y - h / 2, w * 0.22, h); }
      c.fillStyle = '#ff2846'; c.fillRect(x - 5 * U, y - 2 * U, 5 * U, 4 * U); c.fillStyle = '#2a6bff'; c.fillRect(x, y - 2 * U, 5 * U, 4 * U);
    } else if (kind === 'ambulance') {
      c.fillStyle = '#e0485f'; if (vert) c.fillRect(x - w / 2, y - 1.5 * U, w, 3 * U); else c.fillRect(x - 1.5 * U, y - h / 2, 3 * U, h);
    } else if (kind === 'taxi') {
      c.fillStyle = '#1b1b1b'; c.fillRect(x - 4 * U, y - 2 * U, 8 * U, 4 * U);
    }
  });
  if (kind === 'police') { b.light(x - 3 * U, y, 22 * U, '255,40,70', 0.6); b.light(x + 3 * U, y, 22 * U, '42,107,255', 0.6); }
}

function tree(b: SceneBuilder, x: number, y: number, r: number, rnd: Rnd, hue = 110) {
  const blobs = Array.from({ length: 7 }, () => [rnd() * Math.PI * 2, rnd() * 0.55, 0.32 + rnd() * 0.18, rnd() * 10] as const);
  b.add('top', [x - r * 1.2, y - r * 1.2, x + r * 1.5, y + r * 1.6], (c) => {
    disc(c, x + r * 0.3, y + r * 0.4, r, 'rgba(0,20,0,0.32)');
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, hsl(hue - 5, 42, 42)); g.addColorStop(1, hsl(hue + 10, 45, 19));
    disc(c, x, y, r, g);
    for (const [a, d, s, l] of blobs) disc(c, x + Math.cos(a) * d * r, y + Math.sin(a) * d * r, r * s, hsl(hue - 8, 40, 30 + l, 0.55));
    disc(c, x - r * 0.3, y - r * 0.32, r * 0.22, 'rgba(255,255,220,0.12)');
  });
}

function bench(b: SceneBuilder, x: number, y: number, vert: boolean) {
  const w = vert ? 7 * U : 22 * U, h = vert ? 22 * U : 7 * U;
  b.add('top', [x - w, y - h, x + w, y + h], (c) => {
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x - w / 2 + 1.5 * U, y - h / 2 + 2 * U, w, h);
    c.fillStyle = '#7a5434'; c.fillRect(x - w / 2, y - h / 2, w, h);
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1 * U; c.beginPath();
    if (vert) { c.moveTo(x, y - h / 2); c.lineTo(x, y + h / 2); } else { c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); }
    c.stroke();
  });
}

function flatRoof(c: Ctx, x: number, y: number, w: number, h: number, base: string, edge: string) {
  c.fillStyle = edge; c.fillRect(x, y, w, h);
  c.fillStyle = base; c.fillRect(x + 5 * U, y + 5 * U, w - 10 * U, h - 10 * U);
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
  c.fillStyle = g; c.fillRect(x + 5 * U, y + 5 * U, w - 10 * U, h - 10 * U);
}
function acUnit(c: Ctx, x: number, y: number, s: number) {
  c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x + 2 * U, y + 3 * U, s, s * 0.8);
  c.fillStyle = '#b7bcc3'; c.fillRect(x, y, s, s * 0.8);
  c.strokeStyle = '#7d838c'; c.lineWidth = 1 * U; c.beginPath(); c.arc(x + s / 2, y + s * 0.4, s * 0.28, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(x + s * 0.22, y + s * 0.4); c.lineTo(x + s * 0.78, y + s * 0.4); c.moveTo(x + s / 2, y + s * 0.12); c.lineTo(x + s / 2, y + s * 0.68); c.stroke();
}
function roofBits(c: Ctx, x: number, y: number, w: number, h: number, rnd: () => number, n: number) {
  for (let i = 0; i < n; i++) acUnit(c, x + 12 * U + rnd() * (w - 40 * U), y + 12 * U + rnd() * (h - 36 * U), 16 * U + rnd() * 8 * U);
}

// ====================================================================== 구역

const DISTRICTS: Record<CityDistrict, (b: SceneBuilder, cell: Cell) => void> = {
  /** 주택가: 잔디밭 위 네 집(박공지붕), 울타리 친 마당, 진입로, 수영장 하나, 나무와 꽃밭, 동네 길 */
  residential(b, cell) {
    const { rnd, P } = cell;
    b.groundFill(cell, hsl(100, 30, 33), [[60, 110, 40], [30, 70, 25], [140, 170, 70], [90, 120, 50]], 40);
    b.speckle(cell, 2600, (c, x, y, r) => { c.strokeStyle = r() < 0.5 ? 'rgba(200,240,150,0.18)' : 'rgba(0,40,0,0.22)'; c.lineWidth = 1.2 * U; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 4 * U, y - 6 * U); c.stroke(); });
    // 동네 길: 집 사이 두 줄씩(가로·세로)
    const lanes = [0.345, 0.655];
    b.add('detail', [cell.x0, cell.y0, cell.x0 + C, cell.y0 + C], (c) => {
      for (const f of lanes) {
        const [lx, ly] = P(f, f);
        c.fillStyle = '#b8ad97'; c.fillRect(lx - 17 * U, cell.y0, 34 * U, C); c.fillRect(cell.x0, ly - 17 * U, C, 34 * U);
        c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(lx + 13 * U, cell.y0, 4 * U, C); c.fillRect(cell.x0, ly + 13 * U, C, 4 * U);
      }
    });
    const roofs = [hsl(12, 45, 40), hsl(210, 22, 36), hsl(150, 22, 30), hsl(28, 35, 32)];
    cell.walls.forEach((w, i) => {
      const yard: BB = [w.x0 - 28 * U, w.y0 - 28 * U, w.x1 + 28 * U, w.y1 + 28 * U];
      b.add('detail', yard, (c) => { // 마당 잔디(줄무늬로 깎은)와 흰 울타리
        c.save(); c.beginPath(); c.rect(yard[0], yard[1], yard[2] - yard[0], yard[3] - yard[1]); c.clip();
        for (let x = yard[0], k = 0; x < yard[2]; x += 14 * U, k++) { c.fillStyle = k % 2 ? 'rgba(150,200,90,0.16)' : 'rgba(20,60,10,0.12)'; c.fillRect(x, yard[1], 14 * U, yard[3] - yard[1]); }
        c.restore();
        c.strokeStyle = 'rgba(245,245,240,0.85)'; c.lineWidth = 2.4 * U; c.setLineDash([5 * U, 3 * U]); c.strokeRect(yard[0], yard[1], yard[2] - yard[0], yard[3] - yard[1]); c.setLineDash([]);
      });
      const pool = i === 4 || i === 6;
      if (pool) { // 뒷마당 수영장
        const px = w.x0 - 26 * U + (w.x1 - w.x0) * 0.1, py = w.y1 + 4 * U;
        b.add('top', [px - 4 * U, py - 4 * U, px + 80 * U, py + 30 * U], (c) => {
          c.fillStyle = '#e9e4d8'; rrect(c, px - 3 * U, py - 3 * U, 76 * U, 28 * U, 6 * U); c.fill();
          const g = c.createLinearGradient(px, py, px + 70 * U, py + 22 * U); g.addColorStop(0, '#5ad1e6'); g.addColorStop(1, '#2a8fb8');
          c.fillStyle = g; rrect(c, px, py, 70 * U, 22 * U, 5 * U); c.fill();
          c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.2 * U; c.beginPath(); c.moveTo(px + 8 * U, py + 8 * U); c.quadraticCurveTo(px + 30 * U, py + 4 * U, px + 50 * U, py + 10 * U); c.stroke();
        });
        b.light(px + 35 * U, py + 11 * U, 50 * U, '90,210,255', 0.3);
      }
      b.building(w, (c, x, y, ww, hh) => { // 박공지붕: 마루를 긴 쪽으로, 양쪽 면을 밝고 어둡게
        const col = roofs[i % roofs.length], horiz = ww >= hh;
        c.fillStyle = col; c.fillRect(x, y, ww, hh);
        c.fillStyle = 'rgba(0,0,0,0.22)'; if (horiz) c.fillRect(x, y + hh / 2, ww, hh / 2); else c.fillRect(x + ww / 2, y, ww / 2, hh);
        c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 1.2 * U; c.beginPath(); // 기와 줄
        if (horiz) for (let t = y + 6 * U; t < y + hh; t += 7 * U) { c.moveTo(x, t); c.lineTo(x + ww, t); } else for (let t = x + 6 * U; t < x + ww; t += 7 * U) { c.moveTo(t, y); c.lineTo(t, y + hh); }
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3 * U; c.beginPath(); // 마루
        if (horiz) { c.moveTo(x, y + hh / 2); c.lineTo(x + ww, y + hh / 2); } else { c.moveTo(x + ww / 2, y); c.lineTo(x + ww / 2, y + hh); }
        c.stroke();
        c.fillStyle = '#5b4a40'; c.fillRect(x + ww * 0.72, y + hh * 0.14, 12 * U, 12 * U); // 굴뚝
        c.fillStyle = 'rgba(140,200,255,0.55)'; c.fillRect(x + ww * 0.2, y + hh * (horiz ? 0.2 : 0.6), 16 * U, 10 * U); // 천창
        c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2 * U; c.strokeRect(x, y, ww, hh);
      }, 0.8);
      b.light((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, (w.x1 - w.x0) * 0.75, '255,200,120', 0.14); // 창으로 새는 불빛
      // 마당의 나무와 꽃밭
      for (let k = 0; k < 2; k++) {
        const tx = w.x0 + rnd() * (w.x1 - w.x0), ty = (rnd() < 0.5 ? w.y0 - 20 * U : w.y1 + 20 * U);
        tree(b, tx, ty, 18 * U + rnd() * 10 * U, rnd);
      }
      const fx = w.x1 - 30 * U, fy = w.y0 - 18 * U;
      b.add('top', [fx - 30 * U, fy - 12 * U, fx + 30 * U, fy + 12 * U], (c) => {
        c.fillStyle = '#5a3d28'; rrect(c, fx - 26 * U, fy - 8 * U, 52 * U, 16 * U, 5 * U); c.fill();
        const fr = mulberry(Math.floor(fx * 1e5));
        for (let k = 0; k < 14; k++) disc(c, fx - 22 * U + fr() * 44 * U, fy - 5 * U + fr() * 10 * U, 2.6 * U, [hsl(340, 70, 66), hsl(50, 90, 62), hsl(280, 50, 70), '#fff'][k % 4]);
      });
    });
    // 가로등(동네 길 교차점)
    for (const fx of lanes) for (const fy of lanes) { const [x, y] = P(fx, fy); b.add('top', [x - 6 * U, y - 6 * U, x + 6 * U, y + 6 * U], (c) => { disc(c, x + 20 * U, y + 20 * U, 4 * U, '#2a2d33'); disc(c, x + 20 * U, y + 20 * U, 2.4 * U, '#f3e2b8'); }); b.light(x + 20 * U, y + 20 * U, 60 * U, '255,214,150', 0.35); }
  },

  /** 은행가: 크림색 석판 광장, ㄷ자 은행 본관(유리 돔·천창), 마당 한가운데 금 상감 나침반과 금고 문, 계단, 금빛 볼라드 */
  bank(b, cell) {
    const { P } = cell;
    b.groundFill(cell, hsl(42, 22, 66), [[255, 245, 220], [190, 170, 130], [220, 200, 160]], 22, [0.15, 0.35]);
    const [x0, y0] = P(0, 0);
    b.add('detail', [x0, y0, x0 + C, y0 + C], (c) => { // 큰 석판 줄눈
      c.strokeStyle = 'rgba(120,100,60,0.22)'; c.lineWidth = 1.5 * U; c.beginPath();
      for (let t = 0; t <= C; t += 60 * U) { c.moveTo(x0 + t, y0); c.lineTo(x0 + t, y0 + C); c.moveTo(x0, y0 + t); c.lineTo(x0 + C, y0 + t); }
      c.stroke();
    });
    // 마당: 대리석 원형 바닥과 나침반 상감, 금고 문
    const [cx, cy] = P(0.5, 0.43), R = C * 0.13;
    b.add('detail', [cx - R * 1.3, cy - R * 1.3, cx + R * 1.3, cy + R * 1.3], (c) => {
      const g = c.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.2); g.addColorStop(0, '#f4efe2'); g.addColorStop(1, '#d6cbb1');
      disc(c, cx, cy, R * 1.2, g);
      c.strokeStyle = '#c99b3a'; c.lineWidth = 3 * U; c.beginPath(); c.arc(cx, cy, R * 1.15, 0, Math.PI * 2); c.stroke();
      c.fillStyle = 'rgba(30,70,60,0.75)'; c.beginPath();
      for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, rr = i % 2 ? R * 0.42 : R * 1.08; c.lineTo(cx + Math.cos(a - Math.PI / 2) * rr, cy + Math.sin(a - Math.PI / 2) * rr); }
      c.closePath(); c.fill();
      c.strokeStyle = '#d8a93e'; c.lineWidth = 2 * U; c.stroke();
    });
    b.add('top', [cx - R, cy - R, cx + R, cy + R], (c) => { // 금고 문
      const r = R * 0.55;
      disc(c, cx + r * 0.06, cy + r * 0.1, r * 1.06, 'rgba(0,0,0,0.35)');
      const g = c.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r); g.addColorStop(0, '#d3d8de'); g.addColorStop(1, '#5d656e');
      disc(c, cx, cy, r, g);
      c.strokeStyle = '#3c434b'; c.lineWidth = r * 0.06; c.beginPath(); c.arc(cx, cy, r * 0.8, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; disc(c, cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, r * 0.045, '#eef1f4'); }
      c.lineCap = 'round'; c.strokeStyle = '#2f353c'; c.lineWidth = r * 0.08; c.beginPath();
      for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 3; c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r * 0.58, cy + Math.sin(a) * r * 0.58); }
      c.stroke();
      disc(c, cx, cy, r * 0.2, '#e6b93e');
    });
    b.light(cx, cy, R * 1.2, '255,200,90', 0.3, 0.05);
    // 마당 입구 계단(남쪽)
    const [sx, sy] = P(0.32, 0.62), sw = C * 0.36;
    b.add('detail', [sx, sy - 2 * U, sx + sw, sy + 30 * U], (c) => { for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#e8e0cc' : '#d0c4a6'; c.fillRect(sx, sy + k * 7 * U, sw, 7 * U); } });
    for (let i = 0; i < 6; i++) { const [x, y] = P(0.34 + i * 0.064, 0.68); b.add('top', [x - 5 * U, y - 5 * U, x + 5 * U, y + 5 * U], (c) => { disc(c, x, y, 4 * U, '#c99b3a'); disc(c, x - 1 * U, y - 1 * U, 1.6 * U, '#ffe7a3'); }); }
    for (const w of cell.walls) {
      if (w.kind === 'office') {
        b.building(w, (c, x, y, ww, hh) => { flatRoof(c, x, y, ww, hh, '#7a7f88', '#565b63'); roofBits(c, x, y, ww, hh, mulberry(Math.floor(x * 1e5)), 3); c.strokeStyle = '#c99b3a'; c.lineWidth = 2 * U; c.strokeRect(x + 3 * U, y + 3 * U, ww - 6 * U, hh - 6 * U); }, 1.2, '#4a4f58');
        continue;
      }
      if (w.kind === 'atm') {
        b.building(w, (c, x, y, ww, hh) => { flatRoof(c, x, y, ww, hh, '#3a5a52', '#2a3f3a'); c.fillStyle = '#e6b93e'; c.font = `900 ${hh * 0.55}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ATM', x + ww / 2, y + hh / 2); }, 0.6);
        b.light((w.x0 + w.x1) / 2, w.y1 + 10 * U, 40 * U, '120,255,200', 0.35, 0.1);
        continue;
      }
      b.building(w, (c, x, y, ww, hh) => {
        flatRoof(c, x, y, ww, hh, '#6d7480', '#4b515b');
        // 천창 줄
        c.fillStyle = 'rgba(150,200,240,0.45)';
        const horiz = ww > hh;
        for (let t = 0.15; t < 0.9; t += 0.18) horiz ? c.fillRect(x + ww * t, y + hh * 0.35, ww * 0.1, hh * 0.3) : c.fillRect(x + ww * 0.35, y + hh * t, ww * 0.3, hh * 0.1);
        if (horiz) { // 본관 가운데 유리 돔
          const dx = x + ww / 2, dy = y + hh / 2, dr = hh * 0.36;
          const g = c.createRadialGradient(dx - dr * 0.3, dy - dr * 0.3, dr * 0.1, dx, dy, dr); g.addColorStop(0, '#d8f0ff'); g.addColorStop(1, '#4f7c9c');
          disc(c, dx, dy, dr, g);
          c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.5 * U; c.beginPath();
          for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; c.moveTo(dx, dy); c.lineTo(dx + Math.cos(a) * dr, dy + Math.sin(a) * dr); }
          c.stroke();
          disc(c, dx, dy, dr * 0.18, '#e6b93e');
        }
        c.strokeStyle = '#c99b3a'; c.lineWidth = 2.5 * U; c.strokeRect(x + 2 * U, y + 2 * U, ww - 4 * U, hh - 4 * U);
      }, 1.4);
      if (w.x1 - w.x0 > w.y1 - w.y0) b.light((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, (w.y1 - w.y0) * 0.7, '255,220,150', 0.3);
    }
  },

  /** 방송국: 콘크리트 판 땅, 송신탑과 지지 케이블, 위성 접시, 스튜디오(전광판·ON AIR), 탑에서 스튜디오로 가는 케이블 홈 */
  broadcast(b, cell) {
    const { P, rnd } = cell;
    b.groundFill(cell, hsl(258, 14, 22), [[80, 60, 120], [20, 15, 35], [120, 90, 160]], 24);
    const [x0, y0] = P(0, 0);
    b.add('detail', [x0, y0, x0 + C, y0 + C], (c) => {
      c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2 * U; c.beginPath();
      for (let t = 0; t <= C; t += 80 * U) { c.moveTo(x0 + t, y0); c.lineTo(x0 + t, y0 + C); c.moveTo(x0, y0 + t); c.lineTo(x0 + C, y0 + t); }
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.05)'; c.lineWidth = 1 * U; c.beginPath();
      for (let t = 2 * U; t <= C; t += 80 * U) { c.moveTo(x0 + t, y0); c.lineTo(x0 + t, y0 + C); c.moveTo(x0, y0 + t); c.lineTo(x0 + C, y0 + t); }
      c.stroke();
    });
    const mast = cell.walls.find((w) => w.kind === 'mast');
    const [mx, my] = mast ? [(mast.x0 + mast.x1) / 2, (mast.y0 + mast.y1) / 2] : P(0.5, 0.5);
    // 케이블 홈: 탑에서 각 건물로
    for (const w of cell.walls) {
      if (w === mast) continue;
      const tx = (w.x0 + w.x1) / 2, ty = (w.y0 + w.y1) / 2;
      b.add('detail', [Math.min(mx, tx) - 10 * U, Math.min(my, ty) - 10 * U, Math.max(mx, tx) + 10 * U, Math.max(my, ty) + 10 * U], (c) => {
        c.strokeStyle = '#17121f'; c.lineWidth = 10 * U; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx, ty); c.lineTo(tx, ty); c.stroke();
        c.strokeStyle = 'rgba(180,120,255,0.35)'; c.lineWidth = 2 * U; c.setLineDash([10 * U, 8 * U]); c.stroke(); c.setLineDash([]);
      });
      b.light(mx, ty, 16 * U, '180,120,255', 0.4, 0.15);
    }
    // 전파 고리(땅에 그린 표식)
    b.add('detail', [mx - C * 0.3, my - C * 0.3, mx + C * 0.3, my + C * 0.3], (c) => {
      c.strokeStyle = 'rgba(210,160,255,0.22)'; c.lineWidth = 2.5 * U; c.setLineDash([14 * U, 10 * U]);
      for (const k of [0.13, 0.2, 0.27]) { c.beginPath(); c.arc(mx, my, C * k, 0, Math.PI * 2); c.stroke(); }
      c.setLineDash([]);
    });
    for (const k of [0.13, 0.2, 0.27]) for (let a = 0; a < 8; a++) b.light(mx + Math.cos(a * Math.PI / 4) * C * k, my + Math.sin(a * Math.PI / 4) * C * k, 14 * U, '255,95,210', 0.35, 0.2);
    for (const w of cell.walls) {
      if (w.kind === 'mast') {
        const s = (w.x1 - w.x0) / 2, anchors = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([ax, ay]) => [mx + ax * s * 3.2, my + ay * s * 3.2]);
        b.add('detail', [mx - s * 3.4, my - s * 3.4, mx + s * 3.4, my + s * 3.4], (c) => {
          c.strokeStyle = 'rgba(220,220,230,0.5)'; c.lineWidth = 1.5 * U; c.beginPath();
          for (const [ax, ay] of anchors) { c.moveTo(mx, my); c.lineTo(ax, ay); }
          c.stroke();
          for (const [ax, ay] of anchors) { c.fillStyle = '#55505f'; c.fillRect(ax - 5 * U, ay - 5 * U, 10 * U, 10 * U); }
        });
        b.building(w, (c, x, y, ww, hh) => {
          ww = Math.min(ww, hh);
          c.fillStyle = '#3a3150'; c.fillRect(x, y, ww, ww);
          c.strokeStyle = '#c9c3d9'; c.lineWidth = 2.5 * U;
          c.strokeRect(x, y, ww, ww); c.strokeRect(x + ww * 0.22, y + ww * 0.22, ww * 0.56, ww * 0.56);
          c.beginPath(); c.moveTo(x, y); c.lineTo(x + ww, y + ww); c.moveTo(x + ww, y); c.lineTo(x, y + ww);
          for (let k = 0.25; k < 1; k += 0.25) { c.moveTo(x + ww * k, y); c.lineTo(x + ww * k, y + ww); }
          c.stroke();
          disc(c, x + ww / 2, y + ww / 2, ww * 0.12, '#ff3b55');
        }, 3);
        b.light(mx, my, s * 2.2, '255,60,80', 0.85, 0.35, 0.1);
        continue;
      }
      if (w.kind === 'shed') {
        b.building(w, (c, x, y, ww, hh) => { flatRoof(c, x, y, ww, hh, '#4a4458', '#2f2a3b'); c.fillStyle = '#f2c94c'; c.font = `900 ${hh * 0.6}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⚡', x + ww / 2, y + hh / 2); }, 0.8, '#2a2535');
        continue;
      }
      if (w.kind === 'dish') {
        b.building(w, (c, x, y, ww, hh) => {
          c.fillStyle = '#4a4458'; c.fillRect(x, y, ww, hh);
          const dx = x + ww * 0.5, dy = y + hh * 0.5, dr = Math.min(ww, hh) * 0.42;
          const g = c.createRadialGradient(dx - dr * 0.3, dy - dr * 0.3, dr * 0.1, dx, dy, dr); g.addColorStop(0, '#f2f2f6'); g.addColorStop(1, '#9a98a8');
          disc(c, dx, dy, dr, g);
          c.strokeStyle = 'rgba(0,0,0,0.2)'; c.lineWidth = 1.5 * U; for (const k of [0.35, 0.65]) { c.beginPath(); c.arc(dx, dy, dr * k, 0, Math.PI * 2); c.stroke(); }
          c.strokeStyle = '#6b6878'; c.lineWidth = 3 * U; c.beginPath(); c.moveTo(dx, dy); c.lineTo(dx + dr * 0.7, dy - dr * 0.7); c.stroke();
          disc(c, dx + dr * 0.7, dy - dr * 0.7, 5 * U, '#3a3450');
        }, 1);
        continue;
      }
      b.building(w, (c, x, y, ww, hh) => { // 스튜디오: 짙은 지붕, 지붕 전광판(테두리), ON AIR 등, 실외기
        flatRoof(c, x, y, ww, hh, '#2f2a3b', '#1f1b29');
        const r2 = mulberry(Math.floor(x * 1e5));
        roofBits(c, x, y + hh * 0.45, ww, hh * 0.55, r2, 4);
        c.fillStyle = '#121019'; c.fillRect(x + ww * 0.1, y + hh * 0.1, ww * 0.8, hh * 0.28);
        const g = c.createLinearGradient(x, y, x + ww, y); g.addColorStop(0, '#ff4fa3'); g.addColorStop(0.5, '#7c5fd6'); g.addColorStop(1, '#4fd1ff');
        c.fillStyle = g; c.globalAlpha = 0.55; c.fillRect(x + ww * 0.12, y + hh * 0.12, ww * 0.76, hh * 0.24); c.globalAlpha = 1;
        c.fillStyle = '#ff2846'; rrect(c, x + ww - 50 * U, y + hh - 22 * U, 40 * U, 14 * U, 4 * U); c.fill();
        c.fillStyle = '#fff'; c.font = `800 ${10 * U}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ON AIR', x + ww - 30 * U, y + hh - 15 * U);
      }, 1.6);
      b.light(w.x0 + (w.x1 - w.x0) / 2, w.y0 + (w.y1 - w.y0) * 0.24, (w.x1 - w.x0) * 0.5, '170,110,255', 0.4, 0.25);
      b.light(w.x1 - 30 * U, w.y1 - 15 * U, 30 * U, '255,40,70', 0.8, 0.5);
    }
    for (let i = 0; i < 5; i++) { const [x, y] = P(0.1 + rnd() * 0.8, 0.45 + rnd() * 0.12); if (Math.hypot(x - mx, y - my) > C * 0.1) b.add('top', [x - 8 * U, y - 8 * U, x + 8 * U, y + 8 * U], (c) => { disc(c, x, y, 6 * U, '#d8d6e0'); disc(c, x + 1 * U, y + 1 * U, 3 * U, '#8f8ba0'); }); }
  },

  /** 경찰서: 아스팔트 주차장(칸·순찰차), 본관(옥상 헬기장·안테나), 차고(골함석 지붕), 감옥은 따로 그린다 */
  police(b, cell) {
    const { P, rnd } = cell;
    b.groundFill(cell, hsl(218, 12, 26), [[0, 10, 30], [60, 70, 90], [10, 10, 20]], 30);
    b.speckle(cell, 1800, (c, x, y, r) => { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.18)'; c.fillRect(x, y, 2.2 * U, 2.2 * U); });
    // 주차칸: 감옥 오른쪽·아래
    const rows: [number, number, number][] = [[0.68, 0.3, 0.9], [0.68, 0.56, 0.9], [0.36, 0.74, 0.66]];
    for (const [fx0, fy, fx1] of rows) {
      const [x0, y] = P(fx0, fy), [x1] = P(fx1, fy), len = 44 * U, sw = 22 * U;
      b.add('detail', [x0, y - len, x1, y + len], (c) => {
        c.strokeStyle = 'rgba(235,240,245,0.6)'; c.lineWidth = 2 * U; c.beginPath();
        c.moveTo(x0, y); c.lineTo(x1, y);
        for (let x = x0; x <= x1 + 1e-9; x += sw) { c.moveTo(x, y - len); c.lineTo(x, y + len); }
        c.stroke();
      });
      for (let x = x0 + sw / 2; x < x1; x += sw) {
        if (rnd() < 0.45) car(b, x, y - len / 2, true, '#eef0f3', 'police');
        else if (rnd() < 0.3) car(b, x, y + len / 2, true, ['#555b66', '#2b2b2b', '#8a8f99'][Math.floor(rnd() * 3)], 'car');
        else if (rnd() < 0.4) b.add('detail', [x - 10 * U, y - 10 * U, x + 10 * U, y + 10 * U], (c) => { c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y + len * 0.4, 8 * U, 5 * U, 0, 0, Math.PI * 2); c.fill(); });
      }
    }
    // 진입로 화살표
    for (const fx of [0.76, 0.86]) { const [x, y] = P(fx, 0.43); b.add('detail', [x - 30 * U, y - 15 * U, x + 30 * U, y + 15 * U], (c) => { c.fillStyle = 'rgba(235,240,245,0.5)'; c.beginPath(); c.moveTo(x - 24 * U, y - 4 * U); c.lineTo(x + 6 * U, y - 4 * U); c.lineTo(x + 6 * U, y - 11 * U); c.lineTo(x + 24 * U, y); c.lineTo(x + 6 * U, y + 11 * U); c.lineTo(x + 6 * U, y + 4 * U); c.lineTo(x - 24 * U, y + 4 * U); c.fill(); }); }
    for (const w of cell.walls) {
      if (w.kind === 'booth') {
        b.building(w, (c, x, y, ww, hh) => { flatRoof(c, x, y, ww, hh, '#2d3d5e', '#1d2840'); c.fillStyle = '#ff2846'; c.fillRect(x + ww * 0.3, y + hh * 0.35, ww * 0.2, hh * 0.3); c.fillStyle = '#2a6bff'; c.fillRect(x + ww * 0.5, y + hh * 0.35, ww * 0.2, hh * 0.3); }, 0.8, '#26324a');
        b.light((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, 40 * U, '255,60,90', 0.5, 0.1);
        continue;
      }
      if (w.kind === 'garage') {
        b.building(w, (c, x, y, ww, hh) => {
          c.fillStyle = '#5c6470'; c.fillRect(x, y, ww, hh);
          c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2 * U; c.beginPath(); for (let t = x + 6 * U; t < x + ww; t += 8 * U) { c.moveTo(t, y); c.lineTo(t, y + hh); } c.stroke();
          c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1 * U; c.beginPath(); for (let t = x + 9 * U; t < x + ww; t += 8 * U) { c.moveTo(t, y); c.lineTo(t, y + hh); } c.stroke();
        }, 0.9);
        continue;
      }
      b.building(w, (c, x, y, ww, hh) => {
        flatRoof(c, x, y, ww, hh, '#2d3d5e', '#1d2840');
        // 옥상 헬기장
        const hx = x + ww * 0.78, hy = y + hh / 2, hr = hh * 0.36;
        disc(c, hx, hy, hr, '#20283a'); c.strokeStyle = '#f2c94c'; c.lineWidth = 3 * U; c.beginPath(); c.arc(hx, hy, hr * 0.85, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#f2f4f7'; c.font = `900 ${hr * 1.1}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', hx, hy + hr * 0.05);
        // 큰 별 배지와 안테나
        const sx = x + ww * 0.2, sy = y + hh / 2, sr = hh * 0.3;
        c.fillStyle = '#3c6fd8'; c.beginPath();
        for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? sr * 0.45 : sr; c.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); }
        c.fill();
        roofBits(c, x + ww * 0.35, y, ww * 0.3, hh, mulberry(5), 3);
        c.strokeStyle = '#9aa3b2'; c.lineWidth = 2 * U; c.beginPath(); c.moveTo(x + ww * 0.5, y + hh * 0.2); c.lineTo(x + ww * 0.5, y + hh * 0.8); c.stroke();
      }, 1.5);
      b.light(w.x0 + (w.x1 - w.x0) * 0.78, (w.y0 + w.y1) / 2, (w.y1 - w.y0) * 0.5, '255,220,120', 0.4);
      b.light(w.x0 + (w.x1 - w.x0) * 0.2, (w.y0 + w.y1) / 2, (w.y1 - w.y0) * 0.5, '80,140,255', 0.45, 0.1);
    }
  },

  /** 광장: 분수를 중심으로 동심원·방사 무늬로 깐 돌바닥, 네 귀퉁이 화단(나무), 벤치, 비둘기 */
  plaza(b, cell) {
    const { P, rnd } = cell;
    b.groundFill(cell, hsl(30, 10, 52), [[255, 240, 220], [90, 80, 70], [180, 160, 140]], 18);
    const [cx, cy] = P(0.5, 0.5);
    b.add('detail', [cell.x0, cell.y0, cell.x0 + C, cell.y0 + C], (c) => {
      c.save(); c.beginPath(); c.rect(cell.x0, cell.y0, C, C); c.clip();
      for (let k = 1; k < 26; k++) { // 동심원 띠: 번갈아 색
        c.strokeStyle = k % 3 === 0 ? 'rgba(150,70,50,0.25)' : 'rgba(60,50,40,0.18)'; c.lineWidth = k % 3 === 0 ? 7 * U : 1.6 * U;
        c.beginPath(); c.arc(cx, cy, k * 22 * U, 0, Math.PI * 2); c.stroke();
      }
      c.strokeStyle = 'rgba(60,50,40,0.18)'; c.lineWidth = 1.6 * U; c.beginPath();
      for (let a = 0; a < 48; a++) { const t = (a * Math.PI) / 24; c.moveTo(cx + Math.cos(t) * 60 * U, cy + Math.sin(t) * 60 * U); c.lineTo(cx + Math.cos(t) * C, cy + Math.sin(t) * C); }
      c.stroke();
      c.restore();
    });
    const R = C * 0.08;
    b.add('top', [cx - R * 1.2, cy - R * 1.2, cx + R * 1.3, cy + R * 1.3], (c) => {
      disc(c, cx + R * 0.06, cy + R * 0.1, R * 1.08, 'rgba(0,0,0,0.3)');
      disc(c, cx, cy, R, '#a79d90'); disc(c, cx, cy, R * 0.97, 'rgba(255,255,255,0.12)');
      const g = c.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 0.84); g.addColorStop(0, '#78c0ee'); g.addColorStop(1, '#2f6f9e');
      disc(c, cx, cy, R * 0.84, g);
      c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.6 * U;
      for (const k of [0.38, 0.55, 0.72]) { c.beginPath(); c.arc(cx, cy, R * k, 0, Math.PI * 2); c.stroke(); }
      disc(c, cx, cy, R * 0.22, '#b5ab9d'); disc(c, cx, cy, R * 0.12, '#dff2ff');
    });
    b.light(cx, cy, R * 1.6, '120,200,255', 0.35);
    for (const w of cell.walls) {
      if (w.kind === 'kiosk') { // 가판대: 줄무늬 지붕
        b.building(w, (c, x, y, ww, hh) => {
          const n = 6, horiz = ww >= hh, step = (horiz ? ww : hh) / n;
          for (let k = 0; k < n; k++) { c.fillStyle = k % 2 ? '#f4ecd8' : '#2f8f6a'; horiz ? c.fillRect(x + k * step, y, step + 0.3 * U, hh) : c.fillRect(x, y + k * step, ww, step + 0.3 * U); }
        }, 0.6, '#5a4a3a');
        b.light((w.x0 + w.x1) / 2, w.y1 + 12 * U, 45 * U, '255,210,140', 0.4);
        continue;
      }
      b.building(w, (c, x, y, ww, hh) => { // 돌 화단
        c.fillStyle = '#857b6f'; c.fillRect(x, y, ww, hh);
        c.fillStyle = '#4a3a2a'; c.fillRect(x + 6 * U, y + 6 * U, ww - 12 * U, hh - 12 * U);
        const fr = mulberry(Math.floor(x * 1e5 + y * 1e3));
        for (let k = 0; k < 30; k++) disc(c, x + 10 * U + fr() * (ww - 20 * U), y + 10 * U + fr() * (hh - 20 * U), 3 * U, [hsl(340, 70, 62), hsl(50, 90, 60), hsl(200, 60, 65), hsl(0, 0, 95)][k % 4]);
      }, 0.3);
      tree(b, (w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, (w.x1 - w.x0) * 0.34, rnd, 95);
      b.light((w.x0 + w.x1) / 2, w.y1 + 14 * U, 50 * U, '255,214,150', 0.3);
    }
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + Math.PI / 8; bench(b, cx + Math.cos(a) * C * 0.2, cy + Math.sin(a) * C * 0.2, Math.abs(Math.cos(a)) > 0.7); }
    b.speckle(cell, 40, (c, x, y, r) => { c.fillStyle = r() < 0.5 ? '#8c8f98' : '#6f7079'; c.beginPath(); c.ellipse(x, y, 3 * U, 2 * U, r() * 3, 0, Math.PI * 2); c.fill(); }, [cx - C * 0.3, cy - C * 0.3, cx + C * 0.3, cy + C * 0.3]); // 비둘기
  },

  /** 번화가: 짙은 화강암 보도, 네 고층 빌딩(옥상 헬기장·유리 아트리움·옥상 정원·물탱크와 광고판), 가운데 X자 횡단보도, 네온 간판 */
  downtown(b, cell) {
    const { P, rnd } = cell;
    b.groundFill(cell, hsl(240, 9, 24), [[255, 80, 170], [80, 210, 255], [0, 0, 10], [120, 110, 150]], 20);
    const [x0, y0] = P(0, 0);
    b.add('detail', [x0, y0, x0 + C, y0 + C], (c) => {
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1.4 * U; c.beginPath();
      for (let t = 0; t <= C; t += 40 * U) { c.moveTo(x0 + t, y0); c.lineTo(x0 + t, y0 + C); }
      for (let t = 0; t <= C; t += 80 * U) { c.moveTo(x0, y0 + t); c.lineTo(x0 + C, y0 + t); }
      c.stroke();
    });
    // 빌딩 사이 길(가로·세로 두 줄)과 가운데 교차로 광장의 X자 횡단보도
    const [cx, cy] = P(0.5, 0.5), gaps = [0.34, 0.66], arm = C * 0.08;
    b.add('detail', [x0, y0, x0 + C, y0 + C], (c) => {
      c.fillStyle = '#30333a';
      for (const f of gaps) { const [gx, gy] = P(f, f); c.fillRect(gx - arm / 2, y0 + C * 0.04, arm, C * 0.92); c.fillRect(x0 + C * 0.04, gy - arm / 2, C * 0.92, arm); }
      c.strokeStyle = 'rgba(240,240,240,0.55)'; c.lineWidth = 1.5 * U; c.setLineDash([14 * U, 12 * U]); c.beginPath();
      for (const f of gaps) { const [gx, gy] = P(f, f); c.moveTo(gx, y0 + C * 0.04); c.lineTo(gx, y0 + C * 0.96); c.moveTo(x0 + C * 0.04, gy); c.lineTo(x0 + C * 0.96, gy); }
      c.stroke(); c.setLineDash([]);
      const [px0, py0] = P(0.36, 0.36), ps = C * 0.28; // 교차로 광장
      c.fillStyle = '#3a3b46'; c.fillRect(px0, py0, ps, ps);
      c.strokeStyle = 'rgba(255,79,163,0.5)'; c.lineWidth = 3 * U; c.strokeRect(px0 + 6 * U, py0 + 6 * U, ps - 12 * U, ps - 12 * U);
      c.fillStyle = 'rgba(236,240,245,0.75)';
      for (const a of [Math.PI / 4, -Math.PI / 4]) {
        c.save(); c.translate(cx, cy); c.rotate(a);
        for (let i = -8; i < 8; i++) c.fillRect(i * 12 * U + 2 * U, -9 * U, 7 * U, 18 * U);
        c.restore();
      }
    });
    const styles = ['heli', 'atrium', 'garden', 'tanks'];
    const neon = ['255,79,163', '79,209,255', '255,210,79', '124,255,107', '180,124,255'];
    cell.walls.forEach((w, i) => {
      const st = styles[i % styles.length];
      b.building(w, (c, x, y, ww, hh) => {
        flatRoof(c, x, y, ww, hh, ['#3c4150', '#2f3a4a', '#40394a', '#383c44'][i % 4], '#1d2028');
        const mx = x + ww / 2, my = y + hh / 2;
        if (st === 'heli') {
          const r = Math.min(ww, hh) * 0.3;
          disc(c, mx, my, r, '#262b34'); c.strokeStyle = '#f2c94c'; c.lineWidth = 3 * U; c.beginPath(); c.arc(mx, my, r * 0.86, 0, Math.PI * 2); c.stroke();
          c.fillStyle = '#eef'; c.font = `900 ${r}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', mx, my);
          roofBits(c, x, y, ww * 0.35, hh, mulberry(11), 3);
        } else if (st === 'atrium') {
          c.fillStyle = 'rgba(110,180,230,0.6)'; c.fillRect(x + ww * 0.2, y + hh * 0.2, ww * 0.6, hh * 0.6);
          c.strokeStyle = 'rgba(220,240,255,0.55)'; c.lineWidth = 1.2 * U; c.beginPath();
          for (let k = 1; k < 8; k++) { c.moveTo(x + ww * (0.2 + 0.075 * k), y + hh * 0.2); c.lineTo(x + ww * (0.2 + 0.075 * k), y + hh * 0.8); c.moveTo(x + ww * 0.2, y + hh * (0.2 + 0.075 * k)); c.lineTo(x + ww * 0.8, y + hh * (0.2 + 0.075 * k)); }
          c.stroke();
        } else if (st === 'garden') {
          c.fillStyle = '#3e6b38'; c.fillRect(x + ww * 0.12, y + hh * 0.12, ww * 0.76, hh * 0.76);
          const fr = mulberry(31);
          for (let k = 0; k < 9; k++) { const tx = x + ww * (0.2 + fr() * 0.6), ty = y + hh * (0.2 + fr() * 0.6), tr = ww * 0.07; disc(c, tx, ty, tr, hsl(110, 40, 26 + fr() * 12)); }
          c.strokeStyle = '#b8ad97'; c.lineWidth = 6 * U; c.beginPath(); c.moveTo(x + ww * 0.12, my); c.lineTo(x + ww * 0.88, my); c.stroke();
        } else {
          for (const [fx, fy] of [[0.28, 0.3], [0.5, 0.3], [0.72, 0.3]]) { const r = ww * 0.08; disc(c, x + ww * fx, y + hh * fy, r, '#6b5a48'); c.strokeStyle = '#3d3228'; c.lineWidth = 2 * U; c.beginPath(); c.arc(x + ww * fx, y + hh * fy, r * 0.7, 0, Math.PI * 2); c.stroke(); }
          c.fillStyle = '#16181d'; c.fillRect(x + ww * 0.15, y + hh * 0.62, ww * 0.7, hh * 0.14); // 광고판 뒷면
          roofBits(c, x, y + hh * 0.4, ww, hh * 0.2, mulberry(41), 2);
        }
      }, 2.6);
      // 건물 둘레 네온 간판(길 쪽 면)과 바닥에 번진 빛
      const col = neon[i % neon.length], col2 = neon[(i + 2) % neon.length];
      const sides: [number, number, boolean][] = [[(w.x0 + w.x1) / 2, w.y1 + 6 * U, true], [w.x1 + 6 * U, (w.y0 + w.y1) / 2, false]];
      for (const [sx, sy, horiz] of sides) {
        const len = (horiz ? w.x1 - w.x0 : w.y1 - w.y0) * 0.5;
        b.add('top', [sx - len, sy - len, sx + len, sy + len], (c) => {
          c.fillStyle = `rgba(${col},0.9)`; horiz ? c.fillRect(sx - len / 2, sy - 2.5 * U, len, 5 * U) : c.fillRect(sx - 2.5 * U, sy - len / 2, 5 * U, len);
          c.fillStyle = `rgba(${col2},0.9)`; horiz ? c.fillRect(sx - len / 2, sy + 4 * U, len * 0.4, 3 * U) : c.fillRect(sx + 4 * U, sy - len / 2, 3 * U, len * 0.4);
        });
        for (let k = -1; k <= 1; k++) b.light(sx + (horiz ? k * len * 0.33 : 10 * U), sy + (horiz ? 10 * U : k * len * 0.33), 45 * U, col, 0.55, 0.22);
      }
    });
    for (const f of gaps) for (let i = 0; i < 6; i++) { const [x, y] = P(f, 0.06 + i * 0.18); if (Math.abs(y - cy) > C * 0.16) tree(b, x + arm * 0.75, y, 10 * U, rnd, 120); }
  },

  /** 병원: 밝은 콘크리트 바닥과 잔디 섬, 흰 지붕 본관(큰 빨간 십자), 땅 위 헬기장, 구급차 대기칸 */
  hospital(b, cell) {
    const { P, rnd } = cell;
    b.groundFill(cell, hsl(180, 8, 66), [[255, 255, 255], [150, 170, 170], [200, 220, 215]], 20);
    // 잔디 섬
    for (const [fx, fy, fw, fh] of [[0.66, 0.38, 0.26, 0.2], [0.46, 0.74, 0.2, 0.14]] as const) {
      const [x, y] = P(fx, fy), w = fw * C, h = fh * C;
      b.add('detail', [x, y, x + w, y + h], (c) => {
        c.fillStyle = '#d7d9d4'; rrect(c, x - 4 * U, y - 4 * U, w + 8 * U, h + 8 * U, 12 * U); c.fill();
        c.fillStyle = hsl(105, 32, 40); rrect(c, x, y, w, h, 10 * U); c.fill();
      });
      for (let k = 0; k < 3; k++) tree(b, x + w * (0.2 + rnd() * 0.6), y + h * (0.25 + rnd() * 0.5), 14 * U + rnd() * 6 * U, rnd, 115);
      bench(b, x + w * 0.5, y + h + 14 * U, false);
    }
    // 헬기장
    const [hx, hy] = P(0.5, 0.5), R = C * 0.08;
    b.add('detail', [hx - R * 1.1, hy - R * 1.1, hx + R * 1.1, hy + R * 1.1], (c) => {
      disc(c, hx, hy, R, '#3a4046');
      c.strokeStyle = '#f2c94c'; c.lineWidth = R * 0.07; c.beginPath(); c.arc(hx, hy, R * 0.86, 0, Math.PI * 2); c.stroke();
      disc(c, hx, hy, R * 0.66, 'rgba(255,255,255,0.9)');
      c.fillStyle = '#e04050'; c.fillRect(hx - R * 0.13, hy - R * 0.5, R * 0.26, R); c.fillRect(hx - R * 0.5, hy - R * 0.13, R, R * 0.26);
    });
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; b.light(hx + Math.cos(a) * R * 0.92, hy + Math.sin(a) * R * 0.92, R * 0.14, '255,220,120', 0.9); }
    // 구급차 대기칸
    const [ax, ay] = P(0.36, 0.36);
    b.add('detail', [ax, ay - 2 * U, ax + 3 * 26 * U, ay + 50 * U], (c) => {
      c.strokeStyle = 'rgba(224,72,95,0.8)'; c.lineWidth = 2.5 * U; c.beginPath();
      for (let k = 0; k <= 3; k++) { c.moveTo(ax + k * 26 * U, ay); c.lineTo(ax + k * 26 * U, ay + 48 * U); }
      c.moveTo(ax, ay); c.lineTo(ax + 78 * U, ay); c.stroke();
    });
    car(b, ax + 13 * U, ay + 24 * U, true, '#f4f5f7', 'ambulance'); car(b, ax + 39 * U, ay + 24 * U, true, '#f4f5f7', 'ambulance');
    for (const w of cell.walls) {
      if (w.kind === 'garage') { // 주차 빌딩: 층 줄과 차들
        b.building(w, (c, x, y, ww, hh) => {
          flatRoof(c, x, y, ww, hh, '#8f969e', '#6b7279');
          c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.5 * U; c.beginPath();
          for (let t = x + 10 * U; t < x + ww - 5 * U; t += 22 * U) { c.moveTo(t, y + 8 * U); c.lineTo(t, y + hh * 0.42); c.moveTo(t, y + hh * 0.58); c.lineTo(t, y + hh - 8 * U); }
          c.stroke();
        }, 1.2, '#4b5057');
        continue;
      }
      if (w.kind === 'clinic') {
        b.building(w, (c, x, y, ww, hh) => { flatRoof(c, x, y, ww, hh, '#e4eef0', '#b9c6cc'); c.fillStyle = '#3aa89a'; const s2 = Math.min(ww, hh) * 0.22, cx2 = x + ww / 2, cy2 = y + hh / 2; c.fillRect(cx2 - s2 * 0.3, cy2 - s2, s2 * 0.6, s2 * 2); c.fillRect(cx2 - s2, cy2 - s2 * 0.3, s2 * 2, s2 * 0.6); }, 1.2, '#7f9aa2');
        continue;
      }
      b.building(w, (c, x, y, ww, hh) => {
        flatRoof(c, x, y, ww, hh, '#eef1f3', '#c4ccd2');
        if (ww > hh) {
          const cx2 = x + ww * 0.5, cy2 = y + hh / 2, s = hh * 0.34;
          c.fillStyle = '#e0485f'; c.fillRect(cx2 - s * 0.3, cy2 - s, s * 0.6, s * 2); c.fillRect(cx2 - s, cy2 - s * 0.3, s * 2, s * 0.6);
          roofBits(c, x + ww * 0.7, y, ww * 0.3, hh, mulberry(21), 3);
        } else roofBits(c, x, y, ww, hh, mulberry(22), 4);
        c.strokeStyle = 'rgba(80,170,160,0.8)'; c.lineWidth = 3 * U; c.strokeRect(x + 4 * U, y + 4 * U, ww - 8 * U, hh - 8 * U);
      }, 1.8);
      if (w.x1 - w.x0 > w.y1 - w.y0) b.light((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, (w.y1 - w.y0) * 0.6, '255,60,90', 0.5, 0.05);
    }
  },

  /** 시장: 둥근 돌길, 줄무늬 차양 노점(색이 다 다르다), 과일 상자·바구니, 노점 사이 전구 줄 */
  market(b, cell) {
    const { P, rnd } = cell;
    b.groundFill(cell, hsl(25, 16, 30), [[120, 80, 50], [40, 25, 15], [160, 120, 90]], 26);
    b.speckle(cell, 5200, (c, x, y, r) => { c.fillStyle = hsl(24 + r() * 14, 12 + r() * 10, 30 + r() * 12); c.beginPath(); c.ellipse(x, y, 5 * U, 4 * U, r() * 3, 0, Math.PI * 2); c.fill(); });
    const awnings: [string, string][] = [[hsl(355, 55, 46), '#efe8d8'], [hsl(150, 40, 34), '#efe8d8'], [hsl(212, 45, 42), hsl(46, 70, 60)], [hsl(28, 70, 50), '#f6efe0'], [hsl(280, 30, 42), '#efe8d8'], [hsl(46, 75, 52), hsl(355, 55, 46)]];
    const fruits = [hsl(10, 70, 48), hsl(40, 85, 52), hsl(100, 50, 40), hsl(330, 50, 45), hsl(25, 80, 50)];
    cell.walls.forEach((w, i) => {
      const [a, bb] = awnings[i % awnings.length];
      b.building(w, (c, x, y, ww, hh) => {
        const n = 8, sw = ww / n;
        for (let k = 0; k < n; k++) { c.fillStyle = k % 2 ? bb : a; c.fillRect(x + k * sw, y, sw + 0.3 * U, hh); }
        const g = c.createLinearGradient(x, y, x, y + hh); g.addColorStop(0, 'rgba(255,255,255,0.2)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
        c.fillStyle = g; c.fillRect(x, y, ww, hh);
        c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x, y + hh / 2 - 1 * U, ww, 2 * U);
        for (let k = 0; k < n; k++) { c.fillStyle = k % 2 ? bb : a; c.beginPath(); c.arc(x + k * sw + sw / 2, y + hh, sw / 2, 0, Math.PI); c.fill(); }
      }, 0.7);
      // 앞 상자들
      const cnt = 3 + Math.floor(rnd() * 2);
      for (let k = 0; k < cnt; k++) {
        const bw = (w.x1 - w.x0) / cnt - 6 * U, bx = w.x0 + 3 * U + k * (bw + 6 * U), by = w.y1 + 16 * U, f = fruits[Math.floor(rnd() * fruits.length)];
        b.add('top', [bx, by, bx + bw, by + 26 * U], (c) => {
          c.fillStyle = hsl(30, 40, 36); c.fillRect(bx, by, bw, 22 * U); c.strokeStyle = hsl(30, 40, 22); c.lineWidth = 1.5 * U; c.strokeRect(bx, by, bw, 22 * U);
          const fr = mulberry(Math.floor(bx * 1e5));
          for (let q = 0; q < 10; q++) disc(c, bx + 5 * U + fr() * (bw - 10 * U), by + 5 * U + fr() * 12 * U, 4 * U, f);
        });
      }
    });
    // 전구 줄: 노점 줄 사이 통로를 가로로
    for (const fy of [0.26, 0.48, 0.70]) {
      const [x0, y] = P(0.08, fy), x1 = x0 + C * 0.84;
      b.add('top', [x0, y - 20 * U, x1, y + 20 * U], (c) => {
        c.strokeStyle = 'rgba(40,30,20,0.6)'; c.lineWidth = 1.2 * U; c.beginPath();
        for (let t = 0; t <= 1.0001; t += 0.02) { const x = x0 + (x1 - x0) * t, yy = y + Math.sin(t * Math.PI * 6) * 10 * U; t ? c.lineTo(x, yy) : c.moveTo(x, yy); }
        c.stroke();
      });
      for (let t = 0.02; t < 1; t += 1 / 30) { const x = x0 + (x1 - x0) * t, yy = y + Math.sin(t * Math.PI * 6) * 10 * U; b.add('top', [x - 3 * U, yy - 3 * U, x + 3 * U, yy + 3 * U], (c) => disc(c, x, yy, 2.2 * U, '#ffe2a8')); b.light(x, yy, 26 * U, rnd() < 0.2 ? '255,140,90' : '255,210,130', 0.6, 0, 0.15); }
    }
  },

  /** 뒷골목: 젖은 아스팔트(금·웅덩이), 어두운 건물(실외기·물탱크·비상계단), 쓰레기통, 낙서, 외등 하나 */
  alley(b, cell) {
    const { P, rnd } = cell;
    b.groundFill(cell, hsl(220, 10, 15), [[0, 0, 0], [60, 70, 90], [30, 30, 40]], 30);
    b.speckle(cell, 2200, (c, x, y, r) => { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.3)'; c.fillRect(x, y, 2.2 * U, 2.2 * U); });
    for (let i = 0; i < 18; i++) { // 금
      let [x, y] = P(rnd(), rnd()); const pts: [number, number][] = [[x, y]];
      for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 50 * U; y += (rnd() - 0.5) * 50 * U; pts.push([x, y]); }
      b.add('detail', [pts[0][0] - 160 * U, pts[0][1] - 160 * U, pts[0][0] + 160 * U, pts[0][1] + 160 * U], (c) => { c.strokeStyle = 'rgba(0,0,0,0.65)'; c.lineWidth = 2 * U; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const q of pts) c.lineTo(q[0], q[1]); c.stroke(); });
    }
    for (let i = 0; i < 9; i++) { // 웅덩이
      const [x, y] = P(0.05 + rnd() * 0.9, 0.05 + rnd() * 0.9), rx = (16 + rnd() * 26) * U, ry = rx * 0.45;
      b.add('detail', [x - rx, y - ry, x + rx, y + ry], (c) => {
        c.fillStyle = 'rgba(10,18,30,0.85)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(160,190,230,0.25)'; c.lineWidth = 1.5 * U; c.beginPath(); c.ellipse(x - rx * 0.15, y - ry * 0.2, rx * 0.6, ry * 0.4, 0, 3.6, 5.6); c.stroke();
      });
      b.light(x, y, rx * 1.2, i % 2 ? '255,80,170' : '80,200,255', 0.22);
    }
    for (let i = 0; i < 4; i++) { // 흐린 낙서
      const [x, y] = P(0.1 + rnd() * 0.8, 0.1 + rnd() * 0.8), col = [hsl(320, 70, 55, 0.35), hsl(190, 70, 55, 0.3), hsl(55, 80, 55, 0.3), hsl(120, 60, 50, 0.3)][i];
      const segs = Array.from({ length: 7 }, () => [rnd(), rnd(), rnd()]);
      b.add('detail', [x - 10 * U, y - 40 * U, x + 110 * U, y + 40 * U], (c) => { c.strokeStyle = col; c.lineWidth = 5 * U; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y); segs.forEach(([a, b2, d], k) => c.quadraticCurveTo(x + k * 14 * U + a * 20 * U, y + (b2 - 0.5) * 40 * U, x + (k + 1) * 14 * U, y + (d - 0.5) * 16 * U)); c.stroke(); });
    }
    cell.walls.forEach((w, i) => {
      b.building(w, (c, x, y, ww, hh) => {
        flatRoof(c, x, y, ww, hh, ['#3a3836', '#33302e', '#3d3a3a'][i % 3], '#1f1d1c');
        const fr = mulberry(Math.floor(x * 1e5 + 7));
        roofBits(c, x, y, ww, hh, fr, 3 + Math.floor(fr() * 3));
        const tx = x + ww * (0.25 + fr() * 0.5), ty = y + hh * (0.25 + fr() * 0.5), tr = Math.min(ww, hh) * 0.14; // 물탱크
        disc(c, tx + 3 * U, ty + 4 * U, tr, 'rgba(0,0,0,0.35)'); disc(c, tx, ty, tr, '#6b5644'); c.strokeStyle = '#3e3126'; c.lineWidth = 2 * U; c.beginPath(); c.arc(tx, ty, tr * 0.7, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = 'rgba(180,180,180,0.55)'; c.lineWidth = 1.5 * U; c.beginPath(); // 비상계단(오른쪽 면 지그재그)
        for (let t = y + 10 * U, k = 0; t < y + hh - 10 * U; t += 14 * U, k++) { c.lineTo(x + ww - (k % 2 ? 4 : 14) * U, t); }
        c.stroke();
      }, 1.3);
      // 쓰레기통
      const dx = w.x1 + 14 * U, dy = w.y0 + 20 * U + rnd() * (w.y1 - w.y0 - 60 * U);
      b.add('top', [dx - 4 * U, dy - 4 * U, dx + 40 * U, dy + 30 * U], (c) => {
        c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(dx + 3 * U, dy + 4 * U, 34 * U, 22 * U);
        c.fillStyle = hsl(150, 28, 26); c.fillRect(dx, dy, 34 * U, 22 * U);
        c.fillStyle = hsl(150, 28, 32); c.fillRect(dx + 1 * U, dy + 1 * U, 15 * U, 20 * U); c.fillRect(dx + 18 * U, dy + 1 * U, 15 * U, 20 * U);
      });
    });
    const [lx, ly] = P(0.37, 0.55);
    b.add('top', [lx - 6 * U, ly - 6 * U, lx + 6 * U, ly + 6 * U], (c) => { disc(c, lx, ly, 5 * U, '#2a2d33'); disc(c, lx, ly, 3 * U, '#ffd9a0'); });
    b.light(lx, ly, 120 * U, '255,190,120', 0.45, 0.05, 0.1);
    for (let i = 0; i < 20; i++) { const [x, y] = P(rnd(), rnd()); b.add('top', [x - 6 * U, y - 6 * U, x + 6 * U, y + 6 * U], (c) => { c.save(); c.translate(x, y); c.rotate(x * 100); c.fillStyle = 'rgba(220,215,200,0.35)'; c.fillRect(-4 * U, -3 * U, 8 * U, 6 * U); c.restore(); }); }
  },
};
