// Le fer à cheval : dessin des nouvelles cartes de Provence (terrain 3). Des massifs à l'ouest, au nord et à l'est, une grande plaine ouverte au sud.
// Tout part de la graine : même graine, même carte. Aucun état, aucun texte. Les cartes d'avant ne passent jamais par ici.
// `town` : une ville déjà bâtie à qui l'on dessine sa région sur mesure (core/region.js). Le relief s'adapte alors à elle.
import { N, SITE, SITE_ROAD } from './data.js';

const at = (c, r) => r * N + c; const within = (c, r) => c >= 0 && r >= 0 && c < N && r < N;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); const ease = (a, b, v) => { const x = clamp((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** Bruit doux, de -1 à 1, identique partout pour la même graine. */
export function field2(seed) {
  const h = (a, b) => { let v = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(seed | 0, 974711)) >>> 0; v = Math.imul(v ^ (v >>> 13), 1274126177) >>> 0; return ((v ^ (v >>> 16)) >>> 0) / 2147483648 - 1; };
  return (x, y) => { const i = Math.floor(x); const j = Math.floor(y); const u = ease(0, 1, x - i); const v = ease(0, 1, y - j); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
}
/** La plaine que l'on garde sans aucun gisement, bornes comprises. */
export const PLAIN = { from: 24, to: 47 };
export const inPlain = (c, r) => c >= PLAIN.from && c <= PLAIN.to && r >= PLAIN.from && r <= PLAIN.to;
/** Matières à extraire. Le sable reste dans la plaine alluviale, les autres au pied des massifs. */
export const ORES = ['pierre', 'fer', 'cuivre', 'charbon', 'bauxite', 'gaz', 'sable', 'lithium', 'uranium', 'niobium', 'tungstene'];
/** Premiers gisements : le plan choisi par Bastien (Atlas, page 2). Le tirage les déplace un peu dans leur secteur. */
const FIRST = [['pierre', 16, 20], ['fer', 54, 16], ['cuivre', 10, 34], ['charbon', 11, 49], ['bauxite', 61, 26], ['gaz', 62, 48], ['sable', 47, 61], ['lithium', 27, 9], ['uranium', 43, 9], ['niobium', 61, 40], ['tungstene', 19, 10]];
/** Seconds gisements : des places sur la couronne, dont les matières changent d'une graine à l'autre. */
const SPARE = [[9, 26], [10, 41], [10, 57], [35, 9], [51, 8], [60, 9], [62, 18], [62, 57], [9, 65], [10, 13]];
const BIG = 48; const SMALL = 42; const WIDE_ORE = { fer: 57, cuivre: 58 }; // cases d'un premier, puis d'un second gisement ; le fer et le cuivre servent partout, leurs filons sont plus grands
/** Ce qu'un plan décide avant de peindre : gisements, contreforts, passages, rivière, bois et champs. */
export function design(base, rng) {
  const R = rng(base + 310007); const near = (v, d) => v + (R() * 2 - 1) * d; const mix = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const slots = FIRST.map(([kind, c, r]) => ({ kind, c: near(c, 1.4), r: near(r, 1.4), n: WIDE_ORE[kind] || BIG, first: true }));
  // Deux gisements de la même matière ne se touchent jamais : on garde le premier mélange qui les sépare.
  const rest = ORES.filter((k) => k !== 'sable'); let kinds = rest; const apart = (l) => SPARE.reduce((m, [c, r], i) => Math.min(m, ...FIRST.filter((f) => f[0] === l[i]).map((f) => Math.hypot(f[1] - c, f[2] - r))), 99);
  let best = -1; for (let i = 0; i < 24; i += 1) { const l = mix(rest); const v = apart(l); if (v > best) { best = v; kinds = l; } if (v > 18) break; }
  SPARE.forEach(([c, r], i) => slots.push({ kind: kinds[i], c: near(c, 1), r: near(r, 1), n: WIDE_ORE[kinds[i]] || SMALL, first: false })); slots.push({ kind: 'sable', c: near(38, 2), r: near(66, 1.2), n: 34, first: false });
  // Contreforts : des avancées de roche entre deux gisements voisins, tournées vers la plaine. Passages : des trouées jusqu'au bord de la carte.
  const turn0 = (s) => Math.atan2(s.c - 36, 44 - s.r); const crown = slots.filter((s) => s.kind !== 'sable').sort((a, b) => turn0(a) - turn0(b)); const spurs = [];
  for (let i = 1; i < crown.length; i += 1) { const a = crown[i - 1]; const b = crown[i]; const go = R(); const long = R(); const thick = R(); if (go > 0.72 || Math.hypot(a.c - b.c, a.r - b.r) < 7.6) continue; const x = (a.c + b.c) / 2; const y = (a.r + b.r) / 2; const d = Math.hypot(36 - x, 38 - y); const ux = (36 - x) / d; const uy = (38 - y) / d; spurs.push({ x0: x - ux * 5, y0: y - uy * 5, x1: x + ux * (0.5 + long * 5), y1: y + uy * (0.5 + long * 5), w: 1.3 + thick * 1.5 }); }
  const west = [30, 45, 53][Math.floor(R() * 3)]; const north = [23, 31, 39][Math.floor(R() * 3)]; const gaps = [{ x: 0, y: near(west, 0.6), dx: 1, w: 1.8 + R() * 0.7 }, { x: near(north, 0.6), y: 0, dx: 0, w: 1.8 + R() * 0.7 }];
  // La source, puis la rivière : de longs tronçons droits, où un barrage ou un port tient, reliés par des coudes.
  const spring = 42 + Math.floor(R() * 4); const edges = []; let c = 44 + Math.floor(R() * 3); let run = 7 + Math.floor(R() * 3); let turn = 0; const last = 53 + Math.floor(R() * 4);
  for (let r = 0; r < N; r += 1) { if (r < spring) { edges.push(null); continue; } if (run > 0) run -= 1; else if (!turn && c < last) turn = 2 + Math.floor(R() * 3); if (turn && c < last) { c += 1; turn -= 1; if (!turn) run = 6 + Math.floor(R() * 3); } edges.push([c, Math.min(5, 4 + Math.floor((r - spring) / 5))]); }
  const lake = { c: edges[spring][0] + 2, r: spring + 1, w: 3.2 + R() * 0.8, h: 2.2 + R() * 0.5 };
  const woods = [[19, 32, 6, 6.4], [42, 19, 7, 4.4], [30, 62, 7, 4.6], [55, 35, 3.4, 3], [17, 60, 4.4, 4.6], [58, 65, 3.6, 4]].map(([x, y, w, h]) => ({ c: near(x, 2), r: near(y, 1.6), w: w * (0.85 + R() * 0.3), h: h * (0.85 + R() * 0.3) }));
  const crops = [[50, 28, 6.2, 7], [22, 47, 7.4, 6.8], [23, 55, 5, 3], [35, 22, 4.6, 3], [60, 66, 0, 0]].map(([x, y, w, h]) => ({ c: near(x, 1.4), r: near(y, 1.4), w: w * (0.9 + R() * 0.2), h: h * (0.9 + R() * 0.2) }));
  const knolls = [[27, 67], [45, 54], [20, 24]].map(([x, y]) => ({ c: near(x, 3), r: near(y, 2), w: 2.6 + R() * 2.4 }));
  const wide = { w: 5 + R() * 1.6, n: 4.4 + R() * 1.6, e: 5 + R() * 1.6, bend: 13 + R() * 5 }; return { base, slots, spurs, gaps, edges, lake, woods, crops, knolls, wide };
}
/** Force du relief en ce point, en cases : la roche commence au-dessus de zéro et grandit en s'éloignant de la plaine. Vaut aussi hors de la carte. */
export function massif(D) {
  const n = field2(D.base % 1e6 + 17); const { wide: W } = D;
  return (c, r) => {
    const low = ease(46, 74, r); const x0 = W.w * (1 - low * 0.55); const x1 = N - W.e * (1 - low * 0.55); const y0 = W.n; const b = W.bend; // rectangle arrondi, ouvert au sud
    const qx = Math.max(x0 + b - c, c - (x1 - b)); const qy = y0 + b - r; let v = qx > 0 && qy > 0 ? Math.hypot(qx, qy) - b : Math.max(qx, qy) - b;
    v += n(c / 7.5, r / 7.5) * 2.4 + n(c / 3.1 + 40, r / 3.1) * 0.9;
    for (const g of D.gaps) { const d = g.dx ? Math.abs(r - g.y - n(c / 5, 3) * 1.1) : Math.abs(c - g.x - n(3, r / 5) * 1.1); if (g.dx ? c < 24 : r < 24) v = Math.min(v, d - g.w); }
    if (c > N / 2) v = Math.min(v, Math.abs(r - SITE_ROAD.r - 0.5) - 1.9); // la route de la région passe toujours
    for (const s of D.slots) v = Math.min(v, Math.hypot(c - s.c, r - s.r) - (s.out ?? 4.7) - n(c / 2.3, r / 2.3 + 90) * 0.6);
    // Un contrefort s'avance entre deux gisements sans mordre sur eux ni sur la route.
    for (const s of D.spurs) { const lx = s.x1 - s.x0; const ly = s.y1 - s.y0; const q = clamp(((c - s.x0) * lx + (r - s.y0) * ly) / (lx * lx + ly * ly), 0, 1); let k = s.w * (1.15 - q * 0.5) - Math.hypot(c - s.x0 - lx * q, r - s.y0 - ly * q) + n(c / 2.6 + 7, r / 2.6) * 0.7; if (k <= v) continue; for (const o of D.slots) k = Math.min(k, Math.hypot(c - o.c, r - o.r) - (o.out ?? 4.7) + 0.6); if (c > N / 2) k = Math.min(k, Math.abs(r - SITE_ROAD.r - 0.5) - 1.9); for (const g of D.gaps) k = Math.min(k, (g.dx ? (c < 24 ? Math.abs(r - g.y) : 9) : r < 24 ? Math.abs(c - g.x) : 9) - g.w); v = Math.max(v, k); } return v;
  };
}
const oval = (o, c, r) => ((c - o.c) / (o.w || 1)) ** 2 + ((r - o.r) / (o.h || o.w || 1)) ** 2;
/**
 * Peint la carte : { t, l, edges }. L'ordre compte : relief, eau, gisements, champs, bois, puis les paliers.
 * `town` : une ville à ménager { hold : cases à ne pas toucher, frozen : celles dont le palier ne change pas, was et lv : ancien sol et anciens paliers, keep : matière imposée, dry : nouvelles routes, near : distance à la ville, set : paliers imposés, edges : rivière }, ou null.
 */
export function paint(D, town = null) {
  const m = massif(D); const n = field2(D.base % 1e6 + 991); const t = new Array(N * N).fill('herbe'); const v = new Float32Array(N * N); const edges = town?.edges || D.edges; const hold = town?.hold;
  for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { v[at(c, r)] = m(c + 0.5, r + 0.5); if (town && v[at(c, r)] > town.near[at(c, r)] - 1.6) v[at(c, r)] = town.near[at(c, r)] - 1.6 + n(c / 2, r / 2) * 0.5; if (v[at(c, r)] > 0) t[at(c, r)] = 'roc'; }
  tidyRock(t);
  for (let r = 0; r < N; r += 1) if (edges[r]) for (let c = edges[r][0]; c < edges[r][0] + edges[r][1]; c += 1) if (within(c, r)) t[at(c, r)] = 'eau';
  if (!town?.edges) for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) if (oval(D.lake, c + 0.5, r + 0.5) < 1 + n(c / 2, r / 2) * 0.25) t[at(c, r)] = 'eau';
  if (hold) for (const k of hold) if (t[k] !== 'eau' || town.was[k] !== 'eau') t[k] = 'herbe';
  if (town?.dry) for (const k of town.dry) t[k] = 'herbe';
  const free = (c, r) => within(c, r) && t[at(c, r)] === 'herbe' && !hold?.has(at(c, r)) && !(r === SITE_ROAD.r && c >= SITE_ROAD.c);
  // Un gisement : les cases libres les plus proches de son centre, d'un seul tenant, avec un bord irrégulier.
  for (const s of D.slots) { if (!s.n) continue; const far = (c, r) => Math.hypot(c + 0.5 - s.c, r + 0.5 - s.r) + n(c / 2.2, r / 2.2 + 50) * 0.8; const c0 = Math.floor(s.c); const r0 = Math.floor(s.r); let start = null; for (let y = r0 - 4; y <= r0 + 4; y += 1) for (let x = c0 - 4; x <= c0 + 4; x += 1) if (free(x, y) && !inPlain(x, y) && (!start || far(x, y) < far(...start))) start = [x, y]; if (!start) continue;
    const seen = new Set([at(...start)]); const edge = [start]; let left = s.n; while (left && edge.length) { let i = 0; for (let j = 1; j < edge.length; j += 1) if (far(...edge[j]) < far(...edge[i])) i = j; const [c, r] = edge.splice(i, 1)[0]; if (far(c, r) > 6.5) break; t[at(c, r)] = s.kind; left -= 1; for (const [x, y] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) if (free(x, y) && !inPlain(x, y) && !seen.has(at(x, y))) { seen.add(at(x, y)); edge.push([x, y]); } } }
  const mild = (c, r) => t[at(c, r)] === 'herbe' && !hold?.has(at(c, r)) && !town?.bare?.has(at(c, r));
  const yard = (c, r) => !town && c >= SITE.c - 3 && c < SITE.c + SITE.size + 3 && r >= SITE.r - 3 && r < SITE.r + SITE.size + 3; // le terrain proposé d'abord reste dégagé
  for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) if (mild(c, r) && !yard(c, r)) {
    const e = n(c / 2.6, r / 2.6) * 0.3; if (D.crops.some((o) => o.w && oval(o, c + 0.5, r + 0.5) < 1 + e)) t[at(c, r)] = 'champ'; else if (D.woods.some((o) => oval(o, c + 0.5, r + 0.5) < 1 + e * 1.3)) t[at(c, r)] = 'foret';
    else if (v[at(c, r)] > -5 && v[at(c, r)] < -0.6 && n(c / 3.4 + 9, r / 3.4) > 0.34 && !D.slots.some((s) => Math.hypot(c - s.c, r - s.r) < 5.6)) t[at(c, r)] = 'foret'; // la pinède monte au pied des falaises
  }
  if (town) for (const [k, kind] of town.keep) t[k] = kind;
  return { t, l: terraces(D, t, v, n, town), edges };
}
/** Retire les cailloux isolés et bouche les trous d'une case : ni pierre perdue dans la plaine, ni poche inaccessible. */
function tidyRock(t) {
  const seen = new Uint8Array(N * N); for (const [kind, least, to] of [['roc', 7, 'herbe'], ['herbe', 24, 'roc']]) { seen.fill(0); for (let i = 0; i < N * N; i += 1) { if (seen[i] || t[i] !== kind) continue; const q = [i]; seen[i] = 1; for (let j = 0; j < q.length; j += 1) { const c = q[j] % N; const r = (q[j] - c) / N; for (const [x, y] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) if (within(x, y) && !seen[at(x, y)] && t[at(x, y)] === kind) { seen[at(x, y)] = 1; q.push(at(x, y)); } } if (q.length < least) for (const k of q) t[k] = to; } }
}
const STAIR = 3; // largeur d'une terrasse, en cases
/** Paliers : la plaine en bas, une terrasse au pied des massifs, une seconde contre la falaise. Chaque gisement tient sur un seul palier. */
function terraces(D, t, v, n, town) {
  const h = new Float32Array(N * N); for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { const k = at(c, r); const e = v[k] + n(c / 5 + 20, r / 5) * 1.6; h[k] = e > -0.8 ? 2 : e > -5.6 ? 1 : D.knolls.some((o) => oval(o, c, r) < 1 + n(c / 3, r / 3) * 0.3) && !inPlain(c, r) ? 1 : 0; }
  for (const s of D.slots) { const lvl = s.kind === 'sable' ? 0 : 1; for (let r = Math.floor(s.r) - 6; r <= s.r + 6; r += 1) for (let c = Math.floor(s.c) - 6; c <= s.c + 6; c += 1) if (within(c, r) && (t[at(c, r)] === s.kind || Math.hypot(c + 0.5 - s.c, r + 0.5 - s.r) < 4.9)) h[at(c, r)] = s.lvl ?? lvl; }
  const d = new Float32Array(N * N); for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { const k = at(c, r); d[k] = t[k] === 'eau' || (r === SITE_ROAD.r && c >= SITE_ROAD.c) ? -1 : h[k] * STAIR; } // -1 : une marge plate au bord de l'eau
  spread(d, 1); const out = new Uint8Array(N * N); for (let k = 0; k < N * N; k += 1) out[k] = clamp(Math.ceil(d[k] / STAIR - 1e-6), 0, 3); if (!town) return out;
  // Sous la ville, le sol garde sa hauteur exacte. Autour, le relief s'en approche d'un palier par case au plus.
  const hi = new Float32Array(N * N).fill(99); const lo = new Float32Array(N * N).fill(99); for (const k of town.frozen) { hi[k] = town.lv[k]; lo[k] = -town.lv[k]; } for (const [k, lvl] of town.set || []) { hi[k] = lvl; lo[k] = -lvl; } spread(hi, 1); spread(lo, 1); for (let k = 0; k < N * N; k += 1) out[k] = clamp(out[k], Math.max(0, -lo[k]), Math.max(0, hi[k])); return out;
}
/** Chaque case ne dépasse la plus basse de ses voisines que de `by`. */
function spread(d, by) { for (let turn = 0; turn < 2; turn += 1) { for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { const i = at(c, r); if (c) d[i] = Math.min(d[i], d[i - 1] + by); if (r) d[i] = Math.min(d[i], d[i - N] + by); } for (let r = N - 1; r >= 0; r -= 1) for (let c = N - 1; c >= 0; c -= 1) { const i = at(c, r); if (c < N - 1) d[i] = Math.min(d[i], d[i + 1] + by); if (r < N - 1) d[i] = Math.min(d[i], d[i + N] + by); } } }

/** Places demandées à chaque matière : largeur et hauteur de sa mine, dans les deux sens s'il le faut. */
const PIT = { pierre: [4, 4], uranium: [4, 4], lithium: [5, 3], gaz: [1, 1] };
/** Mines que cette carte peut porter en même temps, toutes accessibles depuis l'entrée de la région : { matière: nombre }. */
export function pits({ t, l }) {
  const seen = new Uint8Array(N * N); const q = [at(SITE_ROAD.c, SITE_ROAD.r)]; seen[q[0]] = 1; for (let i = 0; i < q.length; i += 1) { const c = q[i] % N; const r = (q[i] - c) / N; for (const [x, y] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) if (within(x, y) && !seen[at(x, y)] && t[at(x, y)] !== 'eau' && t[at(x, y)] !== 'roc') { seen[at(x, y)] = 1; q.push(at(x, y)); } }
  const out = {}; for (const kind of ORES) {
    const [w, h] = PIT[kind] || [3, 3]; const used = new Set(); let n = 0;
    for (let r = 0; r + h <= N; r += 1) for (let c = 0; c + w <= N; c += 1) { const v = l[at(c, r)]; let good = 0; let ok = seen[at(c, r)] === 1; for (let y = r; ok && y < r + h; y += 1) for (let x = c; x < c + w; x += 1) { const k = at(x, y); if (t[k] === 'eau' || t[k] === 'roc' || l[k] !== v || used.has(k) || (y === SITE_ROAD.r && x >= SITE_ROAD.c)) { ok = false; break; } if (t[k] === kind) good += 1; } if (!ok || good < w * h * 0.8) continue; n += 1; for (let y = r; y < r + h; y += 1) for (let x = c; x < c + w; x += 1) used.add(at(x, y)); }
    out[kind] = n;
  } return out;
}
/** Plus grand carré libre et plat de la plaine, routes fixes et terrain proposé pour ITER mis à part. `yard` à false : la plaine avant de choisir la place d'ITER. */
export function clearing({ t, l }, yard = true) {
  const d = new Uint8Array(N * N); let top = 0; const [a, b, y0, y1] = [PLAIN.from - 7, PLAIN.to + 4, PLAIN.from - 4, PLAIN.to + 11];
  for (let r = y0; r <= y1; r += 1) for (let c = a; c <= b; c += 1) { const k = at(c, r); if (r === SITE_ROAD.r && c >= SITE_ROAD.c) continue; if (yard && c >= SITE.c - 1 && c <= SITE.c + SITE.size && r >= SITE.r && r <= SITE.r + SITE.size) continue; if (t[k] === 'eau' || t[k] === 'roc' || ORES.includes(t[k])) continue; const same = (q) => (l[q] === l[k] ? d[q] : 0); d[k] = c === a || r === y0 ? 1 : 1 + Math.min(same(k - 1), same(k - N), same(k - N - 1)); top = Math.max(top, d[k]); } return top;
}
/** Cette carte tient-elle toutes ses promesses ? Renvoie la première qui manque, ou ''. */
export function flaw(x) { for (let r = PLAIN.from; r <= PLAIN.to; r += 1) for (let c = PLAIN.from; c <= PLAIN.to; c += 1) if (ORES.includes(x.t[at(c, r)])) return 'centre'; if (clearing(x) < 12) return 'plaine'; const p = pits(x); for (const k of ORES) if (p[k] < 2) return k; return ''; }
export const TRIES = 6; export const SPARE_BASE = 7; // la carte de secours, vérifiée par les essais
/** La carte d'une graine. Un dessin raté est refait à partir d'un tirage voisin, puis remplacé par la carte de secours. Toujours le même résultat. */
export function draw(base, rng) {
  let D; for (let i = 0; i <= TRIES; i += 1) { D = design(i === TRIES ? SPARE_BASE : (base + i * 15485863) % 1e9, rng); const x = paint(D); if (i === TRIES || !flaw(x)) return { ...x, D, tries: i }; } return null;
}
