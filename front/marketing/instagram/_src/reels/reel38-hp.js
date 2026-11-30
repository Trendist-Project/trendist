// #38 체력(HP)과 피해량 — 2026-12-28. 부딪힘(300 vs 100) → 피해 공식 → 불꽃은 공격력 ×5(기본값), 체력 0%면 죽음
window.REEL = {
  file: '2026-12-28-체력과피해',
  duration: 15.0,
  emojis: ['❤️', '💥', '🔥', '☠️', '💯', '🧮'],
  hook: { lines: ['부딪히면 체력이', '*얼마나 깎일까?'], emoji: '❤️' },
  badge: { icon: '❤️', name: '체력(HP)과 피해량', sub: '공식 한 줄로 끝' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*유행도 300 vs 100', '100 쪽이 75% 깎여요'],
    [4.9, 7.9, '*피해(%) 공식', '두 피해의 합은 늘 100%'],
    [8.1, 10.9, '*불꽃이면 공격력 ×5', '체력 0%면 죽어요(기본값)'],
  ],
  stage(ctx, t, R) {
    const lerp = R.lerp, clamp = R.clamp, ease = R.easeInOut, easeOut = R.easeOut;
    const seg = (t0, t1, fn) => { if (t < t0 || t >= t1) return; ctx.save(); ctx.globalAlpha = R.fade(t, t0, t1, 0.25, 0.2); fn(t - t0); ctx.restore(); };
    const hp = (c, x, y, w, k, label, col) => { // 남은 체력 k(0~1)
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.beginPath(); c.roundRect(x, y, w, 44, 22); c.fill();
      const f = Math.max(0, k); if (f > 0.005) { const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, col); g.addColorStop(1, col); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, Math.max(44, w * f), 44, 22); c.fill(); }
      c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.roundRect(x, y, w, 44, 22); c.stroke();
      R.text(c, label, x + w / 2, y + 24, { size: 30, weight: 900, color: '#fff', stroke: 'rgba(0,0,0,.5)' });
    };
    // 1) 300 vs 100 충돌 → 체력 막대: 100 쪽 75% 깎임, 300 쪽 25% 깎임
    seg(1.6, 4.8, (u) => {
      R.arena(ctx, R.STAGE, (c, w, h) => {
        const hit = 0.9, k = clamp(u / hit), bounce = easeOut((u - hit) / 0.5);
        const ax = u < hit ? lerp(120, 330, k) : lerp(330, 240, bounce), bx = u < hit ? lerp(800, 600, k) : lerp(600, 690, bounce);
        const drop = ease((u - 1.1) / 1.0), aRemain = 1 - 0.25 * drop, bRemain = 1 - 0.75 * drop;
        hp(c, 60, 150, 360, aRemain, `${Math.round(aRemain * 100)}%`, '#3fb68b'); hp(c, 500, 150, 360, bRemain, `${Math.round(bRemain * 100)}%`, '#ff7a7a');
        R.L.orb(c, ax, 450, 112, { level: 10, me: true, name: '유행도 300', nameSize: 40 });
        R.L.orb(c, bx, 450, 80, { level: 6, bg: '#4f7fd8', name: '유행도 100', nameSize: 40 });
        if (u > hit && u < hit + 0.5) R.emo(c, '💥', (ax + bx) / 2, 440, 150 * (1 - (u - hit) / 0.9));
        if (u > 1.3) { const a = clamp((u - 1.3) / 0.4); c.save(); c.globalAlpha = a; R.text(c, '-25%', 240, 100, { size: 52, weight: 900, color: R.AMBER }); R.text(c, '-75%', 680, 100, { size: 52, weight: 900, color: R.RED }); c.restore(); }
      });
    });
    // 2) 공식 칠판
    seg(4.8, 8.0, (u) => {
      const x = 80, y = 570, w = 920, h = 690; R.panel(ctx, x, y, w, h, { r: 40, fill: 'rgba(14,24,40,0.96)', stroke: 'rgba(126,224,184,0.4)', lw: 3 });
      const a = (t0) => clamp((u - t0) / 0.35);
      const row = (t0, str, yy, o) => { ctx.save(); ctx.globalAlpha *= a(t0); ctx.translate(0, (1 - a(t0)) * 24); R.text(ctx, str, 540, yy, o); ctx.restore(); };
      row(0.1, '피해(%) = 100 × 공격력', 650, { size: 50, weight: 900, color: R.MINT });
      row(0.5, '÷ (공격력 + 맞는 사람의 유행도)', 725, { size: 44, weight: 900, color: R.MINT });
      row(1.1, '100 쪽이 맞을 때', 830, { size: 34, weight: 700, color: R.MUTED });
      row(1.1, '100 × 300 ÷ (300 + 100) = 75', 890, { size: 52, weight: 900 });
      row(1.7, '300 쪽이 맞을 때', 985, { size: 34, weight: 700, color: R.MUTED });
      row(1.7, '100 × 100 ÷ (100 + 300) = 25', 1045, { size: 52, weight: 900 });
      if (u > 2.4) { const k = easeOut((u - 2.4) / 0.4); ctx.save(); ctx.globalAlpha *= k; R.pill(ctx, '75 + 25 = 100%', 540, 1170, { size: 54, icon: '💯', fill: 'rgba(255,209,102,0.14)', stroke: R.AMBER, color: R.AMBER, padX: 40 }); ctx.restore(); }
    });
    // 3) 불꽃: 공격력 ×5(기본값) → 체력이 0%가 되면 죽음
    seg(8.0, 11.0, (u) => {
      R.arena(ctx, R.STAGE, (c, w, h) => {
        const hitT = 1.0, k = clamp(u / hitT), ax = u < hitT ? lerp(150, 330, k) : lerp(330, 270, easeOut((u - hitT) / 0.4));
        const drop = ease((u - 1.1) / 0.9), remain = 1 - drop, dead = u > 2.1;
        R.pill(c, '공격력 ×5 (기본값)', 460, 90, { size: 44, icon: '🔥', fill: 'rgba(255,124,90,0.16)', stroke: '#ff9d5c', color: '#ff9d5c', padX: 36 });
        hp(c, 540, 170, 320, remain, `${Math.round(remain * 100)}%`, '#ff7a7a');
        // 불꽃을 두른 원
        c.save(); for (let i = 0; i < 8; i++) { const ang = i / 8 * Math.PI * 2 + u * 2.2; R.emo(c, '🔥', ax + Math.cos(ang) * 96, 450 + Math.sin(ang) * 96, 54); } c.restore();
        R.L.orb(c, ax, 450, 80, { level: 10, me: true, name: '불꽃', nameSize: 36 });
        const bx = 690; c.save(); if (dead) c.globalAlpha = 0.55; R.L.orb(c, bx + (dead ? 0 : (u > hitT && u < 1.5 ? Math.sin(u * 40) * 8 : 0)), 450, 80, { level: 6, bg: '#4f7fd8', name: '상대', nameSize: 36 }); c.restore();
        if (u > hitT && u < hitT + 0.5) R.emo(c, '💥', 520, 440, 140 * (1 - (u - hitT) / 0.8));
        if (dead) { R.emo(c, '☠️', bx, 330, 110); const a = clamp((u - 2.1) / 0.3); c.save(); c.globalAlpha = a; R.pill(c, '체력 0% = 죽어요', 460, 670, { size: 46, fill: 'rgba(255,122,122,0.14)', stroke: R.RED, color: R.RED, padX: 40 }); c.restore(); }
      });
    });
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '💥', name: '300 ↔ 100', val: '25% · 75%' },
    { icon: '💯', name: '두 피해의 합', val: '늘 100%' },
    { icon: '🔥', name: '불꽃', val: '공격력 ×5(기본값)' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.6], [2.5, 'hit', 1.0], [3.4, 'tick', 0.7], [5.2, 'tick', 0.6], [6.0, 'tick', 0.6], [6.7, 'tick', 0.6], [7.4, 'ding', 0.8], [9.0, 'hit', 1.0], [9.2, 'zapbig', 0.6], [10.1, 'lock', 0.8], [11.1, 'ding', 0.8]],
};
