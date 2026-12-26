// Dix mini-jeux de la 0.7. `hard` (0 à 5) : la difficulté monte doucement avec les réussites du joueur.
import { C, TEAMS, clamp, lerp, dist, box, disc, shape, text, mark, pic, shuffle, sparks } from './kit.js';

const line = (g, pts, color, w) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
const glow = (g, x, y, r, a, b) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, a); q.addColorStop(1, b); disc(g, x, y, r, q); };
const trees = (g, l) => l.forEach(([x, y, s]) => { disc(g, x + 3, y + 4, 11 * s, '#12284a22'); disc(g, x, y, 11 * s, '#6fb35c'); disc(g, x - 3 * s, y - 3 * s, 6 * s, '#8fcc74'); });

/** Tour de contrôle : tracer du doigt la route de chaque avion jusqu'à la piste de sa couleur. */
export function avions({ W, H, rand, end, beep, hard = 0 }) {
  const total = 9 + Math.min(3, hard); const speed = 40 + hard * 3; const fx = sparks(); const L = []; let made = 0; let done = 0; let good = 0; let wait = 0.2; let hold = null; const side = W > H; const deco = Array.from({ length: 14 }, () => [rand() * W, rand() * H, 0.7 + rand() * 0.6]);
  const ways = side ? [[W * 0.42, H * 0.34], [W * 0.58, H * 0.66]] : [[W * 0.32, H * 0.46], [W * 0.68, H * 0.6]]; const len = 74; const doors = ways.map(([x, y]) => [x - len / 2, y]);
  const land = (p, ok) => { L.splice(L.indexOf(p), 1); if (hold === p) hold = null; done += 1; if (ok) good += 1; beep(ok); fx.burst(p.x, p.y, ok ? TEAMS[p.k] : C.red, 14); if (done >= total) end(good / total); };
  return {
    time: 70, peek: () => ({ planes: L, doors }), late: () => good / total,
    down(x, y) { const p = L.filter((o) => dist(o.x, o.y, x, y) < 42).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (p) { hold = p; p.way = []; } },
    move(x, y) { if (!hold) return; const w = hold.way; const [a, b] = w.at(-1) || [hold.x, hold.y]; if (dist(a, b, x, y) > 8) w.push([x, y]); const d = doors[hold.k]; if (dist(x, y, d[0], d[1]) < 26) { w.push([...d]); hold.home = true; hold = null; } else hold.home = false; }, up() { hold = null; },
    tick(dt) {
      fx.tick(dt); wait -= dt; if (wait <= 0 && made < total && L.length < 4) { wait = 5.2 - hard * 0.25; made += 1; const e = Math.floor(rand() * 4); const u = 0.15 + rand() * 0.7; const x = e === 0 ? -20 : e === 1 ? W + 20 : u * W; const y = e === 2 ? -20 : e === 3 ? H + 20 : u * H; L.push({ x, y, a: Math.atan2(H / 2 - y, W / 2 - x) + (rand() - 0.5) * 0.6, k: Math.floor(rand() * 2), way: [], t: 0 }); }
      for (const p of [...L]) { p.t += dt; const n = p.way[0]; if (n) { p.a = Math.atan2(n[1] - p.y, n[0] - p.x); if (dist(p.x, p.y, n[0], n[1]) < speed * dt + 2) { p.way.shift(); if (!p.way.length && p.home) { land(p, true); continue; } } } p.x += Math.cos(p.a) * speed * dt; p.y += Math.sin(p.a) * speed * dt; if (!p.way.length && p.t > 1.5) { if (p.x < 24 || p.x > W - 24) { p.a = Math.PI - p.a; p.x = clamp(p.x, 24, W - 24); } if (p.y < 24 || p.y > H - 24) { p.a = -p.a; p.y = clamp(p.y, 24, H - 24); } } }
      for (const p of [...L]) { const o = L.find((q) => q !== p && p.t > 1 && q.t > 1 && dist(p.x, p.y, q.x, q.y) < 17); if (o && L.includes(p)) { land(p.home && !o.home ? o : p, false); for (const q of [p, o]) q.t = 0; } }
    },
    draw(g) {
      box(g, 0, 0, W, H, 0, '#a9d98b'); trees(g, deco); ways.forEach(([x, y], k) => { box(g, x - len / 2 - 6, y - 17, len + 12, 34, 8, '#5b6b80', C.navy, 3); for (let i = 0; i < 4; i += 1) box(g, x - len / 2 + 22 + i * 14, y - 2, 8, 4, 2, '#ffffffcc'); disc(g, doors[k][0], y, 18 + Math.sin(performance.now() / 260) * 3, `${TEAMS[k]}55`); disc(g, doors[k][0], y, 14, TEAMS[k], '#fff', 3); mark(g, k, doors[k][0], y, 8); });
      for (const p of L) if (p.way.length) { g.setLineDash([3, 10]); line(g, [[p.x, p.y], ...p.way], TEAMS[p.k], 5); g.setLineDash([]); }
      for (const p of L) { const near = L.some((q) => q !== p && dist(p.x, p.y, q.x, q.y) < 58); if (near) disc(g, p.x, p.y, 27, '#e8543f33', C.red, 3); g.save(); g.translate(p.x + 6, p.y + 9); g.rotate(p.a); shape(g, [[17, 0], [-4, 15], [-8, 15], [-3, 0], [-8, -15], [-4, -15]], '#12284a25'); g.restore(); g.save(); g.translate(p.x, p.y); g.rotate(p.a); shape(g, [[3, 0], [-7, 19], [-12, 19], [-6, 0], [-12, -19], [-7, -19]], TEAMS[p.k], C.navy, 2.5); shape(g, [[-12, 0], [-19, 8], [-21, 8], [-18, 0], [-21, -8], [-19, -8]], TEAMS[p.k], C.navy, 2.5); box(g, -19, -5, 38, 10, 5, '#fff', C.navy, 2.5); g.restore(); mark(g, p.k, p.x, p.y, 6, C.navy); }
      box(g, 8, 8, 92, 30, 15, '#ffffffdd'); text(g, `${good} / ${total}`, 54, 24, 18); fx.draw(g);
    },
  };
}

