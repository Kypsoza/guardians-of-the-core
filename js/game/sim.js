// Simulation (v4, façon Production Chain Tycoon). Les ressources sont la monnaie : tout se paie
// avec le stock commun. Un bâtiment produit seulement s'il touche un entrepôt (ou une route qui
// y mène), s'il a du courant (pylônes et centrales à rayon) et si ses entrées ne manquent pas.
// Chaque niveau double la production ET la consommation. Vendre ou rétrograder rembourse tout.

import {
  MAP_N, RES, BUILDINGS, STAGES, STAGE_TIME, ZONES, UPGRADE_GROWTH, BONUS_STEP, OFFLINE_MAX, HARVEST,
  POLL_FREE, POLL_MAX_MALUS, POLL_SPAN, BONUSES, SITES, WORLD_ORDER, PRESTIGE_BONUS, plantStages, CLEAR_COST, CLEAR_GIFT, BRIDGE_COST, ERAS,
  moonStages, MOON_PREP_COST, marsStages, MARS_PREP_COST, SHOP_ITEMS,
  STORAGE_BASE, STORAGE_GROWTH, NUCLEAR_GATE, DANGER_GATE, DANGEROUS, baseLevelCap, capCategory, CAP_TIERS, CAP_NAMES, GEM_RATE, GEM_BATCH,
  MONEY_START_LEVEL, upgradeExtra, priceBase, MARKET_RECOVER_TIME, MARKET_OFFER_DURATION, MARKET_CONTRACT_DURATION,
  GEM_COOLDOWN, GEM_HOURLY_CAP, BREAKDOWN_MIN_GAP, BREAKDOWN_MAX_GAP, repairResource,
  FREE_RESEARCH, techList, techPrereqs, researchCost, researchTime, ROAD_TIERS, researchLabLevel,
} from './data.js';
import { createGame, addBuilding, zoneOf } from './world.js';

export {
  ERAS, MOON_PREP_COST, MARS_PREP_COST, SHOP_ITEMS, STORAGE_BASE, STORAGE_GROWTH, GEM_RATE, GEM_BATCH, CLEAR_COST,
  priceBase, GEM_HOURLY_CAP, techList, techPrereqs, researchCost, researchTime, ROAD_TIERS, researchLabLevel,
  capCategory, CAP_TIERS, CAP_NAMES,
};
export const bus = new EventTarget();
const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
const toast = (text, good = false) => emit('toast', { text, good });
const N = MAP_N;
const mods = (S) => SITES[S.site]?.mods || {};

// --- Accès ----------------------------------------------------------------------------------------

export const sizeOfType = (type) => BUILDINGS[type].size || 2;
export const sizeOf = (b) => sizeOfType(b.type);
export const center = (b) => ({ c: b.c + (sizeOf(b) - 1) / 2, r: b.r + (sizeOf(b) - 1) / 2 });
export const byId = (S, id) => S.buildings.find((b) => b.id === id);
export const find = (S, type) => S.buildings.find((b) => b.type === type);
export const count = (S, type) => S.buildings.filter((b) => b.type === type).length;
export const tileAt = (S, c, r) => (c >= 0 && r >= 0 && c < N && r < N ? S.tiles[r * N + c] : null);
export function buildingAt(S, c, r) { net(S); const id = S._occ.get(r * N + c); return id ? byId(S, id) : null; }
export const tierOf = (b) => (b.lvl >= 20 ? 3 : b.lvl >= 10 ? 2 : b.lvl >= 5 ? 1 : 0);
export const mainOut = (type) => Object.keys(BUILDINGS[type].prod || {})[0] || null;
export const outRes = (b) => mainOut(b.type);

export const stages = (S) => (S.site === 'cadarache' ? STAGES : S.site === 'lune' ? moonStages() : S.site === 'mars' ? marsStages() : plantStages(S.site));
export const curStage = (S) => stages(S)[S.stage] || null;
export const era = (S) => (curStage(S) || stages(S)[stages(S).length - 1]).era;
export const unlockLevel = (S) => (S.site === 'cadarache' ? S.stage : 9 + S.stage * 2);
const MOON_ONLY = new Set(['extracteur', 'raffinerie_helium']);
const MARS_ONLY = new Set(['extracteur_glace', 'usine_methane']);
// Labo de recherche : remplace le déblocage par étapes. Chaque bâtiment (sauf ceux fournis dès le
// départ) doit être recherché au labo avant de pouvoir être construit ; les sites (pays/Lune/Mars)
// gardent en plus leur propre contrainte de lieu, qui se cumule avec la recherche.
export function researched(S, type) {
  if (FREE_RESEARCH.has(type)) return true;
  return !!S.research?.done.includes(type);
}
export const hasLabo = (S) => S.buildings.some((b) => b.type === 'labo');
export const laboLevel = (S) => Math.max(0, ...S.buildings.filter((b) => b.type === 'labo' && !b.busy).map((b) => b.lvl));
export function techReady(S, type) {
  if (researched(S, type) || S.research?.active) return false;
  if (laboLevel(S) < researchLabLevel(type)) return false;
  return techPrereqs(type).every((p) => researched(S, p));
}
export function startResearch(S, type) {
  if (!hasLabo(S)) { toast('Il faut un laboratoire de recherche.'); emit('sfx', 'error'); return false; }
  if (!techReady(S, type)) return false;
  const cost = researchCost(type);
  if (!canAfford(S, cost)) { toast(`Il manque : ${missing(S, cost).map((x) => RES[x].name).join(', ')}.`); emit('sfx', 'error'); return false; }
  pay(S, cost);
  const t = researchTime(type);
  S.research.active = { type, left: t, total: t, cost };
  S.rev += 1; emit('sfx', 'build');
  return true;
}
export function roadTechReady(S) {
  const next = (S.research?.roadTier ?? 0) + 1;
  return !S.research?.active && next < ROAD_TIERS.length;
}
export function startRoadResearch(S) {
  if (!hasLabo(S)) { toast('Il faut un laboratoire de recherche.'); emit('sfx', 'error'); return false; }
  if (!roadTechReady(S)) return false;
  const tier = ROAD_TIERS[S.research.roadTier + 1];
  if (!canAfford(S, tier.cost)) { toast(`Il manque : ${missing(S, tier.cost).map((x) => RES[x].name).join(', ')}.`); emit('sfx', 'error'); return false; }
  pay(S, tier.cost);
  S.research.active = { road: true, left: tier.time, total: tier.time, cost: tier.cost };
  S.rev += 1; emit('sfx', 'build');
  return true;
}
export function roadMult(S) {
  const tier = S.research?.roadTier || 0;
  let m = 1; for (let i = 1; i <= tier; i += 1) m *= ROAD_TIERS[i].mult;
  return m;
}
// Plafond de niveau par bâtiment, relevé par les recherches d'extension (voir CAP_TIERS dans
// data.js) : le plafond de base force à occuper plusieurs zones, les recherches repoussent cette
// limite plus loin en fin de partie sans la supprimer.
export const capTierOf = (S, cat) => S.research?.capTier?.[cat] || 0;
export const capNextTier = (S, cat) => CAP_TIERS[cat][capTierOf(S, cat)] || null;
export function capResearchReady(S, cat) {
  const next = capNextTier(S, cat);
  return !!next && !S.research?.active && laboLevel(S) >= next.labLvl;
}
export function startCapResearch(S, cat) {
  if (!hasLabo(S)) { toast('Il faut un laboratoire de recherche.'); emit('sfx', 'error'); return false; }
  if (!capResearchReady(S, cat)) return false;
  const tier = capNextTier(S, cat);
  if (!canAfford(S, tier.cost)) { toast(`Il manque : ${missing(S, tier.cost).map((x) => RES[x].name).join(', ')}.`); emit('sfx', 'error'); return false; }
  pay(S, tier.cost);
  S.research.active = { cap: cat, left: tier.time, total: tier.time, cost: tier.cost };
  S.rev += 1; emit('sfx', 'build');
  return true;
}
export function levelCap(S, type) {
  const cat = capCategory(type);
  if (!cat) return Infinity;
  const tier = capTierOf(S, cat);
  let extra = 0; for (let i = 0; i < tier; i += 1) extra += CAP_TIERS[cat][i].add;
  return baseLevelCap(type) + extra;
}
function startAnyResearch(S, type) {
  if (type === '__road__') return startRoadResearch(S);
  if (type.startsWith('__cap_')) return startCapResearch(S, type.slice(6, -2));
  return startResearch(S, type);
}
// Annuler une recherche en cours (remboursée en entier, rien n'avait encore été produit), et une
// file d'attente pour enchaîner plusieurs recherches sans revenir cliquer à chaque fois.
export function cancelResearch(S) {
  if (!S.research?.active) return false;
  give(S, S.research.active.cost || {});
  S.research.active = null; S.rev += 1;
  emit('sfx', 'click');
  processResearchQueue(S);
  return true;
}
export function queueResearch(S, type) {
  if (!hasLabo(S)) { toast('Il faut un laboratoire de recherche.'); emit('sfx', 'error'); return false; }
  S.research.queue ??= [];
  if (type === '__road__') {
    if ((S.research.roadTier || 0) + 1 >= ROAD_TIERS.length || S.research.queue.includes('__road__')) return false;
  } else if (type.startsWith('__cap_')) {
    if (!capNextTier(S, type.slice(6, -2)) || S.research.queue.includes(type)) return false;
  } else if (researched(S, type) || S.research.queue.includes(type)) return false;
  if (!S.research.active) return startAnyResearch(S, type);
  S.research.queue.push(type); S.rev += 1; emit('sfx', 'click');
  return true;
}
export function dequeueResearch(S, i) {
  S.research?.queue?.splice(i, 1); S.rev += 1;
}
function researchLabel(type) {
  if (type === '__road__') return 'palier de route';
  if (type.startsWith('__cap_')) return CAP_NAMES[type.slice(6, -2)] || 'plafond';
  return BUILDINGS[type]?.name || type;
}
function processResearchQueue(S) {
  S.research.queue ??= [];
  while (!S.research.active && S.research.queue.length) {
    const next = S.research.queue.shift();
    if (!startAnyResearch(S, next)) toast(`Recherche ignorée (pas prête ou pas assez de ressources) : ${researchLabel(next)}.`);
  }
}
export const unlocked = (S, type) => (type === 'port' ? (S.site !== 'cadarache' && S.site !== 'lune' && S.site !== 'mars') && researched(S, type)
  : type === 'dome' ? (S.site === 'lune' || S.site === 'mars') && researched(S, type)
  : MOON_ONLY.has(type) ? S.site === 'lune' && researched(S, type)
  : MARS_ONLY.has(type) ? S.site === 'mars' && researched(S, type)
  : researched(S, type));
