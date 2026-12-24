// La ville vit toute seule : le joueur dessine des quartiers, les habitants y bâtissent leurs maisons,
// les agrandissent et changent de métier quand les biens et les services suivent. Aucun rendu ici.
import { NEEDS, SIZE, N, MAX_LEVEL, TAX, CAMP, levelMats } from './data.js';
import { terrain, key, inside, mine, network, linked, occupancy, placeError, roadError, footprint } from './world.js';
import { relink } from './commands.js';
import { compute, fork, homesOf, reserveOf } from './economy.js';

export const GROW = { every: 18, idle: 24, share: 0.3, pioneers: CAMP.people, soon: 6 }; // secondes entre deux maisons ; au-delà de ces chômeurs, plus personne n'arrive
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

/** Trace les rues d'un quartier rectangulaire : deux rangées de maisons entre deux rues, le tout relié au chantier.
 *  On essaie chaque sens et chaque décalage, et on garde le plan qui loge le plus de maisons avec le moins de route. */
export function planDistrict(S, [c0, r0, c1, r1]) {
  const occ = new Map(); for (const b of S.buildings) for (const [c, r] of footprint(b.c, b.r)) occ.set(key(c, r), b.id);
  const old = new Set(S.roads); const net = network(S.roads); const free = new Uint8Array(N * N); let why = null; // cases où l'on peut encore poser une route
  for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { const k = key(c, r); const e = old.has(k) ? 'route' : roadError(S, c, r, occ); if (!e) free[k] = 1; else if (c >= c0 && c <= c1 && r >= r0 && r <= r1) why ??= e; }
  const near = (k) => { const c = k % N; const r = (k - c) / N; const o = []; if (c) o.push(k - 1); if (c < N - 1) o.push(k + 1); if (r) o.push(k - N); if (r < N - 1) o.push(k + N); return o; };
  const cells = []; for (let r = r0; r <= r1; r += 1) for (let c = c0; c <= c1; c += 1) if (inside(c, r) && free[key(c, r)]) cells.push([c, r]); if (!cells.length) return { error: 'place', why: why || 'occupe' };
  /** Relie au réseau chaque morceau de rue isolé, au plus court. Renvoie null si c'est impossible. */
  const join = (roads) => {
    const on = new Set(net); const spread = (from) => { const q = [from]; on.add(from); while (q.length) for (const n of near(q.pop())) if (roads.has(n) && !on.has(n)) { on.add(n); q.push(n); } }; for (const k of roads) if (!on.has(k) && near(k).some((n) => on.has(n))) spread(k);
    for (const k of [...roads]) {
      if (on.has(k)) continue; const from = new Map([[k, -1]]); const q = [k]; let end = -1;
      for (let i = 0; i < q.length && end < 0; i += 1) for (const n of near(q[i])) { if (on.has(n)) { end = q[i]; break; } if (from.has(n) || !(free[n] || roads.has(n))) continue; from.set(n, q[i]); q.push(n); }
      if (end < 0) return null; for (let p = end; p !== -1; p = from.get(p)) roads.add(p); spread(k); for (const n of roads) if (!on.has(n) && near(n).some((x) => on.has(x))) spread(n);
    }
    return on;
  };
  const count = (roads, on) => {
    const used = new Set(); let n = 0; const ok = (c, r) => c >= c0 && r >= r0 && c <= c1 && r <= r1 && free[key(c, r)] && !roads.has(key(c, r)) && !used.has(key(c, r));
    for (let r = r0; r < r1; r += 1) for (let c = c0; c < c1; c += 1) if (footprint(c, r).every(([x, y]) => ok(x, y)) && linked(on, c, r)) { for (const [x, y] of footprint(c, r)) used.add(key(x, y)); n += 1; } return n;
  };
  let best = null; const attempt = (streets) => {
    const roads = new Set(streets); const on = join(roads); if (!on) return; const n = count(roads, on); let wide = 0; const any = (k) => roads.has(k) || old.has(k); for (const k of roads) if (any(k + 1) && any(k + N) && any(k + N + 1)) wide += 1;
    const v = n * 10 - roads.size - wide * 3; if (n && (!best || v > best.v)) best = { v, n, roads: [...roads] };
  };
  attempt([]); const span = { c: [c0, c1], r: [r0, r1] };
  for (const [a, b] of [['r', 'c'], ['c', 'r']]) for (let shift = 0; shift < 5; shift += 1) for (const cross of [null, span[b][0], span[b][1], Math.floor((span[b][0] + span[b][1]) / 2)]) {
    const s = []; for (const [c, r] of cells) { const p = { c, r }; if ((p[a] - span[a][0]) % 5 === shift || p[b] === cross) s.push(key(c, r)); } if (s.length) attempt(s);
  }
  if (!best) return { error: 'place', why: 'petit' }; const street = new Set(best.roads); return { ok: true, n: best.n, roads: best.roads, lots: cells.filter(([c, r]) => !street.has(key(c, r))).map(([c, r]) => key(c, r)) };
}
/** Dessine un quartier sur tout le rectangle : rues tracées, parcelles réservées. Gratuit, et annulable d'un coup. */
export function drawDistrict(S, box) {
  const p = planDistrict(S, box); if (p.error) return p; S.undo = { lots: S.lots, roads: S.roads }; const street = new Set(p.roads);
  S.lots = [...new Set([...S.lots.filter((k) => !street.has(k)), ...p.lots])]; if (street.size) { S.roads = [...S.roads, ...street]; relink(S); } S.flow = compute(S); return p;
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
const tooIdle = (S) => idle(S) > GROW.idle + S.flow.jobs.o.have * GROW.share;
/** Travailleurs sans poste, quand ils sont trop nombreux pour que la ville grandisse encore. Sinon 0. */
export const jobless = (S) => (S.flow && !S.land && tooIdle(S) ? Math.floor(idle(S)) : 0);

/** Prochain agrandissement possible, payé avec les stocks au-dessus de la réserve : jamais avec l'argent du joueur. */
function nextGrow(S) {
  const list = homes(S).filter((b) => !b.far && (b.ext || 1) < MAX_LEVEL).sort((a, b) => (a.ext || 1) - (b.ext || 1)); const b = list[0]; if (!b) return { why: 'max' };
  const mats = levelMats((b.ext || 1) + 1, true); for (const [r, q] of Object.entries(mats)) if (S.stock[r] < q + reserveOf(S, r) * 0.5) return { why: 'matiere', res: r }; return { b, mats };
}
/** Les premiers habitants viennent sans rien attendre : sans eux, personne ne pourrait tenir la première cuisine. */
export const isNew = (S) => { const n = S.flow.popMax; return n === 0 || (n < GROW.pioneers && S.occ >= 0.98 && (S.camp > 0 || S.stock.repas >= 1)); };
/** Pourquoi personne ne s'installe en ce moment. null : une maison arrive bientôt. */
export function growthBlock(S) {
  if (!S.flow) return null; if (S.tax.h >= TAX.stop) return { why: 'impots' };
  if (isNew(S)) { const p = nextLot(S); return p ? { ok: true, p } : { why: 'place', then: { why: 'max' } }; }
  for (const n of ['repas', 'eau', 'commerce']) if (S.sat[n] < NEEDS.ok) return { why: n }; if (S.occ < 0.98) return { why: 'repas' };
  if (tooIdle(S)) return { why: 'emploi' };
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
