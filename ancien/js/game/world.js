// Création d'une partie (v4, façon Production Chain Tycoon). Carte de 30 × 30 cases en 3 × 3 zones :
// Cadarache au centre (offerte), les autres zones s'achètent avec des ressources quand l'ère les ouvre.
// La Durance traverse la carte d'ouest en est. Forêts, collines, bancs de sable et gisements sont des
// terrains : les bâtiments de récolte se posent dessus. Les villages sont du décor (et des quêtes).

import { MAP_N, ZONE, RES, SITES, START_STOCK, START_ZONE, BUILDINGS, FREE_RESEARCH, techList } from './data.js';

export const SCHEMA = 8;
const N = MAP_N;
const ORES = ['fer', 'charbon', 'cuivre', 'uranium', 'niobium', 'lithium'];
const ORE_ADJ = [[0, 0], [1, 0], [0, 1], [1, 1]];

// Garantie : un gisement doit toujours offrir au moins 2 cases voisines (une mine 2×2 tient dessus).
// Un village ou un obstacle peut ronger un gisement posé plus tôt ; blocked marque les cases prises
// par un bâtiment ou une route existants (pour réparer une sauvegarde sans rien écraser).
function repairOreClusters(tiles, blocked = null) {
  const T = (c, r) => (c >= 0 && r >= 0 && c < N && r < N ? tiles[r * N + c] : null);
  const hasBuildableCluster = (zc, zr, t) => {
    for (let r = zr; r < zr + ZONE - 1; r += 1) for (let c = zc; c < zc + ZONE - 1; c += 1) {
      let n = 0; for (const [dc, dr] of ORE_ADJ) if (T(c + dc, r + dr)?.t === t) n += 1;
      if (n >= 2) return true;
    }
    return false;
  };
  const forceCluster = (zc, zr, t) => {
    for (let r = zr + 1; r < zr + ZONE - 2; r += 1) for (let c = zc + 1; c < zc + ZONE - 2; c += 1) {
      const ok = ORE_ADJ.every(([dc, dr]) => {
        const x = T(c + dc, r + dr); if (!x || x.t !== 'herbe' || x.obs || x.road) return false;
        return !blocked || !blocked.has((r + dr) * N + (c + dc));
      });
      if (ok) { for (const [dc, dr] of ORE_ADJ) T(c + dc, r + dr).t = t; return; }
    }
  };
  for (let z = 0; z < 9; z += 1) {
    const zc = (z % 3) * ZONE; const zr = Math.floor(z / 3) * ZONE;
    for (const t of ORES) {
      let count = 0;
      for (let r = zr; r < zr + ZONE; r += 1) for (let c = zc; c < zc + ZONE; c += 1) if (T(c, r)?.t === t) count += 1;
      if (count > 0 && !hasBuildableCluster(zc, zr, t)) forceCluster(zc, zr, t);
    }
  }
}

// Après génération (ou réparation), une case isolée d'un terrain (gisement, forêt, colline) qui n'a
// aucune voisine du même type ne sert à rien (une mine/scierie fait au moins 2x2) et bloque la case
// pour rien : on la rend à l'herbe. Ne touche jamais une case déjà prise par un bâtiment/route.
function pruneSingleTiles(tiles, types, blocked = null) {
  const seen = new Array(tiles.length).fill(false);
  for (let i = 0; i < tiles.length; i += 1) {
    if (seen[i] || !types.includes(tiles[i].t)) continue;
    const type = tiles[i].t;
    const stack = [i]; seen[i] = true; const grp = [i];
    while (stack.length) {
      const idx = stack.pop();
      const r = Math.floor(idx / N); const c = idx % N;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc; const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= N || nr >= N) continue;
        const ni = nr * N + nc;
        if (!seen[ni] && tiles[ni].t === type) { seen[ni] = true; stack.push(ni); grp.push(ni); }
      }
    }
    if (grp.length < 2 && grp.every((idx) => !blocked || !blocked.has(idx))) for (const idx of grp) tiles[idx].t = 'herbe';
  }
}

