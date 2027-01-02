// Carte de Cadarache : chantier central, Durance à l'est, gisements variables selon la graine.
import { N, SITE, SIZE, BUILDINGS, ZONE, OFF, RING, HOME_ZONES, FERTILE } from './data.js';
import { mapOf } from './maps.js';
import { openMap } from './ten.js';
import { genOf, baseOf, oldOf, sculpt } from './relief.js';
import { draw } from './shoe.js';

export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const key = (c, r) => r * N + c;
export const inside = (c, r) => c >= 0 && r >= 0 && c < N && r < N;

// --- Zones : 6 × 6 carrés de 12 cases, ceux du centre offerts, les autres à acheter
const ACROSS = N / ZONE; export const ZONES = ACROSS * ACROSS;
/** Numéro actuel d'une zone de la carte de 4 × 4 (avant la 0.6.6) : elle se retrouve au milieu, entourée d'une couronne. */
export const zoneOld = (z) => (Math.floor(z / 4) + 1) * ACROSS + (z % 4) + 1;
export const zoneAt = (c, r) => (inside(c, r) ? Math.floor(r / ZONE) * ACROSS + Math.floor(c / ZONE) : -1);
export const zoneBox = (z) => [(z % ACROSS) * ZONE, Math.floor(z / ACROSS) * ZONE];
/** Sur une carte ouverte, toute la région est à aménager : aucune zone à acheter. */
export const owns = (S, z) => (!S.land && openMap(S)) || HOME_ZONES.includes(z) || S.zones.includes(z);
export const mine = (S, c, r) => { const z = zoneAt(c, r); return z >= 0 && owns(S, z); };
/** Chantier d'ITER de cette partie : l'endroit choisi par le joueur, ou celui d'origine. Un pays garde toujours le sien. */
export const siteOf = (S) => { const p = !S.land && S.sitePlacement; return p ? { c: p.c, r: p.r, size: SITE.size } : SITE; };
/** Une zone s'achète si elle touche la ville par un côté. */
export const zoneOpen = (S, z) => { if (z < 0 || z >= ZONES || owns(S, z) || deepSea(S.seed, z)) return false; const x = z % ACROSS; const y = (z - x) / ACROSS; return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < ACROSS && y + b < ACROSS && owns(S, (y + b) * ACROSS + x + a)); };
/** Cases de chaque gisement d'une zone. */
export function zoneContent(seed, z) { const t = terrain(seed); const [c0, r0] = zoneBox(z); const n = {}; for (let r = r0; r < r0 + ZONE; r += 1) for (let c = c0; c < c0 + ZONE; c += 1) { const k = t[key(c, r)]; if (k !== 'herbe') n[k] = (n[k] || 0) + 1; } return n; }
/** Bord ouest de la rivière sur cette rangée. Loin de toute carte (999) là où elle ne coule pas. */
export const riverEdge = (seed, r) => { const g = genOf(seed); if (g < 3) return oldEdge(seed, r); terrain(seed); const e = rivers.get(seed); return e ? e[r]?.[0] ?? 999 : oldEdge(seed, r); };
export const riverWide = (seed, r) => { if (genOf(seed) < 3) return RIVER; terrain(seed); const e = rivers.get(seed); return e ? e[r]?.[1] || 0 : RIVER; };
const rivers = new Map(); const oldEdge = (seed, r) => OFF + 21 + Math.round(Math.sin((r - OFF) / 4 + (baseOf(seed) % 7)) * 0.6);
const RIVER = 5; // largeur de la Durance
/** Une zone presque toute en mer ne s'achète pas : il n'y a rien à y bâtir. */
const deepSea = (seed, z) => mapOf(seed) === 'ile' && (zoneContent(seed, z).eau || 0) > ZONE * ZONE * 0.8;
/** L'eau et la roche des sommets : ni route, ni bâtiment. */
export const wild = (k) => k === 'eau' || k === 'roc';