/** Fouilles : chaque trou dit à combien de cases se cache la trouvaille la plus proche. */
export function fouilles({ W, H, rand, end, beep, hard = 0 }) {
  const side = W > H; const cols = side ? 10 : 7; const rows = side ? 5 : 8; const s = Math.min((W - 20) / cols, (H - 70) / rows); const ox = (W - s * cols) / 2; const oy = 56 + (H - 62 - s * rows) / 2; const count = 5; const digs = 24 - Math.min(5, hard); const fx = sparks(); const cell = Array.from({ length: cols * rows }, () => null); const THINGS = ['outils', 'cuivre', 'credits', 'mobilier', 'fer']; let left = digs; let over = 0;
  const hide = []; while (hide.length < count) { const i = Math.floor(rand() * cols * rows); if (hide.every((q) => far(q.i, i) > 2)) hide.push({ i, k: hide.length, got: false }); }
  function far(a, b) { return Math.abs((a % cols) - (b % cols)) + Math.abs(Math.floor(a / cols) - Math.floor(b / cols)); } const at = (i) => [ox + ((i % cols) + 0.5) * s, oy + (Math.floor(i / cols) + 0.5) * s]; const found = () => hide.filter((q) => q.got).length;
  const sense = () => { for (let i = 0; i < cell.length; i += 1) if (cell[i] && !cell[i].hit) cell[i].n = Math.min(9, ...hide.filter((q) => !q.got).map((q) => far(q.i, i))); };
  return {
    time: 75, peek: () => ({ cell, cols, at, far }), late: () => found() / count,
    down(x, y) { if (over) return; const c = Math.floor((x - ox) / s); const r = Math.floor((y - oy) / s); const i = r * cols + c; if (c < 0 || r < 0 || c >= cols || r >= rows || cell[i]) return; left -= 1; const h = hide.find((q) => q.i === i); const p = at(i); cell[i] = { hit: h || null, n: 0 }; fx.burst(p[0], p[1], h ? C.amber : '#d8b878', h ? 26 : 8); if (h) h.got = true; beep(h ? true : null); sense(); if (found() === count || left <= 0) over = 0.7; },
    tick(dt) { fx.tick(dt); if (over) { over -= dt; if (over <= 0) end(found() / count); } },
    draw(g) {
      box(g, 0, 0, W, H, 0, '#e9cf94'); for (let i = 0; i < 9; i += 1) line(g, [[(i * 83) % W, 60 + ((i * 137) % (H - 60))], [((i * 83) % W) + 26, 56 + ((i * 137) % (H - 60))]], '#d9bb7b', 3);
      hide.forEach((q, k) => { const x = 30 + k * 42; disc(g, x, 29, 18, q.got ? '#fff' : '#ffffff66', q.got ? C.amber : '#b89a5e', 3); if (q.got) pic(g, THINGS[k], x, 29, 24); else text(g, '?', x, 30, 18, '#8a7140'); }); pic(g, 'outils', W - 64, 29, 26); text(g, String(left), W - 28, 30, 24, left < 6 ? C.red : C.navy);
      const HEAT = ['', '#e8543f', '#f08a3c', '#ffb61b', '#cfd85a', '#7cc6d6', '#5aa6dc']; cell.forEach((q, i) => { const [x, y] = at(i); if (!q) { box(g, x - s / 2 + 2, y - s / 2 + 2, s - 4, s - 4, 9, (i % cols + Math.floor(i / cols)) % 2 ? '#f6e2b2' : '#f1d9a2', '#dcbf80', 2); return; } box(g, x - s / 2 + 2, y - s / 2 + 2, s - 4, s - 4, 9, '#b98f55', '#8f6b3a', 2.5); if (q.hit) { disc(g, x, y, s * 0.38, '#fff6d8'); pic(g, THINGS[q.hit.k], x, y, s * 0.55); } else { disc(g, x, y, s * 0.31, HEAT[Math.min(6, q.n)]); text(g, String(q.n), x, y + 1, s * 0.4, '#fff'); } }); fx.draw(g);
    },
  };
}

