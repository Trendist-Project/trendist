// #30 심해 문어(보스) 패턴 3종 — 2026-12-20. 훅 → 3박자(촉수 휘두르기·먹물·빨판 끌기) → 저장용 정리 카드 → 짧은 마무리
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
  file: '2026-12-20-심해문어', duration: 15.0, bosses: ['deep-octopus'],
  emojis: ['🐙', '🦑', '🖤', '🌀', '✨', '💥', '🛡', '💤', '✅'],
  hook: { lines: ['시야가 어두워지고', '*몸이 끌려온다면?'], emoji: '🐙', size: 84 },
  badge: { icon: '🐙', name: '심해 문어 패턴 3종', sub: '휘두르고 · 먹물 · 끌어당긴다' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*촉수 휘두르기', '붉은 부채꼴 밖으로'],
    [4.9, 7.9, '*먹물', '장판 밖으로, 또는 정화로'],
    [8.1, 10.9, '*빨판 끌기', '세이프존이면 안 끌려요'],
  ],
  stage(ctx, t, R) {
    hero(ctx, R, 'deep-octopus', t);
    segment(ctx, R, t, 1.6, 4.8, { icon: '🦑', text: '촉수 휘두르기' }, (c, R, u) => {
      bossImg(c, R, 'deep-octopus', { t: u });
      const oy = BY + 60, hw = (10 * Math.PI) / 180, ang = [30, 70, 110, 150].map((d) => (d * Math.PI) / 180);
      const al = u < 0.3 ? seg01(u, 0, 0.3) : u < 1.5 ? 0.55 + 0.45 * blink(u) : u < 1.9 ? 1 : cl(1 - (u - 1.9) / 0.5);
      if (u < 2.4) ang.forEach((a) => { fan(c, BX, oy, 520, a - hw, a + hw, al); if (u >= 1.5 && u < 1.9) fan(c, BX, oy, 520, a - hw, a + hw, 0.6, '255,255,255'); });
      const k = ioe(seg01(u, 0.7, 1.4)), px = 603 + (480 - 603) * k, py = 598 + (620 - 598) * k;
      me(c, R, px, py);
      if (u > 1.9) { const a = seg01(u, 1.9, 2.2); R.emo(c, '✅', px, py - 78, 64 * a); note(c, R, '촉수 사이는 안전', px, py - 140, { size: 42, alpha: a }); }
    });
    segment(ctx, R, t, 4.8, 8.0, { icon: '🖤', text: '먹물' }, (c, R, u, w, h) => {
      bossImg(c, R, 'deep-octopus', { t: u });
      const P = [{ x: 200, y: 560, r: 100 }, { x: 740, y: 570, r: 120 }, { x: 480, y: 520, r: 78 }];
      P.forEach((p, i) => { // 먹물 덩어리가 날아가 장판이 된다
        const lt = 0.45 + 0.15 * i, fly = seg01(u, 0.15 + 0.1 * i, lt);
        if (fly > 0 && fly < 1) { const x = BX + (p.x - BX) * fly, y = BY + 120 + (p.y - BY - 120) * fly - Math.sin(fly * Math.PI) * 120; c.fillStyle = '#3a1d5c'; c.beginPath(); c.arc(x, y, 22, 0, 7); c.fill(); }
        const rr = p.r * ioe(seg01(u, lt, lt + 0.35)); if (rr > 1) { const g = c.createRadialGradient(p.x, p.y, 4, p.x, p.y, rr); g.addColorStop(0, 'rgba(70,30,110,0.95)'); g.addColorStop(0.7, 'rgba(50,20,90,0.8)'); g.addColorStop(1, 'rgba(50,20,90,0.35)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, rr, 0, 7); c.fill(); c.strokeStyle = 'rgba(190,140,255,0.7)'; c.lineWidth = 4; c.stroke(); }
      });
      const e1 = ioe(seg01(u, 0.9, 1.4)), e2 = ioe(seg01(u, 2.45, 3.0));
      let px = 380 + (230 - 380) * e1, py = 600 + (575 - 600) * e1; px += (380 - 230) * e2; py += (610 - 575) * e2;
      const dark = u < 1.4 ? 0 : u < 2.2 ? seg01(u, 1.4, 1.7) : 1 - seg01(u, 2.2, 2.6);
      me(c, R, px, py);
      if (dark > 0) { c.save(); c.globalAlpha = dark * 0.88; c.fillStyle = '#05050d'; c.beginPath(); c.rect(0, 0, w, h); c.arc(px, py, 120, 0, Math.PI * 2, true); c.fill('evenodd'); c.restore(); me(c, R, px, py); R.pill(c, '암흑!', w / 2, 40, { size: 46, icon: '🖤', fill: 'rgba(120,70,200,0.35)', stroke: '#c9a6ff', color: '#e6d4ff', alpha: dark }); }
      if (u > 2.2) { const k = seg01(u, 2.2, 2.9); c.save(); c.globalAlpha = 1 - k; c.strokeStyle = '#bff3ff'; c.lineWidth = 10; c.beginPath(); c.arc(px, py, 60 + 160 * k, 0, 7); c.stroke(); c.restore(); R.emo(c, '✨', px, py - 84, 70 * (1 - 0.3 * k)); note(c, R, '정화로 해제!', px, py - 150, { size: 42, alpha: seg01(u, 2.3, 2.6) }); }
    });
    segment(ctx, R, t, 8.0, 11.0, { icon: '🌀', text: '빨판 끌기' }, (c, R, u, w, h) => {
      const sz = { x: 380, y: 500, w: 200, h: 130 }; c.fillStyle = 'rgba(80,150,255,0.25)'; c.strokeStyle = 'rgba(120,180,255,0.9)'; c.lineWidth = 5; c.beginPath(); c.roundRect(sz.x, sz.y, sz.w, sz.h, 18); c.fill(); c.stroke();
      R.emo(c, '🛡', 480, 470, 52);
      const sq = u < 0.9 ? 1 - 0.1 * seg01(u, 0.2, 0.9) : 0.9, stun = u > 1.9;
      bossImg(c, R, 'deep-octopus', { t: u, scale: sq, tint: stun ? 'rgba(20,20,60,0.35)' : null });
      const pull = ioe(seg01(u, 0.9, 1.8)), A = [[140, 590, BX - 80, BY + 250], [840, 570, BX + 80, BY + 250]];
      A.forEach(([x0, y0, x1, y1]) => { const x = x0 + (x1 - x0) * pull, y = y0 + (y1 - y0) * pull; if (u > 0.85 && u < 1.9) { c.strokeStyle = `rgba(255,150,200,${0.7 * Math.sin(Math.PI * seg01(u, 0.85, 1.9))})`; c.lineWidth = 8; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke(); c.setLineDash([]); } me(c, R, x, y, { me: false }); if (u > 1.8 && u < 2.6) R.emo(c, '💥', x, y - 50, 64 * seg01(u, 1.8, 2.0)); });
      me(c, R, 480, 565);
      if (stun) { R.emo(c, '💤', BX + 150, BY - 70 + Math.sin(u * 4) * 6, 90); R.pill(c, '끌기 뒤 경직 = 같이 칠 기회!', w / 2, 40, { size: 38, fill: 'rgba(255,209,102,0.16)', stroke: R.AMBER, color: R.AMBER, alpha: seg01(u, 1.9, 2.2) }); }
    });
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 심해 문어 한눈에', rows: [
    { icon: '🦑', name: '촉수 휘두르기', val: '빈 호로' },
    { icon: '🖤', name: '먹물', val: '밖으로 · 정화' },
    { icon: '🌀', name: '빨판 끌기', val: '세이프존' },
  ] },
  cues: [[0.05, 'roar', 0.8], [1.6, 'whoosh', 0.5], [3.1, 'whoosh', 0.9], [3.3, 'hit', 0.4], [5.25, 'splash', 0.7], [5.45, 'splash', 0.6], [5.65, 'splash', 0.6], [6.3, 'swirl', 0.6], [7.0, 'heal', 0.8], [8.9, 'whoosh', 0.8], [9.9, 'hit', 0.8], [10.0, 'hit', 0.6], [11.1, 'ding', 0.8]],
};
