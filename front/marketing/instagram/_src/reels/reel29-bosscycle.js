// #29 보스 출현 규칙 — 2026-12-19. 훅 → 3박자(출현·공격·제한과 분노) → 저장용 정리 카드 → 짧은 마무리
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

const ALL = ['elder-turtle', 'moon-rabbit', 'deep-octopus', 'electric-eel', 'puffer-king', 'great-shark', 'great-whale'];
window.REEL = {
  file: '2026-12-19-보스출현규칙', duration: 15.0, bosses: ALL,
  emojis: ['⏰', '⚠', '💥', '⌛', '🔥', '🎁', '👑'],
  hook: { lines: ['정각이 되면', '*거대한 보스가 나타난다'], emoji: '⏰', size: 80 },
  badge: { icon: '👑', name: '보스 출현 규칙', sub: '정각 · 10분 · 분노' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*정각에 출현', '1분 전에 알림이 떠요'],
    [4.9, 7.9, '*몸에 부딪히면', '내 유행도만큼 체력이 깎여요'],
    [8.1, 10.9, '*10분 안에 함께', '쓰러뜨리면 보상!'],
  ],
  stage(ctx, t, R) {
    hero(ctx, R, 'elder-turtle', t);
    const hpbar = (c, x, y, w, k, rage) => { c.fillStyle = 'rgba(0,0,0,0.55)'; c.beginPath(); c.roundRect(x, y, w, 26, 13); c.fill(); c.fillStyle = rage ? '#ff4a4a' : '#5fd37e'; c.beginPath(); c.roundRect(x + 3, y + 3, Math.max(0, (w - 6) * k), 20, 10); c.fill(); };
    segment(ctx, R, t, 1.6, 4.8, { icon: '⏰', text: '매시 정각' }, (c, R, u, w) => {
      const ban = ioe(seg01(u, 0.2, 0.7)); R.pill(c, '1분 뒤 보스가 나타나요', w / 2, 70 - (1 - ban) * 140, { size: 40, icon: '⚠', fill: 'rgba(255,209,102,0.18)', stroke: R.AMBER, color: R.AMBER });
      const k = ioe(seg01(u, 1.3, 1.9)); if (k > 0) bossImg(c, R, 'elder-turtle', { t: u, y: 290, w: 420 * k + 1, alpha: k });
      if (u < 1.3) { R.emo(c, '⏰', w / 2, 300, 200 + Math.sin(u * 20) * 6); R.text(c, '59:00', w / 2, 460, { size: 76, weight: 900, color: R.WHITE }); }
      const act = Math.floor((u - 1.7) / 0.18); ALL.forEach((b, i) => { const x = 105 + i * 125, on = u > 1.7 && act % 7 === i && u < 2.8 || (u >= 2.8 && i === 0); c.save(); c.globalAlpha = on ? 1 : 0.45; const im = R.boss(b); if (im.complete && im.naturalWidth) { c.drawImage(im, x - 52, 540 - 22 * (on ? 1 : 0), 104, 122); } if (on) { c.strokeStyle = R.AMBER; c.lineWidth = 5; c.beginPath(); c.roundRect(x - 56, 538 - 22, 112, 134, 18); c.stroke(); } c.restore(); });
      if (u > 2.8) note(c, R, '종류가 돌아가며 나와요', w / 2, 480, { size: 44, color: R.AMBER, alpha: seg01(u, 2.8, 3.1) });
    });
    segment(ctx, R, t, 4.8, 8.0, { icon: '💥', text: '몸 접촉 = 공격' }, (c, R, u, w) => {
      const hits = [1.0, 1.8, 2.6], hp = 1 - 0.18 * hits.filter((h) => u > h).length, lastHit = hits.filter((h) => u > h).pop();
      const sh = lastHit && u - lastHit < 0.25 ? 6 : 0;
      bossImg(c, R, 'elder-turtle', { t: u, y: 250, w: 420, shake: sh, tint: lastHit && u - lastHit < 0.15 ? 'rgba(255,255,255,0.5)' : null });
      R.pill(c, '보스 체력', 150, 40, { size: 30, fill: 'rgba(0,0,0,0.35)', stroke: null, color: R.WHITE, padX: 22 }); hpbar(c, 270, 27, 640, hp, false);
      hits.forEach((h0) => { const a = seg01(u, h0 - 0.4, h0), b = seg01(u, h0, h0 + 0.35); const k = u < h0 ? a : 1 - b; const x = 480, y = 610 - (610 - 400) * (u < h0 ? a : 1) + (u < h0 ? 0 : (610 - 400) * b); if (u > h0 - 0.4 && u < h0 + 0.35) me(c, R, x, y); });
      if (u <= 0.6) me(c, R, 480, 610);
      hits.forEach((h0) => { if (u > h0 && u < h0 + 0.9) { const q = seg01(u, h0, h0 + 0.9); R.text(c, '− 내 유행도', h0 === 1.8 ? 770 : 200, 330 - 70 * q, { size: 46, weight: 900, color: R.AMBER, stroke: 'rgba(0,0,0,.7)', alpha: 1 - q * 0.5 }); R.emo(c, '💥', 480, 400, 80 * (1 - q)); } });
    });
    segment(ctx, R, t, 8.0, 11.0, { icon: '⌛', text: '제한 10분 · 분노' }, (c, R, u, w) => {
      const hp = Math.max(0.12, 1 - 0.32 * u), rage = hp <= 0.45, time = Math.max(0.15, 1 - 0.3 * u);
      bossImg(c, R, 'elder-turtle', { t: u, y: 260, w: 420, tint: rage ? 'rgba(255,40,40,0.28)' : null, shake: rage ? 3 : 0 });
      if (rage) { R.emo(c, '🔥', 220, 200, 90 + Math.sin(u * 14) * 8); R.emo(c, '🔥', 740, 200, 90 + Math.cos(u * 14) * 8); R.pill(c, '분노! 더 강해져요', w / 2, 600, { size: 46, fill: 'rgba(255,80,80,0.2)', stroke: R.RED, color: R.RED, alpha: seg01(u, 1.5, 1.8) }); }
      R.pill(c, '보스 체력', 150, 40, { size: 30, fill: 'rgba(0,0,0,0.35)', stroke: null, color: R.WHITE, padX: 22 }); hpbar(c, 270, 27, 640, hp, rage);
      c.save(); c.translate(120, 560); c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 16; c.beginPath(); c.arc(0, 0, 54, 0, 7); c.stroke(); c.strokeStyle = rage ? R.RED : R.MINT; c.beginPath(); c.arc(0, 0, 54, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * time); c.stroke(); c.restore();
      R.emo(c, '⌛', 120, 560, 56); R.text(c, '제한 10분', 120, 640, { size: 34, weight: 900, color: R.WHITE });
      if (u > 2.6) R.emo(c, '🎁', 480, 330, 150 * ioe(seg01(u, 2.6, 2.95)));
    });
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 보스 규칙 한눈에', rows: [
    { icon: '⏰', name: '출현', val: '정각 · 1분 전 알림' },
    { icon: '💥', name: '공격', val: '내 유행도만큼' },
    { icon: '⌛', name: '제한', val: '10분 · 분노' },
  ] },
  cues: [[0.05, 'roar', 0.8], [1.8, 'tick', 0.6], [2.1, 'pop', 0.8], [2.9, 'roar', 0.5], [5.8, 'hit', 0.8], [6.6, 'hit', 0.8], [7.4, 'hit', 0.8], [9.2, 'roar', 0.6], [10.65, 'coin', 0.9], [11.1, 'ding', 0.8]],
};
