// Vie des quartiers : souhaits de confort, rues commerçantes, réalisations municipales. Rien n'est obligatoire,
// et rien ici ne fait partir un habitant ni changer un métier. Aucun rendu.
import { oldOf } from './relief.js';
import { BUILDINGS, N, RES, JOBS, PEOPLE, AIR, LEVEL } from './data.js';
import { WISHES, WISH_KEYS } from './goods.js';
import { key, wideOf, tallOf, footprint, landOf, around, network, linked, occupancy, roadError, placeError, RAIL } from './world.js';
import { hoodsOf, hoodAt } from './gaps.js';
import { seasonOf } from './chapters.js';
import { roadKind } from './roads.js';
import { homesOf, liveIn, airOf, airAt, running } from './economy.js';

const no = (error, data) => ({ error, ...data }); const open = (b) => !b.far && !b.paused && !b.susp && !b.raw;
/** Réglages : `reach` cases entre un lieu et une maison, `serves` habitants servis par un lieu public, `pub` part des clients qu'un lieu public peut servir : les autres préfèrent une boutique, `span` secondes de service avant qu'un confort soit acquis. */
export const COZY = { active: 2, reach: 14, serves: 150, pub: 0.6, span: 600, lot: 10, joy: 1.2, live: 0.8, top: 14, gain: 1.15, shown: 3 };
const NAMES = ['Les Oliviers', 'Les Lavandes', 'Saint-Roch', 'Les Tilleuls', 'La Fontaine', 'Le Moulin', 'Les Platanes', 'Bellevue', 'La Garrigue', 'Les Cigales', 'Le Lavoir', 'Les Amandiers', 'Mirabeau', 'La Colline', 'Les Genêts', 'Le Rocher', 'Les Iris', 'La Treille', 'Sainte-Victoire', 'Le Vallon'];

export const civilOn = (S) => !S.land && S.prep == null;
export const wishOpen = (S, id) => civilOn(S) && S.stage >= WISHES[id].from;

