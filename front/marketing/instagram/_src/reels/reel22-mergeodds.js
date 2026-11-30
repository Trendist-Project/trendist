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

// #22 합성 확률과 ★ 등급 — 2026-12-12. 훅 → 3박자(★=재료 수 → 실패 → +1성 보너스·테두리 색) → 저장용 정리 카드 → 마무리
window.REEL = {
  file: '2026-12-12-합성확률',
  duration: 15.0,
  emojis: ['🎲', '⭐', '🌈', '❌', '✨'],
  hook: { lines: ['합성이 실패하면', '*어떻게 될까?'], emoji: '🎲' },
  badge: { icon: '🎲', name: '합성 확률과 ★ 등급', sub: '★ 많을수록 어렵고, 색이 달라져요' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*★ = 원래 키워드의 수', '일반 키워드는 1성이에요'],
    [4.9, 7.9, '*높은 성일수록 실패하기 쉬워요', '실패하면 낮은 점수 재료가 사라져요'],
    [8.1, 10.9, '*성공하면 일정 확률로 ★ +1', '★ 개수에 따라 테두리 색이 바뀌어요'],
  ],
  stage(ctx, t, R) {
    const E = R.easeOut, f = R.fade;
    if (t < 1.6 || t >= 11.0) return;
    ctx.save(); ctx.globalAlpha = f(t, 1.6, 11.0, 0.3, 0.4); R.panel(ctx, 80, 650, 920, 610, { r: 44 }); ctx.restore();
    // ── 1박자: ★ = 재료 수
    if (t < 4.8) {
      const u = t - 1.6, a = f(t, 1.6, 4.8, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a;
      R.pill(ctx, '★ 1성 + 1성 = 2성', R.W / 2, 600, { size: 40, icon: '⭐', fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
      const show = (k) => E((u - k) / 0.35), W = 270, H = 190;
      const item = (k, x, y, o) => { const q = show(k); if (q > 0) kwCard(ctx, R, x, y, { w: W, h: H, size: 40, alpha: q, scale: 0.8 + 0.2 * q, stack: true, ...o }); };
      const sign = (k, x, y, s) => { const q = show(k); if (q > 0) R.text(ctx, s, x, y, { size: 64, weight: 900, color: R.AMBER, alpha: q }); };
      item(0.1, 210, 830, { text: '맥주', stars: 1 }); sign(0.3, 375, 830, '+'); item(0.4, 540, 830, { text: '치킨', stars: 1 }); sign(0.7, 705, 830, '='); item(0.9, 880, 830, { text: '합성', stars: 2, glow: 0.6, size: 40 });
      item(1.5, 210, 1070, { text: '합성', stars: 2, size: 40 }); sign(1.7, 375, 1070, '+'); item(1.8, 540, 1070, { text: '라면', stars: 1 }); sign(2.1, 705, 1070, '='); item(2.3, 880, 1070, { text: '합성', stars: 3, glow: 0.6, size: 40 });
      note(ctx, R, 1); ctx.restore();
    }
    // ── 2박자: 실패 확률(기본값)과 실패 결과
    else if (t < 8.0) {
      const u = t - 4.8, a = f(t, 4.8, 8.0, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a;
      R.pill(ctx, '실패 확률 (기본값)', R.W / 2, 600, { size: 40, icon: '🎲', fill: 'rgba(255,122,122,0.12)', stroke: R.RED, color: R.RED });
      const bar = (k, y, label, pct, col) => { const q = E((u - k) / 0.6), bw = 520 * (pct / 40) * q;
        R.text(ctx, label, 210, y, { size: 50, weight: 900, align: 'left' });
        R.rrect(ctx, 330, y - 30, 560, 60, 30); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
        if (bw > 8) { R.rrect(ctx, 340, y - 22, bw, 44, 22); ctx.fillStyle = col; ctx.fill(); }
        R.text(ctx, Math.round(pct * q) + '%', 920, y, { size: 52, weight: 900, color: col, align: 'right' }); };
      bar(0.1, 760, '2성', 20, '#ffb347'); bar(0.5, 870, '3성', 30, '#ff7a7a');
      R.text(ctx, '…  성이 높을수록 더 올라가요', R.W / 2, 960, { size: 40, weight: 700, color: R.MUTED, alpha: E((u - 1.0) / 0.4) });
      // 실패 결과: 낮은 점수 재료가 사라진다
      const q = E((u - 1.4) / 0.4);
      if (q > 0) { ctx.save(); ctx.globalAlpha *= q;
        const gone = R.clamp((u - 2.2) / 0.6);
        kwCard(ctx, R, 330, 1120, { text: '맥주', score: 31, w: 380, h: 170, size: 42, alpha: 1 - gone, scale: 1 - 0.15 * gone, dim: 1 });
        R.text(ctx, '✕', 330, 1120, { size: 110, weight: 900, color: R.RED, alpha: gone * 0.9 + 0.0 });
        kwCard(ctx, R, 750, 1120, { text: '치킨', score: 36, w: 380, h: 170, size: 42 });
        ctx.restore(); }
      note(ctx, R, 1); ctx.restore();
    }
    // ── 3박자: +1성 보너스, ★ 개수에 따라 테두리 색
    else {
      const u = t - 8.0, a = f(t, 8.0, 11.0, 0.25, 0.4); ctx.save(); ctx.globalAlpha = a;
      const stars = Math.min(12, 2 + Math.floor(Math.max(0, u - 0.3) / 0.22)), tier = tierOf(stars), col = GR[tier];
      kwCard(ctx, R, 540, 880, { text: '합성 키워드', stars, w: 720, h: 270, size: 54, glow: 0.9, scale: 1 + 0.06 * Math.max(0, 1 - ((u - 0.3) % 0.22) / 0.22) });
      R.pill(ctx, `${GN[tier]} · ${starStr(stars)}`, 540, 1060, { size: 54, fill: hexA(col, 0.22), stroke: col, color: col, padX: 56 });
      GR.forEach((c, i) => { const x = 540 + (i - 2.5) * 110; ctx.beginPath(); ctx.arc(x, 1170, i === tier ? 30 : 20, 0, Math.PI * 2); ctx.fillStyle = i <= tier ? c : 'rgba(255,255,255,0.12)'; ctx.fill(); });
      R.text(ctx, '노멀 → 신화', R.W / 2, 1230, { size: 36, weight: 700, color: R.MUTED });
      note(ctx, R, 1); ctx.restore();
    }
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '⭐', name: '★ 성', val: '원래 키워드의 수' },
    { icon: '🎲', name: '실패하면', val: '낮은 점수 재료 소멸' },
    { icon: '🌈', name: '테두리 색', val: '노멀 → 신화' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.6], [2.2, 'pop', 0.8], [3.1, 'pop', 0.8], [3.9, 'pop', 0.8], [5.4, 'tick', 0.7], [5.8, 'tick', 0.7], [6.9, 'lock', 0.9], [7.1, 'hit', 0.6], [8.4, 'tick', 0.7], [8.9, 'tick', 0.7], [9.4, 'tick', 0.7], [9.9, 'tick', 0.7], [10.4, 'ding', 0.9], [11.1, 'ding', 0.7]],
};
