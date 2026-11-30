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

// #40 키워드 카드와 댓글 — 2026-12-30. 훅 → 3박자(이름을 누르면 카드 → 댓글로 이유 → 추천·상위 3개 고정) → 저장용 정리 카드 → 마무리
window.REEL = {
  file: '2026-12-30-키워드카드',
  duration: 15.0,
  emojis: ['🃏', '💬', '👍', '🥇', '🥈', '🥉', '🔥', '📌'],
  hook: { lines: ['이 키워드가 왜', '*뜨는 걸까?'], emoji: '🃏' },
  badge: { icon: '🃏', name: '키워드 카드와 댓글', sub: '이유를 댓글로 알려 줘요' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*키워드 이름을 누르면', '키워드 카드가 열려요'],
    [4.9, 7.9, '*댓글로 알려 줄 수 있어요', '왜 뜨는지 한 줄이면 충분해요'],
    [8.1, 10.9, '*좋은 댓글에 추천', '상위 3개는 맨 위에 고정돼요'],
  ],
  stage(ctx, t, R) {
    const E = R.easeOut, f = R.fade;
    if (t < 1.6 || t >= 11.0) return;
    ctx.save(); ctx.globalAlpha = f(t, 1.6, 11.0, 0.3, 0.4);
    const comments = [['지금 다들 이 얘기를 해요', 1], ['친구가 알려줘서 찾아봤어요', 3], ['검색이 갑자기 늘었어요', 2]]; // [글, 추천 수]
    // ── 1박자: 이름이 보이는 세 곳 → 카드
    if (t < 4.8) { const u = t - 1.6, a = f(t, 1.6, 4.8, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a;
      R.pill(ctx, '이름이 보이는 곳', R.W / 2, 600, { size: 40, icon: '🃏', fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
      R.panel(ctx, 80, 650, 920, 610, { r: 44 });
      const rows = [['검색 결과', 790], ['보관함', 930], ['채팅', 1070]], open = u > 2.5, dim = open ? 0.25 : 1;
      rows.forEach(([lab, y], i) => { ctx.save(); ctx.globalAlpha *= dim; R.panel(ctx, 130, y - 55, 820, 110, { r: 28, fill: 'rgba(255,255,255,0.05)', stroke: 'rgba(255,255,255,0.12)' });
        R.text(ctx, lab, 180, y, { size: 42, weight: 700, color: R.MUTED, align: 'left' });
        const label = i === 2 ? '#맥주' : '맥주'; R.pill(ctx, label, 760, y, { size: 44, fill: 'rgba(126,224,184,0.16)', stroke: R.MINT, color: R.MINT, padX: 36 }); ctx.restore();
        tap(ctx, R, 760, y, u - (0.5 + i * 0.6), 0.6); });
      if (open) { const k = E((u - 2.5) / 0.4); ctx.save(); ctx.globalAlpha *= k; kwCard(ctx, R, 540, 930, { text: '맥주', score: 31, w: 700, h: 280, size: 62, scale: 0.7 + 0.3 * k, glow: 0.8 }); ctx.restore(); }
      note(ctx, R, 1); ctx.restore(); }
    // ── 2박자: 카드 안 댓글
    else if (t < 8.0) { const u = t - 4.8, a = f(t, 4.8, 8.0, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a;
      R.pill(ctx, '댓글', R.W / 2, 600, { size: 40, icon: '💬', fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
      R.panel(ctx, 80, 650, 920, 610, { r: 44, stroke: GR[0] });
      R.line(ctx, ['🔥', '맥주'], 540, 720, { size: 58, weight: 900 });
      comments.forEach(([tx], i) => { const q = E((u - 0.3 - i * 0.55) / 0.4); if (q <= 0) return; ctx.save(); ctx.globalAlpha *= q; ctx.translate((1 - q) * 50, 0); const y = 850 + i * 140;
        R.panel(ctx, 130, y - 55, 820, 115, { r: 28, fill: 'rgba(255,255,255,0.06)', stroke: 'rgba(255,255,255,0.12)' });
        ctx.beginPath(); ctx.arc(200, y, 30, 0, Math.PI * 2); ctx.fillStyle = hexA(R.MINT, 0.35); ctx.fill();
        R.text(ctx, tx, 260, y, { size: 40, weight: 700, align: 'left', maxW: 640 }); ctx.restore(); });
      note(ctx, R, 1); ctx.restore(); }
    // ── 3박자: 추천 → 정렬 → 🥇🥈🥉
    else { const u = t - 8.0, a = f(t, 8.0, 11.0, 0.25, 0.4); ctx.save(); ctx.globalAlpha = a;
      R.pill(ctx, '추천 상위 3개는 맨 위 고정', R.W / 2, 600, { size: 40, icon: '👍', fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
      R.panel(ctx, 80, 650, 920, 610, { r: 44, stroke: GR[0] });
      const votes = comments.map(([, v], i) => Math.round(v * R.clamp((u - 0.2 - i * 0.15) / 1.2))), order = [0, 1, 2].sort((x, y) => comments[y][1] - comments[x][1]), sortK = E((u - 1.6) / 0.6);
      const medals = ['🥇', '🥈', '🥉'];
      comments.forEach(([tx], i) => { const rank = order.indexOf(i), y = R.lerp(850 + i * 140, 850 + rank * 140, sortK);
        R.panel(ctx, 130, y - 55, 820, 115, { r: 28, fill: rank === 0 && sortK > 0.9 ? 'rgba(224,180,58,0.16)' : 'rgba(255,255,255,0.06)', stroke: rank === 0 && sortK > 0.9 ? '#e0b43a' : 'rgba(255,255,255,0.12)' });
        if (sortK > 0.9) R.emo(ctx, medals[rank], 190, y, 64); else { ctx.beginPath(); ctx.arc(190, y, 30, 0, Math.PI * 2); ctx.fillStyle = hexA(R.MINT, 0.35); ctx.fill(); }
        R.text(ctx, tx, 250, y, { size: 38, weight: 700, align: 'left', maxW: 540 });
        R.pill(ctx, '추천 ' + votes[i], 860, y, { size: 36, icon: '👍', fill: 'rgba(255,255,255,0.08)', stroke: 'rgba(255,255,255,0.25)', color: R.WHITE, padX: 24 }); });
      R.text(ctx, '작성자의 댓글 점수가 올라가요', R.W / 2, 1245, { size: 38, weight: 700, color: R.AMBER, alpha: E((u - 2.0) / 0.4) });
      ctx.restore(); }
    ctx.restore();
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '🃏', name: '카드 열기', val: '키워드 이름 누르기' },
    { icon: '💬', name: '댓글', val: '왜 뜨는지 알려 주기' },
    { icon: '🥇', name: '추천 상위 3개', val: '맨 위에 고정' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.6], [2.1, 'tick', 0.7], [2.7, 'tick', 0.7], [3.3, 'tick', 0.7], [4.1, 'pop', 0.9], [5.1, 'pop', 0.6], [5.65, 'pop', 0.6], [6.2, 'pop', 0.6], [8.3, 'tick', 0.6], [8.55, 'tick', 0.6], [8.8, 'tick', 0.6], [9.7, 'whoosh', 0.5], [10.2, 'ding', 0.9], [11.1, 'ding', 0.7]],
};
