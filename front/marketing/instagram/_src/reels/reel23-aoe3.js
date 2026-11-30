// #23 키워드를 잃게 하는 스킬 3종(충격파·장판·터지는 총알) — 2026-12-13
const A0 = 70, B0 = 230, Y = 100;
const bolt = (kind, t0, after) => [
  [t0, { id: 'bolt', kind, bid: 1, e: 1, x: A0 + 26, y: Y, dx: 1, dy: 0, speed: 120, range: 140, radius: 12 }],
  [t0 + 900, { id: 'boltEnd', bid: 1, hit: 2, x: B0 - 26, y: Y }],
  ...after.map(([t, a]) => [t0 + 900 + t, a]),
];
window.REEL = {
  file: '2026-12-13-범위공격3종',
  duration: 15.0,
  emojis: ['💥', '🔥', '🧨', '🎯'],
  hook: { lines: ['한곳에 몰려 있다면', '*한 번에 쓸어요'], emoji: '💥' },
  badge: { icon: '💥', name: '키워드를 잃게 하는 3종', sub: '충격파 · 장판 · 터지는 총알' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*충격파', '닿은 원은 키워드 1개 잃어요'],
    [4.9, 7.9, '*장판', '3초 동안 1초마다 맞혀요'],
    [8.1, 10.9, '*터지는 총알', '맞고 2초 뒤 한 번 더 터져요'],
    [11.2, 13.4, '*세이프존 안에서는', '셋 다 쓸 수 없어요'],
  ],
  stage(ctx, t, R) {
    const seg = (t0, t1, key, script, loop, icon, name, sub, o) => {
      if (t < t0 || t >= t1) return;
      ctx.save(); ctx.globalAlpha = R.fade(t, t0, t1, 0.25, 0.2);
      R.pill(ctx, `${name} · ${sub}`, R.W / 2, 600, { size: 40, icon, padX: 34, fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
      R.motion(ctx, key, script, ((t - t0) * 1000) % loop, R.ARENA, o); ctx.restore();
    };
    seg(1.6, 4.8, 'quake', [[300, { id: 'quake', e: 1, x: A0, y: Y, r0: 26, rMax: 230, speed: 260 }], [850, { id: 'quakeHit', t: 2, n: 1 }]], 3000, '💥', '충격파', 'Lv.46');
    seg(4.8, 8.0, 'zone', [[200, { id: 'zone', e: 1, x: A0, y: Y, r: 150, ms: 3000, tickMs: 1000 }]], 3800, '🔥', '장판', 'Lv.64', { bx: 150 });
    seg(8.0, 11.0, 'burst', bolt('burst', 200, [[0, { id: 'burstFuse', t: 2, ms: 2000 }], [2000, { id: 'burstBoom', t: 2, x: B0, y: Y }], [2000, { op: 'pull', to: 272, ms: 350 }], [3200, { op: 'reset' }]]), 4800, '🧨', '터지는 총알', 'Lv.67');
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '💥', name: '충격파', val: 'Lv.46 · 30초' },
    { icon: '🔥', name: '장판', val: 'Lv.64 · 30초' },
    { icon: '🧨', name: '터지는 총알', val: 'Lv.67 · 30초' },
  ] },
  cues: [[0.05, 'boom', 0.8], [1.6, 'whoosh', 0.7], [2.0, 'boom', 0.9], [4.9, 'whoosh', 0.7], [5.1, 'zapbig', 0.6], [6.1, 'hit', 0.5], [7.1, 'hit', 0.5], [8.1, 'whoosh', 0.7], [9.2, 'tick', 0.8], [10.2, 'boom', 0.9], [11.1, 'ding', 0.8]],
};
