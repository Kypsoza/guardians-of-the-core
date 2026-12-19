// Simulation : collecteurs, usines, énergie, transport (véhicules et convoyeurs), stock du
// Siège, marché, contrats, jalons du tokamak, incidents et prestige. Aucun accès au DOM :
// l'interface écoute `bus`.

import {
  MAP_N, RES, BUILDINGS, VEHICLES, BELTS, EXTRA_VEHICLE_COST, STAGES, PARTNERS, ZONE_COSTS,
  INCIDENTS, PRESTIGE_BONUS, BUDGET,
} from './data.js';
import { addBuilding, newRoute, createGame } from './world.js';
import { ensureMeta, managerMult, boostMult } from './meta.js';

const N = MAP_N;
export const bus = new EventTarget();
const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
const toast = (t) => emit('toast', t);

// --- Lecture --------------------------------------------------------------------------

export const tileAt = (S, c, r) => (c >= 0 && r >= 0 && c < N && r < N ? S.tiles[r * N + c] : null);
export const byId = (S, id) => S.buildings.find((b) => b.id === id);
export const defOf = (b) => BUILDINGS[b.type];
export const sizeOf = (b) => BUILDINGS[b.type].size;
export const center = (b) => ({ c: b.c + (sizeOf(b) - 1) / 2, r: b.r + (sizeOf(b) - 1) / 2 });
export const covers = (b, c, r) => c >= b.c && c < b.c + sizeOf(b) && r >= b.r && r < b.r + sizeOf(b);
export const buildingAt = (S, c, r) => S.buildings.find((b) => covers(b, c, r));
export const zoneOpen = (S, c, r) => S.zones[tileAt(S, c, r)?.zone ?? 0];
export const mult = (S) => 1 + PRESTIGE_BONUS * S.meta.points;
export const count = (S, type) => S.buildings.filter((b) => b.type === type).length;

export function beltTiles(S) {
  const set = new Map();
  for (const rt of S.routes) if (rt.mode === 'belt') for (const [c, r] of rt.path) set.set(`${c},${r}`, rt.id);
  return set;
}

export const stockCap = (S) => 200 + 300 * count(S, 'entrepot');
export const collectorRate = (S, b) => defOf(b).rate * 1.5 ** (b.lvl - 1) * mult(S) * boostMult(S) * managerMult(S, b)
  * (S.incident?.pumpsOff && b.type === 'pompe' ? 0 : 1);
export const outCap = (b) => 10 + 10 * b.lvl;
export const inCap = (b, res) => (defOf(b).recipe?.in[res] ?? 0) * 6;
export const levelCost = (b) => Math.round((defOf(b).cost || 200) * 0.6 * 1.7 ** b.lvl);
export const MAX_LVL = 10;

export function power(S) {
  const inc = S.incident || {};
  let supply = 10;
  for (const b of S.buildings) if (b.type === 'solaire' && b.busy?.kind !== 'build') supply += BUILDINGS.solaire.power * b.lvl * (inc.solar ?? 1);
  supply *= inc.power ?? 1;
  let demand = 0;
  for (const b of S.buildings) if (defOf(b).kind === 'factory' && b.busy?.kind !== 'build') demand += defOf(b).power * (1 + 0.25 * (b.lvl - 1));
  return { supply, demand, ratio: demand > 0 ? Math.min(1, supply / demand) : 1 };
}

export const factorySpeed = (S, b, ratio) => 1.25 ** (b.lvl - 1) * ratio * (S.incident?.factory ?? 1) * mult(S) * boostMult(S) * managerMult(S, b);

/** Ressources qu'un bâtiment peut expédier. */
export function outputsOf(S, b) {
  const d = defOf(b);
  if (d.kind === 'collector') return [b.dep];
  if (d.kind === 'factory') return Object.keys(d.recipe.out);
  if (d.kind === 'hq') return Object.keys(RES);
  return [];
}

