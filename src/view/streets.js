// Rues, avenues, boulevards et rues piétonnes. Une voie tient toujours sur une seule case : seule la part de chaussée change
// (52 % pour la rue, 78 % pour l'avenue), et les raccords se font à l'intérieur de la case la plus large.
import { N } from '../core/data.js';
import { key, inside, terrain, wideOf, tallOf, around } from '../core/world.js';
import { kindsOf, boulevards, isShop } from '../core/roads.js';
import { Shape } from './geo.js';

const T = 2; const HALF = (N * T) / 2; const mid = (c) => c * T - HALF + T / 2;
/** Demi-largeur de chaussée, en part de la demi-case. */
export const LANE = { rue: 0.52, avenue: 0.78, pedestrian: 0 };
const LOOK = { rue: { road: 0x505d75, walk: 0xf1e7d2, line: 0xfff4d6 }, avenue: { road: 0x39445c, walk: 0xeadcbf, line: 0xffffff }, boulevard: { road: 0x39445c, walk: 0xe8bd95, line: 0xffffff }, pedestrian: { road: 0xe9cfa6, walk: 0xd9b27f, line: 0xc99a66 } };
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]]; const Y = 0.04; const TOP = 0.11;
/** Le réverbère de cette case, et sa flaque de lumière. */
export const lampAt = (c, r, kind) => (kind === 'avenue' ? (c + r) % 4 === 0 : (c * 3 + r * 5) % 7 === 0);

/** Petit arbre d'alignement : le feuillage reste au-dessus du trottoir. */
const tree = (g, x, z, s = 1) => g.box(x, 0.1, z, 0.08, 0.62 * s, 0.08, 0x7a5236).cyl(x, 0.62 * s, z, 0.24 * s, 0.3 * s, 0.3 * s, 0x4c9a52, 7).cyl(x, 0.92 * s, z, 0.3 * s, 0.06, 0.42 * s, 0x5cae5c, 7);
const bench = (g, x, z, across) => g.box(x, 0.2, z, across ? 0.16 : 0.52, 0.06, across ? 0.52 : 0.16, 0xa9713f).box(x, 0.1, z, across ? 0.1 : 0.4, 0.1, across ? 0.4 : 0.1, 0x33415c);
const table = (g, x, z, hex) => g.cyl(x, 0.08, z, 0.04, 0.04, 0.75, 0xfff6e2, 5, false).cyl(x, 0.24, z, 0.17, 0.17, 0.04, 0xfff6e2, 8).cyl(x, 0.78, z, 0.42, 0.03, 0.2, hex, 8);

/**
 * Dessine ces cases. `o` : { S, near (cases considérées comme route), edge(c, r) : la route sort-elle de la carte ici ?, tint : couleur d'aperçu, kind : type d'aperçu, plain : sans mobilier }.
 */
