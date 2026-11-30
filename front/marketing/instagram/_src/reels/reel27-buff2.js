// #27 강화 스킬 2종(공격 증폭·광폭화) — 2026-12-17. 3박자: 공격 증폭 → 광폭화 → 체력이 아주 낮으면 자동 해제
window.REEL = {
  file: '2026-12-17-버프스킬2종',
  duration: 15.0,
  emojis: ['⚔️', '💢', '⚠️', '🔥'],
  hook: { lines: ['한 방이', '*모자랄 때'], emoji: '⚔️' },
  badge: { icon: '⚔️', name: '나를 강하게 만드는 2종', sub: '공격 증폭 · 광폭화' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*공격 증폭', '10초 동안 주는 피해 2배'],
    [4.9, 7.9, '*광폭화', '잃은 체력만큼 더 강해져요'],
    [8.1, 10.9, '*자동으로 꺼져요', '체력이 아주 낮으면 꺼져요'],
  ],
  stage(ctx, t, R) {
    const seg = (t0, t1, key, script, loop, icon, name, sub, o) => {
      if (t < t0 || t >= t1) return;
      ctx.save(); ctx.globalAlpha = R.fade(t, t0, t1, 0.25, 0.2);
      R.pill(ctx, `${name} · ${sub}`, R.W / 2, 600, { size: 40, icon, padX: 34, fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
      R.motion(ctx, key, script, ((t - t0) * 1000) % loop, R.ARENA, o); ctx.restore();
    };
    seg(1.6, 4.8, 'amp', [[200, { id: 'amplify', e: 1, ms: 3500 }], [3700, { id: 'amplifyEnd', e: 1 }]], 4200, '⚔️', '공격 증폭', 'Lv.55 · 10초');
    seg(4.8, 8.0, 'ber', [[200, { id: 'berserk', e: 1, pct: 10 }], [1000, { id: 'berserk', e: 1, pct: 40 }], [1800, { id: 'berserk', e: 1, pct: 70 }], [2600, { id: 'berserk', e: 1, pct: 90 }]], 4200, '💢', '광폭화', 'Lv.70 · 켜고 끄기');
    seg(8.0, 11.0, 'off', [[100, { id: 'berserk', e: 1, pct: 90 }], [1600, { id: 'berserk', e: 1, pct: 97 }], [2400, { id: 'berserkEnd', e: 1 }]], 3600, '⚠️', '광폭화', '자동 해제');
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '⚔️', name: '공격 증폭', val: 'Lv.55 · 30초' },
    { icon: '💢', name: '광폭화', val: 'Lv.70 · 켜고 끄기' },
    { icon: '⚠️', name: '체력이 아주 낮으면', val: '자동 해제', hot: true },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.7], [2.0, 'zap', 0.7], [4.9, 'whoosh', 0.7], [5.1, 'roar', 0.6], [6.6, 'roar', 0.7], [8.1, 'roar', 0.6], [10.5, 'lock', 0.8], [11.1, 'ding', 0.8]],
};
