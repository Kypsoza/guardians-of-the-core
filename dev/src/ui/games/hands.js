// Mini-jeux de geste : souder, trier, éteindre, conduire, refroidir, pêcher, découper.
import { C, TEAMS, clamp, lerp, dist, box, disc, shape, text, mark, pic, shuffle, sparks } from './kit.js';

/** Soudure : suivre le joint du doigt, sans aller trop vite ni s'en écarter. */
export function soudure({ W, H, rand, end, beep }) {
  const fx = sparks(); const joints = [0, 1].map((k) => { const p = [rand() * 6, rand() * 6]; const side = W > H; return Array.from({ length: 90 }, (_, i) => { const u = i / 89; const w = Math.sin(u * (5 + k * 3) + p[0]) * 0.17 + Math.sin(u * (9 + k * 4) + p[1]) * 0.07; return side ? [40 + u * (W - 80), H * (0.5 + w)] : [W * (0.5 + w * 1.3), 40 + u * (H - 80)]; }); });
  let j = 0; let at = 0; let beads = []; const all = []; let hand = null; let hot = 0; let rest = 0; let pace = 0; const line = () => joints[j];
  return {
    time: 45, peek: () => ({ next: line()[Math.min(at + 2, 89)], rest }), down(x, y) { hand = [x, y]; }, move(x, y) { if (hand) hand = [x, y]; }, up() { hand = null; },
    tick(dt) {
      fx.tick(dt); if (rest > 0) { rest -= dt; if (rest <= 0) { if (j === joints.length - 1) return end(all.filter((b) => b).length / (joints.length * 90)); j += 1; at = 0; beads = []; } return; }
      const n = line(); if (!hand) { hot = Math.max(0, hot - dt); return; } let best = -1; let bd = 60; for (let i = at; i < Math.min(n.length, at + 26); i += 1) { const d = dist(hand[0], hand[1], n[i][0], n[i][1]); if (d < bd) { bd = d; best = i; } } if (best < 0) return;
      const jump = Math.max(0, best - at); pace = lerp(pace, jump / dt, Math.min(1, dt * 7)); if (!jump) { hot += dt; if (hot > 0.9) { hot = 0.5; if (beads.length) { beads[beads.length - 1] = false; all[all.length - 1] = false; } } return; }
      hot = 0; const fast = pace > 38; for (let i = 0; i < jump; i += 1) { const ok = bd < 21 && !fast; beads.push(ok); all.push(ok); } at = best; if (rand() < 0.4) fx.burst(n[at][0], n[at][1], C.amber, 3); if (at >= n.length - 2) { while (beads.length < n.length) { beads.push(true); all.push(true); } beep(true); rest = 0.8; hand = null; }
    },
    late: () => all.filter((b) => b).length / (joints.length * 90),
    draw(g) {
      box(g, 0, 0, W, H, 0, '#cfd9e6'); const n = line(); const path = () => { g.beginPath(); n.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); }; g.lineCap = 'round'; g.lineJoin = 'round';
      path(); g.strokeStyle = '#a9b9cc'; g.lineWidth = 54; g.stroke(); path(); g.strokeStyle = C.navy2; g.lineWidth = 9; g.stroke(); path(); g.strokeStyle = '#ffffff70'; g.lineWidth = 2; g.setLineDash([4, 10]); g.stroke(); g.setLineDash([]);
      beads.forEach((ok, i) => { const p = n[Math.min(i, n.length - 1)]; disc(g, p[0], p[1], 7.5, ok ? (i > at - 8 ? '#ffd86b' : '#dfe8f2') : C.red); }); const p = n[Math.min(at, n.length - 1)];
      if (hand && pace > 38) { g.strokeStyle = C.red; g.lineWidth = 12; g.strokeRect(0, 0, W, H); } if (!hand && !rest) disc(g, p[0], p[1], 20 + Math.sin(performance.now() / 160) * 4, '#ffb61b40', C.amber, 4); if (hand) { disc(g, p[0], p[1], 14, '#fff6c8'); g.strokeStyle = C.navy; g.lineWidth = 9; g.beginPath(); g.moveTo(p[0] + 4, p[1] - 4); g.lineTo(p[0] + 46, p[1] - 58); g.stroke(); g.strokeStyle = C.amber; g.lineWidth = 5; g.stroke(); } fx.draw(g);
    },
  };
}

