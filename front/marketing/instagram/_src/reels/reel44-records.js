// #44 내 기록과 설정 — 2027-01-03. 훅 → 3박자(내 정보·설정·계정 저장) → 저장용 정리 카드 → 짧은 마무리. 화면 속 닉네임·숫자는 예시값
(() => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const note = (R, c, a = 1) => R.text(c, '※ 예시 화면', R.W / 2, 1262, { size: 28, weight: 700, color: R.MUTED, alpha: 0.8 * a });
  window.REEL = {
    file: '2027-01-03-내기록과설정', duration: 15.0,
    emojis: ['📈', '🏅', '🎨', '📸', '🗺', '🏆', '💬', '🔔', '🔊', '☁️', '📱', '💻', '↔️', '👆'],
    hook: { lines: ['내 기록은', '*어디서 볼까요?'], emoji: '📈' },
    badge: { icon: '📈', name: '내 기록과 설정', sub: '정보 · 설정 · 저장' },
    beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
    caps: [
      [1.7, 4.7, '*초상화·닉네임을 누르면', '기록·칭호·그래프가 열려요'],
      [4.9, 7.9, '*설정', '취향대로 켜고 꺼요'],
      [8.1, 10.9, '*계정에 저장돼요', '다른 기기에서도 이어져요'],
    ],
    stage(ctx, t, R) {
      const W = R.W, X = 110, Y = 610, PW = 860, PH = 640;
      const label = (t0, t1) => { if (t < t0 || t >= t1) return null; const a = R.fade(t, t0, t1, 0.25, 0.2); ctx.save(); ctx.globalAlpha = a; return a; };
      // 1박자: 내 정보 — 활동 기록·칭호·점수 추이 그래프·꾸미기·자랑하기 카드
      let a = label(1.6, 4.8);
      if (a != null) {
        const u = t - 1.6;
        R.panel(ctx, X, Y, PW, PH, { r: 30, fill: 'rgba(16,24,38,0.96)' });
        R.L.orb(ctx, X + 130, Y + 130, 76, { level: 8, me: true });
        R.text(ctx, '예시닉', X + 250, Y + 108, { size: 50, weight: 900, align: 'left' }); R.text(ctx, 'Lv.8', X + 250, Y + 164, { size: 32, weight: 700, color: R.MINT, align: 'left' });
        if (u < 1.0) { const k = Math.sin(clamp(u / 1.0) * Math.PI); ctx.save(); ctx.globalAlpha *= k; ctx.strokeStyle = R.AMBER; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(X + 130, Y + 130, 96 + 18 * k, 0, Math.PI * 2); ctx.stroke(); R.emo(ctx, '👆', X + 150, Y + 210, 64); ctx.restore(); }
        const chips = [['📈', '점수 추이'], ['🏅', '칭호'], ['🎨', '꾸미기'], ['📸', '자랑하기 카드']];
        chips.forEach(([ic, n], i) => { const k = R.easeOut((u - 0.9 - i * 0.12) / 0.3); ctx.save(); ctx.globalAlpha *= k; R.pill(ctx, n, X + 150 + (i % 2) * 330 + (i === 3 ? 20 : 0), Y + 236 + Math.floor(i / 2) * 78, { size: 32, icon: ic, padX: 22, h: 62, fill: 'rgba(255,255,255,0.06)', stroke: 'rgba(255,255,255,0.22)', color: '#dbe7ff', weight: 700 }); ctx.restore(); });
        // 점수 추이 그래프(예시)
        const gx = X + 50, gy = Y + 420, gw = PW - 100, gh = 160; R.panel(ctx, gx - 10, gy - 20, gw + 20, gh + 60, { r: 20, fill: '#0c141f', stroke: 'rgba(126,224,184,0.3)' });
        const pts = [0.1, 0.18, 0.15, 0.32, 0.4, 0.38, 0.62, 0.78], f = clamp((u - 1.2) / 1.4), n = f * (pts.length - 1);
        ctx.beginPath(); pts.forEach((v, i) => { if (i > n) return; const px = gx + (gw * i) / (pts.length - 1), py = gy + gh - v * gh; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
        const lastI = Math.floor(n), fr = n - lastI; if (lastI < pts.length - 1) { const v = pts[lastI] + (pts[lastI + 1] - pts[lastI]) * fr, px = gx + (gw * n) / (pts.length - 1); ctx.lineTo(px, gy + gh - v * gh); }
        ctx.lineWidth = 8; ctx.strokeStyle = R.MINT; ctx.lineJoin = 'round'; ctx.stroke();
        R.text(ctx, '점수 추이', gx + 6, gy - 4, { size: 26, weight: 700, color: R.MUTED, align: 'left' });
        note(R, ctx); ctx.restore();
      }
      // 2박자: 설정 — 미니맵·리더보드·채팅·키워드 알림·소리를 켜고 끈다
      a = label(4.8, 8.0);
      if (a != null) {
        const u = t - 4.8;
        R.panel(ctx, X, Y, PW, PH, { r: 30, fill: 'rgba(16,24,38,0.96)' });
        const rows = [['🗺', '미니맵', true], ['🏆', '리더보드', true], ['💬', '채팅', false], ['🔔', '키워드 알림', true], ['🔊', '소리', false]];
        rows.forEach(([ic, n, fin], i) => {
          const yy = Y + 40 + i * 112, k = R.easeOut((u - 0.15 * i) / 0.3); if (k <= 0) return;
          ctx.save(); ctx.globalAlpha *= k; ctx.translate((1 - k) * 40, 0);
          R.panel(ctx, X + 36, yy, PW - 72, 92, { r: 24, fill: 'rgba(255,255,255,0.05)', stroke: 'rgba(255,255,255,0.1)' });
          R.line(ctx, [ic, n], X + 160 + (n.length > 4 ? 40 : 0), yy + 46, { size: 40, weight: 900, gap: 14 });
          const flip = clamp((u - 1.0 - i * 0.18) / 0.25), on = fin ? (flip > 0 ? !(i % 2 === 0) : true) : (flip > 0 ? i % 2 === 0 : false), tx = X + PW - 160, ty = yy + 46;
          ctx.beginPath(); ctx.roundRect(tx - 54, ty - 26, 108, 52, 26); ctx.fillStyle = on ? R.MINT : 'rgba(255,255,255,0.18)'; ctx.fill();
          ctx.beginPath(); ctx.arc(on ? tx + 28 : tx - 28, ty, 20, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
        });
        note(R, ctx); ctx.restore();
      }
      // 3박자: 설정은 계정에 저장되어 다른 기기에서도 이어진다(키워드 알림만 이 브라우저)
      a = label(8.0, 11.0);
      if (a != null) {
        const u = t - 8.0, k = R.easeOut(u / 0.5);
        R.emo(ctx, '☁️', W / 2, 760, 200 * k);
        R.emo(ctx, '📱', 260, 1010, 170 * k); R.emo(ctx, '💻', 820, 1010, 170 * k);
        ctx.save(); ctx.strokeStyle = R.MINT; ctx.lineWidth = 6; ctx.setLineDash([16, 14]); ctx.lineDashOffset = -u * 60; ctx.globalAlpha *= k;
        ctx.beginPath(); ctx.moveTo(300, 930); ctx.quadraticCurveTo(360, 800, 440, 780); ctx.stroke(); ctx.beginPath(); ctx.moveTo(780, 930); ctx.quadraticCurveTo(720, 800, 640, 780); ctx.stroke(); ctx.restore();
        R.text(ctx, '계정에 저장', W / 2, 910, { size: 52, weight: 900, color: R.MINT, alpha: clamp((u - 0.4) / 0.4) });
        R.pill(ctx, '키워드 알림만 이 브라우저에 남아요', W / 2, 1190, { size: 34, icon: '🔔', padX: 28, fill: 'rgba(255,209,102,0.12)', stroke: R.AMBER, color: R.AMBER, alpha: clamp((u - 1.2) / 0.4) });
        ctx.restore();
      }
    },
    info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
      { icon: '📈', name: '내 정보', val: '기록 · 칭호 · 그래프' },
      { icon: '🗺', name: '설정', val: '미니맵 · 채팅 · 소리' },
      { icon: '☁️', name: '저장', val: '계정 · 알림은 브라우저', hot: true },
    ] },
    cues: [[0.05, 'hit', 0.7], [1.6, 'whoosh', 0.6], [2.0, 'pop', 0.7], [2.6, 'tick', 0.6], [3.0, 'tick', 0.6], [3.3, 'ding', 0.6], [5.0, 'tick', 0.6], [5.8, 'tick', 0.6], [6.0, 'tick', 0.6], [6.2, 'tick', 0.6], [6.4, 'tick', 0.6], [8.2, 'whoosh', 0.6], [8.9, 'swirl', 0.5], [9.5, 'pop', 0.7], [11.1, 'ding', 0.8]],
  };
})();