export const hasDome = (S) => S.buildings.some((b) => b.type === 'dome');
export const hasSilo = (S) => S.buildings.some((b) => b.type === 'silo');
export const hasComptoir = (S) => S.buildings.some((b) => b.type === 'comptoir');
export const zoneOwned = (S, z) => S.zones.includes(z);
export const zoneBuyable = (S, z) => !zoneOwned(S, z) && ZONES[z].era <= era(S);

// --- Réseau : occupation, raccordement aux entrepôts, couverture électrique ------------------------

export const tilesOf = (b) => { const out = []; const s = sizeOf(b); for (let r = b.r; r < b.r + s; r += 1) for (let c = b.c; c < b.c + s; c += 1) out.push([c, r]); return out; };
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export function net(S) {
  if (S._netRev === S.rev) return S._net;
  const occ = new Map();
  for (const b of S.buildings) for (const [c, r] of tilesOf(b)) occ.set(r * N + c, b.id);
  // Routes reliées : celles qui touchent un entrepôt, puis de proche en proche.
  const wh = S.buildings.filter((b) => BUILDINGS[b.type].kind === 'warehouse' && !b.busy);
  const whTile = new Set(); for (const b of wh) for (const [c, r] of tilesOf(b)) whTile.add(r * N + c);
  const roadOk = new Set(); const q = [];
  for (const i of whTile) for (const [dc, dr] of NB) {
    const c = (i % N) + dc; const r = Math.floor(i / N) + dr; const t = tileAt(S, c, r);
    if (t?.road && !roadOk.has(r * N + c)) { roadOk.add(r * N + c); q.push([c, r]); }
  }
  while (q.length) {
    const [c, r] = q.pop();
    for (const [dc, dr] of NB) { const t = tileAt(S, c + dc, r + dr); const k = (r + dr) * N + c + dc; if (t?.road && !roadOk.has(k)) { roadOk.add(k); q.push([c + dc, r + dr]); } }
  }
  const conn = new Set();
  for (const b of S.buildings) {
    if (BUILDINGS[b.type].kind === 'warehouse') { conn.add(b.id); continue; }
    if (tilesOf(b).some(([c, r]) => NB.some(([dc, dr]) => { const k = (r + dr) * N + c + dc; return c + dc >= 0 && c + dc < N && (whTile.has(k) || roadOk.has(k)); }))) conn.add(b.id);
  }
  // Électricité : elle passe par les routes (et les entrepôts). Une centrale qui touche un réseau
  // de routes l'alimente ; tout bâtiment qui touche ce réseau (ou la centrale elle-même) a du courant.
  const comp = new Map(); let nComp = 0;
  const isGrid = (c, r) => { const t = tileAt(S, c, r); return !!t && (t.road || whTile.has(r * N + c)); };
  for (let i = 0; i < N * N; i += 1) {
    const c0 = i % N; const r0 = Math.floor(i / N);
    if (comp.has(i) || !isGrid(c0, r0)) continue;
    const id = nComp++; comp.set(i, id); const st = [[c0, r0]];
    while (st.length) { const [c, r] = st.pop(); for (const [dc, dr] of NB) { const k = (r + dr) * N + c + dc; if (c + dc >= 0 && c + dc < N && !comp.has(k) && isGrid(c + dc, r + dr)) { comp.set(k, id); st.push([c + dc, r + dr]); } } }
  }
  const touching = (b) => { const out = new Set(); for (const [c, r] of tilesOf(b)) for (const [dc, dr] of NB) { const k = (r + dr) * N + c + dc; if (c + dc >= 0 && c + dc < N && comp.has(k)) out.add(comp.get(k)); } if (BUILDINGS[b.type].kind === 'warehouse') for (const [c, r] of tilesOf(b)) out.add(comp.get(r * N + c)); return out; };
  const plants = S.buildings.filter((b) => BUILDINGS[b.type].kind === 'power' && !b.busy);
  const litComp = new Set();
  for (const p of plants) for (const k of touching(p)) litComp.add(k);
  const covered = new Set(); for (const [i, k] of comp) if (litComp.has(k)) covered.add(i);
  const powered = new Set();
  for (const b of S.buildings) {
    if ([...touching(b)].some((k) => litComp.has(k))) { powered.add(b.id); continue; }
    if (plants.some((p) => p !== b && tilesOf(b).some(([c, r]) => tilesOf(p).some(([pc, pr]) => Math.abs(pc - c) + Math.abs(pr - r) === 1)))) powered.add(b.id);
  }
  const circles = []; const lit = new Set();
  S._net = { occ, conn, roadOk, covered, circles, lit, powered };
  S._occ = occ;
  S._netRev = S.rev;
  return S._net;
}
export const isConnected = (S, b) => net(S).conn.has(b.id);
export const isCovered = (S, b) => net(S).powered.has(b.id);
const needsConn = (d) => !!(d.prod || d.use);

// --- Placement ------------------------------------------------------------------------------------

const touchesRiver = (S, c, r) => NB.some(([dc, dr]) => tileAt(S, c + dc, r + dr)?.t === 'eau');
const TER_NAME = { foret: 'forêt', colline: 'colline', sable: 'banc de sable', herbe: 'prairie' };
/** Raison du refus, ou '' si l'emplacement convient (c, r = coin haut-gauche de l'emprise). */
export function placeError(S, type, c, r, ignore = null) {
  const d = BUILDINGS[type]; const s = sizeOfType(type);
  const occ = net(S).occ;
  if ((S.site === 'lune' || S.site === 'mars') && type !== 'dome' && type !== 'route' && !hasDome(S)) return 'il faut d’abord un dôme pressurisé';
  if (DANGER_GATE.includes(type) && !hasSilo(S)) return 'il faut d’abord un silo blindé pour les matières dangereuses';
  if (type === 'route') {
    const t = tileAt(S, c, r);
    if (!t) return 'hors carte';
    if (!zoneOwned(S, t.z)) return 'zone à acheter';
    if (occ.has(r * N + c)) return 'case occupée';
    if (t.obs) return 'obstacle à nettoyer';
    return t.road ? 'déjà une route' : t.t === 'ville' ? 'terrain impossible' : '';
  }
  let onCount = 0; let river = false;
  for (let rr = r; rr < r + s; rr += 1) for (let cc = c; cc < c + s; cc += 1) {
    const t = tileAt(S, cc, rr);
    if (!t) return 'hors carte';
    if (!zoneOwned(S, t.z)) return 'zone à acheter';
    if (occ.has(rr * N + cc) && occ.get(rr * N + cc) !== ignore) return 'place occupée';
    if (t.obs) return 'obstacle à nettoyer';
    if (t.road) return 'il y a une route';
    const want = d.on || 'herbe';
    if (t.t === want) onCount += 1;
    else if (t.t !== 'herbe' || want === 'herbe') return want === 'herbe' ? 'se pose sur la prairie' : `se pose sur : ${TER_NAME[want] || `gisement de ${RES[want]?.name.toLowerCase()}`}`;
    if (touchesRiver(S, cc, rr)) river = true;
  }
  if (d.on && d.on !== 'herbe' && onCount < Math.min(2, s * s)) return `se pose sur : ${TER_NAME[d.on] || `gisement de ${RES[d.on]?.name.toLowerCase()}`}`;
  if (d.river) {
    if (mods(S).noRiver) { if (type === 'moulin' || type === 'barrage') return 'pas de rivière ici'; }
    else if (!river) return 'doit toucher la Durance';
  }
  return '';
}
/** Emplacements possibles (coins haut-gauche). */
export function validTiles(S, type, ignore = null) {
  const out = [];
  for (let i = 0; i < S.tiles.length; i += 1) if (!placeError(S, type, i % N, Math.floor(i / N), ignore)) out.push([i % N, Math.floor(i / N)]);
  return out;
}
/** Coin haut-gauche à utiliser quand on touche la case (c, r) : l'emprise valide qui la contient. */
export function anchorFor(S, type, c, r, ignore = null) {
  const s = sizeOfType(type);
  let first = null;
  for (let dr = 0; dr < s; dr += 1) for (let dc = 0; dc < s; dc += 1) {
    const ac = c - dc; const ar = r - dr;
    if (!placeError(S, type, ac, ar, ignore)) return [ac, ar];
    first ??= [ac, ar];
  }
  return [c - (s > 1 ? Math.floor((s - 1) / 2) : 0), r - (s > 1 ? Math.floor((s - 1) / 2) : 0)];
}

