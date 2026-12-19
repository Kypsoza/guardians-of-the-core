// Simulation (v3.3) : production, énergie, ouvriers, pollution, recherche, lignes de transport
// créées par le joueur (livraisons automatiques par priorités une fois le Régulateur découvert),
// Siège (vente auto + stock), grand chantier par ères, contrats, imprévus et sites du monde. Aucun accès au DOM : l'interface écoute `bus`.

import {
  MAP_N, RES, BUILDINGS, MILESTONES, TIER_EVERY, ERAS, STAGES, FLEET, FLEET_GROWTH, FLEET_LVL_COST,
  DEPOT_LVL_COST, TECHS, SITES, plantStages, BUDGET, STOCK_BASE, STOCK_LVL, OFFLINE_BASE, BUILD_TIME,
  PARTNERS, INCIDENTS, PRESTIGE_BONUS, STAFF_MAX, SIEGE_WORKERS,
} from './data.js';
import { addBuilding, createGame } from './world.js';
import { ensureMeta, managerMult, boostMult } from './meta.js';

const N = MAP_N;
export const bus = new EventTarget();
const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
const toast = (t, good = false) => emit('toast', { text: t, good });

// --- Lecture --------------------------------------------------------------------------------

export const tileAt = (S, c, r) => (c >= 0 && r >= 0 && c < N && r < N ? S.tiles[r * N + c] : null);
export const isRoad = (S, c, r) => tileAt(S, c, r)?.t === 'route';
export const byId = (S, id) => S.buildings.find((b) => b.id === id);
export const defOf = (b) => BUILDINGS[b.type];
export const sizeOf = (b) => BUILDINGS[b.type].size || 2;
export const center = (b) => ({ c: b.c + (sizeOf(b) - 1) / 2, r: b.r + (sizeOf(b) - 1) / 2 });
export const covers = (b, c, r) => c >= b.c && c < b.c + sizeOf(b) && r >= b.r && r < b.r + sizeOf(b);
export const buildingAt = (S, c, r) => S.buildings.find((b) => covers(b, c, r));
export const slotAt = (S, c, r) => S.slots.find((s) => c >= s.c && c < s.c + 2 && r >= s.r && r < s.r + 2);
export const zoneOpen = (S, z) => z === 4 || S.era >= z;
export const count = (S, type) => S.buildings.filter((b) => b.type === type).length;
export const find = (S, type) => S.buildings.find((b) => b.type === type);
export const mods = (S) => SITES[S.site]?.mods || {};
export const hasTech = (S, id) => S.research.done.includes(id);
export const stages = (S) => (S.site === 'cadarache' ? STAGES : plantStages(S.site));
export const curStage = (S) => stages(S)[S.stage] || null;
export const isBuilding = (b) => b.busy?.kind === 'build';

/** Multiplicateur de production commun (Savoir de fusion, boost, recherche, imprévus, pollution). */
export function mult(S) {
  let m = (1 + PRESTIGE_BONUS * S.meta.points) * boostMult(S);
  if (hasTech(S, 'robots')) m *= 1.5;
  if (mods(S).stellarator) m *= 1.2;
  if (S.incident?.prod) m *= S.incident.prod;
  if (S.incident?.dust) m *= 0.6;
  return m * pollutionFactor(S);
}
export const pollutionFactor = (S) => (S.pollution > 50 ? 1 - (0.3 * (Math.min(100, S.pollution) - 50)) / 50 : 1);
export const milestoneMult = (lvl) => 2 ** MILESTONES.filter((m) => lvl >= m).length;
export const nextMilestone = (lvl) => MILESTONES.find((m) => m > lvl) ?? null;
export const prevMilestone = (lvl) => [0, ...MILESTONES].filter((m) => m <= lvl).pop();
export const tierOf = (b) => Math.min(3, Math.floor((b.lvl - 1) / TIER_EVERY));
const lvlPower = (b) => b.lvl * milestoneMult(b.lvl);

// --- Ouvriers -----------------------------------------------------------------------------------
export const needsStaff = (b) => ['collector', 'factory', 'lab'].includes(BUILDINGS[b.type].kind);
export const staffMax = (b) => (needsStaff(b) ? STAFF_MAX : 0);
export const staffFactor = (b) => (needsStaff(b) ? (b.staff || 0) / STAFF_MAX : 1);
export const citeWorkers = (b) => 3 + b.lvl;
export function workersTotal(S) {
  let n = (S.site === 'cadarache' ? SIEGE_WORKERS : 30) + (S.extraWorkers || 0);
  for (const b of S.buildings) if (b.type === 'cite' && !isBuilding(b)) n += citeWorkers(b);
  return n;
}
export const workersUsed = (S) => S.buildings.reduce((a, b) => a + (b.staff || 0), 0);
export const workersFree = (S) => workersTotal(S) - workersUsed(S);
export function setStaff(S, b, delta) {
  const want = Math.max(0, Math.min(staffMax(b), (b.staff || 0) + delta));
  if (want - (b.staff || 0) > workersFree(S)) { toast('Plus d’ouvrier libre : construis ou améliore une cité ouvrière.'); emit('sfx', 'error'); return false; }
  if (want === (b.staff || 0)) { emit('sfx', 'error'); return false; }
  b.staff = want; emit('sfx', 'click');
  return true;
}

