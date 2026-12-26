// La ville vit toute seule : le joueur dessine des quartiers, les habitants y bâtissent leurs maisons,
// et changent de métier quand les biens et les services suivent. Aucun rendu ici.
import { joyWait } from './mood.js';
import { NEEDS, SIZE, N, TAX, LEAVE, JOBS, PEOPLE, CAMP, homeMats } from './data.js';
import { terrain, wild, RAIL, key, landOf, inside, mine, network, linked, occupancy, placeError, roadError, footprint } from './world.js';
import { compute, fork, homesOf, keepOf, reserveOf } from './economy.js';

export const GROW = { every: 18, pioneers: CAMP.people, soon: 6 }; // secondes entre deux maisons 
const homes = (S) => S.buildings.filter((b) => b.type === 'residence');

/** Peint (on) ou efface des cases de quartier. Les maisons déjà bâties restent : on les démolit à part. */
export function editLots(S, cells, on = true) {
  const set = new Set(S.lots); const roads = new Set(S.roads); const busy = new Map(); for (const b of S.buildings) if (b.type !== 'residence') for (const [c, r] of landOf(b)) busy.set(key(c, r), b.id); for (const k of S.rails || []) busy.set(k, RAIL);
  let n = 0; let why = null;
  for (const [c, r] of cells) {
    const k = key(c, r); if (!on) { if (set.delete(k)) n += 1; continue; }
    const e = roads.has(k) ? 'route' : roadError(S, c, r, busy); if (e) { why = e === 'route' ? why : e; continue; } if (!set.has(k)) { set.add(k); n += 1; }
  }
  if (!n) return why ? { error: 'place', why } : { ok: true, n: 0 }; S.lots = [...set]; return { ok: true, n };
}

/** Ce que valent des cases à habiter : `near` touchent une route par leur maison, `far` attendent qu'on leur en trace une, `n` maisons tiennent. */
export function access(S, lots = S.lots) {
  const near = new Set(); const far = new Set(); if (!lots.length) return { n: 0, near, far }; const set = new Set(lots); const occ = occupancy(S); const net = network(S.roads); const roads = new Set(S.roads); const t = terrain(S.seed); const used = new Set(); let n = 0;
  const free = (c, r) => { const k = key(c, r); return inside(c, r) && set.has(k) && !occ.has(k) && !roads.has(k) && mine(S, c, r) && !wild(t[k]); };
  for (const k of [...set].sort((a, b) => a - b)) {
    const c = k % N; const r = (k - c) / N; const cells = footprint(c, r); if (!cells.every(([x, y]) => free(x, y))) continue; const ok = linked(net, c, r); const ks = cells.map(([x, y]) => key(x, y)); for (const x of ks) (ok ? near : far).add(x);
    if (ok && !ks.some((x) => used.has(x))) { for (const x of ks) used.add(x); n += 1; }
  }
  for (const k of near) far.delete(k); return { n, near, far };
}
/** Première parcelle de deux cases sur deux que rien ne relie, ou null. */
export function farLot(S) {
  const { far } = access(S); if (!far.size) return null; const occ = occupancy(S); const lots = new Set(S.lots); const roads = new Set(S.roads);
  for (const k of far) for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const c = (k % N) - x; const r = Math.floor(k / N) - y; if (footprint(c, r).every(([a, b]) => inside(a, b) && lots.has(key(a, b)) && !occ.has(key(a, b)) && !roads.has(key(a, b)))) return { c, r, far: true }; } return null;
}
/** Cases d'un rectangle [c0, r0, c1, r1]. */
export const cellsOf = ([c0, r0, c1, r1]) => { const out = []; for (let r = r0; r <= r1; r += 1) for (let c = c0; c <= c1; c += 1) out.push([c, r]); return out; };
/** Dessine un quartier sur tout le rectangle. Aucune route : c'est au joueur de les tracer. Gratuit, et annulable d'un coup. */
export function drawDistrict(S, box) {
  const was = S.lots; const old = new Set(was); const e = editLots(S, cellsOf(box)); if (e.error) return e; if (e.n) S.undo = { lots: was }; const a = access(S, S.lots.filter((k) => !old.has(k)));
  return { ok: true, cells: e.n, n: a.n, far: a.far.size };
}