// --- Régions (0.8.1) : chaque zone a une vocation. Les mines se regroupent, les plaines restent libres pour habiter.
const loopOf = (a) => { const l = []; const b = ACROSS - 1 - a; for (let x = a; x < b; x += 1) l.push(a * ACROSS + x); for (let y = a; y < b; y += 1) l.push(y * ACROSS + b); for (let x = b; x > a; x -= 1) l.push(b * ACROSS + x); for (let y = b; y > a; y -= 1) l.push(y * ACROSS + a); return l; };
const OUTER = loopOf(0); const INNER = loopOf(1); // couronne du bord, puis celle qui touche la ville de départ
/** Deux massifs miniers face à face, leurs champs de chaque côté, et de grandes plaines entre les deux. m : mines, c : champs, p : plaine. */
const BELT = { outer: 'mmmmmcccpppmmmpppccc', inner: 'cmmccppmpppc' };
/** Matières par paire. Les premières se trouvent à un seul achat du départ. */
const NEAR_ORES = [['cuivre', 'charbon'], ['sable', 'fer'], ['cuivre', 'sable']];
const FAR_ORES = [['uranium', 'charbon'], ['gaz', 'bauxite'], ['lithium', 'cuivre'], ['niobium', 'pierre'], ['tungstene', 'fer'], ['uranium', 'niobium'], ['gaz', 'tungstene'], ['bauxite', 'lithium']];
const plans = new Map();
/** Vocation et matières de chaque zone : { role: 'depart' | 'mines' | 'champs' | 'plaine', ores }. */
function planOf(seed) {
  if (plans.has(seed)) return plans.get(seed); const R = rng(seed + 81001); const plan = Array.from({ length: ZONES }, () => ({ role: 'depart', ores: [] })); const side = Math.floor(R() * 4); const back = R() < 0.5;
  const mix = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; const near = mix(NEAR_ORES); const far = mix(FAR_ORES);
  for (const [loop, belt, ores] of [[INNER, BELT.inner, near], [OUTER, BELT.outer, far]]) { const n = loop.length / 4; loop.forEach((z, i) => { const at = (i + side * n) % loop.length; const k = belt[back ? (n + loop.length - i) % loop.length : i]; plan[loop[at]] = { role: { m: 'mines', c: 'champs', p: 'plaine' }[k], ores: k === 'm' ? ores.pop() : [] }; }); }
  plans.set(seed, plan); return plan;
}
/** Ce qu'une zone apporte à la ville, connu avant de l'acheter. */
export const roleOf = (seed, z) => { if (genOf(seed) < 3) return planOf(baseOf(seed))[z].role; let p = plans.get(seed); if (!p) plans.set(seed, p = Array.from({ length: ZONES }, (_, i) => { if (HOME_ZONES.includes(i)) return 'depart'; const n = zoneContent(seed, i); const crop = (n.champ || 0) + (n.foret || 0); const ore = Object.entries(n).reduce((a, [k, q]) => a + (/champ|foret|eau|roc/.test(k) ? 0 : q), 0); return ore > 24 ? 'mines' : crop > 34 ? 'champs' : 'plaine'; })); return p[z]; };
const cache = new Map(); const heights = new Map(); const FLAT = new Uint8Array(N * N); const flats = new Map();
/** Zones d'une partie d'avant la 0.9, dont le sol ne bouge pas quand la région s'ouvre. À appeler avant de lire son terrain. */
export function keepFlat(seed, zones) { const was = flats.get(seed); if (was && was.join() === zones.join()) return; flats.set(seed, [...zones]); cache.delete(seed); heights.delete(seed); }
/** Palier de chaque case, 0 au bord de l'eau. Une carte d'avant la 1.0 est plate. */
export const levels = (seed) => { if (genOf(seed) === 1) return FLAT; terrain(seed); return heights.get(seed) || FLAT; };
/** Région sur mesure : son sol vient de la partie, jamais de la graine. À appeler avant de lire son terrain. */
export function plant(seed, t, l, edges, soil = null) { if (cache.get(seed) === t) return; soils.set(seed, soil); cache.set(seed, t); heights.set(seed, l); rivers.set(seed, edges); plans.delete(seed); for (const id of [...fields.keys()]) if (id.startsWith(`${seed}|`)) fields.delete(id); }
const soils = new Map(); // richesse gardée au point près là où une ville exploitait déjà la terre
export const planted = (seed) => cache.has(seed);
/** Une carte en fer à cheval : { t, l, edges, D (son plan : gisements, massifs, rivière), tries }. Sert au décor et aux emplacements conseillés. */
export const shoeOf = (seed) => { const id = baseOf(seed); if (!shoes.has(id)) { if (shoes.size > 12) shoes.clear(); shoes.set(id, draw(id, rng)); } return shoes.get(id); }; const shoes = new Map();
/** Ce rectangle tient-il sur un seul palier ? */
export function flatAt(seed, c, r, w = SIZE, h = w) { const l = levels(seed); if (l === FLAT) return true; const v = l[key(c, r)]; for (let y = r; y < r + h; y += 1) for (let x = c; x < c + w; x += 1) if (l[key(x, y)] !== v) return false; return true; }
/** Forêt défrichée par la partie : le sol de sa graine, ces cases en herbe. Une copie est rangée à la place du sol d'origine, jamais modifié. */
const origin = new WeakMap();
export function applyClearing(S) {
  const now = terrain(S.seed); const base = origin.get(now) || now; const list = (S.cleared || []).filter((k) => base[k] === 'foret');
  if (!list.length) { if (base !== now) cache.set(S.seed, base); return; }
  const t = [...base]; for (const k of list) t[k] = 'herbe'; origin.set(t, base); cache.set(S.seed, t);
}
/** Terrain calculé depuis la graine (jamais sauvegardé) : eau, roc, forêt, champ, un gisement ou de l'herbe. */
export function terrain(seed) {
  if (cache.has(seed)) return cache.get(seed); if (genOf(seed) === 4) return terrain(oldOf(seed)); // région sur mesure pas encore lue dans sa partie
  if (genOf(seed) === 3) { const x = shoeOf(seed); heights.set(seed, x.l); rivers.set(seed, x.edges); cache.set(seed, x.t); return x.t; }
  if (genOf(seed) === 2) { const t = [...terrain(baseOf(seed))]; heights.set(seed, sculpt(seed, t, (z) => roleOf(seed, z), rng, flats.get(seed))); cache.set(seed, t); return t; }
  const R = rng(seed); const t = new Array(N * N).fill('herbe');
  for (let r = 0; r < N; r += 1) { // la Durance ondule sur le bord est
    const edge = riverEdge(seed, r); for (let c = edge; c < edge + RIVER; c += 1) t[key(c, r)] = 'eau';
  }
  const swap = R() < 0.5;
  const blob = (kind, c0, r0, w, h) => {
    const dc = Math.round(R() * 2 - 1); const dr = Math.round(R() * 2 - 1);
    for (let r = 0; r < h; r += 1) for (let c = 0; c < w; c += 1) {
      const corner = (c === 0 || c === w - 1) && (r === 0 || r === h - 1); if (corner && R() < 0.6) continue;
      const cc = c0 + c + dc; const rr = r0 + r + dr; if (inside(cc, rr) && t[key(cc, rr)] !== 'eau') t[key(cc, rr)] = kind;
    }
  };
  // Les zones de départ : leur tirage ne doit jamais changer, des parties y sont bâties.
  blob(swap ? 'fer' : 'pierre', OFF + 2, OFF + 1, 6, 5); blob(swap ? 'pierre' : 'fer', OFF + 14, OFF + 1, 6, 5); blob('foret', OFF + 1, OFF + 16, 6, 7); blob('champ', OFF + 13, OFF + 17, 8, 6);
  for (let r = OFF + 19; r < OFF + 24; r += 1) for (let c = OFF + 7; c < OFF + 14; c += 1) if (t[key(c, r)] === 'herbe') t[key(c, r)] = 'champ'; // une grande ville demande beaucoup de blé
  shape(seed, t); regions(seed, t); cache.set(seed, t);
  return t;
}
/** Bosses douces d'une côte, d'un relief ou d'un gisement, entre -1 et 1. */
const swell = (seed, c, r) => { const p = seed % 89; return (Math.sin(c * 0.37 + p) + Math.sin(r * 0.43 - p * 1.7) + Math.sin((c - r) * 0.29 + p * 0.6)) / 3; };
/** La mer autour de l'île, les sommets de la montagne. */
function shape(seed, t) {
  const map = mapOf(seed); const R = rng(seed + 424243); const mid = N / 2;
  if (map === 'ile') for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { const x = Math.abs(c + 0.5 - mid); const y = Math.abs(r + 0.5 - mid); if ((x ** 3 + y ** 3) ** (1 / 3) > 29 + swell(seed, c, r) * 2.5) t[key(c, r)] = 'eau'; }
  if (map === 'montagne') for (let z = 0; z < ZONES; z += 1) {
    if (HOME_ZONES.includes(z)) continue; const [c0, r0] = zoneBox(z); const edge = (q) => (roleOf(seed, z) === 'mines' ? (q < 0.5 ? 1.5 + q * 2 : 8.5 + q * 2) : 3 + q * 6); const pc = c0 + edge(R()); const pr = r0 + edge(R()); const w = 1.9 + R() * 1.1; R(); // en zone minière, le sommet reste dans un coin : au milieu, il couperait les gisements en bandes trop fines
    for (let r = r0 + 1; r < r0 + ZONE - 1; r += 1) for (let c = c0 + 1; c < c0 + ZONE - 1; c += 1) if (t[key(c, r)] === 'herbe' && Math.hypot(c + 0.5 - pc, r + 0.5 - pr) < w + swell(seed, c * 2, r * 2) * 0.8) t[key(c, r)] = 'roc';
  }
}
const ORE_CELLS = 40; // un gisement : quatre mines à l'aise, plus riche en son milieu
/** Remplit chaque zone selon sa vocation, sur la terre qui lui reste. */
function regions(seed, t) {
  const map = mapOf(seed); const R = rng(seed + 81002); const plan = planOf(seed);
  /** Prend les `n` cases les plus proches d'un point, avec un bord irrégulier. */
  const paint = (cells, kind, n) => { if (!cells.length) return; const c = cells.reduce((v, x) => v + x[0], 0) / cells.length; const r = cells.reduce((v, x) => v + x[1], 0) / cells.length; const jc = R() * 2 - 1; const jr = R() * 2 - 1; const d = ([x, y]) => Math.hypot(x - c - jc, y - r - jr) + swell(seed, x * 3, y * 3) * 0.9; for (const [x, y] of [...cells].sort((a, b) => d(a) - d(b)).slice(0, n)) t[key(x, y)] = kind; };
  plan.forEach(({ role, ores }, z) => {
    if (role === 'depart') return; const [c0, r0] = zoneBox(z); const land = []; for (let r = r0; r < r0 + ZONE; r += 1) for (let c = c0; c < c0 + ZONE; c += 1) if (t[key(c, r)] === 'herbe') land.push([c, r]);
    if (land.length < 20) return; const wide = (i) => { const l = land.map((x) => x[i]); return Math.max(...l) - Math.min(...l); }; const long = wide(0) === wide(1) ? (R() < 0.5 ? 0 : 1) : wide(0) > wide(1) ? 0 : 1; const l = [...land].sort((a, b) => a[long] - b[long] || a[1 - long] - b[1 - long]); if (R() < 0.5) l.reverse(); const cut = Math.floor(l.length / 2);
    if (role === 'mines') { const n = Math.min(ORE_CELLS, Math.floor(cut * 0.8)); paint(l.slice(0, cut), ores[0], n); paint(l.slice(cut), ores[1], n); }
    else if (role === 'champs') { const at = Math.floor(l.length * 0.62); paint(l.slice(0, at), 'champ', Math.floor(at * { provence: 0.8, ile: 0.8, montagne: 0.65, desert: 0.4 }[map])); paint(l.slice(at), 'foret', Math.floor((l.length - at) * 0.75)); }
    else paint(l.slice(0, Math.floor(l.length / 4)), 'foret', 9 + Math.floor(R() * 6)); // un bosquet, le reste est libre
  });
  // Tout ce que la partie réclame doit rester sur la carte : une matière trop rare reçoit un gisement de secours, en région minière si possible.
  const need = { cuivre: 1, sable: 1, charbon: 1, gaz: 1, uranium: 1, bauxite: 1, lithium: 1, niobium: 1, tungstene: 1, foret: 2, champ: 2 }; const PATCH = 5;
  for (const kind of Object.keys(need)) for (let guard = 0; (patches(t, kind) < need[kind] || t.filter((k) => k === kind).length < 30) && guard < 4; guard += 1) {
    const at = []; for (let r = 0; r <= N - PATCH; r += 1) for (let c = 0; c <= N - PATCH; c += 1) { const z = zoneAt(c, r); if (HOME_ZONES.includes(z) || zoneAt(c + PATCH - 1, r + PATCH - 1) !== z) continue; let free = 0; for (let y = 0; y < PATCH; y += 1) for (let x = 0; x < PATCH; x += 1) if (t[key(c + x, r + y)] === 'herbe') free += 1; if (free >= 18) at.push([c, r, free + (plan[z].role === 'mines' ? 100 : 0)]); }
    if (!at.length) break; const top = Math.max(...at.map((x) => x[2])); const l = at.filter((x) => x[2] >= top - 4); const [c, r] = l[Math.floor(R() * l.length)]; for (let y = 0; y < PATCH; y += 1) for (let x = 0; x < PATCH; x += 1) if (t[key(c + x, r + y)] === 'herbe') t[key(c + x, r + y)] = kind;
  }
  if (map === 'ile') { const sand = []; t.forEach((k, i) => { const c = i % N; const r = (i - c) / N; if (k === 'herbe' && !HOME_ZONES.includes(zoneAt(c, r)) && beside(i).some((n) => t[n] === 'eau')) sand.push(i); }); for (const i of sand) t[i] = 'sable'; } // plages
}
/** Nombre de zones hors départ où cette matière occupe au moins 14 cases de terre. */
function patches(t, kind) { const n = new Array(ZONES).fill(0); t.forEach((k, i) => { if (k === kind) n[zoneAt(i % N, Math.floor(i / N))] += 1; }); return n.filter((q, z) => q >= 14 && !HOME_ZONES.includes(z)).length; }

