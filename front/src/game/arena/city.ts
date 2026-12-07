import { t as tr } from '../../i18n';
import type { CityDistrict, RosterEntry } from '../protocol';
import { roundRectPath } from './draw';
import { CityMapArt, DISTRICT_COLOR, type CityWall } from './cityMap';

/**
 * 트렌드 시티: 활동 영역을 3×3 구역 도시로 본다. 서버(City)가 켜졌다고 알려 준 동안만 바닥의 구역 그림·도로·이름표·감옥 철창,
 * 원 위의 경찰 배지·수배 ★·철창, 체포 진행 고리, 미니맵의 구역 색과 수배자 점을 그린다. 꺼져 있으면 아무것도 그리지 않는다.
 * 기하는 서버와 같은 식이다: cell = 2·half/3, 칸 = clamp(floor((x + half) / cell), 0, 2), 북쪽이 -y.
 * 지도(땅·큰길·건물·소품·밤 빛)는 cityMap이 도시 전체를 한 장의 설계도처럼 그린다. 건물은 서버가 보낸 벽 목록이고, 내 원의 예측 이동도 같은 벽에 막힌다.
 */
export const CITY_GRID: CityDistrict[][] = [
  ['residential', 'bank', 'broadcast'],
  ['police', 'plaza', 'downtown'],
  ['hospital', 'market', 'alley'],
];
const JAIL_DEFAULT: [number, number, number] = [-2 / 3, 0, 0.1];

const JAIL_BAR = '#c9ced6';
const POLICE_RED = '#ff2846';
const POLICE_BLUE = '#2a6bff';
/** 어두운 바닥에서 읽히는 경찰 글자색(순찰 봇 이름, 체포 알림, HUD 경찰 글자와 같다) */
export const POLICE_TEXT = '#7fb2ff';
const PATROL_NAVY = '#14306f';
const STAR_COLOR = '#ffcf4a';
const ARREST_LINGER = 400;   // 체포 진행 고리: 끝(ms)이 지나도 done·cancel을 기다리는 여유

export type WantedEntry = [number, number, number, number, number]; // [원 번호, x, y, 별, 현상금]
export type CityEventKind = 'truck' | 'sale' | 'live';
/** 진행 중인 구역 이벤트: endAt은 performance.now() 기준 끝 시각, path는 수송차 길(half 비율) */
export interface CityEventState { kind: CityEventKind; total: number; endAt: number; path?: [number, number][]; r: number }
const TRUCK_GOLD = '#ffcf4a';
const LIVE_RED = '#ff3b5c';
/** 생방송 전광판: 키워드 하나를 보이는 시간(ms)과 바뀔 때 미끄러지는 시간 */
const LIVE_SLOT_MS = 5000, LIVE_SLIDE_MS = 450;
interface Arrest { by: number; start: number; ms: number }

export class CityLayer {
  on = false;
  grid: CityDistrict[][] = CITY_GRID;
  private jail: [number, number, number] = JAIL_DEFAULT;
  private wanted: WantedEntry[] = [];
  private arrests = new Map<number, Arrest>();
  private art = new CityMapArt();
  /** 건물 벽(활동 영역 절반 비율). 벽을 안 쓰는 방이면 비어 있다 */
  walls: CityWall[] = [];
  /** 구역 효과 수치(서버 layout.rules, 화면 안내용) */
  rules: Record<string, number> = {};
  /** 내 원이 감옥에 있다(예측 이동을 감옥 칸으로 자른다) */
  myJailed = false;

  constructor(private readonly reducedMotion: boolean) {}

  /** 켜짐/꺼짐. 꺼지면 들고 있던 상태를 모두 지운다 */
  set(on: boolean, grid?: CityDistrict[][], jail?: [number, number, number], walls?: [string, number, number, number, number][], rules?: Record<string, number>) {
    if (!on) { this.reset(); return; }
    this.on = true;
    if (grid && grid.length === 3 && grid.every((r) => r.length === 3)) this.grid = grid;
    if (jail && jail.length === 3) this.jail = jail;
    this.walls = (walls ?? []).map(([kind, x0, y0, x1, y1]) => ({ kind, x0, y0, x1, y1 }));
    this.rules = rules ?? {};
    this.art.setLayout(this.grid, this.walls, this.jail);
  }
  reset() {
    this.on = false; this.grid = CITY_GRID; this.jail = JAIL_DEFAULT;
    this.wanted = []; this.arrests.clear(); this.myJailed = false; this.walls = []; this.rules = {};
    this.event = null; this.liveKeywords = [];
  }

