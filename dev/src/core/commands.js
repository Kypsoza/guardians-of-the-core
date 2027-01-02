// Ordres du joueur. Chacun vérifie, applique puis renvoie { ok } ou { error }. Aucun ne dépend du rendu.
import { unpaste } from './blocks.js';
import { readNovel } from './novel.js';
import * as X from './exports.js';
import * as Ch from './choices.js';
import * as L from './laws.js';
import { festState, FEST } from './mood.js';
import { takePrize } from './games.js';
import { techState, research, dropStudy, switchTech } from './research.js';
export { techState, research, dropStudy, switchTech };
import { moved, slide, freeLevel } from './market.js';
import * as Cy from './cycles.js';
import { natOf, natDone } from './nations.js';
import { BUILDINGS, BUY_FACTOR, RES, RES_KEYS, MODES, MONEY, newTax, SHIP, TECHS, ORDERS, EMPTY, MAX_LEVEL, homeMats, LEVEL_CAP, SCRAP, SIZE, OFF, N, LANDS, LAND_KEYS, PROGRAMS, PROGRAMS_FROM, CHALLENGES, CHALLENGE_PAY, PREP, levelPrice, levelMats, branchOf, programPrice, zonePrice } from './data.js';
import { rng, startRoads, placeError, connection, suggest, network, linked, fixedRoad, roadError, occupancy, footprint, key, zoneOpen, sizeOf, deepOf, wideOf, tallOf, areaOf, fitTurn, gapOf, farms, plotError, shuts, bestPlots, treesAt, woodRich, PLOTS } from './world.js';
import { levelCost, choices, worthOf, GROUP, SPEC_AT } from './levels.js';
import { newGrid, linePrice, LINE, GROUPS } from './power.js';
import { GEN, SHOE } from './relief.js';
import { sectors } from './goals.js';
import { mapOf, byThePort, seedFor, BOONS } from './maps.js';
import * as T from './transit.js';
import * as My from './mayors.js';
import * as Chief from './chiefs.js';
import { compute, has, gasOk, saleGain, roomFor, capFor, tradeOpen, running, def, attach, clone, perksOf } from './economy.js';
import { PROJECTS, PROJECT_KEYS, MISSIONS_FOR_CITIES, CITIES_FOR_END, SITE_KEYS, DECOM_KEYS, ALTS, NEAR, CREW, CREW_MAX, crewPrice } from './chapters.js';
import * as Pol from './politics.js';
import { fire, pickWall as pickWallOf, FILL, repairCost, repairNeed, repairTime, note } from './shots.js';
import { newDecom, sendConvoy, siteFree, parkLeft, STEP_COST, PARK_COST, cleanSoil, robotsOn } from './decom.js';
import * as G from './gaps.js';
import { ten, ROOT_ONLY } from './ten.js';
import * as R from './roads.js';
import { lockSite, tidyPlans, moveSite, sitePrice } from './site.js';
import { siteOf } from './world.js';
import { living, settleGroves } from './forest.js';
import { unclear } from './clear.js';
import { settleHaul } from './depots.js';
import * as Civ from './civil.js';
import * as D from './dense.js';
export { moveSite, planBuilding, planCellsOf, movePlan, dropPlan, erasePlan } from './site.js';
export { protect } from './forest.js';
import { prepDone, startPrep as getReady, drill, train as teach, paceFor } from './crews.js';

const err = (error, data) => ({ error, ...data });
const zero = () => Object.fromEntries(RES_KEYS.map((r) => [r, 0]));
const uid = () => (globalThis.crypto?.randomUUID?.() || `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`);

/** Une campagne commence sur un terrain vague : une route, de l'argent, ni matière ni chantier. `village` ajoute une petite ville, pour les pays, les essais et le bac à sable. */
/** Graine complète d'une partie à carte ouverte, avec relief ; en Provence, le fer à cheval. L'aperçu et la partie passent tous deux par ici. */
export const openSeed = (seed) => (seed < GEN ? seed + (mapOf(seed) === 'provence' ? SHOE : GEN) : seed);
export function newGame({ village = false, mode = 'normal', map = 'provence', boon = '', seed = seedFor(map), slot = 'campagne', id = uid(), open = false } = {}) {
  if (open) seed = openSeed(seed);
  const S = {
    v: 2, yard: 1, types: 1, regions: 1, smoke: 1, life: 1, gaps: 1, seven: 1, id, slot, seed, mode, time: 0, credits: MODES[mode].start + (village ? 0 : EMPTY.credits), pr: 0, advance: 0, redress: 0, stage: 0, site: {}, feedSite: true,
    stock: { ...zero(), pierre: village ? 20 : 0, bois: village ? 10 : 0, repas: village ? 40 : 0 }, reserve: Object.fromEntries(RES_KEYS.map((r) => [r, RES[r].reserve])), autosell: {},
    buildings: [], nextId: 1, roads: startRoads(village), sat: { repas: 1, commerce: 1, eau: 1, courant: 1, mobilier: 1, dechets: 1, entretien: 1, vetements: 1, electronique: 1, sante: 1, savoirs: 1 }, relief: 0, gv: 2, occ: 1, hunger: 0, restore: 0, promo: 0,
    techs: [], seenTech: [], orders: [], ordersDone: 0, orderSeq: 0, priority: 'equilibre', speed: 1, goal: 0, flags: {}, made: {}, hist: [], wide: N, zones: [], partners: {}, lands: {}, prog: {}, chal: {}, held: 0, event: null, done: [], sites: {}, ways: {}, project: null, hold: 0, crew: {}, tax: newTax(), lots: [], each: true, grid: newGrid(), order: [...GROUPS], charge: 0, autobuy: {}, ships: [], merchant: null, mis: {}, rails: [], trams: [],
  };
  readNovel(S); // une ville neuve apprend les règles d'aujourd'hui : rien à rattraper

  ten(S, { terrain: open ? (S.seed >= SHOE ? 3 : 2) : 1, trade: open ? 2 : 1 });
  if (BOONS[boon]) { S.boon = boon; S.credits += BOONS[boon].cash || 0; }
  if (!village) { S.flags.vide = true; S.prep = 0; refreshOrders(S); S.flow = compute(S); return S; }
  const put = (type, c, r) => { const b = make(S, type, c, r); S.buildings.push(b); return b; };
  for (const [type, c, r] of [['mairie', 12, 16], ['residence', 9, 16], ['residence', 9, 18], ['residence', 12, 19], ['marche', 15, 16]]) put(type, OFF + c, OFF + r);
  const q = suggest(S, 'carriere', OFF + 8, OFF + 6); S.roads.push(...connection(S, q.c, q.r, undefined, ...areaOf(S, 'carriere'))); put('carriere', q.c, q.r); relink(S); S.lots = lotsOf(S);
  refreshOrders(S); S.flow = compute(S);
  return S;
}
/** Cases sous les maisons actuelles : le quartier d'une ville déjà bâtie. */
export const lotsOf = (S) => S.buildings.filter((b) => b.type === 'residence').flatMap((b) => footprint(b.c, b.r, wideOf(b), tallOf(b)).map(([c, r]) => key(c, r)));
/** Tailles au choix (parc, entrepôt) : ce que vaut chacune par rapport au modèle ordinaire. Prix, charges et effet suivent. */
export const sizesOf = (type) => (BUILDINGS[type].sizes ? Object.keys(BUILDINGS[type].sizes).map(Number) : []);
export const scaleOf = (type, size = 0) => BUILDINGS[type].sizes?.[size || sizeOf(type)] || 1;
export const priceOf = (type, size = 0) => { const d = BUILDINGS[type]; const k = scaleOf(type, size); return k === 1 ? { cost: d.cost, mats: d.mats } : { cost: Math.round((d.cost * k) / 5) * 5, mats: Object.fromEntries(Object.entries(d.mats || {}).map(([r, q]) => [r, Math.max(1, Math.round(q * k))])) }; };
export function make(S, type, c, r, turn = null, size = 0) { const b = { id: S.nextId++, type, c, r, lvl: 1 }; const [w, h] = areaOf(S, type, 0, turn, size); if (w !== SIZE || h !== SIZE) b.w = w; if (h !== w) b.h = h; const k = scaleOf(type, size); if (k !== 1) b.k = k; if (BUILDINGS[type].plots) b.plots = []; if (type === 'scierie') b.trees = 0; if (BUILDINGS[type].homes) b.act = 1; return b; }
/** Met à jour l'accès de chaque bâtiment : sans route reliée au chantier, il attend. */
export function relink(S) { const net = network(S.roads); R.cleanKinds(S); R.cleanWorks(S); for (const b of S.buildings) if (linked(R.heavy(b) ? R.freightNet(S) : net, b.c, b.r, wideOf(b), tallOf(b))) delete b.far; else b.far = true; if (!S.land && S.sitePlacement) { if (R.siteLinked(S)) delete S.siteFar; else S.siteFar = true; } settleNear(S); settleWood(S); settleHaul(S); tidyPlans(S); Civ.tidyQuarters(S); D.tidyHeights(S); T.trimTrams(S); T.settleLines(S); }
/** Voisins utiles d'une usine : même chaîne (l'un fournit l'autre), assez près, deux au plus. */
export function nearBy(S, b) {
  const d = def(b); if (!d.out || d.partner) return []; const mine = Object.keys(d.out); const wants = Object.keys(d.in || {});
  return S.buildings.filter((x) => { if (x === b || x.id === b.id || x.far) return false; const e = def(x); if (!e.out) return false; if (b.was?.near?.includes(x.id) || x.was?.near?.includes(b.id)) return true; const gap = gapOf(x, b.c, b.r, wideOf(b), tallOf(b)); return gap <= NEAR.reach && (Object.keys(e.in || {}).some((r) => mine.includes(r)) || Object.keys(e.out).some((r) => wants.includes(r))); });
}
export function settleNear(S) { for (const b of S.buildings) { const n = def(b).out ? Math.min(NEAR.max, nearBy(S, b).length) : 0; if (n) b.near = n; else delete b.near; } }
/** Bois à portée de chaque cabane, recompté quand la carte change. */
function settleWood(S) { if (living(S)) return settleGroves(S); let occ = null; for (const b of S.buildings) if (b.trees != null) b.trees = Math.round(woodRich(treesAt(S, b.c, b.r, b.id, occ ??= occupancy(S))) * 100) / 100; }
export const find = (S, id) => S.buildings.find((b) => b.id === id);

