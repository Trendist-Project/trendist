// #42 새해 첫걸음 — 2027-01-01. 훅 → 3박자(? 구슬·돌림판·24시간) → 저장용 정리 카드 → 짧은 마무리
(() => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const NUMS = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20]; // 돌림판 칸(가이드: 칸의 숫자만큼 활성 키워드)
  const COL = ['#ff7a90', '#ffb36b', '#ffd166', '#a8e063', '#5fd3c2', '#7dd3fc', '#8fa2ff', '#b9a8ff', '#f3a6d0', '#ff9d9d'];
  // 게임 안 ? 구슬(game/arena/orbs.ts paintOrb)과 같은 모양: 금색 구체, 흰 테두리, 갈색 ?, 금빛 광채
  function orbBall(c, x, y, r, a = 1) {
    c.save(); c.globalAlpha *= a;
    const glow = c.createRadialGradient(x, y, r * 0.4, x, y, r * 2.2); glow.addColorStop(0, 'rgba(255,209,102,0.55)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
    c.fillStyle = glow; c.beginPath(); c.arc(x, y, r * 2.2, 0, Math.PI * 2); c.fill();
    const body = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); body.addColorStop(0, '#fff3c4'); body.addColorStop(0.55, '#ffc84a'); body.addColorStop(1, '#e08a00');
    c.fillStyle = body; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.lineWidth = Math.max(3, r * 0.12); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.stroke();
    c.fillStyle = '#5a3200'; c.font = `800 ${Math.round(r * 1.25)}px "Noto Sans KR"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, y + r * 0.06); c.restore();
  }
  const chip = (R, c, txt, x, y, o = {}) => R.pill(c, txt, x, y, { size: 44, icon: '🔥', padX: 30, fill: 'rgba(255,170,60,0.16)', stroke: '#ffae42', color: '#ffd9a0', ...o });
  window.REEL = {
    file: '2027-01-01-새해첫걸음', duration: 15.0,
    emojis: ['🌅', '🎡', '🔥', '⏳', '✨', '❓'],
    hook: { lines: ['새해 첫날,', '*이렇게 시작해요'], emoji: '🌅' },
    badge: { icon: '🌅', name: '새해 첫걸음', sub: '구슬 · 돌림판 · 새 유행' },
    beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
    caps: [
      [1.7, 4.7, '*로그인 없이 시작', '? 구슬을 먹고 키워드 모아요'],
      [4.9, 7.9, '*레벨 10부터', '돌림판이 열려요'],
      [8.1, 10.9, '*기본 24시간 뒤', '키워드가 사라져요'],
    ],
    stage(ctx, t, R) {
      const W = R.W;
      const label = (t0, t1, icon, text) => { if (t < t0 || t >= t1) return null; const a = R.fade(t, t0, t1, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a; R.pill(ctx, text, W / 2, 600, { size: 38, icon, padX: 32, fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER }); ctx.restore(); return a; };
      // 1박자: 내 원이 ? 구슬을 먹으면 키워드가 생기고 원이 커진다
      let a = label(1.6, 4.8, '✨', '로그인 없이 시작');
      if (a != null) {
        const u = t - 1.6; ctx.save(); ctx.globalAlpha = a;
        R.arena(ctx, R.ARENA, (c, w, h) => {
          const mv = R.easeInOut((u - 0.3) / 1.2), eaten = u > 1.55, x = 180 + 330 * mv, grow = eaten ? 1 + 0.15 * R.easeOut((u - 1.55) / 0.4) : 1;
          if (!eaten) orbBall(c, 640, 300, 56, 1); else orbBall(c, 640, 300, 56 * (1 - R.easeOut((u - 1.55) / 0.3)), 1 - R.easeOut((u - 1.55) / 0.3));
          R.L.orb(c, x, 300, 88 * grow, { level: 3, me: true });
          if (eaten) { const k = R.easeOut((u - 1.6) / 0.4); c.save(); c.translate(x + 120, 190 - 20 * k); c.globalAlpha = k; chip(R, c, '새 키워드', 0, 0, { size: 36 }); c.restore(); }
        });
        ctx.restore();
      }
      // 2박자: 돌림판(칸: 1·2·3·4·5·6·8·10·15·20)
      a = label(4.8, 8.0, '🎡', '돌림판 · Lv.10 · 60분마다(기본)');
      if (a != null) {
        const u = t - 4.8, cx = W / 2, cy = 960, r = 250, spin = R.easeOut(u / 2.4) * (Math.PI * 2 * 3 + 0.9);
        ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy);
        ctx.save(); ctx.rotate(spin);
        NUMS.forEach((n, i) => {
          const a0 = (i / 10) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / 10) * Math.PI * 2 - Math.PI / 2;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, a0, a1); ctx.closePath(); ctx.fillStyle = COL[i]; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,16,28,.65)'; ctx.stroke();
          const am = (a0 + a1) / 2; ctx.save(); ctx.translate(Math.cos(am) * r * 0.72, Math.sin(am) * r * 0.72); ctx.rotate(am + Math.PI / 2);
          R.text(ctx, String(n), 0, 0, { size: 54, weight: 900, color: '#10202e' }); ctx.restore();
        });
        ctx.restore();
        ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fillStyle = '#10202e'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = R.MINT; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-30, -r - 34); ctx.lineTo(30, -r - 34); ctx.lineTo(0, -r + 14); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#10202e'; ctx.stroke();
        ctx.restore();
        if (u > 2.6) { const k = R.easeOut((u - 2.6) / 0.3); R.text(ctx, '칸의 숫자만큼 키워드 획득', W / 2, 1262, { size: 38, weight: 900, color: R.AMBER, alpha: k }); }
      }
      // 3박자: 키워드는 기본 24시간 뒤에 사라지니 매일 새 유행을 찾아 추가
      a = label(8.0, 11.0, '⏳', '키워드 수명 24시간(기본)');
      if (a != null) {
        const u = t - 8.0; ctx.save(); ctx.globalAlpha = a;
        const old = ['유행어', '맛집', '챌린지'], fresh = ['신조어', '핫플', '밈'];
        old.forEach((w, i) => {
          const fadeK = clamp((u - 0.9 - i * 0.15) / 0.5), y = 790 + i * 120, left = Math.max(0, Math.round((1 - clamp((u - 0.2) / 0.8)) * 86399));
          const hh = String(Math.floor(left / 3600)).padStart(2, '0'), mm = String(Math.floor((left % 3600) / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');
          ctx.save(); ctx.globalAlpha = a * (1 - fadeK); chip(R, ctx, w, W / 2 - 150, y, {}); R.text(ctx, `${hh}:${mm}:${ss}`, W / 2 + 170, y, { size: 46, weight: 900, color: left < 3600 ? R.RED : R.MUTED }); ctx.restore();
          const kk = R.easeOut((u - 1.5 - i * 0.18) / 0.4); if (kk > 0) { ctx.save(); ctx.globalAlpha = a * kk; chip(R, ctx, fresh[i], W / 2 - 150, y, { fill: 'rgba(126,224,184,0.16)', stroke: R.MINT, color: R.MINT }); R.text(ctx, '새 유행', W / 2 + 170, y, { size: 44, weight: 900, color: R.MINT }); ctx.restore(); }
        });
        R.text(ctx, '매일 새 유행을 찾아 추가해 봐요', W / 2, 1200, { size: 40, weight: 700, color: R.AMBER, alpha: clamp((u - 1.6) / 0.4) });
        ctx.restore();
      }
    },
    info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
      { icon: '✨', name: '시작', val: '로그인 없이 · ? 구슬' },
      { icon: '🎡', name: '돌림판', val: 'Lv.10 · 60분(기본)' },
      { icon: '⏳', name: '키워드', val: '24시간 뒤 사라짐', hot: true },
    ] },
    cues: [[0.05, 'hit', 0.7], [1.6, 'whoosh', 0.6], [3.2, 'pop', 0.9], [3.35, 'ding', 0.6], [5.0, 'whoosh', 0.7], [5.4, 'tick', 0.6], [5.6, 'tick', 0.6], [5.85, 'tick', 0.6], [6.2, 'tick', 0.6], [6.7, 'tick', 0.5], [7.3, 'coin', 0.9], [8.9, 'tick', 0.6], [9.3, 'pop', 0.7], [9.5, 'pop', 0.7], [9.7, 'pop', 0.7], [11.1, 'ding', 0.8]],
  };
})();