/** Ressources qu'un bâtiment accepte. */
export function acceptsRes(S, b, res) {
  const d = defOf(b);
  if (d.kind === 'factory') return res in d.recipe.in;
  if (d.kind === 'hq') return true;
  if (d.kind === 'tokamak') return S.stage < STAGES.length && res in STAGES[S.stage].need;
  return false;
}

export const budget = (S) => BUDGET[S.stage] * mult(S);
export const sellPrice = (S, res) => RES[res].price * mult(S);

// --- Transferts -------------------------------------------------------------------------

function available(S, b, res) {
  return defOf(b).kind === 'hq' ? Math.floor(S.stock[res] || 0) : Math.floor(b.outb[res] || 0);
}
function take(S, b, res, n) {
  const got = Math.min(n, available(S, b, res));
  if (defOf(b).kind === 'hq') S.stock[res] -= got; else b.outb[res] -= got;
  return got;
}
/** Livre `n` unités, retourne la quantité acceptée. */
function deliver(S, b, res, n) {
  const d = defOf(b);
  if (d.kind === 'factory') {
    const room = Math.max(0, inCap(b, res) - (b.inb[res] || 0));
    const k = Math.min(n, room); b.inb[res] = (b.inb[res] || 0) + k; return k;
  }
  if (d.kind === 'hq') {
    const room = Math.max(0, stockCap(S) - S.stock[res]);
    const k = Math.min(n, room); S.stock[res] += k;
    stat(S, res, n);
    if (k < n && S.autoSell[res]) { earn(S, (n - k) * sellPrice(S, res)); return n; }
    return k;
  }
  if (d.kind === 'tokamak') {
    const need = STAGES[S.stage]?.need[res] ?? 0;
    const k = Math.min(n, Math.max(0, need - (S.stageGiven[res] || 0)));
    S.stageGiven[res] = (S.stageGiven[res] || 0) + k;
    if (k && b.type === 'tokamak' && !S._feeding) stat(S, res, k);
    if (k) checkStage(S);
    return k;
  }
  return 0;
}

function stat(S, res, n) { ensureMeta(S); S.stats.delivered[res] = (S.stats.delivered[res] || 0) + n; }

function earn(S, amount) { S.credits += amount; S.earned += amount; }

// --- Routes ----------------------------------------------------------------------------------

export function routeDistance(S, rt) {
  const a = byId(S, rt.from); const b = byId(S, rt.to);
  if (rt.mode === 'belt' || rt.path) return rt.path.length + 1;
  const ca = center(a); const cb = center(b);
  return Math.max(1, Math.abs(ca.c - cb.c) + Math.abs(ca.r - cb.r));
}

/** Débit théorique d'une route (objets/s). */
export function routeRate(S, rt) {
  if (rt.mode === 'belt') return BELTS[rt.tier - 1].rate;
  const v = VEHICLES[rt.tier - 1];
  const d = routeDistance(S, rt);
  return (v.cap * rt.count) / ((2 * d) / (v.speed * (S.incident?.vehicleSpeed ?? 1)) + 2);
}

function tickVehicles(S, rt, dt) {
  const a = byId(S, rt.from); const b = byId(S, rt.to);
  const v = VEHICLES[rt.tier - 1];
  if (rt.pathRev !== S.roadRev) { rt.path = roadPath(S, a, b); rt.pathRev = S.roadRev; }
  const d = routeDistance(S, rt);
  const travel = d / (v.speed * (S.incident?.vehicleSpeed ?? 1));
  for (const veh of rt.vehicles) {
    veh.t += dt;
    if (veh.phase === 'load' && !rt.path) { veh.t = 0; continue; } // pas de route : les véhicules attendent
    if (veh.phase === 'load') {
      veh.load += take(S, a, rt.res, v.cap - veh.load);
      if (veh.load >= v.cap || (veh.load > 0 && veh.t > 3)) { veh.phase = 'go'; veh.t = 0; }
    } else if (veh.phase === 'go') {
      if (veh.t >= travel) { veh.phase = 'unload'; veh.t = 0; }
    } else if (veh.phase === 'unload') {
      veh.load -= deliver(S, b, rt.res, veh.load);
      if (veh.load <= 0) { veh.load = 0; veh.phase = 'back'; veh.t = 0; }
    } else if (veh.phase === 'back') {
      if (veh.t >= travel) { veh.phase = 'load'; veh.t = 0; }
    }
  }
}