// --- Coûts ----------------------------------------------------------------------------------------

const scale = (cost, k) => Object.fromEntries(Object.entries(cost).map(([r, n]) => [r, Math.ceil(n * k)]));
export const canAfford = (S, cost) => Object.entries(cost).every(([r, n]) => (S.stock[r] || 0) >= n - 1e-9);
export const missing = (S, cost) => Object.entries(cost).filter(([r, n]) => (S.stock[r] || 0) < n).map(([r]) => r);
function pay(S, cost) { for (const [r, n] of Object.entries(cost)) S.stock[r] = Math.max(0, (S.stock[r] || 0) - n); }
// Capacité de stockage : deux réserves séparées, chacune avec son propre niveau. Les matières
// dangereuses (DANGEROUS) sont plafonnées par le(s) silo(s) blindé(s) ; tout le reste par
// le(s) entrepôt(s). Chaque niveau du bâtiment concerné augmente sa propre capacité, et ça
// s'additionne entre plusieurs exemplaires du même bâtiment.
export function storageCap(S, res) {
  const dangerous = DANGEROUS.includes(res);
  let total = 0;
  for (const b of S.buildings) {
    if (b.busy) continue;
    const isCapBuilding = dangerous ? b.type === 'silo' : BUILDINGS[b.type].kind === 'warehouse';
    if (isCapBuilding) total += STORAGE_BASE * STORAGE_GROWTH ** (b.lvl - 1);
  }
  return total || STORAGE_BASE;
}
function give(S, gift) {
  for (const [r, n] of Object.entries(gift)) { const cap = storageCap(S, r); S.stock[r] = Math.min(cap, (S.stock[r] || 0) + n); know(S, r); }
}
const addTo = (acc, cost, k = 1) => { for (const [r, n] of Object.entries(cost)) acc[r] = (acc[r] || 0) + n * k; };
export const buildCost = (S, type) => (S.free?.[type] ? {} : scale(BUILDINGS[type].cost || {}, BUILDINGS[type].growth ** count(S, type)));
export function upgradeCost(S, b) {
  const cost = scale(BUILDINGS[b.type].cost, UPGRADE_GROWTH ** b.lvl);
  addTo(cost, upgradeExtra(b.type, b.lvl + 1));
  return cost;
}
export function downgradeRefund(S, b) {
  if (b.lvl <= 1) return {};
  const cost = scale(BUILDINGS[b.type].cost, UPGRADE_GROWTH ** (b.lvl - 1));
  addTo(cost, upgradeExtra(b.type, b.lvl));
  return cost;
}
export const levelMult = (b) => 2 ** (b.lvl - 1);
const RARE = ['outils', 'electronique', 'supra'];
export function bonusCost(S, type) {
  const k = S.bonusUp[type] || 0; const tier = Math.max(...Object.keys(BUILDINGS[type].prod || BUILDINGS[type].use || { bois: 1 }).map((r) => RES[r].tier));
  const res = RARE[tier >= 8 ? 2 : tier >= 5 ? 1 : 0];
  return { [res]: Math.ceil((res === 'outils' ? 25 : res === 'electronique' ? 60 : 120) * 2.4 ** k) };
}
export const bonusUnlocked = (S) => (S.stock.outils || 0) > 0 || unlocked(S, 'atelier');
export function clearCost(S, c, r) { const t = tileAt(S, c, r); return CLEAR_COST[Math.min(CLEAR_COST.length - 1, ZONES[t.z].era)]; }
export function clearGift(S, c, r) { const t = tileAt(S, c, r); if (!t?.obs) return {}; return { [t.obs === 'rocher' ? 'pierre' : 'bois']: CLEAR_GIFT[Math.min(CLEAR_GIFT.length - 1, ZONES[t.z].era)] }; }
export const bridgeCost = () => BRIDGE_COST;
export const zoneCost = (S, z) => ZONES[z].cost;

// --- Actions --------------------------------------------------------------------------------------

export function build(S, type, c, r) {
  const d = BUILDINGS[type];
  if (!unlocked(S, type)) { toast('Pas encore débloqué.'); emit('sfx', 'error'); return null; }
  const err = placeError(S, type, c, r);
  if (err) { toast(`Impossible ici : ${err}.`); emit('sfx', 'error'); return null; }
  if (type === 'route') {
    const t = tileAt(S, c, r);
    if (t.t === 'eau') { // pont
      if (!canAfford(S, BRIDGE_COST)) { toast(`Un pont coûte ${Object.entries(BRIDGE_COST).map(([k, n]) => `${n} ${RES[k].name.toLowerCase()}`).join(' et ')}.`); emit('sfx', 'error'); return null; }
      pay(S, BRIDGE_COST); t.bridge = true;
    }
    t.road = true; S.rev += 1; emit('sfx', 'click'); return true;
  }
  const cost = buildCost(S, type);
  if (!canAfford(S, cost)) { toast(`Il manque : ${missing(S, cost).map((x) => RES[x].name).join(', ')}.`); emit('sfx', 'error'); return null; }
  pay(S, cost);
  if (S.free?.[type]) S.free[type] -= 1;
  const b = addBuilding(S, type, c, r);
  b.spent = { ...cost };
  if (d.time) { const t = d.time * (mods(S).lowGrav ? 0.75 : 1); b.busy = { left: t, total: t }; }
  S.stats.built[type] = (S.stats.built[type] || 0) + 1;
  dailyCheck(S).build += 1;
  for (const k of Object.keys(d.prod || {})) know(S, k);
  emit('sfx', 'build'); emit('built', { b });
  return b;
}
/** Déplacer un bâtiment : gratuit, il garde son niveau. */
export function moveBuilding(S, b, c, r) {
  if (BUILDINGS[b.type].fixed || b.busy) return false;
  const err = placeError(S, b.type, c, r, b.id);
  if (err) { toast(`Impossible ici : ${err}.`); emit('sfx', 'error'); return false; }
  b.c = c; b.r = r; S.rev += 1; emit('sfx', 'build');
  return true;
}
export function removeRoad(S, c, r) { const t = tileAt(S, c, r); if (t?.road) { if (t.bridge) { give(S, BRIDGE_COST); t.bridge = false; } t.road = false; S.rev += 1; return true; } return false; }