const fields = new Map();
/** Richesse du sol pour un usage, case par case ; 0 où il ne donne rien. `champ` : terre fertile, `nappe` : eau sous terre, sinon un gisement. */
export function field(seed, kind) {
  const id = `${seed}|${kind}`; if (fields.has(id)) return fields.get(id); const t = terrain(seed); const out = new Float32Array(N * N); const span = FERTILE.high - FERTILE.low; const far = (from) => { // distance de chaque case à celles de départ
    const d = new Float32Array(N * N).fill(99); let edge = []; t.forEach((k, i) => { if (from(k)) { d[i] = 0; edge.push(i); } }); while (edge.length) { const next = []; for (const i of edge) { const c = i % N; const r = (i - c) / N; for (const [x, y] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) if (inside(x, y) && d[key(x, y)] > d[i] + 1) { d[key(x, y)] = d[i] + 1; next.push(key(x, y)); } } edge = next; } return d; };
  const p = (oldOf(seed) % 97) * 0.7 + (kind === 'nappe' ? 2.1 : 0); const wave = (x, y) => { const c = x - RING; const r = y - RING; return (Math.sin(c * 0.55 + p) + Math.cos(r * 0.48 - p) + Math.sin((c + r) * 0.31 + p * 2)) / 3; }; // -1 à 1, compté depuis l'ancienne carte
  const dry = mapOf(seed) === 'desert'; const d = kind === 'champ' ? far((k) => k === 'champ') : kind === 'nappe' ? far((k) => k === 'eau') : far((k) => k !== kind);
  t.forEach((k, i) => {
    const c = i % N; const r = (i - c) / N; const w = wave(c, r); let v = 0; if (wild(k)) return;
    if (kind === 'champ') { if (k !== 'herbe' && k !== 'champ') return; v = k === 'champ' ? 0.86 + w * 0.14 : 0.72 * Math.exp(-d[i] / (dry ? 2.2 : 5)) + Math.max(0, 1 - Math.abs(c - riverEdge(seed, r)) / 5) * 0.25 + (dry ? 0 : 0.13 * (1 + w)); }
    else if (kind === 'nappe') v = 0.75 * Math.exp(-d[i] / 7) + 0.42 * (1 + w) * (dry ? 0.75 : 1);
    else { if (k !== kind) return; v = 0.45 + Math.min(3, d[i]) * 0.17 + w * 0.12; }
    const x = (Math.min(1, v) - FERTILE.min) / (1 - FERTILE.min); if (x > 0) out[i] = FERTILE.low + span * x;
  });
  const own = soils.get(seed)?.[kind]; if (own) for (const k in own) out[k] = own[k];
  fields.set(id, out); return out;
}
/** Sol dont dépend un bâtiment, ou '' s'il se pose partout de la même façon. */
export const soilOf = (type) => BUILDINGS[type].terrain || BUILDINGS[type].field || '';
/** Rendement d'un bâtiment à cet endroit, entre 0.7 et 1.3. Une case hors du gisement compte comme la plus pauvre. */
export const richAt = (seed, type, c, r, w = sizeOf(type), h = w === sizeOf(type) ? deepOf(type) : w) => { const k = soilOf(type); if (!k) return 1; const f = field(seed, k); return footprint(c, r, w, h).reduce((n, [x, y]) => n + ((inside(x, y) && f[key(x, y)]) || FERTILE.low), 0) / (w * h); };