/** Tri : chaque objet a la couleur et le signe de son bac. */
export function trieur({ W, H, rand, end, beep }) {
  const total = 18; const fx = sparks(); let n = 0; let good = 0; let item = null; let hold = null; const bw = W / 4; const top = H - 96; const ICONS = ['fibres', 'plastique', 'verre', 'dechets']; let shake = [0, 0, 0, 0];
  const next = () => { if (n >= total) return end(good / total); n += 1; item = { k: Math.floor(rand() * 4), x: W / 2, y: -30, spin: rand() * 6 }; return null; }; next();
  const drop = (k) => { if (!item) return; const ok = k === item.k; if (ok) { good += 1; fx.burst(bw * (k + 0.5), top, TEAMS[k]); } else shake[k] = 0.4; beep(ok); hold = null; next(); };
  return {
    time: 42, peek: () => ({ item, bin: (k) => [bw * (k + 0.5), top + 20] }), down(x, y) { if (item && dist(x, y, item.x, item.y) < 70) hold = [x - item.x, y - item.y]; else if (y > top - 10) drop(clamp(Math.floor(x / bw), 0, 3)); }, move(x, y) { if (hold && item) { item.x = clamp(x - hold[0], 20, W - 20); item.y = y - hold[1]; if (item.y > top - 14) drop(clamp(Math.floor(item.x / bw), 0, 3)); } }, up() { hold = null; },
    tick(dt) { fx.tick(dt); shake = shake.map((v) => Math.max(0, v - dt)); if (item && !hold) { item.y += (item.y < H * 0.22 ? 420 : 34 + n * 5) * dt; if (item.y > top - 14) { beep(false); next(); } } }, late: () => good / total,
    draw(g) {
      box(g, 0, 0, W, H, 0, '#dfeaf2'); box(g, W / 2 - 46, 0, 92, top, 0, '#c6d5e3'); for (let i = 0; i < 9; i += 1) box(g, W / 2 - 40, ((performance.now() / 22 + i * 52) % (top + 40)) - 30, 80, 6, 3, '#b2c4d5');
      TEAMS.forEach((c, k) => { const x = bw * k + (shake[k] ? Math.sin(performance.now() / 25) * 5 : 0); shape(g, [[x + 6, top], [x + bw - 6, top], [x + bw - 16, H - 8], [x + 16, H - 8]], c, C.navy, 4); mark(g, k, x + bw / 2, top + 46, 17); });
      if (item) { disc(g, item.x, item.y + 6, 36, '#12284a22'); disc(g, item.x, item.y, 35, '#fff', TEAMS[item.k], 7); pic(g, ICONS[item.k], item.x, item.y - 5, 34); mark(g, item.k, item.x + 24, item.y + 24, 11, TEAMS[item.k]); } text(g, `${good} / ${total}`, 14, 22, 20, C.navy, 'left'); fx.draw(g);
    },
  };
}