  // ── 구역 이벤트(은행가 구슬 수송차·시장 세일·방송국 생방송) ──
  event: CityEventState | null = null;
  /** 생방송 전광판에 돌려 보일 활성 키워드(그 나라 최신 🔥 키워드, 모든 화면이 같은 목록·같은 시작 시각이라 같은 키워드를 보인다) */
  liveKeywords: string[] = [];
  setEvent(kind: CityEventKind | null, total: number, left: number, path?: [number, number][], r?: number) {
    this.event = kind ? { kind, total: Math.max(1, total), endAt: performance.now() + left, path, r: r ?? 230 } : null;
  }
  setLiveKeywords(list: string[]) { this.liveKeywords = list; }

  /** 수송차 위치와 방향(서버 City.truckAt과 같은 식): 길을 남은 시간 비율로 한 바퀴 */
  truckPos(half: number, now: number): { x: number; y: number; a: number } | null {
    const ev = this.event;
    if (!ev || ev.kind !== 'truck' || !ev.path || ev.path.length < 2) return null;
    const frac = Math.max(0, Math.min(1, 1 - (ev.endAt - now) / ev.total));
    const p = ev.path;
    let total = 0;
    for (let i = 1; i < p.length; i++) total += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    let d = frac * total;
    for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1], [bx, by] = p[i], len = Math.hypot(bx - ax, by - ay);
      if (d <= len || i === p.length - 1) {
        const k = len <= 0 ? 0 : Math.min(1, d / len);
        return { x: (ax + (bx - ax) * k) * half, y: (ay + (by - ay) * k) * half, a: Math.atan2(by - ay, bx - ax) };
      }
      d -= len;
    }
    return null;
  }

  /** 구슬 수송차: 금빛 화물칸에 ? 구슬, 노란 경광등, 닿으면 턴다는 뜻의 금빛 고리 */
  drawTruck(ctx: CanvasRenderingContext2D, half: number, zoom: number, now: number) {
    if (!this.on) return;
    const t = this.truckPos(half, now);
    if (!t) return;
    const r = this.event!.r, L = r * 1.9, W = r * 1.05;
    ctx.save();
    // 고리: 닿으면 턴다
    const pulse = this.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(now / 220);
    ctx.strokeStyle = `rgba(255,207,74,${0.35 + 0.35 * pulse})`; ctx.lineWidth = Math.max(3, 5 / zoom);
    ctx.setLineDash([r * 0.25, r * 0.15]);
    ctx.beginPath(); ctx.arc(t.x, t.y, r * (1.05 + 0.05 * pulse), 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(t.x, t.y); ctx.rotate(t.a);
    // 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); roundRectPath(ctx, -L / 2 + r * 0.08, -W / 2 + r * 0.12, L, W, r * 0.18); ctx.fill();
    // 바퀴
    ctx.fillStyle = '#15171c';
    for (const wx of [-L * 0.32, L * 0.28]) for (const wy of [-W / 2 - r * 0.06, W / 2 - r * 0.1]) { ctx.beginPath(); roundRectPath(ctx, wx - r * 0.18, wy, r * 0.36, r * 0.16, r * 0.06); ctx.fill(); }
    // 화물칸(뒤)과 운전석(앞, +x)
    ctx.fillStyle = '#1f3a6b'; ctx.beginPath(); roundRectPath(ctx, -L / 2, -W / 2, L * 0.7, W, r * 0.14); ctx.fill();
    ctx.strokeStyle = '#0b1530'; ctx.lineWidth = r * 0.06; ctx.stroke();
    ctx.fillStyle = TRUCK_GOLD; ctx.beginPath(); roundRectPath(ctx, -L / 2 + r * 0.12, -W / 2 + r * 0.12, L * 0.7 - r * 0.24, W - r * 0.24, r * 0.08); ctx.fill();
    // 화물: ? 구슬 세 개
    ctx.font = `900 ${r * 0.34}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const ox = -L / 2 + r * 0.38 + i * r * 0.42;
      ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(ox, 0, r * 0.17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a06a00'; ctx.fillText('?', ox, r * 0.01);
    }
    ctx.fillStyle = '#2c5498'; ctx.beginPath(); roundRectPath(ctx, L * 0.2 + r * 0.04, -W / 2 + r * 0.04, L * 0.3 - r * 0.04, W - r * 0.08, r * 0.16); ctx.fill();
    ctx.strokeStyle = '#0b1530'; ctx.lineWidth = r * 0.06; ctx.stroke();
    ctx.fillStyle = 'rgba(170,215,255,0.85)'; ctx.beginPath(); roundRectPath(ctx, L * 0.36, -W / 2 + r * 0.14, L * 0.1, W - r * 0.28, r * 0.05); ctx.fill(); // 앞유리
    // 경광등
    const on = this.reducedMotion || Math.floor(now / 260) % 2 === 0;
    ctx.fillStyle = on ? '#ffb400' : '#7a5600';
    ctx.beginPath(); ctx.arc(L * 0.27, 0, r * 0.11, 0, Math.PI * 2); ctx.fill();
    if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,180,0,0.25)'; ctx.beginPath(); ctx.arc(L * 0.27, 0, r * 0.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  /** 송신탑 위치(px): 벽 목록의 mast, 벽을 안 쓰면 방송국 칸 가운데. 반환: 가운데와 탑의 위쪽 끝·한 변 */
  private mastAt(half: number): { x: number; top: number; s: number } | null {
    const m = this.walls.find((w) => w.kind === 'mast');
    if (m) return { x: ((m.x0 + m.x1) / 2) * half, top: m.y0 * half, s: (m.x1 - m.x0) * half };
    const c = this.cell(half);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++)
      if (this.grid[row][col] === 'broadcast') return { x: -half + (col + 0.5) * c, top: -half + (row + 0.5) * c - c * 0.04, s: c * 0.08 };
    return null;
  }

  /** 생방송: 송신탑에서 퍼지는 전파 고리와 탑 위쪽 전광판(● LIVE + 활성 키워드 하나, 5초마다 다음 키워드로 미끄러져 바뀐다) */
  drawLiveBoard(ctx: CanvasRenderingContext2D, half: number, zoom: number, now: number) {
    const ev = this.event;
    if (!this.on || !ev || ev.kind !== 'live') return;
    const mast = this.mastAt(half);
    if (!mast) return;
    const c = this.cell(half), my = mast.top + mast.s / 2;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; // 앞에서 그린 밤 빛(더하기 합성)이 남아 있어도 전광판은 어둡게
    // 전파 고리
    if (!this.reducedMotion) {
      for (let i = 0; i < 3; i++) {
        const k = ((now / 1400) + i / 3) % 1;
        ctx.strokeStyle = `rgba(255,70,140,${0.5 * (1 - k)})`; ctx.lineWidth = Math.max(2 / zoom, c * 0.004);
        ctx.beginPath(); ctx.arc(mast.x, my, mast.s * 0.6 + k * mast.s * 2.2, 0, Math.PI * 2); ctx.stroke();
      }
    }
    // 전광판: 송신탑 정사각형 한 변 너비, 두 줄(윗줄 ● LIVE, 아랫줄 키워드)
    const W = mast.s, H = W * 0.5, bx = mast.x - W / 2, by = mast.top - mast.s * 0.22 - H, r = H * 0.16;
    ctx.strokeStyle = '#9a93ad'; ctx.lineWidth = H * 0.05; // 기둥
    ctx.beginPath(); ctx.moveTo(mast.x - W * 0.3, by + H); ctx.lineTo(mast.x - mast.s * 0.3, mast.top); ctx.moveTo(mast.x + W * 0.3, by + H); ctx.lineTo(mast.x + mast.s * 0.3, mast.top); ctx.stroke();
    ctx.shadowColor = 'rgba(255,60,140,0.6)'; ctx.shadowBlur = H * 0.35;
    ctx.fillStyle = '#0c0a14'; ctx.beginPath(); roundRectPath(ctx, bx, by, W, H, r); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ff4f9a'; ctx.lineWidth = H * 0.04; ctx.beginPath(); roundRectPath(ctx, bx, by, W, H, r); ctx.stroke();
    // ● LIVE(윗줄 가운데)
    const lh = H * 0.3, lw = lh * 2.5, lx = mast.x - lw / 2, ly = by + H * 0.08;
    const blink = this.reducedMotion || Math.floor(now / 600) % 2 === 0;
    ctx.fillStyle = LIVE_RED; ctx.beginPath(); roundRectPath(ctx, lx, ly, lw, lh, lh / 2); ctx.fill();
    ctx.fillStyle = blink ? '#ffffff' : 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(lx + lh * 0.45, ly + lh / 2, lh * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = `900 ${lh * 0.6}px system-ui, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('LIVE', lx + lh * 0.78, ly + lh / 2 + lh * 0.03);
    // 키워드(아랫줄): 이벤트 시작부터 5초 칸마다 다음 것(모든 화면이 같은 키워드)
    const list = this.liveKeywords;
    const rowTop = by + H * 0.44, rowH = H * 0.5, tx0 = bx + H * 0.1, tw = W - H * 0.2, cy = rowTop + rowH / 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(tx0, rowTop, tw, rowH); ctx.clip();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fit = (text: string) => { let fs = rowH * 0.62; ctx.font = `800 ${fs}px "Noto Sans KR", system-ui, sans-serif`; const w = ctx.measureText(text).width; if (w > tw) { fs *= tw / w; ctx.font = `800 ${fs}px "Noto Sans KR", system-ui, sans-serif`; } };
    const draw = (text: string, dy: number, a: number) => {
      fit(text); ctx.globalAlpha = a;
      ctx.fillStyle = '#ffe3f0'; ctx.shadowColor = 'rgba(255,80,160,0.9)'; ctx.shadowBlur = rowH * 0.25;
      ctx.fillText(text, tx0 + tw / 2, cy + dy);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    };
    if (list.length === 0) draw('ON AIR', 0, 1);
    else {
      const startAt = ev.endAt - ev.total, el = Math.max(0, now - startAt);
      const idx = Math.floor(el / LIVE_SLOT_MS), inSlot = el - idx * LIVE_SLOT_MS;
      const cur = `🔥 ${list[idx % list.length]}`;
      if (inSlot < LIVE_SLIDE_MS && idx > 0 && !this.reducedMotion) {
        const k = inSlot / LIVE_SLIDE_MS, e = 1 - (1 - k) * (1 - k);
        draw(`🔥 ${list[(idx - 1) % list.length]}`, -e * rowH, 1 - e);
        draw(cur, (1 - e) * rowH, e);
      } else draw(cur, 0, 1);
    }
    ctx.restore();
    ctx.restore();
  }

  /** 미니맵 이벤트: 수송차(금빛 사각형), 세일 중인 시장 칸(금빛 깜빡 테두리), 생방송 중인 방송국 칸(빨간 깜빡 테두리) */
  drawMinimapEvents(ctx: CanvasRenderingContext2D, toX: (x: number) => number, toY: (y: number) => number, half: number, big: boolean) {
    const ev = this.event;
    if (!this.on || !ev) return;
    const now = performance.now();
    ctx.save();
    if (ev.kind === 'truck') {
      const t = this.truckPos(half, now);
      if (t) {
        const s = big ? 7 : 4.5, px = toX(t.x), py = toY(t.y);
        ctx.fillStyle = TRUCK_GOLD; ctx.strokeStyle = '#3a2a00'; ctx.lineWidth = 1.2;
        ctx.fillRect(px - s, py - s * 0.7, s * 2, s * 1.4); ctx.strokeRect(px - s, py - s * 0.7, s * 2, s * 1.4);
        if (big) { ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('🚚', px, py - s); }
      }
    } else {
      const kind = ev.kind === 'sale' ? 'market' : 'broadcast';
      const c = this.cell(half);
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
        if (this.grid[row][col] !== kind) continue;
        const x0 = toX(-half + col * c), y0 = toY(-half + row * c), x1 = toX(-half + (col + 1) * c), y1 = toY(-half + (row + 1) * c);
        const a = this.reducedMotion ? 0.8 : 0.45 + 0.45 * Math.abs(Math.sin(now / 400));
        ctx.strokeStyle = ev.kind === 'sale' ? `rgba(255,207,74,${a})` : `rgba(255,59,92,${a})`; ctx.lineWidth = big ? 3 : 2;
        ctx.strokeRect(x0 + 1.5, y0 + 1.5, x1 - x0 - 3, y1 - y0 - 3);
      }
    }
    ctx.restore();
  }
  setWanted(list: WantedEntry[]) { this.wanted = list; }
  /** 체포 진행: start면 수배자 둘레에 ms 동안 채워지는 고리, cancel·done이면 지운다 */
  arrest(e: number, by: number, state: 'start' | 'cancel' | 'done', ms: number) {
    if (state === 'start') this.arrests.set(e, { by, start: performance.now(), ms: Math.max(1, ms) });
    else this.arrests.delete(e);
  }

  /** 진행 중인 체포(by·시작 시각·길이). 고리가 끝나고 여유 시간까지 지나면 null */
  arrestOf(e: number): Arrest | null {
    const a = this.arrests.get(e);
    if (!a || performance.now() - a.start > a.ms + ARREST_LINGER) return null;
    return a;
  }

  // ── 기하(서버 City와 같은 식) ──
  cell(half: number) { return (2 * half) / 3; }
  district(x: number, y: number, half: number): CityDistrict {
    const c = this.cell(half);
    const col = Math.max(0, Math.min(2, Math.floor((x + half) / c)));
    const row = Math.max(0, Math.min(2, Math.floor((y + half) / c)));
    return this.grid[row][col];
  }
  jailRect(half: number) {
    const [cx, cy, h] = this.jail, jh = h * half;
    return { x0: cx * half - jh, y0: cy * half - jh, x1: cx * half + jh, y1: cy * half + jh };
  }
  /** 감옥 안에서 원의 중심이 갈 수 있는 곳으로 자른다. 원이 감옥보다 크면 가운데에 둔다 */
  confine(x: number, y: number, r: number, half: number): { x: number; y: number } {
    const [cxr, cyr, h] = this.jail, cx = cxr * half, cy = cyr * half, jh = h * half;
    const lim = jh - Math.min(r, jh);
    return { x: Math.max(cx - lim, Math.min(cx + lim, x)), y: Math.max(cy - lim, Math.min(cy + lim, y)) };
  }

  /**
   * 내 원의 예측 위치를 건물·감옥 벽 밖으로 민다(서버 CityMap.push와 같은 식). 벽 충돌 반지름은 통로 폭의 45%로 자른다.
   * 벽을 향한 속도는 지운다. 감옥에 있으면 하지 않는다(감옥 칸 안으로 자르는 confine이 맡는다)
   */
  pushWalls(me: { x: number; y: number; r: number; vx: number; vy: number }, half: number) {
    if (!this.on || this.myJailed || !this.walls.length) return;
    const r = Math.min(me.r, 0.12 * (2 * half / 3) * 0.45);
    const [jx, jy, jh] = this.jail;
    const rects = this.walls.map((w) => [w.x0 * half, w.y0 * half, w.x1 * half, w.y1 * half]);
    rects.push([(jx - jh) * half, (jy - jh) * half, (jx + jh) * half, (jy + jh) * half]);
    for (const [x0, y0, x1, y1] of rects) {
      if (me.x < x0 - r || me.x > x1 + r || me.y < y0 - r || me.y > y1 + r) continue;
      let nx: number, ny: number, depth: number;
      if (me.x >= x0 && me.x <= x1 && me.y >= y0 && me.y <= y1) {
        const l = me.x - x0, rr = x1 - me.x, t = me.y - y0, bt = y1 - me.y, min = Math.min(l, rr, t, bt);
        [nx, ny] = min === l ? [-1, 0] : min === rr ? [1, 0] : min === t ? [0, -1] : [0, 1];
        depth = min + r;
      } else {
        const qx = Math.max(x0, Math.min(x1, me.x)), qy = Math.max(y0, Math.min(y1, me.y)), dx = me.x - qx, dy = me.y - qy, d = Math.hypot(dx, dy);
        if (d >= r || d <= 1e-9) continue;
        nx = dx / d; ny = dy / d; depth = r - d;
      }
      me.x += nx * depth; me.y += ny * depth;
      const vn = me.vx * nx + me.vy * ny;
      if (vn < 0) { me.vx -= vn * nx; me.vy -= vn * ny; }
    }
  }

  /**
   * 아레나 바닥 위: 도시 지도(구운 조각) → 조명 색조(grade) → 밤 빛(더하기 합성) → 구역·감옥 이름표.
   * 화면에 걸친 것만 그린다(z = 줌, 화면 1px = 1/z). night는 0(낮)~1(깊은 밤), grade는 배경 테마의 시간대 색조를 이 사각형에 다시 곱한다
   */
  drawFloor(ctx: CanvasRenderingContext2D, half: number, view: { x: number; y: number }, z: number, w: number, h: number,
            night = 0, grade?: (x0: number, y0: number, x1: number, y1: number) => void) {
    if (!this.on) return;
    const c = this.cell(half), vw = w / 2 / z, vh = h / 2 / z;
    ctx.save();
    this.art.drawGround(ctx, half, view, z, w, h);
    grade?.(Math.max(-half, view.x - vw), Math.max(-half, view.y - vh), Math.min(half, view.x + vw), Math.min(half, view.y + vh));
    ctx.globalCompositeOperation = 'lighter';
    this.art.drawLights(ctx, half, view, z, w, h, night);
    ctx.globalCompositeOperation = 'source-over';
    const j = this.jailRect(half);
    if (!(j.x0 > view.x + vw || j.x1 < view.x - vw || j.y0 - 40 / z > view.y + vh || j.y1 < view.y - vh)) pill(ctx, `🔒 ${tr('city.jail')}`, (j.x0 + j.x1) / 2, j.y0 - 28 / z, z, 'rgba(38,42,50,0.92)', '#ffffff');
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      const x = -half + (col + 0.5) * c, y = -half + (row + 1) * c - c * 0.075;
      if (Math.abs(x - view.x) > vw + 120 / z || Math.abs(y - view.y) > vh + 30 / z) continue;
      pill(ctx, tr(`city.${this.grid[row][col]}`), x, y, z, 'rgba(11,15,23,0.72)', '#eef2f8');
    }
    ctx.restore();
  }

  /** 원 위 표시: 경찰 배지(경광등 두 알), 공개 수배 ★(2 이상), 감옥이면 철창 덧그림. 원 몸 다음에 부른다.
   *  bar는 이 원 위에 체력바가 있는지다: 있으면 ★를 체력바 위로 올린다(체력바가 별 아래쪽을 덮지 않게) */
  drawEntityMarks(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, p: RosterEntry | undefined, z: number, now: number, bar = false) {
    if (!this.on || !p) return;
    const u = 1 / z;
    if (p.jailed) {
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = 'rgba(20,22,28,0.35)'; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.strokeStyle = JAIL_BAR; ctx.lineWidth = Math.max(2 * u, r * 0.08);
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) { const bx = x + (i * r) / 2.6; ctx.moveTo(bx, y - r); ctx.lineTo(bx, y + r); }
      ctx.stroke();
      ctx.restore();
    }
    if (p.role === 'police') {
      // 원 오른쪽 위에 빨강·파랑 경광등 두 알. 움직임을 줄인 설정이면 깜빡이지 않는다
      const s = Math.max(7 * u, Math.min(r * 0.22, 18 * u)), bx = x + r * 0.62, by = y - r * 0.78;
      const phase = this.reducedMotion ? -1 : Math.floor(now / 260) % 2;
      ctx.save();
      ctx.fillStyle = 'rgba(8,10,16,0.85)';
      ctx.beginPath(); roundRectPath(ctx, bx - s * 1.25, by - s * 0.75, s * 2.5, s * 1.5, s * 0.6); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1.5 * u, s * 0.14); ctx.stroke(); // 테두리 효과에 묻히지 않게
      for (const [dx, col, lit] of [[-0.55, POLICE_RED, phase !== 1], [0.55, POLICE_BLUE, phase !== 0]] as const) {
        ctx.globalAlpha = lit ? 1 : 0.4;
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx + dx * s, by, s * 0.48, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    const n = Math.min(5, p.wanted ?? 0);
    if (n >= 2) {
      // 원 위쪽에 노란 별 n개(어두운 테두리). 줌과 관계없이 읽히는 크기
      const fs = Math.max(14 * u, Math.min(r * 0.32, 26 * u));
      ctx.save();
      ctx.font = `900 ${fs}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineJoin = 'round';
      // 체력바(y - r - 12u ~ - 5u) 위. 붙잡히는 중이면 체포 고리(바깥 끝 r + 14u) 밖으로 더 올린다
      const grabbed = this.arrests.has(p.e);
      const text = '★'.repeat(n), ty = y - r - (bar ? (grabbed ? 28 : 22) : (grabbed ? 16 : 8)) * u;
      ctx.lineWidth = fs * 0.28; ctx.strokeStyle = 'rgba(20,12,0,0.9)'; ctx.strokeText(text, x, ty);
      ctx.fillStyle = STAR_COLOR; ctx.fillText(text, x, ty);
      ctx.restore();
    }
  }

  /**
   * 순찰 봇(경찰 NPC) 몸: 남색→파랑 방사 그라데이션 원, 흰 테두리, 가운데 흰 방패와 별 배지, 방패 아래에 순찰차 옆띠 같은 검정·흰 체크 띠 한 줄(위쪽은 경광등 자리로 비운다).
   * 깜빡이는 것은 없다(경광등은 drawEntityMarks가 role=police로 그린다). 총기·차량 표현은 넣지 않는다
   */
  drawPatrolBody(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, _now: number, z: number) {
    const u = 1 / z;
    ctx.save();
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, POLICE_BLUE); g.addColorStop(1, PATROL_NAVY);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    // 체크 띠: 원 안에 잘라 방패 바닥(y + 0.53r) 아래에 한 줄
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    const bh = r * 0.16, by = y + r * 0.66, cells = 10, cw = (r * 2) / cells;
    for (let i = 0; i < cells; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#0b0d12' : '#ffffff';
      ctx.fillRect(x - r + i * cw, by - bh / 2, cw + 0.5 * u, bh);
    }
    ctx.restore();
    // 방패 배지(반지름의 45%)
    const s = r * 0.45, sy = y + r * 0.08;
    ctx.beginPath();
    ctx.moveTo(x, sy - s);
    ctx.quadraticCurveTo(x + s * 0.55, sy - s * 0.72, x + s * 0.9, sy - s * 0.8);
    ctx.lineTo(x + s * 0.85, sy + s * 0.05);
    ctx.quadraticCurveTo(x + s * 0.7, sy + s * 0.7, x, sy + s);
    ctx.quadraticCurveTo(x - s * 0.7, sy + s * 0.7, x - s * 0.85, sy + s * 0.05);
    ctx.lineTo(x - s * 0.9, sy - s * 0.8);
    ctx.quadraticCurveTo(x - s * 0.55, sy - s * 0.72, x, sy - s);
    ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = PATROL_NAVY; ctx.lineWidth = Math.max(1 * u, s * 0.08); ctx.stroke();
    // 방패 안의 별
    const sr = s * 0.48;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 === 0 ? sr : sr * 0.45;
      const px = x + Math.cos(a) * rr, py = sy - s * 0.05 + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fillStyle = POLICE_BLUE; ctx.fill();
    // 흰 테두리
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2 * u, r * 0.07);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  /** 체포 진행 고리: 수배자 둘레에 start부터 ms 동안 빨강·파랑으로 채워진다 */
  drawArrests(ctx: CanvasRenderingContext2D, now: number, z: number, posOf: (e: number) => { x: number; y: number; r: number } | null) {
    if (!this.on || this.arrests.size === 0) return;
    for (const [e, a] of this.arrests) {
      const k = (now - a.start) / a.ms;
      if (k > 1 + ARREST_LINGER / a.ms) { this.arrests.delete(e); continue; }
      const p = posOf(e);
      if (!p) continue;
      const rr = p.r + 10 / z, end = -Math.PI / 2 + Math.PI * 2 * Math.min(1, k);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(8,10,16,0.6)'; ctx.lineWidth = 8 / z;
      ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke();
      const flip = !this.reducedMotion && Math.floor(now / 350) % 2 === 1;
      ctx.strokeStyle = flip ? POLICE_BLUE : POLICE_RED; ctx.lineWidth = 5 / z;
      ctx.beginPath(); ctx.arc(p.x, p.y, rr, -Math.PI / 2, end); ctx.stroke();
      ctx.restore();
    }
  }

  /** 미니맵 바닥: 9칸 색을 옅게, 건물, 감옥 칸 */
  drawMinimapFloor(ctx: CanvasRenderingContext2D, toX: (x: number) => number, toY: (y: number) => number, half: number) {
    if (!this.on) return;
    const c = this.cell(half);
    ctx.save();
    ctx.globalAlpha = 0.5;
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      const x0 = toX(-half + col * c), y0 = toY(-half + row * c), x1 = toX(-half + (col + 1) * c), y1 = toY(-half + (row + 1) * c);
      ctx.fillStyle = DISTRICT_COLOR[this.grid[row][col]] ?? '#888';
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    ctx.globalAlpha = 0.85; // 건물: 통로가 보이게 짙은 회색
    ctx.fillStyle = '#1b1e24';
    for (const w of this.walls) ctx.fillRect(toX(w.x0 * half), toY(w.y0 * half), Math.max(1, toX(w.x1 * half) - toX(w.x0 * half)), Math.max(1, toY(w.y1 * half) - toY(w.y0 * half)));
    ctx.globalAlpha = 1;
    const j = this.jailRect(half);
    ctx.fillStyle = 'rgba(38,42,50,0.95)'; ctx.strokeStyle = JAIL_BAR; ctx.lineWidth = 1;
    const jw = Math.max(3, toX(j.x1) - toX(j.x0));
    ctx.fillRect(toX(j.x0), toY(j.y0), jw, jw); ctx.strokeRect(toX(j.x0) + 0.5, toY(j.y0) + 0.5, jw - 1, jw - 1);
    ctx.restore();
  }

  /** 미니맵 구역 이름: 작은 미니맵은 지금 있는 구역 이름을 위쪽 띠에(그 칸은 밝은 테두리), 크게 볼 때는 아홉 칸 모두 가운데에 이름 */
  drawMinimapNames(ctx: CanvasRenderingContext2D, toX: (x: number) => number, toY: (y: number) => number, half: number,
                   here: { x: number; y: number } | null, box: { x0: number; y0: number; size: number }, big: boolean) {
    if (!this.on) return;
    const c = this.cell(half);
    const at = here ? this.district(here.x, here.y, half) : null;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    if (big) {
      ctx.font = '800 14px "Noto Sans KR", system-ui, sans-serif';
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
        const d = this.grid[row][col], cx = toX(-half + (col + 0.5) * c), cy = toY(-half + (row + 0.5) * c);
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(tr(`city.${d}`), cx, cy);
        ctx.fillStyle = d === at ? '#ffffff' : 'rgba(255,255,255,0.7)'; ctx.fillText(tr(`city.${d}`), cx, cy);
      }
    }
    if (here && at) {
      // 지금 있는 칸: 밝은 테두리
      const col = Math.max(0, Math.min(2, Math.floor((here.x + half) / c))), row = Math.max(0, Math.min(2, Math.floor((here.y + half) / c)));
      const x0 = toX(-half + col * c), y0 = toY(-half + row * c), x1 = toX(-half + (col + 1) * c), y1 = toY(-half + (row + 1) * c);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = big ? 2 : 1.2;
      ctx.strokeRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);
      if (!big) {
        // 작은 미니맵: 위쪽 가운데에 구역 이름 알약(구역 색 점 + 이름)
        const name = tr(`city.${at}`);
        ctx.font = '800 11px "Noto Sans KR", system-ui, sans-serif';
        const tw = ctx.measureText(name).width, pw = Math.min(box.size - 28, tw + 22), ph = 17;
        const px = box.x0 + box.size / 2 - pw / 2, py = box.y0 + 4;
        ctx.fillStyle = 'rgba(8,11,18,0.82)';
        ctx.beginPath(); roundRectPath(ctx, px, py, pw, ph, ph / 2); ctx.fill();
        ctx.fillStyle = DISTRICT_COLOR[at] ?? '#888';
        ctx.beginPath(); ctx.arc(px + 9, py + ph / 2, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(name, px + pw / 2 + 5, py + ph / 2 + 0.5, pw - 20);
      }
    }
    ctx.restore();
  }

  /** 미니맵 수배자: 빨간 테두리의 노란 별 모양(붉은 점인 ! 구슬과 구별)과 별 수. 큰 지도에서만 현상금 🔥 수도.
   *  서버가 받는 사람에 맞게 걸러서 준다 */
  drawMinimapWanted(ctx: CanvasRenderingContext2D, toX: (x: number) => number, toY: (y: number) => number, big: boolean) {
    if (!this.on || this.wanted.length === 0) return;
    ctx.save();
    ctx.font = `800 ${big ? 12 : 10}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineJoin = 'round';
    for (const [, x, y, stars, bounty] of this.wanted) {
      const px = toX(x), py = toY(y), dr = big ? 7 : 5;
      ctx.fillStyle = STAR_COLOR; ctx.strokeStyle = POLICE_RED; ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 === 0 ? dr : dr * 0.45;
        if (i === 0) ctx.moveTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); else ctx.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      const label = `★${stars}${big && bounty > 0 ? ` 🔥${bounty}` : ''}`;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(label, px, py - dr - 1);
      ctx.fillStyle = STAR_COLOR; ctx.fillText(label, px, py - dr - 1);
    }
    ctx.restore();
  }
}

/** 월드 좌표 (x, y)를 가운데로 한 알약 라벨. 화면 기준 14px 글자 */
function pill(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, z: number, bg: string, fg: string) {
  const fs = 14 / z;
  ctx.font = `700 ${fs}px "Noto Sans KR", system-ui, sans-serif`;
  const tw = ctx.measureText(text).width, ph = fs * 1.6, pw = tw + fs * 1.4;
  ctx.fillStyle = bg;
  ctx.beginPath(); roundRectPath(ctx, x - pw / 2, y - ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + fs * 0.05);
}