// --- Taille : un carré de 2 cases de côté, sauf pour les bâtiments qui en prennent plus
export const sizeOf = (type) => BUILDINGS[type].size || SIZE;
export const deepOf = (type) => BUILDINGS[type].deep || sizeOf(type);
/** Largeur (ouest-est) et profondeur (nord-sud) d'un bâtiment déjà posé. Il garde la taille qu'il avait le jour de sa pose. */
export const wideOf = (b) => b.w || SIZE; export const tallOf = (b) => b.h || b.w || SIZE;
/** Sens permis : 0 dans la longueur ouest-est, 1 tourné d'un quart. Une plage suit toujours la rive. */
export const turnsOf = (type) => { const d = BUILDINGS[type]; return d.lay ? [1] : d.wet || !d.deep ? [0] : [0, 1]; };
/** Parcelle [largeur, profondeur] d'un modèle à poser, ou d'un bâtiment que l'on déplace. `size` : taille choisie quand le modèle en a plusieurs. */
export function areaOf(S, type, id = 0, turn = null, size = 0) {
  const b = id ? S.buildings.find((x) => x.id === id) : null; const w0 = b ? wideOf(b) : size || sizeOf(type); const h0 = b ? tallOf(b) : size || deepOf(type); const long = Math.max(w0, h0); const thin = Math.min(w0, h0);
  const side = turn == null ? (b ? (h0 > w0 ? 1 : 0) : turnsOf(type)[0]) : turn; return side ? [thin, long] : [long, thin];
}
/** Toutes les cases prises par un bâtiment, champs compris. */
export const landOf = (b) => { const l = footprint(b.c, b.r, wideOf(b), tallOf(b)); if (b.plots) for (const k of b.plots) l.push([k % N, Math.floor(k / N)]); return l; };