function tickBelt(S, rt, dt) {
  const a = byId(S, rt.from); const b = byId(S, rt.to);
  const belt = BELTS[rt.tier - 1];
  const L = rt.path.length + 1;
  const gap = belt.speed / belt.rate;
  const items = rt.items; // positions croissantes vers la destination ; items[0] = tête
  if (items.length && items[0] >= L - 1e-6) {
    if (deliver(S, b, rt.res, 1)) items.shift();
  }
  for (let i = 0; i < items.length; i += 1) {
    const limit = i === 0 ? L : items[i - 1] - gap;
    items[i] = Math.min(limit, items[i] + belt.speed * dt);
  }
  const last = items[items.length - 1];
  if ((last === undefined || last >= gap) && take(S, a, rt.res, 1)) items.push(0);
}

// --- Jalons, contrats, incidents ------------------------------------------------------------

function checkStage(S) {
  const st = STAGES[S.stage];
  if (!st) return;
  if (Object.entries(st.need).every(([k, n]) => (S.stageGiven[k] || 0) >= n)) {
    earn(S, st.reward * mult(S));
    S.stage += 1; S.stageGiven = {};
    // Les routes vers le tokamak qui ne servent plus sont vidées
    if (S.stage >= STAGES.length) S.phase = 'won';
    emit('stage', { stage: S.stage, name: st.name, unlock: st.unlock, reward: st.reward * mult(S) });
  }
}

function contractPool(S) {
  const pool = ['fer', 'sable', 'acier', 'beton', 'eau'];
  if (S.stage >= 1) pool.push('lingot', 'fil', 'cuivre');
  if (S.stage >= 2) pool.push('bobine', 'deuterium', 'niobium');
  if (S.stage >= 3) pool.push('divertor', 'tritium');
  return pool;
}

function newContract(S) {
  const pool = contractPool(S);
  const res = pool[Math.floor(Math.random() * pool.length)];
  const scale = 1 + S.stage * 0.8;
  const qty = Math.max(2, Math.round(((40 * scale) / Math.sqrt(RES[res].price)) / 5) * 5);
  return {
    id: S.nextId++, partner: PARTNERS[Math.floor(Math.random() * PARTNERS.length)], res, qty,
    reward: Math.round(qty * RES[res].price * 2.5 * mult(S) + 50), time: 300,
  };
}

export function deliverContract(S, id) {
  const k = S.contracts.find((x) => x.id === id);
  if (!k || S.stock[k.res] < k.qty) return false;
  S.stock[k.res] -= k.qty; earn(S, k.reward);
  S.contracts = S.contracts.filter((x) => x !== k);
  ensureMeta(S); S.stats.contracts += 1;
  toast(`Contrat rempli pour ${k.partner} : +${Math.round(k.reward)} crédits.`);
  emit('sfx', 'confirm');
  return true;
}

function tickIncidents(S, dt) {
  if (S.incident) {
    S.incident.left -= dt;
    if (S.incident.left <= 0) { toast(`Fin de l'incident : ${S.incident.name}.`); S.incident = null; }
    return;
  }
  S.nextIncident -= dt;
  if (S.nextIncident > 0) return;
  S.nextIncident = 150 + Math.random() * 120;
  const inc = INCIDENTS[Math.floor(Math.random() * INCIDENTS.length)];
  if (inc.credits) {
    const gain = Math.round(150 * (S.stage + 1) * mult(S));
    earn(S, gain); toast(`${inc.name} : +${gain} crédits.`); emit('sfx', 'done');
    return;
  }
  S.incident = { ...inc, left: inc.duration };
  emit('incident', S.incident); emit('sfx', 'alert');
}

