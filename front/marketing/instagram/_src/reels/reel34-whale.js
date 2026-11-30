// #34 대왕 고래(보스) — 2026-12-24. 상황 훅 + 패턴 3종(물기둥 · 거대 파도 · 고래의 노래)
window.REEL = {
  file: '2026-12-24-대왕고래',
  duration: 15.0,
  bosses: ['great-whale'],
  emojis: ['🐋', '🌊', '🎵', '✨', '🌀', '✅', '⚠️', '😱'],
  hook: { lines: ['화면이 거대한', '*파도로 덮인다!'], emoji: '🌊' },
  badge: { icon: '🐋', name: '대왕 고래 패턴 3종', sub: '피하는 법 한눈에' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*물기둥', '점선 원 밖으로 나가요'],
    [4.9, 7.9, '*거대 파도', '붉은 띠 옆으로 피해요'],
    [8.1, 10.9, '*고래의 노래', '걸리면 조작이 반대로!'],
  ],
  stage(ctx, t, R) {
    const seg = (t0, t1, fn) => {
      if (t < t0 || t >= t1) return;
      ctx.save(); ctx.globalAlpha = R.fade(t, t0, t1, 0.25, 0.2);
      R.arena(ctx, R.STAGE, (c, w, h) => fn(c, w, h, t - t0));
      ctx.restore();
    };
    const lerp = R.lerp, ease = R.easeInOut, clamp = R.clamp;
    const whale = (c, w, ang = 0) => {
      const im = R.boss('great-whale'); if (!im.complete || !im.naturalWidth) return;
      const hh = 250, ww = hh * im.naturalWidth / im.naturalHeight;
      c.save(); c.translate(w / 2, 150); c.rotate(ang); c.drawImage(im, -ww / 2, -hh / 2, ww, hh); c.restore();
    };
    const me = (c, x, y, wob = 0) => { c.save(); c.translate(x, y); c.rotate(wob); R.L.orb(c, 0, 0, 46, { level: 10, me: true, name: '나', nameSize: 26 }); c.restore(); };
    const ring = (c, x, y, r, on) => { // 붉은 점선 예고 원
      c.save(); c.setLineDash([16, 12]); c.lineWidth = 6; c.strokeStyle = `rgba(255,120,120,${0.9 * on})`; c.fillStyle = `rgba(255,80,80,${0.14 * on})`;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore();
    };
    const column = (c, x, y, k) => { // 솟는 물기둥
      const hgt = 260 * k, g = c.createLinearGradient(0, y - hgt, 0, y); g.addColorStop(0, 'rgba(210,245,255,0.95)'); g.addColorStop(1, 'rgba(70,160,230,0.85)');
      c.fillStyle = g; c.beginPath(); c.roundRect(x - 44, y - hgt, 88, hgt, 40); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 60 + 40 * k, Math.PI, Math.PI * 2); c.stroke();
    };
    // 1) 물기둥: 점선 원이 뜨고 → 원 밖으로 이동 → 원 안에서 솟구침
    seg(1.6, 4.8, (c, w, h, u) => {
      whale(c, w);
      const rings = [[460, 520, 135], [190, 470, 105], [730, 580, 105]];
      const on = clamp(u / 0.4), pop = u > 1.7 ? clamp((u - 1.7) / 0.5) : 0, boom = u > 1.7 && u < 2.7;
      rings.forEach(([x, y, r]) => ring(c, x, y, r, on * (u < 2.7 ? 1 : 0.25)));
      if (boom) rings.forEach(([x, y]) => column(c, x, y + 20, pop));
      const mv = ease((u - 0.5) / 0.9), px = lerp(460, 640, mv), py = lerp(520, 400, mv);
      me(c, px, py);
      if (u < 1.6) R.emo(c, '⚠️', 460, 360, 80); else R.emo(c, '✅', px + 95, py - 10, 80);
    });
    // 2) 거대 파도: 붉은 띠(예고) → 띠 옆으로 피함 → 파도가 띠를 훑고 감
    seg(4.8, 8.0, (c, w, h, u) => {
      whale(c, w);
      const y0 = 400, y1 = 560, on = clamp(u / 0.4);
      c.save(); c.beginPath(); c.rect(0, y0, w, y1 - y0); c.clip();
      c.fillStyle = `rgba(255,70,70,${0.22 * on})`; c.fillRect(0, y0, w, y1 - y0);
      c.strokeStyle = `rgba(255,120,120,${0.5 * on})`; c.lineWidth = 8;
      for (let x = -200 + ((u * 120) % 60); x < w + 200; x += 60) { c.beginPath(); c.moveTo(x, y1); c.lineTo(x + 160, y0); c.stroke(); }
      c.restore();
      if (u > 1.3) { // 파도: 왼쪽에서 오른쪽으로 훑는다
        const k = clamp((u - 1.3) / 1.2), fx = lerp(-80, w + 120, k);
        c.save(); c.beginPath(); c.rect(0, y0 - 40, w, y1 - y0 + 80); c.clip();
        const g = c.createLinearGradient(fx - 320, 0, fx, 0); g.addColorStop(0, 'rgba(70,160,230,0)'); g.addColorStop(1, 'rgba(120,200,255,0.9)');
        c.fillStyle = g; c.fillRect(fx - 320, y0 - 30, 320, y1 - y0 + 60);
        c.fillStyle = 'rgba(255,255,255,0.95)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(fx - 4, y0 - 6 + i * 36, 30, 0, Math.PI * 2); c.fill(); }
        c.restore();
      }
      const mv = ease((u - 0.4) / 0.9), py = lerp(480, 290, mv), px = lerp(360, 420, mv);
      me(c, px, py);
      if (u < 1.3) R.emo(c, '⚠️', 700, 480, 80); else R.emo(c, '✅', px + 95, py - 10, 80);
    });
    // 3) 고래의 노래: 음표 고리가 퍼져 걸리면 → 방향 반대 → 원 밖/정화
    seg(8.0, 11.0, (c, w, h, u) => {
      whale(c, w, Math.sin(u * 5) * 0.04);
      for (let i = 0; i < 3; i++) {
        const k = ((u * 0.55 + i / 3) % 1), r = 80 + k * 560;
        c.strokeStyle = `rgba(160,230,255,${0.7 * (1 - k)})`; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, 150, r, 0, Math.PI * 2); c.stroke();
        R.emo(c, '🎵', w / 2 + Math.cos(i * 2.1 + u) * r * 0.9, 150 + Math.abs(Math.sin(i * 2.1 + u)) * r * 0.7, 56);
      }
      const hit = u > 0.9, wob = hit ? Math.sin(u * 14) * 0.25 : 0;
      me(c, 460, 470, wob);
      if (hit) { R.emo(c, '🌀', 460, 360, 84);
        // 반대로 움직이는 방향 표시: 위 화살표(누른 쪽)와 아래 화살표(실제 가는 쪽)
        const ax = 460, ay = 560; c.fillStyle = R.AMBER; c.beginPath(); c.moveTo(ax - 130, ay - 24); c.lineTo(ax - 130, ay + 24); c.lineTo(ax - 80, ay); c.fill();
        c.fillStyle = R.RED; c.beginPath(); c.moveTo(ax + 130, ay - 24); c.lineTo(ax + 130, ay + 24); c.lineTo(ax + 80, ay); c.fill();
        R.text(c, '누른 쪽', ax - 130, ay + 56, { size: 28, color: R.AMBER }); R.text(c, '가는 쪽', ax + 130, ay + 56, { size: 28, color: R.RED });
      }
      if (u > 1.9) { const a = clamp((u - 1.9) / 0.35); c.save(); c.globalAlpha = a; R.pill(c, '원 밖으로', 270, 690, { size: 40 }); R.pill(c, '정화', 650, 690, { size: 40, icon: '✨', fill: 'rgba(125,211,252,0.16)', stroke: '#7dd3fc', color: '#7dd3fc' }); c.restore(); }
    });
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '🌊', name: '물기둥', val: '점선 원 밖으로' },
    { icon: '🌊', name: '거대 파도', val: '붉은 띠 옆으로' },
    { icon: '🎵', name: '고래의 노래', val: '원 밖 · 정화' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.7], [3.3, 'splash', 0.9], [5.0, 'tick', 0.7], [6.3, 'splash', 0.9], [8.2, 'swirl', 0.8], [9.0, 'swirl', 0.8], [10.1, 'heal', 0.6], [11.1, 'ding', 0.8]],
};