/** Tuyaux : tourner les morceaux pour amener l'eau jusqu'aux maisons. */
export function tuyaux({ W, H, rand, end, beep, hard = 0 }) {
  const side = W > H; const cols = side ? 8 : 5; const rows = side ? 4 : 6; const s = Math.min((W - 24) / cols, (H - 80) / rows); const ox = (W - s * cols) / 2; const oy = 40 + (H - 40 - s * rows) / 2; const fx = sparks(); let lvl = 0; let rest = 0; let L = []; let path = []; const D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; const turn = (m) => ((m << 1) | (m >> 3)) & 15; const at = (i) => [ox + ((i % cols) + 0.5) * s, oy + (Math.floor(i / cols) + 0.5) * s];
  function make() { // un chemin qui traverse, avec des détours, puis des morceaux au hasard autour
    const all = cols * rows; const goal = (side ? cols : rows) - 1 + 2 * Math.min(2, lvl) + (hard > 2 ? 2 : 0); for (let go = 0; ; go += 1) { const a = side ? Math.floor(rand() * rows) * cols : Math.floor(rand() * cols); const p = [a]; const seen = new Set(p); let ok = false; while (p.length < all) { const i = p.at(-1); if (side ? i % cols === cols - 1 : i >= all - cols) { ok = p.length > goal || go > 60; break; } const near = shuffle([0, 1, 2, 3], rand).map((d) => [i % cols + D[d][0], Math.floor(i / cols) + D[d][1]]).filter(([c, r]) => c >= 0 && r >= 0 && c < cols && r < rows && !seen.has(r * cols + c)); if (!near.length) break; const n = near[0][1] * cols + near[0][0]; p.push(n); seen.add(n); } if (ok) { path = p; break; } }
    const dir = (a, b) => D.findIndex(([x, y]) => a + x + y * cols === b); L = Array.from({ length: all }, () => ({ m: rand() < 0.5 ? 5 : 3, spin: 0 })); path.forEach((i, n) => { const from = n ? dir(i, path[n - 1]) : side ? 3 : 0; const to = n < path.length - 1 ? dir(i, path[n + 1]) : side ? 1 : 2; L[i].m = (1 << from) | (1 << to); L[i].want = L[i].m; }); for (const q of L) for (let k = Math.floor(rand() * 4); k > 0; k -= 1) q.m = turn(q.m); for (const i of path) if (rand() < 0.75) while (L[i].m === L[i].want) L[i].m = turn(L[i].m);
  } make();
  function flow() { let i = path[0]; let d = side ? 1 : 2; const wet = []; for (let n = 0; n < 60; n += 1) { const back = (d + 2) % 4; if (!L[i] || !(L[i].m & (1 << back))) return { wet, ok: false }; wet.push(i); const out = [0, 1, 2, 3].find((k) => k !== back && L[i].m & (1 << k)); const c = i % cols + D[out][0]; const r = Math.floor(i / cols) + D[out][1]; if (i === path.at(-1) && out === (side ? 1 : 2)) return { wet, ok: true }; if (c < 0 || r < 0 || c >= cols || r >= rows || wet.includes(r * cols + c)) return { wet, ok: false }; i = r * cols + c; d = out; } return { wet, ok: false }; }
  return {
    time: 70, peek: () => ({ bad: rest ? [] : path.filter((i) => L[i].m !== L[i].want).map(at) }), late: () => (lvl + (rest ? 1 : 0)) / 3,
    down(x, y) { if (rest) return; const c = Math.floor((x - ox) / s); const r = Math.floor((y - oy) / s); if (c < 0 || r < 0 || c >= cols || r >= rows) return; const q = L[r * cols + c]; q.m = turn(q.m); q.spin = 1; beep(null); if (flow().ok) { rest = 0.9; beep(true); const p = at(path.at(-1)); fx.burst(p[0], p[1], C.blue, 26); } },
    tick(dt) { fx.tick(dt); for (const q of L) q.spin = Math.max(0, q.spin - dt * 7); if (rest) { rest -= dt; if (rest <= 0) { rest = 0; lvl += 1; if (lvl > 2) return end(1); make(); } } return null; },
    draw(g) {
      box(g, 0, 0, W, H, 0, '#c9a77a'); for (let i = 0; i < 16; i += 1) disc(g, (i * 97) % W, 50 + ((i * 61) % (H - 50)), 5 + (i % 3) * 2, '#b8936480'); const F = flow(); const wet = new Set(F.wet);
      L.forEach((q, i) => { const [x, y] = at(i); box(g, x - s / 2 + 2, y - s / 2 + 2, s - 4, s - 4, 8, '#ecd9b8', '#a98558', 2); g.save(); g.translate(x, y); g.rotate((-q.spin * Math.PI) / 2); for (const [color, w] of [[C.navy, s * 0.4], [wet.has(i) ? '#4db4f0' : '#c3cfdd', s * 0.27], [wet.has(i) ? '#a8dcfb' : '#e4ebf2', s * 0.08]]) { const on = [0, 1, 2, 3].filter((d) => q.m & (1 << d)).map((d) => [D[d][0] * (s / 2 - 3), D[d][1] * (s / 2 - 3)]); g.beginPath(); g.moveTo(...on[0]); g.quadraticCurveTo(0, 0, ...on[1]); g.lineCap = 'butt'; g.strokeStyle = color; g.lineWidth = w; g.stroke(); } g.restore(); });
      const a = at(path[0]); const b = at(path.at(-1)); const A = side ? [a[0] - s * 0.5 - 2, a[1]] : [a[0], a[1] - s * 0.5 - 6]; const B = side ? [b[0] + s * 0.5 + 2, b[1]] : [b[0], b[1] + s * 0.5 + 4]; disc(g, ...A, 17, '#fff', C.blue, 4); pic(g, 'eau', ...A, 22); disc(g, ...B, 17, F.ok ? '#d9f2c4' : '#fff', F.ok ? C.green : C.navy, 4); pic(g, 'residence', ...B, 22); for (let i = 0; i < 3; i += 1) disc(g, W - 66 + i * 22, 18, 7, i < lvl || (i === lvl && rest) ? C.blue : '#ffffff80', C.navy, 2); fx.draw(g);
    },
  };
}

/** Tirs au but : toucher l'endroit visé quand le gardien est de l'autre côté. */
export function penalty({ W, H, rand, end, beep, hard = 0 }) {
  const total = 7; const gw = Math.min(W * 0.8, 440); const gx = (W - gw) / 2; const gy = H * 0.16; const gh = Math.min(H * 0.34, 150); const reach = gw * 0.1; const fx = sparks(); let n = 0; let good = 0; let clock = rand() * 6; let ball = null; let k = W / 2; let kv = 0; let tell = null; const list = []; const pace = 1.5 + hard * 0.12; const foot = [W / 2, H * 0.86];
  const drift = () => W / 2 + Math.sin(clock * pace) * gw * 0.3 + Math.sin(clock * pace * 0.43 + 1) * gw * 0.07;
  return {
    time: 45, peek: () => ({ k, v: kv, ready: !ball, left: [gx + gw * 0.07, gy + gh * 0.4], right: [gx + gw * 0.93, gy + gh * 0.4], mid: W / 2 }), late: () => good / total,
    down(x, y) { if (ball || n >= total) return; ball = { x: clamp(x, 10, W - 10), y: clamp(y, gy - 40, gy + gh), t: 0 }; beep(null); },
    tick(dt) {
      fx.tick(dt); const was = k; if (ball) { ball.t += dt / 0.62; if (ball.t > 0.22) k += clamp(ball.x - k, -(gw * (0.42 + hard * 0.025)) * dt, gw * (0.42 + hard * 0.025) * dt); } else { clock += dt; k = lerp(k, drift(), Math.min(1, dt * 5)); } kv = (k - was) / dt; if (tell) { tell.t -= dt; if (tell.t <= 0) tell = null; }
      if (ball && ball.t >= 1) { const inside = ball.x > gx + 4 && ball.x < gx + gw - 4 && ball.y > gy + 4 && ball.y < gy + gh; const ok = inside && Math.abs(ball.x - k) > reach; if (ok) { good += 1; fx.burst(ball.x, ball.y, C.amber, 24); } list.push(ok); beep(ok); tell = { ok, t: 0.7 }; n += 1; ball = null; if (n >= total) return end(good / total); } return null;
    },
    draw(g) {
      box(g, 0, 0, W, H, 0, '#7cc65a'); for (let i = 0; i < 7; i += 2) box(g, 0, gy + gh + ((H - gy - gh) / 7) * i, W, (H - gy - gh) / 7, 0, '#88d066'); box(g, 0, 0, W, gy + gh * 0.7, 0, '#33557f'); for (let r = 0; r < 4; r += 1) for (let i = 0; i < W / 17; i += 1) disc(g, 8 + i * 17 + (r % 2) * 8, 10 + r * ((gy + gh * 0.5) / 4) + Math.sin(performance.now() / 240 + i + r) * (tell?.ok ? 5 : 1), 6, ['#f6c9a0', '#e8543f', '#ffb61b', '#bfe6f5'][(i * 3 + r) % 4]);
      box(g, gx, gy, gw, gh, 2, '#ffffff33'); g.strokeStyle = '#ffffff88'; g.lineWidth = 1.2; for (let x = gx; x <= gx + gw; x += 15) { g.beginPath(); g.moveTo(x, gy); g.lineTo(x, gy + gh); g.stroke(); } for (let y = gy; y <= gy + gh; y += 15) { g.beginPath(); g.moveTo(gx, y); g.lineTo(gx + gw, y); g.stroke(); } line(g, [[gx, gy + gh], [gx, gy], [gx + gw, gy], [gx + gw, gy + gh]], '#fff', 9); box(g, 0, gy + gh, W, 5, 0, '#fff');
      const tilt = clamp(kv / 500, -0.7, 0.7); g.save(); g.translate(k, gy + gh); g.rotate(tilt); const h = gh * 0.72; box(g, -13, -h * 0.42, 10, h * 0.42, 4, C.navy); box(g, 3, -h * 0.42, 10, h * 0.42, 4, C.navy); line(g, [[-16, -h * 0.72], [-30, -h * 1.02]], C.amber, 10); line(g, [[16, -h * 0.72], [30, -h * 1.02]], C.amber, 10); disc(g, -31, -h * 1.05, 7, '#fff', C.navy, 2); disc(g, 31, -h * 1.05, 7, '#fff', C.navy, 2); box(g, -17, -h * 0.82, 34, h * 0.44, 9, C.amber, C.navy, 3); disc(g, 0, -h * 0.96, 12, '#f6c9a0', C.navy, 3); g.restore();
      const b = ball ? [lerp(foot[0], ball.x, ball.t), lerp(foot[1], ball.y, ball.t) - Math.sin(ball.t * Math.PI) * 26, lerp(19, 10, ball.t)] : [...foot, 19]; disc(g, b[0] + 4, (ball ? lerp(foot[1], gy + gh, ball.t) : foot[1]) + 15, b[2] * 0.8, '#12284a30'); disc(g, b[0], b[1], b[2], '#fff', C.navy, 3); for (let i = 0; i < 3; i += 1) disc(g, b[0] + Math.cos(i * 2.1 + b[1] / 14) * b[2] * 0.5, b[1] + Math.sin(i * 2.1 + b[1] / 14) * b[2] * 0.5, b[2] * 0.22, C.navy);
      for (let i = 0; i < total; i += 1) disc(g, W / 2 - (total - 1) * 11 + i * 22, H - 16, 8, list[i] == null ? '#ffffff70' : list[i] ? C.green : C.red, C.navy, 2); fx.draw(g);
    },
  };
}

