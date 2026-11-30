// #25 정화 하나로 풀리는 것들 — 2026-12-15. 3박자는 걸린 것의 종류(이동 방해 · 시야·스킬 방해 · 지속 피해·끌려가기)
// 게임 연출(statuses.ts)이 '🧊 ×2  7s'처럼 글자 안에 이모지를 넣어 쓰므로, 이 환경(이모지 글꼴 없음)에서는 앞의 🧊를 트위모지 그림으로 바꿔 그린다
const iceImg = new Image(); iceImg.src = 'node_modules/@twemoji/svg/1f9ca.svg';
(() => {
  const prev = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (text, x, y, mw) {
    if (typeof text === 'string' && text.startsWith('🧊 ') && iceImg.complete) {
      const size = parseFloat((this.font.match(/(\d+(?:\.\d+)?)px/) || [0, 24])[1]), rest = text.slice(3), w = this.measureText(rest).width, total = size * 1.1 + w;
      const sx = this.textAlign === 'center' ? x - total / 2 : x, a = this.textAlign, b = this.textBaseline;
      this.drawImage(iceImg, sx, b === 'middle' ? y - size / 2 : b === 'bottom' ? y - size : y - size * 0.85, size, size);
      this.textAlign = 'left'; prev.call(this, rest, sx + size * 1.1, y, mw); this.textAlign = a; return;
    }
    return prev.call(this, text, x, y, mw);
  };
})();
window.REEL = {
  file: '2026-12-15-정화해제목록',
  duration: 15.0,
  emojis: ['✨', '🧊', '🌑', '☠️', '😵'],
  preload: () => new Promise((res) => { if (iceImg.complete) res(); else { iceImg.onload = res; iceImg.onerror = res; } }),
  hook: { lines: ['독·암흑·혼란에', '*걸렸다면?!'], emoji: '😵' },
  badge: { icon: '✨', name: '정화 하나로 풀리는 9가지', sub: 'Lv.22 · 침묵 중에도 쓸 수 있어요' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*이동 방해 4종', '슬로우·스턴·속박·혼란'],
    [4.9, 7.9, '*시야·스킬 방해', '암흑 · 침묵'],
    [8.1, 10.9, '*지속 피해 · 끌려가기', '독 · 쇠창살 · 흡수 선'],
    [11.2, 13.4, '*세이프존 안에서도', '침묵 중에도 쓸 수 있어요'],
  ],
  stage(ctx, t, R) {
    const seg = (t0, t1, key, script, loop, icon, name, sub) => {
      if (t < t0 || t >= t1) return;
      ctx.save(); ctx.globalAlpha = R.fade(t, t0, t1, 0.25, 0.2);
      R.pill(ctx, `${name} · ${sub}`, R.W / 2, 600, { size: 40, icon, padX: 34, fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER });
      R.motion(ctx, key, script, ((t - t0) * 1000) % loop, R.ARENA); ctx.restore();
    };
    seg(1.6, 4.8, 'c1', [[100, { id: 'slow', t: 1, stacks: 2, ms: 8000 }], [250, { id: 'root', t: 1, ms: 8000 }], [400, { id: 'confuse', t: 1, ms: 8000 }], [2000, { id: 'cleanse', e: 1 }]], 3200, '🧊', '이동 방해', '걸린 상태');
    seg(4.8, 8.0, 'c2', [[100, { id: 'darkness', t: 1, ms: 8000 }], [300, { id: 'silence', t: 1, ms: 8000 }], [2000, { id: 'cleanse', e: 1 }]], 3200, '🌑', '시야·스킬 방해', '걸린 상태');
    seg(8.0, 11.0, 'c3', [[100, { id: 'poison', t: 1, stacks: 2, ms: 8000 }], [300, { id: 'absorb', e: 2, t: 1, ms: 8000, range: 220 }], [2100, { id: 'cleanse', e: 1 }], [2100, { id: 'poisonEnd', t: 1 }]], 3400, '☠️', '독 · 흡수 선', '걸린 상태');
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 정화로 풀려요', rows: [
    { icon: '🧊', name: '이동 방해', val: '슬로우·스턴·속박·혼란' },
    { icon: '🌑', name: '시야·스킬', val: '암흑 · 침묵' },
    { icon: '☠️', name: '독 · 끌려가기', val: '쇠창살 · 흡수 선' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'lock', 0.7], [3.6, 'levelup', 0.7], [4.9, 'lock', 0.7], [6.8, 'levelup', 0.7], [8.1, 'swirl', 0.6], [10.2, 'levelup', 0.8], [11.1, 'ding', 0.8]],
};