/** Pompiers : un feu grandit, puis gagne la maison voisine. */
export function pompiers({ W, H, rand, end, beep }) {
  const cols = W > H ? 6 : 4; const rows = W > H ? 3 : 5; const cw = W / cols; const ch = H / rows; const L = Array.from({ length: cols * rows }, (_, i) => ({ i, x: (i % cols + 0.5) * cw, y: (Math.floor(i / cols) + 0.55) * ch, f: 0, lost: false, wet: 0, tint: [C.red, '#d98a4b', '#7b8fb0', '#b0695a'][i % 4] })); const fx = sparks(); let clock = 0; let wait = 0.4; let steam = [];
  const near = (h) => L.filter((o) => o !== h && Math.abs(o.i % cols - h.i % cols) + Math.abs(Math.floor(o.i / cols) - Math.floor(h.i / cols)) === 1); const saved = () => L.filter((h) => !h.lost).length / L.length;
  return {
    time: 36, peek: () => ({ fires: L.filter((h) => h.f) }), down(x, y) { const h = L.find((o) => !o.lost && Math.abs(o.x - x) < cw / 2 && Math.abs(o.y - y) < ch / 2); if (!h) return; steam.push({ x: h.x, y: h.y, t: 0.5 }); if (h.f > 0) { h.f -= 0.55; if (h.f <= 0) { h.f = 0; h.wet = 2; beep(true); } fx.burst(h.x, h.y - 8, '#8fd3f7', 12); } },
    tick(dt) { fx.tick(dt); clock += dt; wait -= dt; steam = steam.filter((s) => (s.t -= dt) > 0); if (wait <= 0 && clock < 33) { wait = Math.max(0.75, 1.9 - clock * 0.035) * (0.8 + rand() * 0.4); const free = L.filter((h) => !h.lost && !h.f && h.wet <= 0); const h = free[Math.floor(rand() * free.length)]; if (h) h.f = 0.3; }
      for (const h of L) { h.wet = Math.max(0, h.wet - dt); if (h.lost || !h.f) continue; const was = h.f; h.f += dt * 0.27; if (was < 1.25 && h.f >= 1.25) { const o = near(h).find((q) => !q.lost && !q.f && q.wet <= 0); if (o) o.f = 0.3; } if (h.f >= 1.9) { h.lost = true; h.f = 0; beep(false); } } if (L.every((h) => h.lost)) end(0); return null; }, late: () => clamp((saved() - 0.35) / 0.62),
    draw(g) {
      box(g, 0, 0, W, H, 0, C.grass); for (let i = 1; i < cols; i += 1) box(g, i * cw - 4, 0, 8, H, 0, '#e9dcc3'); for (let i = 1; i < rows; i += 1) box(g, 0, i * ch - 4, W, 8, 0, '#e9dcc3'); const s = Math.min(cw, ch) * 0.31;
      for (const h of L) { const { x, y } = h; g.fillStyle = '#12284a22'; g.fillRect(x - s, y + s * 0.8, s * 2.15, s * 0.2); if (h.lost) { box(g, x - s, y - s * 0.1, s * 2, s, 3, '#5a5560'); shape(g, [[x - s, y - s * 0.1], [x - s * 0.4, y - s * 0.6], [x, y - s * 0.1], [x + s * 0.6, y - s * 0.5], [x + s, y]], '#3d3946'); continue; } box(g, x - s, y - s * 0.25, s * 2, s * 1.15, 4, '#fff3dd', C.navy, 3); shape(g, [[x - s * 1.25, y - s * 0.2], [x, y - s * 1.15], [x + s * 1.25, y - s * 0.2]], h.tint, C.navy, 3); box(g, x - s * 0.2, y + s * 0.25, s * 0.45, s * 0.62, 2, C.navy2); if (h.wet > 0) disc(g, x + s, y - s * 0.7, 8, '#8fd3f7'); if (h.f) flame(g, x, y + s * 0.5, s * (0.6 + h.f)); }
      for (const p of steam) disc(g, p.x, p.y, (0.5 - p.t) * 90, '', `rgba(110,190,240,${p.t * 2})`, 6); fx.draw(g);
    },
  };
}
function flame(g, x, y, s) { const w = Math.sin(performance.now() / 90 + x) * s * 0.12; for (const [k, c] of [[1, '#f2562f'], [0.66, '#ff9d2e'], [0.36, '#ffe27a']]) { g.beginPath(); g.moveTo(x - s * 0.55 * k, y); g.quadraticCurveTo(x - s * 0.6 * k, y - s * 0.7 * k, x + w, y - s * 1.5 * k); g.quadraticCurveTo(x + s * 0.65 * k, y - s * 0.7 * k, x + s * 0.55 * k, y); g.quadraticCurveTo(x, y + s * 0.3 * k, x - s * 0.55 * k, y); g.fillStyle = c; g.fill(); } }

