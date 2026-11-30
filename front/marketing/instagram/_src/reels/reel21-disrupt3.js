// #21 방해 스킬 3종(암흑·침묵·혼란) — 2026-12-11. 훅 → 3박자 → 저장용 정리 카드 → 짧은 마무리
const A0 = 70, B0 = 230, Y = 100;
const bolt = (kind, t0, after) => [
  [t0, { id: 'bolt', kind, bid: 1, e: 1, x: A0 + 26, y: Y, dx: 1, dy: 0, speed: 120, range: 140, radius: 12 }],
  [t0 + 900, { id: 'boltEnd', bid: 1, hit: 2, x: B0 - 26, y: Y }],
  ...after.map(([t, a]) => [t0 + 900 + t, a]),
];
window.REEL = {
  file: '2026-12-11-방해스킬3종',
  duration: 15.0,
  emojis: ['🌑', '🔇', '😵', '🎭', '🎯'],
  hook: { lines: ['앞서가는 상대,', '*흔들어 볼까?'], emoji: '🎯' },
  badge: { icon: '🎭', name: '방해 스킬 3종', sub: '가리고 · 막고 · 뒤집는다' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*암흑', '3초 동안 둘레만 보여요'],
    [4.9, 7.9, '*침묵', '3초 동안 스킬을 못 써요'],
    [8.1, 10.9, '*혼란', '조작 방향이 반대가 돼요'],
    [11.2, 13.4, '*셋 모두', '정화로 풀 수 있어요'],
  ],
  stage(ctx, t, R) {
    const seg = (t0, t1, key, script, loop, icon, name, sub) => {
      if (t < t0 || t >= t1) return;
      ctx.save(); ctx.globalAlpha = R.fade(t, t0, t1, 0.25, 0.2);
      R.pill(ctx, `${name} · ${sub}`, R.W / 2, 600, { size: 40, icon, padX: 34, fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
      R.motion(ctx, key, script, ((t - t0) * 1000) % loop, R.ARENA); ctx.restore();
    };
    seg(1.6, 4.8, 'dark', bolt('darkness', 200, [[0, { id: 'darkness', t: 2, ms: 2600 }]]), 4200, '🌑', '암흑', 'Lv.25 · 3초');
    seg(4.8, 8.0, 'sil', bolt('silence', 200, [[0, { id: 'silence', t: 2, ms: 2400 }], [2500, { id: 'silenceEnd', t: 2 }]]), 4200, '🔇', '침묵', 'Lv.43 · 3초');
    seg(8.0, 11.0, 'conf', bolt('confuse', 200, [[0, { id: 'confuse', t: 2, ms: 2600 }], [2700, { id: 'confuseEnd', t: 2 }]]), 4200, '😵', '혼란', 'Lv.49 · 3초');
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '🌑', name: '암흑', val: 'Lv.25 · 30초' },
    { icon: '🔇', name: '침묵', val: 'Lv.43 · 30초' },
    { icon: '😵', name: '혼란', val: 'Lv.49 · 30초' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.7], [2.1, 'swirl', 0.6], [4.9, 'whoosh', 0.7], [6.0, 'lock', 0.9], [8.1, 'whoosh', 0.7], [9.2, 'swirl', 0.9], [11.1, 'ding', 0.8]],
};
