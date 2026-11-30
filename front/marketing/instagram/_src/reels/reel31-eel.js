// #31 전기뱀장어(보스) 패턴 3종 — 2026-12-21. 훅 → 3박자(번개 줄기·감전 연쇄·번개 폭풍) → 저장용 정리 카드 → 짧은 마무리
// ---- 보스 편 공통 그리기(이 파일 안에 둔다. 아레나 창 안 좌표: 960×660, 보스는 위쪽 가운데, 플레이어는 아래쪽) ----
const AR = { x: 60, y: 640, w: 960, h: 660 };
const BX = 480, BY = 200, BW = 460;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg01 = (u, a, b) => cl((u - a) / (b - a));
const ioe = (x) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
const blink = (u, hz = 4) => 0.55 + 0.45 * Math.sin(u * Math.PI * 2 * hz);
/** 보스 그림: 위아래로 살짝 둥둥. 이미지는 R.boss(이름)가 불러 둔다 */
function bossImg(ctx, R, name, o = {}) {
  const im = R.boss(name); if (!im.complete || !im.naturalWidth) return;
  const { x = BX, y = BY, w = BW, t = 0, alpha = 1, scale = 1, shake = 0, tint = null } = o;
  const h = (w * im.naturalHeight) / im.naturalWidth, bob = Math.sin(t * 2.2) * 7 + (shake ? Math.sin(t * 60) * shake : 0);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y + bob); ctx.scale(scale, scale);
  if (tint) { // 색칠은 보스 그림에만 입히려고 임시 캔버스에서 한다
    const k = 1, tc = document.createElement('canvas'); tc.width = Math.ceil(w * k); tc.height = Math.ceil(h * k); const g = tc.getContext('2d');
    g.drawImage(im, 0, 0, tc.width, tc.height); g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, tc.width, tc.height);
    ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.drawImage(tc, -w / 2, -h / 2, w, h);
  } else ctx.drawImage(im, -w / 2, -h / 2, w, h);
  ctx.restore();
}
/** 플레이어(작은 초록 거북이 원) */
function me(ctx, R, x, y, o = {}) { ctx.save(); ctx.globalAlpha *= o.alpha ?? 1; R.L.orb(ctx, x, y, o.r ?? 36, { level: 10, me: o.me ?? true, alpha: 1 }); ctx.restore(); }
function fan(ctx, cx, cy, r, a0, a1, al, col = '255,90,90') {
  ctx.save(); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath();
  ctx.fillStyle = `rgba(${col},${al * 0.36})`; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = `rgba(${col},${Math.min(1, al * 1.2)})`; ctx.stroke(); ctx.restore();
}
function disc(ctx, x, y, r, al, o = {}) {
  const { col = '255,90,90', dash = false, fill = 0.30, lw = 6 } = o;
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = `rgba(${col},${al * fill})`; ctx.fill();
  ctx.lineWidth = lw; ctx.strokeStyle = `rgba(${col},${Math.min(1, al * 1.2)})`; if (dash) ctx.setLineDash([26, 18]); ctx.stroke(); ctx.restore();
}
function bar(ctx, x1, y1, x2, y2, w, al, col = '255,90,90') { // 두꺼운 선(붉은 길·번개 줄)
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = `rgba(${col},${al * 0.40})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = `rgba(${col},${Math.min(1, al * 1.2)})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x1, y1 - w / 2); ctx.lineTo(x2, y2 - w / 2); ctx.moveTo(x1, y1 + w / 2); ctx.lineTo(x2, y2 + w / 2); ctx.stroke(); ctx.restore();
}
function note(ctx, R, str, x, y, o = {}) { // 보스 그림 위에서도 읽히게 어두운 받침을 깐다
  const size = o.size ?? 44, a = o.alpha ?? 1; ctx.save(); ctx.font = `900 ${size}px ${R.FONT}`; const tw = ctx.measureText(str).width + 44, th = size * 1.6;
  ctx.globalAlpha *= a * 0.9; ctx.fillStyle = 'rgba(6,14,26,0.82)'; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - th / 2, tw, th, th / 2); ctx.fill(); ctx.restore();
  R.text(ctx, str, x, y, { size, weight: 900, color: o.color ?? R.MINT, alpha: a });
}
/** 박자 한 칸: 위 라벨 알약 + 아레나 창 안 그림. fn(ctx, R, u(박자 안 초), w, h) */
function segment(ctx, R, t, t0, t1, label, fn) {
  if (t < t0 || t >= t1) return;
  const a = R.fade(t, t0, t1, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a;
  R.pill(ctx, label.text, R.W / 2, 600, { size: 40, icon: label.icon, padX: 34, fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
  R.arena(ctx, AR, (c, w, h) => fn(c, R, t - t0, w, h)); ctx.restore();
}
/** 훅 동안 뒤에 크게 깔리는 보스(화면 폭 절반 이상) */
function hero(ctx, R, name, t, w = 560) {
  if (t > 2.0) return; const a = 0.42 * (t < 1.5 ? 1 : 1 - (t - 1.5) / 0.5); const im = R.boss(name); if (!im.complete || !im.naturalWidth) return;
  const h = (w * im.naturalHeight) / im.naturalWidth, up = Math.sin(t * 2.2) * 9;
  ctx.save(); ctx.globalAlpha = a; ctx.drawImage(im, R.W / 2 - w / 2, 1190 - h / 2 + up, w, h); ctx.restore();
}

const zig = (c, x1, y1, x2, y2, seed, w = 8, col = '255,236,120') => { // 번개 줄(지그재그)
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; const n = 9; c.beginPath(); c.moveTo(x1, y1);
  for (let i = 1; i < n; i++) { const k = i / n, jx = Math.sin(seed * 12.9 + i * 7.3) * 26, jy = Math.cos(seed * 7.7 + i * 5.1) * 26; c.lineTo(x1 + (x2 - x1) * k + jx, y1 + (y2 - y1) * k + jy); }
  c.lineTo(x2, y2); c.strokeStyle = `rgba(${col},0.55)`; c.lineWidth = w * 2.4; c.stroke(); c.strokeStyle = '#fffbe0'; c.lineWidth = w; c.stroke(); c.restore();
};
window.REEL = {
  file: '2026-12-21-전기뱀장어', duration: 15.0, bosses: ['electric-eel'],
  emojis: ['⚡', '🔗', '🌩', '💫', '✅', '💥'],
  hook: { lines: ['번개가 줄지어', '*떨어질 때는?'], emoji: '⚡', size: 88 },
  badge: { icon: '⚡', name: '전기뱀장어 패턴 3종', sub: '줄 사이로 · 흩어지고 · 계속 움직인다' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*번개 줄기', '줄과 줄 사이로 피해요'],
    [4.9, 7.9, '*감전 연쇄', '서로 멀리 흩어져요'],
    [8.1, 10.9, '*번개 폭풍', '노란 원 뜨면 계속 움직여요'],
  ],
  stage(ctx, t, R) {
    hero(ctx, R, 'electric-eel', t);
    segment(ctx, R, t, 1.6, 4.8, { icon: '⚡', text: '번개 줄기' }, (c, R, u, w) => {
      bossImg(c, R, 'electric-eel', { t: u, alpha: 0.9 });
      const ys = [250, 380, 510, 640], al = u < 0.3 ? seg01(u, 0, 0.3) : u < 1.5 ? 0.55 + 0.45 * blink(u, 5) : u < 1.9 ? 1 : cl(1 - (u - 1.9) / 0.4);
      if (u < 2.3) ys.forEach((y) => bar(c, 0, y, w, y, 44, al, '255,214,70'));
      if (u >= 1.5 && u < 1.9) ys.forEach((y, i) => zig(c, 0, y, w, y, u * 3 + i, 10));
      const k = ioe(seg01(u, 0.6, 1.2)), py = 510 + (445 - 510) * k;
      me(c, R, 300, py, { r: 30 });
      const hit = u >= 1.5; me(c, R, 760, 510, { r: 30, me: false, alpha: hit ? 0.55 : 1 });
      if (hit) { R.emo(c, '💫', 760, 440 + Math.sin(u * 14) * 4, 70); }
      if (u > 1.9) { const a = seg01(u, 1.9, 2.2); R.emo(c, '✅', 300, 385, 60 * a); note(c, R, '줄 사이는 안전', 300, 325, { size: 40, alpha: a }); note(c, R, '맞으면 기절', 760, 380, { size: 40, color: R.RED, alpha: a }); }
    });
    segment(ctx, R, t, 4.8, 8.0, { icon: '🔗', text: '감전 연쇄' }, (c, R, u, w) => {
      bossImg(c, R, 'electric-eel', { t: u, alpha: 0.9 });
      const C = [[400, 560], [500, 520], [600, 575], [530, 625]], S = [[110, 590], [330, 470], [850, 560], [640, 640]], sp = ioe(seg01(u, 1.5, 2.4));
      const P = C.map((p, i) => [p[0] + (S[i][0] - p[0]) * sp, p[1] + (S[i][1] - p[1]) * sp]);
      P.forEach((p, i) => me(c, R, p[0], p[1], { r: 30, me: i === 1 }));
      const m = P[1]; R.emo(c, '⚡', m[0], m[1] - 62 + Math.sin(u * 8) * 4, 56);
      if (u < 1.5) { const hits = [seg01(u, 0.5, 0.65), seg01(u, 0.8, 0.95), seg01(u, 1.05, 1.2), seg01(u, 1.3, 1.45)];
        zig(c, BX, BY + 120, m[0], m[1] - 20, u * 5, 9); hits.slice(1).forEach((k, i) => { if (k > 0) { const a = [P[1], P[0], P[3], P[2]][i], b = [P[1], P[0], P[3], P[2]][i + 1]; zig(c, a[0], a[1], a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, u * 5 + i, 8); } }); P.forEach((p, i) => { if (u > 0.5 + i * 0.25 && u < 1.6) R.emo(c, '💥', p[0], p[1] - 40, 46); });
        if (u > 0.9) note(c, R, '모여 있으면 다 맞아요', w / 2, 60, { size: 44, color: R.RED, alpha: seg01(u, 0.9, 1.2) });
      } else if (u > 2.5 && u < 3.1) { zig(c, BX, BY + 120, m[0], m[1] - 20, u * 4, 9, '255,236,120'); note(c, R, '흩어지면 한 명만!', w / 2, 60, { size: 44, alpha: seg01(u, 2.5, 2.8) }); }
      else if (u >= 1.5) note(c, R, '서로 멀리!', w / 2, 60, { size: 46, alpha: seg01(u, 1.5, 1.8) });
    });
    segment(ctx, R, t, 8.0, 11.0, { icon: '🌩', text: '번개 폭풍' }, (c, R, u, w) => {
      bossImg(c, R, 'electric-eel', { t: u, alpha: 0.85 });
      const pos = (uu) => { const a = 0.6 + uu * 1.7; return [480 + 300 * Math.cos(a), 545 + 80 * Math.sin(a)]; };
      for (let k = 0; k < 5; k++) { const u0 = 0.15 + 0.5 * k, c0 = pos(u0), pre = u - u0, strike = u0 + 0.9;
        if (pre >= 0 && u < strike + 0.3) { disc(c, c0[0], c0[1], 74, u < strike ? 0.6 + 0.4 * blink(u, 6) : 0.9, { col: '255,214,70', dash: true });
          if (u >= strike) { zig(c, c0[0], 0, c0[0], c0[1], k * 3 + u * 4, 14); } } }
      const p = pos(u); me(c, R, p[0], p[1], { r: 30 });
      if (u > 2.3) note(c, R, '계속 움직이기!', w / 2, 60, { size: 46, alpha: seg01(u, 2.3, 2.6) });
    });
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 전기뱀장어 한눈에', rows: [
    { icon: '⚡', name: '번개 줄기', val: '줄 사이로' },
    { icon: '🔗', name: '감전 연쇄', val: '서로 흩어지기' },
    { icon: '🌩', name: '번개 폭풍', val: '계속 움직이기' },
  ] },
  cues: [[0.05, 'zapbig', 0.8], [1.6, 'whoosh', 0.4], [3.1, 'zapbig', 0.9], [3.15, 'hit', 0.5], [5.3, 'zap', 0.9], [5.6, 'zap', 0.7], [5.85, 'zap', 0.7], [6.1, 'zap', 0.7], [7.35, 'zap', 0.8], [8.9, 'zapbig', 0.5], [9.5, 'zapbig', 0.5], [10.0, 'zapbig', 0.5], [11.1, 'ding', 0.8]],
};
