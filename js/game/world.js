// Création d'une partie : génération de la carte du site (aléatoire à chaque cycle,
// c'est la touche rogue-lite), bâtiments de départ et état initial.

import { MAP_N, RES } from './data.js';

export const SCHEMA = 4;
const N = MAP_N;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Zone d'une case : 0 = zone de départ, 1 nord, 2 est, 3 sud, 4 ouest. */
export function zoneOf(c, r) {
  if (c >= 4 && c <= 15 && r >= 4 && r <= 15) return 0;
  const d = [r, N - 1 - c, N - 1 - r, c];
  return d.indexOf(Math.min(...d)) + 1;
}

export const TOKAMAK_AT = { c: 8, r: 8 };
export const SIEGE_AT = { c: 12, r: 8 };
// Réseau routier de départ : une avenue au sud du tokamak et une rue entre le tokamak et le Siège.
export const START_ROADS = [
  ...Array.from({ length: 12 }, (_, i) => [4 + i, 11]),
  ...Array.from({ length: 6 }, (_, i) => [11, 5 + i]),
];
const reserved = (c, r) => (c >= 8 && c <= 10 && r >= 8 && r <= 10) || (c >= 12 && c <= 13 && r >= 8 && r <= 9);

function generateMap(seed) {
  const rand = rng(seed);
  const tiles = [];
  for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) tiles.push({ t: 'herbe', dep: null, zone: zoneOf(c, r) });
  const at = (c, r) => tiles[r * N + c];
  const roadSet = new Set(START_ROADS.map(([c, r]) => `${c},${r}`));

  // La Durance traverse le nord du site, en douceur
  const phase = rand() * 6;
  for (let c = 0; c < N; c += 1) {
    const rr = 2 + Math.round(0.8 * Math.sin(c / 3.5 + phase));
    for (const r of [rr, rr + 1]) if (r >= 0 && r < N) Object.assign(at(c, r), { t: 'eau', dep: 'eau' });
  }
  // Une anse de rivière toujours accessible dans la zone de départ
  for (const [c, r] of [[5, 4], [6, 4]]) Object.assign(at(c, r), { t: 'eau', dep: 'eau' });
  for (const [c, r] of START_ROADS) at(c, r).t = 'route';

  const near = (c, r) => [[c, r], [c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].some(([x, y]) => roadSet.has(`${x},${y}`));
  const free = (zone) => tiles.map((x, i) => ({ x, c: i % N, r: Math.floor(i / N) }))
    .filter(({ x, c, r }) => x.t === 'herbe' && !x.dep && x.zone === zone && !reserved(c, r) && !near(c, r));
  const place = (zone, dep, n) => {
    for (let k = 0; k < n; k += 1) {
      const options = free(zone);
      if (!options.length) return;
      options[Math.floor(rand() * options.length)].x.dep = dep;
    }
  };
  // Gisements de départ garantis le long de l'avenue
  at(6, 12).dep = 'fer'; at(14, 12).dep = 'sable';
  place(0, 'fer', 2); place(0, 'sable', 1); place(0, 'cuivre', 2);
  const zones = [1, 2, 3, 4].sort(() => rand() - 0.5);
  place(zones[0], 'niobium', 3); place(zones[1], 'tungstene', 3); place(zones[2], 'lithium', 3);
  place(zones[3], 'niobium', 1); place(zones[3], 'tungstene', 1);
  for (const z of [1, 2, 3, 4]) { place(z, 'fer', 2); place(z, 'cuivre', 1 + Math.floor(rand() * 2)); place(z, 'sable', 1); }

  // Forêt de Cadarache : quelques bosquets groupés, surtout en bordure
  for (let k = 0; k < 7; k += 1) {
    const edge = rand() < 0.85;
    let c = Math.floor(rand() * N); let r = Math.floor(rand() * N);
    if (edge) { if (rand() < 0.5) c = rand() < 0.5 ? Math.floor(rand() * 3) : N - 1 - Math.floor(rand() * 3); else r = rand() < 0.5 ? N - 1 - Math.floor(rand() * 3) : 5 + Math.floor(rand() * 3); }
    const size = 3 + Math.floor(rand() * 4);
    for (let i = 0; i < size; i += 1) {
      const x = Math.max(0, Math.min(N - 1, c + Math.floor(rand() * 3) - 1));
      const y = Math.max(0, Math.min(N - 1, r + Math.floor(rand() * 3) - 1));
      const t = at(x, y);
      if (t.t === 'herbe' && !t.dep && t.zone !== 0 && !reserved(x, y)) t.t = 'foret';
      c = x; r = y;
    }
  }
  return tiles;
}

export function createGame(meta = { points: 0, totalCredits: 0, cycle: 1 }) {
  const seed = Math.floor(Math.random() * 1e9);
  const tiles = generateMap(seed);
  const S = {
    v: SCHEMA, seed, meta: { ...meta },
    credits: 800, earned: 0, time: 0,
    stage: 0, stageGiven: {},
    tiles, zones: [true, false, false, false, false],
    buildings: [], routes: [], nextId: 1,
    stock: {}, autoSell: {}, contracts: [], contractClock: 0,
    incident: null, nextIncident: 150,
    tutorial: null, flags: {}, savedAt: null, roadRev: 1,
  };
  for (const k of Object.keys(RES)) { S.stock[k] = 0; S.autoSell[k] = ['fer', 'cuivre', 'sable', 'eau'].includes(k); }
  addBuilding(S, 'tokamak', TOKAMAK_AT.c, TOKAMAK_AT.r);
  const siege = addBuilding(S, 'siege', SIEGE_AT.c, SIEGE_AT.r);
  // On ne commence pas à la main : une première mine tourne déjà, reliée au Siège.
  const mine = addBuilding(S, 'mine', 6, 12);
  S.routes.push(newRoute(S, mine.id, siege.id, 'fer', 'vehicle', 1));
  return S;
}

export function addBuilding(S, type, c, r) {
  const t = S.tiles[r * N + c];
  const b = { id: S.nextId++, type, c, r, lvl: 1, dep: t?.dep ?? null, inb: {}, outb: {}, prog: 0, work: 0 };
  S.buildings.push(b);
  return b;
}

export function newRoute(S, from, to, res, mode, tier, path = null) {
  return { id: S.nextId++, from, to, res, mode, tier, count: 1, path, pathRev: 0, vehicles: [{ phase: 'load', t: 0, load: 0 }], items: [] };
}

export function hydrate(saved) {
  if (!saved || saved.v !== SCHEMA) return null;
  return saved;
}
