// La ville vit toute seule : le joueur dessine des quartiers, les habitants y bâtissent leurs maisons,
// et changent de métier quand les biens et les services suivent. Aucun rendu ici.
import { joyWait } from './mood.js';
import { NEEDS, SIZE, N, TAX, LEAVE, JOBS, PEOPLE, CAMP, homeMats } from './data.js';
import { flatAt, terrain, wild, RAIL, key, landOf, inside, mine, network, linked, occupancy, placeError, roadError, footprint, wideOf, tallOf } from './world.js';
import { nextRise, startRise, afterRise, rise, fillTowers, capOf } from './dense.js';
import { compute, fork, homesOf, keepOf, reserveOf, jobBlock } from './economy.js';

export const GROW = { every: 18, pioneers: CAMP.people, soon: 6 }; // secondes entre deux maisons 
const homes = (S) => S.buildings.filter((b) => b.type === 'residence');

// --- Type d'un quartier : 1 ouvriers, 2 techniciens, 3 ingénieurs, 4 scientifiques
/** Type voulu sur une case dessinée. */
export const lotKind = (S, k) => S.kinds?.[k] || 1;
/** Un type s'ouvre quand le précédent habite déjà la ville : chacun travaille dans les usines que l'autre a rendues possibles. */
export const kindOpen = (S, n) => n === 1 || homes(S).some((b) => b.lvl >= n - 1);
/** Type choisi pour une maison : celui de son quartier, même si elle attend encore de quoi changer. */
export const wantOf = (b) => b.to || b.lvl;
/** Donne un type à des cases : les parcelles libres le prennent, les maisons déjà là changeront quand tout suivra. */
function retype(S, cells, kind) {
  const lots = new Set(S.lots); const at = new Set(cells); const kinds = { ...S.kinds }; let free = 0; for (const k of at) if (lots.has(k)) { if ((kinds[k] || 1) !== kind) free += 1; if (kind > 1) kinds[k] = kind; else delete kinds[k]; }
  S.kinds = kinds; let n = 0; for (const b of homes(S)) if (at.has(key(b.c, b.r)) && wantOf(b) !== kind) { if (b.lvl === kind) delete b.to; else b.to = kind; n += 1; } return { homes: n, free };
}
const tosOf = (S) => homes(S).map((b) => [b.id, wantOf(b)]);
/** Le quartier autour d'une case : les parcelles du même type qui se touchent. Une rue sépare deux quartiers : changer l'un ne touche jamais l'autre. */
export function quarterAt(S, at) {
  const kind = new Map(S.lots.map((k) => [k, lotKind(S, k)])); for (const b of homes(S)) for (const [c, r] of footprint(b.c, b.r, wideOf(b), tallOf(b))) kind.set(key(c, r), wantOf(b)); const mine = kind.get(at); if (!mine) return null;
  const cells = new Set([at]); const q = [at]; while (q.length) { const k = q.pop(); const c = k % N; const r = (k - c) / N; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!inside(c + x, r + y)) continue; const m = key(c + x, r + y); if (!cells.has(m) && kind.get(m) === mine) { cells.add(m); q.push(m); } } }
  return { kind: mine, cells, homes: homes(S).filter((b) => cells.has(key(b.c, b.r))) };
}
/** Tout un quartier change de type d'un seul geste. Annulable. */
export function setQuarter(S, at, kind) {
  const Q = quarterAt(S, at); if (!Q || !(kind >= 1 && kind <= JOBS.length) || Q.kind === kind) return { error: 'type' }; if (!kindOpen(S, kind)) return { error: 'type_ferme', kind };
  S.undo = { lots: S.lots, kinds: S.kinds, tos: tosOf(S) }; return { ok: true, ...retype(S, Q.cells, kind) };
}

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
export function access(S, lots = S.lots, kindAt = (k) => lotKind(S, k)) {
  const near = new Set(); const far = new Set(); if (!lots.length) return { n: 0, near, far }; const set = new Set(lots); const occ = occupancy(S); const net = network(S.roads); const roads = new Set(S.roads); const t = terrain(S.seed); const used = new Set(); let n = 0;
  const free = (c, r) => { const k = key(c, r); return inside(c, r) && set.has(k) && !occ.has(k) && !roads.has(k) && mine(S, c, r) && !wild(t[k]); };
  for (const k of [...set].sort((a, b) => a - b)) {
    const c = k % N; const r = (k - c) / N; const cells = footprint(c, r); if (!cells.every(([x, y]) => free(x, y) && kindAt(key(x, y)) === kindAt(k)) || !flatAt(S.seed, c, r)) continue; const ok = linked(net, c, r); const ks = cells.map(([x, y]) => key(x, y)); for (const x of ks) (ok ? near : far).add(x);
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
/** Dessine un quartier d'un type sur tout le rectangle. Aucune route : c'est au joueur de les tracer. Gratuit, et annulable d'un coup. */
export function drawDistrict(S, box, kind = 1) {
  if (!kindOpen(S, kind)) return { error: 'type_ferme', kind }; const was = { lots: S.lots, kinds: S.kinds, tos: tosOf(S) }; const old = new Set(S.lots); const cells = cellsOf(box); const e = editLots(S, cells); const x = retype(S, cells.map(([c, r]) => key(c, r)), kind);
  if (e.error && !x.homes && !x.free) return e; const n = e.n || 0; if (n || x.homes || x.free) S.undo = was; const a = access(S, S.lots.filter((k) => !old.has(k)));
  return { ok: true, cells: n, n: a.n, far: a.far.size, homes: x.homes, free: kind > 1 ? x.free - n : x.free };
}

/** Meilleure parcelle libre d'un quartier : au bord d'une route, serrée contre ses voisines, près du chantier. */
export function nextLot(S, kind = 0) {
  const lots = new Set(S.lots); if (!lots.size) return null; const occ = occupancy(S); const net = network(S.roads); const roads = new Set(S.roads); const t = terrain(S.seed); let best = null;
  const free = (c, r) => inside(c, r) && lots.has(key(c, r)) && !occ.has(key(c, r)) && !roads.has(key(c, r));
  for (const k of S.lots) {
    const own = lotKind(S, k); if (kind && own !== kind) continue; const c = k % N; const r = (k - c) / N; const cells = footprint(c, r); if (!cells.every(([x, y]) => free(x, y) && lotKind(S, key(x, y)) === own && mine(S, x, y) && !wild(t[key(x, y)])) || !linked(net, c, r) || !flatAt(S.seed, c, r)) continue;
    let snug = 0; for (let i = 0; i < SIZE; i += 1) for (const [x, y] of [[c + i, r - 1], [c + i, r + SIZE], [c - 1, r + i], [c + SIZE, r + i]]) if (!free(x, y)) snug += 1;
    const v = snug * 4 - Math.hypot(c - N / 2, r - N / 2) * 0.35; if (!best || v > best.v) best = { v, c, r, kind: own };
  }
  return best && !placeError(S, 'residence', best.c, best.r) ? { c: best.c, r: best.r, kind: best.kind } : null;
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

/** Prochaine maison à agrandir, la plus petite d'abord. `kind` : un type d'habitants dont la ville a besoin, qui peut entamer la réserve ;
 * 0 pour tous, payée alors avec le surplus seulement. Ce que le joueur met de côté pour un projet n'est jamais touché.
 * `why` : 'matiere' (`res` manque), 'max' (toutes au plus grand) ou 'tenu' (le joueur garde la taille des dernières). */
function nextSize(S, kind = 0) {
  const small = homes(S).filter((x) => !x.far && (x.size || 1) < Math.min(4, capOf(S, x)) && (!kind || (wantOf(x) === kind && x.act === kind))).sort((x, y) => (x.size || 1) - (y.size || 1)); const b = small.find((x) => !x.hold); if (!b) return { why: small.length ? 'tenu' : 'max' };
  const mats = homeMats(S, (b.size || 1) + 1); for (const [r, q] of Object.entries(mats)) if (S.stock[r] - (S.aside?.[r] || 0) < q + (kind ? 0 : reserveOf(S, r) * 0.5)) return { why: 'matiere', res: r, b, mats }; return { b, mats };
}
const bigger = (b) => ({ ...b, size: (b.size || 1) + 1, room: 0 });
/** Les premiers habitants viennent sans rien attendre : sans eux, personne ne pourrait tenir la première cuisine. */
export const isNew = (S) => { const n = S.flow.popMax; return n === 0 || (n < GROW.pioneers && S.occ >= 0.98 && (S.camp > 0 || S.stock.repas >= 1)); };
const after = (S, p, b) => (p ? [...S.buildings, { id: -1, type: 'residence', c: p.c, r: p.r, lvl: p.kind || 1, act: p.kind || 1 }] : S.buildings.map((x) => (x === b ? bigger(x) : x)));
/** Toutes les conditions pour qu'une maison de plus se construise, dans l'ordre où le jeu les regarde : [{ k, ok }]. */
export function conditions(S, kind = 0) {
  if (!S.flow) return []; const p = (kind > 1 && nextLot(S, kind)) || nextLot(S, 1) || nextLot(S); const first = isNew(S); const g = p ? null : nextSize(S); const out = [{ k: 'place', ok: !!p || !!g?.mats }, { k: 'impots', ok: S.tax.o < TAX.stop }]; if (first) return out;
  const short = lacks(S, after(S, p, g?.b), true); const miss = (n) => (short || []).includes(n) || (n === 'courant' ? S.flow.power.mean + S.flow.power.help < S.flow.power.meanNeed : S.sat[n] < NEEDS.ok);
  return [...out, ...['repas', 'eau', 'commerce', 'courant'].map((k) => ({ k, ok: !miss(k) && (k !== 'repas' || S.occ >= 0.98) })), { k: 'emploi', ok: !tooIdle(S) }];
}
/** Pourquoi personne ne s'installe sur cette parcelle libre, ou dans la maison `big` une fois agrandie (null : une famille peut venir). */
export function lotBlock(S, p, big = null) {
  const k = p.kind || 1; if (k === 1 && isNew(S)) return null; for (const n of ['repas', 'eau', 'commerce']) if (S.sat[n] < NEEDS.ok) return n; if (S.occ < 0.98) return 'repas'; if (keepOf(S, 0) < 0.98) return S.fled && k === 1 ? 'emploi' : S.fled ? null : 'impots';
  const j = S.flow.jobs[JOBS[k - 1]]; if (tooIdle(S) && !(k > 1 && j.need > j.have + 0.05)) return 'emploi'; const e = k > 1 ? jobBlock(S, S.flow, 0, k, homesOf({ type: 'residence', size: 1 })) : null; return e || lacks(S, after(S, big ? null : p, big));
}
/** Une parcelle libre par type dessiné, le type qui manque le plus aux usines d'abord. */
function openLots(S) {
  return [...new Set(S.lots.map((k) => lotKind(S, k)))].sort((a, b) => missing(S, b) - missing(S, a) || a - b).map((k) => nextLot(S, k)).filter(Boolean);
}
/** Travailleurs de ce type que les bâtiments attendent encore. */
const missing = (S, k) => { const j = S.flow.jobs[JOBS[k - 1]]; return j.need - j.have; };
/** Comment loger plus d'habitants de ce type : une parcelle libre d'abord, sinon une maison qui s'agrandit.
 * { ok, p } ou { ok, g }, sinon { why, kind } ; `why` vaut 'place' quand les logements bloquent, et `full` dit pourquoi : 'max', 'tenu' ou 'matiere'. */
export function roomFor(S, kind) {
  const p = nextLot(S, kind); if (p) { const why = lotBlock(S, p); return why ? { why, kind } : { ok: true, p }; }
  const g = nextSize(S, kind); if (g.why) return { why: 'place', full: g.why, res: g.res, mats: g.mats, kind }; const why = lotBlock(S, { kind }, g.b); return why ? { why, kind } : { ok: true, p: null, g };
}
/** Première parcelle qui attend quelque chose, avec sa raison, pour l'étiquette sur la carte. */
export function lotWaiting(S) { if (!S.flow || S.tax.o >= TAX.stop) return null; for (const p of openLots(S)) { const why = lotBlock(S, p); if (why) return { ...p, why }; } return null; }
/** Qui peut tenir les postes de ce type : ses propres habitants, sinon des plus qualifiés, qui acceptent aussi les postes simples. */
export function helpFor(S, kind) {
  const own = roomFor(S, kind); if (own.ok || own.why !== 'place') return own; for (let k = kind + 1; k <= JOBS.length; k += 1) { const x = kindOpen(S, k) && homes(S).some((b) => b.act === k) && roomFor(S, k); if (x?.ok) return x; } return own;
}
/** Pourquoi personne ne s'installe en ce moment. { ok } : une maison arrive ou s'agrandit bientôt. */
export function growthBlock(S) {
  if (!S.flow) return null; if (S.tax.o >= TAX.stop) return { why: 'impots' };
  if (isNew(S)) { const l = openLots(S); const p = l.find((x) => x.kind === 1); return p ? { ok: true, p } : { why: 'place', far: !l.length && !!farLot(S) }; }
  // Le type qui manque le plus aux bâtiments passe d'abord, même s'il reste des parcelles pour les autres.
  let stuck = null; const lack = JOBS.map((_, i) => i + 1).filter((k) => missing(S, k) > 0.05 && kindOpen(S, k)).sort((a, b) => missing(S, b) - missing(S, a));
  for (const k of lack) { const x = helpFor(S, k); if (x.ok) return x; stuck ||= x; }
  // Personne ne manque, ou rien ne peut venir pour eux : la ville grandit quand même, avec ses parcelles puis ses maisons.
  const l = openLots(S).filter((p) => !lack.includes(p.kind)); for (const p of l) { const why = lotBlock(S, p); if (!why) return { ok: true, p }; stuck ||= { why, kind: p.kind }; } if (stuck && l.some((p) => p.kind === 1)) return stuck;
  const far = !openLots(S).length && !!farLot(S); for (const n of ['repas', 'eau', 'commerce']) if (S.sat[n] < NEEDS.ok) return { why: n }; if (S.occ < 0.98) return { why: 'repas' }; if (keepOf(S, 0) < 0.98) return { why: S.fled ? 'emploi' : 'impots' };
  if (tooIdle(S)) return stuck || { why: 'emploi' }; const g = nextSize(S); if (g.why) return stuck ? { ...stuck, far } : { why: 'place', full: g.why, res: g.res, far }; const why = lacks(S, after(S, null, g.b)); return why ? { why } : { ok: true, p: null, g };
}
const waitOf = (S) => (S.flow && isNew(S) ? GROW.soon : GROW.every) * (1 + Math.max(0, S.tax.o - TAX.base) / 5) * joyWait(S);
/** Secondes avant la prochaine maison. */
export const nextIn = (S) => Math.max(1, Math.ceil(waitOf(S) - (S.settle || 0)));
/** Des meubles ou du béton viennent de manquer : la ville patiente un peu avant d'en parler, car ses usines en refont. */
export const PATIENCE = 90;
export const justShort = (S, x) => x.full === 'matiere' && S.flow.r[x.res].made > 0.05 && !(S.grow?.res && S.time - S.grow.since >= PATIENCE);
/** Une maison de plus, ou une maison plus grande quand le quartier est plein. */
export function growTown(S, dt, push) {
  rise(S, dt, push);
  S.settle = (S.settle || 0) + dt; if (S.settle < waitOf(S)) return; S.settle = 0;
  if (S.rise === undefined || S.rise === null) planRise(S); if (S.occ >= 0.98 && !tooIdle(S) && fillTowers(S)) return;
  const g = growthBlock(S); const was = S.grow; S.grow = g && !g.ok ? { why: g.why, res: g.res, mats: g.mats, since: was?.why === g.why && was.res === g.res ? was.since ?? S.time : S.time } : null; if (!g?.ok) return;
  if (g.g) { for (const [r, q] of Object.entries(g.g.mats)) S.stock[r] -= q; g.g.b.size = (g.g.b.size || 1) + 1; delete g.g.b.room; push('etage', { id: g.g.b.id }); return; }
  const b = { id: S.nextId++, type: 'residence', c: g.p.c, r: g.p.r, lvl: g.p.kind || 1, act: g.p.kind || 1 }; S.buildings.push(b); push('maison', { id: b.id, kind: b.lvl });
}
/** Quatre maisons mûres se réunissent quand la ville peut loger quarante personnes de plus : du travail, à manger, de l'eau, des commerces et du courant. */
function planRise(S) {
  if (S.land || isNew(S) || S.occ < 0.98) return; const need = JOBS.map((_, i) => i + 1).filter((k) => missing(S, k) > 0.05); const p = (need.length && nextRise(S, need)) || (tooIdle(S) ? null : nextRise(S)); if (!p) return;
  if (['repas', 'eau', 'commerce'].some((n) => S.sat[n] < NEEDS.ok) || keepOf(S, 0) < 0.98 || lacks(S, afterRise(S, p))) return; startRise(S, p);
}
/** Ce qui manquerait à la ville si cette maison changeait de métier (null si tout suit). */
export const canClimb = (S, b) => lacks(S, S.buildings.map((x) => (x === b ? { ...x, lvl: wantOf(x), act: wantOf(x) } : x)));
/** `k` : un métier, 'e' pour les entreprises, ou 'h' pour tous les habitants d'un coup. */
const taxed = (S, k, v) => ({ ...S.tax, ...Object.fromEntries((k === 'h' ? JOBS : [k]).map((x) => [x, v])) });
export const setTax = (S, k, v) => { S.tax = taxed(S, k, Math.max(0, Math.min(TAX.max, Math.round(v)))); S.flow = compute(S); return { ok: true }; };
export const forecastTax = (S, k, v) => compute(fork(S, { tax: taxed(S, k, v) })).net;
export const lotsFree = (S) => !!nextLot(S);
export const crowd = (S) => homes(S).reduce((n, b) => n + homesOf(b), 0);