/** Ancien anneau de route autour du chantier : il ne sert plus qu'aux villages déjà bâtis (pays, essais). */
export function ringRoads() { const s = []; const a = SITE.c - 1; const b = SITE.c + SITE.size; for (let k = a; k <= b; k += 1) s.push(key(k, a), key(k, b), key(a, k), key(b, k)); return s; }
/** Routes du départ : celle du pont, seule sur un terrain vague. */
export function startRoads(village = false) {
  const a = SITE.c - 1; const b = SITE.c + SITE.size; const s = new Set(village ? ringRoads() : []);
  if (village) for (let r = b; r < OFF + 20; r += 1) s.add(key(OFF + 11, r)); // rue du village
  for (let c = a; c < N; c += 1) s.add(key(c, a)); // route du pont
  return [...s];
}

const anchor = key(SITE.c - 1, SITE.r - 1);
/** Route du pont : toujours en place, elle relie la ville au monde. Dans un pays, l'anneau de son village aussi. */
export const fixedRoad = (k, S = null) => { const c = k % N; const r = (k - c) / N; const a = SITE.c - 1; const b = SITE.c + SITE.size; return (r === a && c >= a) || (!!S?.land && c >= a && c <= b && r >= a && r <= b); };
/** Bande d'une case à gauche, à droite et en bas du chantier. Elle lui appartient depuis la 0.7.6 : l'anneau de route passait là. */
const stripAt = ({ c: c0, r: r0, size }) => { const s = []; const a = c0 - 1; const b = c0 + size; const e = r0 + size; for (let r = r0; r <= e; r += 1) s.push(key(a, r), key(b, r)); for (let c = c0; c < b; c += 1) s.push(key(c, e)); return s; };
export const STRIP = stripAt(SITE); export const stripOf = (S) => { const s = siteOf(S); return s === SITE ? STRIP : stripAt(s); };
/** Parties d'avant la 0.7.6 : retire de l'anneau tout ce qui ne sert pas. Aucun bâtiment, aucune parcelle, aucune rue du joueur ne perd son accès. */
export function clearRing(S) {
  const old = network(S.roads); const strip = new Set(STRIP); const trams = new Set(S.trams || []); const linkedBefore = S.buildings.filter((b) => linked(old, b.c, b.r, wideOf(b), tallOf(b))); const lots = (S.lots || []).filter((k) => beside(k).some((n) => old.has(n))); const own = S.roads.filter((k) => old.has(k) && !strip.has(k));
  const fine = (roads) => { const net = network(roads); return own.every((k) => net.has(k)) && linkedBefore.every((b) => linked(net, b.c, b.r, wideOf(b), tallOf(b))) && lots.every((k) => beside(k).some((n) => net.has(n))); };
  const all = S.roads.filter((k) => !strip.has(k) || trams.has(k)); if (fine(all)) { S.roads = all; return; }
  for (const k of STRIP) { if (trams.has(k)) continue; const next = S.roads.filter((x) => x !== k); if (next.length < S.roads.length && fine(next)) S.roads = next; }
}
/** Cases de route réellement reliées au chantier. */
const nets = new WeakMap(); // même tableau et même longueur : même réseau
export function network(roads) {
  const hit = nets.get(roads); if (hit && hit.n === roads.length) return hit.seen;
  const all = new Set(roads); const seen = new Set(all.has(anchor) ? [anchor] : []); const queue = [...seen];
  while (queue.length) { const k = queue.pop(); const x = k % N; const y = (k - x) / N; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = key(x + dx, y + dy); if (inside(x + dx, y + dy) && all.has(n) && !seen.has(n)) { seen.add(n); queue.push(n); } } }
  nets.set(roads, { n: roads.length, seen }); return seen;
}
export const around = (c, r, w = SIZE, h = w) => { const out = []; for (let k = 0; k < Math.max(w, h); k += 1) { if (k < w) out.push([c + k, r + h]); if (k < h) out.push([c + w, r + k]); if (k < w) out.push([c + k, r - 1]); if (k < h) out.push([c - 1, r + k]); } return out.filter(([x, y]) => inside(x, y)); };
export const linked = (net, c, r, w = SIZE, h = w) => around(c, r, w, h).some(([x, y]) => net.has(key(x, y)));
/** Peut-on poser une route ici ? */
export function roadError(S, c, r, occ = occupancy(S)) { if (!inside(c, r)) return 'hors'; if (!mine(S, c, r)) return 'zone'; if (inSite(S, c, r)) return 'chantier'; const k = key(c, r); const w = terrain(S.seed)[k]; if (wild(w)) return w; if (occ.has(k) && occ.get(k) !== RAIL) return 'occupe'; return null; }
export const RAIL = -2; // case d'une voie ferrée dans la table des places occupées
const beside = (k) => { const c = k % N; const o = []; if (c) o.push(k - 1); if (c < N - 1) o.push(k + 1); if (k >= N) o.push(k - N); if (k < N * (N - 1)) o.push(k + N); return o; };
const NONE = [];
/** Peut-on poser une voie ferrée ici ? Elle passe partout chez soi, sauf sur le chantier. */
export function railError(S, c, r) { if (!inside(c, r)) return 'hors'; if (!mine(S, c, r)) return 'zone'; return inSite(S, c, r) ? 'chantier' : null; }
/** Comment la voie passe sur chaque case : 'sol', 'rue' (passage à niveau), 'pont' sur l'eau, 'tunnel' sous un bâtiment, un rocher ou une rue longée. */
export function railKinds(S, cells = S.rails || NONE) {
  const t = terrain(S.seed); const roads = roadCells(S.roads); const rails = new Set([...(S.rails || NONE), ...cells]); const built = new Set(); for (const b of S.buildings) for (const [c, r] of footprint(b.c, b.r, wideOf(b), tallOf(b))) built.add(key(c, r));
  return new Map(cells.map((k) => [k, t[k] === 'eau' ? 'pont' : t[k] === 'roc' || built.has(k) ? 'tunnel' : !roads.has(k) ? 'sol' : beside(k).some((n) => rails.has(n) && roads.has(n)) ? 'tunnel' : 'rue']));
}