/** Convoi de nuit : la route défile, la pièce géante doit rester dessus. */
export function convoi({ W, H, rand, end, beep }) {
  const p = [rand() * 6, rand() * 6]; const half = Math.min(W * 0.17, 74); let d = 0; let x = W / 2; let aim = W / 2; let ok = 0; let all = 0; let out = 0; const road = (z) => W / 2 + (Math.sin(z / 210 + p[0]) * 0.6 + Math.sin(z / 95 + p[1]) * 0.24) * Math.min(150, W / 2 - half - 24) * clamp(z / 500); const y = H * 0.74; const trees = Array.from({ length: 26 }, () => [rand() * W, rand() * (H + 120), 9 + rand() * 9]);
  const res = () => (all ? clamp((ok / all - 0.48) / 0.5) : 0);
  return {
    time: 34, peek: () => ({ x: road(d + 20) }), down(a) { aim = a; }, move(a) { aim = a; }, up() {}, late: res, tick(dt) { d += dt * (150 + Math.min(110, d / 28)); x += clamp(aim - x, -330 * dt, 330 * dt); all += dt; const off = Math.max(Math.abs(x - road(d)), Math.abs(x - road(d - 62))); const fine = off < half - 17; if (fine) ok += dt; if (!fine && !out) beep(false); out = fine ? 0 : out + dt; },
    draw(g) {
      box(g, 0, 0, W, H, 0, '#27456b'); for (const [a, b, r] of trees) { const q = ((b + d) % (H + 120)) - 40; if (Math.abs(a - road(d + y - q)) > half + r + 6) { disc(g, a, q, r, '#1d5a52'); disc(g, a - 2, q - 3, r * 0.6, '#2a7a68'); } }
      const strip = (w, c) => { g.beginPath(); for (let q = -10; q <= H + 10; q += 14) g.lineTo(road(d + y - q) - w, q); for (let q = H + 10; q >= -10; q -= 14) g.lineTo(road(d + y - q) + w, q); g.fillStyle = c; g.fill(); }; strip(half + 7, '#dfe7ef'); strip(half, '#54657f'); g.strokeStyle = '#ffd86b'; g.lineWidth = 4; g.setLineDash([18, 20]); g.lineDashOffset = -d; g.beginPath(); for (let q = -10; q <= H + 10; q += 14) g.lineTo(road(d + y - q), q); g.stroke(); g.setLineDash([]);
      const gr = g.createLinearGradient(0, y - 190, 0, y - 40); gr.addColorStop(0, '#ffe9a000'); gr.addColorStop(1, '#ffe9a070'); shape(g, [[x - 10, y - 36], [x + 10, y - 36], [x + 60, y - 190], [x - 60, y - 190]], gr); const sh = out ? Math.sin(performance.now() / 22) * 3 : 0;
      g.save(); g.translate(x + sh, y); g.rotate(clamp((aim - x) / 500, -0.15, 0.15)); box(g, -18, 0, 36, 78, 5, '#33496b', C.navy, 3); for (const q of [10, 26, 42, 58]) { box(g, -24, q, 7, 12, 2, '#101c33'); box(g, 17, q, 7, 12, 2, '#101c33'); } box(g, -21, 8, 42, 62, 16, '#dfe8f2', C.navy, 3); disc(g, 0, 39, 13, '#f0a64b', C.navy, 3); box(g, -16, -36, 32, 33, 7, C.amber, C.navy, 3); box(g, -11, -31, 22, 9, 3, '#bfe6f5'); g.restore(); if (out) { g.strokeStyle = C.red; g.lineWidth = 10; g.strokeRect(0, 0, W, H); }
    },
  };
}

