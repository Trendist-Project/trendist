// #32 복어 대왕(보스) 패턴 3종 — 2026-12-22. 훅 → 3박자(부풀기·가시 발사·거품 추적) → 저장용 정리 카드 → 짧은 마무리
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

const D2R = Math.PI / 180;
window.REEL = {
  file: '2026-12-22-복어대왕', duration: 15.0, bosses: ['puffer-king'],
  emojis: ['🐡', '🎈', '📌', '🫧', '☠', '✨', '💥', '💤', '✅'],
  hook: { lines: ['처음 만나는', '*보스라면?'], emoji: '🐡', size: 96 },
  badge: { icon: '🐡', name: '복어 대왕 패턴 3종', sub: '가장 만만한 보스' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*부풀기', '점선 원 밖으로 멀리'],
    [4.9, 7.9, '*가시 발사', '가시 사이 빈틈으로'],
    [8.1, 10.9, '*거품 추적', '끌고 가서 터뜨려요'],
  ],
  stage(ctx, t, R) {
    hero(ctx, R, 'puffer-king', t);
    segment(ctx, R, t, 1.6, 4.8, { icon: '🎈', text: '부풀기' }, (c, R, u) => {
      const infl = u < 1.5 ? 1 + 0.32 * ioe(seg01(u, 0.1, 1.4)) : u < 1.8 ? 1.32 + 0.08 * seg01(u, 1.5, 1.8) : 0.78;
      const rad = 380 * ioe(seg01(u, 0.2, 0.8));
      if (u < 1.8) disc(c, BX, BY, rad, 0.55 + 0.45 * blink(u, 4), { col: '255,90,90', dash: true });
      bossImg(c, R, 'puffer-king', { t: u, scale: infl, shake: u > 1.0 && u < 1.5 ? 4 : 0 });
      if (u >= 1.5 && u < 2.1) { const k = seg01(u, 1.5, 2.1); c.save(); c.globalAlpha = 1 - k; c.strokeStyle = '#fff'; c.lineWidth = 12; c.beginPath(); c.arc(BX, BY, 60 + 340 * k, 0, 7); c.stroke(); c.restore(); }
      const k = ioe(seg01(u, 0.6, 1.4)), px = 480 + (110 - 480) * k, py = 520 + (610 - 520) * k;
      me(c, R, px, py);
      if (u > 1.9) { R.emo(c, '💤', BX + 140, BY - 70 + Math.sin(u * 4) * 6, 90); note(c, R, '터진 뒤엔 무방비!', 480, 40, { size: 46, color: R.AMBER, alpha: seg01(u, 1.9, 2.2) });
        [[840, 600], [700, 560]].forEach(([x0, y0], i) => { const q = ioe(seg01(u, 2.1 + i * 0.2, 2.8 + i * 0.2)), x = x0 + (BX + 60 - x0) * q, y = y0 + (BY + 200 - y0) * q; me(c, R, x, y, { me: false, r: 32 }); if (q > 0.95) R.emo(c, '💥', x, y - 40, 52); }); }
    });
    segment(ctx, R, t, 4.8, 8.0, { icon: '📌', text: '가시 발사' }, (c, R, u) => {
      bossImg(c, R, 'puffer-king', { t: u });
      const rays = Array.from({ length: 12 }, (_, i) => i * 30 * D2R), al = u < 1.4 ? 0.5 + 0.5 * blink(u, 3) : 0.35;
      if (u < 2.9) rays.forEach((a) => { c.save(); c.strokeStyle = `rgba(255,120,120,${al})`; c.lineWidth = 5; c.setLineDash([18, 14]); c.beginPath(); c.moveTo(BX, BY); c.lineTo(BX + 560 * Math.cos(a), BY + 560 * Math.sin(a)); c.stroke(); c.restore(); });
      if (u >= 1.4 && u < 2.5) { const k = seg01(u, 1.4, 2.4), d = 90 + 520 * k; rays.forEach((a) => { const x = BX + d * Math.cos(a), y = BY + d * Math.sin(a); c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#ffe3b0'; c.strokeStyle = '#a05a20'; c.lineWidth = 3; c.beginPath(); c.moveTo(34, 0); c.lineTo(-14, 14); c.lineTo(-14, -14); c.closePath(); c.fill(); c.stroke(); c.restore(); }); }
      const k = ioe(seg01(u, 0.6, 1.3)), a1 = 90 * D2R, a2 = 105 * D2R, r = 380;
      const px = BX + r * (Math.cos(a1) + (Math.cos(a2) - Math.cos(a1)) * k), py = BY + r * (Math.sin(a1) + (Math.sin(a2) - Math.sin(a1)) * k);
      me(c, R, px, py);
      const tx = BX + r * Math.cos(60 * D2R), ty = BY + r * Math.sin(60 * D2R), hit = u > 1.9, cleansed = u > 2.7;
      me(c, R, tx, ty, { me: false, alpha: hit && !cleansed ? 0.7 : 1 });
      if (hit && !cleansed) R.emo(c, '☠', tx, ty - 62, 60);
      if (cleansed) { const q = seg01(u, 2.7, 3.2); c.save(); c.globalAlpha = 1 - q; c.strokeStyle = '#bff3ff'; c.lineWidth = 9; c.beginPath(); c.arc(tx, ty, 40 + 120 * q, 0, 7); c.stroke(); c.restore(); R.emo(c, '✨', tx, ty - 70, 60); }
      if (u > 1.7) note(c, R, '빈틈은 안전', px, py - 72, { size: 40, alpha: seg01(u, 1.7, 2.0) });
    });
    segment(ctx, R, t, 8.0, 11.0, { icon: '🫧', text: '거품 추적' }, (c, R, u) => {
      bossImg(c, R, 'puffer-king', { t: u });
      const pos = (uu) => { const k = ioe(seg01(uu, 0.2, 2.0)); return [700 + (170 - 700) * k, 590 - 40 * Math.sin(k * Math.PI)]; };
      const p = pos(u), b = pos(u - 0.55), pop = u > 2.2;
      me(c, R, 820, 600, { me: false, r: 32 });
      me(c, R, p[0], p[1]);
      if (!pop) { c.save(); const g = c.createRadialGradient(b[0] - 12, b[1] - 14, 4, b[0], b[1], 44); g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(0.7, 'rgba(120,200,255,0.30)'); g.addColorStop(1, 'rgba(120,200,255,0.55)'); c.fillStyle = g; c.beginPath(); c.arc(b[0], b[1], 44, 0, 7); c.fill(); c.strokeStyle = 'rgba(200,235,255,0.9)'; c.lineWidth = 4; c.stroke(); c.restore(); }
      else { const k = seg01(u, 2.2, 2.7); c.save(); c.globalAlpha = 1 - k; c.strokeStyle = '#cfeeff'; c.lineWidth = 9; c.beginPath(); c.arc(b[0], b[1], 44 + 110 * k, 0, 7); c.stroke(); c.restore(); R.emo(c, '💥', b[0], b[1], 60 * (1 - 0.4 * k)); }
      if (u < 2.0) note(c, R, '계속 움직여요', 480, 40, { size: 44, alpha: seg01(u, 0.3, 0.6) });
      else note(c, R, '멀리서 터뜨리기!', 480, 40, { size: 46, alpha: seg01(u, 2.1, 2.4) });
    });
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 복어 대왕 한눈에', rows: [
    { icon: '🎈', name: '부풀기', val: '원 밖으로' },
    { icon: '📌', name: '가시 발사', val: '빈틈 · 정화' },
    { icon: '🫧', name: '거품 추적', val: '끌고 가서 터뜨리기' },
  ] },
  cues: [[0.05, 'pop', 0.9], [1.6, 'whoosh', 0.4], [2.7, 'pop', 0.7], [3.1, 'boom', 0.7], [5.0, 'tick', 0.6], [6.4, 'whoosh', 0.8], [6.8, 'hit', 0.6], [7.5, 'heal', 0.7], [9.0, 'tick', 0.5], [10.1, 'pop', 0.9], [10.2, 'splash', 0.5], [11.1, 'ding', 0.8]],
};