export const footprint = (c, r, w = SIZE, h = w) => { const out = []; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) out.push([c + x, r + y]); return out; };
/** Terrain réservé à ITER, jusqu'à la route du pont. Le joueur trace ses routes autour. Dans un pays, le terrain garde son ancienne taille. */
export const inSite = (S, c, r) => { const e = S.land ? 0 : 1; const s = siteOf(S); return c >= s.c - e && r >= s.r && c < s.c + s.size + e && r < s.r + s.size + e; };

export function occupancy(S, ignoreId = 0) {
  const o = new Map(); for (const k of S.rails || NONE) o.set(k, RAIL);
  for (const b of S.buildings) if (b.id !== ignoreId) for (const [c, r] of landOf(b)) o.set(key(c, r), b.id);
  return o;
}

const sets = new WeakMap(); // cases de route d'un même tracé, sans reconstruire l'ensemble à chaque question
const roadCells = (roads) => { const hit = sets.get(roads); if (hit && hit.n === roads.length) return hit.set; const set = new Set(roads); sets.set(roads, { n: roads.length, set }); return set; };
/** Côté de la rivière que touche cette parcelle : 1 si l'eau est à l'est, -1 à l'ouest, 0 si elle est loin. Un port ou un barrage a déjà une partie dans l'eau. */
export function shoreOf(seed, c, r, w = SIZE, h = w) { const t = terrain(seed); const wet = (x) => { let n = 0; for (let y = r; y < r + h; y += 1) if (inside(x, y) && t[key(x, y)] === 'eau') n += 1; return n * 2 >= h; }; return wet(c + w - 1) ? 1 : wet(c) ? -1 : wet(c + w) ? 1 : wet(c - 1) ? -1 : 0; }
export const sideOf = (seed, b) => shoreOf(seed, b.c, b.r, wideOf(b), tallOf(b)) || 1;
/** Un ouvrage à moitié dans l'eau : un bord tout au sec, l'autre tout dans l'eau. */
function soaked(t, c, r, w, h, wet) {
  const n = (x) => { let s = 0; for (let y = r; y < r + h; y += 1) if (t[key(x, y)] === 'eau') s += 1; return s; }; let all = 0; for (let x = c; x < c + w; x += 1) all += n(x); const a = n(c); const z = n(c + w - 1); return ((a === 0 && z === h) || (a === h && z === 0)) && Math.abs(all / h - wet) <= 0.75;
}
/** Écart en cases entre deux parcelles : 0 quand elles se touchent. */
export const gapOf = (a, c, r, w, h) => Math.max(a.c - c - w, c - a.c - wideOf(a), a.r - r - h, r - a.r - tallOf(a));
/** Bois autour d'une cabane : chaque case de forêt libre compte, et se partage entre les cabanes voisines. */
export const WOOD = { reach: 4, full: 11, min: 5 };
export function treesAt(S, c, r, id = 0, occ = null, roads = roadCells(S.roads)) {
  const t = terrain(S.seed); const o = occ || occupancy(S, id); const huts = S.buildings.filter((b) => b.trees != null && b.id !== id && gapOf(b, c, r, 2, 2) < WOOD.reach * 2); let n = 0; const near = (b, x, y) => Math.hypot(x - b.c - 0.5, y - b.r - 0.5) <= WOOD.reach + 1;
  for (let y = Math.max(0, r - 5); y < Math.min(N, r + 7); y += 1) for (let x = Math.max(0, c - 5); x < Math.min(N, c + 7); x += 1) { const k = key(x, y); if (t[k] !== 'foret' || roads.has(k) || o.has(k) || (x >= c && x < c + 2 && y >= r && y < r + 2) || !near({ c, r }, x, y)) continue; n += 1 / (1 + huts.reduce((q, b) => q + (near(b, x, y) ? 1 : 0), 0)); }
  return n;
}
export const woodRich = (n) => Math.min(FERTILE.high, Math.max(0.25, n / WOOD.full));
/** Champs peints autour d'une ferme : `full` cases donnent la pleine récolte, `max` est la limite. */
export const PLOTS = { full: 12, max: 16, reach: 6, wild: 0.2 };
/** Une nouvelle ferme vit de ses champs. Celles d'avant la 0.7 ont déjà les leurs dans leur parcelle. */
/** Une ferme de la 0.7 a ses champs ; une ferme plus ancienne garde sa cour et ses cultures d'un seul tenant. */
export const farms = (b) => !!b.plots;
export const plotRich = (S, b) => { const f = field(S.seed, 'champ'); return Math.max(PLOTS.wild, (b.plots || []).reduce((n, k) => n + f[k], 0) / PLOTS.full); };
/** Peut-on semer cette case pour cette ferme ? */
export function plotError(S, b, c, r, occ = occupancy(S), set = new Set(b.plots || [])) {
  if (!inside(c, r)) return 'hors'; if (!mine(S, c, r)) return 'zone'; if (inSite(S, c, r)) return 'chantier'; const k = key(c, r); const g = terrain(S.seed)[k]; if (wild(g)) return g; if (roadCells(S.roads).has(k)) return 'route'; if (occ.has(k)) return occ.get(k) === RAIL ? 'rail' : 'occupe';
  if (!field(S.seed, 'champ')[k]) return 'sol:champ'; if (gapOf(b, c, r, 1, 1) >= PLOTS.reach) return 'champ_loin'; if (gapOf(b, c, r, 1, 1) > 0 && !beside(k).some((n) => set.has(n))) return 'champ_seul'; if (gapOf(b, c, r, 1, 1) === 0 && !around(b.c, b.r, wideOf(b), tallOf(b)).some(([x, y]) => x === c && y === r) && !beside(k).some((n) => set.has(n))) return 'champ_seul'; return null;
}
/** La parcelle est-elle libre et sur le bon terrain ? Ne vérifie pas l'accès. */
export function landError(S, type, c, r, occ, [w, h] = areaOf(S, type), ignoreId = 0) {
  const d = BUILDINGS[type]; const t = terrain(S.seed); const roads = roadCells(S.roads); const wet = d.wet && w === d.size && h !== w; const kind = d.terrain; const full = w === sizeOf(type) || h === sizeOf(type); const hut = type === 'scierie' && full; let good = 0; let dry = 0;
  const soil = d.field ? field(S.seed, d.field) : null; const spare = w * h > 4 ? Math.floor(w * h * 0.6) : 0; // la maison et la cour d'une grande ferme se passent de bonne terre
  for (let y = r; y < r + h; y += 1) for (let x = c; x < c + w; x += 1) {
    if (!inside(x, y)) return 'hors'; if (!mine(S, x, y)) return 'zone';
    if (inSite(S, x, y)) return 'chantier'; const k = key(x, y);
    if (wild(t[k]) && !(wet && t[k] === 'eau')) return t[k];
    if (roads.has(k)) return 'route';
    if (occ.has(k)) return occ.get(k) === RAIL ? 'rail' : 'occupe';
    if (soil && !soil[k]) { dry += 1; if (dry > spare) return `sol:${d.field}`; } if (t[k] === kind) good += 1;
  }
  if (!flatAt(S.seed, c, r, w, h)) return 'pente';
  if (hut) { if (treesAt(S, c, r, ignoreId, occ, roads) < WOOD.min) return 'sol:foret'; } else if (kind && good < (w === 1 ? 1 : 2)) return `terrain:${kind}`;
  if (wet) { if (!soaked(t, c, r, w, h, d.wet)) return 'moitie'; } else if (d.shore && !shoreOf(S.seed, c, r, w, h)) return 'rive'; if (d.source === 'riviere' && Math.min(Math.abs(c + w - riverEdge(S.seed, r)), Math.abs(c - riverEdge(S.seed, r) - riverWide(S.seed, r))) > (wet ? 4 : 2)) return 'fleuve'; if (d.sea && mapOf(S.seed) !== 'ile') return 'mer';
  if (d.gap && S.buildings.some((b) => b.type === type && b.id !== ignoreId && Math.max(Math.abs(b.c - c), Math.abs(b.r - r)) < Math.max(w, wideOf(b)) + d.gap)) return `espace:${type}`;
  if (d.beside && !S.buildings.some((b) => d.beside.includes(b.type) && b.id !== ignoreId && gapOf(b, c, r, w, h) <= 2)) return `contre:${d.beside[0]}`;
  for (const b of S.buildings) if (b.id !== ignoreId && (d.clear && w === 1 && b.type !== type ? gapOf(b, c, r, w, h) < 1 : BUILDINGS[b.type].clear && b.w === 1 && gapOf(b, c, r, w, h) < 1)) return 'cercle'; // les pales ont besoin d'un cercle libre
  return null;
}
/** Renvoie null si l'emplacement convient, sinon la raison ('hors', 'eau', 'route', 'occupe', 'chantier', ou 'terrain:xxx'). */
export const placeError = (S, type, c, r, ignoreId = 0, occ = occupancy(S, ignoreId), box = areaOf(S, type, ignoreId)) => landError(S, type, c, r, occ, box, ignoreId) || (connection(S, c, r, occ, ...box) ? null : 'acces');
/** Côté de la parcelle à poser : celui du bâtiment déplacé, sinon celui du modèle. */
export const spanOf = (S, type, id = 0) => areaOf(S, type, id)[0];
/** Sens dans lequel le modèle tient à cet endroit : celui demandé, sinon le premier qui convient. */
export function fitTurn(S, type, c, r, turn = null, size = 0, id = 0) { const l = turnsOf(type); if (turn != null && l.includes(turn)) return turn; if (l.length < 2) return l[0]; const occ = occupancy(S, id); return l.find((x) => !placeError(S, type, c, r, id, occ, areaOf(S, type, id, x, size))) ?? l[0]; }

