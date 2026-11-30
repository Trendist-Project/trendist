// #39 죽음과 리스폰·회복 — 2026-12-29. 양식: 훅 → 3박자(쓰러짐·리스폰·회복) → 저장용 정리 카드 → 짧은 마무리
(() => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const KW = ['맥주', '치킨', '라면', '커피'];
  function bar(c, x, y, w, h, frac, col, label) {
    c.save(); c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.roundRect(x - w / 2, y, w, h, h / 2); c.fill();
    if (frac > 0.005) { c.fillStyle = col; c.beginPath(); c.roundRect(x - w / 2, y, Math.max(h, w * frac), h, h / 2); c.fill(); }
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.roundRect(x - w / 2, y, w, h, h / 2); c.stroke();
    if (label) { c.font = '900 24px "Noto Sans KR"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(label, x, y + h / 2 + 1); }
    c.restore();
  }
  window.REEL = {
    file: '2026-12-29-죽음과리스폰', duration: 15.0,
    emojis: ['💀', '🔄', '➕', '🛡', '🔥'],
    hook: { lines: ['체력이 0%!', '*쓰러지면?'], emoji: '💀' },
    badge: { icon: '🔄', name: '죽음과 리스폰', sub: '쓰러지고 · 되살아나고 · 회복한다' },
    beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
    caps: [
      [1.7, 4.7, '*쓰러지면', '키워드 일부를 잃어요'],
      [4.9, 7.9, '*리스폰', '가운데 세이프존에서 시작해요'],
      [8.1, 10.9, '*회복 스킬', '체력 50%를 한 번에 채워요'],
    ],
    stage(ctx, t, R) {
      const label = (t0, t1, icon, text) => { if (t < t0 || t >= t1) return false; ctx.save(); ctx.globalAlpha = R.fade(t, t0, t1, 0.25, 0.2); R.pill(ctx, text, R.W / 2, 600, { size: 38, icon, padX: 32, fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER }); ctx.restore(); return true; };
      const A = R.ARENA;
      // 1박자: 체력이 줄어 0%가 되면 키워드의 일부(기본 50%, 최소 1개)를 잃는다
      if (label(1.6, 4.8, '💀', '쓰러지면 · 키워드 일부 잃음')) {
        const u = t - 1.6; ctx.save(); ctx.globalAlpha = R.fade(t, 1.6, 4.8, 0.25, 0.2);
        R.arena(ctx, A, (c, w, h) => {
          const dead = u > 1.2, k = R.clamp((u - 1.2) / 0.4);
          // 키워드 칸(예시 단어): 반이 날아간다
          KW.forEach((kw, i) => {
            const x = 150 + i * 205, lost = i < 2 && dead, off = lost ? seg(u, 1.2, 2.0) : 0;
            c.save(); c.globalAlpha = 1 - off; c.translate(0, -off * 70);
            R.pill(c, kw, x, 74, { size: 32, icon: '🔥', padX: 22, fill: 'rgba(255,170,60,0.16)', stroke: '#ffae42', color: '#ffd9a0' }); c.restore();
            if (lost) R.text(c, '−1', x + 6, 74 - off * 70 - 40, { size: 34, weight: 900, color: R.RED, alpha: 1 - off });
          });
          const hp = u < 0.3 ? 1 : Math.max(0, 1 - (u - 0.3) / 0.9);
          const shake = u > 1.15 && u < 1.4 ? Math.sin(u * 90) * 8 : 0;
          c.save(); c.globalAlpha = dead ? 1 - 0.65 * k : 1; R.L.orb(c, w / 2 + shake, 340, 96, { level: 7, me: true }); c.restore();
          bar(c, w / 2, 190, 340, 30, hp, hp > 0.35 ? '#e5484d' : '#ff5a5a', `HP ${Math.round(hp * 100)}%`);
          if (dead) { R.emo(c, '💀', w / 2 + 210, 340 - 10 * k, 120 * k); R.text(c, '키워드 일부 잃음 (기본 50%)', w / 2, 520, { size: 36, weight: 900, color: R.RED, alpha: k }); }
        });
        ctx.restore();
      }
      // 2박자: 가운데 세이프존에서 체력이 가득 찬 채 리스폰, 잠깐 무적
      if (label(4.8, 8.0, '🔄', '리스폰 · 세이프존 · 체력 가득')) {
        const u = t - 4.8; ctx.save(); ctx.globalAlpha = R.fade(t, 4.8, 8.0, 0.25, 0.2);
        R.arena(ctx, A, (c, w, h) => {
          const zw = 380; c.fillStyle = 'rgba(79,140,255,0.16)'; c.fillRect(w / 2 - zw / 2, h / 2 - zw / 2, zw, zw); c.lineWidth = 5; c.strokeStyle = '#4f8cff'; c.strokeRect(w / 2 - zw / 2, h / 2 - zw / 2, zw, zw);
          R.text(c, '세이프존', w / 2, h / 2 - zw / 2 + 28, { size: 28, weight: 900, color: '#8fb4ff' });
          const k = R.easeOut((u - 0.3) / 0.5);
          if (k > 0) {
            c.save(); c.translate(w / 2, h / 2 + 20); c.scale(0.5 + 0.5 * k, 0.5 + 0.5 * k); c.globalAlpha = k; c.translate(-w / 2, -(h / 2 + 20));
            R.L.orb(c, w / 2, h / 2 + 20, 96, { level: 7, me: true });
            if (u < 2.8) { c.globalAlpha *= 0.9; R.G.paintInvincible(c, w / 2, h / 2 + 20, 110, performance.now(), 1); }
            c.restore();
            bar(c, w / 2, h / 2 - 122, 340, 30, R.clamp((u - 0.5) / 0.6), '#4ad66d', `HP ${Math.round(R.clamp((u - 0.5) / 0.6) * 100)}%`);
          }
        });
        R.pill(ctx, '레벨 · 경험치 · 칭호 · 꾸미기는 그대로', R.W / 2, 1262, { size: 32, padX: 28, fill: 'rgba(255,255,255,0.06)', stroke: 'rgba(255,255,255,0.25)', color: '#dbe7ff', weight: 700, alpha: R.fade(t, 5.6, 8.0, 0.4, 0.2) });
        ctx.restore();
      }
      // 3박자: 회복 스킬은 최대 체력의 50%를 한 번에 채운다(Lv.31, 쿨타임 60초)
      if (label(8.0, 11.0, '➕', '회복 · Lv.31 · 쿨타임 60초')) {
        const u = t - 8.0; ctx.save(); ctx.globalAlpha = R.fade(t, 8.0, 11.0, 0.25, 0.2);
        R.arena(ctx, A, (c, w, h) => {
          const hp = 0.25 + 0.5 * R.easeOut((u - 0.6) / 0.7);
          R.L.orb(c, w / 2, 340, 96, { level: 7, me: true });
          bar(c, w / 2, 190, 340, 30, hp, '#4ad66d', `HP ${Math.round(hp * 100)}%`);
          if (u > 0.5) {
            const f = R.clamp((u - 0.5) / 1.4);
            for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, r = 130 + f * 60; R.emo(c, '➕', w / 2 + Math.cos(a) * r, 340 + Math.sin(a) * r - f * 40, 44 * (1 - f * 0.6)); }
            R.text(c, '+50%', w / 2, 520, { size: 72, weight: 900, color: '#4ad66d', alpha: R.clamp((u - 0.6) / 0.3) * (1 - 0.3 * f) });
          }
        });
        ctx.restore();
      }
    },
    info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
      { icon: '💀', name: '쓰러지면', val: '키워드 일부 잃음' },
      { icon: '🔄', name: '리스폰', val: '세이프존 · 체력 가득' },
      { icon: '➕', name: '회복', val: 'Lv.31 · 60초', hot: true },
    ] },
    cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.6], [2.8, 'hit', 0.9], [3.0, 'lock', 0.8], [3.3, 'pop', 0.7], [3.5, 'pop', 0.7], [5.1, 'levelup', 0.7], [5.4, 'shield', 0.7], [8.6, 'heal', 0.9], [9.5, 'heal', 0.7], [11.1, 'ding', 0.8]],
  };
})();
