// La ville vit toute seule : le joueur dessine des quartiers, les habitants y bâtissent leurs maisons,
// les agrandissent et changent de métier quand les biens et les services suivent. Aucun rendu ici.
import { NEEDS, SIZE, N, MAX_LEVEL, TAX, levelMats } from './data.js';
import { terrain, key, inside, mine, network, linked, occupancy, placeError, roadError, footprint } from './world.js';
import { compute, fork, homesOf, reserveOf } from './economy.js';

export const GROW = { every: 18, idle: 24, share: 0.3, pioneers: 40, soon: 6 }; // secondes entre deux maisons ; au-delà de ces chômeurs, plus personne n'arrive
const homes = (S) => S.buildings.filter((b) => b.type === 'residence');

/** Peint (on) ou efface des cases de quartier. Les maisons déjà bâties restent : on les démolit à part. */
export function editLots(S, cells, on = true) {
  const set = new Set(S.lots); const roads = new Set(S.roads); const busy = new Map(); for (const b of S.buildings) if (b.type !== 'residence') for (const [c, r] of footprint(b.c, b.r)) busy.set(key(c, r), b.id);
  let n = 0; let why = null;
  for (const [c, r] of cells) {
    const k = key(c, r); if (!on) { if (set.delete(k)) n += 1; continue; }
    const e = roads.has(k) ? 'route' : roadError(S, c, r, busy); if (e) { why = e === 'route' ? why : e; continue; } if (!set.has(k)) { set.add(k); n += 1; }
  }
  if (!n) return why ? { error: 'place', why } : { ok: true, n: 0 }; S.lots = [...set]; return { ok: true, n };
}

/** Meilleure parcelle libre d'un quartier : au bord d'une route, serrée contre ses voisines, près du chantier. */
export function nextLot(S) {
  const lots = new Set(S.lots); if (!lots.size) return null; const occ = occupancy(S); const net = network(S.roads); const roads = new Set(S.roads); const t = terrain(S.seed); let best = null;
  const free = (c, r) => inside(c, r) && lots.has(key(c, r)) && !occ.has(key(c, r)) && !roads.has(key(c, r));
  for (const k of S.lots) {
    const c = k % N; const r = (k - c) / N; const cells = footprint(c, r); if (!cells.every(([x, y]) => free(x, y) && mine(S, x, y) && t[key(x, y)] !== 'eau') || !linked(net, c, r)) continue;
    let snug = 0; for (let i = 0; i < SIZE; i += 1) for (const [x, y] of [[c + i, r - 1], [c + i, r + SIZE], [c - 1, r + i], [c + SIZE, r + i]]) if (!free(x, y)) snug += 1;
    const v = snug * 4 - Math.hypot(c - N / 2, r - N / 2) * 0.35; if (!best || v > best.v) best = { v, c, r };
  }
  return best && !placeError(S, 'residence', best.c, best.r) ? { c: best.c, r: best.r } : null;
}

// Les repas au-dessus de la réserve sont mis de côté : sinon les cuisines ralentissent et tout semble manquer.
/** Ce qui manquerait si la ville changeait ainsi (null si tout suit). `next` : bâtiments après le changement. */
function lacks(S, next) {
  const T = compute(fork(S, { occ: 1, buildings: next, stock: { ...S.stock, repas: Math.min(S.stock.repas, reserveOf(S, 'repas')) } }));
  if (T.r.repas.made < T.r.repas.demand - 0.05) return 'repas'; if (T.cov.eau < 0.99) return 'eau';
  if (T.care.commerce.cap < T.care.commerce.need - 1e-6) return 'commerce'; if (T.serv.courant.cov < 0.99) return 'courant'; return null;
}
const idle = (S) => S.flow.jobs.o.have - S.flow.jobs.o.used;

/** Prochain agrandissement possible, payé avec les stocks au-dessus de la réserve : jamais avec l'argent du joueur. */
function nextGrow(S) {
  const list = homes(S).filter((b) => !b.far && (b.ext || 1) < MAX_LEVEL).sort((a, b) => (a.ext || 1) - (b.ext || 1)); const b = list[0]; if (!b) return { why: 'max' };
  const mats = levelMats((b.ext || 1) + 1, true); for (const [r, q] of Object.entries(mats)) if (S.stock[r] < q + reserveOf(S, r) * 0.5) return { why: 'matiere', res: r }; return { b, mats };
}
/** Les premiers habitants viennent sans rien attendre : sans eux, personne ne pourrait tenir la première cuisine. */
export const isNew = (S) => { const n = S.flow.popMax; return n === 0 || (n < GROW.pioneers && S.occ >= 0.98 && S.stock.repas >= 1); };
/** Pourquoi personne ne s'installe en ce moment. null : une maison arrive bientôt. */
export function growthBlock(S) {
  if (!S.flow) return null; const spare = idle(S); if (S.tax.h >= TAX.stop) return { why: 'impots' };
  if (isNew(S)) { const p = nextLot(S); return p ? { ok: true, p } : { why: 'place', then: { why: 'max' } }; }
  for (const n of ['repas', 'eau', 'commerce']) if (S.sat[n] < NEEDS.ok) return { why: n }; if (S.occ < 0.98) return { why: 'repas' };
  if (spare > GROW.idle + S.flow.jobs.o.have * GROW.share) return { why: 'emploi' };
  const p = nextLot(S); let g = null; if (!p) { g = nextGrow(S); if (g.why) return { why: 'place', then: g }; }
  const next = p ? [...S.buildings, { id: -1, type: 'residence', c: p.c, r: p.r, lvl: 1, act: 1 }] : S.buildings.map((b) => (b === g.b ? { ...b, ext: (b.ext || 1) + 1 } : b)); const why = lacks(S, next);
  return why ? { why } : { ok: true, p, g };
}
/** Une maison de plus, ou un étage de plus si le quartier est plein. */
export function growTown(S, dt, push) {
  S.settle = (S.settle || 0) + dt; const wait = (S.flow && isNew(S) ? GROW.soon : GROW.every) * (1 + Math.max(0, S.tax.h - TAX.base) / 5); if (S.settle < wait) return; S.settle = 0;
  const g = growthBlock(S); S.grow = g && !g.ok ? { why: g.why, res: g.then?.res } : null; if (!g?.ok) return;
  if (g.p) { const b = { id: S.nextId++, type: 'residence', c: g.p.c, r: g.p.r, lvl: 1, act: 1 }; S.buildings.push(b); push('maison', { id: b.id }); } else { for (const [r, q] of Object.entries(g.g.mats)) S.stock[r] -= q; g.g.b.ext = (g.g.b.ext || 1) + 1; push('etage', { id: g.g.b.id }); }
}
/** Ce qui manquerait à la ville si cette maison changeait de métier (null si tout suit). */
export const canClimb = (S, b) => lacks(S, S.buildings.map((x) => (x === b ? { ...x, lvl: x.lvl + 1, act: x.lvl + 1 } : x)));
export const setTax = (S, k, v) => { S.tax = { ...S.tax, [k]: Math.max(0, Math.min(TAX.max, Math.round(v))) }; S.flow = compute(S); return { ok: true }; };
export const forecastTax = (S, k, v) => compute(fork(S, { tax: { ...S.tax, [k]: v } })).net;
/** Autorise ou bloque l'évolution d'un métier vers le suivant, pour toute la ville. */
export function setStay(S, job, on) { S.stay = { ...S.stay }; if (on) S.stay[job] = true; else delete S.stay[job]; return { ok: true }; }
export const lotsFree = (S) => !!nextLot(S);
export const crowd = (S) => homes(S).reduce((n, b) => n + homesOf(b), 0);