export function canPay(S, credits, mats = {}) {
  if (S.credits < credits) return err('credits', { lack: Math.ceil(credits - S.credits) });
  for (const [r, q] of Object.entries(mats)) if (S.stock[r] < q - 1e-6) return err('matiere', { res: r, lack: Math.ceil(q - S.stock[r]), need: q, top: Math.floor(capFor(S, r)) });
  return { ok: true };
}
// --- Comptoir : achat automatique sous un seuil, marchands de passage, navires
export function setAutobuy(S, r, n) { if (n > 0 && !tradeOpen(S)) return err('comptoir'); if (n > 0 && r === 'gaz' && !gasOk(S)) return err('cuve'); S.autobuy ||= {}; if (n > 0) S.autobuy[r] = Math.min(200, n); else delete S.autobuy[r]; S.flow = compute(S); return { ok: true }; }
/** Offre d'un marchand : `sell` = le joueur vend, `buy` = le joueur achète. */
export function deal(S, i) {
  if (!tradeOpen(S)) return err('comptoir'); const o = S.merchant?.offers[i]; if (!o || o.done || S.time > S.merchant.end) return err('type');
  // Pas encore tout en stock : la vente devient une commande, livrée au fil de la production.
  if (o.k === 'sell') { if (S.stock[o.res] < o.qty) { S.orders.unshift({ id: `m${S.shopCount}-${i}`, res: o.res, qty: o.qty, got: 0, credits: o.credits, on: true }); o.done = true; S.flow = compute(S); return { ok: true, o, later: true }; } S.stock[o.res] -= o.qty; S.credits += o.credits; }
  else { if (S.credits < o.credits) return err('credits', { lack: Math.ceil(o.credits - S.credits) }); if (o.qty > roomFor(S, o.res)) return err('plein'); S.credits -= o.credits; S.stock[o.res] += o.qty; }
  o.done = true; S.flow = compute(S); return { ok: true, o };
}
export const shipPrice = (S) => Math.round((SHIP.cost * SHIP.more ** S.ships.length) / 100) * 100;
export function buyShip(S) { if (!tradeOpen(S)) return err('comptoir'); if (S.stage < SHIP.from || S.ships.length >= SHIP.max) return err('plus_tard'); const can = canPay(S, shipPrice(S)); if (can.error) return can; S.credits -= shipPrice(S); S.ships.push({ res: '' }); S.flow = compute(S); return { ok: true }; }
export function loadShip(S, i, res) { if (!S.ships[i]) return err('type'); S.ships[i].res = res && RES[res]?.sale ? res : ''; S.flow = compute(S); return { ok: true }; }
export function sellShip(S, i) { if (!S.ships[i]) return err('type'); S.ships.splice(i, 1); const back = Math.round(shipPrice(S) * SCRAP); S.credits += back; S.flow = compute(S); return { ok: true, back }; }
const pay = (S, credits, mats = {}) => { S.credits -= credits; for (const [r, q] of Object.entries(mats)) { S.stock[r] = Math.max(0, S.stock[r] - q); if (S.aside) delete S.aside[r]; } };
/** Garde une matière pour une amélioration : le chantier, les usines et les ventes n'y touchent plus tant qu'elle n'est pas dépensée. */
export function setAside(S, r, q) { S.aside ||= {}; if (q > 0) S.aside[r] = Math.max(S.aside[r] || 0, q); else delete S.aside[r]; S.flow = compute(S); return { ok: true }; }

/** Déplace ITER après le terrassement : tout ce qui est bâti et livré suit, contre de l'argent et des matériaux. Rien n'est pris si la place ne convient pas. */
export function relocateSite(S, c, r) {
  const price = sitePrice(S); if (!price) return err('site_fixe'); const o = siteOf(S); if (o.c === c && o.r === r) return err('site_ici'); const can = canPay(S, price.cost, price.mats); if (can.error) return can;
  const done = moveSite(S, c, r, true); if (done.error) return done; pay(S, price.cost, price.mats); relink(S); S.flow = compute(S); return { ok: true, price };
}
/** Ce qui manque pour lancer la suite de la préparation du chantier : { ok } ou la raison. */
export function canPrep(S) { const p = PREP[S.prep]; if (!p || S.paid) return err('type'); if (S.prep && S.siteFar) return err('site_route'); const pop = S.flow?.pop || 0; return pop < (p.pop || 0) ? err('habitants', { lack: p.pop - pop }) : canPay(S, p.cost); }
/** Achète le terrain, ou lance le travail suivant : ses matériaux sont ensuite livrés comme pour une étape. */
export function startPrep(S) { const can = canPrep(S); if (can.error) return can; const { id, cost } = PREP[S.prep]; S.credits -= cost; S.site = {}; S.feedSite = true; if (S.prep === 1) lockSite(S); if (S.prep) S.paid = true; else S.prep = 1; S.flow = compute(S); return { ok: true, id }; }