export function upgrade(S, b) {
  if (b.busy) return false;
  if (b.lvl >= levelCap(S, b.type)) { toast('Niveau maximum atteint ici : construis-en un autre ailleurs.'); emit('sfx', 'error'); return false; }
  const cost = upgradeCost(S, b);
  if (!canAfford(S, cost)) { toast(`Il manque : ${missing(S, cost).map((x) => RES[x].name).join(', ')}.`); emit('sfx', 'error'); return false; }
  pay(S, cost); addTo(b.spent, cost); b.lvl += 1;
  b.busy = { left: Math.min(10, 1 + b.lvl * 0.5), total: Math.min(10, 1 + b.lvl * 0.5), kind: 'up' };
  S.rev += 1;
  dailyCheck(S).upgrade += 1;
  emit('sfx', 'upgrade'); emit('upgraded', { b });
  return true;
}
export function downgrade(S, b) {
  if (b.lvl <= 1 || b.busy) return false;
  const ref = downgradeRefund(S, b);
  give(S, ref); addTo(b.spent, ref, -1); b.lvl -= 1; S.rev += 1;
  emit('sfx', 'click');
  return true;
}
// Rétrograde au plafond un bâtiment amélioré avant l'ajout des plafonds de niveau, et rembourse
// tout ce que les niveaux au-delà du plafond avaient coûté (appelé une fois au chargement).
export function capLevels(S) {
  for (const b of S.buildings) {
    const cap = levelCap(S, b.type);
    if (!Number.isFinite(cap) || b.lvl <= cap) continue;
    const refund = {};
    for (let lv = cap; lv < b.lvl; lv += 1) { addTo(refund, scale(BUILDINGS[b.type].cost, UPGRADE_GROWTH ** lv)); addTo(refund, upgradeExtra(b.type, lv + 1)); }
    give(S, refund); addTo(b.spent, refund, -1); b.lvl = cap; S.rev += 1;
  }
}
export const sellRefund = (b) => Object.fromEntries(Object.entries(b.spent || {}).filter(([, n]) => n > 0.5).map(([r, n]) => [r, Math.floor(n)]));
export function sell(S, b) {
  if (BUILDINGS[b.type].fixed) return false;
  give(S, sellRefund(b));
  S.buildings = S.buildings.filter((x) => x !== b); S.rev += 1;
  emit('sfx', 'click');
  return true;
}
export function buyBonus(S, type) {
  const cost = bonusCost(S, type);
  if (!canAfford(S, cost)) { toast(`Il manque : ${missing(S, cost).map((x) => RES[x].name).join(', ')}.`); emit('sfx', 'error'); return false; }
  pay(S, cost); S.bonusUp[type] = (S.bonusUp[type] || 0) + 1; emit('sfx', 'upgrade');
  return true;
}
export function buyZone(S, z) {
  if (!zoneBuyable(S, z)) return false;
  const cost = zoneCost(S, z);
  if (!canAfford(S, cost)) { toast(`Il manque : ${missing(S, cost).map((x) => RES[x].name).join(', ')}.`); emit('sfx', 'error'); return false; }
  pay(S, cost); S.zones.push(z); S.rev += 1;
  emit('sfx', 'done'); emit('zone', { z });
  return true;
}
export function giveZone(S, z) { if (!zoneOwned(S, z)) { S.zones.push(z); S.rev += 1; emit('zone', { z }); } }

// --- Aménagement du terrain : raser une forêt/colline pour construire où on veut, ou replanter
// une forêt sur la prairie pour choisir soi-même où poser une scierie. Les gisements de minerai ne
// se rasent pas (ressource précieuse, pas juste du décor). Même coût que nettoyer un obstacle, selon
// l'ère de la zone ; replanter coûte un peu de bois, fixe.
export const CLEARABLE_TERRAIN = ['foret', 'colline'];
export function terrainClearCost(S, c, r) { const t = tileAt(S, c, r); return CLEAR_COST[Math.min(CLEAR_COST.length - 1, ZONES[t.z].era)]; }
export function clearTerrain(S, c, r) {
  const t = tileAt(S, c, r);
  if (!t || !CLEARABLE_TERRAIN.includes(t.t) || !zoneOwned(S, t.z) || net(S).occ.has(r * N + c)) return false;
  const cost = terrainClearCost(S, c, r);
  if (!canAfford(S, cost)) { toast(`Il manque : ${missing(S, cost).map((x) => RES[x].name).join(', ')}.`); emit('sfx', 'error'); return false; }
  pay(S, cost); t.t = 'herbe'; S.rev += 1; emit('sfx', 'build');
  return true;
}
export const PLANT_COST = { bois: 60 };
export function plantForest(S, c, r) {
  const t = tileAt(S, c, r);
  if (!t || t.t !== 'herbe' || t.obs || t.road || !zoneOwned(S, t.z) || net(S).occ.has(r * N + c)) return false;
  if (!canAfford(S, PLANT_COST)) { toast(`Il manque : ${missing(S, PLANT_COST).map((x) => RES[x].name).join(', ')}.`); emit('sfx', 'error'); return false; }
  pay(S, PLANT_COST); t.t = 'foret'; S.rev += 1; emit('sfx', 'build');
  return true;
}
export function clearObstacle(S, c, r) {
  const t = tileAt(S, c, r); if (!t?.obs || !zoneOwned(S, t.z)) return false;
  const cost = clearCost(S, c, r);
  if (!canAfford(S, cost)) { toast(`Il manque : ${missing(S, cost).map((x) => RES[x].name).join(', ')}.`); emit('sfx', 'error'); return false; }
  const gift = clearGift(S, c, r);
  pay(S, cost); give(S, gift); t.obs = null; S.rev += 1; emit('sfx', 'build');
  return gift;
}
/** Récolte à la main sur une forêt, une colline ou un banc de sable. */
export function harvest(S, c, r) {
  const t = tileAt(S, c, r);
  const res = { foret: 'bois', colline: 'pierre', sable: 'sable' }[t?.t];
  if (!res || !zoneOwned(S, t.z) || net(S).occ.has(r * N + c)) return null;
  if (res === 'sable' && !unlocked(S, 'sabliere')) return null;
  const n = HARVEST * (1 + S.stage);
  give(S, { [res]: n }); S.stats.harvest += 1; emit('sfx', 'coin');
  return { res, n };
}
// Dernière étape d'une centrale à l'étranger : il faut un port pour expédier la centrale terminée.
export const needsPort = (S) => S.site !== 'cadarache' && S.site !== 'lune' && S.site !== 'mars' && S.stage === stages(S).length - 1;
export const hasPort = (S) => S.buildings.some((b) => b.type === 'port');
export function stageReady(S) {
  const st = curStage(S);
  return !!st && !S.stageBusy && canAfford(S, st.need) && !(needsPort(S) && !hasPort(S));
}
export function payStage(S) {
  const st = curStage(S);
  if (!st || S.stageBusy) return false;
  if (needsPort(S) && !hasPort(S)) { toast('Il faut d’abord construire un port d’expédition.'); emit('sfx', 'error'); return false; }
  if (!canAfford(S, st.need)) { toast(`Il manque : ${missing(S, st.need).map((x) => RES[x].name).join(', ')}.`); emit('sfx', 'error'); return false; }
  pay(S, st.need); S.stageBusy = { left: STAGE_TIME, total: STAGE_TIME }; emit('sfx', 'build');
  return true;
}
// Échange de technologie : une offre unique par pays, proposée une fois la 1ʳᵉ étape de sa centrale finie.
export function techOffer(S) {
  if (S.site === 'cadarache' || S.site === 'lune' || S.site === 'mars' || S.techOfferUsed) return null;
  const st = curStage(S); if (!st) return null;
  const res = Object.keys(st.need)[0];
  const amount = Math.round(st.need[res] * 0.3);
  const costRes = Object.keys(st.need).find((r) => r !== res) || (res === 'beton' ? 'acier' : 'beton');
  const cost = Math.round(amount * 1.4);
  return { res, amount, costRes, cost };
}
export function acceptTechOffer(S) {
  const o = techOffer(S); if (!o) return false;
  if (!canAfford(S, { [o.costRes]: o.cost })) { toast(`Il manque : ${RES[o.costRes].name}.`); emit('sfx', 'error'); return false; }
  pay(S, { [o.costRes]: o.cost }); give(S, { [o.res]: o.amount });
  S.techOfferUsed = true; S.meta.rep[S.site] = (S.meta.rep[S.site] || 0) + 1; S.rev += 1; emit('sfx', 'done');
  return true;
}
export function declineTechOffer(S) { S.techOfferUsed = true; S.rev += 1; }
export function claimBonus(S) {
  const bo = S.bonus.active; if (!bo) return null;
  S.bonus.active = null;
  const def = BONUSES.find((x) => x.id === bo.id);
  if (def.boost) { S.boostLeft = def.duration; emit('sfx', 'done'); return { def }; }
  // Coffre / livraison : quelques minutes de production des ressources principales.
  const f = flow(S); const gift = {};
  const secs = bo.id === 'coffre' ? 120 : 90;
  const list = Object.keys(f.prod).filter((r) => f.prod[r] > 0).sort((a, b) => RES[b].tier - RES[a].tier).slice(0, 3);
  for (const r of list) gift[r] = Math.ceil(f.prod[r] * secs);
  if (!list.length) { gift.bois = 30; gift.pierre = 30; }
  give(S, gift); emit('sfx', 'done');
  return { def, gift };
}

// --- Gemmes et boutique (monnaie en jeu uniquement) ---------------------------------------------------