/** Froid extrême : refroidir par à-coups. Trop longtemps d'un coup, la pièce casse. */
export function froid({ W, H, end, beep }) {
  const total = 3; let n = 0; let cold = 0; let strain = 0; let hold = false; let clock = 0; let crack = 0; let breaks = 0; const goal = [0.92, 0.95, 1]; const fx = sparks(); const left = () => n / total;
  const done = () => end(clamp(1.08 - breaks * 0.2 - Math.max(0, clock - 26) * 0.02, 0.4));
  return {
    time: 50, peek: () => ({ strain, hold }), down() { hold = true; }, up() { hold = false; }, late: () => (left() * 0.6), tick(dt) {
      clock += dt; fx.tick(dt); if (crack > 0) { crack -= dt; return null; } if (hold) { cold += dt * (0.2 - n * 0.015); strain += dt * (0.5 + n * 0.09); } else { strain = Math.max(0, strain - dt * 0.72); cold = Math.max(0, cold - dt * 0.012); }
      if (strain >= 1) { breaks += 1; strain = 0.25; cold = Math.max(0, cold - 0.4); crack = 0.8; hold = false; beep(false); } if (cold >= goal[n]) { beep(true); fx.burst(W / 2, H * 0.45, '#bfeaff', 26); n += 1; cold = 0; strain = 0; hold = false; if (n === total) return done(); } return null; },
    draw(g) {
      box(g, 0, 0, W, H, 0, '#dcecf6'); const x = W / 2; const y = H * 0.46; const r = Math.min(W, H) * 0.25; const col = `rgb(${lerp(232, 120, cold)},${lerp(132, 200, cold)},${lerp(96, 246, cold)})`; const sh = strain > 0.75 ? Math.sin(performance.now() / 18) * 3 : 0;
      disc(g, x + sh, y, r + 26, '#fff', C.navy, 4); g.beginPath(); g.arc(x + sh, y, r, 0, 7); g.strokeStyle = C.navy; g.lineWidth = r * 0.62; g.stroke(); g.strokeStyle = col; g.lineWidth = r * 0.52; g.stroke(); for (let i = 0; i < 10; i += 1) { const a = (i / 10) * 6.283; g.strokeStyle = '#12284a55'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + sh + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75); g.lineTo(x + sh + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25); g.stroke(); } if (cold > 0.4) for (let i = 0; i < 12; i += 1) { const a = i * 0.52; disc(g, x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05, 5 * (cold - 0.35) * 1.7, '#ffffffd0'); }
      if (crack > 0) { g.strokeStyle = C.red; g.lineWidth = 6; g.beginPath(); g.moveTo(x - r, y - r * 0.8); g.lineTo(x - r * 0.3, y - 8); g.lineTo(x + r * 0.1, y - r * 0.4); g.lineTo(x + r, y + r * 0.8); g.stroke(); } const bw = Math.min(W - 60, 420); const bx = x - bw / 2; const temp = Math.round(lerp(20, -269, Math.min(1, cold / goal[Math.min(n, 2)])));
      text(g, `${temp} °C`, x, y, 26, C.navy); box(g, bx, 22, bw, 20, 10, '#b9cede'); box(g, bx, 22, bw * clamp(cold / goal[Math.min(n, 2)]), 20, 10, C.blue); pic(g, 'froid', bx - 2, 32, 30); const by = H - 52; box(g, bx, by, bw, 24, 12, '#b9cede'); box(g, bx, by, bw * clamp(strain), 24, 12, strain > 0.75 ? C.red : strain > 0.5 ? C.amber : C.green); box(g, bx + bw * 0.75, by - 5, 4, 34, 2, C.navy); pic(g, 'alert', bx - 2, by + 12, 30); for (let i = 0; i < total; i += 1) disc(g, x - 24 + i * 24, 62, 7, i < n ? C.teal : '#fff', C.navy, 3); fx.draw(g);
    },
  };
}