/** Meilleure parcelle libre d'un quartier : au bord d'une route, serrée contre ses voisines, près du chantier. */
export function nextLot(S) {
  const lots = new Set(S.lots); if (!lots.size) return null; const occ = occupancy(S); const net = network(S.roads); const roads = new Set(S.roads); const t = terrain(S.seed); let best = null;
  const free = (c, r) => inside(c, r) && lots.has(key(c, r)) && !occ.has(key(c, r)) && !roads.has(key(c, r));
  for (const k of S.lots) {
    const c = k % N; const r = (k - c) / N; const cells = footprint(c, r); if (!cells.every(([x, y]) => free(x, y) && mine(S, x, y) && !wild(t[key(x, y)])) || !linked(net, c, r)) continue;
    let snug = 0; for (let i = 0; i < SIZE; i += 1) for (const [x, y] of [[c + i, r - 1], [c + i, r + SIZE], [c - 1, r + i], [c + SIZE, r + i]]) if (!free(x, y)) snug += 1;
    const v = snug * 4 - Math.hypot(c - N / 2, r - N / 2) * 0.35; if (!best || v > best.v) best = { v, c, r };
  }
  return best && !placeError(S, 'residence', best.c, best.r) ? { c: best.c, r: best.r } : null;
}

// Les repas au-dessus de la réserve sont mis de côté : sinon les cuisines ralentissent et tout semble manquer.
/** Ce qui manquerait si la ville changeait ainsi (null si tout suit). `next` : bâtiments après le changement. */
function lacks(S, next, all = false) {
  const T = compute(fork(S, { occ: 1, buildings: next, stock: { ...S.stock, repas: Math.min(S.stock.repas, reserveOf(S, 'repas')) } }));
  const out = []; if (T.r.repas.made < T.r.repas.demand - 0.05) out.push('repas'); if (T.cov.eau < 0.99) out.push('eau');
  if (T.care.commerce.cap < T.care.commerce.need - 1e-6) out.push('commerce'); if (T.power.mean + T.power.help < T.power.meanNeed) out.push('courant'); return all ? out : out[0] || null;
}
const tooIdle = (S) => S.flow.idle > LEAVE.idle + S.flow.hab.reduce((n, x) => n + x, 0) * PEOPLE.work * LEAVE.share;
/** Travailleurs sans poste, quand ils sont trop nombreux pour que la ville grandisse encore. Sinon 0. */
export const jobless = (S) => (S.flow && !S.land && tooIdle(S) ? Math.floor(S.flow.idle) : 0);