// --- Tick --------------------------------------------------------------------------------

export function tick(S, dt, { offline = false } = {}) {
  if (S.phase === 'won') return;
  S.time += dt;
  if (S.boostLeft > 0) S.boostLeft = Math.max(0, S.boostLeft - dt);
  earn(S, budget(S) * dt);
  const pw = power(S);
  for (const b of S.buildings) {
    if (b.busy) { b.busy.left -= dt; if (b.busy.left <= 0) finishWork(S, b); }
    if (isBuilding(b)) continue;
    const d = defOf(b);
    if (d.kind === 'collector') {
      const cap = outCap(b); const cur = b.outb[b.dep] || 0;
      if (cur < cap) {
        b.work += collectorRate(S, b) * dt;
        const whole = Math.floor(b.work);
        if (whole > 0) { b.outb[b.dep] = Math.min(cap, cur + whole); b.work -= whole; if (!offline) b.made = (b.made || 0) + whole; }
      }
    } else if (d.kind === 'factory') {
      const rec = d.recipe;
      if (b.prog === 0) {
        const ok = Object.entries(rec.in).every(([k, n]) => (b.inb[k] || 0) >= n);
        if (ok) { for (const [k, n] of Object.entries(rec.in)) b.inb[k] -= n; b.prog = 1e-6; }
      }
      if (b.prog > 0 && b.prog < 1) b.prog = Math.min(1, b.prog + (dt * factorySpeed(S, b, pw.ratio)) / rec.time);
      if (b.prog >= 1) {
        const room = Object.entries(rec.out).every(([k, n]) => (b.outb[k] || 0) + n <= 20 + 10 * b.lvl);
        if (room) { for (const [k, n] of Object.entries(rec.out)) b.outb[k] = (b.outb[k] || 0) + n; b.prog = 0; if (!offline) b.made = (b.made || 0) + 1; }
      }
    }
  }
  for (const rt of S.routes) {
    if (rt.mode === 'belt') tickBelt(S, rt, dt); else tickVehicles(S, rt, dt);
  }
  // Contrats des partenaires
  for (const k of S.contracts) k.time -= dt;
  S.contracts = S.contracts.filter((k) => k.time > 0);
  S.contractClock -= dt;
  if (S.contracts.length < 3 && S.contractClock <= 0) { S.contracts.push(newContract(S)); S.contractClock = 20; }
  if (!offline) tickIncidents(S, dt);
}

// --- Actions du joueur -------------------------------------------------------------------------

export function buildCost(S, type) {
  return Math.round(BUILDINGS[type].cost * 1.15 ** count(S, type));
}

export function buildable(S, type) {
  return BUILDINGS[type].stage <= S.stage && (!S.unlocked || S.unlocked.includes(type));
}

/** Peut-on poser `type` avec son coin en (c, r) ? Retourne null si oui, sinon la raison. */
export function placeError(S, type, c, r) {
  const d = BUILDINGS[type];
  const belts = beltTiles(S);
  for (let dc = 0; dc < d.size; dc += 1) {
    for (let dr = 0; dr < d.size; dr += 1) {
      const t = tileAt(S, c + dc, r + dr);
      if (!t) return 'Hors de la carte.';
      if (!S.zones[t.zone]) return 'Zone non achetée.';
      if (buildingAt(S, c + dc, r + dr)) return 'Case occupée.';
      if (belts.has(`${c + dc},${r + dr}`)) return 'Un convoyeur passe ici.';
      if (d.kind === 'collector') {
        const want = Object.entries({ mine: ['fer', 'cuivre', 'niobium', 'tungstene'], carriere: ['sable'], pompe: ['eau'], extracteur: ['lithium'] })
          .find(([k]) => k === type)[1];
        if (!want.includes(t.dep)) return 'Il faut poser ce collecteur sur un gisement compatible.';
      } else if (t.t !== 'herbe' || t.dep) {
        return t.t === 'foret' ? 'Défriche la forêt d’abord.' : 'Terrain non constructible.';
      }
    }
  }
  if (d.kind !== 'collector' && !accessTiles(S, { c, r, size: d.size }).length) return 'Il faut une route juste à côté.';
  return null;
}

