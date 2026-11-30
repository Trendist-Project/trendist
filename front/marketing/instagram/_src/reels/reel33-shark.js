// #33 대형 상어(보스) 패턴 3종 — 2026-12-23. 훅 → 3박자(사냥 돌진·급습·꼬리 치기) → 저장용 정리 카드 → 짧은 마무리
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

window.REEL = {
  file: '2026-12-23-대형상어', duration: 15.0, bosses: ['great-shark'],
  emojis: ['🦈', '🎯', '🌊', '🐟', '💥', '💤', '✅', '❌'],
  hook: { lines: ['체력이 낮은데', '*상어가 노린다면?'], emoji: '🦈', size: 84 },
  badge: { icon: '🦈', name: '대형 상어 패턴 3종', sub: '붉은 길 · 점선 원 · 뒤쪽 반원' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*사냥 돌진', '붉은 길 밖으로 비켜요'],
    [4.9, 7.9, '*급습', '점선 원 밖으로 나가요'],
    [8.1, 10.9, '*꼬리 치기', '뒤쪽 반원은 위험해요'],
  ],
  stage(ctx, t, R) {
    hero(ctx, R, 'great-shark', t);
    const hpBar = (c, x, y, k) => { c.fillStyle = 'rgba(0,0,0,0.55)'; c.beginPath(); c.roundRect(x - 40, y, 80, 12, 6); c.fill(); c.fillStyle = '#ff5a5a'; c.beginPath(); c.roundRect(x - 40, y, 80 * k, 12, 6); c.fill(); };
    segment(ctx, R, t, 1.6, 4.8, { icon: '🎯', text: '사냥 돌진' }, (c, R, u) => {
      const k = ioe(seg01(u, 0.9, 1.5)), px = 480 + (170 - 480) * k, py = 590, ax = 480, ay = 590; // 표적이 처음 서 있던 자리로 붉은 길이 이어진다
      const al = u < 0.3 ? seg01(u, 0, 0.3) : u < 2.7 ? 0.55 + 0.45 * blink(u, 4) : cl(1 - (u - 2.7) / 0.4);
      if (u < 3.1) bar(c, BX, BY + 80, ax, ay, 80, al);
      const dashes = [1.55, 1.95, 2.35]; let sy = BY;
      dashes.forEach((d0) => { const q = seg01(u, d0, d0 + 0.4); if (q > 0 && q < 1) sy = BY + (ay - BY - 40) * Math.sin(q * Math.PI); });
      bossImg(c, R, 'great-shark', { t: u, y: sy, scale: 0.9 });
      me(c, R, px, py); hpBar(c, px, py - 62, 0.22);
      me(c, R, 820, 560, { me: false, r: 32 });
      if (u > 2.6) { R.emo(c, '✅', px, py - 94, 60 * seg01(u, 2.6, 2.9)); note(c, R, '길 밖은 안전', px, py - 154, { size: 40, alpha: seg01(u, 2.6, 2.9) }); }
      if (u < 1.5) note(c, R, '체력이 가장 낮은 사람이 표적!', 480, 40, { size: 38, color: R.RED, alpha: seg01(u, 0.2, 0.5) });
    });
    segment(ctx, R, t, 4.8, 8.0, { icon: '🌊', text: '급습' }, (c, R, u) => {
      const tx = 300, ty = 560, k = ioe(seg01(u, 1.0, 1.7)), px = tx + (580 - tx) * k, py = ty + (610 - ty) * k;
      const circ = u > 0.7 && u < 2.3;
      if (u < 0.7) { const fx = 240 + 500 * ((u / 0.7) % 1); c.fillStyle = '#7f8fa6'; c.beginPath(); c.moveTo(fx, 300); c.lineTo(fx - 22, 330); c.lineTo(fx + 30, 330); c.closePath(); c.fill(); }
      if (circ) disc(c, tx, ty, 130, 0.55 + 0.45 * blink(u, 5), { dash: true });
      const leap = seg01(u, 2.0, 2.3), bite = u >= 2.0;
      if (bite) bossImg(c, R, 'great-shark', { x: tx, y: ty - 40, w: 300 * (0.5 + 0.5 * leap), t: u, alpha: leap });
      me(c, R, px, py);
      if (u > 2.3) { R.emo(c, '💤', tx + 90, ty - 130 + Math.sin(u * 4) * 6, 80); note(c, R, '문 뒤엔 무방비!', 480, 40, { size: 46, color: R.AMBER, alpha: seg01(u, 2.3, 2.6) });
        [[760, 600], [620, 520]].forEach(([x0, y0], i) => { const q = ioe(seg01(u, 2.4 + i * 0.15, 3.0)), x = x0 + (tx + 80 - x0) * q, y = y0 + (ty - y0) * q; me(c, R, x, y, { me: false, r: 30 }); if (q > 0.95) R.emo(c, '💥', x, y - 40, 50); }); }
      else if (u > 1.7) note(c, R, '원 밖은 안전', px, py - 72, { size: 40, alpha: seg01(u, 1.7, 2.0) });
    });
    segment(ctx, R, t, 8.0, 11.0, { icon: '🐟', text: '꼬리 치기' }, (c, R, u, w) => {
      const cx = 430, cy = 330, al = u < 0.3 ? seg01(u, 0, 0.3) : u < 1.8 ? 0.55 + 0.45 * blink(u, 4) : u < 2.1 ? 1 : 0.6;
      fan(c, cx, cy, 320, -Math.PI / 2, Math.PI / 2, al);
      bossImg(c, R, 'great-shark', { x: cx, y: cy, w: 360, t: u });
      note(c, R, '뒤쪽', cx + 230, cy - 70, { size: 44, color: R.RED, alpha: 0.9 });
      note(c, R, '앞 · 옆', 110, cy - 90, { size: 44, color: R.MINT, alpha: 0.9 });
      me(c, R, 770, 400, { me: false, r: 32 }); R.emo(c, '❌', 770, 340, 56 * seg01(u, 1.4, 1.7));
      const k = ioe(seg01(u, 0.5, 1.2)), px = 140 + 160 * (1 - k) * 0 + (230 - 140) * k, py = 560 + (400 - 560) * k;
      me(c, R, px, py);
      if (u > 1.5 && u < 2.6) R.emo(c, '💥', px + 70, py - 10, 56 * seg01(u, 1.5, 1.7));
      if (u > 1.9) { R.emo(c, '✅', px, py - 70, 56 * seg01(u, 1.9, 2.2)); }
      if (u > 2.1) { c.fillStyle = 'rgba(255,90,90,0.0)'; }
    });
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 대형 상어 한눈에', rows: [
    { icon: '🎯', name: '사냥 돌진', val: '붉은 길 밖' },
    { icon: '🌊', name: '급습', val: '점선 원 밖' },
    { icon: '🐟', name: '꼬리 치기', val: '앞 · 옆에서' },
  ] },
  cues: [[0.05, 'roar', 0.8], [1.6, 'whoosh', 0.4], [3.15, 'whoosh', 0.9], [3.55, 'whoosh', 0.9], [3.95, 'whoosh', 0.9], [5.5, 'tick', 0.5], [6.8, 'splash', 0.9], [7.2, 'hit', 0.6], [8.7, 'tick', 0.5], [9.7, 'hit', 0.8], [11.1, 'ding', 0.8]],
};