/** Pêche au deutérium : un filet, des billes bleues, des rouges à éviter. */
export function isotopes({ W, H, rand, end, beep }) {
  let x = W / 2; let aim = x; const L = []; let wait = 0.3; let clock = 0; let good = 0; let bad = 0; let shown = 0; const fx = sparks(); const y = H - 46; const score = () => clamp((good - bad * 1.2) / Math.max(1, shown) / 0.84); void end;
  return {
    time: 36, peek: () => ({ balls: L, y }), down(a) { aim = a; }, move(a) { aim = a; }, late: score, tick(dt) {
      fx.tick(dt); clock += dt; wait -= dt; x = lerp(x, aim, Math.min(1, dt * 16)); if (wait <= 0 && clock < 33) { wait = Math.max(0.36, 0.78 - clock * 0.013); const red = rand() < 0.3; L.push({ x: 26 + rand() * (W - 52), y: -16, red, v: 135 + clock * 4 + rand() * 50, w: rand() * 6 }); }
      for (let i = L.length - 1; i >= 0; i -= 1) { const b = L[i]; b.y += b.v * dt; b.x += Math.sin(b.y / 40 + b.w) * 0.7; if (b.y > y - 16 && b.y < y + 12 && Math.abs(b.x - x) < 46) { if (b.red) { bad += 1; beep(false); } else { good += 1; shown += 1; beep(true); } fx.burst(b.x, y, b.red ? C.red : '#7cc7ff'); L.splice(i, 1); } else if (b.y > H + 20) { if (!b.red) shown += 1; L.splice(i, 1); } } },
    draw(g) {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#9fe0f2'); gr.addColorStop(1, '#2f7fb8'); box(g, 0, 0, W, H, 0, gr); for (let i = 0; i < 12; i += 1) disc(g, (i * 97) % W, H - ((performance.now() / 30 + i * 61) % (H + 30)), 3 + (i % 3) * 2, '#ffffff30');
      for (const b of L) { if (b.red) { disc(g, b.x, b.y, 15, C.red, C.navy, 3); shape(g, [[b.x - 6, b.y - 6], [b.x + 6, b.y + 6]], '', '#fff', 4); shape(g, [[b.x + 6, b.y - 6], [b.x - 6, b.y + 6]], '', '#fff', 4); } else { disc(g, b.x, b.y, 16, '#3aa0ff', C.navy, 3); text(g, 'D', b.x, b.y + 1, 17, '#fff'); } }
      g.beginPath(); g.moveTo(x - 46, y - 8); g.quadraticCurveTo(x, y + 62, x + 46, y - 8); g.fillStyle = '#ffffff55'; g.fill(); g.strokeStyle = '#ffffffb0'; g.lineWidth = 2; g.stroke(); for (const q of [-22, 0, 22]) { g.beginPath(); g.moveTo(x + q, y - 6); g.lineTo(x + q * 0.6, y + 20); g.stroke(); } box(g, x - 50, y - 13, 100, 10, 5, C.amber, C.navy, 3); fx.draw(g); text(g, String(good), 16, 24, 24, C.navy, 'left');
    },
  };
}

/** Robot de découpe : on retire d'abord ce qui ne porte plus rien. */
export function decoupe({ W, H, rand, end, beep }) {
  const cols = 6; const rows = W > H ? 5 : 7; const u = Math.min((W - 40) / cols, (H - 90) / rows); const ox = (W - u * cols) / 2; const oy = H - 34 - u * rows; const L = []; for (let r = 0; r < rows; r += 1) { let c = 0; while (c < cols) { const w = Math.min(cols - c, 1 + Math.floor(rand() * 3)); if (r > 0 || rand() < 0.75) L.push({ r, c, w, k: Math.floor(rand() * 4), out: 0, no: 0, spot: rand() }); c += w; } }
  const total = L.length; let miss = 0; let clock = 0; const fx = sparks(); const over = (a, b) => a.r === b.r - 1 && a.c < b.c + b.w && b.c < a.c + a.w; const free = (b) => !L.some((a) => !a.out && over(a, b)); const tint = ['#9fb4cc', '#e0b26d', '#7fb8a8', '#c79bc0']; let arm = [W / 2, 30];
  return {
    time: 48, peek: () => ({ open: L.filter((b) => !b.out && free(b)).map((b) => [ox + (b.c + b.w / 2) * u, oy + (b.r + 0.5) * u]) }), down(x, y) { const b = L.find((o) => !o.out && x >= ox + o.c * u && x < ox + (o.c + o.w) * u && y >= oy + o.r * u && y < oy + (o.r + 1) * u); if (!b) return; arm = [ox + (b.c + b.w / 2) * u, oy + b.r * u]; if (free(b)) { b.out = 0.01; fx.burst(arm[0], arm[1] + u / 2, C.amber, 12); beep(true); if (L.every((o) => o.out)) { const v = clamp(1.06 - miss * 0.07 - Math.max(0, clock - total * 0.95) * 0.02, 0.4); setTimeout(() => end(v), 500); } } else { miss += 1; b.no = 0.4; for (const a of L) if (!a.out && over(a, b)) a.no = 0.4; beep(false); } },
    late: () => (L.filter((o) => o.out).length / total) * 0.8 - miss * 0.03, tick(dt) { clock += dt; fx.tick(dt); for (const b of L) { if (b.out) b.out += dt; b.no = Math.max(0, b.no - dt); } },
    draw(g) {
      box(g, 0, 0, W, H, 0, '#e6edf4'); box(g, 0, H - 34, W, 34, 0, '#b8a88c'); for (const b of L) { if (b.out > 0.45) continue; const k = b.out ? 1 - b.out / 0.45 : 1; const x = ox + b.c * u + (b.no ? Math.sin(performance.now() / 20) * 3 : 0); const y = oy + b.r * u - (1 - k) * 90; g.globalAlpha = k; box(g, x + 2, y + 2, b.w * u - 4, u - 4, 7, b.no ? '#f08a78' : tint[b.k], C.navy, 3); box(g, x + 8, y + 8, b.w * u - 16, 5, 2, '#ffffff60'); for (let i = 0; i < b.w; i += 1) disc(g, x + (i + 0.5) * u, y + u * 0.62, 4, '#12284a55'); g.globalAlpha = 1; }
      g.strokeStyle = C.navy; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(W - 26, 8); g.lineTo((arm[0] + W) / 2, Math.max(16, arm[1] - 90)); g.lineTo(arm[0], arm[1] - 6); g.stroke(); g.strokeStyle = C.amber; g.lineWidth = 7; g.stroke(); disc(g, arm[0], arm[1] - 6, 9, C.red, C.navy, 3); fx.draw(g);
    },
  };
}