export function build(S, type, c, r, turn = null, size = 0) {
  const d = BUILDINGS[type]; if (!d || d.fixed || (d.land && d.land !== S.land)) return err('type'); if (!available(S, type)) return err('plus_tard'); if (d.unique && S.buildings.some((b) => b.type === type)) return err('unique'); if (d.max && S.buildings.filter((b) => b.type === type).length >= d.max) return err('plein_type', { n: d.max });
  const side = fitTurn(S, type, c, r, turn, size); const p = placeError(S, type, c, r, 0, undefined, areaOf(S, type, 0, side, size)); if (p) return err('place', { why: p });
  const { cost, mats } = priceOf(type, size); const can = canPay(S, cost, mats); if (can.error) return can;
  pay(S, cost, mats);
  const b = make(S, type, c, r, side, size); if (d.expo) b.raw = 1; S.buildings.push(b); if (d.drill) bore(S, b); relink(S);
  S.undo = { id: b.id }; S.flow = compute(S);
  return { ok: true, b };
}
/** Annule la dernière pose : remboursement intégral, tant qu'aucune autre action ne l'a suivie. */
/** Relève un bâtiment démoli : on rend les matériaux récupérés, et la place doit être restée libre. */
function unraze(S) {
  const u = S.undo.razed; const b = u.b; const occ = occupancy(S); const roads = new Set(S.roads);
  if (footprint(b.c, b.r, wideOf(b), tallOf(b)).some(([x, y]) => occ.has(key(x, y)) || roads.has(key(x, y)))) return err('place', { why: 'occupe' });
  if (S.credits < u.cash) return err('credits', { lack: Math.ceil(u.cash - S.credits) });
  S.credits -= u.cash; S.buildings.splice(Math.min(u.at, S.buildings.length), 0, b); if (b.type === 'residence') { S.lots = u.lots; S.kinds = u.kinds; } S.undo = null; relink(S); S.flow = compute(S);
  return { ok: true };
}
export function undo(S) {
  if (S.undo?.cleared) return unclear(S);
  if (S.undo?.razed) return unraze(S);
  if (S.undo?.block) return unpaste(S);
  if (S.undo?.line) { const u = S.undo; S.rails = u.rails; S.trams = u.trams; S.credits = Math.max(0, S.credits + u.cash); S.undo = null; relink(S); S.flow = compute(S); return { ok: true }; }
  if (S.undo?.shops) { const u = S.undo; S.commercialLots = u.shops; S.lots = u.homes; S.kinds = u.kinds; S.undo = null; return { ok: true }; }
  const u = S.undo; if (u?.lots) { S.lots = u.lots; if (u.tos) { S.kinds = u.kinds; for (const [id, to] of u.tos) { const b = find(S, id); if (b) { if (to && to !== b.lvl) b.to = to; else delete b.to; } } } if (u.roads) { S.roads = u.roads; relink(S); S.flow = compute(S); } S.undo = null; return { ok: true }; } if (u?.roads) { S.roads = u.roads; if (u.roadKinds) S.roadKinds = u.roadKinds; if (u.structures) S.structures = u.structures; S.credits += u.paid || 0; S.undo = null; relink(S); S.flow = compute(S); return { ok: true }; }
  if (u?.plots) { const f = find(S, u.farm); if (f) { f.plots = u.plots; relink(S); S.flow = compute(S); } S.undo = null; return { ok: !!f }; }
  const b = u && find(S, u.id); if (!b || b.lvl > 1) return err('rien');
  const d = priceOf(b.type, BUILDINGS[b.type].sizes ? wideOf(b) : 0); S.credits += d.cost; for (const [r, q] of Object.entries(d.mats || {})) S.stock[r] += q;
  S.buildings.splice(S.buildings.indexOf(b), 1); S.undo = null; relink(S); S.flow = compute(S);
  return { ok: true };
}
/** Trace (on) ou efface des cases de route. Un bâtiment privé de route attend, sans rien perdre. */
export function editRoads(S, cells, on = true, keepUndo = false) {
  const before = S.roads; const kinds = S.roadKinds; const occ = occupancy(S); const set = new Set(before); let n = 0; let why = null;
  for (const [c, r] of cells) {
    const k = key(c, r);
    if (on) { const e = roadError(S, c, r, occ); if (e) why = e; else if (!set.has(k)) { set.add(k); n += 1; } continue; }
    if (!set.has(k)) continue; if (fixedRoad(k, S)) { why = 'fixe'; continue; }
    set.delete(k); n += 1;
  }
  if (!n) return why ? err('place', { why }) : { ok: true, n: 0 };
  S.roads = [...set]; if (!keepUndo) S.undo = { roads: before, roadKinds: kinds, structures: S.structures }; relink(S); S.flow = compute(S); return { ok: true, n };
}
/** Donne un type de voie à tout un tracé d'un seul coup : tout passe, ou rien ne change. Les cases libres deviennent des rues de ce type. */
export function setRoadKind(S, cells, kind) {
  const p = R.planRoad(S, cells, kind); if (p.error) return p; if (p.blocked) return err('place', { why: p.blocked.why, cells: p.blocked.cells, ids: p.blocked.ids }); if (!p.cells.length && !p.fresh.length) return p.why ? err('place', { why: p.why }) : { ok: true, n: 0, cost: 0 };
  if (p.poor) return err('credits', { lack: Math.ceil(p.cost - S.credits) }); S.undo = { roads: S.roads, roadKinds: R.kindsOf(S), structures: S.structures, paid: p.cost }; S.credits -= p.cost; if (p.fresh.length) S.roads = [...S.roads, ...p.fresh]; S.roadKinds = p.kinds; if (Object.keys(p.works).length) S.structures = { ...S.structures, ...p.works }; relink(S); S.flow = compute(S);
  return { ok: true, n: p.cells.length, fresh: p.fresh.length, cost: p.cost };
}
/** Trace (on) ou enlève une voie de train ou de tram. `keepUndo` : suite du même geste. */
export function editLine(S, k, cells, on = true, keepUndo = false) {
  const was = { line: true, rails: S.rails || [], trams: S.trams || [], cash: 0 }; const r = T.editLine(S, k, cells, on); if (r.error || !r.n) return r;
  if (!keepUndo || !S.undo?.line) S.undo = was; S.undo.cash -= r.cash; relink(S); S.flow = compute(S); return r;
}
// --- Maires voisins et directeurs
const settled = (S, r) => { if (r.ok) S.flow = compute(S); return r; };
export const talk = (S, k, tone) => settled(S, My.talk(S, k, tone));
export const giveGift = (S, k) => settled(S, My.gift(S, k));
export const askMayor = (S, k, what, a) => settled(S, My.request(S, k, what, a, dice(S)));
export const rescue = (S) => settled(S, My.rescue(S));
export const setCourse = (S, k) => settled(S, Pol.setCourse(S, k));
export const answerPlea = (S, yes) => settled(S, Pol.answerPlea(S, yes));
export const findCat = (S) => settled(S, Ch.findCat(S));
export const pickWall = (S, k) => settled(S, pickWallOf(S, k));
export const signPact = (S, k) => settled(S, My.sign(S, k));
export const takeRace = (S, yes) => settled(S, My.accept(S, yes));
export const hireChief = (S, k) => settled(S, Chief.hireChief(S, k));
export const setBudget = (S, k, n) => settled(S, Chief.setBudget(S, k, n));
/** Raccorde un bâtiment au plus court, et sème les champs d'une ferme. Réservé au joueur automatique et aux essais. */
export function pave(S, b) { const p = connection(S, b.c, b.r, undefined, wideOf(b), tallOf(b)); if (p?.length) { S.roads = [...S.roads, ...p]; relink(S); } if (farms(b)) b.plots = bestPlots(S, b); if (p?.length || b.plots) S.flow = compute(S); return b; }
/** Sème (on) ou laisse en friche des cases autour d'une ferme. Gratuit. Une case isolée de sa ferme retourne à l'herbe. */
export function editPlots(S, id, cells, on = true, keepUndo = false) {
  const b = find(S, id); if (!b || !farms(b)) return err('type'); const before = b.plots || []; const set = new Set(before); const occ = occupancy(S); let n = 0; let why = null;
  for (const [c, r] of cells) { const k = key(c, r); if (!on) { if (set.delete(k)) n += 1; continue; } if (set.has(k)) continue; if (set.size >= PLOTS.max) { why ||= 'champ_plein'; break; } const e = plotError(S, b, c, r, occ, set); if (e) { why ||= e; continue; } occ.set(k, b.id); if (shuts(S, b, occ)) { occ.delete(k); why ||= 'champ_passage'; continue; } set.add(k); n += 1; }
  if (!n) return why ? err('place', { why }) : { ok: true, n: 0 };
  if (!on) { const net = new Set(); const ring = new Set(); for (let i = 0; i < wideOf(b); i += 1) for (const [x, y] of [[b.c + i, b.r - 1], [b.c + i, b.r + tallOf(b)]]) ring.add(key(x, y)); for (let i = 0; i < tallOf(b); i += 1) for (const [x, y] of [[b.c - 1, b.r + i], [b.c + wideOf(b), b.r + i]]) ring.add(key(x, y)); const q = [...ring].filter((k) => set.has(k)); while (q.length) { const k = q.pop(); if (net.has(k)) continue; net.add(k); for (const m of [k - 1, k + 1, k - N, k + N]) if (set.has(m) && !net.has(m)) q.push(m); } for (const k of set) if (!net.has(k)) set.delete(k); }
  b.plots = [...set]; if (!keepUndo) S.undo = { farm: id, plots: before }; relink(S); S.flow = compute(S); return { ok: true, n, why };
}
export function move(S, id, c, r, turn = null) {
  const b = find(S, id); if (!b || def(b).fixed) return err('type'); const plots = b.plots; delete b.plots; const side = turn ?? (tallOf(b) > wideOf(b) ? 1 : 0); const box = areaOf(S, b.type, id, side);
  const p = placeError(S, b.type, c, r, id, undefined, box); if (p) { if (plots) b.plots = plots; return err('place', { why: p }); }
  unlot(S, b, [c, r]); const dc = c - b.c; const dr = r - b.r; b.c = c; b.r = r; if (box[0] !== box[1]) { [b.w, b.h] = box; } delete b.ground; delete b.was;
  if (plots) { b.plots = []; const occ = occupancy(S); const set = new Set(); let left = plots.map((k) => [(k % N) + dc, Math.floor(k / N) + dr]); for (let more = true; more;) { more = false; left = left.filter(([x, y]) => { if (plotError(S, b, x, y, occ, set)) return true; set.add(key(x, y)); more = true; return false; }); } b.plots = [...set]; } // les champs suivent la ferme, là où le sol le permet
  relink(S); S.undo = null; S.flow = compute(S);
  return { ok: true, b };
}
/** La parcelle d'une maison que l'on démolit ou déplace se libère : sinon une autre maison y reviendrait aussitôt. */
function unlot(S, b, to = null) { if (b.type !== 'residence') return; const old = new Set(footprint(b.c, b.r, wideOf(b), tallOf(b)).map(([x, y]) => key(x, y))); if (!S.lots.some((k) => old.has(k))) return; const lots = new Set(S.lots.filter((k) => !old.has(k))); const kinds = { ...S.kinds }; for (const k of old) delete kinds[k]; if (to) for (const [x, y] of footprint(...to, wideOf(b), tallOf(b))) { const k = key(x, y); lots.add(k); if ((b.to || b.lvl) > 1) kinds[k] = b.to || b.lvl; else delete kinds[k]; } S.kinds = kinds; S.lots = [...lots]; }
export function demolish(S, id) {
  const b = find(S, id); if (!b || def(b).fixed) return err('type'); const was = { b: structuredClone(b), at: S.buildings.indexOf(b), cash: scrapOf(b), lots: S.lots, kinds: S.kinds }; unlot(S, b);
  S.credits += was.cash; S.buildings.splice(was.at, 1); S.undo = { razed: was }; relink(S); S.flow = compute(S);
  return { ok: true };
}
/** Un bâtiment apparaît dans le menu quand l'étape du chantier qui le demande est finie. */
export const available = (S, type) => { const d = BUILDINGS[type]; if ((d.auto && S.slot !== 'libre' && S.slot !== 'test') || ((d.auto || d.civil || d.team) && S.land)) return false; if (byThePort(S)) { if (type === 'comptoir') return false; if (type === 'port') return true; } if (S.land && d.cat === 'transport') return false; if (d.nation) return S.land === d.land && !!(natOf(S) || natDone(S.root, S.land)); if (d.decom) return S.slot === 'libre' || (!!S.decom || S.done.includes('derniere')) && !S.land && !siteFree(S); if (d.item) return !S.land && (S.slot === 'libre' || !!S.items?.includes(d.item)); if (d.expo) return !S.land && (S.slot === 'libre' || X.expoLeft(S) > 0 || S.buildings.some((b) => b.type === type)); if (d.sea && mapOf(S.seed) !== 'ile') return false; if (d.start) { const s = S.starts?.[d.start]; return !!s?.on && (s.stake > 0 || s.own); } if ((d.tech && !has(S, d.tech)) || S.stage < (d.from || 0) || (d.after && S.slot !== 'libre' && !S.done.includes(d.after))) return false; return !d.monument || (!S.land && (d.monument === 'france' || !!S.partners[d.monument])); };
export const levelOf = (b) => b.lvl;
export const scrapOf = (b) => { let n = def(b).cost * (b.k || 1); for (let l = 2; l <= levelOf(b); l += 1) n += levelCost(b.type, l).cost * (b.k || 1); return Math.round(n * SCRAP); };
export const upgradePrice = (b) => Math.round((levelCost(b.type, levelOf(b) + 1).cost * (b.k || 1)) / 5) * 5;
export const upgradeMats = (b) => { const { mats } = levelCost(b.type, levelOf(b) + 1); return b.k ? Object.fromEntries(Object.entries(mats).map(([r, q]) => [r, Math.max(1, Math.round(q * b.k))])) : mats; };
/** Recherche à faire pour viser ce niveau, ou null. */
export function techFor(S, type, next) { const br = branchOf(type); let n = 0; while (n < 3 && has(S, `${br}${n + 1}`)) n += 1; return next > LEVEL_CAP[n] ? `${br}${n + 1}` : null; }
export function canUpgrade(S, b) {
  if (def(b).fixed || def(b).homes) return err('type'); if (def(b).unique) return err('max'); const next = levelOf(b) + 1; if (next > MAX_LEVEL) return err('max');
  const t = techFor(S, b.type, next); if (t) return err('recherche', { tech: t });
  return canPay(S, upgradePrice(b), upgradeMats(b));
}
const raise = (b) => { b.lvl += 1; };
export function upgrade(S, id) { const b = find(S, id); const can = canUpgrade(S, b); if (can.error) return can; pay(S, upgradePrice(b), upgradeMats(b)); raise(b); S.undo = null; S.flow = compute(S); return { ok: true, b }; }
/** Tous les bâtiments d'un type montent d'un niveau, un quart plus cher. Il faut la recherche, et de quoi tout payer. */
export function groupPlan(S, type) {
  const list = S.buildings.filter((b) => b.type === type && !['max', 'type', 'recherche'].includes(canUpgrade(S, b).error)); let cost = 0; const mats = {};
  for (const b of list) { cost += upgradePrice(b) * GROUP; for (const [r, q] of Object.entries(upgradeMats(b))) mats[r] = Math.ceil((mats[r] || 0) + q * GROUP); } cost = Math.round(cost / 5) * 5; return { list, cost, mats };
}
export function canUpgradeAll(S, type) { if (!has(S, GROUP_TECH)) return err('recherche', { tech: GROUP_TECH }); const p = groupPlan(S, type); return p.list.length < 2 ? err('max') : { ...canPay(S, p.cost, p.mats), plan: p }; }
export const GROUP_TECH = 'aut2';
export function upgradeAll(S, type) { const can = canUpgradeAll(S, type); if (can.error) return can; const { list, cost, mats } = can.plan; pay(S, cost, mats); list.forEach(raise); S.undo = null; S.flow = compute(S); return { ok: true, n: list.length }; }
// --- Spécialités
/** Prix pour changer d'avis : le premier choix est offert. */
export const respecPrice = (b) => Math.round((worthOf(b.type) * 0.4) / 10) * 10;
export function setSpec(S, id, at, k) {
  const b = find(S, id); if (!b || !SPEC_AT.includes(+at) || b.lvl < at || !choices(b.type, +at)?.includes(k)) return err('type'); const was = b.spec?.[at]; if (was === k) return { ok: true, b };
  if (was) { const can = canPay(S, respecPrice(b)); if (can.error) return can; S.credits -= respecPrice(b); } b.spec = { ...b.spec, [at]: k }; S.undo = null; S.flow = compute(S); return { ok: true, b };
}
export const forecastSpec = (S, id, at, k) => forecast(S, (T) => { const b = find(T, id); b.spec = { ...b.spec, [at]: k }; return id; });
// --- Courant
export function setGrid(S, k, on) { S.grid ??= newGrid(); if (k !== 'buy' && k !== 'sell') return err('type'); S.grid[k] = !!on; S.flow = compute(S); return { ok: true }; }
export function growLine(S) { S.grid ??= newGrid(); if (S.grid.lvl >= LINE.max) return err('max'); const can = canPay(S, linePrice(S)); if (can.error) return can; S.credits -= linePrice(S); S.grid.lvl += 1; S.flow = compute(S); return { ok: true }; }
/** Fait passer un groupe devant le précédent dans l'ordre de service. */
export function serveFirst(S, g) { const o = [...(S.order || GROUPS)]; const i = o.indexOf(g); if (i < 1) return err('type'); [o[i - 1], o[i]] = [o[i], o[i - 1]]; S.order = o; S.flow = compute(S); return { ok: true }; }
/** Une centrale d'avant la 0.6.6 choisit ce qu'elle brûle. Une réserve de départ est offerte. */
export const OLD_FUELS = { centrale: 'charbon', biomasse: 'bois', gaz: 'gaz' };
export function chooseFuel(S, id, type) { const b = find(S, id); const r = OLD_FUELS[type]; if (!b?.old || !r) return err('type'); b.type = type; delete b.old; delete b.free; delete b.spec; S.stock[r] += Math.max(0, Math.min(60, roomFor(S, r))); S.undo = null; relink(S); S.flow = compute(S); return { ok: true, b }; }
export const REPAIR = { cost: 1500, mats: { pieces: 5 } };
export function repair(S, id) { const b = find(S, id); if (!b?.trip) return err('type'); const can = canPay(S, REPAIR.cost, REPAIR.mats); if (can.error) return can; pay(S, REPAIR.cost, REPAIR.mats); delete b.trip; b.hp = 1; S.flow = compute(S); return { ok: true, b }; }
export function setPaused(S, id, on) { const b = find(S, id); b.paused = !!on; if (!on) b.susp = false; settleHaul(S); if (b.trees != null && living(S)) settleGroves(S); T.settleLines(S); S.flow = compute(S); return { ok: true }; }
/** Agrandir une maison à la main : on dépense les matériaux tout de suite. */
export function canEnlarge(S, b) { const mats = homeMats(S, (b.size || 1) + 1); return !mats || b.type !== 'residence' ? err('max') : (b.size || 1) >= D.capOf(S, b) ? err('hauteur') : canPay(S, 0, mats); }
export function enlarge(S, id) { const b = find(S, id); const can = canEnlarge(S, b); if (can.error) return can; b.size = (b.size || 1) + 1; delete b.room; pay(S, 0, homeMats(S, b.size)); S.flow = compute(S); return { ok: true, b }; }
// --- Vie des quartiers : hauteur, souhaits, rue commerçante, équipe et réalisations municipales
export const depanne = (S, r) => settled(S, My.depanne(S, r));
export const setHeight = (S, at, v) => settled(S, D.setHeight(S, at, v)); export const riseMats = (S, on) => D.riseMats(S, on);
export const follow = (S, at, id, on) => settled(S, Civ.follow(S, at, id, on)); export const renameQuarter = (S, at, n) => Civ.rename(S, at, n);
export const editShops = (S, cells, on) => settled(S, Civ.editShops(S, cells, on)); export const setTeam = (S, id, n) => settled(S, Civ.setTeam(S, id, n)); export const inaugurate = (S, id) => settled(S, Civ.inaugurate(S, id, Ch.unit(S)));
export function setHold(S, id, on) { find(S, id).hold = !!on; return { ok: true }; }

