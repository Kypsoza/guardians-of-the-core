// Trois voies d'une seule case : la rue, l'avenue et la rue piétonne. Convertir ne démolit jamais rien :
// seules les exceptions sont notées dans `roadKinds` (case → type) ; une case absente est une rue.
import { BUILDINGS, N, SITE } from './data.js';
import { key, inside, network, linked, around, wideOf, tallOf, occupancy, roadError, fixedRoad, siteOf, gapOf } from './world.js';

export const KINDS = ['rue', 'avenue', 'pedestrian'];
/** Réglages de départ : `price` par case vraiment améliorée, `near` façades servies, `bus` places par case d'avenue, `min` cases et `crowd` habitants avant le premier bus. */
export const ROADS = { price: { rue: 0, avenue: 20, pedestrian: 0 }, near: 3, bus: 6, min: 6, crowd: 60 };
const NONE = {};
export const kindsOf = (S) => S.roadKinds || NONE;
export const roadKind = (S, k) => kindsOf(S)[k] || 'rue';
const beside = (k) => { const c = k % N; const r = (k - c) / N; return [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].filter(([x, y]) => inside(x, y)).map(([x, y]) => key(x, y)); };

/** Bâtiments dont les marchandises arrivent par camion : ils ont besoin d'une vraie rue, pas d'une rue piétonne. */
const HEAVY = new Set(['extraction', 'vivres', 'industrie', 'energie', 'pays', 'transport']);
export const heavy = (b) => { const d = BUILDINGS[b.type]; return HEAVY.has(d.cat) || !!(d.store || d.safe || d.out || d.serv); };

const nets = new WeakMap();
/** Rues ouvertes aux camions : le réseau relié au pont, sans traverser une rue piétonne. */
export function freightNet(S, kinds = kindsOf(S), roads = S.roads) {
  const shut = Object.keys(kinds).filter((k) => kinds[k] === 'pedestrian'); if (!shut.length) return network(roads);
  let by = nets.get(roads); if (!by || by.n !== roads.length) nets.set(roads, by = { n: roads.length, at: new WeakMap() }); const hit = by.at.get(kinds); if (hit) return hit;
  const no = new Set(shut.map(Number)); const net = network(roads.filter((k) => !no.has(k))); by.at.set(kinds, net); return net;
}
/** Réseau qui dessert ce bâtiment. */
export const netFor = (S, b) => (heavy(b) ? freightNet(S) : network(S.roads));
const touches = (net, b) => linked(net, b.c, b.r, wideOf(b), tallOf(b));
const siteBox = (S) => { const s = siteOf(S); return { c: s.c - 1, r: s.r - 1, w: s.size + 2, h: s.size + 2 }; };
/** Le chantier reçoit-il encore ses camions ? */
export function siteLinked(S, net = freightNet(S)) { const b = siteBox(S); for (let r = b.r; r < b.r + b.h; r += 1) for (let c = b.c; c < b.c + b.w; c += 1) if (inside(c, r) && net.has(key(c, r))) return true; return linked(net, b.c, b.r, b.w, b.h); }

/** Pourquoi ces cases ne peuvent pas devenir piétonnes : { why, cells, ids } ou null. */
function shutBy(S, cells, kinds) {
  const pont = cells.filter((k) => fixedRoad(k, S)); if (pont.length) return { why: 'pieton_pont', cells: pont, ids: [] };
  const rails = new Set(S.rails || []); const train = cells.filter((k) => rails.has(k)); if (train.length) return { why: 'pieton_rail', cells: train, ids: [] };
  const was = freightNet(S); const now = freightNet(S, kinds); const cut = S.buildings.filter((b) => heavy(b) && touches(was, b) && !touches(now, b));
  if (cut.length) { const near = new Set(cut.flatMap((b) => around(b.c, b.r, wideOf(b), tallOf(b)).map(([c, r]) => key(c, r)))); const at = cells.filter((k) => near.has(k)); return { why: 'pieton_acces', cells: at.length ? at : cells, ids: cut.map((b) => b.id) }; }
  if (!S.land && siteLinked(S, was) && !siteLinked(S, now)) return { why: 'pieton_chantier', cells, ids: [] }; return null;
}
/** Aperçu d'un tracé dans ce type de voie, sans rien changer. `fresh` : cases de route à créer, `cells` : cases dont le type change. */
export function planRoad(S, list, kind) {
  if (!KINDS.includes(kind)) return { error: 'type' }; const have = new Set(S.roads); const occ = occupancy(S); const at = [...new Set(list.map(([c, r]) => (inside(c, r) ? key(c, r) : -1)))]; const fresh = []; const cells = []; let why = null;
  for (const k of at) {
    if (k < 0) { why ||= 'hors'; continue; } if (have.has(k)) { if (roadKind(S, k) !== kind) cells.push(k); continue; }
    const e = roadError(S, k % N, Math.floor(k / N), occ); if (e) { why ||= e; continue; } fresh.push(k); if (kind !== 'rue') cells.push(k);
  }
  const kinds = { ...kindsOf(S) }; for (const k of cells) if (kind === 'rue') delete kinds[k]; else kinds[k] = kind;
  const cost = cells.length * ROADS.price[kind]; const bad = kind === 'pedestrian' && cells.length ? shutBy({ ...S, roads: fresh.length ? [...S.roads, ...fresh] : S.roads, land: S.land }, cells, kinds) : null;
  const all = at.filter((k) => k >= 0 && (have.has(k) || fresh.includes(k)));
  return { ok: !bad, kind, all, cells, fresh, kinds, cost, blocked: bad, why, same: all.length - cells.length - (kind === 'rue' ? fresh.length : 0), poor: S.credits < cost, served: servedBy(S, all) };
}
/** Bâtiments qui donnent sur ces cases : tous gardent leur entrée. */
function servedBy(S, cells) { const net = new Set(cells); return S.buildings.filter((b) => touches(net, b)).length; }