export function unlocked(S, type) {
  const d = BUILDINGS[type];
  if (d.fixed || d.era > S.era) return false;
  const m = mods(S);
  if (m.noCoal && type === 'centrale_charbon') return false;
  return true;
}
/** Types constructibles sur un emplacement. */
export function slotOk(S, type, slot) {
  const want = BUILDINGS[type].slot;
  if (want === slot.kind) return true;
  return type === 'usine_deuterium' && mods(S).noRiver && slot.kind === 'any';
}
export function typesFor(S, slot) {
  return Object.keys(BUILDINGS).filter((t) => slotOk(S, t, slot) && unlocked(S, t));
}
/** Types qu'on pourra poser là plus tard (pour l'aperçu verrouillé). */
export function futureTypesFor(S, slot) {
  return Object.keys(BUILDINGS).filter((t) => slotOk(S, t, slot) && !BUILDINGS[t].fixed && !unlocked(S, t));
}

// --- Production -----------------------------------------------------------------------------

export function power(S) {
  let supply = 0; let demand = 0;
  const monsoon = S.incident?.monsoon ? 2 : 1;
  for (const b of S.buildings) {
    const d = defOf(b);
    if (isBuilding(b) || b.quake > 0) continue;
    if (d.kind === 'power') {
      const fuelOk = !d.fuel || Object.keys(d.fuel).every((k) => (b.inb[k] || 0) > 0);
      if (fuelOk) supply += d.power * lvlPower(b) * (d.slot === 'river' ? monsoon : 1) * (1 + PRESTIGE_BONUS * S.meta.points);
    }
    if (d.use) demand += useOf(S, b);
  }
  return { supply, demand, ratio: demand > 0 ? Math.min(1, supply / demand) : 1 };
}

function needsPower(d) { return d.use > 0; }
/** Consommation d'un bâtiment (kW) : elle suit sa production (niveau, paliers, ouvriers). */
export function useOf(S, b) {
  const d = defOf(b);
  return (d.use || 0) * lvlPower(b) * (hasTech(S, 'supra') && d.kind === 'factory' ? 0.5 : 1) * staffFactor(b);
}

export function rateOf(S, b, pw = power(S)) {
  const d = defOf(b);
  let r = (d.rate || 1) * lvlPower(b) * mult(S) * managerMult(S, b);
  // Sans courant, les mines tournent quand même au quart (à la main) : jamais de blocage total.
  if (needsPower(d)) r *= d.kind === 'collector' ? Math.max(0.25, pw.ratio) : pw.ratio;
  if (d.kind === 'collector' && S.incident?.monsoon && d.slot !== 'river') r *= 0.5;
  if (b.type === 'usine_deuterium' && mods(S).noRiver) r *= 0.5;
  if (d.kind === 'factory') {
    r = (lvlPower(b) * mult(S) * managerMult(S, b) * pw.ratio * (S.incident?.factory ?? 1)) / d.recipe.time;
    if (hasTech(S, 'niobium') && ['trefilerie', 'bobinage'].includes(b.type)) r *= 2;
  }
  r *= staffFactor(b);
  if (b.quake > 0) r = 0;
  return r; // unités (ou cycles de recette) par seconde
}
/** Production d'un bâtiment en unités de sa ressource par seconde (pour l'affichage). */
export function outputPerSec(S, b, pw) {
  const d = defOf(b);
  if (d.kind === 'factory') return rateOf(S, b, pw) * Object.values(d.recipe.out)[0];
  return rateOf(S, b, pw);
}
export const outRes = (b) => { const d = defOf(b); return d.kind === 'collector' ? d.res : d.kind === 'factory' ? Object.keys(d.recipe.out)[0] : null; };
export const outCap = (S, b) => Math.max(20, Math.ceil(outputPerSec(S, b) * 40));
const fuelCap = (b) => Math.max(10, Math.ceil(Object.values(defOf(b).fuel)[0] * lvlPower(b) * 60));
export const inCap = (S, b, res) => {
  const d = defOf(b);
  if (d.fuel) return fuelCap(b);
  return Math.max(d.recipe.in[res] * 4, Math.ceil(rateOf(S, b) * d.recipe.in[res] * 30));
};

export const stockCap = (S) => Math.round(STOCK_BASE * STOCK_LVL ** (S.siegeLvl - 1) * (hasTech(S, 'silos') ? 2 : 1));
export const siegeCost = (S) => Math.round(150 * 2.2 ** (S.siegeLvl - 1));
export const sellPrice = (S, res) => RES[res].price * (1 + PRESTIGE_BONUS * S.meta.points) * (hasTech(S, 'marche') ? 1.25 : 1);
export const budget = (S) => BUDGET[Math.min(S.era, BUDGET.length - 1)] * (1 + PRESTIGE_BONUS * S.meta.points);
export const offlineCap = (S) => OFFLINE_BASE * (hasTech(S, 'veille') ? 2 : 1);

function earn(S, amount) { S.credits += amount; S.earned += amount; S.income = (S.income || 0) + amount; }
function stat(S, res, n) { ensureMeta(S); S.stats.delivered[res] = (S.stats.delivered[res] || 0) + n; }

// --- Améliorations (×1, ×10, Max) -----------------------------------------------------------

const UPG_GROWTH = 1.12;
/** Coût pour passer `n` niveaux à partir de lvl. */
export function upgradeCost(S, b, n = 1) {
  const base = defOf(b).upg;
  const g = UPG_GROWTH;
  return Math.round(base * g ** (b.lvl - 1) * ((g ** n - 1) / (g - 1)));
}
export function maxAffordable(S, b) {
  let n = 0;
  while (n < 1000 && upgradeCost(S, b, n + 1) <= S.credits) n += 1;
  return n;
}
export function levelUp(S, b, n = 1) {
  if (n <= 0 || isBuilding(b)) { emit('sfx', 'error'); return false; }
  const cost = upgradeCost(S, b, n);
  if (S.credits < cost) { emit('sfx', 'error'); return false; }
  const before = b.lvl;
  S.credits -= cost; b.lvl += n;
  ensureMeta(S); S.stats.upgrades += n;
  emit('sfx', 'build');
  const hit = MILESTONES.filter((m) => m > before && m <= b.lvl);
  if (hit.length) { toast(`Palier ${hit[hit.length - 1]} : ${defOf(b).name} produit ×2 !`, true); emit('milestone', b); }
  if (Math.floor((before - 1) / TIER_EVERY) !== Math.floor((b.lvl - 1) / TIER_EVERY)) emit('tier', b);
  return true;
}

