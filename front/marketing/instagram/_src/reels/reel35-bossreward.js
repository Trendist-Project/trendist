// #35 보스 보상 — 2026-12-25. 받는 사람(전체 피해 0.5% 이상) → 기본 보상(🔥 활성 키워드 10개) → 기여도 보상(레벨업 바)
window.REEL = {
  file: '2026-12-25-보스보상',
  duration: 15.0,
  bosses: ['elder-turtle'],
  emojis: ['🎁', '🔥', '🏅', '⏱', '🎯', '✅', '⭐', '🐢'],
  hook: { lines: ['보스를 함께 잡으면', '*뭘 받을까요?'], emoji: '🎁' },
  badge: { icon: '🎁', name: '보스 보상', sub: '받는 사람 · 보상 · 기여도' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*받는 사람', '전체 피해의 0.5% 이상이면 모두'],
    [4.9, 7.9, '*기본 보상', '활성 키워드 10개(기본값)'],
    [8.1, 10.9, '*기여도 보상', '입힌 몫만큼 레벨업 바가 차요'],
  ],
  stage(ctx, t, R) {
    const seg = (t0, t1, fn) => {
      if (t < t0 || t >= t1) return;
      ctx.save(); ctx.globalAlpha = R.fade(t, t0, t1, 0.25, 0.2);
      R.arena(ctx, R.STAGE, (c, w, h) => fn(c, w, h, t - t0));
      ctx.restore();
    };
    const clamp = R.clamp, ease = R.easeOut;
    const bossImg = (c, x, y, hh, alpha = 1) => { const im = R.boss('elder-turtle'); if (!im.complete || !im.naturalWidth) return; c.save(); c.globalAlpha *= alpha; c.drawImage(im, x - hh * im.naturalWidth / im.naturalHeight / 2, y - hh / 2, hh * im.naturalWidth / im.naturalHeight, hh); c.restore(); };
    const bar = (c, x, y, w, h, k, col, bgc = 'rgba(0,0,0,0.45)') => { c.fillStyle = bgc; c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill(); c.fillStyle = col; c.beginPath(); c.roundRect(x, y, Math.max(h, w * k), h, h / 2); c.fill(); };
    // 1) 받는 사람: 보스 체력 막대를 여러 사람이 나눠 깎은 모양 → 0.5% 이상이면 ✅
    seg(1.6, 4.8, (c, w, h, u) => {
      const k = clamp(u / 1.0), fall = clamp((u - 1.4) / 0.7);
      bossImg(c, w / 2, 125, 190, 1 - 0.65 * fall);
      const people = [['나', 50, '#3fb68b', true], ['A', 30, '#7dd3fc', true], ['B', 14, '#b9a8ff', true], ['C', 5.7, '#ffd166', true], ['D', 0.3, '#ff7a90', false]];
      // 보스 체력 막대: 사람마다 입힌 몫(막대 폭 비율)
      const bx = 60, by = 300, bw = 800; let x = bx;
      c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.roundRect(bx, by, bw, 38, 19); c.fill();
      people.forEach(([n, pct, col]) => { const ww = bw * pct / 100 * k * 1.0; c.fillStyle = col; c.fillRect(x, by, Math.max(3, ww), 38); x += ww; });
      R.text(c, '보스가 입은 전체 피해', w / 2, 262, { size: 34, color: R.MUTED });
      R.text(c, '※ 예시 화면(숫자는 연출용)', w / 2, 722, { size: 26, color: '#7f90a8' });
      people.forEach(([n, pct, col, ok], i) => {
        const y = 400 + i * 62, a = clamp((u - 0.9 - i * 0.18) / 0.3);
        c.save(); c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(110, y, 20, 0, Math.PI * 2); c.fill();
        R.text(c, n === '나' ? '나' : `참여자 ${n}`, 150, y, { size: 36, weight: 900, align: 'left' });
        R.text(c, pct >= 1 ? `${pct}%` : `${pct}%`, 560, y, { size: 36, weight: 700, color: R.MUTED, align: 'right' });
        if (ok) R.emo(c, '✅', 640, y, 48); else R.text(c, '0.5% 미만', 640, y, { size: 30, color: R.RED, align: 'left' });
        c.restore();
      });
    });
    // 2) 기본 보상: 🔥 활성 키워드 10개가 하나씩 쏟아짐
    seg(4.8, 8.0, (c, w, h, u) => {
      const n = Math.min(10, Math.floor(clamp((u - 0.3) / 1.5) * 10 + 0.001));
      R.emo(c, '🎁', w / 2, 130, 150);
      const names = ['맥주', '치킨', '라면', '떡볶이', '커피', '피자', '김밥', '우동', '빙수', '핫도그'];
      for (let i = 0; i < 10; i++) {
        const col = i % 2, row = Math.floor(i / 2), x = 250 + col * 420, y = 290 + row * 82, a = i < n ? clamp((u - 0.3 - i * 0.15) / 0.2 + 0.01) : 0;
        if (a <= 0) continue; c.save(); c.globalAlpha = a; c.translate(0, (1 - ease(a)) * -30);
        c.fillStyle = 'rgba(63,182,139,0.18)'; c.strokeStyle = R.MINT; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 190, y - 32, 380, 64, 32); c.fill(); c.stroke();
        R.emo(c, '🔥', x - 150, y, 42); R.text(c, names[i], x - 110, y, { size: 36, weight: 900, align: 'left' }); c.restore();
      }
      R.text(c, `🔥 ${n} / 10`.replace('🔥 ', ''), w / 2, 700, { size: 40, weight: 900, color: R.AMBER });
    });
    // 3) 기여도 보상: 내가 입힌 몫만큼 레벨업 바가 찬다(막대 두 개: 많이 / 적게)
    seg(8.0, 11.0, (c, w, h, u) => {
      R.text(c, '레벨업 바', w / 2, 100, { size: 52, weight: 900, color: R.MINT });
      const rows = [['많이 입힌 사람', 0.82, '#3fb68b'], ['조금 입힌 사람', 0.3, '#7dd3fc']];
      rows.forEach(([lb, k, col], i) => {
        const y = 230 + i * 190, f = ease(clamp((u - 0.3) / 1.6)) * k;
        R.text(c, lb, 60, y - 50, { size: 38, weight: 900, align: 'left' });
        bar(c, 60, y - 10, 800, 54, f, col);
        R.text(c, 'EXP', 60 + 800 * f - 6, y + 17, { size: 26, weight: 900, color: '#07261c', align: 'right' });
      });
      if (u > 1.9) { const a = clamp((u - 1.9) / 0.4); c.save(); c.globalAlpha = a; R.pill(c, '참여 횟수 → 칭호', w / 2, 600, { size: 42, icon: '🏅', fill: 'rgba(255,209,102,0.14)', stroke: R.AMBER, color: R.AMBER }); c.restore(); }
    });
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '🎯', name: '받는 사람', val: '피해 0.5% 이상' },
    { icon: '🔥', name: '기본 보상', val: '활성 키워드 10개' },
    { icon: '⏱', name: '제한 시간', val: '10분(못 잡으면 없음)' },
  ] },
  cues: [[0.05, 'boom', 0.7], [1.6, 'whoosh', 0.7], [2.8, 'tick', 0.7], [4.9, 'coin', 0.9], [5.3, 'coin', 0.8], [5.7, 'coin', 0.8], [6.1, 'coin', 0.8], [6.5, 'coin', 0.8], [7.0, 'coin', 0.8], [8.3, 'levelup', 0.7], [10.0, 'ding', 0.8], [11.1, 'ding', 0.7]],
};
