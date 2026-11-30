// #36 스킬창(K)·5칸 장착 — 2026-12-26. 3박자: K로 열기 → 스킬을 칸에 끼우기 → 칸을 눌러 자리 바꾸기·키 바꾸기. 스킬창은 캔버스로 단순화해 그린다.
const SK = { dash: ['⚡', '대시', '기본'], inv: ['🛡', '무적', 'Lv.4'], hook: ['🪝', '쇠창살', 'Lv.7'], slow: ['🧊', '슬로우', 'Lv.10'], stealth: ['👻', '은신', 'Lv.13'], repel: ['🌀', '반발', 'Lv.16'] };
const LIST = ['inv', 'hook', 'slow', 'stealth', 'repel', 'dash'];
const WX = 90, WY = 585, WW = 900;           // 스킬창 바깥 틀
const SLOT = { x0: 130, y: 720, s: 146, gap: 20 }; // 장착 칸 5개
const slotX = (i) => SLOT.x0 + i * (SLOT.s + SLOT.gap);
const tileXY = (i) => ({ x: 130 + (i % 3) * 285, y: 1010 + Math.floor(i / 3) * 140, w: 265, h: 120 });

// 시각 t에 칸에 든 스킬과 칸 키
const slots = (t) => (t < 7.2 ? ['dash', null, null, null, null] : t < 9.4 ? ['dash', 'hook', null, null, null] : ['dash', null, 'hook', null, null]);
const keyOf = (i, t) => (i === 2 && t >= 10.0 ? 'Q' : ['Space', '1', '2', '3', '4'][i]);