// --- Construction ---------------------------------------------------------------------------

export const buildCost = (S, type) => Math.round(BUILDINGS[type].cost * 2.5 ** count(S, type));
export function build(S, type, slotId) {
  const slot = S.slots.find((s) => s.id === slotId);
  if (!slot || slot.b || !zoneOpen(S, slot.zone) || !slotOk(S, type, slot) || !unlocked(S, type)) { emit('sfx', 'error'); return null; }
  const cost = buildCost(S, type);
  if (S.credits < cost) { toast('Pas assez de crédits.'); emit('sfx', 'error'); return null; }
  S.credits -= cost;
  const b = addBuilding(S, type, slot.c, slot.r, slot.id);
  b.busy = { kind: 'build', left: BUILD_TIME, total: BUILD_TIME };
  const d = BUILDINGS[type];
  if ((d.fuel || d.recipe) && !S.prio.includes(type)) S.prio.push(type);
  emit('sfx', 'build');
  return b;
}
export function speedUpCost(b) { return b.busy ? Math.max(1, Math.ceil(b.busy.left / 20)) : 0; }
function finishBuild(S, b) {
  b.busy = null;
  if (needsStaff(b)) b.staff = Math.max(0, Math.min(staffMax(b), workersFree(S)));
  ensureMeta(S); S.stats.built += 1;
  toast(`${defOf(b).name} : construction terminée.`, true);
  emit('sfx', 'done'); emit('built', b);
}

export function upgradeSiege(S) {
  const cost = siegeCost(S);
  if (S.credits < cost) { emit('sfx', 'error'); return false; }
  S.credits -= cost; S.siegeLvl += 1; emit('sfx', 'build'); return true;
}

// --- Flotte commune ---------------------------------------------------------------------------

export const fleetModel = (id) => FLEET.find((f) => f.id === id);
export const fleetUnlocked = (S, f) => f.era <= S.era;
export const vehicleCost = (S, id) => Math.round(fleetModel(id).cost * FLEET_GROWTH ** S.fleet[id].n);
export const fleetLvlCost = (S, id) => Math.round(fleetModel(id).cost * FLEET_LVL_COST * 1.6 ** (S.fleet[id].lvl - 1));
export const depotCost = (S) => Math.round(DEPOT_LVL_COST * 1.9 ** (S.depotLvl - 1));
export const capOf = (S, id) => Math.round(fleetModel(id).cap * 1.4 ** (S.fleet[id].lvl - 1));
export function speedOf(S, id) {
  let s = fleetModel(id).speed * (1 + 0.1 * (S.depotLvl - 1));
  if (hasTech(S, 'moteurs')) s *= 1.25;
  if (mods(S).cold) s *= 0.7;
  if (mods(S).lowG) s *= 1.5;
  return s * (S.incident?.vehicleSpeed ?? 1);
}
export const fleetCount = (S) => FLEET.reduce((n, f) => n + S.fleet[f.id].n, 0);
export function buyVehicle(S, id) {
  const f = fleetModel(id);
  if (!fleetUnlocked(S, f)) return false;
  const cost = vehicleCost(S, id);
  if (S.credits < cost) { emit('sfx', 'error'); return false; }
  S.credits -= cost; S.fleet[id].n += 1; emit('sfx', 'confirm');
  return true;
}
export function upgradeFleet(S, id) {
  const cost = fleetLvlCost(S, id);
  if (S.credits < cost || !S.fleet[id].n) { emit('sfx', 'error'); return false; }
  S.credits -= cost; S.fleet[id].lvl += 1; emit('sfx', 'build'); return true;
}
export function upgradeDepot(S) {
  const cost = depotCost(S);
  if (S.credits < cost) { emit('sfx', 'error'); return false; }
  S.credits -= cost; S.depotLvl += 1; emit('sfx', 'build'); return true;
}
export function movePrio(S, type, dir) {
  const list = consumerTypes(S);
  const i = list.indexOf(type); const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  const a = S.prio.indexOf(list[i]); const b = S.prio.indexOf(list[j]);
  [S.prio[a], S.prio[b]] = [S.prio[b], S.prio[a]];
}

// --- Routes : chemins sur la voirie -------------------------------------------------------------

