// #41 연말 총정리 — 2026-12-31. 훅 → 3박자(스킬 23종·보스 7종·합성) → 저장용 정리 카드 → 짧은 마무리
(() => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const SK = ['⚡', '🛡', '🪝', '🧊', '👻', '🌀', '✨', '🕶️', '☠️', '💥', '🔥', '🧲'];
  const BOSS = ['elder-turtle', 'moon-rabbit', 'deep-octopus', 'electric-eel', 'puffer-king', 'great-shark', 'great-whale'];
  // 반짝이: 위치는 고정 값, 깜빡임만 시간에 따라(프레임마다 같은 모양)
  const STARS = [[140, 640, 1.0], [930, 700, 2.1], [200, 1180, 3.3], [900, 1130, 0.7], [520, 580, 1.8], [100, 930, 2.7], [980, 900, 1.2]];
  function sparkle(ctx, x, y, s, a) {
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.fillStyle = '#ffe9a3'; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.22 : s; const ang = (Math.PI / 4) * i; ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  window.REEL = {
    file: '2026-12-31-올해의추가', duration: 15.0,
    emojis: ['🎉', '🎆', '⚔️', '👑', '🔗', '⭐', '✨', ...SK],
    bosses: BOSS,
    hook: { lines: ['올해, 이만큼', '*달라졌어요!'], emoji: '🎉' },
    badge: { icon: '🎆', name: '올해의 추가', sub: '스킬 · 보스 · 합성' },
    beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
    caps: [
      [1.7, 4.7, '*스킬 23종', '이만큼 늘었어요'],
      [4.9, 7.9, '*보스 7종', '함께 잡으면 보상을 받아요'],
      [8.1, 10.9, '*키워드 합성', '★ 등급을 키워 봐요'],
    ],
    stage(ctx, t, R) {
      const W = R.W;
      if (t > 1.5 && t < 11.0) STARS.forEach(([x, y, ph]) => sparkle(ctx, x, y, 22 + 10 * Math.sin(t * 3 + ph), 0.35 + 0.35 * Math.sin(t * 2.2 + ph)));
      const label = (t0, t1, icon, text) => { if (t < t0 || t >= t1) return null; const a = R.fade(t, t0, t1, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a; R.pill(ctx, text, W / 2, 600, { size: 38, icon, padX: 32, fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER }); ctx.restore(); return a; };
      // 1박자: 스킬 23종(숫자가 올라가고 스킬 이모지가 차례로 나타남)
      let a = label(1.6, 4.8, '⚔️', '스킬');
      if (a != null) {
        const u = t - 1.6, n = Math.round(23 * R.easeOut(u / 1.3)); ctx.save(); ctx.globalAlpha = a;
        R.text(ctx, `${n}종`, W / 2, 830, { size: 280, weight: 900, color: R.MINT, stroke: 'rgba(0,0,0,.5)' });
        SK.forEach((e, i) => { const k = R.easeOut((u - 0.4 - i * 0.09) / 0.3); if (k > 0) R.emo(ctx, e, 200 + (i % 6) * 136, 1040 + Math.floor(i / 6) * 130, 96 * k); });
        ctx.restore();
      }
      // 2박자: 보스 7종이 돌아가며 나온다
      a = label(4.8, 8.0, '👑', '보스');
      if (a != null) {
        const u = t - 4.8; ctx.save(); ctx.globalAlpha = a;
        R.text(ctx, '7종', W / 2, 770, { size: 190, weight: 900, color: R.MINT, stroke: 'rgba(0,0,0,.5)' });
        BOSS.forEach((b, i) => {
          const k = R.easeOut((u - 0.25 - i * 0.18) / 0.35); if (k <= 0) return;
          const row = i < 4 ? 0 : 1, col = row === 0 ? i : i - 4, cnt = row === 0 ? 4 : 3;
          const x = W / 2 + (col - (cnt - 1) / 2) * 230, y = 1010 + row * 215, im = R.boss(b);
          if (im.complete && im.naturalWidth) { const h = 190 * k, w = h * (im.naturalWidth / im.naturalHeight); ctx.drawImage(im, x - w / 2, y - h / 2, w, h); }
        });
        ctx.restore();
      }
      if (t > 11.2 && t < 13.6) R.pill(ctx, '튜토리얼 · 새 가이드 · 모바일 개선', W / 2, 1150, { size: 36, icon: '🎉', padX: 30, fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER, alpha: R.fade(t, 11.2, 13.6, 0.4, 0.3) });
      // 3박자: 키워드 둘이 합쳐져 ★ 합성 키워드(예시 단어)
      a = label(8.0, 11.0, '🔗', '키워드 합성');
      if (a != null) {
        const u = t - 8.0, m = R.easeInOut((u - 0.5) / 0.9); ctx.save(); ctx.globalAlpha = a;
        const lx = 270 + 130 * m, rx = 810 - 130 * m;
        if (u < 1.5) { R.pill(ctx, '맥주', lx, 880, { size: 50, icon: '🔥', padX: 34, fill: 'rgba(255,170,60,0.16)', stroke: '#ffae42', color: '#ffd9a0' }); R.pill(ctx, '치킨', rx, 880, { size: 50, icon: '🔥', padX: 34, fill: 'rgba(255,170,60,0.16)', stroke: '#ffae42', color: '#ffd9a0' }); }
        if (u > 1.4) { const k = R.easeOut((u - 1.4) / 0.4); ctx.save(); ctx.translate(W / 2, 960); ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); ctx.globalAlpha = k; R.pill(ctx, '맥주치킨', 0, 0, { size: 62, icon: '⭐', padX: 44, fill: 'rgba(255,209,102,0.2)', stroke: R.AMBER, color: R.AMBER }); ctx.restore(); R.text(ctx, '★ 합성 키워드', W / 2, 1090, { size: 46, weight: 900, color: R.AMBER, alpha: k }); }
        R.text(ctx, '※ 예시 화면', W / 2, 1262, { size: 28, weight: 700, color: R.MUTED, alpha: 0.8 });
        ctx.restore();
      }
    },
    info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
      { icon: '⚔️', name: '스킬', val: '23종' },
      { icon: '👑', name: '보스', val: '7종 · 보상' },
      { icon: '🔗', name: '합성', val: '★ 등급', hot: true },
    ] },
    cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.6], [2.0, 'tick', 0.7], [2.2, 'tick', 0.7], [2.4, 'tick', 0.7], [2.6, 'tick', 0.7], [2.8, 'pop', 0.7], [3.3, 'pop', 0.6], [5.0, 'roar', 0.35], [5.3, 'pop', 0.6], [5.9, 'pop', 0.6], [6.5, 'pop', 0.6], [9.4, 'zap', 0.6], [9.8, 'coin', 0.9], [11.1, 'ding', 0.8]],
  };
})();