// --- Quartiers : les blocs de `gaps.js`, repérés par une de leurs cases
const markOf = (S, h) => Object.keys(S.civicProjects || {}).find((k) => h.cells.has(+k));
/** Dossier d'un quartier, sans le créer : { name, on, done, got, held, live }. */
export const quarterOf = (S, h) => { const k = h && markOf(S, h); return k === undefined || k === null ? null : S.civicProjects[k]; };
export const nameOf = (S, h) => quarterOf(S, h)?.name || NAMES[Math.abs((oldOf(S.seed) % 9973) * 31 + h.at * 7) % NAMES.length];
function dossier(S, h) {
  const k = markOf(S, h); if (k !== undefined) return S.civicProjects[k]; const q = { on: [], done: {}, got: {}, held: {}, live: {} }; S.civicProjects = { ...S.civicProjects, [h.at]: q }; return q;
}
export function rename(S, at, name) { const h = hoodsOf(S).find((x) => x.cells.has(+at)); if (!h) return no('type'); const n = String(name).replace(/[<>&"]/g, '').trim().slice(0, 24); dossier(S, h).name = n || undefined; return { ok: true }; }
/** Deux quartiers réunis partagent ce qu'ils ont gagné ; une parcelle effacée ne fait rien perdre tant que le quartier existe. */
export function tidyQuarters(S) {
  const P = S.civicProjects; if (!P || S.land) return; const ks = Object.keys(P); if (!ks.length) return; const hoods = hoodsOf(S); const by = new Map(); let same = true; const out = {};
  for (const k of ks) {
    let h = hoods.find((x) => x.cells.has(+k)); if (!h && P[k].homes) { const b = S.buildings.find((x) => P[k].homes.includes(x.id)); h = b && hoodAt(S, b.c, b.r); }
    if (!h) { out[k] = P[k]; continue; } const old = by.get(h); if (!old) { const at = h.cells.has(+k) ? k : h.at; by.set(h, at); out[at] = P[k]; if (String(at) !== k) same = false; continue; }
    const a = out[old]; const b = P[k]; same = false; a.name ||= b.name; a.done = { ...b.done, ...a.done }; for (const f of ['got', 'held', 'live']) for (const [i, v] of Object.entries(b[f])) a[f][i] = f === 'got' ? (a[f][i] || 0) + v : Math.max(a[f][i] || 0, v); a.on = [...new Set([...a.on, ...b.on])].filter((i) => !a.done[i]).slice(0, COZY.active);
  }
  if (!same) S.civicProjects = out;
}
const memo = new WeakMap();
/** Habitants, maisons et quartier de chacune : un seul passage sur la ville. */
function census(S) {
  const hoods = hoodsOf(S); let at = memo.get(hoods); if (!at) { at = new Map(); hoods.forEach((h, i) => { for (const k of h.cells) at.set(k, i); }); memo.set(hoods, at); }
  const out = hoods.map((h) => ({ h, n: 0, homes: [] })); for (const b of S.buildings) if (b.type === 'residence' && !b.far) { const i = at.get(key(b.c, b.r)); if (i === undefined) continue; out[i].n += liveIn(S, b); out[i].homes.push(b); } return out;
}
const mid = (b) => [b.c + wideOf(b) / 2, b.r + tallOf(b) / 2]; const far = (a, b) => { const [x, y] = mid(a); const [u, v] = mid(b); return Math.hypot(x - u, y - v); };
const reaches = (b, homes, d = COZY.reach) => homes.some((x) => far(b, x) <= d);

// --- Souhaits
/** Lieux qui distribuent ce bien : boutiques et bâtiments publics ouverts. `serves` : habitants servis. */
export function outletsFor(S, id) {
  const l = []; for (const b of S.buildings) { if (!open(b)) continue; if (b.type === 'boutique') { if (b.sells === id) l.push({ b, serves: SHOP.serves[(b.size || 1) - 1] * (b.work ?? 1) }); } else if (WISHES[id].at.includes(b.type)) l.push({ b, serves: COZY.serves * LEVEL.out(b.lvl) * (b.k || 1) }); } return l;
}
/** Part des habitants de chaque quartier demandeur qu'un lieu peut servir. Deux quartiers ne comptent jamais deux fois la même place. */
function covers(S, id, asking) {
  if (!WISHES[id].at.length) return asking.map(() => 1); const v = asking.map(() => 0); const pub = asking.map(() => 0);
  for (const o of outletsFor(S, id)) { const near = asking.map((q) => reaches(o.b, q.homes)); const all = asking.reduce((n, q, i) => n + (near[i] ? q.n : 0), 0); if (all > 0) near.forEach((x, i) => { if (x) (o.b.type === 'boutique' ? v : pub)[i] += o.serves / all; }); } return v.map((x, i) => Math.min(1, x + Math.min(COZY.pub, pub[i])));
}
/** Besoin par minute d'un quartier de `n` habitants, servi en entier. */
export function rateFor(S, id, n, got = 0) { const w = WISHES[id]; if (w.per) { const left = w.per * n - got; return left > 0.01 ? Math.min(left * 60, Math.max(0.2, (w.per * n) / COZY.lot)) : 0; } return w.rate * n * (w.year ? w.year[seasonOf(S)] : 1); }
/** Demandes des quartiers : [{ id, at, rate, want, cover }]. `rate` tient compte des lieux ouverts. */
export function civilAsks(S, m = 1 / 60) {
  const P = S.civicProjects; if (S.land || !P || !Object.keys(P).length) return []; const list = []; const all = census(S).filter((q) => q.n > 0.5 && (q.d = quarterOf(S, q.h)));
  for (const id of WISH_KEYS) {
    const asking = all.filter((q) => q.d.on.includes(id) || q.d.done[id]); if (!asking.length) continue; const cover = covers(S, id, asking);
    asking.forEach((q, i) => { let want = rateFor(S, id, q.n, q.d.got[id] || 0); if (WISHES[id].per) want = Math.min(want, Math.max(0, WISHES[id].per * q.n - (q.d.got[id] || 0)) / m); list.push({ id, d: q.d, n: q.n, want, cover: cover[i], rate: want * cover[i] }); });
  } return list;
}
/** Total demandé par produit, pour la simulation. */
export function civilNeed(list) { const o = {}; for (const a of list) o[a.id] = (o[a.id] || 0) + a.rate; return Object.entries(o); }
/** Courant des appareils déjà livrés. */
export const civilPower = (S) => (S.civicProjects && !S.land ? Object.values(S.civicProjects).reduce((n, q) => n + (q.got.appareils || 0) * WISHES.appareils.power, 0) : 0);
/** Points de bonheur : ce qui est acquis reste, ce qui est servi en ce moment s'ajoute. Jamais négatif. */
export function civilJoy(S) {
  const P = S.civicProjects; if (!P || S.land || !Object.keys(P).length) return team(S); const all = census(S); const pop = all.reduce((n, q) => n + q.n, 0) || 1; let v = 0;
  for (const q of all) { const d = quarterOf(S, q.h); if (!d) continue; const k = q.n / pop; v += k * (Object.keys(d.done).length * COZY.joy + Object.entries(d.live).reduce((n, [id, x]) => n + (WISHES[id].per ? 0 : x * COZY.live), 0)); }
  return Math.min(COZY.top, v) + team(S);
}
/** L'équipe municipale : jusqu'à quatre points avec ses dix postes tenus. */
const team = (S) => { const b = S.buildings.find((x) => x.type === 'regie'); return b && open(b) ? 4 * ((b.team ?? 10) / 10) * (S.flow?.b?.get?.(b.id)?.x ?? 1) : 0; };
export function setTeam(S, id, n) { const b = S.buildings.find((x) => x.id === id && x.type === 'regie'); if (!b) return no('type'); b.team = Math.max(0, Math.min(10, Math.round(n))); if (b.team === 10) delete b.team; return { ok: true, b }; }

/** Suit (ou lâche) un souhait. Lâcher ne reprend rien de ce qui est acquis. */
export function follow(S, at, id, on = true) {
  const h = hoodsOf(S).find((x) => x.cells.has(+at)); if (!h || !WISHES[id]) return no('type'); if (!wishOpen(S, id)) return no('plus_tard'); const q = dossier(S, h); if (!on) { q.on = q.on.filter((x) => x !== id); return { ok: true }; }
  if (q.done[id] || q.on.includes(id)) return { ok: true }; if (q.on.length >= COZY.active) return no('deux'); q.on.push(id); q.homes = S.buildings.filter((b) => b.type === 'residence' && h.cells.has(key(b.c, b.r))).slice(0, 3).map((b) => b.id); return { ok: true };
}
/** État d'un souhait dans un quartier : ce qu'il demande, ce qui le sert, ce qui bloque. */
export function wishState(S, h, id, n) {
  const w = WISHES[id]; const q = quarterOf(S, h); const homes = S.buildings.filter((b) => b.type === 'residence' && !b.far && h.cells.has(key(b.c, b.r))); n ??= homes.reduce((a, b) => a + liveIn(S, b), 0); const on = !!q?.on.includes(id); const done = !!q?.done[id];
  const places = w.at.length ? outletsFor(S, id).filter((o) => reaches(o.b, homes)) : []; const got = q?.got[id] || 0; const part = done ? 1 : w.per ? Math.min(1, got / Math.max(0.01, w.per * n)) : Math.min(1, (q?.held[id] || 0) / COZY.span);
  const why = w.at.length && !places.length ? 'lieu' : S.stock[id] < 0.05 && !((S.flow?.r[id]?.made || 0) > 0.001) ? 'bien' : null;
  return { on, done, part, why, places, n, got, rate: rateFor(S, id, n, got), total: w.per ? Math.ceil(w.per * n) : 0, live: q?.live[id] || 0 };
}
/** Idées montrées d'abord : jamais les douze à la fois. */
export function ideas(S, h) { const q = quarterOf(S, h); const l = WISH_KEYS.filter((id) => wishOpen(S, id) && !q?.done[id] && !q?.on.includes(id)); const k = l.length ? (h.at * 13 + (oldOf(S.seed) % 97)) % l.length : 0; return [...l.slice(k), ...l.slice(0, k)]; }

// --- Rue commerçante : le joueur peint une zone le long d'une voie, les commerçants viennent s'ils ont des clients
export const SHOP = { every: 30, serves: [80, 200, 500], jobs: [1, 2, 4], idle: 600, grow: 120 };
export const shopCells = (S) => Object.keys(S.commercialLots || {}).map(Number);
export function editShops(S, cells, on = true) {
  const was = S.commercialLots || {}; const now = { ...was }; const roads = new Set(S.roads); const busy = new Map(); for (const b of S.buildings) if (b.type !== 'boutique') for (const [c, r] of landOf(b)) busy.set(key(c, r), b.id); for (const k of S.rails || []) busy.set(k, RAIL); let n = 0; let why = null;
  for (const [c, r] of cells) { const k = key(c, r); if (!on) { if (now[k]) { delete now[k]; n += 1; } continue; } const e = roads.has(k) ? 'route' : roadError(S, c, r, busy); if (e) { if (e !== 'route') why = e; continue; } if (!now[k]) { now[k] = 1; n += 1; } }
  if (!n) return why ? no('place', { why }) : { ok: true, n: 0 }; S.undo = { shops: was, homes: S.lots, kinds: S.kinds }; S.commercialLots = now; if (on) { const k2 = new Set(S.lots.filter((k) => now[k])); if (k2.size) { const kinds = { ...S.kinds }; for (const k of k2) delete kinds[k]; S.lots = S.lots.filter((k) => !k2.has(k)); S.kinds = kinds; } } return { ok: true, n };
}
/** Parcelles de 2 × 2 encore libres dans la zone : { c, r, road }. */
export function shopSpots(S) {
  const Z = S.commercialLots; if (!Z || !Object.keys(Z).length) return []; const occ = occupancy(S); const net = network(S.roads); const used = new Set(); const out = [];
  const put = (road) => { for (const k of shopCells(S).sort((a, b) => a - b)) { const c = k % N; const r = (k - c) / N; const cs = footprint(c, r).map(([x, y]) => key(x, y)); if (!cs.every((x) => Z[x] && !occ.has(x) && !used.has(x)) || linked(net, c, r) !== road) continue; if (road && placeError(S, 'residence', c, r)) continue; for (const x of cs) used.add(x); out.push({ c, r, road }); } };
  put(true); put(false); return out;
}
const onAvenue = (S, b) => around(b.c, b.r, wideOf(b), tallOf(b)).some(([c, r]) => roadKind(S, key(c, r)) === 'avenue');
/** Clients qu'aucun lieu ne sert encore, par produit, autour d'une parcelle. */
function unmet(S, at, asks) {
  const o = {}; const box = { c: at.c, r: at.r }; for (const a of asks) { if (!a.homes) a.homes = S.buildings.filter((b) => b.type === 'residence' && !b.far && quarterOf(S, hoodAt(S, b.c, b.r)) === a.d); if (reaches(box, a.homes)) o[a.id] = (o[a.id] || 0) + a.n * (1 - a.cover); } return o;
}
const ready = (S, id) => S.stock[id] >= 1 || (S.flow?.r[id]?.made || 0) > 0.01 || S.autobuy?.[id] > 0;
/** Ce qui ouvrirait ici, ou ce qui manque : { sells } ou { why: 'route' | 'clients' | 'biens' | 'personnel', id }. */
export function shopIdea(S, at, asks = civilAsks(S), skip = '') {
  if (at.road === false) return { why: 'route' }; const need = Object.entries(unmet(S, at, asks)).filter(([id, n]) => id !== skip && n > 5 && WISHES[id].at.length).sort((a, b) => b[1] - a[1]); if (!need.length) return { why: 'clients' };
  const ok = need.find(([id]) => ready(S, id)); if (!ok) return { why: 'biens', id: need[0][0] }; if ((S.flow?.idle || 0) < BUILDINGS.boutique.jobs.o) return { why: 'personnel', id: ok[0] }; return { sells: ok[0], n: ok[1] };
}
/** Clients d'une boutique : habitants à portée qui suivent ou ont acquis son produit. */
export function clientsOf(S, b, asks = civilAsks(S)) { let n = 0; for (const a of asks) if (a.id === b.sells) { if (!a.homes) a.homes = S.buildings.filter((x) => x.type === 'residence' && !x.far && quarterOf(S, hoodAt(S, x.c, x.r)) === a.d); if (reaches(b, a.homes)) n += a.n; } return n; }
function shops(S, dt, ev) {
  const D = (S.civilDemand ||= {}); const mine = S.buildings.filter((b) => b.type === 'boutique'); if (!mine.length && !shopCells(S).length) return; for (const b of mine) { const x = S.flow?.b?.get?.(b.id)?.x; if (x !== undefined) b.work = Math.round(x * 100) / 100; if (b.work === 1) delete b.work; }
  D.shop = (D.shop || 0) + dt; if (D.shop < SHOP.every) return; const gone = D.shop; D.shop = 0; const asks = civilAsks(S);
  for (const b of mine) {
    if (!open(b)) continue; const n = clientsOf(S, b, asks); const size = b.size || 1; const cap = SHOP.serves[size - 1]; b.full = n > cap ? (b.full || 0) + gone : 0; b.low = n < SHOP.serves[0] * 0.2 ? (b.low || 0) + gone : 0; if (!b.full) delete b.full; if (!b.low) delete b.low;
    const top = onAvenue(S, b) ? 3 : 2; if (b.full >= SHOP.grow / (top === 3 ? 2 : 1) && size < top && (S.flow?.idle || 0) >= BUILDINGS.boutique.jobs.o * (SHOP.jobs[size] - SHOP.jobs[size - 1])) { b.size = size + 1; delete b.full; ev.push({ type: 'boutique', id: b.id, k: 'grandit', sells: b.sells }); return; }
    if (b.low >= SHOP.idle) { const i = shopIdea(S, { ...b, road: true }, asks, b.sells); delete b.low; if (i.sells) { b.sells = i.sells; ev.push({ type: 'boutique', id: b.id, k: 'change', sells: b.sells }); return; } }
  }
  for (const p of shopSpots(S)) { const i = shopIdea(S, p, asks); if (!i.sells) continue; const b = { id: S.nextId++, type: 'boutique', c: p.c, r: p.r, lvl: 1, sells: i.sells }; S.buildings.push(b); S.undo = null; ev.push({ type: 'boutique', id: b.id, k: 'ouvre', sells: b.sells }); return; }
}
export const shopJobs = (b) => SHOP.jobs[(b.size || 1) - 1];

/** Un pas de temps : ce que les quartiers ont acheté est réparti une seule fois, puis les commerces vivent. */
export function civilTick(S, F, dt, ev) {
  if (!civilOn(S)) return; const m = dt / 60;
  if (F.civil?.length) {
    const sum = {}; for (const a of F.civil) sum[a.id] = (sum[a.id] || 0) + a.rate; const k = Math.min(1, dt / 30);
    for (const a of F.civil) {
      const sold = (F.r[a.id].use.quartiers || 0) * m; const q = sum[a.id] > 0 ? (sold * a.rate) / sum[a.id] : 0; const d = a.d; const w = WISHES[a.id]; if (q > 0) d.got[a.id] = (d.got[a.id] || 0) + q;
      const v = a.want > 0 ? Math.min(1, q / Math.max(1e-9, a.want * m)) : w.per ? 1 : 0; d.live[a.id] = (d.live[a.id] || 0) + (v - (d.live[a.id] || 0)) * k; if (d.done[a.id]) continue;
      if (!w.per) d.held[a.id] = Math.min(COZY.span, (d.held[a.id] || 0) + dt * v); const full = w.per ? d.got[a.id] >= w.per * a.n - 0.05 : d.held[a.id] >= COZY.span - 1e-6;
      if (full) { d.done[a.id] = S.time; d.on = d.on.filter((x) => x !== a.id); delete d.held[a.id]; ev.push({ type: 'confort', id: a.id, at: +Object.keys(S.civicProjects).find((x) => S.civicProjects[x] === d) }); }
    }
  }
  shops(S, dt, ev);
}

// --- Réalisations municipales : facultatives, reconnues même si tout était déjà bâti, récompensées une seule fois
const near = (S, homes, type) => S.buildings.some((b) => b.type === type && open(b) && reaches(b, homes)); const people = (q, act) => q.homes.reduce((n, b) => n + ((b.act || 1) === act ? homesOf(b) : 0), 0);
const best = (S, f) => { let top = null; for (const q of census(S)) if (q.homes.length) { const v = f(q); const n = v.filter((x) => x.ok).length; if (!top || n > top.n) top = { n, v, q }; } return top; };
const line = (k, v, to) => ({ k, v: Math.min(v, to), to, ok: v >= to - 1e-6 });
export const CIVICS = {
  ingenieurs: { from: 6, cr: 14, at: 'habitants', of: (S) => best(S, (q) => { const m = airOf(S); return [line('cv_ing', people(q, 3), 25), line('cv_clinique', +near(S, q.homes, 'clinique'), 1), line('cv_air', q.homes.filter((b) => airAt(m, b) <= AIR.bad).length, q.homes.length)]; }) },
  hall: { from: 3, cr: 8, of: (S) => { const s = S.sitePlacement || { c: 33, r: 33 }; const by = (b) => Math.hypot(b.c + wideOf(b) / 2 - s.c - 3, b.r + tallOf(b) / 2 - s.r - 3) <= 12; const kinds = around(s.c - 1, s.r - 1, 8, 8); return { v: [line('cv_parcs', S.buildings.filter((b) => b.type === 'parc' && open(b) && by(b)).length, 3), line('cv_voie', kinds.filter(([c, r]) => S.roads.includes(key(c, r)) && roadKind(S, key(c, r)) !== 'rue').length + S.roads.filter((k) => roadKind(S, k) !== 'rue' && Math.max(Math.abs((k % N) - s.c - 3), Math.abs(Math.floor(k / N) - s.r - 3)) <= 6).length, 6), line('cv_regie', +S.buildings.some((b) => b.type === 'regie' && open(b)), 1)] }; } },
  rail: { from: 6, cr: 12, of: (S) => { const g = S.buildings.filter((b) => b.type === 'gare' && open(b)); let d = 0; for (const l of S.lines || []) if (l.k === 'train') { const s = l.stops.map((id) => g.find((b) => b.id === id)).filter(Boolean); for (const a of s) for (const b of s) d = Math.max(d, far(a, b)); } return { v: [line('cv_gares', g.length, 2), line('cv_pole', Math.round(d), 14)] }; } },
  table: { from: 2, cr: 6, of: (S) => best(S, (q) => { const d = quarterOf(S, q.h); return [line('cv_hab', q.n, 100), line('w_pain', +!!d?.done.pain, 1), line('cv_plus', +!!(d?.done.fromage || d?.done.jus), 1)]; }) },
  rehab: { from: 4, cr: 12, mayor: true, of: (S) => best(S, (q) => { const d = quarterOf(S, q.h); return [line('cv_hab', q.n, 80), line('w_ensembles', +!!d?.done.ensembles, 1), line('w_bouquets', +!!d?.done.bouquets, 1)]; }) },
  savoirs: { from: 7, cr: 18, of: (S) => best(S, (q) => { const d = quarterOf(S, q.h); return [line('w_livres', +!!d?.done.livres, 1), line('w_ordis', +!!d?.done.ordis, 1), line('cv_ecole', +near(S, q.homes, 'ecole'), 1)]; }) },
};
export const CIVIC_KEYS = Object.keys(CIVICS);
/** 'plus_tard', 'cours', 'pret' ou 'fait', avec les conditions et l'endroit. */
export function civicState(S, id) { const d = CIVICS[id]; if (S.milestones?.[`v_${id}`]) return { st: 'fait', v: [] }; if (!civilOn(S) || S.stage < d.from) return { st: 'plus_tard', v: [] }; const x = d.of(S) || { v: [] }; return { st: x.v.length && x.v.every((c) => c.ok) ? 'pret' : 'cours', v: x.v, h: x.q?.h }; }
/** Inaugure une réalisation. La même promesse, prise depuis deux écrans, ne paie qu'une fois. */
export function inaugurate(S, id, unit) {
  if (!CIVICS[id] || civicState(S, id).st !== 'pret') return no('type'); S.milestones = { ...S.milestones, [`v_${id}`]: S.time }; const cr = Math.round(CIVICS[id].cr * unit); S.credits += cr; return { ok: true, cr };
}

// --- Emploi : ce que la ville a, ce qu'elle attend, et le risque
/** Une ligne par métier : postes ouverts, habitants en âge de travailler, réserve sans poste, manque. `risk` : part des sans-travail avant les premiers départs. */
export function jobsView(S) {
  const F = S.flow; const rows = JOBS.map((k, i) => { const j = F.jobs[k]; return { k, own: j.own, posts: Math.round(j.posts || 0), used: j.used, miss: Math.max(0, Math.ceil(j.need - j.have - 0.05)), hab: F.hab[i] }; }); return { rows, idle: Math.floor(F.idle) };
}
export { homesOf as roomOf, running as isOpen }; export const WORK = PEOPLE.work; export const worth = (id) => RES[id].price * COZY.gain;
