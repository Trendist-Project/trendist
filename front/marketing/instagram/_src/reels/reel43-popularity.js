// #43 플레이어 검색과 인기도 — 2027-01-02. 훅 → 3박자(검색·정보·인기도) → 저장용 정리 카드 → 짧은 마무리. 화면 속 닉네임·숫자는 예시값
(() => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const TABS = [['🔍', '검색'], ['📦', '보관함'], ['👥', '플레이어']];
  function tabs(R, c, active, x, y, w) { // 게임 오른쪽 패널의 탭 줄 모양
    const tw = w / 3;
    TABS.forEach(([ic, name], i) => {
      const on = i === active, cx = x + tw * i + tw / 2;
      if (on) { c.fillStyle = 'rgba(63,182,139,0.18)'; c.fillRect(x + tw * i, y, tw, 78); c.fillStyle = R.MINT; c.fillRect(x + tw * i, y + 72, tw, 6); }
      R.line(c, [ic, name], cx, y + 40, { size: 32, weight: 900, color: on ? '#fff' : R.MUTED, gap: 8 });
    });
  }
  const note = (R, c, a = 1) => R.text(c, '※ 예시 화면', R.W / 2, 1262, { size: 28, weight: 700, color: R.MUTED, alpha: 0.8 * a });
  window.REEL = {
    file: '2027-01-02-플레이어인기도', duration: 15.0,
    emojis: ['👥', '🔍', '📦', '❤️', '🔥', '🟢', '⚪', '🔒'],
    hook: { lines: ['다른 플레이어가', '*궁금하다면?'], emoji: '👥' },
    badge: { icon: '👥', name: '플레이어 검색·인기도', sub: '찾고 · 보고 · 인기도' },
    beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
    caps: [
      [1.7, 4.7, '*닉네임 일부로 검색', '접속 중이 아니어도 찾아져요'],
      [4.9, 7.9, '*유행도 · 레벨 · 인기도', '가진 키워드 상위 3개도 봐요'],
      [8.1, 10.9, '*인기도는 하루 한 번', '점수·크기에는 영향 없어요'],
    ],
    stage(ctx, t, R) {
      const W = R.W, X = 110, Y = 610, PW = 860, PH = 640;
      const label = (t0, t1, icon, text) => { if (t < t0 || t >= t1) return null; const a = R.fade(t, t0, t1, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a; return a; };
      // 1박자: 플레이어 탭에서 닉네임 일부로 검색
      let a = label(1.6, 4.8);
      if (a != null) {
        const u = t - 1.6;
        R.panel(ctx, X, Y, PW, PH, { r: 30, fill: 'rgba(16,24,38,0.96)' }); tabs(R, ctx, 2, X, Y, PW);
        const typed = '거북'.slice(0, Math.floor(clamp((u - 0.3) / 0.7) * 3));
        R.panel(ctx, X + 40, Y + 112, PW - 80, 84, { r: 20, fill: '#0c141f', stroke: R.MINT, lw: 3 });
        R.text(ctx, typed || '닉네임 일부를 입력하세요', X + 76, Y + 154, { size: 38, weight: 700, color: typed ? '#fff' : '#6c7c92', align: 'left' });
        const rows = [['거북이123', 'Lv.12', true], ['거북왕', 'Lv.30', false], ['느림보거북', 'Lv.5', true]];
        rows.forEach(([nm, lv, on], i) => {
          const k = R.easeOut((u - 1.1 - i * 0.2) / 0.35); if (k <= 0) return;
          ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 24);
          const yy = Y + 232 + i * 124; R.panel(ctx, X + 40, yy, PW - 80, 104, { r: 20, fill: 'rgba(255,255,255,0.05)', stroke: 'rgba(255,255,255,0.1)' });
          R.L.orb(ctx, X + 100, yy + 52, 34, { level: 3 + i * 3 });
          R.text(ctx, nm, X + 160, yy + 40, { size: 40, weight: 900, align: 'left' }); R.text(ctx, lv, X + 160, yy + 80, { size: 28, weight: 700, color: R.MUTED, align: 'left' });
          R.line(ctx, [on ? '🟢' : '⚪', on ? '접속 중' : '접속 안 함'], X + PW - 190, yy + 52, { size: 30, weight: 700, color: on ? '#7ee0b8' : R.MUTED, gap: 8 }); ctx.restore();
        });
        note(R, ctx); ctx.restore();
      }
      // 2박자: 플레이어 정보(유행도·레벨·인기도·가진 키워드 상위 3개)
      a = label(4.8, 8.0);
      if (a != null) {
        const u = t - 4.8, k = R.easeOut(u / 0.5);
        R.panel(ctx, X, Y, PW, PH, { r: 30, fill: 'rgba(16,24,38,0.96)' });
        R.L.orb(ctx, X + 140, Y + 150, 84, { level: 6, name: '' });
        R.text(ctx, '거북이123', X + 270, Y + 118, { size: 54, weight: 900, align: 'left' }); R.text(ctx, '같은 나라 플레이어', X + 270, Y + 176, { size: 30, weight: 700, color: R.MUTED, align: 'left' });
        [['유행도', '1,240'], ['레벨', '12'], ['인기도', '18']].forEach(([n, v], i) => {
          const kk = R.easeOut((u - 0.3 - i * 0.15) / 0.35), bx = X + 40 + i * 270; ctx.save(); ctx.globalAlpha *= kk;
          R.panel(ctx, bx, Y + 262, 250, 138, { r: 22, fill: 'rgba(255,255,255,0.05)', stroke: 'rgba(126,224,184,0.35)' });
          R.text(ctx, n, bx + 125, Y + 300, { size: 30, weight: 700, color: R.MUTED }); R.text(ctx, v, bx + 125, Y + 358, { size: 58, weight: 900, color: i === 2 ? '#ff8aa0' : R.MINT }); ctx.restore();
        });
        R.text(ctx, '가진 키워드 TOP 3', X + 48, Y + 452, { size: 34, weight: 900, color: R.AMBER, align: 'left' });
        ['맥주', '치킨', '라면'].forEach((w, i) => { const kk = R.easeOut((u - 1.0 - i * 0.2) / 0.35); ctx.save(); ctx.globalAlpha *= kk; R.pill(ctx, w, X + 160 + i * 270, Y + 548, { size: 40, icon: '🔥', padX: 28, fill: 'rgba(255,170,60,0.16)', stroke: '#ffae42', color: '#ffd9a0' }); ctx.restore(); });
        note(R, ctx); ctx.restore();
      }
      // 3박자: 인기도는 같은 플레이어에게 하루에 한 번(점수·크기에는 영향 없음)
      a = label(8.0, 11.0);
      if (a != null) {
        const u = t - 8.0, press = u > 0.8, disabled = u > 1.2, count = press ? 19 : 18;
        R.panel(ctx, X, Y, PW, PH, { r: 30, fill: 'rgba(16,24,38,0.96)' });
        R.L.orb(ctx, X + 140, Y + 150, 84, { level: 6 });
        R.text(ctx, '거북이123', X + 270, Y + 118, { size: 54, weight: 900, align: 'left' });
        R.line(ctx, ['❤️', `인기도 ${count}`], X + 270 + 120, Y + 190, { size: 40, weight: 900, color: '#ff8aa0', gap: 10 });
        const sc = press && u < 1.0 ? 0.92 : 1; ctx.save(); ctx.translate(W / 2, Y + 360); ctx.scale(sc, sc);
        R.panel(ctx, -280, -64, 560, 128, { r: 64, fill: disabled ? 'rgba(255,255,255,0.08)' : 'rgba(255,90,120,0.22)', stroke: disabled ? 'rgba(255,255,255,0.2)' : '#ff6b8a', lw: 4 });
        R.line(ctx, disabled ? ['🔒', '오늘은 이미 줬어요'] : ['❤️', '인기도 주기'], 0, 2, { size: 46, weight: 900, color: disabled ? R.MUTED : '#fff', gap: 12 }); ctx.restore();
        if (press) for (let i = 0; i < 5; i++) { const f = clamp((u - 0.8 - i * 0.07) / 1.0); if (f > 0 && f < 1) { ctx.save(); ctx.globalAlpha *= 1 - f; R.emo(ctx, '❤️', W / 2 - 140 + i * 70, Y + 280 - f * 170, 58); ctx.restore(); } }
        R.text(ctx, '하루에 한 번 · 점수·크기에는 영향 없음', W / 2, Y + 520, { size: 36, weight: 900, color: R.AMBER, alpha: clamp((u - 1.3) / 0.4) });
        note(R, ctx); ctx.restore();
      }
    },
    info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
      { icon: '🔍', name: '검색', val: '닉네임 일부 · 접속 무관' },
      { icon: '👥', name: '정보', val: '유행도 · 레벨 · 인기도' },
      { icon: '❤️', name: '인기도', val: '하루 한 번 · 영향 없음', hot: true },
    ] },
    cues: [[0.05, 'hit', 0.7], [1.6, 'whoosh', 0.6], [2.0, 'tick', 0.6], [2.2, 'tick', 0.6], [2.9, 'pop', 0.6], [3.1, 'pop', 0.6], [3.3, 'pop', 0.6], [5.1, 'pop', 0.7], [5.3, 'pop', 0.6], [5.5, 'pop', 0.6], [5.7, 'pop', 0.6], [8.8, 'coin', 0.9], [8.9, 'heal', 0.6], [9.3, 'lock', 0.6], [11.1, 'ding', 0.8]],
  };
})();
