// #37 PC·모바일 조작 총정리 — 2026-12-27. PC(WASD·방향키·우클릭·좌클릭 따라가기) → 모바일(누른 채 끌기·톡 눌러 따라가기) → 단축키(M·E·K)
window.REEL = {
  file: '2026-12-27-조작총정리',
  duration: 15.0,
  emojis: ['🕹️', '😵', '🗺️', '😀', '⚔️', '🖥️', '📱', '⌨️', '👆'],
  hook: { lines: ['PC와 모바일', '*조작이 헷갈려요?'], emoji: '🕹️' },
  badge: { icon: '🕹️', name: '조작 총정리', sub: 'PC · 모바일 · 단축키' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 3.3, '*PC', 'WASD · 방향키로 이동'],
    [3.4, 4.7, '*우클릭 · 좌클릭', '이동 · 원을 따라가요'],
    [4.9, 6.8, '*모바일', '누른 채 끌면 조이스틱'],
    [6.9, 7.9, '*톡 누르면', '원을 따라가요'],
    [8.1, 10.9, '*단축키', 'M · E · K'],
  ],
  stage(ctx, t, R) {
    const lerp = R.lerp, clamp = R.clamp, ease = R.easeInOut, easeOut = R.easeOut;
    const seg = (t0, t1, fn) => { if (t < t0 || t >= t1) return; ctx.save(); ctx.globalAlpha = R.fade(t, t0, t1, 0.25, 0.2); fn(t - t0); ctx.restore(); };
    const path = (pts, u) => { // [[시각, x, y], ...] 사이를 부드럽게 잇는다
      if (u <= pts[0][0]) return [pts[0][1], pts[0][2]];
      for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) { const k = ease((u - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return [lerp(pts[i - 1][1], pts[i][1], k), lerp(pts[i - 1][2], pts[i][2], k)]; }
      const l = pts[pts.length - 1]; return [l[1], l[2]];
    };
    const keycap = (x, y, s, label, on, o = {}) => {
      const dy = on ? 6 : 0;
      ctx.save(); R.panel(ctx, x - s / 2, y - s / 2 + 10, s, s, { r: 22, fill: '#0b1220', stroke: null });
      R.panel(ctx, x - s / 2, y - s / 2 + dy, s, s, { r: 22, fill: on ? 'rgba(63,182,139,0.85)' : 'linear-gradient(#222)' && 'rgba(38,52,76,0.98)', stroke: on ? R.MINT : 'rgba(255,255,255,0.28)', lw: 3 });
      R.text(ctx, label, x, y + dy - 2, { size: o.size ?? s * 0.46, weight: 900, color: on ? '#07261c' : R.WHITE }); ctx.restore();
    };
    const arrowKey = (x, y, s, dir, on) => {
      keycap(x, y, s, '', on); const dy = on ? 6 : 0; ctx.save(); ctx.translate(x, y + dy); ctx.rotate({ up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[dir]);
      ctx.fillStyle = on ? '#07261c' : R.WHITE; ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.22); ctx.lineTo(s * 0.24, 0); ctx.lineTo(-s * 0.2, s * 0.22); ctx.closePath(); ctx.fill(); ctx.restore();
    };
    const cursor = (x, y, k = 1) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#0b1220'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 54); ctx.lineTo(14, 42); ctx.lineTo(26, 66); ctx.lineTo(36, 60); ctx.lineTo(24, 38); ctx.lineTo(42, 36); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); };
    // 1) PC: 키보드로 이동 → 마우스 우클릭 이동 → 원 좌클릭 따라가기
    seg(1.6, 4.8, (u) => {
      const keyPhase = u < 1.7;
      R.arena(ctx, { x: 80, y: 560, w: 920, h: 330 }, (c, w, h) => {
        const pts = keyPhase ? [[0, 200, 220], [0.5, 360, 120], [0.9, 560, 120], [1.3, 560, 240], [1.7, 420, 240]] : [[1.7, 420, 240], [2.1, 760, 150], [3.2, 760, 150]];
        let [x, y] = path(pts, u);
        let bot = null; if (!keyPhase) { bot = [lerp(780, 840, easeOut((u - 1.9) / 1.2)), 240 + Math.sin(u * 3) * 14]; if (u > 2.4) { const k = clamp((u - 2.4) / 0.8); x = lerp(x, bot[0] - 100, k); y = lerp(y, bot[1], k); } }
        if (bot) R.L.orb(c, bot[0], bot[1], 40, { level: 6, bg: '#d9534f', name: '다른 원', nameSize: 24 });
        R.L.orb(c, x, y, 46, { level: 10, me: true, name: '나', nameSize: 26 });
        if (!keyPhase && u < 2.2) { c.strokeStyle = `rgba(126,224,184,${1 - (u - 1.7) / 0.5})`; c.lineWidth = 6; c.beginPath(); c.arc(760, 150, 20 + (u - 1.7) * 140, 0, Math.PI * 2); c.stroke(); }
      });
      if (keyPhase) {
        // 앞 절반(0~0.9초)은 WASD, 뒤 절반(0.9~1.7초)은 방향키가 눌린다(원도 같은 방향으로 움직인다)
        const wasd = u < 0.9 ? (u < 0.45 ? 'w' : 'd') : null, arr = u < 0.9 ? null : (u < 1.3 ? 'down' : 'left');
        keycap(300, 985, 104, 'W', wasd === 'w'); keycap(188, 1100, 104, 'A', false); keycap(300, 1100, 104, 'S', false); keycap(412, 1100, 104, 'D', wasd === 'd');
        arrowKey(700, 985, 104, 'up', false); arrowKey(588, 1100, 104, 'left', arr === 'left'); arrowKey(700, 1100, 104, 'down', arr === 'down'); arrowKey(812, 1100, 104, 'right', false);
        R.text(ctx, 'WASD', 300, 1192, { size: 36, weight: 900, color: R.MINT }); R.text(ctx, '방향키', 700, 1192, { size: 36, weight: 900, color: R.MINT });
      } else {
        // 마우스: 우클릭(이동) → 좌클릭(따라가기)
        const left = u > 2.4, mx = 540, my = 1050;
        R.panel(ctx, mx - 70, my - 110, 140, 220, { r: 70, fill: 'rgba(38,52,76,0.98)', stroke: 'rgba(255,255,255,0.3)', lw: 3 });
        ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(mx - 2, my - 108, 4, 100);
        ctx.save(); ctx.beginPath(); ctx.roundRect(mx - 70, my - 110, 140, 220, 70); ctx.clip();
        ctx.fillStyle = left ? 'rgba(255,209,102,0.85)' : 'rgba(63,182,139,0.85)'; ctx.fillRect(left ? mx - 70 : mx + 2, my - 110, 68, 108); ctx.restore();
        R.text(ctx, left ? '좌클릭: 원을 따라가요' : '우클릭: 그 자리로 이동', mx, my + 150, { size: 38, weight: 900, color: left ? R.AMBER : R.MINT });
      }
    });
    // 2) 모바일: 누른 채 끌면 조이스틱 → 원을 톡 누르면 따라감
    seg(4.8, 8.0, (u) => {
      R.arena(ctx, { x: 290, y: 550, w: 500, h: 700 }, (c, w, h) => {
        const drag = u < 1.8;
        let [x, y] = drag ? path([[0, 250, 470], [0.5, 250, 470], [1.7, 360, 360]], u) : path([[1.8, 360, 360], [2.2, 360, 360], [3.2, 220, 200]], u);
        let bot = null; if (!drag) { bot = [160 + Math.sin(u * 2) * 14, 150 + Math.cos(u * 2.4) * 10]; if (u > 2.3) { const k = clamp((u - 2.3) / 0.9); x = lerp(360, bot[0] + 110, k); y = lerp(360, bot[1] + 70, k); } }
        if (bot) R.L.orb(c, bot[0], bot[1], 38, { level: 6, bg: '#d9534f', name: '다른 원', nameSize: 22 });
        R.L.orb(c, x, y, 46, { level: 10, me: true, name: '나', nameSize: 26 });
        if (drag && u > 0.35) { // 조이스틱: 누른 자리에 링, 끄는 만큼 손잡이가 움직임
          const cx = 250, cy = 560, k = clamp((u - 0.5) / 1.2), kx = cx + 50 * k, ky = cy - 56 * k;
          c.beginPath(); c.arc(cx, cy, 98, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fill(); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,0.3)'; c.stroke();
          c.beginPath(); c.arc(kx, ky, 42, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fill();
          c.beginPath(); c.arc(kx, ky, 66, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fill();
        }
        if (!drag && u > 2.0 && u < 2.7 && bot) { const k = (u - 2.0) / 0.7; c.strokeStyle = `rgba(126,224,184,${1 - k})`; c.lineWidth = 6; c.beginPath(); c.arc(bot[0], bot[1], 40 + k * 60, 0, Math.PI * 2); c.stroke(); }
      });
    });
    // 3) 단축키: 키캡 M · E · K와 하는 일
    seg(8.0, 11.0, (u) => {
      const items = [['M', '🗺️', '미니맵', 230], ['E', '😀', '이모트', 540], ['K', '⚔️', '스킬창', 850]];
      items.forEach(([k, e, nm, x], i) => {
        const a = easeOut((u - 0.25 * i) / 0.4); if (a <= 0) return; const on = (u - 0.25 * i) % 1.6 < 0.3 && u > 0.25 * i + 0.4;
        ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 40);
        keycap(x, 740, 190, k, on, { size: 100 });
        R.panel(ctx, x - 110, 900, 220, 200, { r: 30, fill: 'rgba(18,28,44,0.96)', stroke: 'rgba(126,224,184,0.35)', lw: 3 });
        if (k === 'M') { ctx.fillStyle = 'rgba(36,56,90,0.9)'; ctx.fillRect(x - 70, 930, 140, 110); for (let j = 0; j < 8; j++) { ctx.fillStyle = j % 3 ? '#ffd166' : '#ff7a7a'; ctx.beginPath(); ctx.arc(x - 55 + (j * 37) % 110, 945 + (j * 53) % 80, 6, 0, Math.PI * 2); ctx.fill(); } }
        else if (k === 'E') { R.emo(ctx, '😀', x, 985, 120); }
        else { for (let j = 0; j < 5; j++) { R.panel(ctx, x - 92 + j * 38, 960, 32, 32, { r: 8, fill: 'rgba(255,255,255,0.12)', stroke: 'rgba(255,255,255,0.25)', lw: 2 }); } R.emo(ctx, '⚔️', x, 1030, 56); }
        R.line(ctx, [e, nm], x, 1150, { size: 38, weight: 900, color: R.AMBER, gap: 10 }); ctx.restore();
      });
    });
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '🖥️', name: 'PC', val: 'WASD · 방향키 · 우클릭' },
    { icon: '📱', name: '모바일', val: '누른 채 끌기 · 탭' },
    { icon: '⌨️', name: '단축키', val: 'M · E · K' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'tick', 0.6], [2.0, 'tick', 0.6], [2.5, 'tick', 0.6], [3.3, 'pop', 0.8], [4.0, 'pop', 0.8], [4.9, 'whoosh', 0.6], [5.5, 'tick', 0.7], [6.9, 'pop', 0.9], [8.1, 'tick', 0.9], [8.6, 'tick', 0.9], [9.1, 'tick', 0.9], [11.1, 'ding', 0.8]],
};