/** Plus court tracé pour raccorder la parcelle (tableau vide si elle touche déjà une route, null si impossible). */
export function connection(S, c, r, occ = occupancy(S), w = SIZE, h = w) {
  const roads = network(S.roads); const t = terrain(S.seed);
  const own = new Set(footprint(c, r, w, h).map(([x, y]) => key(x, y)));
  const ring = around(c, r, w, h);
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
export function reach(S, occ) {
  const d = new Int16Array(N * N).fill(-1); const t = terrain(S.seed); let edge = [...network(S.roads)]; for (const k of edge) d[k] = 0;
  while (edge.length) { const next = []; for (const k of edge) { const x = k % N; const y = (k - x) / N; for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const nx = x + dx; const ny = y + dy; const nk = key(nx, ny); if (!inside(nx, ny) || d[nk] >= 0 || occ.has(nk) || wild(t[nk]) || inSite(S, nx, ny) || !mine(S, nx, ny)) continue; d[nk] = d[k] + 1; next.push(nk); } } edge = next; }
  return d;
}
/** Emplacement valide le plus proche d'un point, pour proposer une pose correcte d'emblée. */
export function suggest(S, type, c0 = OFF + 11, r0 = OFF + 17, ignoreId = 0, size = 0) {
  const occ = occupancy(S, ignoreId); const far = reach(S, occ); const list = []; const t = terrain(S.seed); const d = BUILDINGS[type]; const kind = d.terrain; const rich = soilOf(type); const old = ignoreId && S.buildings.find((x) => x.id === ignoreId); const hut = type === 'scierie' && areaOf(S, type, ignoreId)[0] === d.size; const roads = roadCells(S.roads);
  for (const turn of old && wideOf(old) === tallOf(old) ? [0] : turnsOf(type)) { const box = areaOf(S, type, ignoreId, turn, size); const [w, h] = box;
    for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) {
      if (landError(S, type, c, r, occ, box, ignoreId)) continue; let way = Infinity; for (const [x, y] of around(c, r, w, h)) { const q = far[key(x, y)]; if (q >= 0 && q < way) way = q; } if (way === Infinity) continue;
      let waste = 0; for (const [x, y] of footprint(c, r, w, h)) { const k = t[key(x, y)]; if (k !== 'herbe' && k !== 'eau' && k !== kind && d.field !== 'champ') waste += 1; } // ne recouvre pas un gisement utile sans raison
      if (hut) waste += (FERTILE.high - woodRich(treesAt(S, c, r, ignoreId, occ, roads))) * 8; else if (d.plots && !old) waste += roomy(S, c, r, w, h, occ, roads); else if (rich) waste += (FERTILE.high - richAt(S.seed, type, c, r, w, h)) * 4;
      list.push([(c - c0) ** 2 + (r - r0) ** 2 + way * 6 + waste * 60 + turn, c, r, turn, box]);
    } }
  list.sort((a, b) => a[0] - b[0]); for (const [, c, r, turn, box] of list.slice(0, 40)) if (connection(S, c, r, occ, ...box)) return turn && !d.lay ? { c, r, turn } : { c, r };
  return null;
}
/** Manque de bonne terre libre autour d'une ferme : 0 quand la pleine récolte y tient. */
function roomy(S, c, r, w, h, occ, roads) { const f = field(S.seed, 'champ'); let n = 0; for (let y = Math.max(0, r - 2); y < Math.min(N, r + h + 2); y += 1) for (let x = Math.max(0, c - 2); x < Math.min(N, c + w + 2); x += 1) { const k = key(x, y); if (f[k] && !occ.has(k) && !roads.has(k) && mine(S, x, y) && !inSite(S, x, y) && !(x >= c && x < c + w && y >= r && y < r + h)) n += f[k]; } return Math.max(0, 1.5 - n / 16) * 5; }
/** Une ferme sans route garde toujours un passage pour la sienne : ces champs le ferment-ils ? */
export const shuts = (S, b, occ) => !!b.far && !connection(S, b.c, b.r, occ, wideOf(b), tallOf(b));
/** Champs proposés autour d'une ferme : les plus riches d'abord, sans jamais fermer l'accès. Sert aux essais et au joueur automatique. */
export function bestPlots(S, b) {
  const occ = occupancy(S); const set = new Set(b.plots || []); const f = field(S.seed, 'champ'); let sum = [...set].reduce((n, k) => n + f[k], 0);
  while (set.size < PLOTS.max && sum < PLOTS.full) {
    let top = null; for (const k of [...around(b.c, b.r, wideOf(b), tallOf(b)).map(([x, y]) => key(x, y)), ...[...set].flatMap(beside)]) { if (set.has(k)) continue; const c = k % N; const r = (k - c) / N; if (plotError(S, b, c, r, occ, set)) continue; const v = f[k] - 0.12 * Math.hypot(c - b.c - 0.5, r - b.r - 0.5) + 0.1 * beside(k).filter((n) => set.has(n)).length - 0.3 * beside(k).filter((n) => roadCells(S.roads).has(n)).length; if (!top || v > top.v) top = { k, v }; }
    if (!top) break; set.add(top.k); occ.set(top.k, b.id); sum += f[top.k]; const way = around(b.c, b.r, wideOf(b), tallOf(b)); if (!b.far ? !linked(network(S.roads), b.c, b.r, wideOf(b), tallOf(b)) : !connection(S, b.c, b.r, occ, wideOf(b), tallOf(b)) && way.length) { set.delete(top.k); break; }
  }
  return [...set];
}

