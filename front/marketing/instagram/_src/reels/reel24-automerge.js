// ---- 이 편에서 쓰는 키워드 UI 도구(게임의 카드 등급 색·★ 표기와 같다: front/src/ui/mergeFormat.ts) ----
const GR = ['#6a768b', '#4a98e8', '#a266e6', '#e0b43a', '#3ec27c', '#e45f5f'], GN = ['노멀', '레어', '에픽', '유니크', '레전드리', '신화'];
const tierOf = (s) => Math.min(5, Math.floor((Math.max(1, s) - 1) / 2));
const starStr = (n) => (n <= 1 ? '★' : n >= 4 ? '★' + n : '★'.repeat(n));
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
/** 보관함 키워드 카드: 이름·★·점수. 등급 색 테두리. o: {text, stars, score, w, h, scale, alpha, glow, flame, size} */
function kwCard(ctx, R, cx, cy, o) {
  const { text, stars = 1, score, w = 420, h = 200, scale = 1, alpha = 1, glow = 0, flame = true, size = 48, tag = '', stack = false } = o;
  const col = GR[tierOf(stars)];
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(cx, cy); ctx.scale(scale, scale);
  if (glow) { ctx.shadowColor = col; ctx.shadowBlur = 60 * glow; }
  R.rrect(ctx, -w / 2, -h / 2, w, h, 34); ctx.fillStyle = '#131c2b'; ctx.fill(); ctx.shadowBlur = 0;
  R.rrect(ctx, -w / 2, -h / 2, w, h, 34); ctx.fillStyle = hexA(col, 0.20); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = col; ctx.stroke();
  const ty = -h / 2 + h * 0.32, left = -w / 2 + 34 + (flame ? 46 : 0), by = h / 2 - h * 0.27;
  if (flame) R.emo(ctx, '🔥', -w / 2 + 52, ty, size * 1.05);
  // stack: 좁은 카드용. 이름은 윗줄 전체 폭, ★과 점수는 아랫줄
  const nameMax = stack ? w - 70 - (flame ? 46 : 0) : w - 80 - (flame ? 46 : 0) - (stars > 1 ? 130 : 60);
  R.text(ctx, text, left, ty, { size, weight: 900, align: 'left', maxW: nameMax });
  const sCol = stars > 1 ? '#ffd166' : R.MUTED;
  if (stack) { R.text(ctx, starStr(stars), w / 2 - 30, by, { size: size * 0.85, weight: 900, color: sCol, align: 'right' }); if (score != null) R.text(ctx, String(score), -w / 2 + 34, by, { size: size * 0.8, weight: 700, color: R.MUTED, align: 'left' }); }
  else { R.text(ctx, starStr(stars), w / 2 - 30, ty, { size: size * 0.95, weight: 900, color: sCol, align: 'right' });
    if (score != null) R.text(ctx, '점수 ' + score, -w / 2 + 34, by, { size: size * 0.8, weight: 700, color: R.MUTED, align: 'left' }); }
  if (tag) R.text(ctx, tag, w / 2 - 30, by, { size: size * 0.78, weight: 900, color: col, align: 'right' });
  ctx.restore();
}
/** 둥근 버튼(글자만; 이모지는 icon으로) */
function btn(ctx, R, cx, cy, label, o = {}) {
  const { size = 44, fill = R.MINT, color = '#07261c', icon = null, pulse = 0, w } = o;
  ctx.save(); ctx.font = `900 ${size}px ${R.FONT}`; const tw = ctx.measureText(label).width, iw = icon ? size * 1.3 : 0, bw = w ?? tw + iw + 76, bh = size * 2;
  if (pulse) { ctx.globalAlpha = 0.45 * (1 - pulse); R.rrect(ctx, cx - bw / 2 - 30 * pulse, cy - bh / 2 - 30 * pulse, bw + 60 * pulse, bh + 60 * pulse, bh); ctx.lineWidth = 6; ctx.strokeStyle = fill; ctx.stroke(); ctx.globalAlpha = 1; }
  R.rrect(ctx, cx - bw / 2, cy - bh / 2, bw, bh, bh / 2); ctx.fillStyle = fill; ctx.fill();
  if (icon) R.emo(ctx, icon, cx - bw / 2 + 38 + size * 0.5, cy, size * 1.1);
  R.text(ctx, label, cx + iw / 2, cy, { size, weight: 900, color }); ctx.restore();
}
/** 눌렀을 때 퍼지는 파문(손가락 자리 표시) */
function tap(ctx, R, x, y, u, dur = 0.7) {
  if (u < 0 || u > dur) return; const k = u / dur;
  ctx.save(); ctx.globalAlpha = 0.7 * (1 - k); ctx.beginPath(); ctx.arc(x, y, 30 + 90 * k, 0, Math.PI * 2); ctx.lineWidth = 8; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.globalAlpha = 0.9 * (1 - k * 0.5); ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill(); ctx.restore();
}
const pulseOf = (t, t0, t1, period = 0.9) => (t >= t0 && t < t1 ? ((t - t0) % period) / period : 0);
const note = (ctx, R, a) => { if (a > 0) R.text(ctx, '※ 예시 화면 · 숫자와 키워드는 연출용이에요', R.W / 2, 1282, { size: 30, weight: 700, color: 'rgba(159,176,198,.75)', alpha: a }); };

