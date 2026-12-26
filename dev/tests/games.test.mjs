// Les 25 mini-jeux : un joueur soigneux obtient trois étoiles, un joueur absent n'obtient rien.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Hands from '../src/ui/games/hands.js';
import * as Heads from '../src/ui/games/heads.js';
import * as More from '../src/ui/games/more.js';
import { GAME_KEYS, HARD, GAMES, PRIZES, prizeOf, takePrize, record } from '../src/core/games.js';
import { TEXTS } from '../src/core/i18n.js';
import * as C from '../src/core/commands.js';

const PLAY = { ...Hands, ...Heads, ...More }; const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const rng = (seed) => { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
/** Un joueur par jeu : il lit l'état, puis fait un geste au plus toutes les `pace` secondes. */
const hand = {
  soudure: [0.07, (g, p, m) => { if (p.rest > 0) { m.on = 0; return; } if (!m.on) { m.on = 1; g.down(...p.next); } else g.move(...p.next); }],
  trieur: [0.9, (g, p) => { if (p.item) g.down(...p.bin(p.item.k)); }],
  pompiers: [0.28, (g, p) => { const h = p.fires.sort((a, b) => b.f - a.f)[0]; if (h) g.down(h.x, h.y); }],
  convoi: [0, (g, p) => g.move(p.x, 0)], froid: [0, (g, p) => { if (p.strain > 0.85) g.up(); else if (p.strain < 0.3) g.down(); }],
  isotopes: [0, (g, p, m) => { const l = p.balls.filter((b) => b.y < p.y); const b = l.filter((o) => !o.red).sort((a, c) => c.y - a.y)[0]; if (!b) return; const bad = l.find((o) => o.red && p.y - o.y < 60 && Math.abs(o.x - b.x) < 50); m.x = bad ? b.x + Math.sign(b.x - bad.x || 1) * 34 : b.x; g.move(m.x, 0); }],
  decoupe: [0.7, (g, p) => { if (p.open[0]) g.down(...p.open[0]); }], degustation: [0.45, (g, p) => { if (p.next) g.down(...p.next); }],
  reseau: [0.3, (g, p) => { let best = null; for (let k = 0; k < 32; k += 1) { const s = p.P.reduce((n, q, i) => n + (k & (1 << i) ? q.mw : 0), 0); const d = Math.abs(s - p.goal); if (!best || d < best[0]) best = [d, k]; } const i = p.P.findIndex((q, n) => q.on !== !!(best[1] & (1 << n))); if (i >= 0) g.down(...p.at(i)); }],
  train: [0.2, (g, p) => { const near = (k) => p.L.filter((w) => w.to === k).sort((a, b) => b.d - a.d)[0]; const a = near('a'); const b = near('b'); if (a && p.sw.a !== (p.goal.z === a.k ? 1 : 0)) g.down(...p.N.a); if (b && p.sw.b !== (p.goal.x === b.k ? 0 : 1)) g.down(...p.N.b); }],
  laser: [0, (g, p) => { if (!(p.stop > 0) && Math.abs(p.off) < 6) g.down(); }], fusee: [0, (g, p) => { if (!(p.hold > 0) && Math.abs(p.off) < 0.02) g.down(); }],
  puzzle: [0.7, (g, p, m) => { m.go ??= solve(p); if (m.go.length) g.down(...p.at(m.go.pop())); }],
  levage: [0, (g, p) => g.move(p.goal, 0)],
  avions: [0.3, (g, p) => { for (const q of p.planes) if (!q.home && q.t > 0.4 && p.planes.filter((o) => o.home).length < 2 && !p.planes.some((o) => o !== q && o.home && o.k === q.k && Math.abs(Math.hypot(o.x - p.doors[o.k][0], o.y - p.doors[o.k][1]) - Math.hypot(q.x - p.doors[q.k][0], q.y - p.doors[q.k][1])) < 45)) { g.down(q.x, q.y); g.move(...p.doors[q.k]); g.up(); return; } }],
  fouilles: [0.8, (g, p) => { const N = p.cell.length; const seen = p.cell.map((q, i) => (q && !q.hit ? [i, q.n] : null)).filter(Boolean).sort((a, b) => a[1] - b[1]); const free = [...Array(N).keys()].filter((i) => !p.cell[i] && seen.every(([j, n]) => p.far(i, j) >= n)); const near = seen.length ? free.filter((i) => p.far(i, seen[0][0]) === seen[0][1]) : free.slice(Math.floor(free.length / 2)); const hits = (i) => seen.filter(([j, n]) => p.far(i, j) === n).length; const l = near.length ? near : free; l.sort((a, b) => hits(b) - hits(a)); if (l.length) g.down(...p.at(l[0])); }],
  tuyaux: [0.3, (g, p) => { if (p.bad.length) g.down(...p.bad[0]); }],
  penalty: [0, (g, p) => { if (!p.ready) return; if (p.k > p.mid + 60 && p.v > 0) g.down(...p.left); else if (p.k < p.mid - 60 && p.v < 0) g.down(...p.right); }],
  artifice: [0, (g, p) => { const r = p.L.find((q) => Math.abs(q.y - q.goal) < 6); if (r) g.down(r.x, r.y); }],
  conteneurs: [0.6, (g, p) => { const s = p.plan[p.moves]; if (s) g.down(...p.at(p.picked < 0 ? s[0] : s[1])); }],
  memoire: [0.35, (g, p) => { if (!p.busy) g.down(...p.next); }],
  telescope: [0, (g, p) => { const [x, y] = p.off; const d = Math.hypot(x, y); const k = Math.min(1, 9 / Math.max(1, d)); g.down(p.cx, p.cy); g.move(p.cx - x * k, p.cy - y * k); g.up(); }],
  facteur: [0.6, (g, p) => { if (p.next) g.down(...p.next); }],
  photo: [0, (g, p) => { if (!p.busy && Math.abs(p.a[0] - p.b[0]) < p.fw * 0.7 && Math.abs(p.a[1] - p.b[1]) < p.fh * 0.8) { g.down((p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2); g.up(); } }],
  bobinage: [0.25, (g, p) => { if (!p.won && p.route[p.n] != null) { g.down(...p.mid(p.route[p.n])); g.up(); } }],
};
/** Retrouve l'anneau : chaque morceau doit toucher deux voisins, on essaie les sens un à un. */
function solve({ L, joins }) {
  const was = L.map((q) => q.m); const turn = (v) => ((v << 1) | (v >> 3)) & 15; const cols = L.some((q) => q.id >= 20) ? 6 : L[0].cols || 4; const at = new Map(L.map((q) => [q.id, q])); const near = (id, d) => ((d === 1 && id % cols === cols - 1) || (d === 3 && id % cols === 0) ? null : at.get(id + [-cols, 1, cols, -1][d])); const fixed = new Set(); const list = [...L].sort((a, b) => a.id - b.id); const n = {};
  const go = (i) => { if (i === list.length) return L.every((q) => joins(q) === 2); const q = list[i]; for (let k = 0; k < 4; k += 1) { n[q.id] = k; const ok = [0, 1, 2, 3].every((d) => { const o = near(q.id, d); const on = !!(q.m & (1 << d)); if (!o) return !on; return !fixed.has(o) || on === !!(o.m & (1 << ((d + 2) % 4))); }); if (ok) { fixed.add(q); if (go(i + 1)) return true; fixed.delete(q); } q.m = turn(q.m); } return false; };
  assert.ok(go(0), 'anneau impossible'); L.forEach((q, i) => { q.m = was[i]; }); return list.flatMap((q) => Array(n[q.id]).fill(q));
}
async function run(id, W, H, seed, bot, hard = 0) {
  let out = null; const g = PLAY[id]({ W, H, rand: rng(seed), beep() {}, hard, end(n) { out ??= n; } }); const m = {}; let next = 0; let time = 0; const [pace, act] = hand[id];
  while (out == null && time < g.time) { time += 1 / 60; g.tick(1 / 60); if (bot && time >= next && out == null) { next = time + pace; act(g, g.peek(), m); } } if (id === 'decoupe') await wait(550); return out ?? g.late();
}
for (const id of GAME_KEYS) test(`Mini-jeu ${id} : gagnable, et perdu si l'on ne joue pas`, async () => {
  for (const [W, H] of [[400, 540], [640, 360]]) for (let seed = 1; seed <= 6; seed += 1) { const good = await run(id, W, H, seed, true); assert.ok(good >= 0.88, `${id} ${W} graine ${seed} : ${good.toFixed(2)}`); if (More[id]) { const top = await run(id, W, H, seed, true, HARD); assert.ok(top >= 0.88, `${id} ${W} graine ${seed}, le plus dur : ${top.toFixed(2)}`); } const idle = await run(id, W, H, seed, false); assert.ok(idle < 0.35, `${id} sans jouer : ${idle.toFixed(2)}`); }
  assert.ok(TEXTS[`g_t_${id}`] && TEXTS[`g_h_${id}`] && GAMES[id].who);
});
test('Récompense : une par partie proposée, puis une toutes les huit minutes', () => {
  const S = C.newGame({ village: true, seed: 3 }); S.time = 1000; S.stage = 3; const before = S.credits; assert.ok(record(S, 'laser', 2, 70)); assert.ok(!record(S, 'laser', 1, 40)); assert.deepEqual(S.scores.laser, [2, 70]);
  const r = takePrize(S, 'laser', 2, 'argent'); assert.ok(r.ok && S.credits > before); assert.ok(takePrize(S, 'laser', 3, 'argent').error); S.play = { id: 'train', end: 5000 }; assert.ok(takePrize(S, 'train', 1, 'recherche').ok && !S.play); assert.ok(takePrize(S, 'laser', 0, 'argent').error);
  for (const k of PRIZES) assert.ok(prizeOf(S, 3, k).cr > prizeOf(S, 1, k).cr || prizeOf(S, 3, k).pr > prizeOf(S, 1, k).pr || prizeOf(S, 3, k).min > prizeOf(S, 1, k).min);
});
