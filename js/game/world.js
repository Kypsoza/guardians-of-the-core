// Création d'une partie : génération de la carte du site (aléatoire à chaque cycle,
// c'est la touche rogue-lite), bâtiments de départ et état initial.

import { MAP_N, RES } from './data.js';

export const SCHEMA = 3;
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
const reserved = (c, r) => c >= 7 && c <= 13 && r >= 7 && r <= 11;

function generateMap(seed) {
  const rand = rng(seed);
  const tiles = [];
  for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) tiles.push({ t: 'herbe', dep: null, zone: zoneOf(c, r) });
  const at = (c, r) => tiles[r * N + c];

  // La Durance traverse le nord du site
  const phase = rand() * 6;
  for (let c = 0; c < N; c += 1) {
    const rr = 3 + Math.round(1.3 * Math.sin(c / 2.6 + phase));
    for (const r of [rr, rr + 1]) if (r >= 0 && r < N && !reserved(c, r)) Object.assign(at(c, r), { t: 'eau', dep: 'eau' });
  }
  if (!tiles.some((x, i) => x.t === 'eau' && x.zone === 0)) for (const c of [5, 6]) Object.assign(at(c, 4), { t: 'eau', dep: 'eau' });

  // Anneau de routes autour du tokamak
  for (let c = 7; c <= 11; c += 1) {
    for (let r = 7; r <= 11; r += 1) {
      const edgeC = c === 7 || c === 11; const edgeR = r === 7 || r === 11;
      if (edgeC && edgeR) at(c, r).t = 'route_x';
      else if (edgeR) at(c, r).t = 'route_c';
      else if (edgeC) at(c, r).t = 'route_r';
    }
  }

  const free = (zone) => tiles.map((x, i) => ({ x, c: i % N, r: Math.floor(i / N) }))
    .filter(({ x, c, r }) => x.t === 'herbe' && !x.dep && x.zone === zone && !reserved(c, r));
  const place = (zone, dep, n) => {
    for (let k = 0; k < n; k += 1) {
      const options = free(zone);
      if (!options.length) return;
      const pick = options[Math.floor(rand() * options.length)];
      pick.x.dep = dep;
    }
  };
  place(0, 'fer', 3); place(0, 'sable', 2); place(0, 'cuivre', 2);
  // Ressources rares réparties au hasard entre les zones extérieures
  const zones = [1, 2, 3, 4].sort(() => rand() - 0.5);
  place(zones[0], 'niobium', 3); place(zones[1], 'tungstene', 3); place(zones[2], 'lithium', 3);
  place(zones[3], 'niobium', 1); place(zones[3], 'tungstene', 1);
  for (const z of [1, 2, 3, 4]) { place(z, 'fer', 2); place(z, 'cuivre', 1 + Math.floor(rand() * 2)); place(z, 'sable', 1); }
  // Forêt de Cadarache
  for (let k = 0; k < 34; k += 1) {
    const z = rand() < 0.2 ? 0 : 1 + Math.floor(rand() * 4);
    const options = free(z);
    if (options.length) options[Math.floor(rand() * options.length)].x.t = 'foret';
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
    tutorial: null, flags: {}, savedAt: null,
  };
  for (const k of Object.keys(RES)) { S.stock[k] = 0; S.autoSell[k] = ['fer', 'cuivre', 'sable', 'eau'].includes(k); }
  addBuilding(S, 'tokamak', TOKAMAK_AT.c, TOKAMAK_AT.r);
  const siege = addBuilding(S, 'siege', SIEGE_AT.c, SIEGE_AT.r);
  // On ne commence pas à la main : une première mine tourne déjà, reliée au Siège.
  const fer = tiles.findIndex((x) => x.dep === 'fer' && x.zone === 0);
  const mine = addBuilding(S, 'mine', fer % N, Math.floor(fer / N));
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
  return { id: S.nextId++, from, to, res, mode, tier, count: 1, path, vehicles: [{ phase: 'load', t: 0, load: 0 }], items: [] };
}

export function hydrate(saved) {
  if (!saved || saved.v !== SCHEMA) return null;
  return saved;
}