export const zoneOf = (c, r) => Math.floor(r / ZONE) * 3 + Math.floor(c / ZONE);
export const ZONE_CENTER = (z) => [(z % 3) * ZONE + ZONE / 2 - 0.5, Math.floor(z / 3) * ZONE + ZONE / 2 - 0.5];

// Villages (décor + quêtes de livraison) : coin haut-gauche d'un bloc 3 × 3.
export const TOWNS = [
  { id: 'saintpaul', name: 'Saint-Paul', c: 16, r: 3 },
  { id: 'manosque', name: 'Manosque', c: 4, r: 4 },
  { id: 'vinon', name: 'Vinon', c: 16, r: 29 },
  { id: 'aix', name: 'Aix', c: 29, r: 29 },
];
export const TOWN_SIZE = 4;
export const ENTREPOT_AT = { c: 16, r: 19 };
export const CHANTIER_AT = { c: 19, r: 19 };

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const seedOf = (s) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
export const riverRow = (c) => 14 + Math.round(1.3 * Math.sin(c * 0.27 + 2.0));

function makeTiles(site) {
  const mods = SITES[site]?.mods || {};
  const rand = rng(seedOf(site));
  const tiles = [];
  for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) tiles.push({ t: 'herbe', z: zoneOf(c, r), road: false, obs: null });
  const T = (c, r) => (c >= 0 && r >= 0 && c < N && r < N ? tiles[r * N + c] : null);
  const set = (c, r, t, onlyGrass = true) => { const x = T(c, r); if (x && (!onlyGrass || x.t === 'herbe')) x.t = t; };
  const blob = (cx, cr, rad, t, dens = 0.85) => {
    for (let r = Math.floor(cr - rad); r <= Math.ceil(cr + rad); r += 1) for (let c = Math.floor(cx - rad); c <= Math.ceil(cx + rad); c += 1) {
      const d = Math.hypot(c - cx, r - cr);
      if (d <= rad && rand() < dens * (1 - (d / (rad + 0.5)) ** 3)) set(c, r, t);
    }
  };

  // La Durance (2 cases de large) et ses bancs de sable.
  for (let c = 0; c < N; c += 1) {
    const r0 = riverRow(c); const prev = c > 0 ? riverRow(c - 1) : r0;
    for (let r = Math.min(r0, prev); r <= Math.max(r0, prev) + 1; r += 1) set(c, r, mods.noRiver ? 'sable' : 'eau', false);
  }
  for (let c = 0; c < N; c += 1) {
    const r0 = riverRow(c);
    if (rand() < 0.3) set(c, r0 - 1, 'sable');
    if (rand() < 0.3) set(c, r0 + 2, 'sable');
  }

  // Cadarache (zone de départ) : posé à la main pour que le début soit toujours jouable.
  // Forêt à gauche de l'entrepôt, colline juste en dessous, sable au bord de la Durance.
  for (let r = 18; r <= 22; r += 1) for (let c = 12; c <= 15; c += 1) if (!(c === 12 && (r === 18 || r === 22))) set(c, r, 'foret');
  for (let r = 21; r <= 23; r += 1) for (let c = 16; c <= 18; c += 1) if (!(c === 18 && r === 23)) set(c, r, 'colline');
  for (const [c, r] of [[21, 16], [22, 16], [21, 17], [22, 17]]) { const x = T(c, r); if (x && x.t === 'herbe') x.t = 'sable'; }
  for (const [c, r] of [[13, 16], [14, 16], [13, 17]]) { const x = T(c, r); if (x && x.t === 'herbe') x.t = 'sable'; }
  for (const [c, r] of [[23, 22], [13, 13 + 10]]) { const x = T(c, r); if (x && x.t === 'herbe') x.obs = 'buisson'; }
  T(22, 23).obs = 'rocher';

  // Les autres zones : forêts, collines et gisements selon l'ère qui les ouvre.
  const feats = {
    0: [['colline', 2.5, 2], ['cuivre', 1.6, 1], ['uranium', 1.2, 1], ['foret', 2, 1]],
    1: [['foret', 2.4, 2], ['colline', 2, 1]],
    2: [['niobium', 1.5, 1], ['colline', 2.2, 1], ['foret', 2, 1], ['lithium', 1, 1]],
    3: [['fer', 1.8, 1], ['charbon', 1.2, 1], ['foret', 2.2, 2], ['colline', 1.6, 1]],
    5: [['charbon', 1.8, 1], ['fer', 1.3, 1], ['colline', 1.8, 1]],
    6: [['niobium', 1.3, 1], ['foret', 2.6, 2], ['cuivre', 1.2, 1]],
    7: [['uranium', 1.6, 1], ['cuivre', 1.2, 1], ['foret', 1.8, 1]],
    8: [['lithium', 1.8, 1], ['colline', 2, 1], ['charbon', 1.2, 1]],
  };
  // Garde une marge autour des villages, pour qu'il reste la place de leur faire de jolies routes
  // tout autour sans tomber sur un gisement ou une forêt collée au bord.
  const TOWN_BUF = 2;
  const nearTown = (cx, cr) => TOWNS.some((tw) => cx > tw.c - TOWN_BUF && cx < tw.c + TOWN_SIZE + TOWN_BUF && cr > tw.r - TOWN_BUF && cr < tw.r + TOWN_SIZE + TOWN_BUF);
  for (const [z, list] of Object.entries(feats)) {
    const zc = (Number(z) % 3) * ZONE; const zr = Math.floor(Number(z) / 3) * ZONE;
    for (const [t, rad, n] of list) {
      for (let k = 0; k < n; k += 1) {
        let cx; let cr; let tries = 0;
        do { cx = zc + 2 + rand() * (ZONE - 4); cr = zr + 2 + rand() * (ZONE - 4); tries += 1; }
        while (tries < 60 && (T(Math.round(cx), Math.round(cr)).t !== 'herbe' || Math.abs(cr - riverRow(Math.round(cx))) < 3 || nearTown(cx, cr)));
        blob(cx, cr, rad * 1.25, t, ['foret', 'colline'].includes(t) ? 0.85 : 0.95);
      }
    }
  }
  if (mods.crowded) for (let i = 0; i < 8; i += 1) blob(rand() * N, rand() * N, 2, 'colline');

  // Villages
  for (const tw of TOWNS) for (let r = tw.r; r < tw.r + TOWN_SIZE; r += 1) for (let c = tw.c; c < tw.c + TOWN_SIZE; c += 1) set(c, r, 'ville', false);

  // Obstacles sur une partie des prairies (hors Cadarache), nettoyables contre des ressources.
  const OBS = ['rocher', 'buisson', 'souche'];
  for (const x of tiles) if (x.t === 'herbe' && x.z !== START_ZONE && rand() < (mods.crowded ? 0.22 : 0.13)) x.obs = OBS[Math.floor(rand() * 3)];
  // Le chantier et l'entrepôt de départ sont sur de la prairie dégagée.
  for (let r = CHANTIER_AT.r; r < CHANTIER_AT.r + 4; r += 1) for (let c = CHANTIER_AT.c; c < CHANTIER_AT.c + 4; c += 1) Object.assign(T(c, r), { t: 'herbe', obs: null });
  for (let r = ENTREPOT_AT.r; r < ENTREPOT_AT.r + 2; r += 1) for (let c = ENTREPOT_AT.c; c < ENTREPOT_AT.c + 2; c += 1) Object.assign(T(c, r), { t: 'herbe', obs: null });

  repairOreClusters(tiles);
  pruneSingleTiles(tiles, [...ORES, 'foret', 'colline']);
  return tiles;
}