// Change une ressource contre un lot fixe de gemmes. Le taux ne bouge jamais (ni avec le temps,
// ni avec le nombre d'échanges déjà faits) : plus la ressource est avancée, moins il en faut.
// Pour éviter de vider un stock immense d'un coup contre une pile de gemmes : un seul échange par
// ressource toutes les GEM_COOLDOWN secondes, et un plafond de gemmes par échange sur 1 h glissante.
export function gemRateOf(res) { return GEM_RATE[res] || null; }
function gemWindow(S) {
  S.gemWindow ??= { amount: 0, since: S.time };
  if (S.time - S.gemWindow.since >= 3600) S.gemWindow = { amount: 0, since: S.time };
  return S.gemWindow;
}
export function gemCooldownLeft(S, res) { S.gemCooldown ??= {}; return Math.max(0, (S.gemCooldown[res] || 0) - S.time); }
export function canExchangeGems(S, res) {
  const rate = gemRateOf(res);
  if (rate == null || (S.stock[res] || 0) < rate) return false;
  if (gemCooldownLeft(S, res) > 0) return false;
  if (gemWindow(S).amount + GEM_BATCH > GEM_HOURLY_CAP) return false;
  return true;
}
export function exchangeForGems(S, res) {
  const rate = gemRateOf(res);
  if (rate == null || (S.stock[res] || 0) < rate) { toast('Pas assez pour cet échange.'); emit('sfx', 'error'); return false; }
  S.gemCooldown ??= {};
  if (gemCooldownLeft(S, res) > 0) { toast(`Encore ${Math.ceil(gemCooldownLeft(S, res))} s avant de rééchanger cette ressource.`); emit('sfx', 'error'); return false; }
  const w = gemWindow(S);
  if (w.amount + GEM_BATCH > GEM_HOURLY_CAP) { toast('Plafond de gemmes atteint pour cette heure : reviens plus tard.'); emit('sfx', 'error'); return false; }
  S.stock[res] -= rate;
  give(S, { gemme: GEM_BATCH });
  S.gemCooldown[res] = S.time + GEM_COOLDOWN;
  w.amount += GEM_BATCH;
  S.rev += 1; emit('sfx', 'done');
  return true;
}

export function buyShopItem(S, id) {
  const item = SHOP_ITEMS.find((x) => x.id === id); if (!item) return false;
  const cost = { gemme: item.gems };
  if (!canAfford(S, cost)) { toast(`Il manque ${item.gems - Math.floor(S.stock.gemme || 0)} gemmes.`); emit('sfx', 'error'); return false; }
  pay(S, cost);
  if (item.kind === 'boost') S.boostLeft = (S.boostLeft || 0) + item.mins * 60;
  else if (item.kind === 'buildboost') S.buildBoostLeft = (S.buildBoostLeft || 0) + item.mins * 60;
  else if (item.kind === 'skip') {
    const secs = item.mins * 60;
    for (const b of S.buildings) if (b.busy) b.busy.left = Math.max(0, b.busy.left - secs);
    if (S.stageBusy) S.stageBusy.left = Math.max(0, S.stageBusy.left - secs);
  } else if (item.kind === 'gift') {
    const f = flow(S); const gift = {};
    for (const [r, n] of Object.entries(f.prod)) if (n > 0) gift[r] = Math.ceil(n * item.mins * 60);
    if (!Object.keys(gift).length) { gift.bois = 60; gift.pierre = 60; }
    give(S, gift);
  } else if (item.kind === 'stage_gift') {
    const need = curStage(S)?.need; if (!need) return false;
    const gift = {}; for (const [r, n] of Object.entries(need)) gift[r] = Math.ceil(n * 0.2);
    give(S, gift);
  }
  S.rev += 1; emit('sfx', 'done');
  return true;
}

// --- Production -------------------------------------------------------------------------------------

function know(S, r) { if (!S.known.includes(r)) S.known.push(r); }
export const knownRes = (S) => [...S.known].sort((a, b) => RES[a].tier - RES[b].tier);
// Bonus de grappe : des bâtiments du même type construits les uns près des autres se boostent
// un peu entre eux (jusqu'à 3 voisins), pour encourager à regrouper plutôt qu'à tout disperser.
const CLUSTER_RADIUS = 3;
const CLUSTER_STEP = 0.1;
const CLUSTER_MAX = 3;
function clusterBonus(S, b) {
  const c0 = center(b);
  let n = 0;
  for (const o of S.buildings) {
    if (o === b || o.type !== b.type || o.broken) continue;
    const c1 = center(o);
    if (Math.max(Math.abs(c0.c - c1.c), Math.abs(c0.r - c1.r)) <= CLUSTER_RADIUS) n += 1;
    if (n >= CLUSTER_MAX) break;
  }
  return 1 + CLUSTER_STEP * Math.min(CLUSTER_MAX, n);
}
// Météo : des passages ponctuels et annoncés à l'avance qui boostent ou freinent les bâtiments
// liés à l'eau et à l'agriculture, purement décoratif pour tous les autres.
export const WEATHER_TYPES = {
  pluie: { name: 'Pluie', icon: '🌧️', mult: { ferme: 1.3, moulin: 1.2, barrage: 1.2 } },
  secheresse: { name: 'Sécheresse', icon: '☀️', mult: { ferme: 0.6, moulin: 0.8, barrage: 0.8 } },
};
const WEATHER_WARN = 60; // secondes d'annonce avant l'arrivée
const WEATHER_DURATION = 150;
function weatherMult(S, b) { const w = S.weather?.active; return w ? (WEATHER_TYPES[w.kind]?.mult[b.type] ?? 1) : 1; }
export function weatherTick(S, dt, quiet = false) {
  S.weather ??= { active: null, upcoming: null, next: 150 + Math.random() * 150 };
  const w = S.weather;
  if (w.active) { w.active.left -= dt; if (w.active.left <= 0) { w.active = null; w.next = 240 + Math.random() * 240; } return; }
  if (w.upcoming) {
    w.upcoming.left -= dt;
    if (w.upcoming.left <= 0) {
      const kind = w.upcoming.kind; w.active = { kind, left: WEATHER_DURATION, total: WEATHER_DURATION }; w.upcoming = null;
      if (!quiet) emit('weather', { kind: 'start', type: kind });
    }
    return;
  }
  if (S.site !== 'cadarache') return; // décor local à Cadarache pour l'instant
  if ((w.next -= dt) <= 0) {
    const kinds = Object.keys(WEATHER_TYPES); const kind = kinds[Math.floor(Math.random() * kinds.length)];
    w.upcoming = { kind, left: WEATHER_WARN, total: WEATHER_WARN };
    if (!quiet) emit('weather', { kind: 'warn', type: kind });
  }
}
const prodMult = (S, b, malus) => {
  let m = (1 - malus) * (S.boostLeft > 0 ? 2 : 1) * (1 + BONUS_STEP * (S.bonusUp[b.type] || 0)) * (1 + PRESTIGE_BONUS * (S.meta.points || 0)) * (S.diplo?.active?.mult ?? 1) * (S.hazmat?.incident?.mult ?? 1) * (S.site !== 'cadarache' ? 1.05 : 1) * clusterBonus(S, b) * weatherMult(S, b) * roadMult(S);
  if (mods(S).monsoon && b.type === 'ferme') m *= 2;
  if (mods(S).stellarator) m *= 1.2;
  return m;
};
const ACTIVE = new Set(['gather', 'factory', 'power']);

