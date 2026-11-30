"use strict";
var Game = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // bundle-entry.ts
  var bundle_entry_exports = {};
  __export(bundle_entry_exports, {
    BOT_BASE: () => BOT_BASE,
    HpLayer: () => HpLayer,
    MONSTER_ART_NOTE: () => MONSTER_ART_NOTE,
    SkillFxLayer: () => SkillFxLayer,
    TURTLE_BASE: () => TURTLE_BASE,
    borderLineWidth: () => borderLineWidth,
    drawTurtle: () => drawTurtle,
    paintInvincible: () => paintInvincible
  });

  // ../../../src/game/damageText.ts
  var SKINS = {
    hit: { top: "#fff1d6", mid: "#ffb347", bot: "#ff7a00", stroke: "#4d2000", glow: "rgba(255,140,20,0.6)" },
    crit: { top: "#fff2fb", mid: "#ff8fd6", bot: "#e5308e", stroke: "#47073a", glow: "rgba(255,80,190,0.75)", label: "CRITICAL" },
    taken: { top: "#f5ebff", mid: "#b98cff", bot: "#7a3fe0", stroke: "#26085a", glow: "rgba(150,90,255,0.7)" },
    other: { top: "#fff1d6", mid: "#ffb347", bot: "#ff7a00", stroke: "#4d2000", glow: "rgba(255,140,20,0.6)" },
    lose: { top: "#ffe6e9", mid: "#ff6577", bot: "#d9142d", stroke: "#4a0510", glow: "rgba(255,70,100,0.75)" }
    // 스킬로 키워드를 잃었다(충격파)
  };
  var clamp01 = (v) => Math.max(0, Math.min(1, v));
  var easeOut = (t) => 1 - (1 - t) * (1 - t);
  function sparkle(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
  }
  function drawDamage(ctx, text, x, y, p, kind, size, reduceMotion = false) {
    const skin = SKINS[kind], crit = kind === "crit";
    const popT = clamp01(p / 0.16), settleT = clamp01((p - 0.16) / 0.16);
    const over = crit ? 0.55 : 0.3;
    const scale = reduceMotion ? 1 : popT < 1 ? 0.35 + (1 + over - 0.35) * easeOut(popT) : 1 + over * (1 - easeOut(settleT));
    const rise = reduceMotion ? 0 : easeOut(clamp01(p / 0.9)) * size * 2.4;
    const alpha = p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35;
    const cx = x, cy = y - rise;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.font = `italic 900 ${size}px "Arial Black", Impact, system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    const chars = [...text], widths = chars.map((c) => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0);
    let ox = -total / 2;
    const grad = ctx.createLinearGradient(0, -size * 0.82, 0, size * 0.05);
    grad.addColorStop(0, skin.top);
    grad.addColorStop(0.45, skin.mid);
    grad.addColorStop(1, skin.bot);
    const outline = size * (crit ? 0.2 : 0.17);
    for (let i = 0; i < chars.length; i++) {
      const hopT = clamp01((p - 0.04 - i * 0.025) / 0.14);
      const hop = reduceMotion ? 0 : -Math.sin(hopT * Math.PI) * size * (crit ? 0.3 : 0.2);
      const gx = ox, gy = hop;
      ctx.lineWidth = outline * 2.1;
      ctx.strokeStyle = skin.glow;
      ctx.strokeText(chars[i], gx, gy);
      ctx.lineWidth = outline;
      ctx.strokeStyle = skin.stroke;
      ctx.strokeText(chars[i], gx, gy);
      ctx.fillStyle = grad;
      ctx.fillText(chars[i], gx, gy);
      ctx.save();
      ctx.globalAlpha *= 0.5;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.rect(gx, gy - size * 0.82, widths[i], size * 0.16);
      ctx.clip();
      ctx.fillText(chars[i], gx, gy);
      ctx.restore();
      ox += widths[i];
    }
    if (crit) {
      const ly = -size * 1;
      ctx.font = `italic 900 ${size * 0.34}px "Arial Black", Impact, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = size * 0.1;
      ctx.strokeStyle = skin.stroke;
      ctx.strokeText(skin.label ?? "", 0, ly);
      ctx.fillStyle = "#ffd3f0";
      ctx.fillText(skin.label ?? "", 0, ly);
      if (!reduceMotion) {
        const tw = clamp01(Math.sin(p * Math.PI * 4) * 0.5 + 0.5);
        sparkle(ctx, -total / 2 - size * 0.15, -size * 0.55, size * (0.16 + 0.1 * tw), "#ffffff");
        sparkle(ctx, total / 2 + size * 0.1, -size * 0.75, size * (0.12 + 0.12 * (1 - tw)), "#ffd3f0");
      }
    }
    ctx.restore();
  }

  // ../../../src/game/skillfx/common.ts
  var FX_CAP = 24;
  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function newSeed() {
    return Math.floor(Math.random() * 2 ** 31);
  }

  // ../../../src/game/skillfx/shocks.ts
  var SHOCK_FADE_MS = 250;
  var QUAKE_HIT_MS = 1400;
  var ShockFx = class {
    // 충격파에 맞은 원 번호 → 잃은 개수와 맞은 시각
    constructor(reducedMotion) {
      this.reducedMotion = reducedMotion;
      __publicField(this, "shocks", []);
      __publicField(this, "quakeHits", []);
    }
    clear() {
      this.shocks = [];
      this.quakeHits = [];
    }
    /** 반발(repel)·충격파(quake)가 퍼지기 시작했다 */
    add(fx, now) {
      if (this.shocks.length >= FX_CAP) this.shocks.shift();
      this.shocks.push({ x: fx.x, y: fx.y, r0: fx.r0, rMax: fx.rMax, speed: fx.speed, at: now, kind: fx.id === "quake" ? "quake" : "repel", seed: newSeed() });
    }
    /** 충격파가 원(t)에 닿았다 */
    addHit(fx, now) {
      if (this.quakeHits.length >= FX_CAP) this.quakeHits.shift();
      this.quakeHits.push({ t: fx.t, n: fx.n, at: now, seed: newSeed() });
    }
    drawShocks(ctx, now, z) {
      this.shocks = this.shocks.filter((s) => now - s.at < (s.rMax - s.r0) / s.speed * 1e3 + SHOCK_FADE_MS);
      for (const s of this.shocks) this.drawRepel(ctx, s, now, z);
    }
    /**
     * 반발·충격파: 내 원 둘레로 퍼지는 파문. 매끈한 이중 고리와 고리를 따라 천천히 도는 판 조각으로 단단한 느낌을 낸다.
     * 둘은 모양이 같고 색만 다르다. 반발은 청록이고 안쪽을 채운 반투명 돔이 있으며, 충격파는 붉고 안쪽이 비어 있다(고리만 퍼진다). 그림은 판정 반지름(radius) 안에만 그린다.
     */
    drawRepel(ctx, s, now, z) {
      const age = now - s.at, travelMs = Math.max(1, (s.rMax - s.r0) / s.speed * 1e3);
      const radius = Math.min(s.rMax, s.r0 + s.speed * age / 1e3);
      const alpha = 1 - Math.max(0, (age - travelMs) / SHOCK_FADE_MS);
      const band = Math.max(5 / z, s.r0 * 0.2);
      const quake = s.kind === "quake";
      const c = quake ? { range: "255,110,130", outer: "255,228,232", inner: "255,70,100", plate: "255,240,243" } : { range: "90,220,235", outer: "225,252,255", inner: "40,190,215", plate: "255,255,255" };
      ctx.save();
      ctx.setLineDash([12 / z, 8 / z]);
      ctx.strokeStyle = `rgba(${c.range},${0.4 * alpha})`;
      ctx.lineWidth = Math.max(2 / z, 3 / z);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.rMax, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!quake) {
        const dome2 = ctx.createRadialGradient(s.x, s.y, Math.max(0, radius * 0.35), s.x, s.y, radius);
        dome2.addColorStop(0, "rgba(120,235,245,0)");
        dome2.addColorStop(0.7, `rgba(90,215,235,${0.16 * alpha})`);
        dome2.addColorStop(1, `rgba(150,240,255,${0.34 * alpha})`);
        ctx.fillStyle = dome2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = `rgba(${c.outer},${0.95 * alpha})`;
      ctx.lineWidth = band * 0.42;
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(0, radius - band * 0.21), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${c.inner},${0.9 * alpha})`;
      ctx.lineWidth = band * 0.24;
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(0, radius - band * 0.62), 0, Math.PI * 2);
      ctx.stroke();
      const plates = Math.max(6, Math.min(16, Math.round(Math.PI * 2 * radius * z / 110))), spin = this.reducedMotion ? 0 : age / 900;
      ctx.strokeStyle = `rgba(${c.plate},${0.75 * alpha})`;
      ctx.lineWidth = band * 0.16;
      ctx.lineCap = "round";
      for (let i = 0; i < plates; i++) {
        const a0 = spin + i / plates * Math.PI * 2, span = Math.PI * 2 / plates * 0.45;
        ctx.beginPath();
        ctx.arc(s.x, s.y, Math.max(0, radius - band * 1), a0, a0 + span);
        ctx.stroke();
      }
      ctx.restore();
    }
    /**
     * 충격파에 맞은 원: 붉은 파열 고리가 퍼지고, 키워드 이름표 조각이 사방으로 튀어 흩어지며, 원 둘레가 붉게 번쩍이고 "-N"이 떠오른다.
     * 누가 맞았는지 멀리서도 보이도록 크기는 화면 기준 최소값을 둔다.
     */
    drawQuakeHits(ctx, now, z, pos) {
      this.quakeHits = this.quakeHits.filter((h) => now - h.at < QUAKE_HIT_MS);
      for (const h of this.quakeHits) {
        const o = pos(h.t, now);
        if (!o) continue;
        const p = (now - h.at) / QUAKE_HIT_MS, burst = Math.min(1, (now - h.at) / 520), rnd = seeded(h.seed);
        const r = Math.max(o.r, 14 / z);
        ctx.save();
        const flash = Math.max(0, 1 - (now - h.at) / 260);
        if (flash > 0) {
          ctx.fillStyle = `rgba(255,70,100,${0.45 * flash})`;
          ctx.beginPath();
          ctx.arc(o.x, o.y, r * 1.05, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let k = 0; k < 2; k++) {
          const bk = Math.max(0, burst - k * 0.18), a = (1 - bk) * (k === 0 ? 0.95 : 0.6);
          if (bk <= 0 || a <= 0) continue;
          ctx.strokeStyle = `rgba(255,${k === 0 ? 225 : 70},${k === 0 ? 230 : 100},${a})`;
          ctx.lineWidth = Math.max(2 / z, r * (0.2 - 0.12 * bk));
          ctx.beginPath();
          ctx.arc(o.x, o.y, r * (1 + 1.3 * bk), 0, Math.PI * 2);
          ctx.stroke();
        }
        const pieces = 5 + h.n;
        for (let i = 0; i < pieces; i++) {
          const ang = rnd() * Math.PI * 2, dist = r * (1.2 + rnd() * 1.6) * (this.reducedMotion ? 0.6 : Math.min(1, burst * 1.4)), spin = (rnd() - 0.5) * 8 * burst;
          const w = r * (0.34 + rnd() * 0.3), ht = w * 0.42, a = Math.max(0, 1 - Math.max(0, p - 0.25) / 0.75);
          ctx.save();
          ctx.translate(o.x + Math.cos(ang) * dist, o.y + Math.sin(ang) * dist + (this.reducedMotion ? 0 : burst * r * 0.5));
          ctx.rotate(ang + spin);
          ctx.globalAlpha = a;
          ctx.fillStyle = "#ffe3e8";
          ctx.strokeStyle = "#ff4664";
          ctx.lineWidth = Math.max(1.5 / z, ht * 0.28);
          ctx.beginPath();
          ctx.roundRect(-w / 2, -ht / 2, w, ht, ht / 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        drawDamage(ctx, `-${h.n}`, o.x, o.y - o.r * 0.9, p, "lose", Math.max(16 / z, o.r * 0.8), this.reducedMotion);
        ctx.restore();
      }
    }
  };

  // ../../../src/game/skillfx/hooks.ts
  var HOOK_WAIT_MS = 250;
  var HookFx = class {
    constructor(reducedMotion) {
      this.reducedMotion = reducedMotion;
      __publicField(this, "hooks", []);
    }
    clear() {
      this.hooks = [];
    }
    /** 가장 최근에 쓴 그 원의 갈고리 중 조건에 맞는 것(같은 원의 갈고리는 하나만 남기므로 대개 하나다) */
    latestHook(e, ok) {
      for (let i = this.hooks.length - 1; i >= 0; i--) if (this.hooks[i].e === e && ok(this.hooks[i])) return this.hooks[i];
      return void 0;
    }
    /** 갈고리를 던졌다(같은 원의 갈고리는 하나만 남긴다) */
    add(fx, now) {
      this.hooks = this.hooks.filter((h) => h.e !== fx.e);
      if (this.hooks.length >= FX_CAP) this.hooks.shift();
      this.hooks.push({ e: fx.e, dx: fx.dx, dy: fx.dy, range: fx.range, ms: fx.ms, at: now });
    }
    /** 갈고리가 원(t)에 맞았다 */
    hit(fx, now) {
      const h = this.latestHook(fx.e, (k) => !k.hit);
      if (h) h.hit = { t: fx.t, at: now, ms: fx.ms };
    }
    /** 빗나가서 거둔다 */
    end(fx, now) {
      const h = this.latestHook(fx.e, (k) => !k.hit && k.endAt === void 0);
      if (h) h.endAt = now;
    }
    drawHooks(ctx, now, z, pos) {
      const keep = [];
      for (const h of this.hooks) {
        const o = pos(h.e, now);
        if (!o) continue;
        const age = now - h.at;
        if (h.endAt === void 0 && !h.hit && age > h.ms + HOOK_WAIT_MS) h.endAt = h.at + h.ms;
        const width = Math.max(4 / z, o.r * 0.12);
        ctx.save();
        ctx.lineCap = "round";
        if (h.hit) {
          const v = pos(h.hit.t, now);
          if (!v || now - h.hit.at > h.hit.ms + 120) {
            ctx.restore();
            continue;
          }
          const dx = v.x - o.x, dy = v.y - o.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
          const tipX = v.x - ux * v.r * 0.8, tipY = v.y - uy * v.r * 0.8;
          this.drawChain(ctx, o.x + ux * o.r * 0.8, o.y + uy * o.r * 0.8, tipX, tipY, width, 0, now);
          this.drawClaw(ctx, tipX, tipY, ux, uy, width);
          ctx.lineWidth = Math.max(3 / z, v.r * 0.1);
          ctx.strokeStyle = "rgba(255,70,100,0.9)";
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.r + 5 / z, 0, Math.PI * 2);
          ctx.stroke();
          keep.push(h);
          ctx.restore();
          continue;
        }
        let frac = Math.min(1, age / h.ms);
        if (h.endAt !== void 0) {
          const start = Math.max(h.endAt, h.at + h.ms), t2 = (now - start) / h.ms;
          if (t2 >= 1) {
            ctx.restore();
            continue;
          }
          frac = t2 <= 0 ? Math.min(1, age / h.ms) : 1 - t2;
        } else {
          ctx.setLineDash([8 / z, 8 / z]);
          ctx.strokeStyle = "rgba(255,110,130,0.3)";
          ctx.lineWidth = Math.max(2 / z, width * 0.4);
          ctx.beginPath();
          ctx.moveTo(o.x, o.y);
          ctx.lineTo(o.x + h.dx * h.range, o.y + h.dy * h.range);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        const hx = o.x + h.dx * h.range * frac, hy = o.y + h.dy * h.range * frac;
        const slack = h.endAt !== void 0 ? Math.sin(Math.min(1, Math.max(0, frac)) * Math.PI) : 0;
        this.drawChain(ctx, o.x + h.dx * o.r * 0.8, o.y + h.dy * o.r * 0.8, hx, hy, width, slack, now);
        this.drawClaw(ctx, hx, hy, h.dx, h.dy, width);
        keep.push(h);
        ctx.restore();
      }
      this.hooks = keep;
    }
    /** 쇠사슬: 고리가 번갈아 정면(타원 고리)과 옆면(가는 막대)으로 보이며 겹쳐 이어진다. slack > 0이면 늘어져 출렁인다. 판정은 중심선 기준이라 굵기는 보기만 바꾼다. */
    drawChain(ctx, x1, y1, x2, y2, width, slack, now) {
      const len = Math.hypot(x2 - x1, y2 - y1);
      if (len < 1) return;
      const ux = (x2 - x1) / len, uy = (y2 - y1) / len, nx = -uy, ny = ux, ang = Math.atan2(uy, ux);
      const thick = width * 1.15;
      const pitch = Math.max(thick * 1.45, len / 90);
      const linkLen = pitch * 1.6, wire = thick * 0.3;
      const n = Math.max(1, Math.floor(len / pitch));
      const wob = this.reducedMotion ? 0 : now / 90;
      const at = (i) => {
        const u = (i + 0.5) / n, off = slack * thick * 2.2 * Math.sin(u * Math.PI) * Math.sin(u * 7 + wob);
        return { x: x1 + (x2 - x1) * u + nx * off, y: y1 + (y2 - y1) * u + ny * off };
      };
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(255,70,100,0.28)";
      ctx.lineWidth = thick * 1.9;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      for (let i = 0; i < n; i++) {
        const p = at(i);
        ctx.lineTo(p.x, p.y);
      }
      ctx.lineTo(x2, y2);
      ctx.stroke();
      for (let i = 0; i < n; i++) {
        const { x, y } = at(i), ring = i % 2 === 0;
        const rx = linkLen / 2, ry = thick / 2;
        ctx.beginPath();
        if (ring) ctx.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2);
        else {
          ctx.moveTo(x - ux * rx * 0.92, y - uy * rx * 0.92);
          ctx.lineTo(x + ux * rx * 0.92, y + uy * rx * 0.92);
        }
        ctx.strokeStyle = "#1d222c";
        ctx.lineWidth = wire * 1.9;
        ctx.stroke();
        ctx.strokeStyle = ring ? "#aab4c4" : "#8a94a6";
        ctx.lineWidth = wire;
        ctx.stroke();
        ctx.beginPath();
        if (ring) ctx.ellipse(x - nx * ry * 0.22, y - ny * ry * 0.22, rx * 0.88, ry * 0.78, ang, Math.PI * 1.05, Math.PI * 1.85);
        else {
          ctx.moveTo(x - ux * rx * 0.6 - nx * wire * 0.2, y - uy * rx * 0.6 - ny * wire * 0.2);
          ctx.lineTo(x + ux * rx * 0.6 - nx * wire * 0.2, y + uy * rx * 0.6 - ny * wire * 0.2);
        }
        ctx.strokeStyle = "rgba(245,249,255,0.9)";
        ctx.lineWidth = wire * 0.32;
        ctx.stroke();
      }
      ctx.restore();
    }
    /** 갈고리 날: (x, y)가 사슬이 걸리는 고리 자리이고 (dx, dy) 쪽으로 뻗는다. 단일 창끝처럼 길쭉하고 뾰족한 삼각 날 하나와 목 부분, 사슬 고리. */
    drawClaw(ctx, x, y, dx, dy, width) {
      const s = width * 2.4;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.scale(s, s);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const blade = () => {
        ctx.beginPath();
        ctx.moveTo(0.02, 0);
        ctx.lineTo(0.38, -0.3);
        ctx.lineTo(1.5, 0);
        ctx.lineTo(0.38, 0.3);
        ctx.closePath();
      };
      blade();
      ctx.fillStyle = "#b4bdcc";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0.02, 0);
      ctx.lineTo(0.38, -0.3);
      ctx.lineTo(1.5, 0);
      ctx.closePath();
      ctx.fillStyle = "#e6ecf6";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0.02, 0);
      ctx.lineTo(0.38, 0.3);
      ctx.lineTo(1.5, 0);
      ctx.closePath();
      ctx.fillStyle = "#8791a4";
      ctx.fill();
      blade();
      ctx.strokeStyle = "#1d222c";
      ctx.lineWidth = 0.08;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0.1, 0);
      ctx.lineTo(1.4, 0);
      ctx.strokeStyle = "rgba(29,34,44,0.55)";
      ctx.lineWidth = 0.03;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.3, 0);
      ctx.lineTo(0.05, 0);
      ctx.strokeStyle = "#1d222c";
      ctx.lineWidth = 0.26;
      ctx.stroke();
      ctx.strokeStyle = "#b4bdcc";
      ctx.lineWidth = 0.14;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-0.42, 0, 0.17, 0, Math.PI * 2);
      ctx.strokeStyle = "#1d222c";
      ctx.lineWidth = 0.17;
      ctx.stroke();
      ctx.strokeStyle = "#b4bdcc";
      ctx.lineWidth = 0.09;
      ctx.stroke();
      ctx.restore();
    }
  };

  // ../../../src/game/skillfx/shapes.ts
  function starPath(ctx, x, y, n, ro, ri, rot = 0) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot + Math.PI * i / n, r = i % 2 === 0 ? ro : ri;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  }
  function drawExplosion(ctx, x, y, R, edge) {
    ctx.strokeStyle = "#2b1408";
    ctx.lineWidth = edge;
    ctx.fillStyle = "#ff6a2a";
    starPath(ctx, x, y, 10, R, R * 0.58);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffb347";
    starPath(ctx, x, y, 10, R * 0.76, R * 0.43);
    ctx.fill();
    ctx.fillStyle = "#fff3b0";
    starPath(ctx, x, y, 8, R * 0.54, R * 0.3);
    ctx.fill();
  }
  function drawBullet(ctx, x, y, angle, s, line, glow = 0.8, shine = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const w = s.w, cg = ctx.createLinearGradient(0, -w, 0, w);
    cg.addColorStop(0, "#fff0b8");
    cg.addColorStop(0.45, "#e0a23a");
    cg.addColorStop(1, "#8a5a12");
    ctx.fillStyle = cg;
    ctx.strokeStyle = "#3a2208";
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.roundRect(s.back, -w, s.neck - s.back, w * 2, w * 0.28);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(58,34,8,0.7)";
    ctx.lineWidth = line * 0.65;
    ctx.beginPath();
    ctx.moveTo(s.back + (s.neck - s.back) * 0.18, -w);
    ctx.lineTo(s.back + (s.neck - s.back) * 0.18, w);
    ctx.stroke();
    const tg = ctx.createLinearGradient(0, -w, 0, w), mid = s.neck + (s.tip - s.neck) * 0.7;
    tg.addColorStop(0, "#ffd9a0");
    tg.addColorStop(0.5, `rgb(255,${Math.floor(110 + 70 * glow)},50)`);
    tg.addColorStop(1, "#8a2a0c");
    ctx.fillStyle = tg;
    ctx.strokeStyle = "#3a1608";
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.moveTo(s.neck, -w);
    ctx.quadraticCurveTo(mid, -w * 0.95, s.tip, 0);
    ctx.quadraticCurveTo(mid, w * 0.95, s.neck, w);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (shine) {
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = line * 0.85;
      ctx.beginPath();
      ctx.moveTo(s.back + w * 0.3, -w * 0.55);
      ctx.lineTo(s.neck + (s.tip - s.neck) * 0.45, -w * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ../../../src/game/skillfx/boltLooks.ts
  var TAU = Math.PI * 2;
  var dot = (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
  };
  function orb(a, stops, edge, edgeW = 0.14, minPx = 1.8, hi = 0.3) {
    const { ctx, x, y, r, z } = a;
    const g = ctx.createRadialGradient(x - r * hi, y - r * hi, r * 0.1, x, y, r);
    for (const [o, c] of stops) g.addColorStop(o, c);
    ctx.fillStyle = g;
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(minPx / z, r * edgeW);
    dot(ctx, x, y, r);
    ctx.fill();
    ctx.stroke();
  }
  var ringP = (color) => ({ ctx, px, py, sz, z }) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1 / z, sz * 0.35);
    dot(ctx, px, py, sz);
    ctx.stroke();
  };
  var fillP = (color, k = 0.8) => ({ ctx, px, py, sz }) => {
    ctx.fillStyle = color;
    dot(ctx, px, py, sz * k);
    ctx.fill();
  };
  var crossP = (color) => ({ ctx, px, py, sz, z }) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1 / z, sz * 0.35);
    ctx.beginPath();
    ctx.moveTo(px - sz, py);
    ctx.lineTo(px + sz, py);
    ctx.moveTo(px, py - sz);
    ctx.lineTo(px, py + sz);
    ctx.stroke();
  };
  var BOLT_LOOKS = {
    // 독: 방울이 맺힌 초록 구체
    poison: {
      style: { tail: "rgba(90,220,90,0.55)", fill: "#4cd964", edge: "#c9ffd0", ring: "90,220,90" },
      particle: ringP("#c9ffd0"),
      body(a) {
        const { ctx, x, y, r, z } = a;
        orb(a, [[0, "#e6ffe8"], [0.45, "#4cd964"], [1, "#1b8a33"]], a.st.edge);
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.beginPath();
        ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.17, -0.6, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "rgba(230,255,235,0.8)";
        ctx.lineWidth = Math.max(1 / z, r * 0.07);
        dot(ctx, x + r * 0.32, y + r * 0.22, r * 0.17);
        ctx.stroke();
        dot(ctx, x - r * 0.1, y + r * 0.45, r * 0.1);
        ctx.stroke();
      }
    },
    // 암흑: 보라 테두리가 도는 검은 구체
    darkness: {
      style: { tail: "rgba(120,70,200,0.5)", fill: "#14101c", edge: "#9b6cff", ring: "155,108,255" },
      particle({ ctx, px, py, sz }) {
        ctx.fillStyle = "rgba(30,18,50,0.8)";
        dot(ctx, px, py, sz * 1.5);
        ctx.fill();
      },
      body({ ctx, x, y, r, z, spin }) {
        const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
        g.addColorStop(0, "#000");
        g.addColorStop(0.7, "#150c25");
        g.addColorStop(1, "#2a1650");
        ctx.fillStyle = g;
        dot(ctx, x, y, r);
        ctx.fill();
        ctx.strokeStyle = "#9b6cff";
        ctx.lineWidth = Math.max(2 / z, r * 0.16);
        for (let i = 0; i < 3; i++) {
          const a0 = -spin * 1.4 + i * TAU / 3;
          ctx.beginPath();
          ctx.arc(x, y, r * 1.02, a0, a0 + 1.3);
          ctx.stroke();
        }
        ctx.strokeStyle = "rgba(200,170,255,0.5)";
        ctx.lineWidth = Math.max(1 / z, r * 0.06);
        ctx.beginPath();
        ctx.arc(x, y, r * 0.55, spin, spin + Math.PI);
        ctx.stroke();
      }
    },
    // 슬로우: 돌며 반짝이는 얼음 결정과 눈 알갱이
    slow: {
      style: { tail: "rgba(120,200,255,0.55)", fill: "#8fd3ff", edge: "#eaf8ff", ring: "120,200,255" },
      particle: crossP("#eaf8ff"),
      body({ ctx, x, y, r, z, spin }) {
        const hex = (rad) => {
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = spin + i * Math.PI / 3;
            const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
        };
        const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r * 1.2);
        g.addColorStop(0, "#f4fcff");
        g.addColorStop(0.6, "#9bd8ff");
        g.addColorStop(1, "#4aa8e8");
        hex(r * 1.2);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = "#e8f8ff";
        ctx.lineWidth = Math.max(1.8 / z, r * 0.14);
        ctx.stroke();
        hex(r * 0.62);
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = Math.max(1.2 / z, r * 0.08);
        ctx.stroke();
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = spin + i * Math.PI / 3;
          ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
          ctx.lineTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
        }
        ctx.stroke();
      }
    },
    // 스턴: 사방으로 튀는 번개 줄기가 달린 노란 구체
    stun: {
      style: { tail: "rgba(255,225,80,0.55)", fill: "#ffe14d", edge: "#fff7c2", ring: "255,225,80" },
      particle: fillP("#fff7c2"),
      body({ ctx, x, y, r, z, now, id, rm }) {
        const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.5, "#fff08a");
        g.addColorStop(1, "#ffc800");
        const rand = seeded(Math.floor(rm ? 0 : now / 70) * 131 + id);
        ctx.strokeStyle = "#fff7b0";
        ctx.lineWidth = Math.max(1.6 / z, r * 0.14);
        for (let k = 0; k < 5; k++) {
          let a = rand() * TAU, px = x + Math.cos(a) * r * 0.9, py = y + Math.sin(a) * r * 0.9;
          ctx.beginPath();
          ctx.moveTo(px, py);
          for (let j = 0; j < 3; j++) {
            a += (rand() - 0.5) * 1.2;
            px += Math.cos(a) * r * 0.55;
            py += Math.sin(a) * r * 0.55;
            ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.fillStyle = g;
        ctx.strokeStyle = "#fff7c2";
        ctx.lineWidth = Math.max(1.8 / z, r * 0.14);
        dot(ctx, x, y, r);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#8a6200";
        ctx.lineWidth = Math.max(1.8 / z, r * 0.16);
        ctx.beginPath();
        ctx.moveTo(x + r * 0.2, y - r * 0.65);
        ctx.lineTo(x - r * 0.3, y + r * 0.05);
        ctx.lineTo(x + r * 0.28, y + r * 0.05);
        ctx.lineTo(x - r * 0.2, y + r * 0.65);
        ctx.stroke();
      }
    },
    // 속박: 가시 돋친 쇠공(사슬 달린 못). 쇠 가시가 천천히 돌고, 앞에는 사슬을 거는 고리 눈이 있으며 뒤에서 사슬 마디가 흩어진다
    root: {
      style: { tail: "rgba(170,185,210,0.55)", fill: "#9aa8bd", edge: "#eef3fa", ring: "170,185,210" },
      particle({ ctx, px, py, sz, i, z, dx, dy }) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.atan2(dy, dx));
        ctx.strokeStyle = "#d6deea";
        ctx.lineWidth = Math.max(1 / z, sz * 0.5);
        ctx.beginPath();
        if (i % 2) {
          ctx.moveTo(-sz, 0);
          ctx.lineTo(sz, 0);
        } else ctx.ellipse(0, 0, sz * 1.3, sz * 0.7, 0, 0, TAU);
        ctx.stroke();
        ctx.restore();
      },
      body(a) {
        const { ctx, x, y, r, z, spin, dx, dy } = a;
        ctx.fillStyle = "#6b7a90";
        ctx.strokeStyle = "#1f2733";
        ctx.lineWidth = Math.max(1.2 / z, r * 0.08);
        for (let i = 0; i < 6; i++) {
          const t = spin * 0.6 + i * Math.PI / 3;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(t - 0.26) * r * 0.85, y + Math.sin(t - 0.26) * r * 0.85);
          ctx.lineTo(x + Math.cos(t) * r * 1.5, y + Math.sin(t) * r * 1.5);
          ctx.lineTo(x + Math.cos(t + 0.26) * r * 0.85, y + Math.sin(t + 0.26) * r * 0.85);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        orb(a, [[0, "#f4f8fd"], [0.5, "#a6b3c6"], [1, "#4a566b"]], "#1f2733", 0.12, 1.6, 0.35);
        ctx.strokeStyle = "#d6deea";
        ctx.lineWidth = Math.max(1.4 / z, r * 0.2);
        dot(ctx, x + dx * r * 0.2, y + dy * r * 0.2, r * 0.42);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.beginPath();
        ctx.ellipse(x - r * 0.4, y - r * 0.45, r * 0.24, r * 0.14, -0.6, 0, TAU);
        ctx.fill();
      }
    },
    // 침묵: 붉은 구체에 흰 금지 표시(원과 사선)
    silence: {
      style: { tail: "rgba(255,90,110,0.55)", fill: "#e5384d", edge: "#ffc2ca", ring: "255,90,110" },
      particle: fillP("#fff7c2"),
      body(a) {
        const { ctx, x, y, r, z } = a;
        orb(a, [[0, "#ffb3bd"], [0.55, "#e5384d"], [1, "#8a1426"]], a.st.edge);
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = Math.max(1.6 / z, r * 0.16);
        ctx.beginPath();
        ctx.arc(x, y, r * 0.58, 0, TAU);
        ctx.moveTo(x - r * 0.41, y + r * 0.41);
        ctx.lineTo(x + r * 0.41, y - r * 0.41);
        ctx.stroke();
      }
    },
    // 터지는 총알: 날아가는 방향을 향한 탄환(황동 탄피 + 주황빛 탄두)과 뒤로 흩날리는 불똥. 곧 터질 것처럼 탄두가 달아올라 깜빡인다
    burst: {
      style: { tail: "rgba(255,150,60,0.6)", fill: "#e0a23a", edge: "#fff0b8", ring: "255,150,60" },
      particle: fillP("#ffd27a"),
      body({ ctx, x, y, r, z, dx, dy, now, rm }) {
        const len = r * 1.7, glow = rm ? 0.8 : 0.6 + 0.4 * Math.sin(now / 70);
        drawBullet(ctx, x, y, Math.atan2(dy, dx), { back: -len * 0.9, neck: len * 0.1, tip: len * 1.15, w: r * 0.78 }, Math.max(1.4 / z, r * 0.12), glow, true);
      }
    },
    // 혼란: 분홍 구체 안에서 도는 나선
    confuse: {
      style: { tail: "rgba(255,110,199,0.55)", fill: "#ff6ec7", edge: "#ffd2ef", ring: "255,110,199" },
      particle: fillP("#fff7c2"),
      body(a) {
        const { ctx, x, y, r, z, spin } = a;
        orb(a, [[0, "#ffe3f5"], [0.55, "#ff6ec7"], [1, "#a8197a"]], a.st.edge);
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = Math.max(1.4 / z, r * 0.13);
        ctx.beginPath();
        for (let k = 0; k <= 24; k++) {
          const t = -spin * 1.6 + k * 0.4, rad = r * 0.12 + k / 24 * r * 0.62;
          const px = x + Math.cos(t) * rad, py = y + Math.sin(t) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
  };
  var BURST_STYLE = {
    ...Object.fromEntries(Object.entries(BOLT_LOOKS).map(([k, v]) => [k, v.style])),
    fireball: { tail: "rgba(255,140,40,0.55)", fill: "#ff8c2a", edge: "#ffe2a0", ring: "255,140,40" }
  };

  // ../../../src/game/skillfx/bolts.ts
  var BURST_MS = 450;
  var BOLT_MIN_SCREEN_RADIUS = 6;
  var BoltFx = class {
    constructor(reducedMotion) {
      this.reducedMotion = reducedMotion;
      __publicField(this, "bolts", /* @__PURE__ */ new Map());
      __publicField(this, "bursts", []);
    }
    clear() {
      this.bolts.clear();
      this.bursts = [];
    }
    /** 투사체가 날아가기 시작했다 */
    add(fx, now) {
      if (this.bolts.size >= FX_CAP) this.bolts.delete(this.bolts.keys().next().value);
      this.bolts.set(fx.bid, { kind: fx.kind, x: fx.x, y: fx.y, dx: fx.dx, dy: fx.dy, speed: fx.speed, range: fx.range, radius: fx.radius, at: now });
    }
    /** 투사체가 원에 맞았거나 사거리 끝에서 사라졌다(맞았으면 그 자리에 파열) */
    end(fx, now) {
      const b = this.bolts.get(fx.bid);
      this.bolts.delete(fx.bid);
      if (b && fx.hit !== void 0 && fx.x !== void 0 && fx.y !== void 0) this.addBurst(fx.x, fx.y, b.kind, now);
    }
    /** 맞은 자리의 파열 */
    addBurst(x, y, kind, now) {
      if (this.bursts.length >= FX_CAP) this.bursts.shift();
      this.bursts.push({ x, y, kind, at: now });
    }
    /**
     * 투사체(독·암흑·슬로우·스턴)와 맞은 자리의 파열. 위치는 시작점에서 속도 × 지난 시간으로 구해 서버와 같은 곳에 그린다.
     * 공통: 몸 둘레의 부드러운 빛, 끝으로 갈수록 가늘어지는 꼬리 띠, 꼬리에서 흩날리는 입자. 몸통은 종류마다 다르다 —
     * 독은 방울이 맺힌 초록 구체, 암흑은 보라 테두리가 도는 검은 구체와 연기, 슬로우는 돌며 반짝이는 얼음 결정과 눈 알갱이,
     * 스턴은 사방으로 튀는 번개 줄기가 달린 노란 구체. 판정 반지름(radius)은 그대로이고 입자·빛은 그 둘레에만 그린다.
     */
    drawBolts(ctx, now, z) {
      for (const [id, b] of this.bolts) {
        const age = now - b.at, traveled = Math.min(b.range, b.speed * age / 1e3);
        if (age > b.range / b.speed * 1e3 + 400) {
          this.bolts.delete(id);
          continue;
        }
        const x = b.x + b.dx * traveled, y = b.y + b.dy * traveled, nx = -b.dy, ny = b.dx;
        const r = Math.max(b.radius, BOLT_MIN_SCREEN_RADIUS / z);
        const look = BOLT_LOOKS[b.kind], st = look.style, rm = this.reducedMotion;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const glow = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 3.4);
        glow.addColorStop(0, `rgba(${st.ring},0.5)`);
        glow.addColorStop(1, `rgba(${st.ring},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
        ctx.fill();
        const len = Math.min(r * 9, traveled + r * 2);
        const tail = ctx.createLinearGradient(x, y, x - b.dx * len, y - b.dy * len);
        tail.addColorStop(0, `rgba(${st.ring},0.7)`);
        tail.addColorStop(1, `rgba(${st.ring},0)`);
        ctx.fillStyle = tail;
        ctx.beginPath();
        ctx.moveTo(x + nx * r * 0.95, y + ny * r * 0.95);
        ctx.lineTo(x - b.dx * len, y - b.dy * len);
        ctx.lineTo(x - nx * r * 0.95, y - ny * r * 0.95);
        ctx.closePath();
        ctx.fill();
        if (!rm) {
          const rand = seeded(id * 2654435761);
          for (let i = 0; i < 9; i++) {
            const ph = (age / 560 + rand()) % 1, off = (rand() - 0.5) * 2 * r * (0.5 + ph * 1.1), sz = r * (0.2 + rand() * 0.22) * (1 - ph * 0.7);
            const px = x - b.dx * ph * len + nx * off, py = y - b.dy * ph * len + ny * off;
            ctx.globalAlpha = (1 - ph) * 0.95;
            look.particle({ ctx, px, py, sz, i, z, dx: b.dx, dy: b.dy });
          }
          ctx.globalAlpha = 1;
        }
        const spin = rm ? 0 : age / 260;
        look.body({ ctx, x, y, r, z, spin, dx: b.dx, dy: b.dy, now, id, rm, st });
        ctx.restore();
      }
      this.bursts = this.bursts.filter((u) => now - u.at < BURST_MS);
      for (const u of this.bursts) {
        const t = (now - u.at) / BURST_MS, ring = BURST_STYLE[u.kind].ring;
        ctx.save();
        ctx.lineCap = "round";
        const R = Math.max(14, 16 / z);
        if (t < 0.35) {
          const k = 1 - t / 0.35, g = ctx.createRadialGradient(u.x, u.y, 0, u.x, u.y, R * 2.2);
          g.addColorStop(0, `rgba(255,255,255,${0.85 * k})`);
          g.addColorStop(0.4, `rgba(${ring},${0.6 * k})`);
          g.addColorStop(1, `rgba(${ring},0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(u.x, u.y, R * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let k = 0; k < 2; k++) {
          const tk = Math.max(0, t - k * 0.15) / (1 - k * 0.15);
          if (tk <= 0) continue;
          ctx.strokeStyle = `rgba(${ring},${(1 - tk) * (k ? 0.6 : 1)})`;
          ctx.lineWidth = Math.max(3 / z, 5) * (1 - tk * 0.6);
          ctx.beginPath();
          ctx.arc(u.x, u.y, R * (0.8 + 4 * tk) * (k ? 0.7 : 1), 0, Math.PI * 2);
          ctx.stroke();
        }
        if (!this.reducedMotion) {
          const rand = seeded(Math.floor(u.at) | 1);
          ctx.strokeStyle = `rgba(${ring},${1 - t})`;
          ctx.lineWidth = Math.max(2 / z, 3);
          for (let i = 0; i < 10; i++) {
            const a = rand() * Math.PI * 2, d0 = R * (0.8 + t * 3.2) * (0.7 + rand() * 0.6), d1 = d0 + R * 0.6 * (1 - t);
            ctx.beginPath();
            ctx.moveTo(u.x + Math.cos(a) * d0, u.y + Math.sin(a) * d0);
            ctx.lineTo(u.x + Math.cos(a) * d1, u.y + Math.sin(a) * d1);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }
  };

  // ../../../src/game/skillfx/statuses.ts
  var LINGER_MS = { poison: 400, darkness: 300, slow: 400, stun: 300 };
  var CLEANSED = ["darkness", "slow", "stun"];
  var StatusFx = class {
    constructor(reducedMotion) {
      this.reducedMotion = reducedMotion;
      __publicField(this, "by", { poison: /* @__PURE__ */ new Map(), darkness: /* @__PURE__ */ new Map(), slow: /* @__PURE__ */ new Map(), stun: /* @__PURE__ */ new Map() });
    }
    clear() {
      for (const m of Object.values(this.by)) m.clear();
    }
    /** 원 e가 kind에 걸렸다(ms 동안, 겹 수 stacks). 이미 걸려 있으면 새 값으로 바꾼다 */
    apply(kind, e, now, ms, stacks = 1) {
      this.by[kind].set(e, { stacks, at: now, until: now + ms });
    }
    /** 원 e의 kind가 풀렸다 */
    remove(kind, e) {
      this.by[kind].delete(e);
    }
    /** 원 e가 정화를 썼다: 걸려 있던 표시를 지운다 */
    cleanse(e) {
      for (const k of CLEANSED) this.by[k].delete(e);
    }
    /** 끝나고 걷히는 시간까지 지난 표시를 지운다(그리기 직전에 부른다) */
    expire(kind, now) {
      const m = this.by[kind], linger = LINGER_MS[kind];
      for (const [e, s] of m) if (now >= s.until + linger) m.delete(e);
    }
    /** 별 하나: 중심 (x, y), 바깥 반지름 ro, 회전 rot. 노란 몸통에 어두운 윤곽과 밝은 심 */
    starShape(ctx, x, y, ro, rot, z) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = rot + Math.PI * i / 5 - Math.PI / 2, r = i % 2 === 0 ? ro : ro * 0.46;
        if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = "#ffd84a";
      ctx.strokeStyle = "#7a5200";
      ctx.lineWidth = Math.max(1.4 / z, ro * 0.22);
      ctx.lineJoin = "round";
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff6c2";
      ctx.beginPath();
      ctx.arc(x - ro * 0.12, y - ro * 0.12, ro * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    /**
     * 걸린 상태를 모두 그린다(독 → 슬로우 → 스턴 → 암흑 순서로 겹친다). 끝나고 걷히는 시간이 지난 표시는 지우고, 원 위치를 못 찾으면 건너뛴다.
     * 종류마다 다른 것은 모양(PAINT)뿐이다.
     */
    draw(ctx, now, z, pos) {
      for (const kind of DRAW_ORDER) {
        this.expire(kind, now);
        for (const [e, p] of this.by[kind]) {
          const o = pos(e, now);
          if (o) PAINT[kind].call(this, ctx, { e, o, p, now, z });
        }
      }
    }
  };
  var DRAW_ORDER = ["poison", "slow", "stun", "darkness"];
  var PAINT = {
    /** 독에 걸린 원: 초록 고리와 떠오르는 방울, 머리 위 ☠×스택 수(모두에게 보인다) */
    poison(ctx, { e, o, p, now, z }) {
      ctx.save();
      ctx.strokeStyle = "rgba(90,220,90,0.8)";
      ctx.lineWidth = Math.max(3 / z, o.r * 0.08);
      ctx.setLineDash([o.r * 0.35, o.r * 0.25]);
      ctx.lineDashOffset = this.reducedMotion ? 0 : now / 40;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!this.reducedMotion) {
        ctx.fillStyle = "rgba(120,235,110,0.65)";
        for (let i = 0; i < 6; i++) {
          const ph = (now / 1200 + i / 6) % 1, ang = i * 2.1 + e;
          ctx.beginPath();
          ctx.arc(o.x + Math.cos(ang) * o.r * 0.7, o.y - o.r * 0.4 - ph * o.r * 0.9, Math.max(2 / z, o.r * 0.08) * (1 - ph), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const fs = Math.max(14 / z, Math.min(o.r * 0.5, 36)), left = Math.max(0, Math.ceil((p.until - now) / 1e3));
      ctx.font = `700 ${fs}px "Noto Sans KR", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.lineWidth = Math.max(2 / z, fs * 0.15);
      ctx.strokeStyle = "rgba(10,40,10,0.9)";
      ctx.fillStyle = "#b8ffb0";
      const label = `\u2620 \xD7${p.stacks}  ${left}s`;
      ctx.strokeText(label, o.x, o.y - o.r - 6 / z);
      ctx.fillText(label, o.x, o.y - o.r - 6 / z);
      ctx.restore();
    },
    /** 슬로우에 걸린 원: 얼음 고리와 떨어지는 눈송이, 머리 위 🧊×겹 수와 남은 초 */
    slow(ctx, { e, o, p, now, z }) {
      const fade = Math.min(1, (now - p.at) / 150, (p.until + 400 - now) / 400);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = "rgba(140,215,255,0.9)";
      ctx.lineWidth = Math.max(3 / z, o.r * 0.09);
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(235,250,255,0.9)";
      ctx.lineWidth = Math.max(1.5 / z, o.r * 0.03);
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.2, 0, Math.PI * 2);
      ctx.stroke();
      if (!this.reducedMotion) {
        ctx.fillStyle = "rgba(220,245,255,0.85)";
        for (let i = 0; i < 7; i++) {
          const ph = (now / 1500 + i / 7) % 1, ang = i * 2.4 + e, sz = Math.max(2 / z, o.r * 0.07) * (1 - ph * 0.5);
          const x = o.x + Math.cos(ang) * o.r * 0.9, y = o.y - o.r * 1 + ph * o.r * 1.8;
          ctx.beginPath();
          ctx.moveTo(x, y - sz * 1.4);
          ctx.lineTo(x + sz, y);
          ctx.lineTo(x, y + sz * 1.4);
          ctx.lineTo(x - sz, y);
          ctx.closePath();
          ctx.fill();
        }
      }
      const fs = Math.max(14 / z, Math.min(o.r * 0.5, 36)), left = Math.max(0, Math.ceil((p.until - now) / 1e3));
      ctx.font = `700 ${fs}px "Noto Sans KR", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.lineWidth = Math.max(2 / z, fs * 0.15);
      ctx.strokeStyle = "rgba(8,30,50,0.9)";
      ctx.fillStyle = "#d6f1ff";
      const label = `\u{1F9CA} \xD7${p.stacks}  ${left}s`;
      ctx.strokeText(label, o.x, o.y - o.r * 1.2 - 6 / z);
      ctx.fillText(label, o.x, o.y - o.r * 1.2 - 6 / z);
      ctx.restore();
    },
    /**
     * 스턴에 걸린 원: 머리 위에서 별들이 타원 궤도로 빙글 도는 "어지러움" 고리(만화에서 기절한 머리 위의 그 모양). 앞쪽 별은 크고 선명하게,
     * 뒤쪽 별은 작고 흐리게 그려 입체로 보이고, 뒤쪽 별은 원 뒤에 가려지는 느낌을 위해 먼저 그린다. 원 둘레에는 노란 번쩍이는 고리가 있다.
     */
    stun(ctx, { o, p, now, z }) {
      const fade = Math.min(1, (now - p.at) / 100, (p.until + 300 - now) / 300);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = `rgba(255,225,80,${this.reducedMotion ? 0.8 : 0.5 + 0.35 * Math.sin(now / 70)})`;
      ctx.lineWidth = Math.max(3 / z, o.r * 0.07);
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.1, 0, Math.PI * 2);
      ctx.stroke();
      const cy = o.y - o.r * 1.12, rx = Math.max(o.r * 0.78, 16 / z), ry = rx * 0.3, star = Math.max(o.r * 0.24, 7 / z);
      ctx.strokeStyle = "rgba(255,225,80,0.35)";
      ctx.lineWidth = Math.max(1.5 / z, star * 0.25);
      ctx.beginPath();
      ctx.ellipse(o.x, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      const n = 4, spin = this.reducedMotion ? 0 : now / 420;
      const items = Array.from({ length: n }, (_, i) => {
        const a = spin + i * Math.PI * 2 / n;
        return { a, depth: (Math.sin(a) + 1) / 2, x: o.x + Math.cos(a) * rx, y: cy + Math.sin(a) * ry };
      }).sort((u, v) => u.depth - v.depth);
      for (const it of items) {
        ctx.globalAlpha = fade * (0.45 + 0.55 * it.depth);
        this.starShape(ctx, it.x, it.y, star * (0.65 + 0.45 * it.depth), this.reducedMotion ? 0 : -spin * 1.6, z);
      }
      ctx.restore();
    },
    /**
     * 암흑에 걸린 원(모두에게 보인다): 원 위에 보라빛 어두운 안개, 둘레를 도는 연기 조각, 머리 위 🕶️와 남은 시간 링.
     * 독(초록 점선 고리·방울)과 색뿐 아니라 모양(안개·연기·🕶️)으로도 구별된다. 줌아웃해도 보이도록 화면 기준 최소 크기가 있다.
     */
    darkness(ctx, { e, o, p, now, z }) {
      const total = Math.max(1, p.until - p.at), left = Math.max(0, p.until - now);
      const fade = Math.min(1, (now - p.at) / 200, (left + 300) / 300);
      const pulse = this.reducedMotion ? 0 : Math.sin(now / 220) * 0.06;
      ctx.save();
      const fog = ctx.createRadialGradient(o.x, o.y, o.r * 0.2, o.x, o.y, o.r * 1.15);
      fog.addColorStop(0, `rgba(10,6,20,${(0.62 + pulse) * fade})`);
      fog.addColorStop(0.75, `rgba(40,20,80,${(0.5 + pulse) * fade})`);
      fog.addColorStop(1, "rgba(60,30,110,0)");
      ctx.fillStyle = fog;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.15, 0, Math.PI * 2);
      ctx.fill();
      if (!this.reducedMotion) {
        ctx.fillStyle = `rgba(30,16,56,${0.55 * fade})`;
        ctx.strokeStyle = `rgba(155,108,255,${0.6 * fade})`;
        ctx.lineWidth = Math.max(1.5 / z, o.r * 0.03);
        const wisp = Math.max(5 / z, o.r * 0.14);
        for (let i = 0; i < 4; i++) {
          const a = now / 700 * (i % 2 ? -1 : 1) + i / 4 * Math.PI * 2 + e, dist = o.r * (1 + 0.12 * Math.sin(now / 300 + i));
          ctx.beginPath();
          ctx.arc(o.x + Math.cos(a) * dist, o.y + Math.sin(a) * dist, wisp * (0.8 + 0.3 * Math.sin(now / 200 + i * 2)), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.strokeStyle = `rgba(155,108,255,${0.9 * fade})`;
      ctx.lineWidth = Math.max(3 / z, o.r * 0.07);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / total));
      ctx.stroke();
      const fs = Math.max(18 / z, Math.min(o.r * 0.6, 44));
      ctx.globalAlpha = fade;
      ctx.font = `${fs}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("\u{1F576}\uFE0F", o.x, o.y - o.r * 1.1 - 4 / z);
      ctx.restore();
    }
  };

  // ../../../src/game/skillfx/fireballs.ts
  var FIREBALL_LIFE_MS = 3e3;
  var FireballFx = class {
    constructor(reducedMotion) {
      this.reducedMotion = reducedMotion;
      __publicField(this, "shots", /* @__PURE__ */ new Map());
    }
    clear() {
      this.shots.clear();
    }
    /** 한 발을 던졌다 */
    add(fx, now) {
      if (this.shots.size >= FX_CAP) this.shots.delete(this.shots.keys().next().value);
      this.shots.set(fx.fid, { t: fx.t, x: fx.x, y: fx.y, speed: fx.speed, at: now, last: now, trail: [] });
    }
    /** 한 발이 끝났다. 맞았으면 파열을 그릴 자리를 돌려준다(아니면 null) */
    end(fx) {
      const f = this.shots.get(fx.fid);
      this.shots.delete(fx.fid);
      const x = fx.x ?? f?.x, y = fx.y ?? f?.y;
      return fx.hit && x !== void 0 && y !== void 0 ? { x, y } : null;
    }
    /**
     * 불꽃: 출발점에서 대상 원의 지금 위치를 향해 매 프레임 방향을 고쳐 날아가는 유도탄(서버도 같은 식으로 쫓는다).
     * 주황 몸통과 흰 노랑 심지, 지나온 자리를 따라 줄어드는 꼬리. 끝 신호(fireballEnd)가 없어도 FIREBALL_LIFE_MS 뒤에 사라진다.
     */
    draw(ctx, now, z, pos) {
      for (const [id, f] of this.shots) {
        if (now - f.at > FIREBALL_LIFE_MS) {
          this.shots.delete(id);
          continue;
        }
        const dt = Math.min(0.1, (now - f.last) / 1e3);
        f.last = now;
        const tgt = pos(f.t, now);
        let dx = 0, dy = 0;
        if (tgt) {
          dx = tgt.x - f.x;
          dy = tgt.y - f.y;
          const d = Math.hypot(dx, dy), step = f.speed * dt;
          if (d > 1e-6) {
            const k = Math.min(1, step / d);
            f.x += dx * k;
            f.y += dy * k;
          }
        }
        f.trail.push({ x: f.x, y: f.y });
        if (f.trail.length > 14) f.trail.shift();
        const r = Math.max(8, 10 / z), dir = Math.atan2(dy, dx || 1e-6);
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let i = 1; i < f.trail.length; i++) {
          const k = i / f.trail.length;
          ctx.strokeStyle = `rgba(255,${Math.round(90 + 90 * k)},30,${0.5 * k})`;
          ctx.lineWidth = r * 1.5 * k;
          ctx.beginPath();
          ctx.moveTo(f.trail[i - 1].x, f.trail[i - 1].y);
          ctx.lineTo(f.trail[i].x, f.trail[i].y);
          ctx.stroke();
        }
        if (!this.reducedMotion) {
          const rand = seeded(id * 40503);
          for (let i = 0; i < 7; i++) {
            const ph = ((now - f.at) / 480 + rand()) % 1, tp = f.trail[Math.max(0, f.trail.length - 1 - Math.floor(ph * (f.trail.length - 1)))];
            const off = (rand() - 0.5) * r * 1.6 * (0.4 + ph);
            ctx.globalAlpha = 1 - ph;
            ctx.fillStyle = i % 2 ? "#ffd36a" : "#ff7a1c";
            ctx.beginPath();
            ctx.arc(tp.x + off, tp.y - off * 0.5 - ph * r * 0.8, r * 0.2 * (1 - ph * 0.6), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        const glow = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r * 2.2);
        glow.addColorStop(0, "rgba(255,170,60,0.55)");
        glow.addColorStop(1, "rgba(255,100,20,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r * 2.2, 0, Math.PI * 2);
        ctx.fill();
        const flick = this.reducedMotion ? 0 : Math.sin(now / 45 + id) * 0.15;
        ctx.translate(f.x, f.y);
        ctx.rotate(dir);
        ctx.fillStyle = "#ff7a1c";
        ctx.strokeStyle = "#ffd36a";
        ctx.lineWidth = Math.max(1.5 / z, 2);
        ctx.beginPath();
        ctx.moveTo(-r * (2.1 + flick), 0);
        ctx.quadraticCurveTo(-r * 0.6, -r * 1.05, r * 0.4, -r * 0.8);
        ctx.arc(r * 0.2, 0, r * 0.82, -Math.PI / 2, Math.PI / 2);
        ctx.quadraticCurveTo(-r * 0.6, r * 1.05, -r * (2.1 + flick), 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff3b0";
        ctx.beginPath();
        ctx.ellipse(r * 0.05, 0, r * 0.7, r * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  };

  // ../../../src/game/skillfx/absorbs.ts
  var ABSORB_BREAK_MS = 450;
  var TICK_MS = 350;
  var AbsorbFx = class {
    constructor(reducedMotion) {
      this.reducedMotion = reducedMotion;
      __publicField(this, "absorbs", /* @__PURE__ */ new Map());
      // 흡수 선("쓴 원:붙든 원") → 시각. 쓴 원 하나가 사거리 안의 모든 원과 선을 잇는다
      __publicField(this, "absorbBreaks", []);
    }
    clear() {
      this.absorbs.clear();
      this.absorbBreaks = [];
    }
    /** 원 e가 원 t와 선을 이었다 */
    add(fx, now) {
      this.absorbs.set(`${fx.e}:${fx.t}`, { e: fx.e, t: fx.t, at: now, until: now + fx.ms, tickAt: -1e9 });
    }
    /** 키워드 1개를 빼앗는 순간 */
    tick(fx, now) {
      const a = this.absorbs.get(`${fx.e}:${fx.t}`);
      if (a) a.tickAt = now;
    }
    /** 선이 끊겼다(t가 없으면 그 원이 쓴 선 모두) */
    end(fx) {
      if (fx.t !== void 0) this.breakAbsorb(`${fx.e}:${fx.t}`);
      else for (const [k, a] of [...this.absorbs]) if (a.e === fx.e) this.breakAbsorb(k);
    }
    /** 정화: 선을 쓴 쪽이든 붙들린 쪽이든 끊긴다 */
    cleanse(e) {
      for (const [k, a] of [...this.absorbs]) if (a.e === e || a.t === e) this.breakAbsorb(k);
    }
    /** 흡수 선이 끊겼다: 마지막으로 그린 두 끝점에서 파편이 흩어진다 */
    breakAbsorb(key) {
      const a = this.absorbs.get(key);
      this.absorbs.delete(key);
      if (!a?.o || !a.v) return;
      if (this.absorbBreaks.length >= FX_CAP) this.absorbBreaks.shift();
      this.absorbBreaks.push({ o: { x: a.o.x, y: a.o.y }, v: { x: a.v.x, y: a.v.y }, at: performance.now(), seed: newSeed() });
    }
    /**
     * 흡수: 쓴 원에서 붙든 원까지 이어지는 에너지 선. 갈고리의 쇠사슬과 달리 보라·자홍으로 맥동하는 빛줄기이고,
     * 붙든 원에서 쓴 원 쪽으로 빨려 드는 빛 알갱이가 흐른다. 매 프레임 두 원의 현재 위치를 이어 그리므로 움직여도 따라간다.
     * 키워드를 빼앗는 순간(absorbTick)에는 붙든 원이 번쩍이고, 끊기면 파편이 흩어진다.
     */
    drawAbsorbs(ctx, now, z, pos) {
      for (const [key, a] of this.absorbs) {
        if (now >= a.until + 600) {
          this.absorbs.delete(key);
          continue;
        }
        const o = pos(a.e, now), v = pos(a.t, now);
        if (!o || !v) continue;
        a.o = o;
        a.v = v;
        const dx = v.x - o.x, dy = v.y - o.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
        const x1 = o.x + ux * o.r * 0.7, y1 = o.y + uy * o.r * 0.7, x2 = v.x - ux * v.r * 0.7, y2 = v.y - uy * v.r * 0.7;
        const fade = Math.min(1, (now - a.at) / 150, (a.until + 600 - now) / 600);
        const pulse = this.reducedMotion ? 0.5 : (Math.sin(now / 110) + 1) / 2;
        const w = Math.max(4 / z, o.r * 0.12);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.lineCap = "round";
        const g = ctx.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0, "rgba(255,90,220,0.95)");
        g.addColorStop(1, "rgba(150,90,255,0.95)");
        ctx.strokeStyle = "rgba(190,90,255,0.22)";
        ctx.lineWidth = w * (2.6 + pulse);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = g;
        ctx.lineWidth = w * (0.8 + pulse * 0.5);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,240,255,0.9)";
        ctx.lineWidth = Math.max(1.5 / z, w * 0.25);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        const dots = this.reducedMotion ? 0 : Math.max(5, Math.min(24, Math.round(Math.hypot(x2 - x1, y2 - y1) * z / 40)));
        ctx.fillStyle = "#ffd8ff";
        for (let i = 0; i < dots; i++) {
          const ph = (now / 650 + i / dots) % 1, px = x2 + (x1 - x2) * ph, py = y2 + (y1 - y2) * ph, sz = Math.max(2 / z, w * 0.5) * (0.5 + 0.7 * (1 - ph));
          ctx.beginPath();
          ctx.arc(px + -uy * Math.sin(ph * 14 + i) * w * 0.9, py + ux * Math.sin(ph * 14 + i) * w * 0.9, sz, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const [bx, by, c] of [[x1, y1, "255,120,230"], [x2, y2, "160,100,255"]]) {
          const rg = ctx.createRadialGradient(bx, by, 0, bx, by, w * 2.6);
          rg.addColorStop(0, `rgba(${c},0.9)`);
          rg.addColorStop(1, `rgba(${c},0)`);
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(bx, by, w * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        const tk = (now - a.tickAt) / TICK_MS;
        if (tk >= 0 && tk < 1) {
          ctx.globalAlpha = (1 - tk) * fade;
          ctx.strokeStyle = "#ffd8ff";
          ctx.lineWidth = Math.max(3 / z, v.r * 0.12);
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.r * (1.05 + tk * 0.5), 0, Math.PI * 2);
          ctx.stroke();
          const fs = Math.max(14 / z, Math.min(v.r * 0.5, 34));
          ctx.font = `800 ${fs}px "Noto Sans KR", system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.lineWidth = Math.max(2 / z, fs * 0.15);
          ctx.strokeStyle = "rgba(40,10,50,0.9)";
          ctx.fillStyle = "#ffb3f5";
          const ty = v.y - v.r - 6 / z - tk * v.r * 0.6;
          ctx.strokeText("\u22121", v.x, ty);
          ctx.fillText("\u22121", v.x, ty);
        }
        ctx.restore();
      }
      this.absorbBreaks = this.absorbBreaks.filter((b) => now - b.at < ABSORB_BREAK_MS);
      for (const b of this.absorbBreaks) {
        const t = (now - b.at) / ABSORB_BREAK_MS, rand = seeded(b.seed), pieces = 7;
        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = `rgba(230,130,255,${1 - t})`;
        ctx.lineWidth = Math.max(3 / z, 4) * (1 - t * 0.5);
        for (let i = 0; i < pieces; i++) {
          const u0 = i / pieces, u1 = u0 + 0.6 / pieces, side = (rand() - 0.5) * 2, off = side * 28 * t;
          const ax = b.o.x + (b.v.x - b.o.x) * u0, ay = b.o.y + (b.v.y - b.o.y) * u0, bx = b.o.x + (b.v.x - b.o.x) * u1, by = b.o.y + (b.v.y - b.o.y) * u1;
          const nx = -(b.v.y - b.o.y), ny = b.v.x - b.o.x, nl = Math.hypot(nx, ny) || 1;
          ctx.beginPath();
          ctx.moveTo(ax + nx / nl * off, ay + ny / nl * off);
          ctx.lineTo(bx + nx / nl * off, by + ny / nl * off);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  };

  // ../../../src/game/skillfx/stealth.ts
  var STEALTH_FADE_MS = 550;
  var PUFF_MS = 750;
  var StealthFx = class {
    // 은신 시작(out)·끝(in) 연출
    constructor(reducedMotion) {
      this.reducedMotion = reducedMotion;
      __publicField(this, "stealth", /* @__PURE__ */ new Map());
      __publicField(this, "stealthEnded", /* @__PURE__ */ new Map());
      // 은신이 막 끝나 다시 나타나는 중인 원 번호 → 끝난 시각
      __publicField(this, "puffs", []);
    }
    clear() {
      this.stealth.clear();
      this.stealthEnded.clear();
      this.puffs = [];
    }
    /** 원 e가 ms 동안 은신한다 */
    start(e, now, ms) {
      this.stealthEnded.delete(e);
      this.stealth.set(e, { at: now, until: now + ms });
      this.addPuff(e, now, "out");
    }
    addPuff(e, at, kind) {
      if (this.puffs.length >= FX_CAP) this.puffs.shift();
      this.puffs.push({ e, at, kind });
    }
    endStealth(e, at) {
      if (!this.stealth.delete(e)) return;
      this.stealthEnded.set(e, at);
      this.addPuff(e, at, "in");
    }
    /**
     * 은신(유령) 진행도: 0 = 보통, 1 = 완전히 은신. 들어갈 때와 풀릴 때 STEALTH_FADE_MS에 걸쳐 부드럽게 오르내려서
     * 렉으로 사라진 것과 구분된다. 남에게는 1에서 완전히 안 보이고, 나(와 관전)에게는 반투명으로 보인다.
     */
    stealthProgress(e, now) {
      const st = this.stealth.get(e);
      if (st && now >= st.until) this.endStealth(e, st.until);
      const cur = this.stealth.get(e);
      if (cur) return Math.min(1, (now - cur.at) / STEALTH_FADE_MS);
      const ended = this.stealthEnded.get(e);
      if (ended === void 0) return 0;
      const p = 1 - (now - ended) / STEALTH_FADE_MS;
      if (p <= 0) {
        this.stealthEnded.delete(e);
        return 0;
      }
      return p;
    }
    /** 은신이 끝날 때까지 남은 ms(은신 중이 아니면 0) */
    stealthLeft(e, now) {
      const st = this.stealth.get(e);
      return st ? Math.max(0, st.until - now) : 0;
    }
    /** 내 은신 중인 원 둘레에 일렁이는 점선 고리: 내가 은신 중이라는 표시(남에게는 보이지 않는다) */
    drawStealthRing(ctx, x, y, r, now, z) {
      ctx.save();
      ctx.strokeStyle = "rgba(200,190,255,0.55)";
      ctx.lineWidth = Math.max(2 / z, r * 0.06);
      ctx.setLineDash([r * 0.5, r * 0.35]);
      ctx.lineDashOffset = this.reducedMotion ? 0 : -now / 30;
      const wob = this.reducedMotion ? 0 : Math.sin(now / 160) * r * 0.04;
      ctx.beginPath();
      ctx.arc(x, y, r + r * 0.12 + wob, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    /**
     * 은신을 쓰고 풀릴 때 그 원 둘레의 연출(모두에게 보인다): 시작에는 보라색 고리가 원으로 모여들며 흩어진 빛이 빨려 들어가고,
     * 끝에는 고리가 퍼지며 빛이 흩어진다. 스킬을 썼다는 것을 알리는 단서다.
     */
    drawPuffs(ctx, now, z, pos) {
      this.puffs = this.puffs.filter((p) => now - p.at < PUFF_MS);
      for (const p of this.puffs) {
        const o = pos(p.e, now);
        if (!o) continue;
        const t = (now - p.at) / PUFF_MS, ease = 1 - (1 - t) ** 3, fade = 1 - t;
        const k = p.kind === "out" ? 1 - ease : ease;
        ctx.save();
        ctx.strokeStyle = `rgba(200,185,255,${0.85 * fade})`;
        ctx.lineWidth = Math.max(3 / z, o.r * 0.1) * (0.4 + fade);
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r * (1.05 + 1.1 * k), 0, Math.PI * 2);
        ctx.stroke();
        if (!this.reducedMotion) {
          ctx.fillStyle = `rgba(225,215,255,${0.9 * fade})`;
          const n = 12, base = p.at * 0.013;
          for (let i = 0; i < n; i++) {
            const a = base + i / n * Math.PI * 2, d = o.r * (1.1 + 1.5 * k), s = Math.max(2.5 / z, o.r * 0.07) * (0.6 + 0.4 * fade);
            ctx.beginPath();
            ctx.arc(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, s, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }
  };

  // ../../../src/game/skillfx/cleanse.ts
  var CLEANSE_MS = 900;
  var CleanseFx = class {
    constructor(reducedMotion) {
      this.reducedMotion = reducedMotion;
      __publicField(this, "cleanses", []);
    }
    clear() {
      this.cleanses = [];
    }
    /** 원 e가 정화를 썼다 */
    add(e, now) {
      if (this.cleanses.length >= FX_CAP) this.cleanses.shift();
      this.cleanses.push({ e, at: now, seed: newSeed() });
    }
    /**
     * 정화: 원을 감싼 하늘색 테두리가 불규칙하게 금이 가다 여러 조각의 호로 끊어져 사방으로 튀어 나가며 돌고 떨어지는 연출.
     * 처음에는 테두리가 팽팽하게 떨리며 끊어질 자리에 금이 가고, "툭" 끊어지면 길이가 제각각인 호 조각이 바깥으로 흩어지며
     * 돌고 아래로 떨어지며 사라지고, 하늘색 충격 고리가 퍼진다. 조각 수·길이·틈·튀는 거리는 쓸 때마다 다르다(seed).
     * 줌아웃해도 보이도록 화면 기준 최소 굵기가 있고, 움직임 줄이기 설정이면 흩어지는 거리와 회전을 줄인다.
     */
    drawCleanses(ctx, now, z, pos) {
      this.cleanses = this.cleanses.filter((c) => now - c.at < CLEANSE_MS);
      const SNAP = 0.16, SKY = "rgba(125,211,255,0.9)";
      for (const c of this.cleanses) {
        const o = pos(c.e, now);
        if (!o) continue;
        const t = (now - c.at) / CLEANSE_MS;
        const R = o.r * 1.06, lw = Math.max(3 / z, o.r * 0.1);
        let st = c.seed >>> 0;
        const rnd = () => {
          st = st + 1831565813 >>> 0;
          let x = Math.imul(st ^ st >>> 15, 1 | st);
          x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
          return ((x ^ x >>> 14) >>> 0) / 4294967296;
        };
        const count = 7 + Math.floor(rnd() * 4);
        const weights = Array.from({ length: count }, () => 0.45 + rnd() * 1.1), sum = weights.reduce((a, w) => a + w, 0);
        const start0 = rnd() * Math.PI * 2;
        let cursor = start0;
        const pieces = weights.map((w) => {
          const span = w / sum * Math.PI * 2, gap = span * (0.06 + rnd() * 0.16), a0 = cursor + gap / 2, a1 = cursor + span - gap / 2;
          cursor += span;
          return { a0, a1, mid: (a0 + a1) / 2, far: 0.35 + rnd() * 1.1, spin: (rnd() - 0.5) * 6, fall: 0.6 + rnd() * 0.7, wob: rnd() * Math.PI * 2 };
        });
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (t < SNAP) {
          const k = t / SNAP, shake = this.reducedMotion ? 0 : Math.sin(now / 16) * o.r * 0.02 * k;
          ctx.strokeStyle = SKY;
          ctx.lineWidth = lw;
          ctx.shadowColor = "rgba(125,211,255,0.9)";
          ctx.shadowBlur = this.reducedMotion ? 0 : 8;
          ctx.beginPath();
          ctx.arc(o.x, o.y, R + shake, 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = `rgba(240,250,255,${0.95 * k})`;
          ctx.lineWidth = Math.max(1.6 / z, lw * 0.35);
          for (const p of pieces) {
            const a = p.a0 - 0.02;
            ctx.beginPath();
            ctx.moveTo(o.x + Math.cos(a) * (R - lw * 0.9), o.y + Math.sin(a) * (R - lw * 0.9));
            ctx.lineTo(o.x + Math.cos(a) * (R + lw * 0.9), o.y + Math.sin(a) * (R + lw * 0.9));
            ctx.stroke();
          }
        } else {
          const u = (t - SNAP) / (1 - SNAP), ease = 1 - (1 - u) ** 3, spread = this.reducedMotion ? 0.4 : 1;
          for (const p of pieces) {
            const dist = o.r * p.far * ease * spread;
            const mx = o.x + Math.cos(p.mid) * (R + dist) + Math.sin(now / 90 + p.wob) * (this.reducedMotion ? 0 : o.r * 0.02);
            const my = o.y + Math.sin(p.mid) * (R + dist) + o.r * 0.9 * p.fall * u * u * spread;
            ctx.save();
            ctx.translate(mx, my);
            ctx.rotate(this.reducedMotion ? 0 : p.spin * u);
            ctx.globalAlpha = Math.max(0, 1 - u ** 1.6);
            ctx.strokeStyle = "#e3f5ff";
            ctx.lineWidth = lw * (1 - 0.45 * u);
            ctx.shadowColor = "rgba(125,211,255,0.9)";
            ctx.shadowBlur = this.reducedMotion ? 0 : 7;
            ctx.beginPath();
            ctx.arc(-Math.cos(p.mid) * R, -Math.sin(p.mid) * R, R, p.a0, p.a1);
            ctx.stroke();
            ctx.restore();
          }
          ctx.strokeStyle = `rgba(125,211,255,${0.9 * (1 - u)})`;
          ctx.lineWidth = Math.max(3 / z, o.r * 0.12) * (1 - u * 0.5);
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r * (1.05 + 1.4 * ease), 0, Math.PI * 2);
          ctx.stroke();
          if (u < 0.25) {
            ctx.fillStyle = `rgba(225,245,255,${0.35 * (1 - u / 0.25)})`;
            ctx.beginPath();
            ctx.arc(o.x, o.y, o.r * 1.15, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        {
          const pop = Math.min(1, t / 0.12), fade = Math.min(1, (1 - t) / 0.35);
          const fs = Math.max(20 / z, Math.min(o.r * 0.75, 52)) * (this.reducedMotion ? 1 : 0.7 + 0.3 * pop + (t < 0.12 ? 0.25 * Math.sin(pop * Math.PI) : 0));
          const rise = this.reducedMotion ? 0 : o.r * 0.5 * t;
          ctx.save();
          ctx.globalAlpha = Math.max(0, fade);
          ctx.shadowColor = "rgba(125,211,255,0.9)";
          ctx.shadowBlur = this.reducedMotion ? 0 : 10;
          ctx.font = `${fs}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillText("\u2728", o.x, o.y - o.r * 1.15 - 4 / z - rise);
          ctx.restore();
        }
        ctx.restore();
      }
    }
  };

  // ../../../src/game/skillfx/auras.ts
  var KINDS = ["root", "amplify", "fortify", "silence", "berserk", "confuse", "barrier"];
  var CLEANSED2 = ["root", "silence", "confuse"];
  var LINGER_MS2 = 350;
  var TAU2 = Math.PI * 2;
  function arrowPath(ctx, x, y, s) {
    const stemW = s * 0.5, headH = s * 1.1, stemH = s * 1.2, top = y - (headH + stemH) / 2, bot = y + (headH + stemH) / 2;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + s, top + headH);
    ctx.lineTo(x + stemW, top + headH);
    ctx.lineTo(x + stemW, bot);
    ctx.lineTo(x - stemW, bot);
    ctx.lineTo(x - stemW, top + headH);
    ctx.lineTo(x - s, top + headH);
    ctx.closePath();
  }
  function crestPath(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x - s, y - s * 1.05);
    ctx.quadraticCurveTo(x, y - s * 0.8, x + s, y - s * 1.05);
    ctx.lineTo(x + s, y + s * 0.1);
    ctx.quadraticCurveTo(x + s * 0.9, y + s * 0.85, x, y + s * 1.3);
    ctx.quadraticCurveTo(x - s * 0.9, y + s * 0.85, x - s, y + s * 0.1);
    ctx.closePath();
  }
  var hash = (i, s = 0) => {
    const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  var SHARD_MS = 650;
  var AuraFx = class {
    constructor(reducedMotion) {
      this.reducedMotion = reducedMotion;
      __publicField(this, "by", Object.fromEntries(KINDS.map((k) => [k, /* @__PURE__ */ new Map()])));
      __publicField(this, "shards", []);
    }
    clear() {
      for (const m of Object.values(this.by)) m.clear();
      this.shards = [];
    }
    /** 원 e에 kind가 걸렸다. ms가 0 이하면 끝 신호(end)가 올 때까지 이어진다(광폭화). v는 종류별 값(위 설명) */
    apply(kind, e, now, ms, v = 1, max = 1) {
      this.by[kind].set(e, { at: now, until: ms > 0 ? now + ms : Infinity, v, max, hitAt: -1e9, seed: newSeed() });
    }
    /** 처음 값(보호막의 처음 쉴드량). 걸려 있지 않으면 1 */
    maxOf(kind, e) {
      return this.by[kind].get(e)?.max ?? 1;
    }
    /** 원 e에 kind가 걸려 있는지(끝나 가는 중이어도 아직 남아 있으면 true) */
    has(kind, e) {
      return this.by[kind].has(e);
    }
    /** 값만 바꾼다(광폭화의 잃은 체력, 보호막의 남은 양). 걸려 있지 않으면 무시 */
    setValue(kind, e, v) {
      const a = this.by[kind].get(e);
      if (a) a.v = Math.max(0, Math.min(1, v));
    }
    /** 보호막이 피해를 막았다: 파문을 일으키고 남은 양을 바꾼다 */
    barrierHit(e, now, v) {
      const a = this.by.barrier.get(e);
      if (a) {
        a.hitAt = now;
        a.v = Math.max(0, Math.min(1, v));
      }
    }
    /** 끝났다: 걷히는 시간 동안 흐려지다가 사라진다. 보호막이 깨져서(broken) 끝났으면 조각이 흩어진다 */
    end(kind, e, now, broken = false) {
      const a = this.by[kind].get(e);
      if (a) a.until = Math.min(a.until, now);
      if (kind === "barrier" && broken) {
        this.shards.push({ e, at: now, seed: newSeed() });
        if (this.shards.length > 12) this.shards.shift();
      }
    }
    /** 원 e가 정화를 썼다: 해로운 효과 표시를 지운다 */
    cleanse(e) {
      for (const k of CLEANSED2) this.by[k].delete(e);
    }
    /** 화면 기준 최소 크기를 지키는 선 굵기 */
    lw(z, o, k, min = 2) {
      return Math.max(min / z, o.r * k);
    }
    /**
     * 머리 위 표시를 위로 밀어 올리는 높이. 머리 위에 그림을 띄우는 효과(혼란·침묵)가 한 원에 함께 걸려도 겹치지 않게
     * HEAD_ORDER에서 앞서는 효과가 걸려 있는 개수만큼 한 칸씩 올린다.
     */
    lift(kind, e, o, z) {
      const i = HEAD_ORDER.indexOf(kind);
      let n = 0;
      for (let k = 0; k < i; k++) if (this.by[HEAD_ORDER[k]].has(e)) n += HEAD_SLOTS[HEAD_ORDER[k]] ?? 1;
      return n * Math.max(o.r * 0.62, 24 / z);
    }
    /** 걸린 효과를 모두 그린다(뒤에 그린 것이 위에 보인다) */
    draw(ctx, now, z, pos) {
      for (const kind of DRAW_ORDER2) {
        const m = this.by[kind];
        for (const [e, a] of m) {
          if (now >= a.until + LINGER_MS2) {
            m.delete(e);
            continue;
          }
          const o = pos(e, now);
          if (!o) continue;
          const fade = Math.min(1, (now - a.at) / 160, (a.until + LINGER_MS2 - now) / LINGER_MS2);
          PAINT2[kind].call(this, ctx, { e, o, a, now, z, fade: Math.max(0, fade), lift: this.lift(kind, e, o, z) });
        }
      }
      this.drawShards(ctx, now, z, pos);
    }
    /** 머리 위 글자(윤곽선을 둘러 어디서나 읽힌다) */
    label(ctx, text, x, y, size, fill, edge, z) {
      ctx.save();
      ctx.font = `900 ${size}px Impact, "Arial Black", "Noto Sans KR", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(2.5 / z, size * 0.2);
      ctx.strokeStyle = edge;
      ctx.fillStyle = fill;
      ctx.strokeText(text, x, y);
      ctx.fillText(text, x, y);
      ctx.restore();
    }
    /** 번개 모양 경로(중심 0,0, 크기 s). fill·stroke는 부른 쪽이 한다 */
    boltPath(ctx, s) {
      const pts = [[0.28, -1], [-0.5, 0.12], [-0.06, 0.12], [-0.3, 1], [0.5, -0.16], [0.06, -0.16]];
      ctx.beginPath();
      pts.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x * s, y * s);
        else ctx.lineTo(x * s, y * s);
      });
      ctx.closePath();
    }
    /** 불꽃 한 송이(물방울 모양): 중심 (x, y), 크기 s, 그라데이션으로 바깥 → 속 */
    flame(ctx, x, y, s, outer, inner) {
      const path = (k) => {
        ctx.beginPath();
        ctx.moveTo(x, y - s * 1.5 * k);
        ctx.bezierCurveTo(x + s * 0.95 * k, y - s * 0.5 * k, x + s * 0.8 * k, y + s * 0.6 * k, x, y + s * 0.7 * k);
        ctx.bezierCurveTo(x - s * 0.8 * k, y + s * 0.6 * k, x - s * 0.95 * k, y - s * 0.5 * k, x, y - s * 1.5 * k);
        ctx.closePath();
      };
      ctx.fillStyle = outer;
      path(1);
      ctx.fill();
      ctx.fillStyle = inner;
      path(0.55);
      ctx.fill();
    }
    /** 원 둘레에서 위로 타오르는 불꽃들(공격 증폭·광폭화 공통). n송이, 크기 배율 k */
    glowDisc(ctx, o, rgb, a, k) {
      const g = ctx.createRadialGradient(o.x, o.y, o.r * 0.5, o.x, o.y, o.r * k);
      g.addColorStop(0, `rgba(${rgb},0)`);
      g.addColorStop(0.7, `rgba(${rgb},${a})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * k, 0, TAU2);
      ctx.fill();
    }
    flames(ctx, o, e, now, z, n, k, outer, inner, speed) {
      const base = Math.max(o.r * 0.2, 7 / z) * k;
      for (let i = 0; i < n; i++) {
        const ph = this.reducedMotion ? 0.35 : (now / speed + i / n + i % 3 * 0.13) % 1;
        const ang = i / n * TAU2 + e * 0.7 + Math.sin(i * 12.9898) * 0.4;
        const x = o.x + Math.cos(ang) * o.r * 0.98, y = o.y + Math.sin(ang) * o.r * 0.98 - ph * o.r * 0.7;
        const s = base * (1 - ph) * (0.7 + 0.5 * (i * 7 % 5) / 5);
        if (s > 0.5 / z) this.flame(ctx, x, y, s, outer, inner);
      }
    }
    /** 보호막이 깨졌다: 육각 조각이 사방으로 튀며 돌고 사라지고, 청록 충격 고리가 퍼진다 */
    drawShards(ctx, now, z, pos) {
      this.shards = this.shards.filter((s) => now - s.at < SHARD_MS);
      for (const s of this.shards) {
        const o = pos(s.e, now);
        if (!o) continue;
        const t = (now - s.at) / SHARD_MS, ease = 1 - (1 - t) ** 3, rnd = seeded(s.seed), spread = this.reducedMotion ? 0.35 : 1;
        ctx.save();
        ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = "rgba(160,240,255,0.9)";
        ctx.lineWidth = Math.max(3 / z, o.r * 0.08) * (1 - t);
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r * (1.15 + ease * 0.9), 0, TAU2);
        ctx.stroke();
        ctx.lineJoin = "round";
        for (let i = 0; i < 11; i++) {
          const ang = rnd() * TAU2, far = 0.3 + rnd() * 0.9, size = o.r * (0.1 + rnd() * 0.13), spin = (rnd() - 0.5) * 7 * t * spread;
          const d = o.r * (1.1 + far * ease * spread), cx = o.x + Math.cos(ang) * d, cy = o.y + Math.sin(ang) * d + t * t * o.r * 0.5 * spread;
          ctx.beginPath();
          for (let j = 0; j < 6; j++) {
            const a = spin + j * TAU2 / 6;
            ctx.lineTo(cx + Math.cos(a) * size, cy + Math.sin(a) * size);
          }
          ctx.closePath();
          ctx.fillStyle = "rgba(88,230,255,0.35)";
          ctx.fill();
          ctx.strokeStyle = "rgba(210,250,255,0.95)";
          ctx.lineWidth = Math.max(1.6 / z, size * 0.22);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    /** 남은 시간 호(위에서 시계 방향으로 줄어든다). 끝이 정해지지 않은 효과(until=∞)는 그리지 않는다 */
    timeArc(ctx, o, a, now, z, color, radius) {
      if (!Number.isFinite(a.until)) return;
      const total = Math.max(1, a.until - a.at), left = Math.max(0, a.until - now);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = this.lw(z, o, 0.06, 2.5);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(o.x, o.y, radius, -Math.PI / 2, -Math.PI / 2 + TAU2 * (left / total));
      ctx.stroke();
      ctx.restore();
    }
  };
  var HEAD_ORDER = ["confuse", "silence"];
  var HEAD_SLOTS = { confuse: 1, silence: 2.5 };
  var DRAW_ORDER2 = ["barrier", "fortify", "root", "amplify", "berserk", "confuse", "silence"];
  var PAINT2 = {
    /**
     * 속박: 땅에 쇠못 네 개가 쾅쾅 박히고(0.3초), 못에서 쇠사슬 네 줄이 팽팽하게 원을 당기며 원 둘레에 쇠 족쇄 고리가 채워진다.
     * 한자리에 묶어 둔 느낌이 나도록 사슬은 늘 팽팽하고, 벗어나려고 발버둥치듯 가늘게 떨린다. 박힐 때 흙먼지와 금이 인다. 둘레에는 남은 시간 호가 있다.
     */
    root(ctx, { e, o, a, now, z, fade }) {
      const grow = Math.min(1, (now - a.at) / 300), g = 1 - (1 - grow) ** 3, R = o.r, still = this.reducedMotion;
      const tremble = still ? 0 : Math.sin(now / 38 + e) * R * 0.012 * (1 + Math.sin(now / 410));
      const stakeD = R * 2.05, dark = "#1f2733", steel = "#b9c4d4", steelHi = "#eef3fa";
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let k = 0; k < 4; k++) {
        const ang = Math.PI / 4 + k * Math.PI / 2, sx = o.x + Math.cos(ang) * stakeD, sy = o.y + Math.sin(ang) * stakeD;
        if (grow < 0.55) continue;
        ctx.strokeStyle = "rgba(30,18,6,0.65)";
        ctx.lineWidth = this.lw(z, o, 0.025, 1.4);
        for (let c = 0; c < 5; c++) {
          const ca = c * TAU2 / 5 + k, cl = R * (0.22 + 0.1 * (c % 2));
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + Math.cos(ca) * cl, sy + Math.sin(ca) * cl);
          ctx.stroke();
        }
      }
      for (let k = 0; k < 4; k++) {
        const ang = Math.PI / 4 + k * Math.PI / 2, c = Math.cos(ang), s = Math.sin(ang);
        const x0 = o.x + c * R * 1, y0 = o.y + s * R * 1, x1 = o.x + c * stakeD * g, y1 = o.y + s * stakeD * g;
        const links = 8, len = Math.hypot(x1 - x0, y1 - y0), step = len / links, ll = Math.max(step * 0.95, 3 / z), lw = Math.max(R * 0.1, 3 / z);
        for (let i = 0; i < links; i++) {
          const t = (i + 0.5) / links, wob = tremble * Math.sin(t * Math.PI) * (k % 2 ? 1 : -1);
          const mx = x0 + (x1 - x0) * t - s * wob, my = y0 + (y1 - y0) * t + c * wob;
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(ang);
          if (i % 2 === 0) {
            ctx.strokeStyle = dark;
            ctx.lineWidth = lw + 2 / z;
            ctx.beginPath();
            ctx.ellipse(0, 0, ll * 0.62, lw * 0.9, 0, 0, TAU2);
            ctx.stroke();
            ctx.strokeStyle = steel;
            ctx.lineWidth = lw;
            ctx.beginPath();
            ctx.ellipse(0, 0, ll * 0.62, lw * 0.9, 0, 0, TAU2);
            ctx.stroke();
            ctx.strokeStyle = steelHi;
            ctx.lineWidth = Math.max(lw * 0.3, 0.8 / z);
            ctx.beginPath();
            ctx.ellipse(0, -lw * 0.2, ll * 0.5, lw * 0.5, 0, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();
          } else {
            ctx.strokeStyle = dark;
            ctx.lineWidth = lw * 0.8 + 2 / z;
            ctx.beginPath();
            ctx.moveTo(-ll * 0.5, 0);
            ctx.lineTo(ll * 0.5, 0);
            ctx.stroke();
            ctx.strokeStyle = "#8f9bb0";
            ctx.lineWidth = lw * 0.8;
            ctx.beginPath();
            ctx.moveTo(-ll * 0.5, 0);
            ctx.lineTo(ll * 0.5, 0);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
      for (let k = 0; k < 4; k++) {
        const ang = Math.PI / 4 + k * Math.PI / 2, sx = o.x + Math.cos(ang) * stakeD, sy = o.y + Math.sin(ang) * stakeD, drop = (1 - g) * R * 0.7, sr = Math.max(R * 0.2, 6.5 / z) * (1 + (1 - g) * 0.6);
        ctx.globalAlpha = fade * Math.min(1, grow * 3);
        ctx.fillStyle = "#7a4f1e";
        ctx.strokeStyle = dark;
        ctx.lineWidth = Math.max(1.8 / z, sr * 0.22);
        ctx.beginPath();
        ctx.arc(sx, sy - drop, sr, 0, TAU2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = steel;
        ctx.lineWidth = Math.max(1.4 / z, sr * 0.28);
        ctx.beginPath();
        ctx.arc(sx, sy - drop, sr * 0.45, 0, TAU2);
        ctx.stroke();
        ctx.fillStyle = "rgba(232,197,138,0.7)";
        ctx.beginPath();
        ctx.arc(sx - sr * 0.3, sy - drop - sr * 0.3, sr * 0.2, 0, TAU2);
        ctx.fill();
      }
      ctx.globalAlpha = fade;
      const rr = R * 1.02;
      ctx.strokeStyle = dark;
      ctx.lineWidth = this.lw(z, o, 0.15, 5) + 2 / z;
      ctx.beginPath();
      ctx.arc(o.x, o.y, rr, 0, TAU2);
      ctx.stroke();
      ctx.strokeStyle = steel;
      ctx.lineWidth = this.lw(z, o, 0.15, 5);
      ctx.beginPath();
      ctx.arc(o.x, o.y, rr, 0, TAU2);
      ctx.stroke();
      ctx.strokeStyle = steelHi;
      ctx.lineWidth = this.lw(z, o, 0.04, 1.4);
      ctx.beginPath();
      ctx.arc(o.x, o.y, rr - R * 0.03, Math.PI * 1.05, Math.PI * 1.65);
      ctx.stroke();
      if (!still && now - a.at < 600) {
        const t = (now - a.at) / 600;
        ctx.fillStyle = `rgba(160,120,70,${0.5 * (1 - t)})`;
        for (let k = 0; k < 4; k++) {
          const ang = Math.PI / 4 + k * Math.PI / 2, sx = o.x + Math.cos(ang) * stakeD, sy = o.y + Math.sin(ang) * stakeD;
          for (let i = 0; i < 4; i++) {
            const pa = i * TAU2 / 4 + k, d = R * 0.2 + t * R * 0.5;
            ctx.beginPath();
            ctx.arc(sx + Math.cos(pa) * d, sy + Math.sin(pa) * d, Math.max(2 / z, R * 0.06) * (1 - t * 0.5), 0, TAU2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
      this.timeArc(ctx, o, a, now, z, `rgba(200,210,225,${0.9 * fade})`, R * 1.16);
    },
    /** 공격 증폭: 원의 오른쪽 위 테두리에 걸친 붉은 화살표 하나가 위아래로 살짝씩 계속 움직인다(머리 위 수치는 없다) */
    amplify(ctx, { o, a, now, z, fade }) {
      ctx.save();
      ctx.globalAlpha = fade;
      const gl = ctx.createRadialGradient(o.x, o.y, o.r * 0.5, o.x, o.y, o.r * 1.3);
      gl.addColorStop(0, "rgba(255,47,69,0)");
      gl.addColorStop(0.7, "rgba(255,47,69,0.16)");
      gl.addColorStop(1, "rgba(255,47,69,0)");
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.3, 0, TAU2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,70,80,0.55)";
      ctx.lineWidth = this.lw(z, o, 0.05, 2.4);
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.04, 0, TAU2);
      ctx.stroke();
      const bob = this.reducedMotion ? 0 : Math.sin(now / 320) * o.r * 0.14, ang = -Math.PI / 4, s = Math.max(o.r * 0.3, 10 / z);
      const x = o.x + Math.cos(ang) * o.r, y = o.y + Math.sin(ang) * o.r + bob;
      arrowPath(ctx, x, y, s);
      const g = ctx.createLinearGradient(x, y - s * 1.2, x, y + s * 1.2);
      g.addColorStop(0, "#ff6a6a");
      g.addColorStop(1, "#d1202f");
      ctx.shadowColor = "rgba(255,40,60,0.8)";
      ctx.shadowBlur = 8;
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#ffe1d6";
      ctx.lineWidth = Math.max(s * 0.14, 1.2 / z);
      ctx.stroke();
      ctx.restore();
      this.timeArc(ctx, o, a, now, z, `rgba(255,120,110,${0.9 * fade})`, o.r * 1.16);
    },
    /** 피해 감소: 원의 왼쪽 위 테두리에 걸친 남색 방패 하나(금빛 보석)가 위아래로 살짝씩 계속 움직인다. 공격 증폭의 화살표(오른쪽 위)와 겹치지 않는다 */
    fortify(ctx, { o, a, now, z, fade }) {
      ctx.save();
      ctx.globalAlpha = fade;
      const gl = ctx.createRadialGradient(o.x, o.y, o.r * 0.5, o.x, o.y, o.r * 1.3);
      gl.addColorStop(0, "rgba(120,140,255,0)");
      gl.addColorStop(0.7, "rgba(120,140,255,0.18)");
      gl.addColorStop(1, "rgba(120,140,255,0)");
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.3, 0, TAU2);
      ctx.fill();
      ctx.strokeStyle = "rgba(130,150,255,0.55)";
      ctx.lineWidth = this.lw(z, o, 0.05, 2.4);
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.04, 0, TAU2);
      ctx.stroke();
      const bob = this.reducedMotion ? 0 : Math.sin(now / 340 + 1.6) * o.r * 0.14, ang = -3 * Math.PI / 4, s = Math.max(o.r * 0.27, 9.5 / z);
      const x = o.x + Math.cos(ang) * o.r, y = o.y + Math.sin(ang) * o.r + bob;
      crestPath(ctx, x, y, s);
      const g = ctx.createLinearGradient(x - s, y - s, x + s, y + s);
      g.addColorStop(0, "#6f86ff");
      g.addColorStop(1, "#2b2f9e");
      ctx.shadowColor = "rgba(100,120,255,0.85)";
      ctx.shadowBlur = 8;
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#dfe5ff";
      ctx.lineWidth = Math.max(s * 0.14, 1.2 / z);
      ctx.stroke();
      const gs = s * 0.38;
      ctx.beginPath();
      ctx.moveTo(x, y - gs * 1.2);
      ctx.lineTo(x + gs, y - gs * 0.2);
      ctx.lineTo(x, y + gs * 1.1);
      ctx.lineTo(x - gs, y - gs * 0.2);
      ctx.closePath();
      ctx.fillStyle = "#ffd45a";
      ctx.fill();
      ctx.strokeStyle = "#8a5a00";
      ctx.lineWidth = Math.max(s * 0.07, 0.8 / z);
      ctx.stroke();
      ctx.restore();
      this.timeArc(ctx, o, a, now, z, `rgba(140,160,255,${0.9 * fade})`, o.r * 1.16);
    },
    /**
     * 침묵: "스킬이 봉인됐다"는 느낌. ① 몸 둘레에 붉은 마법 봉인진(안팎 두 고리가 서로 반대로 돌고 룬 눈금과 가로지른 X)이 쾅 하고 새겨진다.
     * ② 머리 위에 스킬 칸(번개가 든 둥근 사각형)이 뜨고 자물쇠가 채워진다. 칸은 주기적으로 덜컹 흔들리며 불꽃이 튄다.
     * ③ 쓰려던 회색 번개 조각이 몸에서 튀어나와 붉게 깜빡이다 꺼진다(불발). 움직이는 것은 막지 않으니 둘레 효과는 가볍게 둔다.
     */
    silence(ctx, { e, o, a, now, z, fade, lift }) {
      const slam = Math.min(1, (now - a.at) / 240), sEase = 1 - (1 - slam) ** 3, sc = this.reducedMotion ? 1 : 1.7 - 0.7 * sEase;
      const spin = this.reducedMotion ? 0 : now / 1600, pulse = this.reducedMotion ? 0.7 : 0.7 + 0.3 * Math.sin(now / 200);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const R1 = o.r * 1.32 * sc, R2 = o.r * 1.12 * sc;
      ctx.strokeStyle = `rgba(255,70,90,${0.55 + 0.3 * pulse})`;
      ctx.lineWidth = this.lw(z, o, 0.05, 2.4);
      ctx.beginPath();
      ctx.arc(o.x, o.y, R1, 0, TAU2);
      ctx.stroke();
      ctx.setLineDash([o.r * 0.22, o.r * 0.14]);
      ctx.strokeStyle = "rgba(205,213,228,0.8)";
      ctx.lineWidth = this.lw(z, o, 0.04, 2);
      ctx.lineDashOffset = this.reducedMotion ? 0 : now / 50;
      ctx.beginPath();
      ctx.arc(o.x, o.y, R2, 0, TAU2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = `rgba(255,90,110,${0.7 * pulse})`;
      ctx.lineWidth = this.lw(z, o, 0.03, 1.6);
      for (let i = 0; i < 12; i++) {
        const t = spin + i * TAU2 / 12, r0 = R1 - o.r * 0.06, r1 = R1 + o.r * (i % 3 === 0 ? 0.14 : 0.07);
        ctx.beginPath();
        ctx.moveTo(o.x + Math.cos(t) * r0, o.y + Math.sin(t) * r0);
        ctx.lineTo(o.x + Math.cos(t) * r1, o.y + Math.sin(t) * r1);
        ctx.stroke();
      }
      ctx.strokeStyle = `rgba(255,70,90,${0.35 + 0.2 * pulse})`;
      ctx.lineWidth = this.lw(z, o, 0.035, 1.8);
      for (let k = 0; k < 2; k++) {
        const t = -spin * 0.6 + Math.PI / 4 + k * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(o.x + Math.cos(t) * R2, o.y + Math.sin(t) * R2);
        ctx.lineTo(o.x - Math.cos(t) * R2, o.y - Math.sin(t) * R2);
        ctx.stroke();
      }
      if (slam < 1 && !this.reducedMotion) {
        ctx.strokeStyle = `rgba(255,200,205,${0.9 * (1 - slam)})`;
        ctx.lineWidth = this.lw(z, o, 0.08, 3) * (1 - slam);
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r * (1.3 + 0.6 * sEase), 0, TAU2);
        ctx.stroke();
      }
      if (!this.reducedMotion) {
        for (let i = 0; i < 3; i++) {
          const ph = (now / 1300 + i / 3) % 1, ang = -Math.PI / 2 + (i - 1) * 0.9 + Math.sin(e + i) * 0.2, d = o.r * (0.7 + ph * 0.75);
          const bx2 = o.x + Math.cos(ang) * d, by2 = o.y + Math.sin(ang) * d, bs2 = Math.max(o.r * 0.2, 7 / z) * (1 - ph * 0.4);
          ctx.save();
          ctx.translate(bx2, by2);
          ctx.rotate((ph * 2 + i) * 0.5);
          ctx.globalAlpha = fade * (1 - ph) * (ph > 0.55 ? 0.6 + 0.4 * Math.sin(now / 35) : 1);
          this.boltPath(ctx, bs2);
          ctx.fillStyle = ph > 0.55 ? "#ff5a6e" : "#aab3c6";
          ctx.fill();
          ctx.strokeStyle = "#1d222c";
          ctx.lineWidth = Math.max(1.2 / z, bs2 * 0.16);
          ctx.stroke();
          ctx.restore();
        }
      }
      const bs = Math.max(o.r * 0.95, 34 / z), bx = o.x, by = o.y - o.r * 1.45 - bs * 0.5 - lift;
      const rattle = this.reducedMotion ? 0 : Math.max(0, 1 - (now + e * 211) % 1500 / 280) * Math.sin(now / 38) * 0.16;
      ctx.globalAlpha = fade;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rattle);
      const hw = bs / 2, rad = bs * 0.2;
      ctx.beginPath();
      ctx.moveTo(-hw + rad, -hw);
      ctx.arcTo(hw, -hw, hw, hw, rad);
      ctx.arcTo(hw, hw, -hw, hw, rad);
      ctx.arcTo(-hw, hw, -hw, -hw, rad);
      ctx.arcTo(-hw, -hw, hw, -hw, rad);
      ctx.closePath();
      ctx.fillStyle = "#242a3a";
      ctx.fill();
      ctx.strokeStyle = "#cdd5e4";
      ctx.lineWidth = Math.max(2.2 / z, bs * 0.07);
      ctx.stroke();
      this.boltPath(ctx, bs * 0.34);
      ctx.fillStyle = "#6b7488";
      ctx.fill();
      ctx.strokeStyle = "#11151f";
      ctx.lineWidth = Math.max(1.4 / z, bs * 0.04);
      ctx.stroke();
      const lw = bs * 0.5, lx = hw * 0.55, ly = hw * 0.5;
      ctx.strokeStyle = "#11151f";
      ctx.lineWidth = Math.max(3.4 / z, lw * 0.26);
      ctx.beginPath();
      ctx.arc(lx, ly - lw * 0.12, lw * 0.3, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = "#d8dfec";
      ctx.lineWidth = Math.max(2 / z, lw * 0.14);
      ctx.beginPath();
      ctx.arc(lx, ly - lw * 0.12, lw * 0.3, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lx - lw * 0.5, ly - lw * 0.12);
      ctx.arcTo(lx - lw * 0.5, ly + lw * 0.5, lx + lw * 0.5, ly + lw * 0.5, lw * 0.12);
      ctx.arcTo(lx + lw * 0.5, ly + lw * 0.5, lx + lw * 0.5, ly - lw * 0.12, lw * 0.12);
      ctx.arcTo(lx + lw * 0.5, ly - lw * 0.12, lx - lw * 0.5, ly - lw * 0.12, lw * 0.12);
      ctx.arcTo(lx - lw * 0.5, ly - lw * 0.12, lx - lw * 0.5, ly + lw * 0.5, lw * 0.12);
      ctx.closePath();
      ctx.fillStyle = "#e5384d";
      ctx.fill();
      ctx.strokeStyle = "#11151f";
      ctx.lineWidth = Math.max(1.8 / z, lw * 0.1);
      ctx.stroke();
      ctx.fillStyle = "#11151f";
      ctx.beginPath();
      ctx.arc(lx, ly + lw * 0.12, lw * 0.09, 0, TAU2);
      ctx.fill();
      ctx.fillRect(lx - lw * 0.04, ly + lw * 0.12, lw * 0.08, lw * 0.2);
      const flash = this.reducedMotion ? 0 : Math.max(0, 1 - (now + e * 211) % 1500 / 280);
      ctx.strokeStyle = `rgba(255,${90 + Math.round(flash * 110)},${105 + Math.round(flash * 90)},0.95)`;
      ctx.lineWidth = Math.max(2.4 / z, bs * 0.075);
      ctx.beginPath();
      ctx.moveTo(-hw * 0.78, -hw * 0.78);
      ctx.lineTo(hw * 0.4, hw * 0.4);
      ctx.stroke();
      ctx.restore();
      if (flash > 0.3) {
        ctx.fillStyle = `rgba(255,190,120,${flash})`;
        for (let i = 0; i < 4; i++) {
          const t = i * 1.7 + now / 90;
          ctx.beginPath();
          ctx.arc(bx + Math.cos(t) * bs * 0.62, by + Math.sin(t) * bs * 0.62, Math.max(1.5 / z, bs * 0.045), 0, TAU2);
          ctx.fill();
        }
      }
      ctx.restore();
      this.timeArc(ctx, o, a, now, z, `rgba(255,110,125,${0.9 * fade})`, R1 + o.r * 0.18);
    },
    /** 광폭화: 검붉은 연기가 몸에서 피어오르고 붉은 충격파 고리가 주기적으로 퍼진다. v(잃은 체력 비율)가 클수록 연기가 많고 충격파가 잦다. 머리 위 글자는 없고 시간 호도 없다 */
    berserk(ctx, { e, o, a, now, z, fade }) {
      const v = a.v, n = 9 + Math.round(6 * v);
      ctx.save();
      ctx.globalAlpha = fade;
      this.glowDisc(ctx, o, "120,0,10", 0.3 + 0.3 * v, 1.35);
      for (let i = 0; i < n; i++) {
        const ph = this.reducedMotion ? 0.4 : (now / 1300 + i / n) % 1, ang = hash(i + e) * TAU2, rad = o.r * (0.5 + 0.6 * hash(i, 4));
        const x = o.x + Math.cos(ang) * rad * 0.8, y = o.y + Math.sin(ang) * rad * 0.4 - ph * o.r * 1.5, rr = o.r * (0.22 + 0.4 * ph);
        ctx.globalAlpha = fade * 0.5 * Math.sin(ph * Math.PI);
        ctx.fillStyle = i % 3 ? "#2a0408" : "#5a0a12";
        ctx.beginPath();
        ctx.arc(x, y, rr, 0, TAU2);
        ctx.fill();
      }
      const per = 900 - 350 * v;
      for (const off of [0, 0.5]) {
        const ph = this.reducedMotion ? 0.5 : (now / per + off) % 1;
        ctx.globalAlpha = fade * (1 - ph);
        ctx.strokeStyle = "#ff2a2a";
        ctx.lineWidth = Math.max(o.r * 0.08 * (1 - ph), 1.4 / z);
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r * (1 + 0.8 * ph), 0, TAU2);
        ctx.stroke();
      }
      ctx.globalAlpha = fade;
      ctx.strokeStyle = "rgba(230,25,35,0.8)";
      ctx.lineWidth = this.lw(z, o, 0.07, 3);
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.04, 0, TAU2);
      ctx.stroke();
      ctx.restore();
    },
    /**
     * 혼란: 머리 위에 분홍 나선이 빙글 돌고, 물음표가 궤도를 따라 반대 방향으로 돈다. 몸 둘레에는 서로 반대로 도는 화살표 둘이 있어
     * "조작이 뒤집혔다"는 것을 보여 준다. 원 자체도 아주 조금 어지럽게 흔들린다.
     */
    confuse(ctx, { e, o, a, now, z, fade }) {
      const spin = this.reducedMotion ? 0 : now / 500;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = `rgba(255,110,199,${0.55 + (this.reducedMotion ? 0.2 : 0.2 * Math.sin(now / 120))})`;
      ctx.lineWidth = this.lw(z, o, 0.06, 2.6);
      ctx.setLineDash([o.r * 0.3, o.r * 0.22]);
      ctx.lineDashOffset = this.reducedMotion ? 0 : now / 40;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.1, 0, TAU2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const dir of [1, -1]) {
        const a0 = spin * dir * 1.4 + (dir > 0 ? 0 : Math.PI), R = o.r * (dir > 0 ? 1.28 : 1.42), sweep = 1.1, s = Math.max(o.r * 0.14, 6 / z);
        ctx.strokeStyle = "#4a1238";
        ctx.lineWidth = this.lw(z, o, 0.075, 3.4) + 2 / z;
        ctx.beginPath();
        ctx.arc(o.x, o.y, R, a0, a0 + sweep * dir, dir < 0);
        ctx.stroke();
        ctx.strokeStyle = dir > 0 ? "#ff6ec7" : "#ffb4e4";
        ctx.lineWidth = this.lw(z, o, 0.075, 3.4);
        ctx.beginPath();
        ctx.arc(o.x, o.y, R, a0, a0 + sweep * dir, dir < 0);
        ctx.stroke();
        const t = a0 + sweep * dir, hx = o.x + Math.cos(t) * R, hy = o.y + Math.sin(t) * R, tx = -Math.sin(t) * dir, ty = Math.cos(t) * dir;
        ctx.fillStyle = dir > 0 ? "#ff6ec7" : "#ffb4e4";
        ctx.strokeStyle = "#4a1238";
        ctx.lineWidth = Math.max(1.4 / z, s * 0.2);
        ctx.beginPath();
        ctx.moveTo(hx + tx * s * 1.3, hy + ty * s * 1.3);
        ctx.lineTo(hx - tx * s * 0.3 + ty * s, hy - ty * s * 0.3 - tx * s);
        ctx.lineTo(hx - tx * s * 0.3 - ty * s, hy - ty * s * 0.3 + tx * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      const cx = o.x, cy = o.y - o.r * 1.12, sr = Math.max(o.r * 0.42, 15 / z);
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40, ang = u * Math.PI * 5 + spin * 2.2, rad = sr * u;
        ctx.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.6);
      }
      ctx.strokeStyle = "#4a1238";
      ctx.lineWidth = Math.max(3.4 / z, sr * 0.3);
      ctx.stroke();
      ctx.strokeStyle = "#ff6ec7";
      ctx.lineWidth = Math.max(1.8 / z, sr * 0.16);
      ctx.stroke();
      const qs = Math.max(o.r * 0.42, 15 / z), items = Array.from({ length: 3 }, (_, i) => {
        const t = -spin * 0.9 + i * TAU2 / 3, rx = Math.max(o.r * 0.9, 18 / z);
        return { depth: (Math.sin(t) + 1) / 2, x: cx + Math.cos(t) * rx, y: cy - sr * 0.4 + Math.sin(t) * rx * 0.28 };
      }).sort((u, v) => u.depth - v.depth);
      for (const it of items) {
        ctx.globalAlpha = fade * (0.5 + 0.5 * it.depth);
        this.label(ctx, "?", it.x, it.y + qs * 0.5, qs * (0.7 + 0.4 * it.depth), "#fff", "#8a1f6a", z);
      }
      ctx.globalAlpha = fade;
      ctx.fillStyle = "rgba(255,200,236,0.8)";
      for (let i = 0; i < 4; i++) {
        const ph = this.reducedMotion ? 0.4 : (now / 900 + i / 4) % 1, ang = e + i * 1.7;
        ctx.beginPath();
        ctx.arc(o.x + Math.cos(ang) * o.r * (0.5 + ph * 0.6), o.y + Math.sin(ang) * o.r * (0.5 + ph * 0.6), Math.max(1.6 / z, o.r * 0.05) * (1 - ph), 0, TAU2);
        ctx.fill();
      }
      ctx.restore();
      this.timeArc(ctx, o, a, now, z, `rgba(255,150,215,${0.9 * fade})`, o.r * 1.1);
    },
    /**
     * 보호막: 몸 전체를 감싼 청록 구체. 가장자리일수록 진한 유리 같은 면에 육각 격자가 비치고, 흰 반사광이 한 줄기 흐른다.
     * 남은 양(v)이 줄수록 옅어지고 금이 간다. 피해를 막으면 맞은 쪽에서 흰 파문이 퍼지고 테두리가 번쩍인다. 처음에는 작게 시작해 부풀어 오른다.
     */
    barrier(ctx, { o, a, now, z, fade }) {
      const v = a.v, pop = Math.min(1, (now - a.at) / 260), grow = 0.6 + 0.4 * (1 - (1 - pop) ** 3), R = o.r * 1.2 * grow;
      const hit = Math.max(0, 1 - (now - a.hitAt) / 380), wob = this.reducedMotion ? 0 : Math.sin(now / 420) * 0.012;
      ctx.save();
      ctx.globalAlpha = fade;
      const body = ctx.createRadialGradient(o.x, o.y, R * 0.45, o.x, o.y, R);
      body.addColorStop(0, "rgba(88,230,255,0.02)");
      body.addColorStop(0.8, `rgba(88,230,255,${0.1 + 0.16 * v})`);
      body.addColorStop(1, `rgba(150,245,255,${0.28 + 0.25 * v + 0.3 * hit})`);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(o.x, o.y, R * (1 + wob), 0, TAU2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(o.x, o.y, R * (1 + wob), 0, TAU2);
      ctx.clip();
      const hs = Math.max(R * 0.32, 12 / z), hh = hs * Math.sqrt(3), drift = this.reducedMotion ? 0 : now / 40 % hh;
      ctx.strokeStyle = `rgba(200,250,255,${0.18 + 0.3 * v + 0.4 * hit})`;
      ctx.lineWidth = Math.max(1.2 / z, R * 0.014);
      for (let col = -4; col <= 4; col++) {
        for (let row = -4; row <= 4; row++) {
          const cx = o.x + col * hs * 1.5, cy = o.y + row * hh + (col % 2 ? hh / 2 : 0) + drift * 0.15;
          if (Math.hypot(cx - o.x, cy - o.y) > R + hs) continue;
          ctx.beginPath();
          for (let j = 0; j < 6; j++) {
            const t = j * TAU2 / 6;
            ctx.lineTo(cx + Math.cos(t) * hs * 0.98, cy + Math.sin(t) * hs * 0.98);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
      if (!this.reducedMotion) {
        const sx = o.x - R + now / 1100 % 1.6 * R * 2 - R * 0.3;
        const sheen = ctx.createLinearGradient(sx - R * 0.25, o.y - R, sx + R * 0.25, o.y + R);
        sheen.addColorStop(0, "rgba(255,255,255,0)");
        sheen.addColorStop(0.5, "rgba(255,255,255,0.22)");
        sheen.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = sheen;
        ctx.fillRect(o.x - R, o.y - R, R * 2, R * 2);
      }
      if (hit > 0) {
        ctx.strokeStyle = `rgba(255,255,255,${0.8 * hit})`;
        ctx.lineWidth = Math.max(2.5 / z, R * 0.05);
        ctx.beginPath();
        ctx.arc(o.x, o.y, R * (1 - 0.85 * hit), 0, TAU2);
        ctx.stroke();
      }
      if (v < 0.4) {
        const rnd = seeded(a.seed);
        ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - v / 0.4)})`;
        ctx.lineWidth = Math.max(1.5 / z, R * 0.02);
        ctx.lineCap = "round";
        for (let i = 0; i < 3; i++) {
          const ang = rnd() * TAU2;
          let x = o.x + Math.cos(ang) * R, y = o.y + Math.sin(ang) * R;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let s = 0; s < 3; s++) {
            const na = ang + Math.PI + (rnd() - 0.5) * 1.1;
            x += Math.cos(na) * R * 0.22;
            y += Math.sin(na) * R * 0.22;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.strokeStyle = `rgba(88,230,255,${0.7 + 0.3 * hit})`;
      ctx.lineWidth = Math.max(3 / z, R * 0.05) * (1 + 0.6 * hit);
      ctx.beginPath();
      ctx.arc(o.x, o.y, R * (1 + wob), 0, TAU2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = Math.max(2.2 / z, R * 0.03);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(o.x, o.y, R * 0.94, -Math.PI * 0.86, -Math.PI * 0.62);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(o.x - R * 0.58, o.y - R * 0.62, Math.max(2 / z, R * 0.035), 0, TAU2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.restore();
      this.timeArc(ctx, o, a, now, z, `rgba(190,248,255,${0.9 * fade})`, R * 1.07);
    }
  };

  // ../../../src/game/skillfx/zones.ts
  var ZoneFx = class {
    constructor(reducedMotion) {
      this.reducedMotion = reducedMotion;
      __publicField(this, "zones", []);
      __publicField(this, "fuses", /* @__PURE__ */ new Map());
    }
    clear() {
      this.zones = [];
      this.fuses.clear();
    }
    addZone(fx, now) {
      if (this.zones.length >= FX_CAP) this.zones.shift();
      this.zones.push({ e: fx.e, x: fx.x, y: fx.y, r: fx.r, at: now, ms: fx.ms, tickMs: Math.max(100, fx.tickMs), seed: Math.floor(fx.x * 31 + fx.y * 17) | 1 });
    }
    /** 시전자 e의 장판이 일찍 끝났다: 지금부터 걷힌다 */
    endZone(e, now) {
      for (const s of this.zones) if (s.e === e && now - s.at < s.ms) s.ms = now - s.at;
    }
    addFuse(t, ms, now) {
      this.fuses.set(t, { at: now, until: now + ms });
    }
    removeFuse(t) {
      this.fuses.delete(t);
    }
    /** 장판은 원 아래 깔리는 바닥 연출이라 원보다 먼저 그린다. 중심은 시전자의 지금 자리를 따라간다 */
    drawZones(ctx, now, z, pos) {
      this.zones = this.zones.filter((s) => now < s.at + s.ms + 300);
      for (const s of this.zones) {
        const c = pos(s.e, now);
        if (c) {
          s.x = c.x;
          s.y = c.y;
        }
        const age = now - s.at, live = age < s.ms, fade = live ? Math.min(1, age / 150) : Math.max(0, 1 - (age - s.ms) / 300);
        const pulse = this.reducedMotion ? 0 : 1 - age % s.tickMs / s.tickMs;
        ctx.save();
        const g = ctx.createRadialGradient(s.x, s.y, s.r * 0.15, s.x, s.y, s.r);
        g.addColorStop(0, `rgba(255,120,40,${(0.16 + 0.22 * pulse) * fade})`);
        g.addColorStop(1, `rgba(255,60,30,${(0.3 + 0.18 * pulse) * fade})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = Math.max(2.5 / z, 4);
        ctx.strokeStyle = `rgba(255,150,70,${0.9 * fade})`;
        ctx.setLineDash([Math.max(14 / z, 18), Math.max(10 / z, 12)]);
        ctx.lineDashOffset = this.reducedMotion ? 0 : -age / 40;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        if (!this.reducedMotion && live) {
          const rand = seeded(s.seed);
          for (let i = 0; i < 14; i++) {
            const ang = rand() * Math.PI * 2, rad = Math.sqrt(rand()) * s.r * 0.95, ph = (age / 900 + rand()) % 1;
            ctx.fillStyle = `rgba(255,${180 + Math.floor(rand() * 60)},90,${(1 - ph) * 0.8 * fade})`;
            ctx.beginPath();
            ctx.arc(s.x + Math.cos(ang) * rad, s.y + Math.sin(ang) * rad - ph * s.r * 0.18, Math.max(2 / z, s.r * 0.018), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }
    /**
     * 맞은 원 머리 위의 도화선: "터지는 총알" 아이콘(별 모양 폭발 한가운데 총알) 배지와 그 둘레를 도는 타이머 고리, 아래의 남은 초.
     * 터질 때가 가까울수록 아이콘이 더 빨리 깜빡이고 커진다(원 위에 그린다)
     */
    drawFuses(ctx, now, z, pos) {
      for (const [e, f] of this.fuses) {
        if (now >= f.until + 150) {
          this.fuses.delete(e);
          continue;
        }
        const p = pos(e, now);
        if (!p) continue;
        const left = Math.max(0, (f.until - now) / Math.max(1, f.until - f.at)), secs = Math.max(0, (f.until - now) / 1e3);
        const blink = this.reducedMotion ? 1 : 0.65 + 0.35 * Math.sin(now / (50 + 150 * left)), grow = this.reducedMotion ? 1 : 1 + 0.18 * (1 - left);
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const R = Math.max(p.r * 0.46, 11 / z) * grow, Rb = R * 1.32, ix = p.x, iy = p.y - p.r - Rb * 1.25, edge = Math.max(1.4 / z, R * 0.1);
        ctx.fillStyle = "rgba(24,12,8,0.82)";
        ctx.beginPath();
        ctx.arc(ix, iy, Rb, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.18)";
        ctx.lineWidth = Math.max(3 / z, Rb * 0.16);
        ctx.beginPath();
        ctx.arc(ix, iy, Rb, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255,${Math.floor(90 + 120 * left)},40,${0.95 * blink})`;
        ctx.lineWidth = Math.max(3 / z, Rb * 0.16);
        ctx.beginPath();
        ctx.arc(ix, iy, Rb, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
        ctx.stroke();
        drawExplosion(ctx, ix, iy, R, edge);
        drawBullet(ctx, ix, iy, -0.7, { back: -R * 0.5, neck: R * 0.04, tip: R * 0.52, w: R * 0.2 }, edge * 0.85);
        ctx.font = `900 ${Math.max(11 / z, R * 0.72)}px system-ui`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = Math.max(2.5 / z, R * 0.2);
        ctx.strokeStyle = "rgba(30,10,4,0.9)";
        ctx.fillStyle = "#fff";
        const label = secs.toFixed(1), ty = iy + Rb + R * 0.75;
        ctx.strokeText(label, ix, ty);
        ctx.fillText(label, ix, ty);
        ctx.restore();
      }
    }
  };

  // ../../../src/game/skillFx.ts
  var SkillFxLayer = class {
    constructor(reducedMotion) {
      __publicField(this, "shocks");
      __publicField(this, "hooks");
      __publicField(this, "bolts");
      __publicField(this, "statuses");
      __publicField(this, "fireballs");
      __publicField(this, "absorbs");
      __publicField(this, "stealth");
      __publicField(this, "cleanses");
      __publicField(this, "auras");
      __publicField(this, "zones");
      this.shocks = new ShockFx(reducedMotion);
      this.hooks = new HookFx(reducedMotion);
      this.bolts = new BoltFx(reducedMotion);
      this.statuses = new StatusFx(reducedMotion);
      this.fireballs = new FireballFx(reducedMotion);
      this.absorbs = new AbsorbFx(reducedMotion);
      this.stealth = new StealthFx(reducedMotion);
      this.cleanses = new CleanseFx(reducedMotion);
      this.auras = new AuraFx(reducedMotion);
      this.zones = new ZoneFx(reducedMotion);
    }
    clear() {
      this.shocks.clear();
      this.hooks.clear();
      this.stealth.clear();
      this.bolts.clear();
      this.statuses.clear();
      this.cleanses.clear();
      this.fireballs.clear();
      this.absorbs.clear();
      this.auras.clear();
      this.zones.clear();
    }
    show(fx, now) {
      switch (fx.id) {
        case "repel":
        case "quake":
          this.shocks.add(fx, now);
          break;
        case "quakeHit":
          this.shocks.addHit(fx, now);
          break;
        case "hook":
          this.hooks.add(fx, now);
          break;
        case "hookHit":
          this.hooks.hit(fx, now);
          break;
        case "hookEnd":
          this.hooks.end(fx, now);
          break;
        case "stealth":
          this.stealth.start(fx.e, now, fx.ms);
          break;
        case "stealthEnd":
          this.stealth.endStealth(fx.e, now);
          break;
        case "zone":
          this.zones.addZone(fx, now);
          break;
        case "zoneEnd":
          this.zones.endZone(fx.e, now);
          break;
        case "burstFuse":
          this.zones.addFuse(fx.t, fx.ms, now);
          break;
        case "burstBoom":
          this.zones.removeFuse(fx.t);
          this.bolts.addBurst(fx.x, fx.y, "burst", now);
          break;
        case "bolt":
          this.bolts.add(fx, now);
          break;
        case "boltEnd":
          this.bolts.end(fx, now);
          break;
        case "poison":
          this.statuses.apply("poison", fx.t, now, fx.ms, fx.stacks);
          break;
        case "poisonEnd":
          this.statuses.remove("poison", fx.t);
          break;
        case "darkness":
          this.statuses.apply("darkness", fx.t, now, fx.ms);
          break;
        case "slow":
          this.statuses.apply("slow", fx.t, now, fx.ms, fx.stacks);
          break;
        case "slowEnd":
          this.statuses.remove("slow", fx.t);
          break;
        case "stun":
          this.statuses.apply("stun", fx.t, now, fx.ms);
          break;
        case "stunEnd":
          this.statuses.remove("stun", fx.t);
          break;
        case "fireball":
          this.fireballs.add(fx, now);
          break;
        case "fireballEnd": {
          const hit = this.fireballs.end(fx);
          if (hit) this.bolts.addBurst(hit.x, hit.y, "fireball", now);
          break;
        }
        case "absorb":
          this.absorbs.add(fx, now);
          break;
        case "absorbTick":
          this.absorbs.tick(fx, now);
          break;
        case "absorbEnd":
          this.absorbs.end(fx);
          break;
        case "root":
          this.auras.apply("root", fx.t, now, fx.ms);
          break;
        case "rootEnd":
          this.auras.end("root", fx.t, now);
          break;
        case "amplify":
          this.auras.apply("amplify", fx.e, now, fx.ms);
          break;
        case "amplifyEnd":
          this.auras.end("amplify", fx.e, now);
          break;
        case "fortify":
          this.auras.apply("fortify", fx.e, now, fx.ms);
          break;
        case "fortifyEnd":
          this.auras.end("fortify", fx.e, now);
          break;
        case "silence":
          this.auras.apply("silence", fx.t, now, fx.ms);
          break;
        case "silenceEnd":
          this.auras.end("silence", fx.t, now);
          break;
        case "berserk":
          if (!this.auras.has("berserk", fx.e)) this.auras.apply("berserk", fx.e, now, 0, fx.pct / 100);
          else this.auras.setValue("berserk", fx.e, fx.pct / 100);
          break;
        case "berserkEnd":
          this.auras.end("berserk", fx.e, now);
          break;
        case "confuse":
          this.auras.apply("confuse", fx.t, now, fx.ms);
          break;
        case "confuseEnd":
          this.auras.end("confuse", fx.t, now);
          break;
        case "barrier":
          this.auras.apply("barrier", fx.e, now, fx.ms, fx.pct / Math.max(1, fx.max), fx.max);
          break;
        case "barrierHit":
          this.auras.barrierHit(fx.e, now, fx.pct / Math.max(1, this.auras.maxOf("barrier", fx.e)));
          break;
        case "barrierEnd":
          this.auras.end("barrier", fx.e, now, fx.broken === true);
          break;
        case "cleanse":
          this.auras.cleanse(fx.e);
          this.statuses.cleanse(fx.e);
          this.absorbs.cleanse(fx.e);
          this.cleanses.add(fx.e, now);
          break;
      }
    }
    /** 은신(유령) 진행도: 0 = 보통, 1 = 완전히 은신(자세한 설명은 StealthFx.stealthProgress) */
    stealthProgress(e, now) {
      return this.stealth.stealthProgress(e, now);
    }
    /** 은신이 끝날 때까지 남은 ms(은신 중이 아니면 0) */
    stealthLeft(e, now) {
      return this.stealth.stealthLeft(e, now);
    }
    /** 내 은신 중인 원 둘레에 일렁이는 점선 고리: 내가 은신 중이라는 표시(남에게는 보이지 않는다) */
    drawStealthRing(ctx, x, y, r, now, z) {
      this.stealth.drawStealthRing(ctx, x, y, r, now, z);
    }
    /** 반발·충격파·갈고리·투사체·상태 표시: 원 위에 그린다(순서가 겹치는 순서다) */
    drawActive(ctx, now, z, pos) {
      this.zones.drawZones(ctx, now, z, pos);
      this.shocks.drawShocks(ctx, now, z);
      this.hooks.drawHooks(ctx, now, z, pos);
      this.stealth.drawPuffs(ctx, now, z, pos);
      this.bolts.drawBolts(ctx, now, z);
      this.fireballs.draw(ctx, now, z, pos);
      this.absorbs.drawAbsorbs(ctx, now, z, pos);
      this.statuses.draw(ctx, now, z, pos);
      this.auras.draw(ctx, now, z, pos);
      this.zones.drawFuses(ctx, now, z, pos);
      this.cleanses.drawCleanses(ctx, now, z, pos);
      this.shocks.drawQuakeHits(ctx, now, z, pos);
    }
  };

  // ../../../src/game/turtle.ts
  var TURTLE_BASE = "#3fb68b";
  var BOT_BASE = "#d9534f";
  function borderLineWidth(r, step) {
    return step ? Math.max(1.5, r * 0.03 * step) : Math.max(2, r * 0.08);
  }
  var SHELL = "#2a8a66";
  var SHELL_LINE = "#17573f";
  var SKIN = "#9be0b8";
  var SKIN_LINE = "#3d8f67";
  var COMPLETE = 10;
  function reveal(level, appear) {
    if (level < appear) return 0;
    if (appear >= COMPLETE) return 1;
    return 0.25 + 0.75 * Math.min(1, (level - appear) / (COMPLETE - appear));
  }
  function drawTurtle(ctx, x, y, r, level, angle = 0) {
    const lv = Math.min(level, COMPLETE);
    if (lv < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(x, y);
    if (angle) ctx.rotate(angle);
    ctx.scale(r, r);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const line = (w) => {
      ctx.lineWidth = w;
    };
    const shellCy = 0.1, shellR = 0.56;
    const front = reveal(lv, 7), back = reveal(lv, 8), head = reveal(lv, 5);
    const flipper = (cx, cy, rx, ry, rot, a) => {
      if (a <= 0) return;
      ctx.globalAlpha = a;
      ctx.fillStyle = SKIN;
      ctx.strokeStyle = SKIN_LINE;
      line(0.035);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    flipper(-0.55, -0.22, 0.24, 0.12, -0.55, front);
    flipper(0.55, -0.22, 0.24, 0.12, 0.55, front);
    flipper(-0.5, 0.52, 0.18, 0.1, 0.6, back);
    flipper(0.5, 0.52, 0.18, 0.1, -0.6, back);
    if (back > 0) {
      ctx.globalAlpha = back;
      ctx.fillStyle = SKIN;
      ctx.strokeStyle = SKIN_LINE;
      line(0.035);
      ctx.beginPath();
      ctx.moveTo(-0.08, 0.62);
      ctx.lineTo(0, 0.86);
      ctx.lineTo(0.08, 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    if (head > 0) {
      ctx.globalAlpha = head;
      ctx.fillStyle = SKIN;
      ctx.strokeStyle = SKIN_LINE;
      line(0.035);
      ctx.beginPath();
      ctx.ellipse(0, -0.6, 0.25, 0.23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const shell = reveal(lv, 2);
    ctx.globalAlpha = shell;
    ctx.fillStyle = SHELL;
    ctx.strokeStyle = SHELL_LINE;
    line(0.05);
    ctx.beginPath();
    ctx.arc(0, shellCy, shellR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const hexR = 0.24;
    const hex = Array.from({ length: 6 }, (_, i) => {
      const t = -Math.PI / 2 + i * Math.PI / 3;
      return [Math.cos(t) * hexR, shellCy + Math.sin(t) * hexR];
    });
    const center = reveal(lv, 3), outer = reveal(lv, 4);
    if (center > 0) {
      ctx.globalAlpha = center;
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.strokeStyle = SHELL_LINE;
      line(0.04);
      ctx.beginPath();
      hex.forEach(([hx, hy], i) => i ? ctx.lineTo(hx, hy) : ctx.moveTo(hx, hy));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    if (outer > 0) {
      ctx.globalAlpha = outer;
      ctx.strokeStyle = SHELL_LINE;
      line(0.035);
      for (const [hx, hy] of hex) {
        const dx = hx, dy = hy - shellCy, len = Math.hypot(dx, dy);
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(dx / len * shellR * 0.97, shellCy + dy / len * shellR * 0.97);
        ctx.stroke();
      }
    }
    const eyes = reveal(lv, 6), smile = reveal(lv, 9);
    if (eyes > 0) {
      ctx.globalAlpha = eyes;
      for (const sx of [-0.1, 0.1]) {
        ctx.fillStyle = "#10261b";
        ctx.beginPath();
        ctx.arc(sx, -0.66, 0.055, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(sx + 0.018, -0.68, 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (smile > 0) {
      ctx.globalAlpha = smile;
      ctx.strokeStyle = "#10261b";
      line(0.03);
      ctx.beginPath();
      ctx.arc(0, -0.6, 0.07, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,128,140,0.55)";
      for (const sx of [-0.16, 0.16]) {
        ctx.beginPath();
        ctx.ellipse(sx, -0.56, 0.04, 0.025, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (lv >= COMPLETE) {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = "#ffffff";
      line(0.05);
      ctx.beginPath();
      ctx.arc(0, shellCy, shellR * 0.8, -0.85 * Math.PI, -0.6 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ../../../src/game/arena/draw.ts
  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  // ../../../src/game/arena/hp.ts
  var POP_MS = 1100;
  var POP_MAX = 24;
  var HpLayer = class {
    constructor(reducedMotion) {
      this.reducedMotion = reducedMotion;
      __publicField(this, "bars", /* @__PURE__ */ new Map());
      __publicField(this, "barriers", /* @__PURE__ */ new Map());
      __publicField(this, "pops", []);
    }
    /** 원 e의 체력이 pct%가 됐다. 줄었으면 줄기 전 값을 잠깐 남긴다 */
    set(e, pct) {
      const now = performance.now(), b = this.bars.get(e);
      if (pct >= 100) {
        this.bars.delete(e);
        return;
      }
      if (!b) {
        this.bars.set(e, { pct, ghost: pct, at: now });
        return;
      }
      b.pct = b.ghost = pct;
    }
    /** 모두의 체력 목록으로 맞춘다. 목록에 없는 원(me 제외)은 100%라 지운다 */
    setAll(list, me) {
      const keep = new Set(list.map((l) => l[0]));
      for (const e of [...this.bars.keys()]) if (e !== me && !keep.has(e)) this.bars.delete(e);
      for (const [e, pct] of list) this.set(e, pct);
    }
    /** 원 e의 쉴드가 pct%(최대 체력 대비)가 됐다. 0 이하면 지운다. 줄었으면 번쩍인다 */
    setBarrier(e, pct) {
      if (pct <= 0) {
        this.barriers.delete(e);
        return;
      }
      const s = this.barriers.get(e), now = performance.now();
      if (!s) this.barriers.set(e, { pct, at: -1e9 });
      else {
        if (pct < s.pct) s.at = now;
        s.pct = pct;
      }
    }
    clear() {
      this.bars.clear();
      this.barriers.clear();
    }
    /** 그 원 위로 피해 숫자를 띄운다 */
    pop(e, text, kind) {
      if (this.pops.length >= POP_MAX) this.pops.shift();
      this.pops.push({ e, text, at: performance.now(), kind });
    }
    /** 회복: 숫자 대신 원 안 여기저기(서로 겹치지 않는 자리)에서 작은 초록 + 가 시차를 두고 떠올랐다 사라진다 */
    healPop(e) {
      const now = performance.now(), n = 4, a0 = Math.random() * Math.PI * 2;
      for (let i = 0; i < n; i++) {
        if (this.pops.length >= POP_MAX) this.pops.shift();
        const ang = a0 + i / n * Math.PI * 2 + (Math.random() - 0.5) * 0.9, d = 0.28 + Math.random() * 0.4;
        this.pops.push({ e, text: "", at: now + i * 130 + Math.random() * 90, heal: { ox: Math.cos(ang) * d, oy: Math.sin(ang) * d, k: 0.7 + Math.random() * 0.5 } });
      }
    }
    /** 원 e(그리는 위치·반지름) 위의 체력바. z는 줌. 쉴드는 롤처럼 체력 끝에 흰 조각으로 이어 붙는다 */
    drawBar(ctx, e, z, now) {
      const hb = this.bars.get(e.e), sh = this.barriers.get(e.e);
      if (!hb && !sh) return;
      const b = hb ?? { pct: 100, ghost: 100, at: -1e9 };
      const barrier = sh ? sh.pct : 0, total = Math.max(100, b.pct + barrier);
      const w = Math.max(48 / z, Math.min(e.r * 1.7, 150 / z)), h = 7 / z, pad = 1.5 / z;
      const x = e.x - w / 2, y = e.y - e.r - 12 / z;
      ctx.save();
      ctx.fillStyle = "rgba(8,12,20,0.8)";
      ctx.beginPath();
      roundRectPath(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, (h + pad * 2) / 2);
      ctx.fill();
      const lag = Math.max(0, 1 - (now - b.at - 350) / 400);
      const ghost = b.pct + Math.max(0, b.ghost - b.pct) * Math.max(0, Math.min(1, lag));
      if (ghost > b.pct) {
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.beginPath();
        roundRectPath(ctx, x, y, w * ghost / total, h, h / 2);
        ctx.fill();
      }
      const pulse = b.pct <= 25 && !this.reducedMotion ? 0.7 + 0.3 * Math.sin(now / 160) : 1;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "#f04a4a";
      ctx.beginPath();
      roundRectPath(ctx, x, y, Math.max(h, w * b.pct / total), h, h / 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (barrier > 0) {
        const sx = x + w * b.pct / total, sw = w * barrier / total, flash = Math.max(0, 1 - (now - sh.at) / 220);
        ctx.save();
        ctx.beginPath();
        roundRectPath(ctx, x, y, w, h, h / 2);
        ctx.clip();
        const g = ctx.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(1, flash > 0 ? "#ffe6a0" : "#b9dcec");
        ctx.fillStyle = g;
        ctx.fillRect(sx, y, sw, h);
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(sx, y, Math.max(1 / z, h * 0.12), h);
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fillRect(sx, y, sw, h * 0.28);
        ctx.restore();
      }
      ctx.restore();
    }
    /** 떠오르는 피해 숫자와 회복 +. pos가 null을 주는 원(은신 등)은 건너뛴다 */
    drawPops(ctx, now, z, pos) {
      if (this.pops.length === 0) return;
      this.pops = this.pops.filter((p) => now - p.at < POP_MS);
      for (const p of this.pops) {
        const o = pos(p.e, now);
        if (!o) continue;
        const t = (now - p.at) / POP_MS;
        if (t < 0) continue;
        if (p.heal) {
          ctx.save();
          ctx.globalAlpha = 1 - t * t;
          const a = Math.max(9 / z, Math.min(o.r * 0.17, 20 / z)) * p.heal.k, w = a * 0.62;
          const cx = o.x + p.heal.ox * o.r, cy = o.y + p.heal.oy * o.r - (this.reducedMotion ? 0 : t * 22 / z);
          ctx.beginPath();
          roundRectPath(ctx, cx - a, cy - w / 2, a * 2, w, w / 2);
          roundRectPath(ctx, cx - w / 2, cy - a, w, a * 2, w / 2);
          ctx.lineWidth = 2.5 / z;
          ctx.strokeStyle = "rgba(255,255,255,0.95)";
          ctx.stroke();
          ctx.fillStyle = "#12a346";
          ctx.fill();
          ctx.restore();
          continue;
        }
        const size = Math.max(18 / z, Math.min(o.r * 0.55, 40 / z)) * (p.kind === "taken" ? 1.15 : 1);
        drawDamage(ctx, p.text, o.x, o.y - o.r - 14 / z, t, p.kind ?? "other", size, this.reducedMotion);
      }
    }
  };

  // ../../../src/game/arena/invincible.ts
  var TAU3 = Math.PI * 2;
  var hash2 = (i, s = 0) => {
    const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  var disc = (ctx, x, y, r, inner, rgb, a) => {
    const g = ctx.createRadialGradient(x, y, r * inner, x, y, r);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(1, `rgba(${rgb},${a})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU3);
    ctx.fill();
  };
  function dome(ctx, x, y, r, now, z, calm) {
    const R = r * 1.05;
    disc(ctx, x, y, R, 0.45, "255,200,70", 0.34);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, R, 0, TAU3);
    ctx.clip();
    const h = R * 0.3, w = h * Math.sqrt(3);
    for (let row = -4; row <= 4; row++) for (let col = -4; col <= 4; col++) {
      const cx = x + col * w + (row & 1 ? w / 2 : 0), cy = y + row * h * 1.5;
      if (Math.hypot(cx - x, cy - y) > R + h) continue;
      const tw = calm ? 0.3 : Math.max(0, Math.sin(now / 420 + hash2(row * 9 + col) * TAU3));
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = k * TAU3 / 6 + Math.PI / 6;
        ctx.lineTo(cx + Math.cos(a) * h * 0.95, cy + Math.sin(a) * h * 0.95);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(255,225,130,${0.04 + 0.2 * tw * tw})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255,214,100,${0.28 + 0.3 * tw})`;
      ctx.lineWidth = 1.2 / z;
      ctx.stroke();
    }
    const sw = calm ? 0.5 : now / 1800 % 1, bx = x - R + sw * R * 2.4 - R * 0.2;
    const g = ctx.createLinearGradient(bx - R * 0.3, y - R, bx + R * 0.3, y + R);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,250,220,0.5)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,214,90,0.95)";
    ctx.lineWidth = 4 / z;
    ctx.beginPath();
    ctx.arc(x, y, R, 0, TAU3);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,248,214,0.8)";
    ctx.lineWidth = 1.4 / z;
    ctx.beginPath();
    ctx.arc(x, y, R - 3 / z, 0, TAU3);
    ctx.stroke();
  }
  function paintInvincible(ctx, x, y, r, now, z, calm = false) {
    dome(ctx, x, y, r, now, z, calm);
  }

  // bundle-note.ts
  var MONSTER_ART_NOTE = "\uBCF4\uC2A4 \uADF8\uB9BC\uC740 front/public/monsters/*.svg\uB97C \uC774\uBBF8\uC9C0\uB85C \uBD88\uB7EC \uC4F4\uB2E4";
  return __toCommonJS(bundle_entry_exports);
})();