export function sell(S, r, q) { if (RES[r].danger) return err('danger'); if (!tradeOpen(S)) return err('comptoir'); const x = Math.min(q, Math.floor(S.stock[r])); if (x <= 0) return err('stock'); S.stock[r] -= x; const gain = x * saleGain(S, r) * slide(S, r, x); S.credits += gain; moved(S, r, x); return { ok: true, q: x, gain }; }
export function buy(S, r, q) { if (RES[r].danger) return err('danger'); if (RES[r].nation || natOf(S)) return err('sur_place'); if (r === 'gaz' && !gasOk(S)) return err('cuve');
  if (!tradeOpen(S)) return err('comptoir'); const x = Math.min(q, Math.floor(roomFor(S, r))); if (x <= 0) return err('entrepot');
  const cost = x * RES[r].price * BUY_FACTOR * slide(S, r, -x); if (S.credits < cost) return err('credits', { lack: Math.ceil(cost - S.credits) });
  S.credits -= cost; S.stock[r] += x; moved(S, r, -x); return { ok: true, q: x, cost };
}
/** Grands contrats : il faut un comptoir pour expédier. */
export function startDeal(S, k) { if (!tradeOpen(S)) return err('comptoir'); const r = X.startDeal(S, k); if (r.ok) S.flow = compute(S); return r; }
export function dropDeal(S, k) { const r = X.dropDeal(S, k); if (r.ok) S.flow = compute(S); return r; }
/** Fixe le prix d'un produit pour une heure. */
export function fixPrice(S, r) { if (!tradeOpen(S)) return err('comptoir'); const x = Cy.fixPrice(S, r, freeLevel(S, r)); if (x.ok) S.flow = compute(S); return x; }
/** Forage : la chaleur n'est pas toujours là où l'on creuse. Chaque essai raté apprend quelque chose, et le suivant coûte moitié moins. */
export const drillOdds = (S) => Math.min(0.95, BUILDINGS.geothermie.drill + 0.15 * (S.bores || 0));
export const drillPrice = (b) => Math.round((BUILDINGS[b.type].cost * 0.4) / 10) * 10;
function bore(S, b) { if (dice(S)() < drillOdds(S)) { delete b.dry; S.bores = 0; } else { b.dry = true; S.bores = (S.bores || 0) + 1; } }
export function drillAgain(S, id) { const b = find(S, id); if (!b?.dry) return err('type'); const can = canPay(S, drillPrice(b)); if (can.error) return can; S.credits -= drillPrice(b); bore(S, b); S.undo = null; S.flow = compute(S); return { ok: true, b, dry: !!b.dry }; }
/** Chantier d'un monument d'exposition : trois livraisons, chacune suivie de quelques minutes de travaux. */
export const expoNeed = (b) => (b.raw && !b.work ? BUILDINGS[b.type].parts[b.raw - 1] : null);
export function feedExpo(S, id) { const b = find(S, id); const need = b && expoNeed(b); if (!need) return err('type'); const can = canPay(S, 0, need); if (can.error) return can; pay(S, 0, need); b.work = S.time + BUILDINGS[b.type].time; S.undo = null; S.flow = compute(S); return { ok: true, b }; }
/** Une réponse à un imprévu, une fête, une loi : le hasard suit la graine de la partie. */
export const dice = (S) => () => { S.dice = (S.dice || 0) + 1; return rng(S.seed + 7919 * S.dice)(); };
export function reply(S, n) { const r = Ch.answer(S, n, dice(S)); if (r.ok) S.flow = compute(S); return r; }
/** Façon de bâtir l'étape, spécialité d'un quartier, aide à un habitant, nettoyage du sol. */
const then = (S, r) => { if (r.ok) S.flow = compute(S); return r; };
export const pickWay = (S, w) => then(S, G.pickWay(S, w));
export const setHood = (S, at, kind) => then(S, G.setHood(S, at, kind));
export const helpFolk = (S, k, gift) => then(S, G.helpFolk(S, k, Ch.unit(S), gift));
export const soil = (S, how) => then(S, cleanSoil(S, how));
export function feast(S) { const f = festState(S); if (!f.ok) return err(f.why); S.stock.repas -= f.meals; S.credits -= f.cost; S.fest = S.time + FEST.every; Ch.boost(S, 'fete', { joie: 12, foyers: 0.15 }, FEST.length / 60); S.flow = compute(S); return { ok: true, ...f }; }
export function pass(S, k, force) { const r = L.vote(S, k, force); if (r.ok) S.flow = compute(S); return r; }
export function unpass(S, k) { const r = L.repeal(S, k); if (r.ok) S.flow = compute(S); return r; }
export function prize(S, k, stars, kind) { const r = takePrize(S, k, stars, kind); if (r.ok) S.flow = compute(S); return r; }
export function setReserve(S, r, q) { S.reserve[r] = Math.max(0, Math.min(200, q)); S.flow = compute(S); return { ok: true }; }
export function setAutosell(S, r, on) { if (on && !tradeOpen(S)) return err('comptoir'); if (on) S.autosell[r] = true; else delete S.autosell[r]; S.flow = compute(S); return { ok: true }; }
export function setPriority(S, p) { S.priority = p; S.flow = compute(S); return { ok: true }; }
export function setMode(S, mode) { S.mode = mode; S.flow = compute(S); return { ok: true }; }