export function accessTiles(S, b) {
  const size = sizeOf(b); const out = [];
  for (let i = 0; i < size; i += 1) {
    for (const [c, r] of [[b.c + i, b.r + size], [b.c + size, b.r + i], [b.c + i, b.r - 1], [b.c - 1, b.r + i]]) if (isRoad(S, c, r)) out.push([c, r]);
  }
  return out;
}
const pathCache = new Map();
/** Plus court chemin sur la route entre deux cases de route (liste de cases). */
export function roadPath(S, from, to) {
  const key = `${from[0]},${from[1]}>${to[0]},${to[1]}|${S.site}`;
  if (pathCache.has(key)) return pathCache.get(key);
  const prev = new Map([[`${from[0]},${from[1]}`, null]]); const q = [from];
  let found = null;
  while (q.length) {
    const [c, r] = q.shift();
    if (c === to[0] && r === to[1]) { found = `${c},${r}`; break; }
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${c + dc},${r + dr}`;
      if (!prev.has(k) && isRoad(S, c + dc, r + dr)) { prev.set(k, `${c},${r}`); q.push([c + dc, r + dr]); }
    }
  }
  let path = null;
  if (found) { path = []; let k = found; while (k) { path.unshift(k.split(',').map(Number)); k = prev.get(k); } }
  pathCache.set(key, path);
  return path;
}
const doorOf = (S, b) => (b._door ??= accessTiles(S, b)[0]);
const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

// --- Livraisons automatiques ------------------------------------------------------------------

function available(S, b, res) {
  if (defOf(b).kind === 'hq') return Math.floor(S.stock[res] || 0);
  return Math.floor(b.outb[res] || 0);
}
function take(S, b, res, n) {
  const got = Math.min(n, available(S, b, res));
  if (defOf(b).kind === 'hq') S.stock[res] -= got; else b.outb[res] -= got;
  return got;
}
/** Livre n unités ; renvoie la quantité acceptée (le reste est vendu au Siège). */
function deliver(S, b, res, n) {
  const d = defOf(b);
  if (d.kind === 'factory' || d.kind === 'power') { b.inb[res] = (b.inb[res] || 0) + n; return n; }
  if (d.kind === 'project') {
    const st = curStage(S);
    const need = st?.need[res] ?? 0;
    const k = Math.min(n, Math.max(0, need - (S.given[res] || 0)));
    S.given[res] = (S.given[res] || 0) + k;
    if (k) { stat(S, res, k); checkStage(S); }
    if (n - k > 0) sellOrStock(S, res, n - k);
    return n;
  }
  if (d.kind === 'hq') { stat(S, res, n); sellOrStock(S, res, n); return n; }
  return 0;
}
function sellOrStock(S, res, n) {
  const room = Math.max(0, stockCap(S) - (S.stock[res] || 0));
  const k = Math.min(n, room);
  S.stock[res] += k;
  if (n - k > 0) earn(S, (n - k) * sellPrice(S, res));
}

/** Demandes en cours, dans l'ordre de priorité du joueur (par type de bâtiment), puis le Siège. */
export const consumerTypes = (S) => S.prio.filter((t) => t === 'chantier' || S.buildings.some((b) => b.type === t));
function demands(S, incoming) {
  const out = [];
  const inc = (b, res) => incoming.get(`${b.id}:${res}`) || 0;
  for (const type of S.prio) {
    if (type === 'chantier') {
      const st = curStage(S); const ch = find(S, 'chantier');
      if (st) for (const [res, n] of Object.entries(st.need)) out.push({ b: ch, res, deficit: n - (S.given[res] || 0) - inc(ch, res), kind: 'chantier' });
      continue;
    }
    for (const b of S.buildings) {
      if (b.type !== type || isBuilding(b)) continue;
      const d = defOf(b);
      const ins = d.fuel || d.recipe?.in;
      if (!ins) continue;
      for (const res of Object.keys(ins)) out.push({ b, res, deficit: inCap(S, b, res) - (b.inb[res] || 0) - inc(b, res), kind: d.kind });
    }
  }
  out.push({ kind: 'siege' });
  return out;
}

export function producers(S, res) {
  return S.buildings.filter((b) => outRes(b) === res && !isBuilding(b));
}

// --- Bilan d'une ressource (barre du haut) ------------------------------------------------------------

/** Production et consommation prévues (unités/s), qui produit, qui consomme, ce qui attend dans les bâtiments. */
export function resFlow(S, res, pw = S._pw || power(S)) {
  const out = { prod: 0, use: 0, makers: [], users: [], held: 0, full: [] };
  for (const b of S.buildings) {
    if (isBuilding(b)) continue;
    const d = defOf(b);
    if (outRes(b) === res) {
      const r = outputPerSec(S, b, pw); out.prod += r; out.makers.push({ b, r });
      out.held += b.outb[res] || 0;
      if (b.fullT > 10) out.full.push(b);
    }
    if (d.kind === 'factory' && res in d.recipe.in) { const r = rateOf(S, b, pw) * d.recipe.in[res]; out.use += r; out.users.push({ b, r }); }
    if (d.kind === 'power' && d.fuel && res in d.fuel) { const r = d.fuel[res] * lvlPower(b); out.use += r; out.users.push({ b, r }); }
  }
  return out;
}
/** Ressources à montrer : produites, consommées, demandées par le chantier ou en stock. */
export function knownRes(S) {
  const set = new Set();
  for (const b of S.buildings) {
    const o = outRes(b); if (o) set.add(o);
    const d = defOf(b); for (const k of Object.keys(d.recipe?.in || d.fuel || {})) set.add(k);
  }
  for (const k of Object.keys(curStage(S)?.need || {})) set.add(k);
  for (const [k, v] of Object.entries(S.stock)) if (v >= 1) set.add(k);
  return Object.keys(RES).filter((k) => set.has(k));
}

// --- Lignes de transport (créées par le joueur) ------------------------------------------------------

/** Le bâtiment b peut-il recevoir la ressource res ? */
export function canReceive(S, b, res) {
  const d = defOf(b);
  if (d.kind === 'factory') return res in d.recipe.in;
  if (d.kind === 'power') return !!d.fuel && res in d.fuel;
  if (d.kind === 'project') return stages(S).slice(S.stage).some((st) => res in st.need);
  if (d.kind === 'hq') return true;
  return false;
}
/** Destinations possibles depuis src pour res (le Siège en dernier). */
export function lineTargets(S, src, res) {
  return S.buildings.filter((b) => b !== src && !isBuilding(b) && canReceive(S, b, res) && !(defOf(src).kind === 'hq' && defOf(b).kind === 'hq'))
    .sort((a, b) => (defOf(a).kind === 'hq') - (defOf(b).kind === 'hq') || (defOf(b).kind === 'project') - (defOf(a).kind === 'project'));
}
/** Sources possibles vers dst pour res (producteurs, puis le stock du Siège). */
export function lineSources(S, dst, res) {
  const list = producers(S, res).filter((b) => b !== dst);
  if (defOf(dst).kind !== 'hq') list.push(find(S, 'siege'));
  return list;
}
export const lineById = (S, id) => S.lines.find((l) => l.id === id);
export const lineVehicles = (S, id) => S.vehicles.filter((v) => v.line === id);
export const freeVehicles = (S) => S.vehicles.filter((v) => !v.line);
export const linesFrom = (S, b) => S.lines.filter((l) => l.src === b.id);
export const linesTo = (S, b) => S.lines.filter((l) => l.dst === b.id);
/** Le meilleur modèle débloqué et abordable : celui qu'on achète quand on ajoute un véhicule sans en avoir de libre. */
export const bestModel = (S) => [...FLEET].reverse().find((f) => fleetUnlocked(S, f) && vehicleCost(S, f.id) <= S.credits) || FLEET[0];
export function addToLine(S, id, buy = true) {
  if (buy && !freeVehicles(S).length) {
    const f = bestModel(S);
    if (!buyVehicle(S, f.id)) { toast(`Aucun véhicule libre, et un ${f.name.toLowerCase()} coûte ${vehicleCost(S, f.id)} crédits.`); return false; }
    syncVehicles(S);
  }
  const free = freeVehicles(S).sort((a, b) => (a.job ? 1 : 0) - (b.job ? 1 : 0) || b.cap - a.cap);
  if (!free.length) { toast('Aucun véhicule libre : achètes-en un dans l’onglet Transport.'); emit('sfx', 'error'); return false; }
  const v = free[0]; v.line = id;
  if (v.job && !v.job.line) { v.job = null; v.load = 0; v.path = null; }
  emit('sfx', 'click');
  return true;
}
export function removeFromLine(S, id) {
  const list = lineVehicles(S, id).sort((a, b) => a.cap - b.cap);
  if (!list.length) return false;
  list[0].line = null; emit('sfx', 'click');
  return true;
}
export function createLine(S, srcId, dstId, res) {
  const src = byId(S, srcId); const dst = byId(S, dstId);
  if (!src || !dst || !canReceive(S, dst, res)) { emit('sfx', 'error'); return null; }
  let L = S.lines.find((l) => l.src === srcId && l.dst === dstId && l.res === res);
  if (!L) { L = { id: S.nextId++, src: srcId, dst: dstId, res }; S.lines.push(L); ensureMeta(S); S.stats.lines = (S.stats.lines || 0) + 1; }
  if (freeVehicles(S).length) addToLine(S, L.id, false);
  emit('line', L);
  return L;
}
export function removeLine(S, id) {
  S.lines = S.lines.filter((l) => l.id !== id);
  for (const v of S.vehicles) if (v.line === id) v.line = null;
  emit('sfx', 'click');
}
/** Place libre pour res dans dst (les usines n'acceptent qu'un stock d'entrée limité). */
function roomFor(S, b, res) {
  const d = defOf(b);
  if (d.kind === 'factory' || d.kind === 'power') return Math.max(0, Math.floor(inCap(S, b, res) * 2 - (b.inb[res] || 0)));
  return Infinity;
}
/** État lisible d'une ligne : en route, chargement, bloquée… */
export function lineStatus(S, L) {
  const vs = lineVehicles(S, L.id);
  if (!vs.length) return { key: 'empty', text: 'aucun véhicule' };
  const dst = byId(S, L.dst);
  if (vs.some((v) => v.state === 'unload' && v.waitT > 4)) return { key: 'blocked', text: needsStaff(dst) && !dst.staff ? 'bloquée : la destination n’a pas d’ouvriers' : 'bloquée : la destination est pleine' };
  if (vs.every((v) => v.state === 'load' && v.waitT > 4)) return { key: 'wait', text: 'attend la production' };
  return { key: 'ok', text: 'en service' };
}
function startLineTrip(S, v) {
  const L = lineById(S, v.line);
  if (!L) { v.line = null; return; }
  const src = byId(S, L.src);
  if (!src || !byId(S, L.dst)) { v.line = null; return; }
  v.job = { src: L.src, dst: L.dst, res: L.res, qty: v.cap, stage: 'toSrc', line: L.id };
  v.path = roadPath(S, v.at, doorOf(S, src)) || [[...v.at]]; v.pi = 0; v.f = 0; v.idleT = 0; v.state = 'go'; v.waitT = 0;
}

function dispatch(S) {
  for (const v of S.vehicles) if (v.line && !v.job && !(v.wait > 0)) startLineTrip(S, v);
  if (!hasTech(S, 'regulation')) return;
  const idle = S.vehicles.filter((v) => !v.job && !v.line);
  if (!idle.length) return;
  const incoming = new Map(); const reserved = new Map();
  for (const v of S.vehicles) {
    if (!v.job) continue;
    const k = `${v.job.dst}:${v.job.res}`; incoming.set(k, (incoming.get(k) || 0) + (v.job.qty));
    if (v.job.stage === 'toSrc') { const s = `${v.job.src}:${v.job.res}`; reserved.set(s, (reserved.get(s) || 0) + v.job.qty); }
  }
  const avail = (b, res) => available(S, b, res) - (reserved.get(`${b.id}:${res}`) || 0);
  const siege = find(S, 'siege');
  const assign = (v, src, dst, res, qty) => {
    v.job = { src: src.id, dst: dst.id, res, qty, stage: 'toSrc' }; v.state = 'go';
    v.path = roadPath(S, v.at, doorOf(S, src)) || [v.at]; v.pi = 0; v.f = 0; v.idleT = 0;
    reserved.set(`${src.id}:${res}`, (reserved.get(`${src.id}:${res}`) || 0) + qty);
    incoming.set(`${dst.id}:${res}`, (incoming.get(`${dst.id}:${res}`) || 0) + qty);
    idle.splice(idle.indexOf(v), 1);
  };
  const nearestIdle = (src) => { let best = null; let bd = 1e9; for (const v of idle) { const dd = dist(v.at, doorOf(S, src)) - v.cap * 0.01; if (dd < bd) { bd = dd; best = v; } } return best; };
  for (const dm of demands(S, incoming)) {
    if (!idle.length) return;
    if (dm.kind === 'siege') {
      // Tout ce qui s'accumule part au Siège pour être vendu.
      const list = S.buildings.filter((b) => outRes(b) && !isBuilding(b))
        .map((b) => ({ b, res: outRes(b), a: avail(b, outRes(b)) }))
        .filter((x) => x.a >= Math.min(5, outCap(S, x.b) * 0.5)).sort((x, y) => y.a / outCap(S, y.b) - x.a / outCap(S, x.b));
      for (const x of list) {
        if (!idle.length) return;
        const v = nearestIdle(x.b);
        assign(v, x.b, siege, x.res, Math.min(v.cap, x.a));
      }
      continue;
    }
    let deficit = Math.floor(dm.deficit);
    let guard = 0;
    while (deficit >= 1 && idle.length && guard < 8) {
      guard += 1;
      const srcs = producers(S, dm.res).filter((b) => b !== dm.b);
      srcs.push(siege);
      let best = null; let ba = 0;
      for (const s of srcs) { const a = avail(s, dm.res); if (a > ba) { ba = a; best = s; } }
      if (!best || ba < 1) break;
      const v = nearestIdle(best);
      const qty = Math.min(v.cap, ba, deficit);
      if (qty < Math.min(Math.ceil(v.cap * 0.3), deficit) && best !== siege && !(best.outb[dm.res] >= outCap(S, best))) break;
      assign(v, best, dm.b, dm.res, qty);
      deficit -= qty;
    }
  }
}

/** Fait correspondre les véhicules achetés et les véhicules sur la carte. */
function syncVehicles(S) {
  const depot = find(S, 'depot'); const door = doorOf(S, depot);
  for (const f of FLEET) {
    const mine = S.vehicles.filter((v) => v.model === f.id);
    for (let i = mine.length; i < S.fleet[f.id].n; i += 1) S.vehicles.push({ id: S.nextId++, model: f.id, at: [...door], path: null, pi: 0, f: 0, job: null, line: null, load: 0, cap: capOf(S, f.id), idleT: 0 });
  }
  for (const v of S.vehicles) v.cap = capOf(S, v.model);
}

function moveVehicle(S, v, dt) {
  if (!v.path) { v.idleT += dt; if (!v.job && !v.line && v.idleT > 10) { v.state = 'idle'; const depot = find(S, 'depot'); const d = doorOf(S, depot); if (dist(v.at, d) > 0) { v.path = roadPath(S, v.at, d); v.pi = 0; v.f = 0; v.home = true; } } return; }
  let step = speedOf(S, v.model) * dt;
  while (step > 0 && v.path) {
    if (v.pi >= v.path.length - 1) { arrive(S, v); break; }
    const k = Math.min(step, 1 - v.f); v.f += k; step -= k;
    if (v.f >= 1 - 1e-9) { v.pi += 1; v.f = 0; v.at = [...v.path[v.pi]]; }
  }
}
function arrive(S, v) {
  v.path = null; v.pi = 0; v.f = 0;
  if (v.home) { v.home = false; return; }
  const j = v.job;
  if (!j) return;
  const src = byId(S, j.src); const dst = byId(S, j.dst);
  if (!src || !dst) { v.job = null; v.load = 0; return; }
  if (j.line) { arriveLine(S, v, j, src, dst); return; }
  if (j.stage === 'toSrc') {
    v.load = take(S, src, j.res, j.qty);
    if (v.load <= 0) { v.job = null; return; }
    j.qty = v.load; j.stage = 'toDst';
    v.path = roadPath(S, v.at, doorOf(S, dst)) || null;
    v.wait = 0.6;
    if (!v.path) { deliver(S, find(S, 'siege'), j.res, v.load); v.load = 0; v.job = null; }
  } else {
    deliver(S, dst, j.res, v.load);
    if (dst.type === 'chantier') emit('delivered', { res: j.res, n: v.load });
    v.load = 0; v.job = null; v.idleT = 0; v.wait = 0.6;
  }
}

// Trajet d'une ligne : attendre un chargement suffisant, puis attendre de la place à l'arrivée.
function arriveLine(S, v, j, src, dst) {
  const retry = () => { v.path = [[...v.at]]; v.pi = 0; v.f = 0; v.wait = 1; v.waitT = (v.waitT || 0) + 1; };
  if (j.stage === 'toSrc') {
    if (!lineById(S, j.line) || v.line !== j.line) { v.job = null; v.state = 'idle'; return; }
    const a = available(S, src, j.res);
    if (!(a >= v.cap || (a >= 1 && (v.waitT || 0) >= 5))) { v.state = 'load'; retry(); return; }
    v.load = take(S, src, j.res, v.cap);
    j.qty = v.load; j.stage = 'toDst'; v.state = 'carry'; v.waitT = 0;
    v.path = roadPath(S, v.at, doorOf(S, dst)) || null;
    v.wait = 0.6;
    if (!v.path) { deliver(S, find(S, 'siege'), j.res, v.load); v.load = 0; v.job = null; }
    return;
  }
  // Véhicule retiré de la ligne pendant qu'il attendait : le reste part au Siège.
  const room = v.line !== j.line && v.waitT > 0 ? 0 : roomFor(S, dst, j.res);
  if (v.line !== j.line && v.waitT > 0) { deliver(S, find(S, 'siege'), j.res, v.load); v.load = 0; }
  const n = Math.min(v.load, room);
  if (n > 0) {
    deliver(S, dst, j.res, n); v.load -= n;
    if (dst.type === 'chantier') emit('delivered', { res: j.res, n });
  }
  if (v.load > 0) { v.state = 'unload'; retry(); return; }
  v.job = null; v.idleT = 0; v.wait = 0.6; v.waitT = 0; v.state = 'go';
}

// --- Grand chantier -----------------------------------------------------------------------------

export function stageProgress(S) {
  const st = curStage(S);
  if (!st) return 1;
  const total = Object.values(st.need).reduce((a, b) => a + b, 0);
  const got = Object.entries(st.need).reduce((a, [k, n]) => a + Math.min(n, S.given[k] || 0), 0);
  return got / total;
}
function checkStage(S) {
  const st = curStage(S);
  if (!st || !Object.entries(st.need).every(([k, n]) => (S.given[k] || 0) >= n)) return;
  earn(S, st.reward * (1 + PRESTIGE_BONUS * S.meta.points));
  const prevEra = S.era;
  S.stage += 1; S.given = {};
  const next = curStage(S);
  if (S.site === 'cadarache' && next && next.era > S.era) S.era = next.era;
  const finished = !next;
  emit('stage', { stage: S.stage, name: st.name, reward: st.reward, era: S.era, newEra: S.era !== prevEra, finished });
}

// --- Contrats, imprévus --------------------------------------------------------------------------

function newContract(S) {
  const pool = Object.keys(RES).filter((r) => producers(S, r).length);
  if (!pool.length) return null;
  const res = pool[Math.floor(Math.random() * pool.length)];
  const rate = producers(S, res).reduce((a, b) => a + outputPerSec(S, b), 0);
  const qty = Math.max(5, Math.min(stockCap(S), Math.round((rate * 60) / 5) * 5));
  const k = mods(S).kstar ? 2 : 1;
  return {
    id: S.nextId++, partner: PARTNERS[Math.floor(Math.random() * PARTNERS.length)], res, qty,
    reward: Math.round(qty * sellPrice(S, res) * 3 * k * (S.weekend ? 2 : 1) + 20), stars: Math.random() < 0.3 ? 1 : 0, time: 600,
  };
}
export function deliverContract(S, id) {
  const k = S.contracts.find((x) => x.id === id);
  if (!k || S.stock[k.res] < k.qty) return false;
  S.stock[k.res] -= k.qty; earn(S, k.reward);
  ensureMeta(S); S.stats.contracts += 1; S.stars += k.stars;
  S.contracts = S.contracts.filter((x) => x !== k);
  toast(`Contrat rempli : +${Math.round(k.reward)} crédits${k.stars ? ' et 1 ⭐' : ''}.`, true);
  emit('sfx', 'coin');
  return true;
}

function tickIncidents(S, dt) {
  const m = mods(S);
  if (S.incident) {
    S.incident.left -= dt;
    if (S.incident.left <= 0) S.incident = null;
    return;
  }
  S.nextIncident -= dt;
  if (S.nextIncident > 0 || S.era < 1 && S.time < 600) return;
  S.nextIncident = 200 + Math.random() * 200;
  let inc = INCIDENTS[Math.floor(Math.random() * INCIDENTS.length)];
  if (m.quake && Math.random() < 0.5) inc = { id: 'seisme', name: 'Petit séisme', icon: '🫨', desc: 'Un bâtiment s’arrête 20 s pour vérification.', duration: 0, quake: true };
  if (m.monsoon && Math.random() < 0.5) inc = { id: 'mousson', name: 'Mousson', icon: '🌧️', desc: 'Les mines ralentissent, l’eau double l’énergie.', duration: 50, monsoon: true };
  if (m.dust && Math.random() < 0.5) inc = { id: 'poussiere', name: 'Tempête de poussière', icon: '🌪️', desc: 'Toute la production ralentit.', duration: 40, dust: true };
  if (inc.credits) { const g = Math.round(budget(S) * 60 + 50); earn(S, g); toast(`${inc.icon} ${inc.name} : +${g} crédits.`, true); return; }
  if (inc.stars) { S.stars = (S.stars || 0) + inc.stars; toast(`${inc.icon} ${inc.name} : +${inc.stars} ⭐`, true); return; }
  if (inc.quake) {
    const list = S.buildings.filter((b) => ['collector', 'factory', 'power'].includes(defOf(b).kind));
    const b = list[Math.floor(Math.random() * list.length)];
    if (b) { b.quake = 20; toast(`${inc.icon} ${inc.name} : ${defOf(b).name} vérifiée pendant 20 s.`); }
    return;
  }
  S.incident = { ...inc, left: inc.duration };
  emit('incident', S.incident);
}

// --- Recherche --------------------------------------------------------------------------------

export function buyTech(S, id) {
  const t = TECHS.find((x) => x.id === id);
  if (!t || hasTech(S, id) || S.research.pts < t.cost) { emit('sfx', 'error'); return false; }
  S.research.pts -= t.cost; S.research.done.push(id); emit('sfx', 'done');
  toast(`Découverte : ${t.name} !`, true);
  return true;
}

// --- Tick --------------------------------------------------------------------------------------

let dispatchClock = 0;
export function tick(S, dt, { offline = false } = {}) {
  S.time += dt;
  if (S.boostLeft > 0) S.boostLeft = Math.max(0, S.boostLeft - dt);
  earn(S, budget(S) * dt);
  const pw = power(S);
  S._pw = pw;
  let smoke = 0;
  for (const b of S.buildings) {
    if (b.busy) { b.busy.left -= dt; if (b.busy.left <= 0) finishBuild(S, b); continue; }
    if (b.quake > 0) { b.quake -= dt; continue; }
    const d = defOf(b);
    // Minuteries d'alerte : une bulle n'apparaît que si le souci dure.
    const or = outRes(b);
    b.fullT = or && (b.outb[or] || 0) >= outCap(S, b) ? (b.fullT || 0) + dt : 0;
    if (d.fuel) b.fuelT = Object.keys(d.fuel).some((k) => (b.inb[k] || 0) <= 0) ? (b.fuelT || 0) + dt : 0;
    if (d.kind === 'collector') {
      const cap = outCap(S, b); const cur = b.outb[d.res] || 0;
      if (cur < cap) {
        b.work += rateOf(S, b, pw) * dt;
        const whole = Math.floor(b.work);
        if (whole > 0) { b.outb[d.res] = Math.min(cap, cur + whole); b.work -= whole; if (!offline) b.made += whole; }
      }
    } else if (d.kind === 'factory') {
      const rec = d.recipe; const res = Object.keys(rec.out)[0];
      if ((b.outb[res] || 0) >= outCap(S, b)) continue;
      // Travail continu : la recette consomme à la volée ce qui est disponible.
      const want = rateOf(S, b, pw) * dt + b.work;
      const can = Math.min(want, ...Object.entries(rec.in).map(([k, n]) => (b.inb[k] || 0) / n));
      if (can <= 0) { b.starved = true; b.starveT = (b.starveT || 0) + dt; continue; }
      b.starved = can < want * 0.5;
      b.starveT = b.starved ? (b.starveT || 0) + dt : 0;
      for (const [k, n] of Object.entries(rec.in)) b.inb[k] -= can * n;
      const made = can * rec.out[res];
      b.work = 0; b.prog = (b.prog || 0) + made;
      const whole = Math.floor(b.prog);
      if (whole > 0) { b.outb[res] = (b.outb[res] || 0) + whole; b.prog -= whole; if (!offline) b.made += whole; }
    } else if (d.kind === 'power' && d.fuel) {
      for (const [k, n] of Object.entries(d.fuel)) {
        if ((b.inb[k] || 0) > 0) { b.inb[k] = Math.max(0, b.inb[k] - n * lvlPower(b) * dt); if (d.pollution) smoke += d.pollution * lvlPower(b); }
      }
    } else if (d.kind === 'lab') {
      S.research.pts += rateOf(S, b, pw) * 0.1 * dt;
    }
  }
  // Pollution douce : monte avec les centrales à charbon, redescend toute seule.
  S.pollution = Math.max(0, Math.min(100, S.pollution + (smoke * 0.03 * (hasTech(S, 'filtres') ? 0.5 : 1) - S.pollution * 0.01) * dt));
  syncVehicles(S);
  dispatchClock -= dt;
  if (dispatchClock <= 0) { dispatch(S); dispatchClock = 0.5; }
  for (const v of S.vehicles) {
    if (v.wait > 0) { v.wait -= dt; continue; }
    moveVehicle(S, v, dt);
  }
  // Contrats des partenaires
  for (const k of S.contracts) k.time -= dt;
  S.contracts = S.contracts.filter((k) => k.time > 0);
  S.contractClock -= dt;
  if (S.contracts.length < 3 && S.contractClock <= 0 && S.era >= 1) { const k = newContract(S); if (k) S.contracts.push(k); S.contractClock = 90; }
  if (!offline) tickIncidents(S, dt);
}

/** Gains hors ligne : la simulation tourne normalement pendant l'absence (2 h par défaut). */
export function catchUp(S, seconds) {
  const sec = Math.min(offlineCap(S), seconds);
  const before = S.earned; const stock = { ...S.stock };
  const step = sec > 3600 ? 2 : 1;
  for (let t = 0; t < sec; t += step) tick(S, step, { offline: true });
  return { seconds: sec, earned: S.earned - before, stock: Object.fromEntries(Object.entries(S.stock).map(([k, v]) => [k, v - (stock[k] || 0)])) };
}

// --- Fin de site, monde ----------------------------------------------------------------------------

/** Démarre un nouveau site (centrale d'un pays, puis l'espace). Garde le méta-jeu. */
export function startSite(S, site) {
  const done = [...new Set([...(S.meta.done || []), S.site])];
  const meta = { points: S.meta.points + 1, cycle: S.meta.cycle + 1, done };
  const fresh = createGame(meta, site);
  ensureMeta(S);
  Object.assign(fresh, { stars: S.stars, managers: { owned: S.managers.owned, assign: {} }, ach: S.ach, login: S.login, stats: S.stats, daily: S.daily, story: [], flags: { ...S.flags } });
  fresh.flags.siteIntro = false;
  return fresh;
}

export function sell(S, res, qty) {
  const n = Math.min(Math.floor(S.stock[res]), qty);
  if (n <= 0) return 0;
  S.stock[res] -= n; earn(S, n * sellPrice(S, res)); emit('sfx', 'coin');
  return n;
}

export { ERAS, TIER_EVERY };
