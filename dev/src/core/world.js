// Carte de Cadarache : chantier central, Durance à l'est, gisements variables selon la graine.
import { N, SITE, SIZE, BUILDINGS, ZONE, OFF, RING, HOME_ZONES, FERTILE } from './data.js';
import { mapOf } from './maps.js';

export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const key = (c, r) => r * N + c;
export const inside = (c, r) => c >= 0 && r >= 0 && c < N && r < N;

// --- Zones : 6 × 6 carrés de 12 cases, ceux du centre offerts, les autres à acheter
const ACROSS = N / ZONE; export const ZONES = ACROSS * ACROSS;
/** Numéro actuel d'une zone de la carte de 4 × 4 (avant la 0.6.6) : elle se retrouve au milieu, entourée d'une couronne. */
export const zoneOld = (z) => (Math.floor(z / 4) + 1) * ACROSS + (z % 4) + 1;
export const zoneAt = (c, r) => (inside(c, r) ? Math.floor(r / ZONE) * ACROSS + Math.floor(c / ZONE) : -1);
export const zoneBox = (z) => [(z % ACROSS) * ZONE, Math.floor(z / ACROSS) * ZONE];
export const owns = (S, z) => HOME_ZONES.includes(z) || S.zones.includes(z);
export const mine = (S, c, r) => { const z = zoneAt(c, r); return z >= 0 && owns(S, z); };
/** Une zone s'achète si elle touche la ville par un côté. */
export const zoneOpen = (S, z) => { if (z < 0 || z >= ZONES || owns(S, z) || deepSea(S.seed, z)) return false; const x = z % ACROSS; const y = (z - x) / ACROSS; return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < ACROSS && y + b < ACROSS && owns(S, (y + b) * ACROSS + x + a)); };
/** Cases de chaque gisement d'une zone. */
export function zoneContent(seed, z) { const t = terrain(seed); const [c0, r0] = zoneBox(z); const n = {}; for (let r = r0; r < r0 + ZONE; r += 1) for (let c = c0; c < c0 + ZONE; c += 1) { const k = t[key(c, r)]; if (k !== 'herbe') n[k] = (n[k] || 0) + 1; } return n; }
export const riverEdge = (seed, r) => OFF + 21 + Math.round(Math.sin((r - OFF) / 4 + (seed % 7)) * 0.6);
const RIVER = 5; // largeur de la Durance
/** Une zone presque toute en mer ne s'achète pas : il n'y a rien à y bâtir. */
const deepSea = (seed, z) => mapOf(seed) === 'ile' && (zoneContent(seed, z).eau || 0) > ZONE * ZONE * 0.8;
/** L'eau et la roche des sommets : ni route, ni bâtiment. */
export const wild = (k) => k === 'eau' || k === 'roc';