/** Calcule l'efficacité de chaque bâtiment (0 à 1) et les flux par seconde, sans rien appliquer. */
export function solve(S, dt = 1) {
  const nt = net(S); const md = mods(S);
  const list = S.buildings.filter((b) => ACTIVE.has(BUILDINGS[b.type].kind));
  const st = new Map();
  for (const b of list) {
    const d = BUILDINGS[b.type];
    const conn = !needsConn(d) || nt.conn.has(b.id);
    const cov = !d.kw || isCovered(S, b);
    const ok = !b.busy && !b.broken && conn && cov;
    st.set(b.id, { b, d, m: levelMult(b), conn, cov, eIn: ok ? 1 : 0, e: 0, miss: null, pr: 1 });
  }
  // Pollution (douce) : d'après les bâtiments qui tournent au tour précédent.
  const pollK = md.cleanAir ? 2 : 1;
  // Le reboisement (gratuit, aucune consommation) ne doit presque rien gagner à monter en niveau,
  // sinon un seul exemplaire poussé à fond annule toute la pollution à lui seul : montée très lente
  // et plafonnée. Les filtres (qui consomment de l'électricité) gardent le doublement normal par
  // niveau : les améliorer force à faire grandir le réseau électrique en retour.
  const greenMult = (b) => (b.type === 'reforestation' ? Math.min(3, 1 + (b.lvl - 1) * 0.2) : levelMult(b));
  let poll = S.hazmat?.poll || 0;
  for (const b of list) { const bd = BUILDINGS[b.type]; poll += (bd.poll || 0) * (bd.cat === 'green' ? greenMult(b) : levelMult(b)) * (b.e || 0) * pollK; }
  const malus = POLL_MAX_MALUS * Math.max(0, Math.min(1, (poll - POLL_FREE) / POLL_SPAN));
  let prod = {}; let use = {}; let supply = 0; let demand = 0; let pr = 1;
  const cold = md.cold ? 1.3 : 1;
  const cap = (res) => storageCap(S, res);
  for (let it = 0; it < 7; it += 1) {
    supply = 0; demand = 0;
    for (const x of st.values()) {
      if (x.d.power && x.eIn > 0) supply += x.d.power * x.m * x.eIn * prodMult(S, x.b, 0);
      if (x.d.kw && x.eIn > 0) demand += x.d.kw * x.m * x.eIn * cold;
    }
    pr = demand > 0 ? Math.min(1, supply / demand) : 1;
    prod = {}; use = {};
    for (const x of st.values()) {
      x.e = x.eIn * (x.d.kw ? pr : 1);
      if (x.e <= 0) continue;
      const pm = prodMult(S, x.b, malus);
      for (const [r, n] of Object.entries(x.d.prod || {})) prod[r] = (prod[r] || 0) + n * x.m * x.e * pm;
      for (const [r, n] of Object.entries(x.d.use || {})) use[r] = (use[r] || 0) + n * x.m * x.e;
    }
    const ratio = {};
    for (const [r, u] of Object.entries(use)) { const avail = (S.stock[r] || 0) / dt + (prod[r] || 0); ratio[r] = avail >= u - 1e-9 ? 1 : Math.max(0, avail / u); }
    // Stockage plein : une production qui ferait dépasser la capacité de l'entrepôt est freinée,
    // exactement comme une entrée qui manque.
    const capRatio = {};
    for (const [r, n] of Object.entries(prod)) {
      if (n <= 0) continue;
      const headroom = Math.max(0, cap(r) - (S.stock[r] || 0));
      capRatio[r] = n * dt > headroom + 1e-9 ? headroom / (n * dt) : 1;
    }
    let changed = false;
    for (const x of st.values()) {
      if (x.eIn <= 0) continue;
      let k = 1; let miss = null; let full = null;
      if (x.d.use) for (const r of Object.keys(x.d.use)) if (ratio[r] < k) { k = ratio[r]; miss = r; }
      if (x.d.prod) for (const r of Object.keys(x.d.prod)) if ((capRatio[r] ?? 1) < k) { k = capRatio[r]; full = r; }
      if (k < 0.999) { x.eIn *= k; x.miss = miss; x.full = full; changed = true; }
    }
    if (!changed) break;
  }
  for (const x of st.values()) x.pr = x.d.kw ? pr : 1;
  return { st, prod, use, supply, demand, pr, poll, malus, cap };
}
export function flow(S) { if (!S._flow) S._flow = solve(S, 0.1); return S._flow; }
export const status = (S, b) => flow(S).st.get(b.id) || null;

export function tick(S, dt, quiet = false) {
  S.time += dt;
  // Chantiers des bâtiments
  const buildDt = dt * (S.buildBoostLeft > 0 ? 2 : 1);
  for (const b of S.buildings) {
    if (!b.busy) continue;
    b.busy.left -= buildDt;
    if (b.busy.left <= 0) { const kind = b.busy.kind; b.busy = null; S.rev += 1; if (!quiet) emit(kind === 'up' ? 'upgradedone' : 'builddone', { b }); }
  }
  const f = solve(S, dt);
  S._flow = f;
  for (const [r, n] of Object.entries(f.prod)) { S.stock[r] = Math.min(f.cap(r), (S.stock[r] || 0) + n * dt); S.stats.made[r] = (S.stats.made[r] || 0) + n * dt; know(S, r); }
  for (const [r, n] of Object.entries(f.use)) S.stock[r] = Math.max(0, (S.stock[r] || 0) - n * dt);
  for (const x of f.st.values()) { x.b.e = x.e; const o = outRes(x.b); if (o && x.e > 0) x.b.made += (x.d.prod[o] * x.m * x.e) * dt; }
  S.pollution = f.poll;
  if (S.boostLeft > 0) S.boostLeft = Math.max(0, S.boostLeft - dt);
  if (S.buildBoostLeft > 0) S.buildBoostLeft = Math.max(0, S.buildBoostLeft - dt);
  // Étape du grand chantier en construction
  if (S.stageBusy) {
    S.stageBusy.left -= buildDt;
    if (S.stageBusy.left <= 0) {
      const done = curStage(S); const before = unlockLevel(S); const eraBefore = era(S);
      S.stageBusy = null; S.stage += 1; S.rev += 1;
      if (S.site !== 'cadarache' && S.site !== 'lune' && S.site !== 'mars') S.meta.rep[S.site] = (S.meta.rep[S.site] || 0) + 1;
      const fresh = Object.keys(BUILDINGS).filter((k) => { const u = BUILDINGS[k].unlock; return u != null && u > before && u <= unlockLevel(S); });
      const finished = !curStage(S);
      if (finished && S.site === 'lune') S.meta.moonDone = true;
      if (finished && S.site === 'mars') S.meta.marsDone = true;
      const offer = (S.site !== 'cadarache' && S.site !== 'lune' && S.site !== 'mars' && S.stage === 1 && !S.techOfferUsed) ? techOffer(S) : null;
      emit('stage', { stage: S.stage, name: done.name, era: era(S), newEra: !finished && era(S) !== eraBefore, finished, fresh, offer });
    }
  }
  // Bonus ponctuels
  if (!quiet) {
    if (S.bonus.active) { S.bonus.active.left -= dt; if (S.bonus.active.left <= 0) S.bonus.active = null; }
    else if ((S.bonus.next -= dt) <= 0) spawnBonus(S);
  }
  // Diplomatie (tensions / conseil international), pays seulement
  if (!quiet && S.site !== 'cadarache' && S.site !== 'lune' && S.site !== 'mars') {
    if (S.diplo.active) { S.diplo.active.left -= dt; if (S.diplo.active.left <= 0) S.diplo.active = null; }
    else if (!S.diplo.choice && (S.diplo.next -= dt) <= 0) spawnDiplo(S);
  }
  // Risque des matières dangereuses : jamais au hasard, seulement si des bâtiments dangereux
  // tournent sans silo pour les contenir (silo vendu, ou jamais reconstruit après démolition).
  hazmatTick(S, dt, quiet);
  marketTick(S, dt, quiet);
  breakdownTick(S, dt, quiet);
  weatherTick(S, dt, quiet);
  challengeTick(S, dt, quiet);
  // Labo de recherche
  S.research ??= { done: [], active: null, roadTier: 0, queue: [], capTier: {} };
  S.research.queue ??= [];
  S.research.capTier ??= {};
  if (S.research.active) {
    S.research.active.left -= dt;
    if (S.research.active.left <= 0) {
      const done = S.research.active;
      if (done.road) S.research.roadTier = (S.research.roadTier || 0) + 1;
      else if (done.cap) S.research.capTier[done.cap] = (S.research.capTier[done.cap] || 0) + 1;
      else S.research.done.push(done.type);
      S.research.active = null; S.rev += 1;
      if (!quiet) emit('research', { road: !!done.road, cap: done.cap || null, type: done.type });
      processResearchQueue(S);
    }
  }
}
// Pannes aléatoires : un bâtiment en activité tombe en panne de temps en temps (jamais plus d'un
// à la fois), et doit être réparé avec une ressource qu'il ne produit/n'utilise pas lui-même.
const BREAKDOWN_EXEMPT_CAT = new Set(['green', 'logi']);
export function breakdownTick(S, dt, quiet = false) {
  S.breakdown ??= { next: BREAKDOWN_MIN_GAP + Math.random() * (BREAKDOWN_MAX_GAP - BREAKDOWN_MIN_GAP) };
  const bk = S.breakdown;
  if (S.buildings.some((b) => b.broken)) return;
  if ((bk.next -= dt) > 0) return;
  bk.next = BREAKDOWN_MIN_GAP + Math.random() * (BREAKDOWN_MAX_GAP - BREAKDOWN_MIN_GAP);
  const candidates = S.buildings.filter((b) => !b.broken && !b.busy && ACTIVE.has(BUILDINGS[b.type].kind) && !BREAKDOWN_EXEMPT_CAT.has(BUILDINGS[b.type].cat));
  if (!candidates.length) return;
  const b = candidates[Math.floor(Math.random() * candidates.length)];
  const res = repairResource(b.type);
  const cost = Math.max(10, Math.round(20 * 1.4 ** (b.lvl - 1)));
  b.broken = { res, cost };
  if (!quiet) emit('breakdown', { b });
}
export function repairBuilding(S, id) {
  const b = S.buildings.find((x) => x.id === id);
  if (!b?.broken) return false;
  const { res, cost } = b.broken;
  if ((S.stock[res] || 0) < cost) { toast(`Il manque ${Math.ceil(cost - (S.stock[res] || 0))} ${RES[res].name.toLowerCase()} pour réparer.`); emit('sfx', 'error'); return false; }
  S.stock[res] -= cost; b.broken = null; S.rev += 1;
  emit('sfx', 'done'); emit('repaired', { b });
  return true;
}
const HAZMAT_DELAY = 20; // secondes sans silo avant que l'incident ne se déclenche
export function hazmatTick(S, dt, quiet = false) {
  S.hazmat ??= { risk: 0, incident: null, poll: 0 };
  const h = S.hazmat;
  const danger = S.buildings.some((b) => DANGER_GATE.includes(b.type));
  const silo = hasSilo(S);
  if (danger && !silo) {
    h.risk += dt;
    if (h.risk >= HAZMAT_DELAY && !h.incident) {
      h.incident = { mult: 0.6 };
      h.poll = (h.poll || 0) + 8;
      if (!quiet) emit('hazmat', { kind: 'incident' });
    }
  } else {
    h.risk = 0;
    if (silo && h.incident) { h.incident = null; if (!quiet) emit('hazmat', { kind: 'resolved' }); }
  }
  if (h.poll > 0) h.poll = Math.max(0, h.poll - dt * (8 / 150));
}