export function streetShape(cells, { S, near = new Set(cells), edge = () => false, tint = 0, kind = '', plain = false, high = () => 0 }) {
  const g = new Shape(); const land = terrain(S.seed); const kinds = kindsOf(S); const own = new Set(cells); const boul = kind ? new Set() : boulevards(S); const trams = new Set(S.trams || []); const rails = new Set(S.rails || []); const kindOf = (k) => (kind && own.has(k) ? kind : kinds[k] || 'rue');
  const shops = new Set(); if (!plain && Object.values(kinds).includes('pedestrian')) for (const b of S.buildings) if (isShop(b)) for (const [c, r] of around(b.c, b.r, wideOf(b), tallOf(b))) shops.add(key(c, r));
  for (const k of own) {
    const c = k % N; const r = (k - c) / N; const x = mid(c); const z = mid(r); const y0 = high(k); const me = kindOf(k); const look = LOOK[boul.has(k) ? 'boulevard' : me]; const wet = land[k] === 'eau'; const foot = me === 'pedestrian'; const h = LANE[me];
    const at = (dc, dr) => (edge(c + dc, r + dr) ? -2 : inside(c + dc, r + dr) && near.has(key(c + dc, r + dr)) ? key(c + dc, r + dr) : -1); const open = SIDES.map(([dc, dr]) => at(dc, dr)); const n = open.filter((q) => q !== -1).length;
    const box = (px, y, pz, w, t, d, hex, e = 0) => g.box(px, y + y0, pz, w, t, d, hex, e);
    box(x, Y - 0.14, z, T, 0.14, T, tint || look.road);
    const walk = tint ? 0xffffff : wet ? 0xe6d7b4 : look.walk; const tall = wet ? 0.62 : TOP; const w = foot ? 0.1 : 1 - h; const m = 1 - w / 2; // trottoir : largeur et milieu
    SIDES.forEach(([dx, dz], i) => { if (open[i] !== -1) return; const kerb = wet ? 0.2 : w; const p = wet ? 0.9 : m; box(x + dx * p, 0, z + dz * p, dx ? kerb : T, tall, dz ? kerb : T, walk, 0.02); if (wet) box(x + dx * 0.95, 0.62, z + dz * 0.95, dx ? 0.3 : T, 0.1, dz ? 0.3 : T, tint || 0xf6ecd3, 0.02); });
    for (let i = 0; i < 4; i += 1) { // coins, seulement entre deux côtés ouverts et sans route en diagonale
      const a = SIDES[i]; const b = SIDES[(i + 1) % 4]; if (open[i] === -1 || open[(i + 1) % 4] === -1 || at(a[0] + b[0], a[1] + b[1]) !== -1 || foot) continue; box(x + (a[0] + b[0]) * m, 0, z + (a[1] + b[1]) * m, w, TOP, w, walk, 0.02);
    }
    if (!foot) SIDES.forEach(([dx, dz], i) => { // la voie la plus large se resserre avant sa voisine
      const q = open[i]; if (q < 0) return; const hn = LANE[kindOf(q)]; const ends = [SIDES[(i + 1) % 4], SIDES[(i + 3) % 4]]; if (hn >= h) return; const edgeHex = kindOf(q) === 'pedestrian' ? LOOK.pedestrian.road : walk;
      if (!hn) { box(x + dx * 0.93, 0, z + dz * 0.93, dx ? 0.14 : 2 * h, 0.06, dz ? 0.14 : 2 * h, edgeHex); if (!tint) for (const s of [-0.5, 0, 0.5]) box(x + dx * 0.93 + (dz ? s : 0), 0.06, z + dz * 0.93 + (dx ? s : 0), 0.08, 0.3, 0.08, 0x33415c); return; } // bornes à l'entrée de la rue piétonne
      for (const [sx, sz] of ends) { if (at(dx + sx, dz + sz) !== -1) continue; const f = (u, v, y) => [x + dx * u + sx * v, y + y0, z + dz * u + sz * v]; const A = f(0.55, h, TOP); const B = f(1, h, TOP); const C = f(1, hn, TOP); const turn = dx * sz - dz * sx; if (turn > 0) g.tri(A, C, B, edgeHex).tri(A, B, C, edgeHex); else g.tri(A, B, C, edgeHex).tri(A, C, B, edgeHex); const a = f(0.55, h, Y); const d = f(1, hn, Y); g.quad(a, d, C, A, 0xd8ccb2).quad(d, a, A, C, 0xd8ccb2); }
    });
    if (wet) for (const s of [-1, 1]) { const ns = open[0] === -1 && open[2] === -1; box(x + (ns ? s * 0.8 : 0), -1.6, z + (ns ? 0 : s * 0.8), ns ? 0.35 : 0.5, 1.5, ns ? 0.5 : 0.35, 0xe1d0a8, 0.05); }
    if (tint && !kind) continue; const ew = n === 2 && open[0] !== -1 && open[2] !== -1; const ns = n === 2 && open[1] !== -1 && open[3] !== -1; const straight = ew || ns; const line = (u, v, l, t, hex, y = 0.02, d = 0.03) => box(x + (ew ? u : v), y, z + (ew ? v : u), ew ? l : t, d, ew ? t : l, hex); const track = trams.has(k) || rails.has(k);
    if (foot) { // pavés posés en bandes
      for (const s of [-0.6, 0, 0.6]) { box(x + s, 0.025, z, 0.05, 0.02, 2, look.line); box(x, 0.025, z + s, 2, 0.02, 0.05, look.line); }
    } else if (straight && !track) {
      if (me === 'rue') line(0, 0, 0.7, 0.08, look.line);
      else { for (const s of [-0.05, 0.05]) line(0, s, 2, 0.035, look.line); for (const s of [-1, 1]) for (const u of [-0.5, 0.5]) line(u, s * 0.4, 0.4, 0.045, look.line); if (boul.has(k) && !plain && !tint) { line(0, 0, 1.3, 0.2, 0xf1e7d2, 0.03, 0.12); line(0, 0, 1.2, 0.13, (c + r) % 2 ? 0x5cae5c : 0xe86a8a, 0.14, 0.09); } }
    } else if (n > 2) SIDES.forEach(([dx, dz], i) => { if (open[i] === -1 || (open[i] >= 0 && kindOf(open[i]) === 'pedestrian') || track) return; const half = me === 'rue' ? 1 : 2; for (let j = -half; j <= half; j += 1) box(x + dx * 0.84 + (dz ? j * 0.3 : 0), 0.02, z + dz * 0.84 + (dx ? j * 0.3 : 0), dx ? 0.24 : 0.15, 0.03, dz ? 0.24 : 0.15, 0xf5ecd6); });
    if (plain || tint || wet || rails.has(k)) continue; // rien ne dépasse sur un pont ni sur un passage à niveau
    const closed = SIDES.filter((_, i) => open[i] === -1);
    if (lampAt(c, r, me)) { const s = (me === 'avenue' && closed.length ? closed : closed.slice(0, 1)); for (const [dx, dz] of s) { const px = x + dx * 0.9; const pz = z + dz * 0.9; box(px, 0.1, pz, 0.07, 1.3, 0.07, 0x33415c); box(px - dx * 0.16, 1.38, pz - dz * 0.16, 0.24, 0.1, 0.24, 0xfff3c4, 0.02); } continue; }
    if (me === 'avenue') for (const [dx, dz] of closed) { if ((c + r) % 2) tree(g, x + dx * 0.88, z + dz * 0.88, boul.has(k) ? 1.15 : 0.95); else if (boul.has(k)) { box(x + dx * 0.89, 0.1, z + dz * 0.89, dx ? 0.16 : 0.6, 0.16, dz ? 0.16 : 0.6, 0xb96f43); box(x + dx * 0.89, 0.26, z + dz * 0.89, dx ? 0.12 : 0.54, 0.1, dz ? 0.12 : 0.54, 0xe86a8a); } }
    if (foot) for (const [i, [dx, dz]] of closed.entries()) { const px = x + dx * 0.62; const pz = z + dz * 0.62; if (shops.has(k) && (c + r + i) % 2 === 0) { table(g, px + dz * 0.4, pz + dx * 0.4, [0xe8503c, 0x2f8fe0, 0xffb61b][(c * 2 + r) % 3]); table(g, px - dz * 0.4, pz - dx * 0.4, 0xfff6e2); } else if ((c + r) % 3 === 0) tree(g, px, pz, 1.2); else if ((c + r) % 3 === 1) bench(g, px, pz, !!dx); }
  }
  return g;
}