/** Zones de la couronne extérieure, dans l'ordre de la carte. */
const OUTER = Array.from({ length: ZONES }, (_, z) => z).filter((z) => { const x = z % ACROSS; const y = (z - x) / ACROSS; return x === 0 || y === 0 || x === ACROSS - 1 || y === ACROSS - 1; });
/** Gisements de la couronne (0.6.6) : l'uranium n'existe que là, le gaz et le charbon y sont plus riches. */
function outer(seed, blob, mix) {
  const Z = rng(seed + 31337); const goods = mix([['uranium', 'foret'], ['uranium', 'pierre'], ['uranium', 'champ'], ['gaz', 'fer'], ['gaz', 'sable'], ['gaz', 'champ'], ['gaz', 'cuivre'], ['charbon', 'foret'], ['charbon', 'champ'], ['charbon', 'pierre'],
    ['cuivre', 'foret'], ['cuivre', 'champ'], ['sable', 'charbon'], ['sable', 'champ'], ['fer', 'foret'], ['fer', 'champ'], ['pierre', 'foret'], ['foret', 'champ'], ['foret', 'champ'], ['foret', 'gaz']]);
  OUTER.forEach((z, i) => { const [c0, r0] = zoneBox(z); const [a, b] = goods[i]; blob(a, c0 + 2, r0 + 1, 6, 4, Z); blob(b, c0 + 3, r0 + 7, 6, 4, Z); });
}
const cache = new Map();
/** Terrain calculé depuis la graine (jamais sauvegardé) : eau, pierre, fer, foret, champ, sable, cuivre, charbon ou herbe. */
export function terrain(seed) {
  if (cache.has(seed)) return cache.get(seed);
  const R = rng(seed); const t = new Array(N * N).fill('herbe');
  for (let r = 0; r < N; r += 1) { // la Durance ondule sur le bord est
    const edge = riverEdge(seed, r); for (let c = edge; c < edge + RIVER; c += 1) t[key(c, r)] = 'eau';
  }
  const swap = R() < 0.5;
  const blob = (kind, c0, r0, w, h, R) => {
    const dc = Math.round(R() * 2 - 1); const dr = Math.round(R() * 2 - 1);
    for (let r = 0; r < h; r += 1) for (let c = 0; c < w; c += 1) {
      const corner = (c === 0 || c === w - 1) && (r === 0 || r === h - 1);
      if (corner && R() < 0.6) continue;
      const cc = c0 + c + dc; const rr = r0 + r + dr;
      if (inside(cc, rr) && t[key(cc, rr)] !== 'eau') t[key(cc, rr)] = kind;
    }
  };
  // Les zones de départ d'abord : leur tirage ne doit jamais changer, des parties y sont bâties.
  blob(swap ? 'fer' : 'pierre', OFF + 2, OFF + 1, 6, 5, R);
  blob(swap ? 'pierre' : 'fer', OFF + 14, OFF + 1, 6, 5, R);
  blob('foret', OFF + 1, OFF + 16, 6, 7, R);
  blob('champ', OFF + 13, OFF + 17, 8, 6, R);
  const X = rng(seed + 7919); const mix = (a) => { for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(X() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const deal = (zones, goods) => zones.forEach((o, i) => { const z = zoneOld(o); const [c0, r0] = zoneBox(z); const east = o % 4 === 3 ? 3 : 0; blob(goods[i][0], c0 + 1 + east, r0 + 1, 5, 4, X); blob(goods[i][1], c0 + (east ? 5 : 6), r0 + 7, 5, 4, X); });
  // Une zone voisine sur deux au moins porte chaque matière nouvelle : le choix existe dès le premier achat.
  deal([1, 2, 4, 7, 8, 11, 13, 14], mix([['cuivre', 'pierre'], ['cuivre', 'champ'], ['sable', 'foret'], ['sable', 'fer'], ['charbon', 'fer'], ['charbon', 'champ'], ['cuivre', 'charbon'], ['sable', 'pierre']]));
  deal([0, 3, 12, 15], mix([['cuivre', 'sable'], ['charbon', 'cuivre'], ['fer', 'sable'], ['champ', 'charbon']]));
  // Terre agricole en plus, seulement sur l'herbe : une grande ville demande beaucoup de blé.
  const Y = rng(seed + 104729); const field = (c0, r0, w, h) => { for (let r = r0; r < r0 + h; r += 1) for (let c = c0; c < c0 + w; c += 1) if (inside(c, r) && t[key(c, r)] === 'herbe') t[key(c, r)] = 'champ'; };
  field(OFF + 7, OFF + 19, 7, 5); for (const z of [1, 2, 4, 8, 13, 14, 0, 12]) if (Y() < 0.6) { const [c0, r0] = zoneBox(zoneOld(z)); field(c0 + 1, r0 + 7, 4, 4); }
  outer(seed, blob, mix);
  // Matières de la 0.6.7 : sur l'herbe seulement, pour ne rien changer aux gisements déjà exploités.
  const V = rng(seed + 60013); const rare = [...Array(6).fill('bauxite'), ...Array(5).fill('lithium'), ...Array(5).fill('niobium'), ...Array(4).fill('tungstene')]; for (let i = rare.length - 1; i > 0; i -= 1) { const j = Math.floor(V() * (i + 1)); [rare[i], rare[j]] = [rare[j], rare[i]]; }
  OUTER.forEach((z, i) => { const [c0, r0] = zoneBox(z); const top = V() < 0.5 ? 0 : 5; for (let r = r0 + top; r < r0 + top + 7; r += 1) for (let c = c0 + 7; c < c0 + 12; c += 1) if (t[key(c, r)] === 'herbe') t[key(c, r)] = rare[i]; });
  reshape(seed, t); cache.set(seed, t);
  return t;
}
/** Bosses douces d'une côte ou d'un relief, entre -1 et 1. */
const swell = (seed, c, r) => { const p = seed % 89; return (Math.sin(c * 0.37 + p) + Math.sin(r * 0.43 - p * 1.7) + Math.sin((c - r) * 0.29 + p * 0.6)) / 3; };
/** Les autres cartes partent de la Provence, puis la transforment. Les quatre zones de départ gardent leurs gisements. */
function reshape(seed, t) {
  const map = mapOf(seed); if (map === 'provence') return; const R = rng(seed + 424243); const home = (z) => HOME_ZONES.includes(z); const mid = N / 2;
  if (map === 'ile') for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { const x = Math.abs(c + 0.5 - mid); const y = Math.abs(r + 0.5 - mid); if ((x ** 3 + y ** 3) ** (1 / 3) > 29 + swell(seed, c, r) * 2.5) t[key(c, r)] = 'eau'; }
  if (map === 'montagne') for (let z = 0; z < ZONES; z += 1) {
    if (home(z)) continue; const [c0, r0] = zoneBox(z); const pc = c0 + 3 + R() * 6; const pr = r0 + 3 + R() * 6; const w = 1.9 + R() * 1.1; const less = R() < 0.65;
    for (let r = r0 + 1; r < r0 + ZONE - 1; r += 1) for (let c = c0 + 1; c < c0 + ZONE - 1; c += 1) { const k = key(c, r); if (t[k] === 'champ' && less) t[k] = 'herbe'; if ((t[k] === 'herbe' || t[k] === 'champ') && Math.hypot(c + 0.5 - pc, r + 0.5 - pr) < w + swell(seed, c * 2, r * 2) * 0.8) t[k] = 'roc'; }
  }
  if (map === 'desert') for (let z = 0; z < ZONES; z += 1) { if (home(z)) continue; const [c0, r0] = zoneBox(z); const less = R() < 0.6; const dry = R() < 0.4; for (let r = r0; r < r0 + ZONE; r += 1) for (let c = c0; c < c0 + ZONE; c += 1) { const k = key(c, r); if ((t[k] === 'champ' && less) || (t[k] === 'foret' && dry)) t[k] = c < riverEdge(seed, r) ? 'sable' : 'herbe'; } }
  // Tout ce que la partie réclame doit rester sur la carte : une matière trop rare reçoit un gisement de secours.
  const rare = map === 'ile' ? 3 : 2; const need = { cuivre: 2, sable: 2, charbon: 2, pierre: 1, fer: 1, foret: map === 'ile' ? 5 : 2, champ: 2, gaz: rare, uranium: rare, bauxite: rare, lithium: rare, niobium: rare, tungstene: rare }; const PATCH = 4;
  for (let n = 1; n <= 5; n += 1) for (const kind of Object.keys(need)) { // un premier gisement pour chacune, puis un deuxième, et ainsi de suite
    if (need[kind] < n || patches(t, kind) >= n) continue;
    const at = []; for (let r = 1; r < N - PATCH - 1; r += 1) for (let c = 1; c < N - PATCH - 1; c += 1) { const z = zoneAt(c, r); if (home(z) || zoneAt(c + PATCH - 1, r + PATCH - 1) !== z || r <= SITE.r - 1 && r + PATCH > SITE.r - 1) continue; let ok = true; for (let y = 0; y < PATCH && ok; y += 1) for (let x = 0; x < PATCH && ok; x += 1) ok = t[key(c + x, r + y)] === 'herbe'; if (ok) at.push([c, r]); }
    if (!at.length) continue; const [c, r] = at[Math.floor(R() * at.length)]; for (let y = 0; y < PATCH; y += 1) for (let x = 0; x < PATCH; x += 1) t[key(c + x, r + y)] = kind;
  }
  if (map === 'ile') { const near = (c, r) => { for (let y = -3; y <= 3; y += 1) for (let x = -3; x <= 3; x += 1) if (!inside(c + x, r + y) || t[key(c + x, r + y)] === 'eau') return true; return false; }; const sand = []; t.forEach((k, i) => { const c = i % N; const r = (i - c) / N; if (k === 'herbe' && !home(zoneAt(c, r)) && near(c, r)) sand.push(i); }); for (const i of sand) t[i] = 'sable'; } // plages : le sable vient de la côte
}
/** Nombre de zones hors départ où cette matière occupe au moins 14 cases de terre. */
function patches(t, kind) { const n = new Array(ZONES).fill(0); t.forEach((k, i) => { if (k === kind) n[zoneAt(i % N, Math.floor(i / N))] += 1; }); return n.filter((q, z) => q >= 14 && !HOME_ZONES.includes(z)).length; }

const fields = new Map();
/** Richesse du sol pour un usage, case par case ; 0 où il ne donne rien. `champ` : terre fertile, `nappe` : eau sous terre, sinon un gisement. */
export function field(seed, kind) {
  const id = `${seed}|${kind}`; if (fields.has(id)) return fields.get(id); const t = terrain(seed); const out = new Float32Array(N * N); const span = FERTILE.high - FERTILE.low; const far = (from) => { // distance de chaque case à celles de départ
    const d = new Float32Array(N * N).fill(99); let edge = []; t.forEach((k, i) => { if (from(k)) { d[i] = 0; edge.push(i); } }); while (edge.length) { const next = []; for (const i of edge) { const c = i % N; const r = (i - c) / N; for (const [x, y] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) if (inside(x, y) && d[key(x, y)] > d[i] + 1) { d[key(x, y)] = d[i] + 1; next.push(key(x, y)); } } edge = next; } return d; };
  const p = (seed % 97) * 0.7 + (kind === 'nappe' ? 2.1 : 0); const wave = (x, y) => { const c = x - RING; const r = y - RING; return (Math.sin(c * 0.55 + p) + Math.cos(r * 0.48 - p) + Math.sin((c + r) * 0.31 + p * 2)) / 3; }; // -1 à 1, compté depuis l'ancienne carte
  const dry = mapOf(seed) === 'desert'; const d = kind === 'champ' ? far((k) => k === 'champ') : kind === 'nappe' ? far((k) => k === 'eau') : far((k) => k !== kind);
  t.forEach((k, i) => {
    const c = i % N; const r = (i - c) / N; const w = wave(c, r); let v = 0; if (wild(k)) return;
    if (kind === 'champ') { if (k !== 'herbe' && k !== 'champ') return; v = k === 'champ' ? 0.86 + w * 0.14 : 0.72 * Math.exp(-d[i] / (dry ? 2.2 : 5)) + Math.max(0, 1 - Math.abs(c - riverEdge(seed, r)) / 5) * 0.25 + (dry ? 0 : 0.13 * (1 + w)); }
    else if (kind === 'nappe') v = 0.75 * Math.exp(-d[i] / 7) + 0.42 * (1 + w) * (dry ? 0.75 : 1);
    else { if (k !== kind) return; v = 0.45 + Math.min(3, d[i]) * 0.17 + w * 0.12; }
    const x = (Math.min(1, v) - FERTILE.min) / (1 - FERTILE.min); if (x > 0) out[i] = FERTILE.low + span * x;
  });
  fields.set(id, out); return out;
}
/** Sol dont dépend un bâtiment, ou '' s'il se pose partout de la même façon. */
export const soilOf = (type) => BUILDINGS[type].terrain || BUILDINGS[type].field || '';
/** Rendement d'un bâtiment à cet endroit, entre 0.7 et 1.3. Une case hors du gisement compte comme la plus pauvre. */
export const richAt = (seed, type, c, r, w = sizeOf(type)) => { const k = soilOf(type); if (!k) return 1; const f = field(seed, k); return footprint(c, r, w).reduce((n, [x, y]) => n + ((inside(x, y) && f[key(x, y)]) || FERTILE.low), 0) / (w * w); };

// --- Taille : un carré de 2 cases de côté, sauf pour les bâtiments qui en prennent plus
export const sizeOf = (type) => BUILDINGS[type].size || SIZE;
/** Côté d'un bâtiment déjà posé. Ceux d'avant la 0.6.6 gardent leur parcelle de 2 × 2. */
export const wideOf = (b) => b.w || SIZE;

/** Route qui fait le tour du chantier, tracée pendant sa préparation. */
export function ringRoads() { const s = []; const a = SITE.c - 1; const b = SITE.c + SITE.size; for (let k = a; k <= b; k += 1) s.push(key(k, a), key(k, b), key(a, k), key(b, k)); return s; }
/** Routes du départ : celle du pont, seule sur un terrain vague. */
export function startRoads(village = false) {
  const a = SITE.c - 1; const b = SITE.c + SITE.size; const s = new Set(village ? ringRoads() : []);
  if (village) for (let r = b; r < OFF + 20; r += 1) s.add(key(OFF + 11, r)); // rue du village
  for (let c = a; c < N; c += 1) s.add(key(c, a)); // route du pont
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
export const around = (c, r, w = SIZE) => { const out = []; for (let k = 0; k < w; k += 1) out.push([c + k, r + w], [c + w, r + k], [c + k, r - 1], [c - 1, r + k]); return out.filter(([x, y]) => inside(x, y)); };
export const linked = (net, c, r, w = SIZE) => around(c, r, w).some(([x, y]) => net.has(key(x, y)));
/** Peut-on poser une route ici ? */
export function roadError(S, c, r, occ = occupancy(S)) { if (!inside(c, r)) return 'hors'; if (!mine(S, c, r)) return 'zone'; if (inSite(S, c, r)) return 'chantier'; const k = key(c, r); const w = terrain(S.seed)[k]; if (wild(w)) return w; if (occ.has(k) && occ.get(k) !== RAIL) return 'occupe'; return null; }
export const RAIL = -2; // case d'une voie ferrée dans la table des places occupées
const beside = (k) => { const c = k % N; const o = []; if (c) o.push(k - 1); if (c < N - 1) o.push(k + 1); if (k >= N) o.push(k - N); if (k < N * (N - 1)) o.push(k + N); return o; };
const NONE = [];
/** Peut-on poser une voie ferrée ici ? Elle passe partout chez soi, sauf sur le chantier. */
export function railError(S, c, r) { if (!inside(c, r)) return 'hors'; if (!mine(S, c, r)) return 'zone'; return inSite(S, c, r) ? 'chantier' : null; }
/** Comment la voie passe sur chaque case : 'sol', 'rue' (passage à niveau), 'pont' sur l'eau, 'tunnel' sous un bâtiment, un rocher ou une rue longée. */
export function railKinds(S, cells = S.rails || NONE) {
  const t = terrain(S.seed); const roads = roadCells(S.roads); const rails = new Set([...(S.rails || NONE), ...cells]); const built = new Set(); for (const b of S.buildings) for (const [c, r] of footprint(b.c, b.r, wideOf(b))) built.add(key(c, r));
  return new Map(cells.map((k) => [k, t[k] === 'eau' ? 'pont' : t[k] === 'roc' || built.has(k) ? 'tunnel' : !roads.has(k) ? 'sol' : beside(k).some((n) => rails.has(n) && roads.has(n)) ? 'tunnel' : 'rue']));
}

export const footprint = (c, r, w = SIZE) => { const out = []; for (let y = 0; y < w; y += 1) for (let x = 0; x < w; x += 1) out.push([c + x, r + y]); return out; };
/** Terrain réservé à ITER. Tant que sa route n'existe pas, le tour est réservé aussi. */
const inSite = (S, c, r) => { const e = S.prep <= 2 ? 1 : 0; return c >= SITE.c - e && r >= SITE.r - e && c < SITE.c + SITE.size + e && r < SITE.r + SITE.size + e; };

export function occupancy(S, ignoreId = 0) {
  const o = new Map(); for (const k of S.rails || NONE) o.set(k, RAIL);
  for (const b of S.buildings) if (b.id !== ignoreId) for (const [c, r] of footprint(b.c, b.r, wideOf(b))) o.set(key(c, r), b.id);
  return o;
}

const sets = new WeakMap(); // cases de route d'un même tracé, sans reconstruire l'ensemble à chaque question
const roadCells = (roads) => { const hit = sets.get(roads); if (hit && hit.n === roads.length) return hit.set; const set = new Set(roads); sets.set(roads, { n: roads.length, set }); return set; };
/** Côté de la rivière que touche cette parcelle : 1 si l'eau est à l'est, -1 à l'ouest, 0 si elle est loin. */
export function shoreOf(seed, c, r, w = SIZE) { const t = terrain(seed); const wet = (x) => { let n = 0; for (let y = r; y < r + w; y += 1) if (inside(x, y) && t[key(x, y)] === 'eau') n += 1; return n * 2 >= w; }; return wet(c + w) ? 1 : wet(c - 1) ? -1 : 0; }
/** La parcelle est-elle libre et sur le bon terrain ? Ne vérifie pas l'accès. */
function groundError(S, type, c, r, occ, w = sizeOf(type), ignoreId = 0) {
  const t = terrain(S.seed); const roads = roadCells(S.roads); const kind = BUILDINGS[type].terrain; let good = 0; let dry = 0;
  const soil = BUILDINGS[type].field ? field(S.seed, BUILDINGS[type].field) : null; const spare = w > SIZE ? Math.floor(w * w * 0.6) : 0; // la maison et la cour d'une grande ferme se passent de bonne terre
  for (let y = r; y < r + w; y += 1) for (let x = c; x < c + w; x += 1) {
    if (!inside(x, y)) return 'hors'; if (!mine(S, x, y)) return 'zone';
    if (inSite(S, x, y)) return 'chantier'; const k = key(x, y);
    if (wild(t[k])) return t[k];
    if (roads.has(k)) return 'route';
    if (occ.has(k)) return occ.get(k) === RAIL ? 'rail' : 'occupe';
    if (soil && !soil[k]) { dry += 1; if (dry > spare) return `sol:${BUILDINGS[type].field}`; } if (t[k] === kind) good += 1;
  }
  if (kind && good < 2) return `terrain:${kind}`; const d = BUILDINGS[type];
  if (d.shore && !shoreOf(S.seed, c, r, w)) return 'rive'; if (d.source === 'riviere' && Math.min(Math.abs(c + w - riverEdge(S.seed, r)), Math.abs(c - riverEdge(S.seed, r) - RIVER)) > 2) return 'fleuve';
  if (d.gap && S.buildings.some((b) => b.type === type && b.id !== ignoreId && Math.max(Math.abs(b.c - c), Math.abs(b.r - r)) < w + d.gap)) return `espace:${type}`;
  return null;
}
/** Renvoie null si l'emplacement convient, sinon la raison ('hors', 'eau', 'route', 'occupe', 'chantier', ou 'terrain:xxx'). */
export const placeError = (S, type, c, r, ignoreId = 0, occ = occupancy(S, ignoreId)) => { const w = spanOf(S, type, ignoreId); return groundError(S, type, c, r, occ, w, ignoreId) || (connection(S, c, r, occ, w) ? null : 'acces'); };
/** Côté de la parcelle à poser : celui du bâtiment déplacé, sinon celui du modèle. */
export const spanOf = (S, type, id = 0) => { const b = id && S.buildings.find((x) => x.id === id); return b ? wideOf(b) : sizeOf(type); };

/** Plus court tracé pour raccorder la parcelle (tableau vide si elle touche déjà une route, null si impossible). */
export function connection(S, c, r, occ = occupancy(S), w = SIZE) {
  const roads = network(S.roads); const t = terrain(S.seed);
  const own = new Set(footprint(c, r, w).map(([x, y]) => key(x, y)));
  const ring = around(c, r, w);
  const from = new Map(); const queue = [];
  for (const [x, y] of ring) {
    if (!inside(x, y)) continue; const k = key(x, y);
    if (roads.has(k)) return [];
    if (!own.has(k) && !occ.has(k) && !inSite(S, x, y) && mine(S, x, y) && !wild(t[k]) && !from.has(k)) { from.set(k, -1); queue.push(k); }
  }
  while (queue.length) {
    const k = queue.shift(); const x = k % N; const y = (k - x) / N;
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const nx = x + dx; const ny = y + dy; if (!inside(nx, ny)) continue; const nk = key(nx, ny);
      if (roads.has(nk)) { const path = []; let p = k; while (p !== -1) { path.push(p); p = from.get(p); } return path; }
      if (from.has(nk) || own.has(nk) || occ.has(nk) || inSite(S, nx, ny) || !mine(S, nx, ny) || wild(t[nk])) continue;
      from.set(nk, k); queue.push(nk);
    }
  }
  return null;
}

/** Distance de chaque case libre à la route la plus proche, calculée d'un seul coup pour toute la carte. */
function reach(S, occ) {
  const d = new Int16Array(N * N).fill(-1); const t = terrain(S.seed); let edge = [...network(S.roads)]; for (const k of edge) d[k] = 0;
  while (edge.length) { const next = []; for (const k of edge) { const x = k % N; const y = (k - x) / N; for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const nx = x + dx; const ny = y + dy; const nk = key(nx, ny); if (!inside(nx, ny) || d[nk] >= 0 || occ.has(nk) || wild(t[nk]) || inSite(S, nx, ny) || !mine(S, nx, ny)) continue; d[nk] = d[k] + 1; next.push(nk); } } edge = next; }
  return d;
}
/** Emplacement valide le plus proche d'un point, pour proposer une pose correcte d'emblée. */
export function suggest(S, type, c0 = OFF + 11, r0 = OFF + 17, ignoreId = 0) {
  const occ = occupancy(S, ignoreId); const far = reach(S, occ); const list = []; const t = terrain(S.seed); const kind = BUILDINGS[type].terrain; const rich = soilOf(type); const w = spanOf(S, type, ignoreId);
  for (let r = 0; r < N - 1; r += 1) for (let c = 0; c < N - 1; c += 1) {
    if (groundError(S, type, c, r, occ, w, ignoreId)) continue; let way = Infinity; for (const [x, y] of around(c, r, w)) { const d = far[key(x, y)]; if (d >= 0 && d < way) way = d; }
    let waste = 0; for (const [x, y] of footprint(c, r, w)) { const k = t[key(x, y)]; if (k !== 'herbe' && k !== kind && BUILDINGS[type].field !== 'champ') waste += 1; } if (rich) waste += (FERTILE.high - richAt(S.seed, type, c, r, w)) * 4; // ne recouvre pas un gisement utile sans raison
    if (way < Infinity) list.push([(c - c0) ** 2 + (r - r0) ** 2 + way * 6 + waste * 60, c, r]);
  }
  list.sort((a, b) => a[0] - b[0]); for (const [, c, r] of list.slice(0, 40)) if (connection(S, c, r, occ, w)) return { c, r };
  return null;
}

/** La place existe, mais des bâtiments ferment le passage. Renvoie ceux qu'il faut bouger pour poser ce modèle, ou null si aucune place n'existe. */
export function walled(S, type) {
  const occ = occupancy(S); const t = terrain(S.seed); const w = sizeOf(type); const spots = new Map(); const kept = new Set(S.buildings.filter((b) => BUILDINGS[b.type].fixed || BUILDINGS[b.type].monument).map((b) => b.id)); kept.add(RAIL);
  for (let r = 0; r < N - 1; r += 1) for (let c = 0; c < N - 1; c += 1) if (!groundError(S, type, c, r, occ, w)) for (const [x, y] of around(c, r, w)) if (inside(x, y)) spots.set(key(x, y), [c, r]);
  if (!spots.size) return null; const roads = network(S.roads); const best = new Map([...roads].map((k) => [k, 0])); const from = new Map(); const queue = [[...roads], []]; // un bâtiment à traverser compte pour 1, le terrain libre pour 0
  for (let n = 0; n < queue.length && n < 12; n += 1) for (const k of queue[n]) { if (best.get(k) !== n) continue;
    if (spots.has(k)) { const ids = new Set(); for (let p = k; p !== undefined; p = from.get(p)) if (occ.has(p) && !roads.has(p)) ids.add(occ.get(p)); const [c, r] = spots.get(k); return { c, r, ids: [...ids] }; }
    const x = k % N; const y = (k - x) / N; for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const nx = x + dx; const ny = y + dy; const nk = key(nx, ny); if (!inside(nx, ny) || wild(t[nk]) || inSite(S, nx, ny) || !mine(S, nx, ny)) continue; const o = occ.get(nk); if (o && kept.has(o)) continue; const v = n + (o && o !== occ.get(k) ? 1 : 0); if (v < (best.get(nk) ?? Infinity)) { best.set(nk, v); from.set(nk, k); (queue[v] ||= []).push(nk); } } }
  return null;
}