export function createGame(meta = { points: 0, done: [] }, site = 'cadarache') {
  const S = {
    v: SCHEMA, site, meta: { points: 0, done: [], rep: {}, moonDone: false, marsDone: false, ...meta }, time: 0,
    stage: 0, stageBusy: null, stock: {}, known: [],
    tiles: makeTiles(site), buildings: [], nextId: 1, zones: [START_ZONE],
    bonusUp: {}, free: {}, pollution: 0, boostLeft: 0, buildBoostLeft: 0, techOfferUsed: false,
    bonus: { next: 240, active: null },
    diplo: { next: 150, active: null, choice: null },
    hazmat: { risk: 0, incident: null, poll: 0 },
    market: { mult: {}, offer: null, contract: null, offerTimer: 60 },
    research: { done: [], active: null, roadTier: 0, queue: [], capTier: {} },
    challenge: { active: null, cooldown: 0 },
    quests: { done: [], claimed: [] }, deliveries: {}, stats: { made: {}, harvest: 0, built: {} },
    seen: {}, story: [], tutorial: null, savedAt: null, rev: 1,
  };
  for (const k of Object.keys(RES)) S.stock[k] = 0;
  const start = site === 'cadarache' ? START_STOCK : { bois: 3000, pierre: 3000, planches: 3000, beton: 5000, acier: 5000, pain: 500 };
  for (const [k, n] of Object.entries(start)) { S.stock[k] = n; S.known.push(k); }
  if (site !== 'cadarache') S.zones = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((z) => z === START_ZONE);
  addBuilding(S, 'chantier', CHANTIER_AT.c, CHANTIER_AT.r);
  addBuilding(S, 'entrepot', ENTREPOT_AT.c, ENTREPOT_AT.r);
  return S;
}