export function build(S, type, c, r) {
  const err = placeError(S, type, c, r);
  const cost = buildCost(S, type);
  if (err) { toast(err); emit('sfx', 'error'); return null; }
  if (S.credits < cost) { toast('Pas assez de crédits.'); emit('sfx', 'error'); return null; }
  S.credits -= cost;
  const b = addBuilding(S, type, c, r);
  b.busy = { kind: 'build', left: BUILD_TIME, total: BUILD_TIME, cost };
  // Nouveau collecteur ou usine : une route vers le Siège est créée d'office.
  const kind = BUILDINGS[type].kind;
  if (kind === 'collector' || kind === 'factory') {
    const siege = S.buildings.find((x) => x.type === 'siege');
    S.routes.push(newRoute(S, b.id, siege.id, outputsOf(S, b)[0], 'vehicle', 1));
  }
  emit('sfx', 'build');
  return b;
}

// Chantiers : construire et améliorer prend un peu de temps, comme dans les tycoons mobiles.
export const BUILD_TIME = 6;
export const upgradeTime = (b) => 4 + 3 * b.lvl;
export const speedUpCost = (b) => Math.max(10, Math.round((b.busy?.cost || 100) * 0.25 * (b.busy.left / b.busy.total)));

export function levelUp(S, b) {
  const cost = levelCost(b);
  if (b.busy || b.lvl >= MAX_LVL || S.credits < cost) { emit('sfx', 'error'); return false; }
  S.credits -= cost;
  b.busy = { kind: 'upgrade', left: upgradeTime(b), total: upgradeTime(b), cost };
  emit('sfx', 'build');
  return true;
}
export function speedUp(S, b) {
  if (!b.busy) return false;
  const cost = speedUpCost(b);
  if (S.credits < cost) { toast('Pas assez de crédits.'); emit('sfx', 'error'); return false; }
  S.credits -= cost; b.busy.left = 0; finishWork(S, b);
  return true;
}
function finishWork(S, b) {
  const w = b.busy; b.busy = null;
  ensureMeta(S);
  if (w.kind === 'upgrade') S.stats.upgrades += 1; else S.stats.built += 1;
  if (w.kind === 'upgrade') { b.lvl += 1; toast(`${defOf(b).name} passe au niveau ${b.lvl} !`); }
  else toast(`${defOf(b).name} : construction terminée.`);
  emit('sfx', 'done'); emit('built', b);
}
export const isBuilding = (b) => b.busy?.kind === 'build';

export function demolish(S, b) {
  if (defOf(b).fixed) return false;
  S.routes = S.routes.filter((rt) => rt.from !== b.id && rt.to !== b.id);
  S.buildings = S.buildings.filter((x) => x !== b);
  S.credits += Math.round(buildCost(S, b.type) * 0.4);
  emit('sfx', 'demolish');
  return true;
}

export function clearForest(S, c, r) {
  const t = tileAt(S, c, r);
  if (t?.t !== 'foret' || !S.zones[t.zone]) return false;
  if (S.credits < 50) { toast('Il faut 50 crédits pour défricher.'); return false; }
  S.credits -= 50; t.t = 'herbe'; emit('sfx', 'build');
  return true;
}

