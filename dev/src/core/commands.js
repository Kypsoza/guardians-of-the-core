// Ordres du joueur. Chacun vérifie, applique puis renvoie { ok } ou { error }. Aucun ne dépend du rendu.
import { BUILDINGS, RES, RES_KEYS, MODES, MONEY, TECHS, ORDERS, UPGRADE_COST, MAX_LEVEL, SCRAP, upgradeTech } from './data.js';
import { rng, startRoads, placeError, connection, suggest, network, linked, fixedRoad, roadError, occupancy, key } from './world.js';
import { compute, has, priceOf, buyPrice, storeCap, stockTotal, promotionBlock, running, def } from './economy.js';

const err = (error, data) => ({ error, ...data });
const zero = () => Object.fromEntries(RES_KEYS.map((r) => [r, 0]));
const uid = () => (globalThis.crypto?.randomUUID?.() || `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`);

export function newGame({ mode = 'normal', seed = Math.floor(Math.random() * 1e9), slot = 'campagne', id = uid() } = {}) {
  const S = {
    v: 1, id, slot, seed, mode, time: 0, credits: MODES[mode].start, pr: 0, advance: 0, redress: 0, stage: 0, site: {}, feedSite: true,
    stock: { ...zero(), pierre: 20, bois: 10, repas: 40 }, reserve: Object.fromEntries(RES_KEYS.map((r) => [r, RES[r].reserve])), autosell: {},
    buildings: [], nextId: 1, roads: startRoads(), sat: { repas: 1, commerce: 1, eau: 1, courant: 1, dechets: 1, entretien: 1 }, relief: 0, gv: 2, occ: 1, hunger: 0, restore: 0, promo: 0,
    techs: [], seenTech: [], orders: [], ordersDone: 0, orderSeq: 0, priority: 'equilibre', speed: 1, goal: 0, flags: {}, made: {}, hist: [],
  };
  const put = (type, c, r) => { const b = make(S, type, c, r); S.buildings.push(b); return b; };
  put('mairie', 12, 16); put('residence', 9, 16); put('residence', 9, 18); put('residence', 12, 18); put('marche', 14, 16);
  const q = suggest(S, 'carriere', 8, 6); S.roads.push(...connection(S, q.c, q.r)); put('carriere', q.c, q.r); relink(S);
  refreshOrders(S); S.flow = compute(S);
  return S;
}
function make(S, type, c, r) { const b = { id: S.nextId++, type, c, r, lvl: 1 }; if (BUILDINGS[type].homes) b.act = 1; return b; }
/** Met à jour l'accès de chaque bâtiment : sans route reliée au chantier, il attend. */
export function relink(S) { const net = network(S.roads); for (const b of S.buildings) if (linked(net, b.c, b.r)) delete b.far; else b.far = true; }
export const find = (S, id) => S.buildings.find((b) => b.id === id);

export function canPay(S, credits, mats = {}) {
  if (S.credits < credits) return err('credits', { lack: Math.ceil(credits - S.credits) });
  for (const [r, q] of Object.entries(mats)) if (S.stock[r] < q - 1e-6) return err('matiere', { res: r, lack: Math.ceil(q - S.stock[r]) });
  return { ok: true };
}
const pay = (S, credits, mats = {}) => { S.credits -= credits; for (const [r, q] of Object.entries(mats)) S.stock[r] = Math.max(0, S.stock[r] - q); };