/** Trois propositions permanentes, tirées parmi les biens que la ville sait déjà produire. */
export function refreshOrders(S) {
  if (S.land) return; const can = ORDERS.filter((o) => S.buildings.some((b) => def(b).out?.[o.res]) && !S.orders.some((x) => x.res === o.res));
  while (S.orders.length < 3 && can.length) {
    const R = rng(S.seed + 97 * ++S.orderSeq); const [o] = can.splice(Math.floor(R() * can.length), 1); const k = 1 + Math.min(12, Math.floor(S.ordersDone / 4)) * 0.5;
    S.orders.push({ id: S.orderSeq, res: o.res, qty: Math.round(o.qty * k), credits: Math.round((o.credits * k) / 10) * 10, got: 0, on: false });
  }
}
export function acceptOrder(S, id, on = true) { const o = S.orders.find((x) => x.id === id); if (!o) return err('type'); o.on = on; S.flow = compute(S); return { ok: true }; }

export const redressReady = (S) => !S.land && !S.redress && S.credits < MONEY.redressBelow && (S.flow || compute(S)).net <= MONEY.redressNet;
export function startRedress(S) { if (!redressReady(S)) return err('type'); S.redress = MONEY.redressTime; return { ok: true }; }
/** La banque prête davantage à une ville plus avancée. */
export const loanCap = (S) => MONEY.advanceCap * (1 + S.stage);
export const advanceLeft = (S) => Math.max(0, loanCap(S) - S.advance);
export function takeAdvance(S) { const q = Math.min(MONEY.advanceStep * (1 + S.stage), advanceLeft(S)); if (q < 1) return err('plafond'); S.advance += q; S.credits += q; return { ok: true, q }; }

