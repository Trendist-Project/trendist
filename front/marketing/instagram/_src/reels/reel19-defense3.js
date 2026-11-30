// #19 방어 스킬 3종(반발·피해 감소·보호막) — 2026-12-09. 양식: 훅 → 3박자(스킬마다 시연) → 저장용 정리 카드 → 짧은 마무리
window.REEL = {
  file: '2026-12-09-방어스킬3종',
  duration: 15.0,
  emojis: ['🌀', '🔰', '🫧', '🛡', '😱'],
  hook: { lines: ['여럿에게', '*둘러싸였다!'], emoji: '😱' },
  badge: { icon: '🛡', name: '방어 스킬 3종', sub: '밀어내고 · 줄이고 · 막는다' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*반발', '닿은 원을 바깥으로 밀어내요'],
    [4.9, 7.9, '*피해 감소', '10초 동안 받는 피해 절반'],
    [8.1, 10.9, '*보호막', '체력 위에 쉴드가 쌓여요'],
  ],
  stage(ctx, t, R) {
    const seg = (t0, t1, key, script, loop, icon, name, sub, o) => {
      if (t < t0 || t >= t1) return;
      const a = R.fade(t, t0, t1, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a;
      R.pill(ctx, `${name} · ${sub}`, R.W / 2, 600, { size: 40, icon, padX: 34, fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
      R.motion(ctx, key, script, ((t - t0) * 1000) % loop, R.ARENA, o); ctx.restore();
    };
    seg(1.6, 4.8, 'repel', [[300, { id: 'repel', e: 1, x: 70, y: 100, r0: 26, rMax: 130, speed: 260 }], [400, { op: 'pull', to: 260, ms: 500 }], [1800, { op: 'reset' }]], 2600, '🌀', '반발', 'Lv.16 · 쿨타임 30초');
    seg(4.8, 8.0, 'fortify', [[200, { id: 'fortify', e: 1, ms: 3500 }], [3700, { id: 'fortifyEnd', e: 1 }]], 4200, '🔰', '피해 감소', 'Lv.19 · 10초');
    seg(8.0, 11.0, 'barrier', [[200, { id: 'barrier', e: 1, ms: 10000, pct: 50, max: 50 }], [1100, { id: 'barrierHit', e: 1, pct: 38 }], [1900, { id: 'barrierHit', e: 1, pct: 22 }], [2700, { id: 'barrierHit', e: 1, pct: 8 }], [3300, { id: 'barrierEnd', e: 1, broken: true }]], 4000, '🫧', '보호막', 'Lv.37 · 10초', { hpBar: true });
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '🌀', name: '반발', val: 'Lv.16 · 30초' },
    { icon: '🔰', name: '피해 감소', val: 'Lv.19 · 30초' },
    { icon: '🫧', name: '보호막', val: 'Lv.37 · 30초' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.7], [2.0, 'pop', 0.9], [4.9, 'shield', 0.8], [8.1, 'shield', 0.8], [9.0, 'hit', 0.5], [9.8, 'hit', 0.5], [10.6, 'hit', 0.7], [11.1, 'ding', 0.8]],
};
