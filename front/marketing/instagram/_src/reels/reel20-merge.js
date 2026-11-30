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

// #20 키워드 합성 — 2026-12-10. 훅 → 3박자(🔗 누르기 → ★ 합성 키워드 → 점수 공식) → 저장용 정리 카드 → 마무리
window.REEL = {
  file: '2026-12-10-키워드합성',
  duration: 15.0,
  emojis: ['🔗', '📦', '⭐', '⏳', '🔥', '✨'],
  hook: { lines: ['활성 키워드 두 개,', '*하나로 합치면?'], emoji: '🔗' },
  badge: { icon: '🔗', name: '키워드 합성', sub: '둘을 합쳐 ★ 합성 키워드로' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*합치기 버튼을 누르고', '짝이 될 카드를 골라요'],
    [4.9, 7.9, '*★ 합성 키워드 탄생', '남은 시간도 새로 시작해요'],
    [8.1, 10.9, '*점수 = 재료 점수의 합 × ★', '합성으로만 만들 수 있어요'],
  ],
  stage(ctx, t, R) {
    const E = R.easeOut, f = R.fade;
    if (t < 1.6 || t >= 11.0) return;
    ctx.save(); ctx.globalAlpha = f(t, 1.6, 11.0, 0.3, 0.4); R.panel(ctx, 80, 650, 920, 610, { r: 44 }); ctx.restore();
    // ── 1박자: 보관함에서 🔗 → 짝 고르기
    if (t < 4.8) {
      const u = t - 1.6, a = f(t, 1.6, 4.8, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a;
      R.pill(ctx, '보관함', R.W / 2, 600, { size: 40, icon: '📦', fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
      const selected = u > 1.5;
      kwCard(ctx, R, 320, 950, { text: '맥주', score: 31, w: 390, h: 230, glow: selected ? 0.6 : 0 });
      kwCard(ctx, R, 760, 950, { text: '치킨', score: 36, w: 390, h: 230, glow: selected ? 0.9 : 0, alpha: selected ? 1 : 0.55 });
      // 🔗 버튼: 카드 오른쪽 끝
      const bx = 320 + 195 - 50, by = 950 + 115 - 54, pr = pulseOf(t, 2.0, 3.1, 0.55);
      ctx.beginPath(); ctx.arc(bx, by, 40, 0, Math.PI * 2); ctx.fillStyle = selected ? R.AMBER : 'rgba(126,224,184,.9)'; ctx.fill();
      R.emo(ctx, '🔗', bx, by, 44);
      if (pr) { ctx.globalAlpha = a * 0.6 * (1 - pr); ctx.beginPath(); ctx.arc(bx, by, 40 + 50 * pr, 0, Math.PI * 2); ctx.lineWidth = 7; ctx.strokeStyle = R.MINT; ctx.stroke(); ctx.globalAlpha = a; }
      tap(ctx, R, bx, by, t - 2.7, 0.7); tap(ctx, R, 760, 950, t - 3.8, 0.7);
      if (u > 1.5) R.text(ctx, '합칠 수 있는 카드만 밝아져요', R.W / 2, 1160, { size: 40, weight: 700, color: R.MUTED, alpha: E((u - 1.5) / 0.4) });
      note(ctx, R, 1); ctx.restore();
    }
    // ── 2박자: 두 카드가 만나 ★ 합성 키워드
    else if (t < 8.0) {
      const u = t - 4.8, a = f(t, 4.8, 8.0, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a;
      const m = E((u - 0.1) / 0.7);
      if (u < 1.0) { const al = 1 - R.clamp((u - 0.7) / 0.25);
        kwCard(ctx, R, R.lerp(320, 540, m), 940, { text: '맥주', score: 31, w: 390, h: 230, alpha: al });
        kwCard(ctx, R, R.lerp(760, 540, m), 940, { text: '치킨', score: 36, w: 390, h: 230, alpha: al }); }
      if (u > 0.85) { const k = E((u - 0.85) / 0.4), score = Math.round(134 * R.clamp((u - 1.0) / 1.0));
        ctx.save(); ctx.globalAlpha *= (1 - R.clamp((u - 0.85) / 0.5)) * 0.8; ctx.beginPath(); ctx.arc(540, 940, 60 + 380 * E((u - 0.85) / 0.5), 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill(); ctx.restore();
        kwCard(ctx, R, 540, 940, { text: '맥주 + 치킨', stars: 2, score, w: 740, h: 290, scale: 0.6 + 0.4 * k, glow: 0.9, size: 56 }); }
      if (u > 1.9) { R.line(ctx, ['⏳', '남은 시간이 새로 시작해요'], R.W / 2, 1170, { size: 42, weight: 700, color: R.AMBER }); }
      note(ctx, R, 1); ctx.restore();
    }
    // ── 3박자: 점수 공식
    else {
      const u = t - 8.0, a = f(t, 8.0, 11.0, 0.25, 0.4); ctx.save(); ctx.globalAlpha = a;
      const row = (k, fn) => { const q = E((u - k) / 0.4); if (q > 0) { ctx.save(); ctx.globalAlpha *= q; ctx.translate(0, (1 - q) * 20); fn(); ctx.restore(); } };
      row(0.1, () => { R.pill(ctx, '맥주 31', 330, 820, { size: 46, fill: 'rgba(255,255,255,0.08)', stroke: 'rgba(255,255,255,0.3)', color: R.WHITE });
        R.text(ctx, '+', 540, 820, { size: 56, weight: 900, color: R.AMBER }); R.pill(ctx, '치킨 36', 750, 820, { size: 46, fill: 'rgba(255,255,255,0.08)', stroke: 'rgba(255,255,255,0.3)', color: R.WHITE }); });
      row(0.8, () => { R.text(ctx, '재료 점수의 합  67', R.W / 2, 940, { size: 52, weight: 900 }); });
      row(1.4, () => { R.text(ctx, '× ★ 2개', R.W / 2, 1050, { size: 56, weight: 900, color: R.AMBER }); });
      row(2.0, () => { R.text(ctx, '= 합성 점수 134', R.W / 2, 1170, { size: 68, weight: 900, color: R.MINT }); });
      note(ctx, R, 1); ctx.restore();
    }
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '🔗', name: '재료', val: '활성 키워드 2개' },
    { icon: '⭐', name: '점수', val: '재료 합 × ★ 개수' },
    { icon: '⏳', name: '남은 시간', val: '새로 시작' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.6], [2.7, 'tick', 0.9], [3.8, 'pop', 0.9], [5.0, 'whoosh', 0.7], [5.7, 'hit', 0.8], [5.8, 'levelup', 0.7], [8.2, 'tick', 0.8], [8.9, 'tick', 0.8], [9.5, 'tick', 0.8], [10.1, 'ding', 0.9], [11.1, 'ding', 0.7]],
};
