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

// #26 첫 입장 튜토리얼 4단계 — 2026-12-16. 훅 → 4박자(① 움직이기 ② 키워드 추가 ③ 부딪혀 보기 ④ 알아두기) → 저장용 정리 카드 → 마무리
window.REEL = {
  file: '2026-12-16-첫입장튜토리얼',
  duration: 15.0,
  emojis: ['🎓', '🔥', '🛡️', '💥', '👆', '✅', '⌨️'],
  hook: { lines: ['처음이라 뭘 해야', '*모르겠다면?'], emoji: '🎓' },
  badge: { icon: '🎓', name: '첫 입장 튜토리얼 4단계', sub: '따라 하면 규칙이 몸에 익어요' },
  beats: { n: 4, at: (t) => (t < 4.0 ? 0 : t < 6.4 ? 1 : t < 8.8 ? 2 : 3) },
  caps: [
    [1.7, 3.9, '*① 움직이기', '방향키·WASD로 내 원을 움직여요'],
    [4.1, 6.3, '*② 키워드 추가', '[추가]를 누르면 보관함에 담겨요'],
    [6.5, 8.7, '*③ 부딪혀 보기', '깜빡이는 봇에게 한 번 부딪혀요'],
    [8.9, 10.9, '*④ 알아두기', '구슬·불꽃·무적을 한 번에'],
  ],
  stage(ctx, t, R) {
    const E = R.easeOut, f = R.fade, L = R.L, G = R.G;
    if (t < 1.6 || t >= 11.0) return;
    const step = t < 4.0 ? 0 : t < 6.4 ? 1 : t < 8.8 ? 2 : 3, titles = ['① 움직여 보세요', '② 키워드를 추가해 보세요', '③ 부딪혀 보세요', '④ 알아두면 좋아요'];
    ctx.save(); ctx.globalAlpha = f(t, 1.6, 11.0, 0.3, 0.4);
    // 튜토리얼 패널(게임의 ‘tutorial’ 카드 모양): 점 4개 + 제목 + 건너뛰기
    R.panel(ctx, 80, 590, 920, 120, { r: 30, fill: 'rgba(8,14,24,0.96)', stroke: 'rgba(63,182,139,0.7)', lw: 3 });
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(135 + i * 34, 650, i === step ? 12 : 9, 0, Math.PI * 2); ctx.fillStyle = i < step ? R.MINT : i === step ? R.AMBER : 'rgba(255,255,255,0.22)'; ctx.fill(); }
    R.text(ctx, titles[step], 290, 650, { size: 44, weight: 900, align: 'left' });
    R.text(ctx, '건너뛰기', 960, 650, { size: 30, weight: 700, color: R.MUTED, align: 'right' });
    const arena = { x: 80, y: 740, w: 920, h: 500 };
    // ── ①
    if (step === 0) { const u = t - 1.6;
      R.arena(ctx, arena, (c, w, h) => { const px = 300 + 420 * E(R.clamp(u / 2.0)), py = 240 + Math.sin(u * 2.2) * 40; L.orb(c, px, py, 70, { me: true, level: 1 }); R.text(c, '내 원', px, py + 112, { size: 34, weight: 900, stroke: 'rgba(0,0,0,.7)' }); });
      const keys = [['W', 215, 1035], ['A', 155, 1100], ['S', 215, 1100], ['D', 275, 1100]], on = u < 1.2 ? 'D' : 'S';
      keys.forEach(([k, x, y]) => { R.rrect(ctx, x - 26, y - 26, 52, 52, 10); ctx.fillStyle = k === on ? R.MINT : 'rgba(255,255,255,0.12)'; ctx.fill(); R.text(ctx, k, x, y, { size: 30, weight: 900, color: k === on ? '#07261c' : R.WHITE }); });
    }
    // ── ②
    else if (step === 1) { const u = t - 4.0;
      R.panel(ctx, arena.x, arena.y, arena.w, arena.h, { r: 40 });
      const typed = '맥주'.slice(0, Math.min(2, Math.floor(u / 0.35)));
      R.rrect(ctx, 130, 780, 640, 90, 24); ctx.fillStyle = '#0d1522'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.stroke();
      R.text(ctx, typed || '키워드를 입력하세요', 160, 825, { size: 46, weight: 700, align: 'left', color: typed ? R.WHITE : '#6b7a90' });
      btn(ctx, R, 880, 825, '검색', { size: 38, w: 190, pulse: pulseOf(t, 5.0, 5.6, 0.6) });
      if (u > 1.2) { const q = E((u - 1.2) / 0.35);
        ctx.save(); ctx.globalAlpha *= q; kwCard(ctx, R, 380, 1040, { text: '맥주', w: 500, h: 200, flame: false, size: 50, score: u > 2.0 ? 31 : 0, tag: u > 2.0 ? '보유중' : '' });
        btn(ctx, R, 790, 1040, '추가', { size: 44, w: 220, pulse: pulseOf(t, 5.5, 6.2, 0.6), fill: u > 2.0 ? '#2a7d63' : R.MINT }); ctx.restore(); tap(ctx, R, 790, 1040, t - 5.9, 0.6); }
      if (u > 2.0) R.text(ctx, '+ 점수 · 보관함에 담겼어요', R.W / 2, 1180, { size: 40, weight: 900, color: R.MINT, alpha: E((u - 2.0) / 0.3) });
    }
    // ── ③
    else if (step === 2) { const u = t - 6.4;
      R.arena(ctx, arena, (c, w, h) => { const mx = R.lerp(190, 560, E(R.clamp((u - 0.1) / 1.4))) - (u > 1.5 ? 120 * E((u - 1.5) / 0.5) : 0), bx = 700 + (u > 1.5 ? 120 * E((u - 1.5) / 0.5) : 0), blink = u < 1.5 ? (Math.sin(u * 14) > 0 ? 1 : 0.35) : 1;
        c.save(); c.globalAlpha = blink; L.orb(c, bx, 250, 80, { bg: G.BOT_BASE, level: 1, name: '봇' }); c.restore();
        if (u < 1.5) { c.save(); c.globalAlpha = 0.9; c.strokeStyle = R.AMBER; c.lineWidth = 8; c.beginPath(); c.arc(bx, 250, 112 + 8 * Math.sin(u * 14), 0, Math.PI * 2); c.stroke(); c.restore(); }
        L.orb(c, mx, 250, 70, { me: true, level: 1 });
        if (u > 1.5 && u < 2.2) R.emo(c, '💥', (mx + bx) / 2 + 60, 250, 140 * (1 - Math.abs(u - 1.7) * 0.5)); });
      R.text(ctx, '깜빡이는 봇에게 가까이', R.W / 2, 1190, { size: 40, weight: 700, color: R.AMBER });
    }
    // ── ④
    else { const u = t - 8.8;
      R.panel(ctx, arena.x, arena.y, arena.w, arena.h, { r: 40 });
      const rows = [['orb', '구슬에 닿으면 키워드를 얻을 수 있어요'], ['🔥', '불꽃에 닿으면 키워드를 크게 잃어요'], ['🛡️', '잃은 직후 잠깐 무적, 세이프존은 안전']];
      rows.forEach(([ic, tx], i) => { const q = E((u - 0.1 - i * 0.35) / 0.35); if (q <= 0) return; ctx.save(); ctx.globalAlpha *= q; ctx.translate((1 - q) * 40, 0); const y = 830 + i * 120;
        if (ic === 'orb') { const g = ctx.createRadialGradient(168, y - 8, 4, 180, y, 34); g.addColorStop(0, '#fff3c4'); g.addColorStop(0.55, '#ffc84a'); g.addColorStop(1, '#e08a00'); ctx.beginPath(); ctx.arc(180, y, 34, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.stroke(); R.text(ctx, '?', 180, y + 2, { size: 40, weight: 900, color: '#5a3200' }); }
        else R.emo(ctx, ic, 180, y, 64);
        R.text(ctx, tx, 250, y, { size: 40, weight: 700, align: 'left', maxW: 700 }); ctx.restore(); });
      btn(ctx, R, 540, 1190, '확인했어요', { size: 42, pulse: pulseOf(t, 10.1, 10.9, 0.6) });
    }
    ctx.restore();
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '⌨️', name: '① 움직이기', val: '방향키 · WASD' },
    { icon: '🔥', name: '② 키워드 추가', val: '[추가] 버튼' },
    { icon: '💥', name: '③ 부딪혀 보기', val: '깜빡이는 봇' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.6], [2.6, 'tick', 0.5], [3.1, 'tick', 0.5], [4.1, 'pop', 0.7], [4.6, 'tick', 0.6], [4.95, 'tick', 0.6], [5.5, 'pop', 0.8], [5.9, 'coin', 0.9], [6.5, 'whoosh', 0.6], [7.9, 'hit', 0.9], [8.9, 'pop', 0.7], [9.3, 'pop', 0.7], [9.7, 'pop', 0.7], [10.3, 'ding', 0.9], [11.1, 'ding', 0.7]],
};