/** La place existe, mais des bâtiments ferment le passage. Renvoie ceux qu'il faut bouger pour poser ce modèle, ou null si aucune place n'existe. */
export function walled(S, type) {
  const occ = occupancy(S); const t = terrain(S.seed); const box = areaOf(S, type); const spots = new Map(); const kept = new Set(S.buildings.filter((b) => BUILDINGS[b.type].fixed || BUILDINGS[b.type].monument).map((b) => b.id)); kept.add(RAIL);
  for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) if (!landError(S, type, c, r, occ, box)) for (const [x, y] of around(c, r, ...box)) if (inside(x, y)) spots.set(key(x, y), [c, r]);
  if (!spots.size) return null; const roads = network(S.roads); const best = new Map([...roads].map((k) => [k, 0])); const from = new Map(); const queue = [[...roads], []]; // un bâtiment à traverser compte pour 1, le terrain libre pour 0
  for (let n = 0; n < queue.length && n < 12; n += 1) for (const k of queue[n]) { if (best.get(k) !== n) continue;
    if (spots.has(k)) { const ids = new Set(); for (let p = k; p !== undefined; p = from.get(p)) if (occ.has(p) && !roads.has(p)) ids.add(occ.get(p)); const [c, r] = spots.get(k); return { c, r, ids: [...ids] }; }
    const x = k % N; const y = (k - x) / N; for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const nx = x + dx; const ny = y + dy; const nk = key(nx, ny); if (!inside(nx, ny) || wild(t[nk]) || inSite(S, nx, ny) || !mine(S, nx, ny)) continue; const o = occ.get(nk); if (o && kept.has(o)) continue; const v = n + (o && o !== occ.get(k) ? 1 : 0); if (v < (best.get(nk) ?? Infinity)) { best.set(nk, v); from.set(nk, k); (queue[v] ||= []).push(nk); } } }
  return null;
}