/** Feu d'artifice : toucher chaque fusée quand elle passe dans son cercle. */
export function artifice({ W, H, rand, end, beep, hard = 0 }) {
  const total = 14 + hard; const L = []; const show = []; let made = 0; let done = 0; let good = 0; let wait = 0.2; const stars = Array.from({ length: 50 }, () => [rand() * W, rand() * H * 0.8, rand() * 1.4 + 0.4]); const HUES = ['#ff6b6b', '#ffd166', '#7ee787', '#74c0fc', '#e599f7', '#ffa94d']; const r0 = 30 - hard * 1.2; const roofs = Array.from({ length: 12 }, (_, i) => [i * (W / 11) - 20, 24 + rand() * 40]);
  const boom = (p, v) => { show.push({ x: p.x, y: p.y, t: 0, v, c: p.c, n: 16 + Math.round(v * 14) }); done += 1; good += v; L.splice(L.indexOf(p), 1); beep(v > 0.4); if (done >= total) end(good / total); };
  return {
    time: 50, peek: () => ({ L }), late: () => good / total,
    down(x, y) { const p = L.filter((o) => Math.abs(o.x - x) < 46 && Math.abs(o.y - y) < 80).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (!p) return; const d = Math.abs(p.y - p.goal); boom(p, d < r0 * 0.62 ? 1 : d < r0 * 1.2 ? 0.7 : 0); },
    tick(dt) { wait -= dt; if (wait <= 0 && made < total) { wait = 2.1 - made * 0.035 - hard * 0.08; made += 1; const x = 50 + rand() * (W - 100); L.push({ x, y: H - 26, goal: H * (0.2 + rand() * 0.32), v: H * (0.3 + rand() * 0.1 + made * 0.004), c: HUES[made % 6] }); } for (const p of [...L]) { p.y -= p.v * dt; if (p.y < p.goal - 70) boom(p, 0); } for (let i = show.length - 1; i >= 0; i -= 1) { show[i].t += dt; if (show[i].t > 1.5) show.splice(i, 1); } },
    draw(g) {
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0b1638'); sky.addColorStop(1, '#3a3170'); box(g, 0, 0, W, H, 0, sky); for (const [x, y, r] of stars) disc(g, x, y, r, '#ffffffaa'); disc(g, W - 46, 46, 20, '#fff3cf');
      for (const s of show) { const e = 1 - (1 - Math.min(1, s.t / 0.9)) ** 3; g.globalAlpha = clamp(1.5 - s.t); if (s.t < 0.18) glow(g, s.x, s.y, 90, '#ffffffcc', '#ffffff00'); for (let ring = 0; ring < (s.v > 0.5 ? 2 : 1); ring += 1) for (let i = 0; i < s.n; i += 1) { const a = (i / s.n) * 6.283 + ring * 0.2; const q = e * (s.v > 0.5 ? 86 : 26) * (ring ? 0.6 : 1); const x = s.x + Math.cos(a) * q; const y = s.y + Math.sin(a) * q + s.t * s.t * 26; line(g, [[lerp(s.x, x, 0.82), lerp(s.y, y, 0.82)], [x, y]], ring ? '#fff6d8' : s.c, 3); disc(g, x, y, 2.6, '#fff'); } } g.globalAlpha = 1;
      for (const p of L) { const on = Math.abs(p.y - p.goal) < r0; g.setLineDash([6, 6]); disc(g, p.x, p.goal, r0, on ? '#ffffff30' : '', on ? '#fff' : `${p.c}cc`, on ? 5 : 3); g.setLineDash([]); line(g, [[p.x, p.y + 12], [p.x + Math.sin(p.y / 9) * 2, p.y + 44]], '#ffd16699', 5); line(g, [[p.x, p.y + 12], [p.x, p.y + 26]], '#fff6d8', 3); shape(g, [[p.x, p.y - 14], [p.x + 6, p.y - 3], [p.x - 6, p.y - 3]], '#fff'); box(g, p.x - 5, p.y - 4, 10, 17, 3, p.c); }
      for (const [x, h] of roofs) { box(g, x, H - h, W / 9, h + 4, 3, '#0d1530'); for (let k = 0; k < 3; k += 1) box(g, x + 7 + k * 12, H - h + 9, 6, 7, 1, (k + Math.round(x)) % 2 ? '#ffd166aa' : '#ffffff18'); } text(g, `${Math.min(done, total)} / ${total}`, 14, 22, 19, '#fff', 'left');
    },
  };
}