/** Bilan prévisionnel : simule l'action sur une copie et compare solde, emplois et cadence. */
export function forecast(S, change) {
  const T = clone(S); if (!S.land) T.lands = S.lands; const a = compute(S); T.flow = a; // la qualité des produits, lue dans le bilan précédent, compte aussi
  const id = change(T); const f = compute(T); const b = id && find(T, id);
  return { net: f.net - a.net, after: f.net, base: a, jobs: f.jobs, before: a.jobs, pop: f.popMax - a.popMax, b: b && f.b.get(b.id), flow: f };
}
export const forecastBuild = (S, type, size = 0) => forecast(S, (T) => { const b = make(T, type, 0, 0, null, size); b.id = 'x'; T.buildings.push(b); for (const i of Object.keys(BUILDINGS[type].in || {})) T.stock[i] = Math.max(T.stock[i], 5); return b.id; });
export const forecastUpgrade = (S, id) => forecast(S, (T) => { raise(find(T, id)); return id; });
/** Mode d'une cabane : 'dur' coupe plus vite et abîme la prochaine récolte, sinon la forêt suit. */
export function setCut(S, id, hard) { const b = find(S, id); if (b?.trees == null || !living(S)) return err('type'); if (hard) b.cut = 'dur'; else delete b.cut; settleGroves(S); S.flow = compute(S); return { ok: true }; }
/** Une ancienne ville adopte les distances aux entrepôts, après avoir vu le diagnostic. */
export function setDistances(S, on = true) { S.flags.distances = !!on; settleHaul(S); S.flow = compute(S); return { ok: true }; }
export const forecastPause = (S, id) => forecast(S, (T) => { const b = find(T, id); const on = running(b); b.paused = on; b.susp = false; return id; });