export function build(S, type, c, r) {
  const d = BUILDINGS[type]; if (!d || d.fixed) return err('type');
  const p = placeError(S, type, c, r); if (p) return err('place', { why: p });
  const can = canPay(S, d.cost, d.mats); if (can.error) return can;
  pay(S, d.cost, d.mats);
  const b = make(S, type, c, r); S.buildings.push(b); relink(S);
  S.undo = { id: b.id }; S.flow = compute(S);
  return { ok: true, b };
}
/** Annule la dernière pose : remboursement intégral, tant qu'aucune autre action ne l'a suivie. */
export function undo(S) {
  const u = S.undo; if (u?.roads) { S.roads = u.roads; S.undo = null; relink(S); S.flow = compute(S); return { ok: true }; }
  const b = u && find(S, u.id); if (!b || b.lvl > 1) return err('rien');
  const d = def(b); S.credits += d.cost; for (const [r, q] of Object.entries(d.mats || {})) S.stock[r] += q;
  S.buildings.splice(S.buildings.indexOf(b), 1); S.undo = null; S.flow = compute(S);
  return { ok: true };
}
/** Trace (on) ou efface des cases de route. Un bâtiment privé de route attend, sans rien perdre. */
export function editRoads(S, cells, on = true, keepUndo = false) {
  const before = S.roads; const occ = occupancy(S); const set = new Set(before); let n = 0; let why = null;
  for (const [c, r] of cells) {
    const k = key(c, r);
    if (on) { const e = roadError(S, c, r, occ); if (e) why = e; else if (!set.has(k)) { set.add(k); n += 1; } continue; }
    if (!set.has(k)) continue; if (fixedRoad(k)) { why = 'fixe'; continue; }
    set.delete(k); n += 1;
  }
  if (!n) return why ? err('place', { why }) : { ok: true, n: 0 };
  S.roads = [...set]; if (!keepUndo) S.undo = { roads: before }; relink(S); S.flow = compute(S); return { ok: true, n };
}
/** Raccorde un bâtiment au plus court. Réservé au joueur automatique et aux essais. */
export function pave(S, b) { const p = connection(S, b.c, b.r); if (p?.length) { S.roads = [...S.roads, ...p]; relink(S); S.flow = compute(S); } return b; }
export function move(S, id, c, r) {
  const b = find(S, id); if (!b || def(b).fixed) return err('type');
  const p = placeError(S, b.type, c, r, id); if (p) return err('place', { why: p });
  b.c = c; b.r = r; relink(S); S.undo = null; S.flow = compute(S);
  return { ok: true, b };
}
export function demolish(S, id) {
  const b = find(S, id); if (!b || def(b).fixed) return err('type');
  S.credits += scrapOf(b); S.buildings.splice(S.buildings.indexOf(b), 1); S.undo = null; S.flow = compute(S);
  return { ok: true };
}
export const scrapOf = (b) => Math.round(def(b).cost * SCRAP * (b.type !== 'residence' && b.lvl > 1 ? 1 + UPGRADE_COST : 1));
export const upgradePrice = (b) => Math.round(def(b).cost * UPGRADE_COST);
export function canUpgrade(S, b) {
  if (def(b).homes) return err('type'); if (b.lvl >= MAX_LEVEL || def(b).poll < 0) return err('max');
  const t = upgradeTech(b.type); if (t && !has(S, t)) return err('recherche', { tech: t });
  return canPay(S, upgradePrice(b));
}
export function upgrade(S, id) { const b = find(S, id); const can = canUpgrade(S, b); if (can.error) return can; pay(S, upgradePrice(b)); b.lvl += 1; S.undo = null; S.flow = compute(S); return { ok: true, b }; }
export function setPaused(S, id, on) { const b = find(S, id); b.paused = !!on; if (!on) b.susp = false; S.flow = compute(S); return { ok: true }; }
export function setLock(S, id, on) { find(S, id).lock = !!on; return { ok: true }; }
export function promote(S, id) { const b = find(S, id); const why = promotionBlock(S, b, S.flow, true); if (why) return err('promotion', { why }); b.lvl = 2; b.act = 2; S.flow = compute(S); return { ok: true, b }; }

export function techState(S, id) {
  const t = TECHS[id]; if (has(S, id)) return 'faite'; if (t.after && !has(S, t.after)) return 'suite'; if (!t.if(S)) return 'condition';
  return S.pr >= t.pr ? 'prete' : 'points';
}
export function research(S, id) { if (techState(S, id) !== 'prete') return err('recherche'); S.pr -= TECHS[id].pr; S.techs.push(id); S.flow = compute(S); return { ok: true }; }