/** Grande grue : le doigt mène le chariot, la pièce pend au bout du câble et descend toute seule. Aller trop vite la fait balancer. */
export function levage({ W, H, rand, end, beep }) {
  const half = Math.min(W * 0.075, 30); const top = H * 0.17; const floor = H * 0.86; const size = Math.min(W * 0.2, 86); const fx = sparks(); const side = rand() < 0.5 ? 1 : -1; const off = () => W * (0.29 + rand() * 0.04); const spots = [W / 2 + side * off(), W / 2 - side * off(), W / 2 + side * W * (0.02 + rand() * 0.04)];
  let n = 0; let x = W / 2 - side * W * 0.12; let aim = x; let v = 0; let a = 0; let w = 0; let rope = H * 0.1; let rest = 0.6; let clock = 0; const got = []; const set = []; const span = floor - top - size * 0.5; const time = [6.2, 5.6, 5.2]; const tail = () => x + Math.sin(a) * rope; const wind = () => (n === 2 ? Math.sin(clock * 1.7) * 0.12 : 0);
  const score = () => got.reduce((s, q) => s + q, 0) / 3;
  return {
    time: 24, peek: () => ({ x, goal: spots[n], load: tail() }), down(q) { aim = q; }, move(q) { aim = q; }, up() {}, late: score,
    tick(dt) {
      clock += dt; fx.tick(dt); const was = v; v += clamp((clamp(aim, W * 0.08, W * 0.92) - x) * 3.2 - v, -520 * dt, 520 * dt); x += v * dt; const push = (v - was) / dt; w += (-(620 / (rope + 60)) * Math.sin(a) - (push / (rope + 90)) * 0.55 - w * 1.5 + wind()) * dt; a = clamp(a + w * dt, -0.9, 0.9);
      if (n > 2) return null; if (rest > 0) { rest -= dt; return null; } rope += ((span - H * 0.1) / time[n]) * dt; if (rope < span) return null;
      const miss = Math.abs(tail() - spots[n]); const good = clamp(1.12 - miss / (half * 2.4)); got.push(good); set.push([good > 0 ? spots[n] + clamp(tail() - spots[n], -half, half) * (good > 0.85 ? 0.15 : 1) : tail(), good]); beep(good > 0.5); if (good > 0.5) fx.burst(spots[n], floor - size * 0.4, '#ffe08a', 22); n += 1; rope = H * 0.1; rest = 0.5; a *= 0.3; w = 0; if (n > 2) return end(score()); return null;
    },
    draw(g) {
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#8fd0ee'); sky.addColorStop(1, '#fbe7c6'); box(g, 0, 0, W, H, 0, sky); for (let i = 0; i < 6; i += 1) box(g, i * W * 0.19 - 10, H * (0.52 + (i % 3) * 0.06), W * 0.13, H * 0.4, 6, '#ffffff66'); box(g, 0, floor, W, H - floor, 0, '#cdb68c'); box(g, 0, floor, W, 8, 0, '#a8916a');
      const piece = (px, py, turn, alpha = 1) => { g.save(); g.globalAlpha = alpha; g.translate(px, py); g.rotate(turn); const s = size; g.beginPath(); g.moveTo(-s * 0.36, s * 0.5); g.lineTo(-s * 0.36, -s * 0.5); g.quadraticCurveTo(s * 0.6, -s * 0.55, s * 0.5, 0); g.quadraticCurveTo(s * 0.6, s * 0.55, -s * 0.36, s * 0.5); g.closePath(); g.fillStyle = C.steel; g.fill(); g.lineWidth = 4; g.strokeStyle = C.navy; g.stroke(); g.beginPath(); g.ellipse(s * 0.05, 0, s * 0.2, s * 0.28, 0, 0, 7); g.fillStyle = '#f6b8e4'; g.fill(); g.stroke(); for (const q of [-0.32, 0.32]) disc(g, -s * 0.2, q * s, 4, C.amber, C.navy, 2); g.restore(); };
      spots.forEach((p, i) => { const on = i === n; box(g, p - size * 0.56, floor - 7, size * 1.12, 14, 4, on ? C.amber : '#8f7d5c', C.navy, 3); if (on) { g.setLineDash([8, 7]); box(g, p - size * 0.44, floor - size - 9, size * 1.0, size, 12, '#ffffff55', C.navy, 3); g.setLineDash([]); const y = floor - size - 30 + Math.sin(clock * 5) * 5; shape(g, [[p - 11, y - 12], [p + 11, y - 12], [p, y + 4]], C.amber, C.navy, 3); } });
      for (const [p, good] of set) piece(p, floor - size * 0.5 - 7, (1 - good) * 0.3); const mast = W * 0.05; box(g, mast - 9, top - 26, 18, floor - top + 26, 2, C.amber, C.navy, 3); g.strokeStyle = C.navy; g.lineWidth = 2; for (let y = top; y < floor - 12; y += 22) { g.beginPath(); g.moveTo(mast - 8, y); g.lineTo(mast + 8, y + 20); g.stroke(); } box(g, 0, top - 14, W, 16, 3, C.amber, C.navy, 3); for (let q = 14; q < W; q += 26) { g.beginPath(); g.moveTo(q, top - 13); g.lineTo(q + 13, top + 1); g.stroke(); }
      box(g, x - 24, top - 4, 48, 20, 5, C.red, C.navy, 3); disc(g, x - 14, top - 5, 5, C.navy); disc(g, x + 14, top - 5, 5, C.navy); if (n < 3) { const tx = tail(); const ty = top + 14 + Math.cos(a) * rope; g.strokeStyle = C.navy; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x, top + 14); g.lineTo(tx, ty - size * 0.5); g.stroke(); piece(tx, ty, a * 0.8); const ok = Math.abs(tx - spots[n]) < half; g.setLineDash([5, 8]); g.strokeStyle = ok ? C.green : '#12284a66'; g.lineWidth = 3; g.beginPath(); g.moveTo(tx, ty + size * 0.55); g.lineTo(tx, floor - 8); g.stroke(); g.setLineDash([]); }
      if (n === 2) for (let i = 0; i < 3; i += 1) { const q = ((clock * 90 + i * 140) % (W + 120)) - 60; g.strokeStyle = '#ffffffaa'; g.lineWidth = 4; g.beginPath(); g.moveTo(q, H * (0.3 + i * 0.12)); g.quadraticCurveTo(q + 22, H * (0.3 + i * 0.12) - 8, q + 46, H * (0.3 + i * 0.12)); g.stroke(); } fx.draw(g);
    },
  };
}