export const zoneCost = (S) => ZONE_COSTS[S.zones.filter(Boolean).length - 1] ?? Infinity;
export function buyZone(S, z) {
  if (S.zones[z]) return false;
  const cost = zoneCost(S);
  if (S.credits < cost) { toast('Pas assez de crédits.'); emit('sfx', 'error'); return false; }
  S.credits -= cost; S.zones[z] = true; emit('sfx', 'confirm');
  toast('Nouvelle zone ouverte : de nouveaux gisements sont accessibles.');
  return true;
}

/** Chemin de convoyeur (cases libres) entre deux bâtiments, ou null. */
export function findBeltPath(S, a, b) {
  const belts = beltTiles(S);
  const passable = (c, r) => {
    const t = tileAt(S, c, r);
    return t && S.zones[t.zone] && t.t === 'herbe' && !t.dep && !buildingAt(S, c, r) && !belts.has(`${c},${r}`);
  };
  const ring = (x) => {
    const out = [];
    for (let i = -1; i <= sizeOf(x); i += 1) {
      out.push([x.c + i, x.r - 1], [x.c + i, x.r + sizeOf(x)], [x.c - 1, x.r + i], [x.c + sizeOf(x), x.r + i]);
    }
    return out.filter(([c, r]) => (c >= x.c && c < x.c + sizeOf(x)) || (r >= x.r && r < x.r + sizeOf(x)));
  };
  const goal = new Set(ring(b).map(([c, r]) => `${c},${r}`));
  const prev = new Map();
  const queue = [];
  for (const [c, r] of ring(a)) if (passable(c, r)) { prev.set(`${c},${r}`, null); queue.push([c, r]); }
  while (queue.length) {
    const [c, r] = queue.shift();
    if (goal.has(`${c},${r}`)) {
      const path = []; let k = `${c},${r}`;
      while (k) { const [x, y] = k.split(',').map(Number); path.unshift([x, y]); k = prev.get(k); }
      return path;
    }
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc; const nr = r + dr; const key = `${nc},${nr}`;
      if (!prev.has(key) && passable(nc, nr)) { prev.set(key, `${c},${r}`); queue.push([nc, nr]); }
    }
  }
  return null;
}

export function routeCost(S, mode, tier, path) {
  if (mode === 'belt') return BELTS[tier - 1].tileCost * path.length;
  return VEHICLES[tier - 1].cost;
}

export function createRoute(S, fromId, toId, res, mode, tier) {
  const a = byId(S, fromId); const b = byId(S, toId);
  if (!a || !b || a === b) return 'Destination invalide.';
  if (!acceptsRes(S, b, res)) return `${defOf(b).name} n'utilise pas cette ressource.`;
  let path = null;
  if (mode === 'vehicle') {
    path = roadPath(S, a, b);
    if (!path) return 'Aucune route ne relie ces deux bâtiments : construis-en une avec le bouton Routes.';
  }
  if (mode === 'belt') {
    path = findBeltPath(S, a, b);
    if (!path) return 'Aucun passage libre pour un convoyeur entre ces deux bâtiments.';
  }
  const cost = routeCost(S, mode, tier, path);
  if (S.credits < cost) return `Il faut ${cost} crédits.`;
  S.credits -= cost;
  const rt = newRoute(S, fromId, toId, res, mode, tier, path); rt.pathRev = S.roadRev; S.routes.push(rt);
  emit('sfx', 'confirm');
  return null;
}

