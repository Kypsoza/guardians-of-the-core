// Carte de Cadarache : chantier central, Durance à l'est, gisements variables selon la graine.
import { N, SITE, SIZE, BUILDINGS } from './data.js';

export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const key = (c, r) => r * N + c;
export const inside = (c, r) => c >= 0 && r >= 0 && c < N && r < N;

const cache = new Map();
/** Terrain calculé depuis la graine (jamais sauvegardé) : eau, pierre, fer, foret, champ ou herbe. */
export function terrain(seed) {
  if (cache.has(seed)) return cache.get(seed);
  const R = rng(seed); const t = new Array(N * N).fill('herbe');
  for (let r = 0; r < N; r += 1) { // la Durance ondule sur le bord est
    const edge = 21 + Math.round(Math.sin(r / 4 + (seed % 7)) * 0.6);
    for (let c = edge; c < N; c += 1) t[key(c, r)] = 'eau';
  }
  const swap = R() < 0.5;
  const blob = (kind, c0, r0, w, h) => {
    const dc = Math.round(R() * 2 - 1); const dr = Math.round(R() * 2 - 1);
    for (let r = 0; r < h; r += 1) for (let c = 0; c < w; c += 1) {
      const corner = (c === 0 || c === w - 1) && (r === 0 || r === h - 1);
      if (corner && R() < 0.6) continue;
      const cc = c0 + c + dc; const rr = r0 + r + dr;
      if (inside(cc, rr) && t[key(cc, rr)] !== 'eau') t[key(cc, rr)] = kind;
    }
  };
  blob(swap ? 'fer' : 'pierre', 2, 1, 6, 5);
  blob(swap ? 'pierre' : 'fer', 14, 1, 6, 5);
  blob('foret', 1, 16, 6, 7);
  blob('champ', 13, 17, 8, 6);
  cache.set(seed, t);
  return t;
}

export function startRoads() {
  const s = new Set();
  const a = SITE.c - 1; const b = SITE.c + SITE.size;
  for (let k = a; k <= b; k += 1) { s.add(key(k, a)); s.add(key(k, b)); s.add(key(a, k)); s.add(key(b, k)); }
  for (let r = b; r < 20; r += 1) s.add(key(11, r)); // rue du village
  for (let c = b; c < N; c += 1) s.add(key(c, a)); // route du pont
  return [...s];
}

const anchor = key(SITE.c - 1, SITE.r - 1);
/** Anneau du chantier et route du pont : toujours en place, ils relient la ville au monde. */
export const fixedRoad = (k) => { const c = k % N; const r = (k - c) / N; const a = SITE.c - 1; const b = SITE.c + SITE.size; return (r === a && c >= a) || (c >= a && c <= b && r >= a && r <= b); };
/** Cases de route réellement reliées au chantier. */
const nets = new WeakMap(); // même tableau et même longueur : même réseau
export function network(roads) {
  const hit = nets.get(roads); if (hit && hit.n === roads.length) return hit.seen;
  const all = new Set(roads); const seen = new Set(all.has(anchor) ? [anchor] : []); const queue = [...seen];
  while (queue.length) { const k = queue.pop(); const x = k % N; const y = (k - x) / N; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = key(x + dx, y + dy); if (inside(x + dx, y + dy) && all.has(n) && !seen.has(n)) { seen.add(n); queue.push(n); } } }
  nets.set(roads, { n: roads.length, seen }); return seen;
}
export const around = (c, r) => { const out = []; for (let k = 0; k < SIZE; k += 1) out.push([c + k, r + SIZE], [c + SIZE, r + k], [c + k, r - 1], [c - 1, r + k]); return out.filter(([x, y]) => inside(x, y)); };
export const linked = (net, c, r) => around(c, r).some(([x, y]) => net.has(key(x, y)));
/** Peut-on poser une route ici ? */
export function roadError(S, c, r, occ = occupancy(S)) { if (!inside(c, r)) return 'hors'; if (inSite(c, r)) return 'chantier'; if (terrain(S.seed)[key(c, r)] === 'eau') return 'eau'; if (occ.has(key(c, r))) return 'occupe'; return null; }

export const footprint = (c, r) => { const out = []; for (let y = 0; y < SIZE; y += 1) for (let x = 0; x < SIZE; x += 1) out.push([c + x, r + y]); return out; };
const inSite = (c, r) => c >= SITE.c && r >= SITE.r && c < SITE.c + SITE.size && r < SITE.r + SITE.size;

export function occupancy(S, ignoreId = 0) {
  const o = new Map();
  for (const b of S.buildings) if (b.id !== ignoreId) for (const [c, r] of footprint(b.c, b.r)) o.set(key(c, r), b.id);
  return o;
}

/** Renvoie null si l'emplacement convient, sinon la raison ('hors', 'eau', 'route', 'occupe', 'chantier', ou 'terrain:xxx'). */
export function placeError(S, type, c, r, ignoreId = 0, occ = occupancy(S, ignoreId)) {
  const t = terrain(S.seed); const roads = new Set(S.roads); let good = 0;
  for (const [x, y] of footprint(c, r)) {
    if (!inside(x, y)) return 'hors';
    if (inSite(x, y)) return 'chantier';
    if (t[key(x, y)] === 'eau') return 'eau';
    if (roads.has(key(x, y))) return 'route';
    if (occ.has(key(x, y))) return 'occupe';
    if (t[key(x, y)] === BUILDINGS[type].terrain) good += 1;
  }
  if (BUILDINGS[type].terrain && good < 2) return `terrain:${BUILDINGS[type].terrain}`;
  return connection(S, c, r, occ) ? null : 'acces';
}

/** Plus court tracé pour raccorder la parcelle (tableau vide si elle touche déjà une route, null si impossible). */
export function connection(S, c, r, occ = occupancy(S)) {
  const roads = network(S.roads); const t = terrain(S.seed);
  const own = new Set(footprint(c, r).map(([x, y]) => key(x, y)));
  const ring = around(c, r);
  const from = new Map(); const queue = [];
  for (const [x, y] of ring) {
    if (!inside(x, y)) continue; const k = key(x, y);
    if (roads.has(k)) return [];
    if (!own.has(k) && !occ.has(k) && !inSite(x, y) && t[k] !== 'eau' && !from.has(k)) { from.set(k, -1); queue.push(k); }
  }
  while (queue.length) {
    const k = queue.shift(); const x = k % N; const y = (k - x) / N;
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const nx = x + dx; const ny = y + dy; if (!inside(nx, ny)) continue; const nk = key(nx, ny);
      if (roads.has(nk)) { const path = []; let p = k; while (p !== -1) { path.push(p); p = from.get(p); } return path; }
      if (from.has(nk) || own.has(nk) || occ.has(nk) || inSite(nx, ny) || t[nk] === 'eau') continue;
      from.set(nk, k); queue.push(nk);
    }
  }
  return null;
}

/** Emplacement valide le plus proche d'un point, pour proposer une pose correcte d'emblée. */
export function suggest(S, type, c0 = 11, r0 = 17, ignoreId = 0) {
  let best = null; let bd = Infinity; const occ = occupancy(S, ignoreId);
  for (let r = 0; r < N - 1; r += 1) for (let c = 0; c < N - 1; c += 1) {
    const near = (c - c0) ** 2 + (r - r0) ** 2; if (near >= bd) continue;
    const link = placeError(S, type, c, r, ignoreId, occ) ? null : connection(S, c, r, occ);
    if (!link) continue;
    const d = near + link.length * 6;
    if (d < bd) { bd = d; best = { c, r }; }
  }
  return best;
}