// --- Comptoir (vente/achat contre de l'argent, prix dynamique, contrats) --------------------------

const MARKET_BUY_MARKUP = 1.15; // acheter coûte un peu plus cher que vendre, pour éviter l'aller-retour gratuit
const marketable = (res) => res !== 'argent' && res !== 'gemme';
export function marketMult(S, res) { return S.market.mult[res] ?? 1; }
export function marketPrice(S, res) { return Math.max(1, Math.round(priceBase(res) * marketMult(S, res))); }
function nudgeMarket(S, res, qty, dir) {
  const impactScale = Math.max(20, priceBase(res) * 15);
  const delta = Math.min(0.5, (qty / impactScale) * 0.15) * dir;
  S.market.mult[res] = Math.max(0.35, Math.min(2.5, marketMult(S, res) + delta));
}
export function sellAtMarket(S, res, qty) {
  if (!hasComptoir(S) || !marketable(res)) return 0;
  qty = Math.min(qty, S.stock[res] || 0);
  if (qty <= 0) return 0;
  const revenue = Math.round(qty * marketPrice(S, res));
  S.stock[res] = Math.max(0, (S.stock[res] || 0) - qty);
  give(S, { argent: revenue }); nudgeMarket(S, res, qty, -1); know(S, 'argent'); S.rev += 1;
  dailyCheck(S).sell += revenue;
  emit('sfx', 'click');
  return revenue;
}
export function buyAtMarket(S, res, qty) {
  if (!hasComptoir(S) || !marketable(res)) return 0;
  const cost = Math.round(qty * marketPrice(S, res) * MARKET_BUY_MARKUP);
  if (!canAfford(S, { argent: cost })) { toast('Pas assez d’argent.'); emit('sfx', 'error'); return 0; }
  pay(S, { argent: cost }); give(S, { [res]: qty }); nudgeMarket(S, res, qty, 1); S.rev += 1;
  emit('sfx', 'build');
  return qty;
}
export function acceptMarketOffer(S) {
  if (!S.market.offer) return false;
  const { res, price } = S.market.offer;
  S.market.contract = { res, price, left: MARKET_CONTRACT_DURATION, total: MARKET_CONTRACT_DURATION };
  S.market.offer = null; S.rev += 1;
  emit('sfx', 'confirm');
  return true;
}
export function declineMarketOffer(S) {
  if (!S.market.offer) return false;
  S.market.offer = null; S.market.offerTimer = 60; S.rev += 1;
  return true;
}
export function sellToContract(S, qty) {
  const c = S.market.contract;
  if (!c) return 0;
  qty = Math.min(qty, S.stock[c.res] || 0);
  if (qty <= 0) return 0;
  const revenue = Math.round(qty * c.price);
  S.stock[c.res] = Math.max(0, (S.stock[c.res] || 0) - qty);
  give(S, { argent: revenue }); know(S, 'argent'); S.rev += 1;
  dailyCheck(S).sell += revenue;
  emit('sfx', 'click');
  return revenue;
}
export function marketTick(S, dt, quiet = false) {
  S.market ??= { mult: {}, offer: null, contract: null, offerTimer: 60 };
  const m = S.market;
  for (const r of Object.keys(m.mult)) m.mult[r] += (1 - m.mult[r]) * Math.min(1, dt / MARKET_RECOVER_TIME);
  if (m.contract) { m.contract.left -= dt; if (m.contract.left <= 0) { m.contract = null; m.offerTimer = 60; } }
  if (quiet || !hasComptoir(S)) return;
  if (m.contract) return;
  if (m.offer) {
    m.offer.left -= dt;
    if (m.offer.left <= 0) { m.offer = null; m.offerTimer = 60; }
    return;
  }
  m.offerTimer -= dt;
  if (m.offerTimer <= 0) {
    const pool = knownRes(S).filter((r) => marketable(r));
    if (pool.length) {
      const res = pool[Math.floor(Math.random() * pool.length)];
      m.offer = { res, price: Math.round(marketPrice(S, res) * 1.25), left: MARKET_OFFER_DURATION };
      emit('market', { kind: 'offer' });
    }
    m.offerTimer = 120 + Math.random() * 120;
  }
}

// Quêtes du jour : 3 objectifs simples qui se remettent à zéro chaque jour civil (calendrier réel,
// pas le temps de jeu), pour donner un petit coup de pouce régulier sans dépendre de la progression.
export const DAILY_TARGETS = { sell: 500, build: 1, upgrade: 3 };
export const DAILY_REWARD = { sell: { argent: 200 }, build: { bois: 300, pierre: 300 }, upgrade: { gemme: 20 } };
export const DAILY_LABEL = { sell: 'Vendre pour 500 argent au comptoir', build: 'Construire 1 bâtiment', upgrade: 'Améliorer 3 fois' };
const today = () => new Date().toISOString().slice(0, 10);
export function dailyCheck(S) {
  const d = today();
  if (!S.daily || S.daily.day !== d) S.daily = { day: d, sell: 0, build: 0, upgrade: 0, claimed: [] };
  return S.daily;
}
export function claimDaily(S, kind) {
  const d = dailyCheck(S);
  if (d.claimed.includes(kind) || (d[kind] || 0) < DAILY_TARGETS[kind]) return false;
  give(S, DAILY_REWARD[kind]); d.claimed.push(kind); S.rev += 1;
  emit('sfx', 'done');
  return true;
}

// Défi chronométré (B3) : un coup de collier volontaire pour combler un temps d'attente, pas une
// corvée imposée. Le joueur choisit quand le lancer ; il choisit une ressource qu'il produit déjà
// et doit en sortir nettement plus que son rythme de croisière en 90 s pour gagner des gemmes.
export const CHALLENGE_DURATION = 90;
export const CHALLENGE_COOLDOWN = 150;
export function challengeReady(S) { return !S.challenge?.active && !(S.challenge?.cooldown > 0); }
export function startChallenge(S, res) {
  if (!challengeReady(S)) return false;
  const rate = flow(S).prod[res] || 0;
  if (rate <= 0) { toast('Il faut déjà produire cette ressource.'); emit('sfx', 'error'); return false; }
  const target = Math.ceil(rate * CHALLENGE_DURATION * 1.8);
  S.challenge = { active: { res, target, start: S.stats.made[res] || 0, left: CHALLENGE_DURATION, total: CHALLENGE_DURATION }, cooldown: 0 };
  S.rev += 1; emit('sfx', 'build');
  return true;
}
export function challengeTick(S, dt, quiet = false) {
  S.challenge ??= { active: null, cooldown: 0 };
  const c = S.challenge;
  if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - dt);
  if (!c.active) return;
  c.active.left -= dt;
  const made = (S.stats.made[c.active.res] || 0) - c.active.start;
  if (made >= c.active.target) {
    const tier = Math.min(RES[c.active.res].tier, 10);
    give(S, { gemme: 15 + tier * 3 });
    if (!quiet) emit('challenge', { kind: 'success', res: c.active.res });
    c.active = null; c.cooldown = CHALLENGE_COOLDOWN; S.rev += 1;
    return;
  }
  if (c.active.left <= 0) {
    if (!quiet) emit('challenge', { kind: 'fail', res: c.active.res });
    c.active = null; c.cooldown = CHALLENGE_COOLDOWN; S.rev += 1;
  }
}