window.REEL = {
  file: '2026-12-26-스킬장착',
  duration: 15.0,
  emojis: ['⚡', '🛡', '🪝', '🧊', '👻', '🌀', '⚔️', '⌨️', '🧩', '🔁', '🤖'],
  hook: { lines: ['스킬은 5칸뿐,', '*뭘 끼울까?'], emoji: '⚔️' },
  badge: { icon: '⚔️', name: '스킬 장착 3단계', sub: '열고 · 끼우고 · 바꾼다' },
  beats: { n: 3, at: (t) => (t < 4.8 ? 0 : t < 8.0 ? 1 : 2) },
  caps: [
    [1.7, 4.7, '*K 키로 스킬창 열기', '장착 칸은 5개예요'],
    [4.9, 7.9, '*스킬을 눌러 끼우기', '노랗게 뜬 칸을 누르면 들어가요'],
    [8.1, 10.9, '*칸을 눌러 자리 바꾸기', '키도 칸마다 바꿀 수 있어요'],
    [11.2, 13.4, '*자동 장착 버튼', '해금 순서대로 채워 줘요'],
  ],
  stage(ctx, t, R) {
    if (t < 1.6 || t >= 11.0) return;
    const a = R.fade(t, 1.6, 11.0, 0.2, 0.3);
    ctx.save(); ctx.globalAlpha = a;
    // 1) K 키 눌림(1.8~2.7초) 뒤 스킬창이 열린다
    const open = R.easeOut((t - 2.4) / 0.5);
    if (t < 3.0) {
      const press = t > 2.0 && t < 2.35 ? 0.9 : 1, kk = 1 - R.easeOut((t - 2.55) / 0.35);
      ctx.save(); ctx.translate(R.W / 2, 900); ctx.scale(press, press); ctx.globalAlpha *= Math.max(0, kk);
      R.panel(ctx, -130, -130, 260, 260, { r: 44, fill: '#1e2c44', stroke: R.MINT, lw: 5 }); R.text(ctx, 'K', 0, -6, { size: 150, weight: 900 }); ctx.restore();
    }
    if (open > 0) {
      ctx.save(); ctx.globalAlpha *= open; ctx.translate(0, (1 - open) * 40);
      // 틀·제목
      R.panel(ctx, WX, WY, WW, 740, { r: 44, fill: 'rgba(14,24,40,0.97)', stroke: 'rgba(126,224,184,0.5)', lw: 3 });
      R.text(ctx, '스킬 (K)', WX + 50, WY + 56, { size: 44, weight: 900, align: 'left' });
      R.text(ctx, '장착 칸', WX + 50, WY + 112, { size: 32, weight: 700, color: R.MUTED, align: 'left' });
      const cur = slots(t);
      // 선택·강조 상태
      const hl = new Set(); let sel = null, flying = null;
      if (t >= 5.3 && t < 7.2) { [1, 2, 3, 4].forEach((i) => hl.add(i)); sel = 'hook'; }
      else if (t >= 5.0 && t < 5.3) sel = 'hook';
      if (t >= 6.6 && t < 7.2) flying = { from: tileXY(LIST.indexOf('hook')), to: slotX(1), k: R.easeInOut((t - 6.6) / 0.55) };
      if (t >= 8.4 && t < 9.4) { [0, 2, 3, 4].forEach((i) => hl.add(i)); }
      const pop = (t0) => 1 + 0.18 * Math.max(0, 1 - Math.abs(t - t0 - 0.12) / 0.25);
      for (let i = 0; i < 5; i++) {
        const x = slotX(i), y = SLOT.y, on = hl.has(i), sk = cur[i], pulse = on ? 0.55 + 0.45 * Math.sin(t * 10) : 0;
        const sc = (i === 1 && sk && t >= 7.2 && t < 7.6 ? pop(7.2) : i === 2 && sk && t >= 9.4 && t < 9.8 ? pop(9.4) : 1);
        ctx.save(); ctx.translate(x + SLOT.s / 2, y + SLOT.s / 2); ctx.scale(sc, sc);
        R.panel(ctx, -SLOT.s / 2, -SLOT.s / 2, SLOT.s, SLOT.s, { r: 26, fill: on ? `rgba(255,209,102,${0.12 + 0.12 * pulse})` : 'rgba(255,255,255,0.05)', stroke: on ? R.AMBER : 'rgba(255,255,255,0.22)', lw: on ? 5 : 3 });
        if (sk && !(flying && i === 1)) R.emo(ctx, SK[sk][0], 0, 0, 92);
        ctx.restore();
        // 칸 아래 키 모양
        const kv = keyOf(i, t), chg = i === 2 && t > 9.8 && t < 10.4;
        R.panel(ctx, x + 10, y + SLOT.s + 16, SLOT.s - 20, 52, { r: 14, fill: chg ? 'rgba(255,209,102,0.2)' : 'rgba(255,255,255,0.06)', stroke: chg ? R.AMBER : 'rgba(255,255,255,0.2)', lw: 2 });
        R.text(ctx, kv, x + SLOT.s / 2, y + SLOT.s + 43, { size: kv.length > 3 ? 28 : 34, weight: 900, color: chg ? R.AMBER : R.WHITE });
      }
      R.text(ctx, '해금된 스킬', WX + 50, 968, { size: 32, weight: 700, color: R.MUTED, align: 'left' });
      LIST.forEach((id, i) => {
        const p = tileXY(i), s = SK[id], chosen = sel === id, used = cur.includes(id) && id !== 'dash';
        R.panel(ctx, p.x, p.y, p.w, p.h, { r: 24, fill: chosen ? 'rgba(255,209,102,0.14)' : 'rgba(255,255,255,0.05)', stroke: chosen ? R.AMBER : 'rgba(255,255,255,0.18)', lw: chosen ? 4 : 2 });
        ctx.save(); ctx.globalAlpha *= used ? 0.4 : 1;
        R.emo(ctx, s[0], p.x + 58, p.y + p.h / 2, 64); R.text(ctx, s[1], p.x + 108, p.y + p.h / 2 - 16, { size: 38, weight: 900, align: 'left' }); R.text(ctx, s[2], p.x + 108, p.y + p.h / 2 + 26, { size: 30, weight: 700, color: R.AMBER, align: 'left' });
        ctx.restore();
      });
      // 날아가는 스킬 아이콘(목록 → 칸)
      if (flying) { const f = flying, x = R.lerp(f.from.x + 58, f.to + SLOT.s / 2, f.k), y = R.lerp(f.from.y + f.from.h / 2, SLOT.y + SLOT.s / 2, f.k) - Math.sin(f.k * Math.PI) * 60; R.emo(ctx, SK.hook[0], x, y, 92); }
      // 손가락 클릭 점(눌리는 곳)
      const tap = (x, y, t0) => { const k = (t - t0) / 0.45; if (k < 0 || k > 1) return; ctx.save(); ctx.globalAlpha *= 1 - k; ctx.strokeStyle = R.AMBER; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 20 + 50 * k, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); };
      const t1 = tileXY(1); tap(t1.x + t1.w / 2, t1.y + t1.h / 2, 5.05); tap(slotX(1) + SLOT.s / 2, SLOT.y + SLOT.s / 2, 6.55);
      tap(slotX(1) + SLOT.s / 2, SLOT.y + SLOT.s / 2, 8.35); tap(slotX(2) + SLOT.s / 2, SLOT.y + SLOT.s / 2, 9.0); tap(slotX(2) + SLOT.s / 2, SLOT.y + SLOT.s + 42, 9.75);
      ctx.restore();
    }
    ctx.restore();
  },
  info: { t0: 11.0, t1: 13.6, title: '📌 저장해 두세요', rows: [
    { icon: '⌨️', name: '스킬창 열기', val: 'K 키' },
    { icon: '🧩', name: '장착 칸', val: '5개 · 1번 칸은 대시' },
    { icon: '🔁', name: '자리 바꾸기', val: '칸을 눌러 교환' },
  ] },
  cues: [[0.05, 'hit', 0.8], [1.6, 'whoosh', 0.6], [2.0, 'tick', 1.0], [2.5, 'pop', 0.8], [5.05, 'tick', 0.9], [6.6, 'whoosh', 0.6], [7.2, 'pop', 1.0], [8.35, 'tick', 0.9], [9.0, 'tick', 0.9], [9.4, 'pop', 0.9], [9.75, 'tick', 0.9], [10.0, 'ding', 0.6], [11.1, 'ding', 0.8]],
};