// --- Agrandir la carte
/** `zfree` : zones offertes quand la carte a changé (0.8.1), `zgift` : celles déjà prises, qui ne font pas monter le prix. */
export const nextZonePrice = (S) => (S.zfree > 0 ? 0 : 1) * Math.round(zonePrice(S.zones.length - (S.zgift || 0)) * (S.land ? LANDS[S.land].trait.zone || 1 : 1));
export function buyZone(S, z) { if (!zoneOpen(S, z)) return err('zone'); const can = canPay(S, nextZonePrice(S)); if (can.error) return can; S.credits -= nextZonePrice(S); if (S.zfree > 0) { S.zfree -= 1; S.zgift = (S.zgift || 0) + 1; } S.zones.push(z); S.undo = null; relink(S); S.flow = compute(S); return { ok: true, z }; }

// --- Recherche sans fin
export const programCost = (S, k) => programPrice(S.prog[k] || 0);
export function advanceProgram(S, k) { if (S.stage < PROGRAMS_FROM || !PROGRAMS[k]) return err('type'); const n = programCost(S, k); if (S.pr < n) return err('points', { lack: Math.ceil(n - S.pr) }); S.pr -= n; S.prog[k] = (S.prog[k] || 0) + 1; S.flow = compute(S); return { ok: true }; }

// --- Pays partenaires
export const landState = (S, id) => (S.partners[id] ? 'signe' : S.stage >= LANDS[id].from ? 'pret' : 'plus_tard');
export function sign(S, id) { if (landState(S, id) !== 'pret') return err('type'); const can = canPay(S, LANDS[id].fee); if (can.error) return can; S.credits -= LANDS[id].fee; S.partners[id] = { mode: 'dir', lvl: 1, ...(S.tradeVersion >= 2 ? { fret: true } : {}) }; S.flow = compute(S); return { ok: true }; }
export const directorPrice = (S, id) => levelPrice(LANDS[id].fee * 0.7, S.partners[id].lvl + 1);
export const directorMats = (S, id) => levelMats(S.partners[id].lvl + 1);
export function canRaiseDirector(S, id) { return S.partners[id].lvl >= MAX_LEVEL ? err('max') : canPay(S, directorPrice(S, id), directorMats(S, id)); }
export function raiseDirector(S, id) { const can = canRaiseDirector(S, id); if (can.error) return can; pay(S, directorPrice(S, id), directorMats(S, id)); S.partners[id].lvl += 1; S.flow = compute(S); return { ok: true }; }
export function restPartner(S, id, off) { S.partners[id].off = !!off; S.flow = compute(S); return { ok: true }; }
/** Diriger soi-même : le territoire est créé à la première visite avec un village déjà en marche, puis conservé tel quel. */
export function takeLand(S, id) { const P = S.partners[id]; if (!P || P.fret) return err('type'); S.lands[id] ||= makeLand(S, id); P.mode = 'self'; delete P.off; S.lands[id].flow = compute(S.lands[id]); S.flow = compute(S); return { ok: true, L: S.lands[id] }; }
/** Rendre le territoire : le directeur garde une bonne part de la cadence que tu avais obtenue. */
export function leaveLand(S, id) { const P = S.partners[id]; if (!P || P.mode !== 'self') return err('type'); P.keep = { ...(P.keep || {}) }; for (const [r, q] of Object.entries(P.avg || {})) P.keep[r] = Math.max(P.keep[r] || 0, q); P.mode = 'dir'; S.flow = compute(S); return { ok: true }; }
function makeLand(S, id) {
  const G = newGame({ village: true, mode: S.mode, seed: (S.seed + 1013 * (LAND_KEYS.indexOf(id) + 1)) % 1e9, slot: `pays-${id}`, id: `${S.id}-${id}` });
  const L = { ...G, land: id }; for (const k of ['credits', 'pr', 'techs', 'seenTech', 'mode', 'stage', 'prog', 'partners', 'lands', 'chal', 'held', 'event', 'done', 'sites', 'ways', 'project', 'hold', 'crew', 'perk', 'joy', 'mayors', 'chiefs', 'boon', 'lines', 'move', 'rails', 'trams', 'laws', 'voices', 'boosts', 'ask', 'play', 'study', 'know', 'scores', 'tax', 'ships', 'merchant', 'flow', 'gv', 'goal', 'site', 'nat', 'starts', 'dc', 'items', 'skill', 'echoes', 'cat', 'wire', 'wave', 'fixed', 'nextNews', 'nextWave', 'course', 'vow', 'plea', 'grudge', 'poll', 'paper', 'folk', 'deals', ...ROOT_ONLY]) delete L[k]; L.orders = []; attach(S, L);
  const put = (type, extra = {}) => { const p = suggest(L, type); if (!p) return; const b = Object.assign(make(L, type, p.c, p.r, p.turn ?? null), extra); L.roads = [...L.roads, ...connection(L, p.c, p.r, undefined, wideOf(b), tallOf(b))]; L.buildings.push(b); relink(L); if (farms(b)) b.plots = bestPlots(L, b); };
  for (const type of ['ferme', 'cuisine', 'pompe', 'scierie', 'biomasse', 'biomasse', 'ferme', 'cuisine', 'tri', 'maintenance', 'entrepot']) put(type, { lvl: 2 }); for (let i = 0; i < 4; i += 1) put('residence', { lvl: 2, act: 2 }); put('marche', { lvl: 2 }); for (let i = 0; i < 2; i += 1) put('residence'); L.stay = { o: true };
  for (const [r, q] of Object.entries({ pierre: 80, beton: 60, acier: 30, bois: 60, repas: 60 })) L.stock[r] = q; relink(L); L.lots = lotsOf(L); return L;
}

// --- Défis permanents
export function challenge(S, k) { const d = CHALLENGES[k]; const at = S.chal[k] || 0; const v = k === 'zones' ? sectors(S) : d.v(S); return { k, at, v, all: d.n.length, goal: d.n[at] ?? null, pay: CHALLENGE_PAY[at], ready: at < d.n.length && v >= d.n[at] - 1e-6 }; }
export const challenges = (S) => (S.land ? [] : Object.keys(CHALLENGES).map((k) => challenge(S, k)));
export function claim(S, k) { const c = challenge(S, k); if (!c.ready) return err('type'); S.chal[k] = c.at + 1; S.credits += c.pay[0]; S.pr += c.pay[1]; return { ok: true, credits: c.pay[0], pr: c.pay[1] }; }