/** Prochaine maison à agrandir, payée avec le surplus : jamais avec ce que le joueur garde en réserve. `res` : ce qui manque. */
function nextSize(S) {
  const b = homes(S).filter((x) => !x.far && !x.hold && (x.size || 1) < 4).sort((x, y) => (x.size || 1) - (y.size || 1))[0]; if (!b) return { why: 'max' };
  const mats = homeMats(S, (b.size || 1) + 1); for (const [r, q] of Object.entries(mats)) if (S.stock[r] - (S.aside?.[r] || 0) < q + reserveOf(S, r) * 0.5) return { why: 'matiere', res: r, b }; return { b, mats };
}
const bigger = (b) => ({ ...b, size: (b.size || 1) + 1, room: 0 });
/** Les premiers habitants viennent sans rien attendre : sans eux, personne ne pourrait tenir la première cuisine. */
export const isNew = (S) => { const n = S.flow.popMax; return n === 0 || (n < GROW.pioneers && S.occ >= 0.98 && (S.camp > 0 || S.stock.repas >= 1)); };
const after = (S, p, b) => (p ? [...S.buildings, { id: -1, type: 'residence', c: p.c, r: p.r, lvl: 1, act: 1 }] : S.buildings.map((x) => (x === b ? bigger(x) : x)));
/** Toutes les conditions pour qu'une maison de plus se construise, dans l'ordre où le jeu les regarde : [{ k, ok }]. */
export function conditions(S) {
  if (!S.flow) return []; const p = nextLot(S); const first = isNew(S); const g = p ? null : nextSize(S); const out = [{ k: 'place', ok: !!p || !!g?.mats }, { k: 'impots', ok: S.tax.o < TAX.stop }]; if (first) return out;
  const short = lacks(S, after(S, p, g?.b), true); const miss = (n) => (short || []).includes(n) || (n === 'courant' ? S.flow.power.mean + S.flow.power.help < S.flow.power.meanNeed : S.sat[n] < NEEDS.ok);
  return [...out, ...['repas', 'eau', 'commerce', 'courant'].map((k) => ({ k, ok: !miss(k) && (k !== 'repas' || S.occ >= 0.98) })), { k: 'emploi', ok: !tooIdle(S) }];
}
/** Pourquoi personne ne s'installe en ce moment. { ok } : une maison arrive bientôt. */
export function growthBlock(S) {
  if (!S.flow) return null; if (S.tax.o >= TAX.stop) return { why: 'impots' };
  const p = nextLot(S); const far = !p && !!farLot(S); if (isNew(S)) return p ? { ok: true, p } : { why: 'place', far };
  for (const n of ['repas', 'eau', 'commerce']) if (S.sat[n] < NEEDS.ok) return { why: n }; if (S.occ < 0.98) return { why: 'repas' }; if (keepOf(S, 0) < 0.98) return { why: S.fled ? 'emploi' : 'impots' };
  if (tooIdle(S)) return { why: 'emploi' };
  const g = p ? null : nextSize(S); if (g?.why) return { why: 'place', res: g.res, far }; const why = lacks(S, after(S, p, g?.b)); return why ? { why } : { ok: true, p, g };
}
const waitOf = (S) => (S.flow && isNew(S) ? GROW.soon : GROW.every) * (1 + Math.max(0, S.tax.o - TAX.base) / 5) * joyWait(S);
/** Secondes avant la prochaine maison. */
export const nextIn = (S) => Math.max(1, Math.ceil(waitOf(S) - (S.settle || 0)));
/** Une maison de plus, ou une maison plus grande quand le quartier est plein. */
export function growTown(S, dt, push) {
  S.settle = (S.settle || 0) + dt; if (S.settle < waitOf(S)) return; S.settle = 0;
  const g = growthBlock(S); S.grow = g && !g.ok ? { why: g.why, res: g.res } : null; if (!g?.ok) return;
  if (g.g) { for (const [r, q] of Object.entries(g.g.mats)) S.stock[r] -= q; g.g.b.size = (g.g.b.size || 1) + 1; delete g.g.b.room; push('etage', { id: g.g.b.id }); return; }
  const b = { id: S.nextId++, type: 'residence', c: g.p.c, r: g.p.r, lvl: 1, act: 1 }; S.buildings.push(b); push('maison', { id: b.id });
}
/** Ce qui manquerait à la ville si cette maison changeait de métier (null si tout suit). */
export const canClimb = (S, b) => lacks(S, S.buildings.map((x) => (x === b ? { ...x, lvl: x.lvl + 1, act: x.lvl + 1 } : x)));
/** `k` : un métier, 'e' pour les entreprises, ou 'h' pour tous les habitants d'un coup. */
const taxed = (S, k, v) => ({ ...S.tax, ...Object.fromEntries((k === 'h' ? JOBS : [k]).map((x) => [x, v])) });
export const setTax = (S, k, v) => { S.tax = taxed(S, k, Math.max(0, Math.min(TAX.max, Math.round(v)))); S.flow = compute(S); return { ok: true }; };
export const forecastTax = (S, k, v) => compute(fork(S, { tax: taxed(S, k, v) })).net;
export const lotsFree = (S) => !!nextLot(S);
export const crowd = (S) => homes(S).reduce((n, b) => n + homesOf(b), 0);