/** Conteneurs : ranger chaque couleur sur son quai, en ne prenant que celui du dessus. */
export function conteneurs({ W, H, rand, end, beep, hard = 0 }) {
  const colors = 3; const tall = 3; const n = 4; const top = tall + 1; let plan; let P; let picked = -1; let moves = 0; let rest = 0; const fx = sparks(); const cw = Math.min(W / n, 130); const ox = (W - cw * n) / 2; const bh = Math.min(48, (H * 0.5) / top); const base = H * 0.8; const same = (p) => p.length === tall && p.every((c) => c === p[0]);
  for (let go = 0; ; go += 1) { P = [...Array.from({ length: colors }, (_, c) => Array(tall).fill(c)), []]; plan = []; let last = null; const steps = 9 + Math.min(6, hard * 2); for (let k = 0; k < steps; k += 1) { const l = []; for (let a = 0; a < n; a += 1) for (let b = 0; b < n; b += 1) if (a !== b && P[a].length && P[b].length < top && !(last && last[0] === b && last[1] === a)) l.push([a, b]); const [a, b] = l[Math.floor(rand() * l.length)]; P[b].push(P[a].pop()); plan.push([b, a]); last = [a, b]; } if (!P.some(same) || go > 200) break; }
  plan.reverse(); const at = (i) => [ox + cw * (i + 0.5), base - 20]; const score = () => { const k = P.filter(same).length; return k === colors ? 1 : k * 0.3; }; const limit = plan.length + 14;
  return {
    time: 80, peek: () => ({ plan, moves, picked, at }), late: score,
    down(x) { if (rest) return; const i = clamp(Math.floor((x - ox) / cw), 0, n - 1); if (picked < 0) { if (P[i].length) { picked = i; beep(null); } return; } if (picked === i) { picked = -1; return; } if (P[i].length >= top) { beep(false); return; } P[i].push(P[picked].pop()); picked = -1; moves += 1; if (same(P[i])) { beep(true); fx.burst(...at(i), TEAMS[P[i][0]], 22); } else beep(null); if (P.filter(same).length === colors || moves >= limit) rest = 0.7; },
    tick(dt) { fx.tick(dt); if (rest) { rest -= dt; if (rest <= 0) end(score()); } },
    draw(g) {
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#9fd8f0'); sky.addColorStop(0.7, '#e6f5fa'); box(g, 0, 0, W, H, 0, sky); box(g, 0, base + 14, W, H, 0, '#3f97c4'); for (let i = 0; i < 9; i += 1) line(g, [[((performance.now() / 40 + i * 90) % (W + 60)) - 40, base + 34 + (i % 3) * 14], [((performance.now() / 40 + i * 90) % (W + 60)) - 12, base + 34 + (i % 3) * 14]], '#ffffff80', 3); box(g, 0, base, W, 18, 0, '#8896a8', C.navy, 3);
      const rail = base - bh * (top + 1.25); line(g, [[0, rail], [W, rail]], C.navy, 13); line(g, [[0, rail], [W, rail]], C.amber, 7); for (let i = 0; i < n; i += 1) { const x = ox + cw * (i + 0.5); box(g, x - cw * 0.44, base - 5, cw * 0.88, 9, 3, same(P[i]) ? C.green : '#5b6b80', C.navy, 2); P[i].forEach((c, k) => { const up = i === picked && k === P[i].length - 1; const y = up ? rail + 22 : base - 6 - bh * (k + 1); if (up) line(g, [[x, rail], [x, y]], C.navy, 4); box(g, x - cw * 0.41, y, cw * 0.82, bh - 3, 5, TEAMS[c], C.navy, 3); for (let q = 1; q < 6; q += 1) line(g, [[x - cw * 0.41 + (cw * 0.82 * q) / 6, y + 6], [x - cw * 0.41 + (cw * 0.82 * q) / 6, y + bh - 9]], '#12284a30', 3); disc(g, x, y + bh / 2 - 1, bh * 0.3, '#ffffffe0'); mark(g, c, x, y + bh / 2 - 1, bh * 0.2, C.navy); }); }
      text(g, `${P.filter(same).length} / ${colors}`, 14, 24, 20, C.navy, 'left'); text(g, `${limit - moves}`, W - 16, 24, 20, limit - moves < 6 ? C.red : C.navy, 'right'); fx.draw(g);
    },
  };
}