// --- Recettes et responsables
export const altOpen = (S, type) => !!ALTS[type] && has(S, ALTS[type].tech);
export function setAlt(S, id, on) { const b = find(S, id); if (!b || !ALTS[b.type]) return err('type'); if (on && !altOpen(S, b.type)) return err('recherche', { tech: ALTS[b.type].tech }); if (on) b.alt = true; else delete b.alt; S.undo = null; relink(S); S.flow = compute(S); return { ok: true, b }; }
export const forecastAlt = (S, id) => forecast(S, (T) => { const b = find(T, id); b.alt = !b.alt; for (const i of Object.keys(def(b).in || {})) T.stock[i] = Math.max(T.stock[i], 5); return id; });
export const crewState = (S, k) => (S.crew[k] ? 'la' : CREW[k].expert ? 'pays' : S.stage >= CREW[k].from ? 'pret' : 'plus_tard');
export function hire(S, k) { if (S.land || crewState(S, k) !== 'pret') return err('type'); const can = canPay(S, CREW[k].cost); if (can.error) return can; S.credits -= CREW[k].cost; S.crew[k] = { lvl: 1 }; return { ok: true }; }
export const canLead = (k, b) => CREW[k].cat.includes(BUILDINGS[b.type].cat) && !BUILDINGS[b.type].fixed;
/** Confie un bâtiment à un responsable (id vide : le libère). Un responsable par bâtiment, un bâtiment par responsable. */
export function assign(S, k, id) { if (!S.crew?.[k]) return err('type'); const b = id && find(S, id); if (id && (!b || !canLead(k, b))) return err('type'); for (const x of S.buildings) if (x.who === k) delete x.who; if (b) b.who = k; S.flow = compute(S); return { ok: true }; }
export function train(S, k) { const m = S.crew?.[k]; if (!m || m.lvl >= CREW_MAX) return err('max'); const n = crewPrice(m.lvl); if (S.pr < n) return err('points', { lack: Math.ceil(n - S.pr) }); S.pr -= n; m.lvl += 1; S.flow = compute(S); return { ok: true }; }

// --- Après le tokamak
const doneIn = (S, ch) => PROJECT_KEYS.filter((k) => PROJECTS[k].ch === ch && S.done.includes(k)).length;
/** 'fini', 'cours', 'pret', ou 'ferme' avec la raison lisible. */
export function projectState(S, id) {
  const p = PROJECTS[id]; if (S.done.includes(id)) return 'fini'; if (p.ch === 'essais' || p.ch === 'projets') return 'ferme'; /* les projets de pays sont remplacés par les centrales */ if (S.project === id) return 'cours'; if (id === 'd_coeur' && !prepDone(S)) return 'ferme'; if (chapterLock(S, p.ch) || (p.after && !p.after.every((k) => S.done.includes(k)))) return 'ferme';
  if (p.land && p.land !== 'france' && !S.partners[p.land]) return 'ferme'; return 'pret';
}
/** Ce qu'il reste à faire pour ouvrir un chapitre, ou null s'il est ouvert. */
export function chapterLock(S, ch) {
  if (S.stage < 12) return { why: 'tokamak' }; if (ch === 'essais') return null; if (!S.done.includes('derniere')) return { why: 'derniere' }; if (ch === 'demontage') return null;
  if (!siteFree(S) && !SITE_KEYS.every((k) => S.sites[k])) return { why: 'demontage', n: DECOM_KEYS.filter((k) => !S.done.includes(k)).length }; if (ch === 'projets') return null;
  const m = MISSIONS_FOR_CITIES - doneIn(S, 'projets') - (S.nat?.done.length || 0); if (m > 0) return { why: 'missions', n: m }; if (ch === 'villes') return null;
  const c = CITIES_FOR_END - doneIn(S, 'villes'); return c > 0 ? { why: 'villes', n: c } : null;
}
/** Lance un projet. En changer garde de côté ce qui a déjà été livré et tenu. */
export function startProject(S, id, way = 'a') {
  if (S.land || projectState(S, id) !== 'pret') return err('type'); if (PROJECTS[id].ch === 'demontage' && !S.shelf?.[id]) { const c = stepCost(S); if (S.iter) S.iter.fund -= c.fund; S.decom ??= newDecom(); if (c.pace < 1) S.decom.pace = { ...S.decom.pace, [id]: c.pace }; if (S.iter) S.iter.charge = 0; } S.shelf ||= {}; if (S.project) S.shelf[S.project] = { site: S.site, hold: S.hold };
  const old = S.shelf[id]; delete S.shelf[id]; S.project = id; if (PROJECTS[id].ways) { if (!old) S.ways[id] = way; } S.site = old?.site || {}; S.hold = old?.hold || 0; S.feedSite = true; S.flow = compute(S); return { ok: true };
}
/** Une étape de démontage est payée par le fonds rempli pendant les essais ; s'il est trop petit, elle avance plus lentement. */
export function stepCost(S) { const fund = Math.min(STEP_COST, Math.max(0, S.iter?.fund || 0)); return { fund, price: STEP_COST, pace: paceFor(fund, STEP_COST) }; }
export function prepare(S, k) { if (S.land) return err('type'); const r = getReady(S, k, robotsOn(S)); if (r.ok) S.flow = compute(S); return r; }
export function practise(S, stars) { return S.land ? err('type') : drill(S, stars); }
export function retrain(S, k) { if (S.land) return err('type'); const r = teach(S, k); if (r.ok) { S.perk = perksOf(S); S.flow = compute(S); } return r; }
/** Tir de plasma. `stars` : pilotage du joueur, ou null si l'équipe s'en charge. */
export function shoot(S, id, style, stars = null) { if (S.land || !S.iter) return err('type'); const r = fire(S, id, style, stars); if (r.ok) S.flow = compute(S); return r; }
export function fillMode(S, mode) { if (!S.iter || !FILL[mode] && mode !== 'non') return err('type'); S.iter.off = mode === 'non'; if (mode !== 'non') S.iter.mode = mode; S.flow = compute(S); return { ok: true }; }
/** Répare la machine : du matériel, de l'argent et un peu de temps. */
export function mend(S) {
  const I = S.iter; if (!I || S.decom || S.land || I.wear < 1 || I.fix > S.time) return err('type'); const cost = repairCost(S); const need = repairNeed(S); const short = Object.keys(need).find((r) => S.stock[r] < need[r]); if (short) return err('matiere', { res: short, lack: Math.ceil(need[short] - S.stock[short]) }); if (S.credits < cost) return err('credits', { lack: Math.ceil(cost - S.credits) });
  const time = repairTime(S); S.credits -= cost; for (const [r, q] of Object.entries(need)) S.stock[r] -= q; I.wear = 0; I.fix = S.time + time; S.flow = compute(S); return { ok: true, time };
}
export function convoy(S, stars = null) { return S.land ? err('type') : sendConvoy(S, stars); }
export function autoConvoy(S) { if (!S.decom || S.decom.trips < 2) return err('type'); S.decom.auto = !S.decom.auto; return { ok: true }; }
/** Le terrain rendu dort un moment, puis la ville peut y ouvrir un parc autour de l'anneau. */
export function openPark(S) { if (S.land || S.decom?.park || parkLeft(S) > 0) return err('type'); if (S.credits < PARK_COST) return err('credits', { lack: Math.ceil(PARK_COST - S.credits) }); S.credits -= PARK_COST; S.decom.park = true; note(S, 'parc', 'parc'); S.flow = compute(S); return { ok: true }; }