// Diplomatie : tensions (auto, malus temporaire) ou conseil international (choix du joueur), pays seulement.
export function spawnDiplo(S) {
  S.diplo.next = 150 + Math.random() * 120;
  if (Math.random() < 0.35) {
    S.diplo.active = { kind: 'tension', left: 70, total: 70, mult: 0.7 };
    emit('diplo', { kind: 'tension' });
  } else {
    S.diplo.choice = { options: [
      { id: 'boost', label: 'Accélérer la production', icon: '⚡', detail: '+25 % de production et de courant pendant 90 s' },
      { id: 'gift', label: 'Livraison immédiate', icon: '🎁', detail: 'Du béton et de l’acier tout de suite' },
    ] };
    emit('diplo', { kind: 'council' });
  }
}
export function pickDiplo(S, id) {
  const c = S.diplo.choice; if (!c || !c.options.some((o) => o.id === id)) return false;
  if (id === 'boost') S.diplo.active = { kind: 'council', left: 90, total: 90, mult: 1.25 };
  else give(S, { beton: 800, acier: 400 });
  S.diplo.choice = null; S.rev += 1; emit('sfx', 'done');
  return true;
}
function spawnBonus(S) {
  S.bonus.next = 180 + Math.random() * 240;
  const kinds = BONUSES.map((b) => b.id);
  const id = kinds[Math.floor(Math.random() * kinds.length)];
  let spot = null;
  if (id === 'coffre') {
    const water = [];
    S.tiles.forEach((t, i) => { if (t.t === 'eau' && !t.road && zoneOwned(S, t.z)) water.push([i % N, Math.floor(i / N)]); });
    if (water.length) spot = water[Math.floor(Math.random() * water.length)];
  } else { const w = S.buildings.find((b) => b.type === 'entrepot'); if (w) spot = [w.c, w.r]; }
  if (!spot) return;
  S.bonus.active = { id, c: spot[0], r: spot[1], left: 90 };
  emit('bonus', { id });
}

/** Hors ligne : la production continue jusqu'à 8 h. */
export function catchUp(S, seconds) {
  const secs = Math.min(OFFLINE_MAX, Math.max(0, seconds));
  const before = { ...S.stock };
  let left = secs;
  while (left > 0) { const dt = Math.min(2, left); tick(S, dt, true); left -= dt; }
  const gains = {};
  for (const r of Object.keys(S.stock)) { const g = S.stock[r] - (before[r] || 0); if (g >= 1) gains[r] = g; }
  return { seconds: secs, gains };
}

// --- Lecture pour l'interface ---------------------------------------------------------------------------

/** Qui produit et qui consomme une ressource, par seconde. */
export function resFlow(S, res) {
  const f = flow(S); const makers = []; const users = [];
  for (const x of f.st.values()) {
    if (x.d.prod?.[res]) makers.push({ b: x.b, rate: x.d.prod[res] * x.m * x.e * prodMult(S, x.b, f.malus) });
    if (x.d.use?.[res]) users.push({ b: x.b, rate: x.d.use[res] * x.m * x.e });
  }
  return { prod: f.prod[res] || 0, use: f.use[res] || 0, makers, users };
}
/** Débits nominaux d'un bâtiment à son niveau (efficacité 1) et réels. */
export function rates(S, b) {
  const d = BUILDINGS[b.type]; const x = status(S, b); const m = levelMult(b); const pm = prodMult(S, b, flow(S).malus);
  const e = x?.e ?? 0;
  return {
    prod: Object.fromEntries(Object.entries(d.prod || {}).map(([r, n]) => [r, n * m * pm])),
    use: Object.fromEntries(Object.entries(d.use || {}).map(([r, n]) => [r, n * m])),
    e, kw: (d.kw || 0) * m * (mods(S).cold ? 1.3 : 1), power: (d.power || 0) * m,
  };
}
/** Les bâtiments qui fabriquent une ressource (pour la chaîne). */
export const makersOf = (res) => Object.keys(BUILDINGS).filter((k) => BUILDINGS[k].prod?.[res]);
export function power(S) { const f = flow(S); return { supply: f.supply, demand: f.demand, ratio: f.pr }; }

// --- Réseau mondial (phase 3) : relier les 8 sites (Cadarache + les 7 pays) sur la carte du monde -------
// Crédits de réseau accumulés en continu (toutes centrales confondues) une fois les 7 pays finis,
// à dépenser pour construire des lignes entre deux sites puis, une fois tous reliés, le satellite.
const NET_NODES = ['cadarache', ...WORLD_ORDER];
const NET_RATE = 14; // crédits par seconde
const NET_CAP_H = 4; // plafond d'accumulation (façon gains hors ligne)
export const SATELLITE_COST = 6000;
export function worldAllDone(S) { return WORLD_ORDER.every((k) => (S.meta.done || []).includes(k)); }
export function networkState(S) {
  if (!S.meta.network) S.meta.network = { linked: [], spent: 0, satellite: false, startedAt: Date.now() };
  const net = S.meta.network;
  if (!net.startedAt) net.startedAt = Date.now();
  const elapsed = Math.min(NET_CAP_H * 3600, Math.max(0, (Date.now() - net.startedAt) / 1000));
  return { linked: net.linked, satellite: net.satellite, credits: Math.max(0, Math.floor(elapsed * NET_RATE) - net.spent) };
}
export const linkKey = (a, b) => [a, b].sort().join('|');
export function linkCost(a, b) {
  const sa = SITES[a]; const sb = SITES[b];
  const dx = (sa.x ?? 50) - (sb.x ?? 50); const dy = (sa.y ?? 50) - (sb.y ?? 50);
  return Math.round(Math.hypot(dx, dy) * 6) + 60;
}
export const isLinked = (S, a, b) => (S.meta.network?.linked || []).includes(linkKey(a, b));
export function buildLink(S, a, b) {
  if (a === b || isLinked(S, a, b)) return false;
  const cost = linkCost(a, b); const st = networkState(S);
  if (st.credits < cost) { toast('Pas assez de crédits de réseau.'); return false; }
  networkState(S); S.meta.network.linked.push(linkKey(a, b)); S.meta.network.spent += cost; S.rev += 1; emit('sfx', 'build');
  return true;
}
export function networkConnected(S) {
  const links = S.meta.network?.linked || [];
  const parent = Object.fromEntries(NET_NODES.map((n) => [n, n]));
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (const k of links) { const [a, b] = k.split('|'); const ra = find(a); const rb = find(b); if (ra !== rb) parent[ra] = rb; }
  const root = find(NET_NODES[0]);
  return NET_NODES.every((n) => find(n) === root);
}
export function launchSatellite(S) {
  if (S.meta.network?.satellite || !networkConnected(S)) return false;
  const st = networkState(S);
  if (st.credits < SATELLITE_COST) { toast('Pas assez de crédits de réseau.'); return false; }
  S.meta.network.spent += SATELLITE_COST; S.meta.network.satellite = true; S.rev += 1; emit('sfx', 'done');
  return true;
}
export const worldNetworkDone = (S) => !!S.meta.network?.satellite;

// Phase 4 : départ vers la Lune, payé avec les crédits du réseau mondial (même réserve que le satellite).
export const moonDone = (S) => !!S.meta.moonDone;
export function canLaunchMoon(S) { return worldNetworkDone(S) && !moonDone(S) && networkState(S).credits >= MOON_PREP_COST; }
export function launchMoon(S) {
  if (!canLaunchMoon(S)) return false;
  S.meta.network.spent += MOON_PREP_COST; emit('sfx', 'done');
  return true;
}

// Phase 5 : départ vers Mars, une fois la base lunaire achevée (même réserve de crédits).
export const marsDone = (S) => !!S.meta.marsDone;
export function canLaunchMars(S) { return moonDone(S) && !marsDone(S) && networkState(S).credits >= MARS_PREP_COST; }
export function launchMars(S) {
  if (!canLaunchMars(S)) return false;
  S.meta.network.spent += MARS_PREP_COST; emit('sfx', 'done');
  return true;
}

// Prochaine centrale : une nouvelle partie dans un autre pays, avec un bonus de prestige.
export function startSite(S, site) {
  const done = [...new Set([...(S.meta.done || []), S.site])];
  const N2 = createGame({ points: (S.meta.points || 0) + 1, done }, site);
  N2.seen = S.seen; N2.story = S.story; N2.quests = { done: [], claimed: [] };
  N2.research = S.research; // les technologies découvertes restent acquises partout (pays, Lune, Mars)
  return N2;
}
export { zoneOf };
