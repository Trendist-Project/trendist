// #28 새 가이드 페이지(스킬·보스 도감) — 2026-12-18. 가이드 버튼(새 탭) → 스킬 도감(내 화면·상대 화면) → 보스 도감 + 검색·한/영 전환
const BOSS_ROW = ['elder-turtle', 'moon-rabbit', 'deep-octopus', 'electric-eel', 'puffer-king', 'great-shark', 'great-whale'];
const TILES = [['⚡', '#ffd166'], ['🛡', '#5fd3c2'], ['🪝', '#ff7a90'], ['🧊', '#b9a8ff'], ['👻', '#ffd166'], ['🌀', '#5fd3c2'],
  ['✨', '#ffd166'], ['🔇', '#b9a8ff'], ['☠️', '#ff7a90'], ['💫', '#b9a8ff'], ['💥', '#ff7a90'], ['🔥', '#ff7a90']];
const HOOK = [[200, { id: 'hook', e: 1, dx: 1, dy: 0, range: 150, ms: 600 }], [800, { id: 'hookHit', e: 1, t: 2, ms: 800 }], [800, { op: 'pull', to: 130, ms: 800 }], [1700, { id: 'hookEnd', e: 1 }], [2300, { op: 'reset' }]];
window.REEL = {
  file: '2026-12-18-가이드도감',
  duration: 15.0,
  bosses: BOSS_ROW,
  emojis: ['📖', '🗺️', '🔔', '⚔️', '👑', '🔎', '🤔', '❓', ...TILES.map((x) => x[0])],
  hook: { lines: ['스킬이 상대 화면엔', '*어떻게 보일까?'], emoji: '🤔' },
  badge: { icon: '📖', name: '새 가이드 페이지', sub: '스킬 도감 · 보스 도감' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*가이드 버튼', '새 탭이라 게임이 안 끊겨요'],
    [4.9, 7.9, '*스킬 도감', '내 화면 · 상대 화면'],
    [8.1, 10.9, '*보스 도감', '패턴과 피하는 법'],
  ],
  stage(ctx, t, R) {
    const ease = R.easeOut, clamp = R.clamp;
    const seg = (t0, t1, fn) => { if (t < t0 || t >= t1) return; ctx.save(); ctx.globalAlpha = R.fade(t, t0, t1, 0.25, 0.2); fn(t - t0); ctx.restore(); };
    const card = (x, y, w, h, o = {}) => R.panel(ctx, x, y, w, h, { r: 34, fill: o.fill ?? 'rgba(18,28,44,0.96)', stroke: o.stroke ?? 'rgba(126,224,184,0.4)', lw: 3 });
    // 1) 게임 화면(계속 움직임) + 가이드 버튼 → 새 탭이 옆에서 열림
    seg(1.6, 4.8, (u) => {
      card(80, 570, 420, 640);
      ctx.save(); ctx.beginPath(); ctx.roundRect(80, 570, 420, 640, 34); ctx.clip();
      ctx.fillStyle = 'rgba(36,56,90,0.6)'; ctx.fillRect(80, 570, 420, 640);
      const ox = 290 + Math.cos(t * 2) * 90, oy = 900 + Math.sin(t * 2.6) * 120;
      R.L.orb(ctx, ox, oy, 52, { level: 10, me: true, name: '나', nameSize: 26 });
      ctx.restore();
      // 위쪽 버튼 줄: 🗺️ 📖 🔔 (📖가 눌린다)
      const tap = u > 0.8 && u < 1.5;
      [['🗺️', 140], ['📖', 230], ['🔔', 320]].forEach(([e, x]) => {
        const on = e === '📖' && tap;
        R.panel(ctx, x - 36, 596, 72, 72, { r: 20, fill: on ? 'rgba(63,182,139,0.4)' : 'rgba(10,18,30,0.7)', stroke: on ? R.MINT : 'rgba(255,255,255,0.2)', lw: 3 });
        R.emo(ctx, e, x, 632, 44);
      });
      if (tap) { const k = (u - 0.8) / 0.7; ctx.strokeStyle = `rgba(126,224,184,${1 - k})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(230, 632, 30 + k * 50, 0, Math.PI * 2); ctx.stroke(); }
      R.pill(ctx, '게임 진행 중', 290, 1160, { size: 28, fill: 'rgba(63,182,139,0.2)', stroke: R.MINT, color: R.MINT, padX: 22 });
      // 새 탭(가이드 페이지)
      const k = ease((u - 1.1) / 0.6), x = 1080 - k * (1080 - 545);
      if (k > 0) {
        card(x, 570, 405, 640, { stroke: R.AMBER });
        R.pill(ctx, 'trendist.kr/guide/', x + 202, 625, { size: 28, fill: 'rgba(255,255,255,0.08)', stroke: null, color: R.WHITE, padX: 24 });
        R.text(ctx, '무엇이 궁금하세요?', x + 202, 720, { size: 40, weight: 900 });
        R.pill(ctx, '세이프존', x + 202, 800, { size: 30, icon: '🔎', fill: 'rgba(255,255,255,0.06)', stroke: 'rgba(255,255,255,0.25)', color: R.MUTED, padX: 26 });
        [['⚔️', '스킬 도감', 900], ['👑', '보스 도감', 990], ['❓', '자주 묻는 질문', 1080]].forEach(([e, tx, y]) => { R.panel(ctx, x + 36, y - 34, 333, 68, { r: 22, fill: 'rgba(255,255,255,0.05)', stroke: 'rgba(255,255,255,0.14)' }); R.emo(ctx, e, x + 80, y, 42); R.text(ctx, tx, x + 120, y, { size: 32, weight: 900, align: 'left' }); });
      }
    });
    // 2) 스킬 도감: 아이콘 타일(종류별 색) + 내 화면 / 상대 화면 움직이는 그림 두 장
    seg(4.8, 8.0, (u) => {
      R.text(ctx, '스킬 도감', 540, 575, { size: 38, weight: 900, color: R.MUTED });
      TILES.forEach(([e, col], i) => {
        const x = 205 + (i % 6) * 118, y = 650 + Math.floor(i / 6) * 118, sel = i === 2, a = ease((u - 0.05 * i) / 0.35);
        ctx.save(); ctx.globalAlpha *= a; R.panel(ctx, x - 48, y - 48, 96, 96, { r: 24, fill: sel ? 'rgba(255,124,144,0.22)' : 'rgba(255,255,255,0.05)', stroke: sel ? col : 'rgba(255,255,255,0.12)', lw: sel ? 5 : 2 });
        R.emo(ctx, e, x, y, 56); ctx.restore();
      });
      const ms = ((u) * 1000) % 3000;
      R.motion(ctx, 'gm', HOOK, ms, { x: 80, y: 900, w: 440, h: 278 }, {});
      R.motion(ctx, 'gt', HOOK, ms, { x: 560, y: 900, w: 440, h: 278 }, { me: ['#c9794a', '#5a2f12'], foe: ['#2f9e6f', '#0f3d2b'], meLabel: '상대', foeLabel: '나' }); // 상대 화면: 던지는 쪽이 상대, 맞는 쪽이 나
      R.pill(ctx, '내 화면', 300, 1222, { size: 34, fill: 'rgba(63,182,139,0.2)', stroke: R.MINT, color: R.MINT, padX: 30 });
      R.pill(ctx, '상대 화면', 780, 1222, { size: 34, fill: 'rgba(255,209,102,0.16)', stroke: R.AMBER, color: R.AMBER, padX: 30 });
    });
    // 3) 보스 도감: 초상화 타일 + 선택한 보스 카드 + 검색·한/영 전환
    seg(8.0, 11.0, (u) => {
      R.text(ctx, '보스 도감', 540, 575, { size: 38, weight: 900, color: R.MUTED });
      BOSS_ROW.forEach((b, i) => {
        const x = 186 + i * 118, y = 650, sel = i === 1, a = ease((u - 0.06 * i) / 0.35);
        ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.arc(x, y, 50, 0, Math.PI * 2); ctx.fillStyle = sel ? 'rgba(243,166,208,0.22)' : 'rgba(255,255,255,0.06)'; ctx.fill();
        ctx.lineWidth = sel ? 6 : 2; ctx.strokeStyle = sel ? R.AMBER : 'rgba(255,255,255,0.15)'; ctx.stroke();
        const im = R.boss(b); if (im.complete && im.naturalWidth) { const hh = 84, ww = hh * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, x - ww / 2, y - hh / 2, ww, hh); }
        ctx.restore();
      });
      card(120, 740, 760, 290, { stroke: R.AMBER });
      const rab = R.boss('moon-rabbit'); if (rab.complete && rab.naturalWidth) { const hh = 200, ww = hh * rab.naturalWidth / rab.naturalHeight; ctx.drawImage(rab, 150, 785, ww, hh); }
      const en = u > 1.8;
      R.text(ctx, en ? 'Moon Rabbit' : '달토끼', 360, 800, { size: 52, weight: 900, align: 'left' });
      R.text(ctx, en ? 'Patterns' : '패턴', 360, 858, { size: 32, weight: 700, color: R.MUTED, align: 'left' });
      const names = en ? ['Hop', 'Sticky rice cake', 'Carrot fan'] : ['깡충', '끈끈 떡', '당근 부채'];
      let px = 360, py = 925; names.forEach((nm) => { ctx.font = `900 28px ${R.FONT}`; const wd = ctx.measureText(nm).width + 40; if (px + wd > 860) { px = 360; py += 70; } R.pill(ctx, nm, px + wd / 2, py, { size: 28, padX: 20, fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER }); px += wd + 12; });
      // 검색 + 한/영 전환
      R.pill(ctx, en ? 'safe zone' : '세이프존', 330, 1125, { size: 36, icon: '🔎', fill: 'rgba(255,255,255,0.06)', stroke: 'rgba(255,255,255,0.28)', color: R.WHITE, padX: 36 });
      R.panel(ctx, 640, 1085, 240, 80, { r: 40, fill: 'rgba(255,255,255,0.05)', stroke: 'rgba(255,255,255,0.2)' });
      R.panel(ctx, en ? 760 : 646, 1091, 114, 68, { r: 34, fill: 'rgba(63,182,139,0.4)', stroke: R.MINT });
      R.text(ctx, '한국어', 703, 1125, { size: 28, weight: 900, color: en ? R.MUTED : R.WHITE }); R.text(ctx, 'EN', 817, 1125, { size: 30, weight: 900, color: en ? R.WHITE : R.MUTED });
    });
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '⚔️', name: '스킬 도감', val: '내 화면 · 상대 화면' },
    { icon: '👑', name: '보스 도감', val: '패턴 · 피하는 법' },
    { icon: '🔎', name: '검색 · 한/영', val: '바로 전환' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.6], [2.5, 'tick', 0.9], [3.1, 'pop', 0.8], [4.9, 'whoosh', 0.6], [5.6, 'zap', 0.5], [8.1, 'tick', 0.6], [9.8, 'pop', 0.7], [11.1, 'ding', 0.8]],
};