/** Mémoire : quatre voyants s'allument, il faut refaire la même suite. */
export function memoire({ W, H, rand, end, beep, hard = 0 }) {
  const first = 3 + Math.min(2, Math.floor(hard / 2)); const rounds = 5; let r = 0; let seq = []; let i = 0; let show = 0; let miss = 0; let good = 0; let lit = [0, 0, 0, 0]; let rest = 0.5; let bad = 0; const fx = sparks(); const s = Math.min(W, H - 40) * 0.42; const cx = W / 2; const cy = H / 2 + 14; const at = (k) => [cx + (k % 2 ? 0.52 : -0.52) * s, cy + (k > 1 ? 0.52 : -0.52) * s]; const beat = 0.55 - hard * 0.03;
  const next = () => { seq = Array.from({ length: first + r }, () => Math.floor(rand() * 4)); i = 0; show = 0; }; next(); const time = () => rest > 0 || show < seq.length * beat;
  return {
    time: 75, peek: () => ({ busy: time(), next: at(seq[i]) }), late: () => good / rounds,
    down(x, y) { if (time()) return; const k = [0, 1, 2, 3].find((q) => Math.abs(at(q)[0] - x) < s * 0.5 && Math.abs(at(q)[1] - y) < s * 0.5); if (k == null) return; lit[k] = 0.28; if (k === seq[i]) { i += 1; beep(null); if (i === seq.length) { good += 1; r += 1; beep(true); fx.burst(cx, cy, C.amber, 24); rest = 0.8; if (r >= rounds) return void end(good / rounds); next(); } return; } beep(false); bad = 0.5; miss += 1; if (miss > 2) return void end(good / rounds); rest = 0.9; i = 0; show = 0; },
    tick(dt) { fx.tick(dt); lit = lit.map((v) => Math.max(0, v - dt)); bad = Math.max(0, bad - dt); if (rest > 0) { rest -= dt; return; } if (show < seq.length * beat) { const k = Math.floor(show / beat); if (show === 0 || k !== Math.floor((show - dt) / beat)) lit[seq[k]] = beat * 0.7; show += dt; } },
    draw(g) {
      box(g, 0, 0, W, H, 0, '#1c3a66'); for (let k = 0; k < 7; k += 1) line(g, [[0, 60 + k * 90], [W, 20 + k * 90]], '#ffffff0a', 18); box(g, cx - s * 1.14, cy - s * 1.14, s * 2.28, s * 2.28, 34, bad ? '#8b2f3a' : C.navy, '#0b1a33', 5); const wait = time(); for (let k = 0; k < 4; k += 1) { const [x, y] = at(k); const on = lit[k] > 0; g.globalAlpha = on ? 1 : wait ? 0.42 : 0.72; if (on) glow(g, x, y, s * 0.82, `${TEAMS[k]}cc`, `${TEAMS[k]}00`); box(g, x - s * 0.46, y - s * 0.46, s * 0.92, s * 0.92, 24, TEAMS[k], on ? '#fff' : '#0b1a33', on ? 7 : 4); mark(g, k, x, y, s * 0.2); g.globalAlpha = 1; }
      disc(g, cx, cy, s * 0.2, C.navy, '#0b1a33', 4); text(g, wait ? '…' : `${seq.length - i}`, cx, cy + 1, s * 0.2, '#fff'); for (let k = 0; k < rounds; k += 1) disc(g, 22 + k * 24, 22, 8, k < good ? C.green : '#ffffff30', '#0b1a33', 2); for (let k = 0; k < 3; k += 1) disc(g, W - 22 - k * 22, 22, 7, k < 3 - miss ? C.red : '#ffffff20'); fx.draw(g);
    },
  };
}

/** Télescope : faire glisser le ciel pour garder l'astre dans la lunette pendant la photo. */
export function telescope({ W, H, rand, end, beep, hard = 0 }) {
  const total = 5; const R = Math.min(W, H) * 0.36; const cx = W / 2; const cy = H / 2 + 8; const hole = R * (0.34 - hard * 0.012); const fx = sparks(); const sky = Array.from({ length: 170 }, () => [(rand() - 0.5) * 1500, (rand() - 0.5) * 1500, 0.6 + rand() * 1.8, rand()]); let px = 0; let py = 0; let n = 0; let hold = null; let held = 0; let clock = 0; let flash = 0; let list = []; let u;
  const pick = () => { const a = rand() * 6.28; const d = R * (1.7 + rand() * 0.8); u = { x: px + Math.cos(a) * d, y: py + Math.sin(a) * d, a: rand() * 6.28, k: list[n] }; held = 0; }; list = shuffle([0, 1, 2, 3, 4], rand); pick(); const off = () => [u.x - px, u.y - py];
  return {
    time: 50, peek: () => ({ off: off(), cx, cy }), late: () => (n + Math.min(0.9, held / 1.5)) / total, down(x, y) { hold = [x, y]; }, move(x, y) { if (hold) { px -= x - hold[0]; py -= y - hold[1]; hold = [x, y]; } }, up() { hold = null; },
    tick(dt) { clock += dt; fx.tick(dt); flash = Math.max(0, flash - dt); u.a += Math.sin(clock * 0.9) * dt; const v = 26 + hard * 5; u.x += Math.cos(u.a) * v * dt; u.y += Math.sin(u.a) * v * dt; const [x, y] = off(); if (Math.hypot(x, y) < hole) { held += dt; if (held > 1.5) { n += 1; flash = 0.35; beep(true); if (n >= total) return end(1); pick(); } } else held = Math.max(0, held - dt * 0.7); return null; },
    draw(g) {
      box(g, 0, 0, W, H, 0, '#101c3c'); g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); const s = g.createRadialGradient(cx, cy, 0, cx, cy, R); s.addColorStop(0, '#24407a'); s.addColorStop(1, '#0a1230'); disc(g, cx, cy, R, s); for (const [a, b, r, q] of sky) { const x = cx + ((((a - px) % 900) + 1350) % 900) - 450; const y = cy + ((((b - py) % 900) + 1350) % 900) - 450; if (dist(x, y, cx, cy) < R) disc(g, x, y, r, q > 0.8 ? '#ffd9a0' : q > 0.6 ? '#a8ccff' : '#ffffffcc'); }
      const [x, y] = off(); const X = cx + x; const Y = cy + y; const z = R * 0.17; if (u.k === 0) { disc(g, X, Y, z, '#e8b878'); line(g, [[X - z * 0.8, Y - z * 0.3], [X + z * 0.8, Y - z * 0.4]], '#c98f52', 5); g.save(); g.translate(X, Y); g.rotate(-0.4); g.scale(1, 0.3); disc(g, 0, 0, z * 1.8, '', '#f6dfb5', 7); g.restore(); } else if (u.k === 1) { for (let i = 9; i > 0; i -= 1) disc(g, X - Math.cos(u.a) * i * 7, Y - Math.sin(u.a) * i * 7, z * 0.7 * (1 - i / 12), `rgba(170,220,255,${0.3 - i * 0.025})`); disc(g, X, Y, z * 0.6, '#eaf7ff'); } else if (u.k === 2) { glow(g, X, Y, z * 1.8, '#e9b7ffcc', '#7f5bd000'); g.save(); g.translate(X, Y); g.rotate(clock * 0.2); for (let a = 0; a < 3; a += 0.13) for (const f of [0, Math.PI]) disc(g, Math.cos(a * 1.7 + f) * a * z * 0.6, Math.sin(a * 1.7 + f) * a * z * 0.4, 2.4, '#fff'); g.restore(); } else if (u.k === 3) { disc(g, X, Y, z, '#e8674a'); disc(g, X - z * 0.3, Y - z * 0.2, z * 0.25, '#c64f35'); disc(g, X + z * 0.3, Y + z * 0.35, z * 0.18, '#c64f35'); } else { box(g, X - z * 1.5, Y - z * 0.3, z, z * 0.6, 2, '#4f8fe0', '#fff', 2); box(g, X + z * 0.5, Y - z * 0.3, z, z * 0.6, 2, '#4f8fe0', '#fff', 2); box(g, X - z * 0.4, Y - z * 0.5, z * 0.8, z, 4, '#e4ebf2', '#8fa3bd', 2); }
      if (flash) { g.globalAlpha = flash * 2.4; disc(g, cx, cy, R, '#fff'); g.globalAlpha = 1; } g.restore(); disc(g, cx, cy, R + 7, '', '#c9983f', 16); disc(g, cx, cy, R + 15, '', '#8b6424', 4); const inn = Math.hypot(x, y) < hole; disc(g, cx, cy, hole, '', inn ? '#7ee787' : '#ffffff88', 3); if (held > 0) { g.beginPath(); g.arc(cx, cy, hole + 8, -1.57, -1.57 + (held / 1.5) * 6.283); g.strokeStyle = C.amber; g.lineWidth = 7; g.stroke(); }
      if (Math.hypot(x, y) > R * 0.9) { const a = Math.atan2(y, x); g.save(); g.translate(cx + Math.cos(a) * (R * 0.82), cy + Math.sin(a) * (R * 0.82)); g.rotate(a); shape(g, [[13, 0], [-8, 11], [-3, 0], [-8, -11]], C.amber, C.navy, 3); g.restore(); } for (let i = 0; i < total; i += 1) disc(g, 22 + i * 22, 20, 7, i < n ? C.amber : '#ffffff30'); fx.draw(g);
    },
  };
}