export function upgradeCost(S, rt) {
  const list = rt.mode === 'belt' ? BELTS : VEHICLES;
  const next = list[rt.tier];
  if (!next || next.stage > S.stage) return null;
  return rt.mode === 'belt' ? next.tileCost * rt.path.length : next.cost * rt.count;
}
export function upgradeRoute(S, rt) {
  const cost = upgradeCost(S, rt);
  if (cost == null || S.credits < cost) { emit('sfx', 'error'); return false; }
  S.credits -= cost; rt.tier += 1; emit('sfx', 'confirm');
  return true;
}
export const extraVehicleCost = (rt) => (rt.count < 4 ? EXTRA_VEHICLE_COST[rt.count] * rt.tier : null);
export function addVehicle(S, rt) {
  const cost = extraVehicleCost(rt);
  if (cost == null || S.credits < cost) { emit('sfx', 'error'); return false; }
  S.credits -= cost; rt.count += 1; rt.vehicles.push({ phase: 'load', t: 0, load: 0 }); emit('sfx', 'confirm');
  return true;
}
export function deleteRoute(S, rt) {
  S.routes = S.routes.filter((x) => x !== rt);
  const a = byId(S, rt.from);
  // ce qui était en transit retourne à la source
  const back = rt.mode === 'belt' ? rt.items.length : rt.vehicles.reduce((n, v) => n + v.load, 0);
  if (a && back) { if (defOf(a).kind === 'hq') S.stock[rt.res] += back; else a.outb[rt.res] = (a.outb[rt.res] || 0) + back; }
  emit('sfx', 'demolish');
}

export function sell(S, res, qty) {
  const n = Math.min(Math.floor(S.stock[res]), qty);
  if (n <= 0) return 0;
  S.stock[res] -= n; earn(S, n * sellPrice(S, res)); emit('sfx', 'coin');
  return n;
}

export function prestigePoints(S) { return 1 + Math.floor(Math.sqrt(S.earned / 5000)); }

export function prestige(S) {
  const meta = { points: S.meta.points + prestigePoints(S), totalCredits: S.meta.totalCredits + S.earned, cycle: S.meta.cycle + 1 };
  const fresh = createGame(meta);
  fresh.tutorial = null; fresh.flags = { ...S.flags };
  // Ce qui se garde d'un cycle à l'autre : étoiles, managers (sans affectation), succès, connexion, statistiques.
  ensureMeta(S);
  Object.assign(fresh, { stars: S.stars, managers: { owned: S.managers.owned, assign: {} }, ach: S.ach, login: S.login, stats: S.stats, daily: S.daily, story: [] });
  return fresh;
}

/** Production hors-ligne : la simulation tourne à 50 % pendant l'absence (2 h max). */
export function catchUp(S, seconds) {
  const sec = Math.min(7200, seconds);
  const before = S.earned;
  const stock = { ...S.stock };
  for (let i = 0; i < sec; i += 1) tick(S, 0.5, { offline: true });
  return { seconds: sec, earned: S.earned - before, stock: Object.fromEntries(Object.entries(S.stock).map(([k, v]) => [k, v - stock[k]])) };
}

/** Livre directement au tokamak ce que le stock du Siège contient pour l'étape en cours. */
export function feedTokamak(S, quiet = false) {
  const tok = S.buildings.find((b) => b.type === 'tokamak');
  const st = STAGES[S.stage];
  if (!tok || !st) return 0;
  let n = 0;
  for (const [res, need] of Object.entries(st.need)) {
    const k = Math.min(Math.floor(S.stock[res] || 0), Math.max(0, need - (S.stageGiven[res] || 0)));
    if (k <= 0) continue;
    S.stock[res] -= k; n += k;
    S._feeding = true; deliver(S, tok, res, k); S._feeding = false;
    if (STAGES[S.stage] !== st) break;
  }
  if (n) emit('sfx', 'confirm'); else if (!quiet) emit('sfx', 'error');
  return n;
}

// --- Routes (voirie) et parcelles ------------------------------------------------------------

export const ROAD_COST = 10;
export const isRoad = (S, c, r) => tileAt(S, c, r)?.t === 'route';

/** Cases de route qui touchent l'empreinte {c, r, size}. */
export function accessTiles(S, f) {
  const size = f.size ?? sizeOf(f);
  const out = [];
  for (let i = 0; i < size; i += 1) {
    for (const [c, r] of [[f.c + i, f.r - 1], [f.c + i, f.r + size], [f.c - 1, f.r + i], [f.c + size, f.r + i]]) if (isRoad(S, c, r)) out.push([c, r]);
  }
  return out;
}
export const hasAccess = (S, b) => accessTiles(S, b).length > 0;