// #24 자동 합성 — 2026-12-14. 훅 → 3박자(자동 합성 버튼 → 한꺼번에 합쳐짐 → 되돌릴 수 없지만 잃어도 하나만 빠짐) → 저장용 정리 카드 → 마무리
window.REEL = {
  file: '2026-12-14-자동합성',
  duration: 15.0,
  emojis: ['⚙️', '📦', '⚠️', '✅', '🔗'],
  hook: { lines: ['하나씩 합치기', '*번거롭다면?'], emoji: '⚙️' },
  badge: { icon: '⚙️', name: '자동 합성', sub: '짝을 한꺼번에 합쳐 줘요' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*자동 합성 버튼 한 번', '합칠 수 있는 짝을 한꺼번에'],
    [4.9, 7.9, '*더 합칠 짝이 없을 때까지', '결과는 팝업으로 보여 줘요'],
    [8.1, 10.9, '*확인 창이 없어서 되돌릴 수 없어요', '잃어도 구성 키워드 하나만 빠져요'],
  ],
  stage(ctx, t, R) {
    const E = R.easeOut, f = R.fade;
    if (t < 1.6 || t >= 11.0) return;
    ctx.save(); ctx.globalAlpha = f(t, 1.6, 11.0, 0.3, 0.4); R.panel(ctx, 80, 650, 920, 610, { r: 44 }); ctx.restore();
    const names = [['맥주', '치킨'], ['라면', '김밥'], ['커피', '빵']], scores = [[31, 36], [28, 25], [40, 22]], cols = [200, 540, 880];
    // ── 1박자: 보관함 카드들 + 자동 합성 버튼
    if (t < 4.8) {
      const u = t - 1.6, a = f(t, 1.6, 4.8, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a;
      R.pill(ctx, '보관함', R.W / 2, 600, { size: 40, icon: '📦', fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
      cols.forEach((x, i) => { [0, 1].forEach((r) => { const q = E((u - 0.1 * (i * 2 + r)) / 0.35); kwCard(ctx, R, x, 790 + r * 170, { text: names[i][r], score: scores[i][r], w: 290, h: 150, size: 40, alpha: q, scale: 0.85 + 0.15 * q }); }); });
      btn(ctx, R, 540, 1160, '자동 합성', { icon: '⚙️', size: 50, pulse: pulseOf(t, 2.4, 4.7, 0.8), fill: R.MINT });
      tap(ctx, R, 600, 1160, t - 3.9, 0.7); note(ctx, R, 1); ctx.restore();
    }
    // ── 2박자: 열마다 위·아래 카드가 합쳐진다(왼쪽부터 차례로) → 결과 팝업
    else if (t < 8.0) {
      const u = t - 4.8, a = f(t, 4.8, 8.0, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a;
      cols.forEach((x, i) => {
        const t0 = 0.2 + i * 0.7, m = E((u - t0) / 0.5), done = u > t0 + 0.5;
        if (!done) { [0, 1].forEach((r) => kwCard(ctx, R, x, R.lerp(790 + r * 170, 875, m), { text: names[i][r], score: scores[i][r], w: 290, h: 150, size: 40, alpha: 1 - R.clamp((u - t0 - 0.35) / 0.15) })); }
        else { const k = E((u - t0 - 0.5) / 0.3);
          ctx.save(); ctx.globalAlpha *= (1 - k) * 0.7; ctx.beginPath(); ctx.arc(x, 875, 40 + 160 * k, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fill(); ctx.restore();
          kwCard(ctx, R, x, 875, { text: `${names[i][0]}+${names[i][1]}`, stars: 2, score: (scores[i][0] + scores[i][1]) * 2, w: 290, h: 190, size: 34, stack: true, scale: 0.7 + 0.3 * k, glow: 0.7 }); } });
      const q = E((u - 2.2) / 0.4);
      if (q > 0) { ctx.save(); ctx.globalAlpha *= q; ctx.translate(0, (1 - q) * 30); R.panel(ctx, 200, 1040, 680, 150, { r: 40, fill: 'rgba(14,24,40,0.98)', stroke: 'rgba(126,224,184,0.6)', lw: 3 });
        R.line(ctx, ['✅', '자동 합성 결과'], R.W / 2, 1115, { size: 52, weight: 900, color: R.MINT }); ctx.restore(); }
      note(ctx, R, 1); ctx.restore();
    }
    // ── 3박자: 확인 창이 없다 + 잃어도 구성 하나만 빠진다
    else {
      const u = t - 8.0, a = f(t, 8.0, 11.0, 0.25, 0.4); ctx.save(); ctx.globalAlpha = a;
      R.pill(ctx, '확인 창 없음 · 되돌릴 수 없어요', R.W / 2, 600, { size: 40, icon: '⚠️', fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
      const lost = u > 1.3, k = E((u - 1.3) / 0.5);
      kwCard(ctx, R, 540, 900, { text: lost ? '맥주 + 치킨' : '맥주 + 치킨 + 라면', stars: lost ? 2 : 3, w: 760, h: 270, size: 52, glow: 0.8, scale: lost ? 1 + 0.05 * (1 - k) : 1 });
      if (lost) { const fy = 900 - 20 - 120 * k, fx = 540 + 330 * k;
        ctx.save(); ctx.globalAlpha *= 1 - R.clamp((u - 1.9) / 0.5); R.pill(ctx, '라면', fx, fy, { size: 44, fill: 'rgba(255,122,122,0.2)', stroke: R.RED, color: R.RED }); ctx.restore(); }
      R.text(ctx, lost ? '구성 키워드 하나만 빠져요' : '싸움에서 키워드를 잃으면…', R.W / 2, 1110, { size: 48, weight: 900, color: lost ? R.MINT : R.WHITE });
      note(ctx, R, 1); ctx.restore();
    }
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '⚙️', name: '자동 합성', val: '짝이 없을 때까지' },
    { icon: '⚠️', name: '되돌리기', val: '불가 (확인 창 없음)' },
    { icon: '🔗', name: '잃을 때', val: '구성 하나만 빠짐' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.6], [2.0, 'pop', 0.6], [2.2, 'pop', 0.6], [3.9, 'tick', 0.9], [5.2, 'hit', 0.7], [5.9, 'hit', 0.7], [6.6, 'hit', 0.7], [7.1, 'ding', 0.9], [8.5, 'lock', 0.8], [9.4, 'hit', 0.8], [9.5, 'whoosh', 0.5], [11.1, 'ding', 0.7]],
};
