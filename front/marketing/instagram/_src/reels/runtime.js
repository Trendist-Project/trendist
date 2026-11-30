// 릴스 공통 도구: 배경·자막·배지·정보 카드·마지막 안내와, 게임의 스킬 연출(SkillFxLayer)을 그리는 스킬 시연(R.motion).
// 각 릴스는 reels/reelNN-*.js 에서 window.REEL = { ... } 를 정의한다(양식은 reels/README.md).
(() => {
  const W = 1080, H = 1920, G = window.Game, L = window.L;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const easeOut = (x) => 1 - (1 - clamp(x)) ** 3;
  const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
  const fade = (t, a, b, inMs = 0.35, outMs = 0.35) => clamp((t - a) / inMs) * clamp((b - t) / outMs); // a~b 사이 보이고 앞뒤로 서서히
  const MINT = '#7ee0b8', AMBER = '#ffd166', RED = '#ff7a7a', WHITE = '#f4f8fc', MUTED = '#9fb0c6';
  const FONT = '"Noto Sans KR", sans-serif';

  // ---- 이모지(Twemoji 그림) ----
  const TW = 'node_modules/@twemoji/svg/';
  const emoCache = new Map();
  const cpOf = (ch) => Array.from(ch).map((c) => c.codePointAt(0).toString(16)).filter((h) => h !== 'fe0f').join('-');
  function emoImg(ch) {
    let im = emoCache.get(ch);
    if (!im) { im = new Image(); im.src = TW + cpOf(ch) + '.svg'; emoCache.set(ch, im); }
    return im;
  }
  function emo(ctx, ch, x, y, size, align = 'center') {
    const im = emoImg(ch);
    if (!im.complete || !im.naturalWidth) return;
    const dx = align === 'center' ? -size / 2 : align === 'right' ? -size : 0;
    ctx.drawImage(im, x + dx, y - size / 2, size, size);
  }
  const logoImg = new Image(); logoImg.src = '../../../public/logo.png';
  const bossImgs = {};
  function boss(name) { // front/public/monsters/<name>.svg
    if (!bossImgs[name]) { const im = new Image(); im.src = `../../../public/monsters/${name}.svg`; bossImgs[name] = im; }
    return bossImgs[name];
  }

  // ---- 글자·도형 ----
  function text(ctx, str, x, y, o = {}) {
    const { size = 44, weight = 700, color = WHITE, align = 'center', base = 'middle', stroke = null, alpha = 1, spacing = 0, maxW } = o;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = base;
    if (spacing) ctx.letterSpacing = spacing + 'px';
    if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.22; ctx.strokeStyle = stroke; ctx.strokeText(str, x, y, maxW); }
    ctx.fillStyle = color; ctx.fillText(str, x, y, maxW); ctx.restore();
  }
  /** 이모지와 글자를 한 줄로 가운데 맞춰 그린다. parts: ['🔥', '글자', ...] (이모지는 한 글자 단위 요소) */
  function line(ctx, parts, cx, y, o = {}) {
    const { size = 44, weight = 700, color = WHITE, gap = 10 } = o;
    ctx.save(); ctx.font = `${weight} ${size}px ${FONT}`;
    const isEmo = (p) => /\p{Extended_Pictographic}/u.test(p) && p.length <= 4 && !/[가-힣A-Za-z0-9]/.test(p);
    const widths = parts.map((p) => (isEmo(p) ? size * 1.05 : ctx.measureText(p).width));
    const total = widths.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
    let x = cx - total / 2;
    parts.forEach((p, i) => {
      if (isEmo(p)) emo(ctx, p, x + widths[i] / 2, y, size * 1.05);
      else text(ctx, p, x, y, { ...o, align: 'left', size, weight, color });
      x += widths[i] + gap;
    });
    ctx.restore();
  }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function panel(ctx, x, y, w, h, o = {}) {
    const { r = 36, fill = 'rgba(22,32,48,0.92)', stroke = 'rgba(255,255,255,0.14)', lw = 2, alpha = 1 } = o;
    ctx.save(); ctx.globalAlpha *= alpha; rrect(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } ctx.restore();
  }
  function pill(ctx, str, cx, cy, o = {}) {
    const { size = 40, fill = 'rgba(63,182,139,0.18)', stroke = MINT, color = MINT, padX = 34, h = size * 1.9, alpha = 1, icon = null, weight = 900 } = o;
    ctx.save(); ctx.font = `${weight} ${size}px ${FONT}`;
    const tw = ctx.measureText(str).width, iw = icon ? size * 1.2 : 0, w = tw + padX * 2 + iw;
    ctx.globalAlpha *= alpha; rrect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = 3; ctx.strokeStyle = stroke; ctx.stroke(); }
    if (icon) emo(ctx, icon, cx - w / 2 + padX + size * 0.5, cy, size * 1.05);
    text(ctx, str, cx - w / 2 + padX + iw + tw / 2, cy, { size, weight, color }); ctx.restore();
    return w;
  }

  // ---- 배경: 짙은 남색 + 민트 빛 + 격자(예시 영상과 같은 분위기) ----
  function bg(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1a2c'); g.addColorStop(0.5, '#0a1626'); g.addColorStop(1, '#070d18');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const pulse = 0.9 + 0.1 * Math.sin(t * 1.6);
    const r = ctx.createRadialGradient(W / 2, 760, 40, W / 2, 760, 980 * pulse);
    r.addColorStop(0, 'rgba(63,182,139,0.30)'); r.addColorStop(0.55, 'rgba(34,110,110,0.12)'); r.addColorStop(1, 'rgba(10,22,38,0)');
    ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.045)'; ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 72) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 72) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  }

  // ---- 위쪽 배지(요소 이름·해금·쿨타임), 아래 자막, 정보 카드, 마지막 안내 ----
  function badge(ctx, b, t, alpha = 1) {
    if (!b) return;
    const a = alpha * clamp(t / 0.5), dy = (1 - easeOut(t / 0.6)) * -26;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, dy);
    if (b.kicker) text(ctx, b.kicker, W / 2, 322, { size: 40, weight: 700, color: MUTED });
    pill(ctx, b.name, W / 2, 392, { size: 58, icon: b.icon, padX: 40, fill: 'rgba(63,182,139,0.16)' });
    if (b.sub) text(ctx, b.sub, W / 2, 478, { size: 40, weight: 700, color: AMBER });
    ctx.restore();
  }
  /** 자막 한 묶음: lines는 글자 줄 배열이고, 앞이 '*'이면 강조색(민트). 아래쪽 안전 영역(1480 이내)에 둔다 */
  function caption(ctx, lines, t0, t1, t, y = 1400) {
    const a = fade(t, t0, t1, 0.3, 0.25); if (a <= 0) return;
    const slide = (1 - easeOut((t - t0) / 0.4)) * 24;
    ctx.save(); ctx.globalAlpha = a;
    lines.forEach((ln, i) => {
      const em = ln.startsWith('*'), s = em ? ln.slice(1) : ln;
      text(ctx, s, W / 2, y + i * 76 + slide, { size: 62, weight: 900, color: em ? MINT : WHITE, stroke: 'rgba(0,0,0,.55)' });
    });
    ctx.restore();
  }
  function infoCard(ctx, info, t) {
    const a = fade(t, info.t0, info.t1 ?? 16.2, 0.45, 0.3); if (a <= 0) return;
    const rows = info.rows, rh = 118, hh = 130, h = hh + rows.length * rh + 30, w = 900, x = (W - w) / 2, y0 = 760 - h / 2 + 40;
    const slide = (1 - easeOut((t - info.t0) / 0.5)) * 60;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, slide);
    panel(ctx, x, y0, w, h, { r: 44, fill: 'rgba(14,24,40,0.96)', stroke: 'rgba(126,224,184,0.45)', lw: 3 });
    const tm = /^(\p{Extended_Pictographic})\s*(.*)$/u.exec(info.title);
    if (tm) line(ctx, [tm[1], tm[2]], W / 2, y0 + 68, { size: 52, weight: 900, color: MINT }); else text(ctx, info.title, W / 2, y0 + 68, { size: 52, weight: 900, color: MINT });
    rows.forEach((r, i) => {
      const yy = y0 + hh + i * rh + rh / 2 - 8;
      if (i > 0) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x + 50, yy - rh / 2, w - 100, 2); }
      if (r.icon) emo(ctx, r.icon, x + 90, yy, 62);
      text(ctx, r.name, x + (r.icon ? 150 : 60), yy, { size: 50, weight: 900, align: 'left' });
      text(ctx, r.val, x + w - 60, yy, { size: 44, weight: 700, color: r.hot ? AMBER : MUTED, align: 'right' });
    });
    ctx.restore();
  }
  /** 짧은 마무리(약 1.5초): 저장·공유를 권하고 로고·주소를 보인다. 시간이 짧아 다시 처음으로 이어지기 쉽다 */
  function cta(ctx, t, t0) {
    const a = easeOut((t - t0) / 0.4); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(7,13,24,0.95)'; ctx.fillRect(0, 0, W, H);
    ctx.translate(0, (1 - a) * 24);
    const im = logoImg; if (im.complete && im.naturalWidth) ctx.drawImage(im, W / 2 - 70, 640, 140, 140);
    text(ctx, 'Trendist', W / 2, 850, { size: 92, weight: 900 });
    text(ctx, '트랜드를 아는 자, 커진다.', W / 2, 940, { size: 50, weight: 900, color: MINT });
    pill(ctx, 'trendist.kr', W / 2, 1060, { size: 52, fill: MINT, stroke: null, color: '#07261c', padX: 60 });
    text(ctx, '설치 없이 · 가입 없이 · 바로 시작', W / 2, 1160, { size: 36, weight: 700, color: MUTED });
    line(ctx, ['📌', '저장해 두고', '🔁', '친구에게 보내기'], W / 2, 1262, { size: 40, weight: 900, color: AMBER, gap: 14 });
    ctx.restore();
  }
  /** 첫 1.6초 훅: 화면 한가운데에 큰 한 문장. 바로 보여 주고(페이드 없이 톡 튀어나옴) 배지 자리로 올라간다 */
  function hook(ctx, h, t) {
    if (!h || t > 2.1) return;
    const pop = t < 0.18 ? 0.86 + 0.14 * (t / 0.18) : 1, up = easeInOut((t - 1.5) / 0.5), a = t < 1.6 ? 1 : 1 - easeOut((t - 1.6) / 0.5);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, lerp(900, 420, up)); ctx.scale(pop * lerp(1, 0.72, up), pop * lerp(1, 0.72, up));
    (h.lines || []).forEach((ln, i, arr) => {
      const em = ln.startsWith('*'), str = em ? ln.slice(1) : ln;
      text(ctx, str, 0, (i - (arr.length - 1) / 2) * 120, { size: h.size ?? 96, weight: 900, color: em ? MINT : WHITE, stroke: 'rgba(0,0,0,.6)' });
    });
    if (h.emoji) emo(ctx, h.emoji, 0, -((h.lines || []).length) * 70 - 90, 120);
    ctx.restore();
  }
  /** 몇 번째 항목인지 보여 주는 박자 알약(1/3 · 2/3 · 3/3): 끝까지 보게 하는 장치 */
  function beats(ctx, n, cur, y = 1318) {
    const gap = 70, x0 = W / 2 - ((n - 1) * gap) / 2;
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(x0 + i * gap, y, i === cur ? 14 : 9, 0, Math.PI * 2); ctx.fillStyle = i === cur ? AMBER : 'rgba(255,255,255,0.28)'; ctx.fill(); }
  }
  /** 위쪽 진행 막대(인스타 UI 아래 262px): 영상이 어디까지 왔는지 */
  function progress(ctx, t, dur) {
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(80, 268, W - 160, 8);
    ctx.fillStyle = MINT; ctx.fillRect(80, 268, (W - 160) * clamp(t / dur), 8);
  }

  // ---- 아레나 창 ----
  /** 둥근 아레나 창을 그리고 그 안 좌표계(0,0)~(w,h)로 ctx를 옮겨 fn을 부른다 */
  function arena(ctx, rect, fn, o = {}) {
    const { x, y, w, h } = rect;
    ctx.save(); rrect(ctx, x, y, w, h, 40); ctx.clip();
    ctx.translate(x, y);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#24385a'); g.addColorStop(1, '#1b2b46'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2;
    const gs = o.grid ?? 64; for (let gx = 0; gx <= w; gx += gs) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); } for (let gy = 0; gy <= h; gy += gs) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }
    fn(ctx, w, h); ctx.restore();
    ctx.save(); rrect(ctx, x, y, w, h, 40); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(126,224,184,0.45)'; ctx.stroke(); ctx.restore();
  }

  // ---- 스킬 시연: SkillMotion(관리자 모션 미리보기)과 같은 규칙으로 SkillFxLayer를 돌린다 ----
  // script: [[ms, 동작], ...] (동작: SkillFx 신호 또는 {op:'pull'|'reset'|'dash'|'inv'|'heal'|'view'}). 좌표는 300×190 논리 공간(왼쪽 나, 오른쪽 상대).
  const LW = 300, LH = 190, LY = 100, LR = 26, A0 = 70, B0 = 230;
  const motions = new Map();
  function makeMotion(script, o) {
    const fx = new G.SkillFxLayer(false), hp = new G.HpLayer(false), steps = script.slice().sort((u, v) => u[0] - v[0]);
    const st = { done: 0, view: 'mine', caption: '', ax: o.ax ?? A0, bx: o.bx ?? B0, bFrom: o.bx ?? B0, bTo: o.bx ?? B0, bAt: 0, bMs: 1, dash: null, inv: null, steps, fx, hp };
    return st;
  }
  function motion(ctx, key, script, tMs, rect, o = {}) {
    let m = motions.get(key); if (!m || m.lastMs > tMs) { m = makeMotion(script, o); motions.set(key, m); }
    m.lastMs = tMs; const now = window.__clock; // 게임 연출은 performance.now를 쓰므로 렌더러가 가짜 시계를 준다
    const { fx, hp } = m, base = now - tMs;
    const pos = (e) => (e === 1 ? (m.view === 'theirs' ? null : { x: m.ax, y: LY, r: LR }) : e === 2 ? { x: m.bx, y: LY, r: LR } : null);
    const run = (a, at) => {
      if ('op' in a) {
        if (a.op === 'pull') { m.bFrom = m.bx; m.bTo = a.to; m.bAt = at; m.bMs = a.ms; }
        else if (a.op === 'reset') { m.ax = o.ax ?? A0; m.bx = o.bx ?? B0; m.bFrom = m.bx; m.bTo = m.bx; m.dash = null; m.inv = null; }
        else if (a.op === 'dash') m.dash = { at, ms: a.ms };
        else if (a.op === 'inv') m.inv = { at, ms: a.ms };
        else if (a.op === 'heal') hp.healPop(1);
        else if (a.op === 'view') { m.view = a.v; m.caption = a.text; }
        return;
      }
      if (a.id === 'barrier' || a.id === 'barrierHit') hp.setBarrier(a.e, a.pct); else if (a.id === 'barrierEnd') hp.setBarrier(a.e, 0);
      fx.show(a, at);
    };
    while (m.done < m.steps.length && m.steps[m.done][0] <= tMs) { const [at, a] = m.steps[m.done]; run(a, base + at); m.done++; }
    const tn = base + tMs;
    if (m.bMs > 0 && m.bTo !== m.bFrom) m.bx = m.bFrom + (m.bTo - m.bFrom) * easeOut((tn - m.bAt) / m.bMs);
    if (m.dash) m.ax = (o.ax ?? A0) + 150 * easeOut((tn - m.dash.at) / (m.dash.ms * 0.8));
    arena(ctx, rect, (c, w, h) => {
      const k = w / LW; c.scale(k, k);
      if (m.dash && tn - m.dash.at < m.dash.ms + 400) {
        const t = tn - m.dash.at, kk = Math.max(0, 1 - Math.max(0, t - m.dash.ms) / 400);
        c.strokeStyle = `rgba(127,219,255,${0.5 * kk})`; c.lineWidth = 8; c.beginPath(); c.arc(m.ax, LY, LR + 4, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = `rgba(220,245,255,${0.8 * kk})`; c.lineWidth = 2; c.lineCap = 'round';
        for (let i = -2; i <= 2; i++) { const len = 40 + 25 * Math.abs(i % 2), yy = LY + i * 9; c.beginPath(); c.moveTo(m.ax - LR - 4, yy); c.lineTo(m.ax - LR - 4 - len * Math.min(1, t / 250), yy); c.stroke(); }
      }
      const theirs = m.view === 'theirs', sp = fx.stealthProgress(1, tn);
      const meCol = o.me ?? ['#2f9e6f', '#0f3d2b'], foeCol = o.foe ?? ['#c9794a', '#5a2f12'];
      const circle = (x, col, label, alpha = 1) => {
        c.globalAlpha = alpha; c.beginPath(); c.arc(x, LY, LR, 0, Math.PI * 2); c.fillStyle = col[0]; c.fill(); c.lineWidth = 3; c.strokeStyle = col[1]; c.stroke();
        c.fillStyle = '#fff'; c.font = `700 14px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x, LY); c.globalAlpha = 1;
      };
      circle(m.bx, theirs ? meCol : foeCol, theirs ? (o.meLabel ?? '나') : (o.foeLabel ?? '상대'));
      if (!theirs) circle(m.ax, meCol, o.meLabel ?? '나', 1 - 0.8 * sp);
      if (!theirs && sp >= 1) fx.drawStealthRing(c, m.ax, LY, LR, tn, 1);
      if (m.inv) { const left = m.inv.ms - (tn - m.inv.at); if (left > 0) { c.save(); c.globalAlpha = Math.min(1, left / 300) * 0.95; G.paintInvincible(c, m.ax, LY, LR + 6, tn, 1); c.restore(); } }
      if (o.hpBar) hp.drawBar(c, { e: 1, x: m.ax, y: LY, r: LR }, 1, tn);
      fx.drawActive(c, tn, 1, (e) => pos(e));
      hp.drawPops(c, tn, 1, (e) => pos(e));
      if (m.caption) { c.font = `700 11px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const tw = c.measureText(m.caption).width + 16; c.fillStyle = 'rgba(8,12,20,.78)'; c.fillRect(LW / 2 - tw / 2, 8, tw, 22); c.fillStyle = '#dbe7ff'; c.fillText(m.caption, LW / 2, 19); }
    });
  }

  // ---- 한 프레임 ----
  const STAGE = { x: 80, y: 540, w: 920, h: 740 };       // 가운데 시연 영역(아레나 창은 이 안)
  const ARENA = { x: 80, y: 640, w: 920, h: 582 };       // 스킬 시연용 300×190 비율
  const DUR = 15.0;
  function draw(ctx, t) {
    const r = window.REEL, dur = r.duration ?? DUR;
    bg(ctx, t);
    progress(ctx, t, dur);
    badge(ctx, r.badge, t - 1.5, 1);
    r.stage && r.stage(ctx, t, R);
    if (r.beats && t < (r.info?.t0 ?? 1e9)) beats(ctx, r.beats.n, r.beats.at(t));
    (r.caps || []).forEach(([t0, t1, ...lines]) => caption(ctx, lines, t0, t1, t));
    if (r.info) infoCard(ctx, r.info, t);
    hook(ctx, r.hook, t);
    cta(ctx, t, r.ctaAt ?? dur - 1.6);
  }
  /** 마지막 0.35초는 첫 장면(훅)으로 이어 붙여 끝나자마자 다시 시작하는 것처럼 보이게 한다(반복 시청) */
  function frame(ctx, t) {
    const r = window.REEL, dur = r.duration ?? DUR, k = clamp((t - (dur - 0.35)) / 0.35);
    draw(ctx, t);
    if (k > 0) { ctx.save(); ctx.globalAlpha = k; draw(ctx, 0.12 * k); ctx.restore(); }
  }

  const R = { DUR, hook, beats, progress, W, H, G, L, clamp, lerp, easeOut, easeInOut, fade, MINT, AMBER, RED, WHITE, MUTED, FONT, emo, text, line, panel, pill, rrect, arena, motion, boss, frame, STAGE, ARENA, bg, caption, infoCard, cta, badge };
  window.R = R;

  // ---- 시작: 글꼴·그림을 다 불러온 뒤 알린다 ----
  R.boot = async () => {
    const r = window.REEL;
    await Promise.all(['400', '700', '900'].map((w) => document.fonts.load(`${w} 40px "Noto Sans KR"`, '가나다Ab12')));
    const emos = new Set(['💥', '🔥', '📌', '🔁', ...(r.emojis || []), ...(r.badge?.icon ? [r.badge.icon] : []), ...((r.info?.rows || []).map((x) => x.icon).filter(Boolean))]);
    await Promise.all([...emos].map((e) => new Promise((res) => { const im = emoImg(e); if (im.complete) res(); else { im.onload = res; im.onerror = res; } })));
    await new Promise((res) => { if (logoImg.complete) res(); else { logoImg.onload = res; logoImg.onerror = res; } });
    await Promise.all((r.bosses || []).map((b) => new Promise((res) => { const im = boss(b); if (im.complete) res(); else { im.onload = res; im.onerror = res; } })));
    if (r.preload) await r.preload(R);
    window.__ready = true;
  };
  window.__render = (t) => { const ctx = document.getElementById('c').getContext('2d'); ctx.clearRect(0, 0, W, H); frame(ctx, t); };
})();