/** Tronçon touché : jusqu'aux deux carrefours ou extrémités les plus proches. Un carrefour ne désigne que lui-même. `loop` : une boucle sans carrefour, le joueur doit glisser. */
export function segmentAt(S, k) {
  const all = new Set(S.roads); if (!all.has(k)) return { cells: [] }; const ways = (x) => beside(x).filter((n) => all.has(n)); const start = ways(k); if (start.length > 2) return { cells: [k], cross: true };
  const out = [k]; const seen = new Set([k]);
  for (const first of start) { let at = first; const run = []; while (at !== undefined && !seen.has(at)) { const w = ways(at); if (w.length > 2) break; seen.add(at); run.push(at); at = w.find((n) => !seen.has(n)); } if (first === start[0]) out.unshift(...run.reverse()); else out.push(...run); }
  const loop = out.length > 3 && out.every((x) => ways(x).length === 2) && beside(out[0]).includes(out.at(-1)); return loop ? { cells: [k], loop: true } : { cells: out };
}

/** Bus des avenues : le jeu les fait passer seul quand assez de monde habite au bord. Aucun horaire, et personne n'est compté deux fois. */
export function avenueBus(S, live) {
  const kinds = kindsOf(S); const net = network(S.roads); const cells = Object.keys(kinds).filter((k) => kinds[k] === 'avenue' && net.has(+k)).map(Number); if (cells.length < ROADS.min) return { cells: cells.length, crowd: 0, cap: 0, on: false };
  let crowd = 0; const box = bins(cells); for (const b of S.buildings) if (BUILDINGS[b.type].homes && !b.far && !b.ride && nearAny(b, box, ROADS.near)) crowd += live(S, b);
  const on = crowd >= ROADS.crowd; return { cells: cells.length, crowd, cap: on ? Math.min(crowd, cells.length * ROADS.bus) : 0, on };
}
/** Table des cases proches, pour ne pas mesurer chaque maison contre chaque case. */
const bins = (cells) => new Set(cells); const nearAny = (b, set, d) => { for (let r = b.r - d; r < b.r + tallOf(b) + d; r += 1) for (let c = b.c - d; c < b.c + wideOf(b) + d; c += 1) if (inside(c, r) && set.has(key(c, r)) && gapOf(b, c, r, 1, 1) < d) return true; return false; };
/** Ce bâtiment donne-t-il sur une avenue, une rue piétonne ? Un seul avantage, même au coin de plusieurs. */
export const faces = (S, b, kind) => { const kinds = kindsOf(S); return around(b.c, b.r, wideOf(b), tallOf(b)).some(([c, r]) => kinds[key(c, r)] === kind); };
/** Un commerce ou un lieu où l'on entre : il sort sa terrasse sur une rue piétonne. */
export const isShop = (b) => { const d = BUILDINGS[b.type]; return !!(d.shop || d.service?.commerce || (d.fun && !d.shore)); };
/** Un secteur dense donne à son avenue l'allure d'un boulevard : pure apparence. */
export function boulevards(S) {
  const kinds = kindsOf(S); const cells = Object.keys(kinds).filter((k) => kinds[k] === 'avenue').map(Number); const out = new Set(); if (!cells.length) return out; const dense = new Set();
  for (const b of S.buildings) if (b.type === 'tour' || ((b.size || 1) >= 4 && b.type === 'residence') || isShop(b)) for (const [c, r] of around(b.c, b.r, wideOf(b), tallOf(b))) dense.add(key(c, r));
  for (const k of cells) if (dense.has(k)) for (const n of [k, ...beside(k)]) if (kinds[n] === 'avenue') out.add(n); return out;
}
export const cleanKinds = (S) => { const kinds = S.roadKinds; if (!kinds) return; let gone = null; let all = null; for (const k in kinds) { all ||= new Set(S.roads); if (!all.has(+k)) (gone ||= []).push(k); } if (gone) { S.roadKinds = { ...kinds }; for (const k of gone) delete S.roadKinds[k]; } };
export { SITE };
