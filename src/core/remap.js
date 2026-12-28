// Nouvelle carte pour une partie commencée avant la 0.8.1 : les gisements ont changé de place.
// Ce qui ne peut plus produire est remboursé en entier, et des convois livrent la même matière le temps de tout rebâtir.
import { BUILDINGS, PARTS, RES, N } from './data.js';
import { terrain, field, footprint, key, wideOf, tallOf, treesAt, bestPlots, suggest, plotRich, farms, WOOD } from './world.js';
import { capOf, roomFor, awaited } from './economy.js';
import { levelCost } from './levels.js';
import { zoneFor, groundOf, makerOf } from './goals.js';

/** Temps de jeu pendant lequel les convois remplacent les mines perdues, en secondes. */
export const LEND = 2700;
const worth = (mats) => Object.entries(mats || {}).reduce((n, [r, q]) => n + q * RES[r].price, 0);

/** Tout ce qu'un bâtiment a coûté, niveaux et matières compris, en crédits. */
export function priceBack(b) { const d = BUILDINGS[b.type]; const k = b.k || 1; let n = (d.cost || 0) * k + worth(d.mats) * k; for (let l = 2; l <= (b.lvl || 1); l += 1) { const u = levelCost(b.type, l); n += (u.cost + worth(u.mats)) * k; } return Math.round(n); }
/** Ce bâtiment de récolte a-t-il encore de quoi travailler là où il est ? Une ferme garde ses bons champs et complète les autres. */
function stands(S, b) {
  const d = BUILDINGS[b.type]; const w = wideOf(b); const h = tallOf(b); const t = terrain(S.seed); const cells = footprint(b.c, b.r, w, h).map(([c, r]) => key(c, r));
  if (b.type === 'scierie') return treesAt(S, b.c, b.r, b.id) >= WOOD.min;
  if (d.terrain) return cells.filter((k) => t[k] === d.terrain).length >= Math.min(2, cells.length);
  const f = field(S.seed, 'champ'); if (!farms(b)) return cells.filter((k) => f[k]).length >= cells.length * 0.4;
  b.plots = b.plots.filter((k) => f[k]); b.plots = bestPlots(S, b); return plotRich(S, b) >= 0.5;
}
/** Zones à ouvrir pour pouvoir rebâtir chacun de ces bâtiments : elles seront offertes. `far` : les sols qui n'ont plus de place en ville. */
function reach(S, types) {
  const T = { ...S, zones: [...S.zones] }; const far = []; let n = 0;
  for (const type of types) { const kind = groundOf(type); if (suggest(T, type)) continue; far.push(kind); for (let k = 0; k < 6 && !suggest(T, type); k += 1) { const z = zoneFor(T, kind); if (z < 0) break; T.zones.push(z); n += 1; } }
  return { n, far };
}
/** Adapte un territoire à la nouvelle carte. Rend ce qui a été repris : { n, credits, lost: [matières] }. */
export function remap(S) {
  const harvest = S.buildings.filter((b) => b.c != null && (BUILDINGS[b.type].terrain || BUILDINGS[b.type].field === 'champ')); const gone = harvest.filter((b) => !stands(S, b)); let credits = 0; const rate = {}; if (!gone.length) return { n: 0, credits, lost: [] };
  for (const b of gone) {
    const d = BUILDINGS[b.type]; const k = b.k || 1; credits += d.cost * k + worth(d.mats) * k; for (let l = 2; l <= (b.lvl || 1); l += 1) { const u = levelCost(b.type, l); credits += (u.cost + worth(u.mats)) * k; }
    if (b.paused || b.susp || b.far) continue; const { plots, trees, dug, ...plain } = b; const made = capOf(S, { ...plain, ground: 1 }); for (const r of Object.keys(d.out)) rate[r] = (rate[r] || 0) + made; // ce que la mine donnait sur une bonne terre
  }
  const out = new Set(gone.map((b) => b.id)); S.buildings = S.buildings.filter((b) => !out.has(b.id)); for (const r of Object.keys(rate)) S.stock[r] += roomFor(S, r); // l'entrepôt est plein au départ
  const way = reach(S, new Set(gone.map((b) => b.type))); S.zfree = way.n; if (Object.keys(rate).length) S.lend = { left: LEND, rate, far: way.far }; S.undo = null; return { n: gone.length, credits: Math.round(credits), lost: Object.keys(rate), zones: S.zfree };
}
/** Livraison des convois. Une absence ne consomme pas le délai. */
export function lend(S, m, dt, away, push) {
  if (!S.lend) return; for (const [r, q] of Object.entries(S.lend.rate)) S.stock[r] += Math.min(q * m, PARTS[r] ? awaited(S, r) - S.stock[r] > 0 ? awaited(S, r) - S.stock[r] : 0 : roomFor(S, r)); if (away) return;
  S.lend.left -= dt; if (S.lend.left <= 0) { delete S.lend; push('convois_fin'); }
}
/** Matières que les convois apportent encore et que la ville ne produit pas assez elle-même. */
export const lacking = (S) => (S.lend ? Object.keys(S.lend.rate).filter((r) => !PARTS[r] && S.flow.r[r].made < Math.min(S.lend.rate[r], S.flow.r[r].demand || 0) * 0.8) : []);
/** Comment retrouver cette matière : prendre une zone offerte si le sol manque en ville, sinon bâtir. */
export const wayTo = (S, r) => { const type = makerOf(S, r); const kind = groundOf(type); return S.zfree > 0 && S.lend.far.includes(kind) ? { zone: kind, res: r } : { build: type, res: r }; };
