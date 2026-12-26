// Pilotage d'un tir : le plasma dérive dans la chambre, le doigt est un aimant qui le repousse vers le centre. Les batteries se vident en 30 secondes.
import { C, clamp, lerp, box, disc, text, sparks } from './kit.js';

/** `hard` : force des dérives. `jolts` : nombre de secousses brusques. */
export function plasma({ W, H, rand, end, beep, hard = 1, jolts = 3 }) {
  const TIME = 30; const cx = W / 2; const cy = H * (W > H ? 0.43 : 0.46); const R = W > H ? H * 0.29 : Math.min(W * 0.4, H * 0.36); const TALL = 1.12; const EDGE = 0.72; const GOOD = 0.3; const fx = sparks();
  let x = 0; let y = 0; let vx = 0; let vy = 0; let at = 0; let hold = 0; let heat = 0; let hand = null; let hurt = 0; let spin = 0; const ph = Array.from({ length: 6 }, () => rand() * 7); const kicks = Array.from({ length: jolts }, (_, i) => 5 + ((i + rand() * 0.7) * 22) / Math.max(1, jolts)); let warn = null;
  const off = () => Math.hypot(x, y); const px = () => cx + x * R; const py = () => cy + y * R * TALL; const score = () => clamp(hold / (TIME - 2));
  const wall = (k) => { ctx.beginPath(); for (let i = 0; i <= 48; i += 1) { const a = (i / 48) * Math.PI * 2; const r = R * k; const X = cx + Math.cos(a + 0.28 * Math.sin(a)) * r; const Y = cy + Math.sin(a) * r * TALL; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); } ctx.closePath(); }; let ctx = null;
  return {
    time: TIME, peek: () => ({ x: px(), y: py(), cx, cy, R, vx: vx * R, vy: vy * R * TALL, off: off() }),
    down(a, b) { hand = [a, b]; }, move(a, b) { if (hand) hand = [a, b]; }, up() { hand = null; },
    tick(dt) {
      at += dt; fx.tick(dt); hurt = Math.max(0, hurt - dt); spin += dt * (1.5 + heat * 2); const f = (0.5 + (at / TIME) * 0.7) * hard;
      let ax = (Math.sin(at * 0.9 + ph[0]) + 0.7 * Math.sin(at * 1.7 + ph[1])) * 0.55 * f + x * 1.5; let ay = (Math.sin(at * 1.05 + ph[2]) + 0.7 * Math.sin(at * 1.9 + ph[3])) * 0.55 * f + y * 1.5;
      if (hand) { const hx = (hand[0] - px()) / R; const hy = (hand[1] - py()) / (R * TALL); const d = Math.hypot(hx, hy) || 1; const p = 3.4 * clamp(1.35 - d, 0, 1); ax -= (hx / d) * p; ay -= (hy / d) * p; }
      if (warn && at >= warn.t) { vx += Math.cos(warn.a) * 0.75 * hard; vy += Math.sin(warn.a) * 0.75 * hard; warn = null; beep(null); } if (!warn && kicks.length && at > kicks[0] - 0.8) warn = { t: kicks.shift(), a: rand() * Math.PI * 2 };
      const drag = Math.exp(-dt * 2.8); vx = (vx + ax * dt) * drag; vy = (vy + ay * dt) * drag; x += vx * dt; y += vy * dt;
      if (off() > EDGE) { const k = EDGE / off(); x *= k; y *= k; vx *= -0.3; vy *= -0.3; if (!hurt) { hurt = 0.7; beep(false); fx.burst(px(), py(), C.amber, 16); } heat = Math.max(0, heat - 0.18); }
      const ok = off() < GOOD; if (ok && !hurt) hold += dt; heat = clamp(heat + dt * (ok ? 0.09 : -0.05)); if (at >= TIME) end(score());
    },
    late: score,
    draw(g) {
      ctx = g; box(g, 0, 0, W, H, 0, '#0d1c36'); for (let i = 0; i < 9; i += 1) { const a = (i / 9) * Math.PI * 2 + 0.35; g.save(); g.translate(cx + Math.cos(a) * R * 1.13, cy + Math.sin(a) * R * TALL * 1.13); g.rotate(a); box(g, -R * 0.07, -R * 0.17, R * 0.14, R * 0.34, 6, i % 2 ? '#d98a3d' : '#b86f2a'); g.restore(); }
      wall(1); g.fillStyle = '#8fa3bd'; g.fill(); wall(0.93); g.fillStyle = hurt ? '#5a2232' : '#1b2f52'; g.fill(); g.strokeStyle = '#ffffff22'; g.lineWidth = 2; for (const k of [0.75, 0.52]) { wall(k); g.stroke(); }
      const good = off() < GOOD; g.setLineDash([7, 9]); disc(g, cx, cy, R * GOOD, '', good ? C.green : '#ffffff70', 4); g.setLineDash([]);
      const X = px(); const Y = py(); const r = R * 0.27 * (0.92 + 0.05 * Math.sin(at * 9)); const hue = [`255,${Math.round(lerp(120, 170, heat))},${Math.round(lerp(60, 235, heat))}`, `${Math.round(lerp(255, 190, heat))},${Math.round(lerp(200, 225, heat))},255`]; const glow = g.createRadialGradient(X, Y, 0, X, Y, r * 2.1); glow.addColorStop(0, '#fff'); glow.addColorStop(0.3, `rgba(${hue[1]},.95)`); glow.addColorStop(0.55, `rgba(${hue[0]},.75)`); glow.addColorStop(1, `rgba(${hue[0]},0)`); disc(g, X, Y, r * 2.1, glow);
      g.lineCap = 'round'; for (let i = 0; i < 3; i += 1) { g.strokeStyle = '#ffffffa0'; g.lineWidth = 2.5; g.beginPath(); g.arc(X, Y, r * (0.55 + i * 0.24), spin + i * 2.1, spin + i * 2.1 + 1.3); g.stroke(); }
      if (warn) { const a = warn.a + Math.PI; const u = X + Math.cos(a) * r * 1.9; const v = Y + Math.sin(a) * r * 1.9; g.strokeStyle = C.amber; g.lineWidth = 8; g.beginPath(); g.moveTo(u + Math.cos(a) * 22, v + Math.sin(a) * 22); g.lineTo(u, v); g.stroke(); g.save(); g.translate(u, v); g.rotate(warn.a); g.fillStyle = C.amber; g.beginPath(); g.moveTo(14, 0); g.lineTo(-6, -12); g.lineTo(-6, 12); g.fill(); g.restore(); }
      if (hand) { g.strokeStyle = '#7fd0ff80'; g.lineWidth = 5; const a = Math.atan2(Y - hand[1], X - hand[0]); for (const q of [34, 48, 62]) { g.beginPath(); g.arc(hand[0], hand[1], q, a - 0.5, a + 0.5); g.stroke(); } disc(g, hand[0], hand[1], 22, '#7fd0ff50', '#7fd0ff', 4); }
      fx.draw(g); const left = clamp(1 - at / TIME); const bw = Math.min(W * 0.62, 330); const by = H - 46; box(g, W / 2 - bw / 2, by, bw, 28, 9, '#ffffff1c', '#ffffff90', 3); box(g, W / 2 + bw / 2 + 2, by + 8, 7, 12, 3, '#ffffff90'); if (left > 0.02) box(g, W / 2 - bw / 2 + 4, by + 4, (bw - 8) * left, 20, 6, left < 0.25 ? C.red : C.teal);
      text(g, `${Math.round((20 + heat * 130) / 10) * 10} M°C`, W > H ? W * 0.14 : W / 2, W > H ? cy : Math.max(24, cy - R * TALL * 1.32), 26, '#fff');
    },
  };
}