/** Facteur : distribuer tout le courrier par le chemin le plus court. */
export function facteur({ W, H, rand, end, beep, hard = 0 }) {
  const rounds = 3; let r = 0; let got = 0; let L; let order; let best; let rest = 0; let note = 0; const fx = sparks(); const start = [W / 2, H - 40]; const deco = Array.from({ length: 12 }, () => [rand() * W, 50 + rand() * (H - 70), 0.7 + rand() * 0.5]); let bike = 0;
  const len = (l) => l.reduce((n, p, i) => n + (i ? dist(...l[i - 1], ...p) : dist(...start, ...p)), 0) + (l.length ? dist(...l.at(-1), ...start) : 0);
  function make() { const n = 5 + r + (hard > 2 ? 1 : 0); L = []; for (let go = 0; L.length < n && go < 900; go += 1) { const p = [36 + rand() * (W - 72), 62 + rand() * (H - 160)]; if (L.every((q) => dist(...q, ...p) > (go > 500 ? 52 : 74))) L.push(p); } order = []; best = null; const walk = (left, at, sum, path) => { if (best && sum >= best.n) return; if (!left.length) { const all = sum + dist(...at, ...start); if (!best || all < best.n) best = { n: all, path }; return; } for (const i of left) walk(left.filter((j) => j !== i), L[i], sum + dist(...at, ...L[i]), [...path, i]); }; walk(L.map((_, i) => i), start, 0, []); } make();
  return {
    time: 70, peek: () => ({ next: rest ? null : L[best.path[order.length]] }), late: () => got / rounds,
    down(x, y) { if (rest) return; const i = L.findIndex((p) => dist(...p, x, y) < 34); if (i < 0) return; if (order.includes(i)) { if (order.at(-1) === i) order.pop(); return; } order.push(i); beep(null); fx.burst(...L[i], '#fff', 8); if (order.length === L.length) { note = clamp(1.04 - (len(order.map((k) => L[k])) / best.n - 1) * 2.6); got += note; beep(note > 0.6); rest = 1.6; bike = 0; } },
    tick(dt) { fx.tick(dt); if (rest) { rest -= dt; bike += dt / 1.5; if (rest <= 0) { rest = 0; r += 1; if (r >= rounds) return end(got / rounds); make(); } } return null; },
    draw(g) {
      box(g, 0, 0, W, H, 0, '#b5dd92'); trees(g, deco); const path = [start, ...order.map((i) => L[i]), ...(rest ? [start] : [])]; if (path.length > 1) { line(g, path, '#ffffff', 13); line(g, path, '#e9d3a2', 8); }
      if (rest && note < 0.95) { g.setLineDash([4, 10]); line(g, [start, ...best.path.map((i) => L[i]), start], C.green, 5); g.setLineDash([]); }
      box(g, start[0] - 26, start[1] - 14, 52, 32, 6, C.amber, C.navy, 3); shape(g, [[start[0] - 32, start[1] - 12], [start[0], start[1] - 34], [start[0] + 32, start[1] - 12]], C.navy2, C.navy, 3); box(g, start[0] - 11, start[1] - 4, 22, 14, 2, '#fff', C.navy, 2); line(g, [[start[0] - 10, start[1] - 3], [start[0], start[1] + 4], [start[0] + 10, start[1] - 3]], C.navy, 2);
      L.forEach(([x, y], i) => { const k = order.indexOf(i); box(g, x - 17, y - 8, 34, 24, 4, '#fff6e2', C.navy, 3); shape(g, [[x - 23, y - 6], [x, y - 26], [x + 23, y - 6]], [C.red, C.blue, C.teal, C.violet][i % 4], C.navy, 3); box(g, x - 5, y + 3, 10, 13, 2, C.navy2); if (k < 0) { const b = Math.sin(performance.now() / 260 + i) * 3; box(g, x + 7, y - 40 + b, 24, 17, 3, '#fff', C.navy, 2.5); line(g, [[x + 9, y - 38 + b], [x + 19, y - 30 + b], [x + 29, y - 38 + b]], C.red, 2); } else { disc(g, x + 18, y - 24, 12, C.green, '#fff', 3); text(g, String(k + 1), x + 18, y - 23, 14, '#fff'); } });
      if (rest) { const l = path; const sum = len(order.map((i) => L[i])); let d = clamp(bike) * sum; for (let i = 1; i < l.length; i += 1) { const q = dist(...l[i - 1], ...l[i]); if (d <= q) { const u = d / q; const x = lerp(l[i - 1][0], l[i][0], u); const y = lerp(l[i - 1][1], l[i][1], u); disc(g, x, y, 13, C.amber, C.navy, 3); pic(g, 'pop', x, y, 18); break; } d -= q; } text(g, note > 0.95 ? '★★★' : note > 0.7 ? '★★' : '★', W / 2, 24, 26, C.navy); }
      for (let i = 0; i < rounds; i += 1) disc(g, 20 + i * 20, 20, 7, i < r ? C.green : '#ffffffa0', C.navy, 2); fx.draw(g);
    },
  };
}