/** Chemin par la route entre deux bâtiments (liste de cases), ou null. */
export function roadPath(S, a, b) {
  const goal = new Set(accessTiles(S, b).map(([c, r]) => `${c},${r}`));
  if (!goal.size) return null;
  const prev = new Map(); const queue = [];
  for (const [c, r] of accessTiles(S, a)) { const k = `${c},${r}`; if (!prev.has(k)) { prev.set(k, null); queue.push([c, r]); } }
  while (queue.length) {
    const [c, r] = queue.shift();
    const key = `${c},${r}`;
    if (goal.has(key)) {
      const path = []; let k = key;
      while (k) { path.unshift(k.split(',').map(Number)); k = prev.get(k); }
      return path;
    }
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc; const nr = r + dr; const nk = `${nc},${nr}`;
      if (!prev.has(nk) && isRoad(S, nc, nr)) { prev.set(nk, key); queue.push([nc, nr]); }
    }
  }
  return null;
}

export function roadError(S, c, r) {
  const t = tileAt(S, c, r);
  if (!t) return 'Hors de la carte.';
  if (!S.zones[t.zone]) return 'Zone non achetée.';
  if (t.t === 'route') return 'Il y a déjà une route.';
  if (t.t === 'foret') return 'Défriche la forêt d’abord.';
  if (t.t !== 'herbe' || t.dep) return 'On ne peut pas construire de route ici.';
  if (buildingAt(S, c, r) || beltTiles(S).has(`${c},${r}`)) return 'Case occupée.';
  return null;
}
export function placeRoad(S, c, r) {
  if (roadError(S, c, r)) return false;
  if (S.credits < ROAD_COST) { toast('Pas assez de crédits.'); emit('sfx', 'error'); return false; }
  S.credits -= ROAD_COST; tileAt(S, c, r).t = 'route'; S.roadRev += 1;
  return true;
}
export function removeRoad(S, c, r) {
  const t = tileAt(S, c, r);
  if (t?.t !== 'route') return false;
  t.t = 'herbe'; S.roadRev += 1; S.credits += ROAD_COST / 2; emit('sfx', 'demolish');
  return true;
}

/** Parcelles 2×2 libres le long des routes (choix glouton sans chevauchement). */
let lotCache = { key: '', lots: [] };
export function lots(S) {
  const key = `${S.roadRev}|${S.buildings.length}|${S.routes.length}|${S.zones.join('')}|${S.tiles.filter((t) => t.t === 'foret').length}`;
  if (lotCache.key === key && lotCache.S === S) return lotCache.lots;
  const taken = new Set(); const out = [];
  const ok = (c, r) => {
    for (let dc = 0; dc < 2; dc += 1) for (let dr = 0; dr < 2; dr += 1) if (taken.has(`${c + dc},${r + dr}`)) return false;
    return !placeError(S, 'acierie', c, r);
  };
  for (let i = 0; i < S.tiles.length; i += 1) {
    if (S.tiles[i].t !== 'route') continue;
    const c = i % N; const r = Math.floor(i / N);
    for (const [x, y] of [[c + 1, r], [c - 2, r], [c, r + 1], [c, r - 2], [c + 1, r - 1], [c - 2, r - 1], [c - 1, r + 1], [c - 1, r - 2]]) {
      if (ok(x, y)) { out.push({ c: x, r: y }); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) taken.add(`${x + a},${y + b}`); }
    }
  }
  lotCache = { key, lots: out, S };
  return out;
}
export const lotAt = (S, c, r) => lots(S).find((l) => c >= l.c && c < l.c + 2 && r >= l.r && r < l.r + 2);