export function addBuilding(S, type, c, r) {
  const b = { id: S.nextId++, type, c, r, lvl: 1, busy: null, spent: {}, made: 0, e: 0 };
  S.buildings.push(b);
  S.rev += 1;
  return b;
}

export function hydrate(saved) {
  if (!saved || saved.v !== SCHEMA) return null;
  saved.rev = (saved.rev || 0) + 1;
  saved.seen ??= {};
  saved.free ??= {};
  saved.bonusUp ??= {};
  saved.meta ??= { points: 0, done: [] };
  saved.meta.rep ??= {};
  saved.meta.moonDone ??= false;
  saved.meta.marsDone ??= false;
  saved.techOfferUsed ??= false;
  saved.buildBoostLeft ??= 0;
  saved.diplo ??= { next: 150, active: null, choice: null };
  saved.hazmat ??= { risk: 0, incident: null, poll: 0 };
  saved.market ??= { mult: {}, offer: null, contract: null, offerTimer: 60 };
  saved.challenge ??= { active: null, cooldown: 0 };
  // v4.5 : le labo de recherche remplace le déblocage par étapes. Pour une sauvegarde existante, on
  // considère déjà découvert tout ce qu'elle avait déjà construit, et tout ce que son ancien niveau
  // de déblocage (étapes du chantier) lui donnait déjà : personne ne perd l'accès à ce qu'il avait.
  if (!saved.research) {
    const already = new Set(saved.buildings.map((b) => b.type));
    const oldUnlockLevel = saved.site === 'cadarache' ? saved.stage : 9 + saved.stage * 2;
    for (const t of techList()) if ((BUILDINGS[t].unlock ?? 99) <= oldUnlockLevel) already.add(t);
    saved.research = { done: techList().filter((t) => already.has(t)), active: null, roadTier: 0, queue: [], capTier: {} };
  }
  saved.research.queue ??= [];
  saved.research.capTier ??= {};
  // v4.1 : le courant passe par les routes, les pylônes disparaissent (remboursés à 100 %).
  for (const b of saved.buildings.filter((x) => x.type === 'pylone')) for (const [r, n] of Object.entries(b.spent || {})) saved.stock[r] = (saved.stock[r] || 0) + n;
  saved.buildings = saved.buildings.filter((x) => x.type !== 'pylone');
  if (saved.free) delete saved.free.pylone;
  // v4.4 : un gisement trop clairsemé (village qui l'a rongé) bloquait une mine ; on répare les sauvegardes existantes.
  const blocked = new Set();
  for (const b of saved.buildings) {
    const s = BUILDINGS[b.type]?.size || 2;
    for (let r = b.r; r < b.r + s; r += 1) for (let c = b.c; c < b.c + s; c += 1) blocked.add(r * N + c);
  }
  repairOreClusters(saved.tiles, blocked);
  pruneSingleTiles(saved.tiles, [...ORES, 'foret', 'colline'], blocked);
  return saved;
}