/** Photo : tenir l'appareil, viser les deux sujets demandés, puis lâcher pour déclencher. */
export function photo({ W, H, rand, end, beep, hard = 0 }) {
  const total = 6; const fw = Math.min(W * 0.44, 210) - hard * 5; const fh = fw * 0.7; const KINDS = 5; const ground = H * 0.4; const L = Array.from({ length: KINDS }, (_, k) => ({ k, p: rand() * 6.28, w: 0.42 + rand() * 0.3 + hard * 0.02, y: ground + 40 + ((k * 0.618) % 1) * (H - ground - 90) })); const lane = shuffle([0, 1, 2, 3, 4], rand); L.forEach((o, i) => { o.y = ground + 34 + (lane[i] / 4) * (H - ground - 84); }); let clock = 0; let n = 0; let good = 0; let ask; let hand = null; let shot = null; const xy = (o) => [W / 2 + Math.sin(clock * o.w + o.p) * (W / 2 - 34), o.y + Math.abs(Math.sin(clock * 3 + o.p)) * -4];
  const next = () => { const a = shuffle([0, 1, 2, 3, 4], rand); const l = [...a.slice(1)].sort((p, q) => Math.abs(L[p].y - L[a[0]].y) - Math.abs(L[q].y - L[a[0]].y)); ask = [a[0], l[0]]; }; next(); const inside = (o, x, y) => { const [a, b] = xy(o); return Math.abs(a - x) < fw / 2 - 6 && Math.abs(b - y) < fh / 2 - 2; };
  const draw = (g, k, x, y, s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); if (k === 0) { box(g, -15, -8, 28, 16, 8, '#f09a3e', C.navy, 2.5); disc(g, 14, -10, 9, '#f09a3e', C.navy, 2.5); shape(g, [[8, -16], [9, -25], [14, -18]], '#f09a3e', C.navy, 2); shape(g, [[15, -18], [20, -25], [21, -15]], '#f09a3e', C.navy, 2); line(g, [[-14, -2], [-24, -14]], '#f09a3e', 5); line(g, [[-9, 8], [-9, 14]], C.navy, 4); line(g, [[8, 8], [8, 14]], C.navy, 4); } else if (k === 1) { disc(g, 0, -4, 17, '#fff', C.navy, 3); disc(g, 0, -4, 6, C.navy); for (let i = 0; i < 5; i += 1) disc(g, Math.cos(i * 1.257) * 14, -4 + Math.sin(i * 1.257) * 14, 3, C.navy); } else if (k === 2) { box(g, -22, -10, 44, 17, 7, C.blue, C.navy, 3); box(g, -12, -21, 24, 14, 6, '#bfe6f5', C.navy, 3); disc(g, -12, 9, 6, C.navy); disc(g, 12, 9, 6, C.navy); } else if (k === 3) { disc(g, -12, 6, 9, '#fff', C.navy, 3); disc(g, 12, 6, 9, '#fff', C.navy, 3); line(g, [[-12, 6], [-2, -8], [12, 6]], C.red, 4); disc(g, -1, -24, 7, '#f6c9a0', C.navy, 2); line(g, [[-1, -16], [-3, -6]], C.teal, 9); } else { line(g, [[0, 14], [0, -2]], C.navy, 2); disc(g, 0, -16, 15, C.red, C.navy, 3); disc(g, -5, -21, 4, '#ffffffb0'); } g.restore(); };
  return {
    time: 60, peek: () => ({ a: xy(L[ask[0]]), b: xy(L[ask[1]]), fw, fh, busy: !!shot }), late: () => good / total, down(x, y) { if (!shot) hand = [x, y]; }, move(x, y) { if (hand) hand = [x, y]; },
    up() { if (!hand || shot) return; const [x, y] = hand; hand = null; const v = ask.filter((k) => inside(L[k], x, y)).length / 2; good += v === 1 ? 1 : v * 0.4; n += 1; beep(v === 1); shot = { x, y, t: 0.7, v }; },
    tick(dt) { if (shot) { shot.t -= dt; if (shot.t <= 0) { shot = null; if (n >= total) return end(good / total); next(); } return null; } clock += dt; return null; },
    draw(g) {
      const sky = g.createLinearGradient(0, 0, 0, ground); sky.addColorStop(0, '#9fdcf3'); sky.addColorStop(1, '#fdeccb'); box(g, 0, 0, W, ground, 0, sky); for (let i = 0; i < 7; i += 1) { const x = i * (W / 6.4) - 14; const h = 40 + ((i * 37) % 46); box(g, x, ground - h, W / 7.4, h, 3, ['#f7d9b0', '#f0b48e', '#cfe0c4', '#f4e3bf'][i % 4], '#12284a33', 2); shape(g, [[x - 4, ground - h], [x + W / 14.8, ground - h - 18], [x + W / 7.4 + 4, ground - h]], ['#d8663a', '#b5533a'][i % 2]); for (let k = 0; k < 2; k += 1) box(g, x + 9 + k * 17, ground - h + 13, 8, 11, 2, '#5f7ea3'); } box(g, 0, ground, W, H - ground, 0, '#d9cdb2'); for (let i = 0; i < 6; i += 1) line(g, [[0, ground + 22 + i * ((H - ground) / 6)], [W, ground + 22 + i * ((H - ground) / 6)]], '#c8b995', 2);
      for (const o of [...L].sort((a, b) => a.y - b.y)) { const [x, y] = xy(o); g.beginPath(); g.ellipse(x, o.y + 14, 20, 5, 0, 0, 7); g.fillStyle = '#12284a26'; g.fill(); draw(g, o.k, x, y); }
      box(g, W / 2 - 74, 8, 148, 52, 16, '#ffffffee', C.navy, 3); draw(g, ask[0], W / 2 - 34, 38, 0.8); text(g, '+', W / 2, 35, 24); draw(g, ask[1], W / 2 + 34, 38, 0.8); const f = shot || (hand && { x: hand[0], y: hand[1] }); if (f) { g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(f.x + fw / 2, f.y - fh / 2, -fw, fh); g.fillStyle = '#12284a55'; g.fill('evenodd'); g.restore(); const c = shot ? (shot.v === 1 ? C.green : C.red) : '#fff'; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line(g, [[f.x + a * (fw / 2 - 20), f.y + (b * fh) / 2], [f.x + (a * fw) / 2, f.y + (b * fh) / 2], [f.x + (a * fw) / 2, f.y + b * (fh / 2 - 20)]], c, 6); if (shot?.t > 0.55) { g.globalAlpha = 0.8; box(g, 0, 0, W, H, 0, '#fff'); g.globalAlpha = 1; } }
      text(g, `${n} / ${total}`, 14, 24, 19, C.navy, 'left');
    },
  };
}
