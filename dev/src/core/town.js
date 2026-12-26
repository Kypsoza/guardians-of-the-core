// La ville vit toute seule : le joueur dessine des quartiers, les habitants y bâtissent leurs maisons,
// et changent de métier quand les biens et les services suivent. Aucun rendu ici.
import { joyWait } from './mood.js';
import { NEEDS, SIZE, N, TAX, LEAVE, JOBS, PEOPLE, CAMP, HOME_MATS } from './data.js';
import { terrain, wild, RAIL, key, wideOf, inside, mine, network, linked, occupancy, placeError, roadError, footprint } from './world.js';
import { relink } from './commands.js';
import { compute, fork, homesOf, keepOf, reserveOf } from './economy.js';

export const GROW = { every: 18, pioneers: CAMP.people, soon: 6 }; // secondes entre deux maisons 
const homes = (S) => S.buildings.filter((b) => b.type === 'residence');

/** Peint (on) ou efface des cases de quartier. Les maisons déjà bâties restent : on les démolit à part. */
export function editLots(S, cells, on = true) {
  const set = new Set(S.lots); const roads = new Set(S.roads); const busy = new Map(); for (const b of S.buildings) if (b.type !== 'residence') for (const [c, r] of footprint(b.c, b.r, wideOf(b))) busy.set(key(c, r), b.id); for (const k of S.rails || []) busy.set(k, RAIL);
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
  const occ = new Map(); for (const b of S.buildings) for (const [c, r] of footprint(b.c, b.r, wideOf(b))) occ.set(key(c, r), b.id);
  for (const k of S.rails || []) occ.set(k, RAIL); const old = new Set(S.roads); const net = network(S.roads); const free = new Uint8Array(N * N); let why = null; // cases où l'on peut encore poser une route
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
  /** Cases qu'aucune maison ne pourra occuper : le coin d'un bloc trop loin d'une rue. */
  const unused = (roads, on) => {
    const hit = new Set(); const ok = (c, r) => c >= c0 && r >= r0 && c <= c1 && r <= r1 && free[key(c, r)] && !roads.has(key(c, r)); const far = new Set();
    for (let r = r0; r < r1; r += 1) for (let c = c0; c < c1; c += 1) if (footprint(c, r).every(([x, y]) => ok(x, y))) for (const [x, y] of footprint(c, r)) (linked(on, c, r) ? hit : far).add(key(x, y));
    return { hit, far: [...far].filter((k) => !hit.has(k)) };
  };
  let best = null; const attempt = (streets) => {
    const roads = new Set(streets); const on = join(roads); if (!on) return false; const n = count(roads, on); let wide = 0; const any = (k) => roads.has(k) || old.has(k); for (const k of roads) if (any(k + 1) && any(k + N) && any(k + N + 1)) wide += 1;
    const dead = unused(roads, on).far.length; const v = n * 10 - roads.size - wide * 3 - dead * 6; if (n && (!best || v > best.v)) { best = { v, n, dead, roads: [...roads], on }; return true; } return false;
  };
  attempt([]); const span = { c: [c0, c1], r: [r0, r1] };
  for (const [a, b] of [['r', 'c'], ['c', 'r']]) for (const lines of rows(span[a][1] - span[a][0] + 1)) for (const cross of [null, span[b][0], span[b][1], Math.floor((span[b][0] + span[b][1]) / 2)]) {
    const s = []; for (const [c, r] of cells) { const p = { c, r }; if (lines.has(p[a] - span[a][0]) || p[b] === cross) s.push(key(c, r)); } if (s.length) attempt(s);
  }
  if (!best) return { error: 'place', why: 'petit' };
  // Un coin sans rue (gisement, rivière, usine au milieu) : on lui ouvre une ruelle.
  for (let i = 0; i < 6 && best.dead; i += 1) { const { far } = unused(new Set(best.roads), best.on); const ways = [...new Set(far.flatMap((k) => [k, ...near(k)]))].filter((k) => free[k] && !best.roads.includes(k)); const now = best; if (!ways.slice(0, 24).map((k) => attempt([...now.roads, k])).some(Boolean)) break; }
  const street = new Set(best.roads); const { hit } = unused(street, best.on); return { ok: true, n: best.n, dead: best.dead, roads: best.roads, lots: [...hit] };
}
/** Façons de couper une largeur en rues : chaque rangée de maisons (2 cases) touche une rue (1 case). */
const cuts = new Map();
function rows(w) {
  if (cuts.has(w)) return cuts.get(w); const all = new Map(); const add = (s) => { const k = [...s].join(); if (s.size) all.set(k, s); };
  for (let shift = 0; shift < 5; shift += 1) add(new Set(Array.from({ length: w }, (_, i) => i).filter((i) => i % 5 === shift)));
  // Découpe exacte : blocs « maisons, rue, maisons » (5), demi-blocs (3) et rues seules (1), en gardant le plus de maisons.
  for (let five = Math.floor(w / 5); five >= 0 && five >= Math.floor(w / 5) - 1; five -= 1) { const rest = w - five * 5; const three = Math.floor(rest / 3); const one = rest - three * 3; if (one > 2) continue;
    for (let at = 0; at <= five; at += 1) for (const flip of [0, 1]) for (const tail of [0, 1]) { const s = new Set(); let p = 0; const put3 = () => { for (let j = 0; j < three; j += 1) { s.add(p + ((j + flip) % 2 ? 2 : 0)); p += 3; } }; const put1 = () => { for (let j = 0; j < one; j += 1) { s.add(p); p += 1; } };
      if (!tail) put1(); for (let j = 0; j < five; j += 1) { if (j === at) put3(); s.add(p + 2); p += 5; } if (at === five) put3(); if (tail) put1(); add(s); } }
  const list = [...all.values()]; cuts.set(w, list); return list;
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
  const mats = HOME_MATS[(b.size || 1) + 1]; for (const [r, q] of Object.entries(mats)) if (S.stock[r] - (S.aside?.[r] || 0) < q + reserveOf(S, r) * 0.5) return { why: 'matiere', res: r, b }; return { b, mats };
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
  const p = nextLot(S); if (isNew(S)) return p ? { ok: true, p } : { why: 'place' };
  for (const n of ['repas', 'eau', 'commerce']) if (S.sat[n] < NEEDS.ok) return { why: n }; if (S.occ < 0.98) return { why: 'repas' }; if (keepOf(S, 0) < 0.98) return { why: S.fled ? 'emploi' : 'impots' };
  if (tooIdle(S)) return { why: 'emploi' };
  const g = p ? null : nextSize(S); if (g?.why) return { why: 'place', res: g.res }; const why = lacks(S, after(S, p, g?.b)); return why ? { why } : { ok: true, p, g };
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
