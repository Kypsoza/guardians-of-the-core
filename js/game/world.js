// Création d'une partie (v3) : carte fixe inspirée du plan de Cadarache. La Durance au nord,
// les routes déjà tracées, des emplacements fixes pour chaque bâtiment, le grand chantier au
// centre. Les zones s'ouvrent avec les ères de l'histoire.

import { MAP_N, RES, SITES, FLEET, DEFAULT_PRIO, BUILDINGS, STAFF_MAX, SIEGE_WORKERS } from './data.js';

export const SCHEMA = 6;
const N = MAP_N;

/** Zone d'une case : 0 nord-ouest (ère 1), 1 nord-est (ère 2), 2 sud-ouest (ère 3), 3 sud-est (ère 4), 4 centre. */
export function zoneOf(c, r) {
  if (c >= 7 && c <= 12 && r >= 7 && r <= 12) return 4;
  if (r <= 9 && c <= 12 && (r <= 6 || c <= 6)) return 0;
  if (r <= 9) return 1;
  if (c <= 6 || (c <= 9 && r >= 13)) return 2;
  return 3;
}

const line = (c0, c1, r0, r1) => { const out = []; for (let c = c0; c <= c1; c += 1) for (let r = r0; r <= r1; r += 1) out.push([c, r]); return out; };
export const ROADS = [
  ...line(0, 19, 3, 3), ...line(10, 10, 4, 6),
  ...line(7, 12, 7, 7), ...line(7, 12, 12, 12), ...line(7, 7, 8, 11), ...line(12, 12, 8, 11),
  ...line(0, 6, 10, 10), ...line(13, 19, 10, 10),
  ...line(10, 10, 13, 19), ...line(0, 19, 16, 16),
  ...line(4, 4, 4, 15), ...line(15, 15, 4, 15),
];

// Emplacements fixes (coin haut-gauche, 2×2). kind : any, river, ou ressource du gisement.
export const SLOTS = [
  // Ère 1 : le village au bord de la Durance
  [1, 1, 'river'], [4, 1, 'river'], [7, 1, 'river'], [10, 1, 'river'],
  [2, 4, 'sable'], [2, 8, 'sable'], [2, 6, 'fer'], [0, 8, 'fer'],
  [0, 4, 'any'], [5, 6, 'any'], [5, 8, 'any'], [8, 4, 'any'],
  // Ère 2 : l'industrie
  [14, 1, 'river'], [17, 1, 'river'],
  [16, 4, 'charbon'], [18, 4, 'charbon'], [18, 8, 'charbon'],
  [13, 4, 'any'], [13, 6, 'any'], [13, 8, 'any'], [16, 6, 'any'], [16, 8, 'any'],
  // Ère 3 : l'atome
  [0, 11, 'cuivre'], [0, 14, 'cuivre'], [0, 17, 'uranium'], [2, 17, 'uranium'],
  [2, 11, 'any'], [2, 14, 'any'], [5, 11, 'any'], [5, 14, 'any'], [8, 13, 'any'], [5, 17, 'any'], [8, 17, 'any'],
  // Ère 4 : la recherche
  [16, 17, 'cuivre'], [18, 17, 'uranium'],
  [13, 11, 'any'], [13, 14, 'any'], [16, 11, 'any'], [18, 11, 'any'], [16, 14, 'any'], [18, 14, 'any'],
  [11, 13, 'any'], [11, 17, 'any'], [13, 17, 'any'],
];
export const SIEGE_AT = { c: 5, r: 4 };
export const DEPOT_AT = { c: 11, r: 4 };
export const CHANTIER_AT = { c: 8, r: 8 };

function makeTiles(site) {
  const mods = SITES[site]?.mods || {};
  const roads = new Set(ROADS.map(([c, r]) => `${c},${r}`));
  const tiles = [];
  for (let r = 0; r < N; r += 1) {
    for (let c = 0; c < N; c += 1) {
      let t = 'herbe';
      if (r <= 2) t = mods.noRiver ? 'sable' : 'eau';
      if (roads.has(`${c},${r}`)) t = 'route';
      tiles.push({ t, zone: zoneOf(c, r) });
    }
  }
  return tiles;
}

export function createGame(meta = { points: 0, cycle: 1, done: [] }, site = 'cadarache') {
  const mods = SITES[site]?.mods || {};
  const S = {
    v: SCHEMA, site, meta: { points: 0, cycle: 1, done: [], ...meta },
    credits: site === 'cadarache' ? 250 : 5e5, earned: 0, time: 0,
    era: SITES[site]?.start ?? 2, stage: 0, given: {},
    tiles: makeTiles(site), slots: [], buildings: [], nextId: 1,
    fleet: {}, depotLvl: 1, siegeLvl: 1, vehicles: [], lines: [], extraWorkers: 0, prio: [...DEFAULT_PRIO],
    stock: {}, research: { pts: 0, done: [] }, pollution: 0,
    contracts: [], contractClock: 30, incident: null, nextIncident: 240,
    quest: 0, story: [], flags: {}, savedAt: null,
  };
  if (site !== 'cadarache') S.era = 4;
  for (const k of Object.keys(RES)) S.stock[k] = 0;
  for (const f of FLEET) S.fleet[f.id] = { n: 0, lvl: 1 };
  SLOTS.forEach(([c, r, kind], i) => {
    const k = kind === 'river' && mods.noRiver ? 'any' : kind;
    S.slots.push({ id: i + 1, c, r, kind: k, zone: zoneOf(c, r), b: null });
  });
  addBuilding(S, 'siege', SIEGE_AT.c, SIEGE_AT.r);
  addBuilding(S, 'depot', DEPOT_AT.c, DEPOT_AT.r);
  addBuilding(S, 'chantier', CHANTIER_AT.c, CHANTIER_AT.r);
  S.fleet.chariot.n = 1;
  if (site !== 'cadarache') { S.fleet.chariot.n = 4; S.fleet.camionnette.n = 3; S.fleet.camion.n = 2; }
  return S;
}

export function addBuilding(S, type, c, r, slotId = null) {
  const b = { id: S.nextId++, type, c, r, slot: slotId, lvl: 1, inb: {}, outb: {}, prog: 0, work: 0, made: 0, staff: 0 };
  S.buildings.push(b);
  if (slotId) S.slots.find((s) => s.id === slotId).b = b.id;
  return b;
}

export function hydrate(saved) {
  if (saved?.v === 5) migrate5(saved);
  if (!saved || saved.v !== SCHEMA) return null;
  saved.vehicles ??= [];
  saved.lines ??= [];
  return saved;
}

// Parties v3.2 (livraisons auto) : bâtiments déjà pourvus en ouvriers, véhicules libres, pas de ligne.
function migrate5(S) {
  S.v = SCHEMA; S.lines = [];
  let used = 0;
  for (const b of S.buildings) {
    const k = BUILDINGS[b.type]?.kind;
    b.staff = ['collector', 'factory', 'lab'].includes(k) ? STAFF_MAX : 0;
    used += b.staff;
  }
  S.extraWorkers = Math.max(0, used - (S.site === 'cadarache' ? SIEGE_WORKERS : 30));
  for (const v of S.vehicles || []) { v.job = null; v.line = null; v.load = 0; v.path = null; }
}