export function sell(S, r, q) { const x = Math.min(q, Math.floor(S.stock[r])); if (x <= 0) return err('stock'); S.stock[r] -= x; const gain = x * priceOf(S, r); S.credits += gain; return { ok: true, q: x, gain }; }
export function buy(S, r, q) {
  const room = Math.floor(storeCap(S) - stockTotal(S)); const x = Math.min(q, room); if (x <= 0) return err('entrepot');
  const cost = x * buyPrice(S, r); if (S.credits < cost) return err('credits', { lack: Math.ceil(cost - S.credits) });
  S.credits -= cost; S.stock[r] += x; return { ok: true, q: x, cost };
}
export function setReserve(S, r, q) { S.reserve[r] = Math.max(0, Math.min(200, q)); S.flow = compute(S); return { ok: true }; }
export function setAutosell(S, r, on) { if (on) S.autosell[r] = true; else delete S.autosell[r]; S.flow = compute(S); return { ok: true }; }
export function setPriority(S, p) { S.priority = p; S.flow = compute(S); return { ok: true }; }
export function setMode(S, mode) { S.mode = mode; S.flow = compute(S); return { ok: true }; }

/** Trois propositions permanentes, tirées parmi les biens que la ville sait déjà produire. */
export function refreshOrders(S) {
  const can = ORDERS.filter((o) => S.buildings.some((b) => def(b).out?.[o.res]) && !S.orders.some((x) => x.res === o.res));
  while (S.orders.length < 3 && can.length) {
    const R = rng(S.seed + 97 * ++S.orderSeq); const [o] = can.splice(Math.floor(R() * can.length), 1); const k = 1 + Math.min(4, Math.floor(S.ordersDone / 4)) * 0.5;
    S.orders.push({ id: S.orderSeq, res: o.res, qty: Math.round(o.qty * k), credits: Math.round((o.credits * k) / 10) * 10, got: 0, on: false });
  }
}
export function acceptOrder(S, id, on = true) { const o = S.orders.find((x) => x.id === id); if (!o) return err('type'); o.on = on; S.flow = compute(S); return { ok: true }; }

export const redressReady = (S) => !S.redress && S.credits < MONEY.redressBelow && (S.flow || compute(S)).net <= MONEY.redressNet;
export function startRedress(S) { if (!redressReady(S)) return err('type'); S.redress = MONEY.redressTime; return { ok: true }; }
export const advanceLeft = (S) => Math.max(0, MONEY.advanceCap - S.advance);
export function takeAdvance(S) { const q = Math.min(MONEY.advanceStep, advanceLeft(S)); if (q < 1) return err('plafond'); S.advance += q; S.credits += q; return { ok: true, q }; }

/** Bilan prévisionnel : simule l'action sur une copie et compare solde, emplois et cadence. */
export function forecast(S, change) {
  const T = JSON.parse(JSON.stringify({ ...S, flow: undefined, hist: [] })); const a = compute(S);
  const id = change(T); const f = compute(T); const b = id && find(T, id);
  return { net: f.net - a.net, after: f.net, jobs: f.jobs, before: a.jobs, pop: f.popMax - a.popMax, b: b && f.b.get(b.id), flow: f };
}
export const forecastBuild = (S, type) => forecast(S, (T) => { const b = make(T, type, 0, 0); T.buildings.push(b); for (const i of Object.keys(BUILDINGS[type].in || {})) T.stock[i] = Math.max(T.stock[i], 5); return b.id; });
export const forecastUpgrade = (S, id) => forecast(S, (T) => { find(T, id).lvl += 1; return id; });
export const forecastPromote = (S, id) => forecast(S, (T) => { const b = find(T, id); b.lvl = 2; b.act = 2; return id; });
export const forecastPause = (S, id) => forecast(S, (T) => { const b = find(T, id); const on = running(b); b.paused = on; b.susp = false; return id; });
