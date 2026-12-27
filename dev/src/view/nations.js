// Images propres aux pays : la machine de chaque centrale, montée tous les 5 %, les usines de leurs produits et les maisons de chaque style.
import { Shape } from './geo.js';
import { FLAG, coil, withPalette, CUSTOM } from './buildings.js';

const PI2 = Math.PI * 2; const span = (f, a, b) => Math.min(1, Math.max(0, (f - a) / (b - a))); const nth = (f, n, i) => { const v = f * n - i; return v < 1e-6 ? 0 : v > 1 - 1e-6 ? 1 : v; };
/** Machine d'un pays. `n` : nombre de bobines. `s` : taille du tore. `tall` : hauteur. `hue` : teinte du plasma, de 0 à 1. */
export const PLANTS = {
  chine: { n: 20, s: 1.3, tall: 1.05, coil: 0xe0a53a, shell: 0xc8321f, roof: 0xf2c14e, hue: 0.06 },
  japon: { n: 10, s: 0.82, tall: 1.45, coil: 0xf4f6f8, shell: 0xd8dfe8, roof: 0xe06a8a, hue: 0.94 },
  coree: { n: 14, s: 1.0, tall: 1.3, coil: 0x35c08a, shell: 0x1f3f63, roof: 0x3fb7cf, hue: 0.47 },
  russie: { n: 12, s: 1.2, tall: 0.95, coil: 0x4a78d6, shell: 0x9fb0c4, roof: 0x3f9d6a, hue: 0.6 },
  inde: { n: 16, s: 1.12, tall: 1.0, coil: 0xd98a3d, shell: 0xc9d3dc, roof: 0xf7e2c0, hue: 0.12 },
  usa: { n: 8, s: 0.95, tall: 1.25, coil: 0xe8823a, shell: 0x5c6b8a, roof: 0xb9c6d2, hue: 0.76 },
  allemagne: { n: 24, s: 1.15, tall: 0.9, coil: 0x8fa7bd, shell: 0xdfe6ee, roof: 0x4b9c8e, hue: 0.36 },
};
const flag = (land) => (land === 'allemagne' ? [0x1c4fa8, 0xffd23f, 0x1c4fa8] : FLAG[land]); const QUARTERS = [0x2678dc, 0xffb61b, 0x35a58f, 0xd8568a];
const bent = (shape, y0, k) => { for (let i = 1; i < shape.p.length; i += 3) shape.p[i] = y0 + shape.p[i] * k; return shape; };

/** Pétale : une bande courbe et pleine. `rows` : distance, hauteur et demi-largeur de chaque rang. */
function petal(rows, hue, back = hue) { const s = new Shape(); const T = 0.1; for (let i = 0; i + 1 < rows.length; i += 1) { const [x, y, w] = rows[i]; const [u, v, d] = rows[i + 1]; s.quad([x + T, y, w], [x + T, y, -w], [u + T, v, -d], [u + T, v, d], hue).quad([x, y, -w], [x, y, w], [u, v, d], [u, v, -d], back).quad([x, y, w], [x + T, y, w], [u + T, v, d], [u, v, d], back).quad([x + T, y, -w], [x, y, -w], [u, v, -d], [u + T, v, -d], back); } return s; }
/** Toit propre au pays, posé en couronne pour laisser voir le plasma. */
function crown(g, land, P, f) {
  const R = 3.55 * Math.max(1, P.s * 0.92); const put = (n, make, r = R) => { for (let i = 0; i < n; i += 1) { const t = nth(f, n, i); if (t <= 0) break; const a = ((i + 0.5) / n) * PI2; g.add(make(i).rise(t), Math.cos(a) * r, 0.2, Math.sin(a) * r, -a); } };
  if (land === 'chine') put(12, () => new Shape().cyl(0, 0, 0, 0.14, 0.14, 2.2, 0xc8321f, 8).box(-0.1, 2.2, 0, 1.3, 0.12, 1.95, P.roof).hip(-0.1, 2.32, 0, 1.0, 1.75, 0.42, 0x2f8f6b, 0.22));
  else if (land === 'japon') put(12, (i) => petal([[0.1, 0, 0.42], [0.42, 0.6, 0.72], [0.5, 1.2, 0.8], [0.38, 1.8, 0.66], [0.05, 2.35, 0.36], [-0.3, 2.7, 0.04]], i % 2 ? 0xffffff : 0xf6b6c8, P.roof));
  else if (land === 'coree') put(12, (i) => new Shape().box(0, 0, 0, 0.2, 2.5, 1.5, i % 2 ? 0x1f3f63 : 0x2f6b8f, 0.04).box(0.12, 0.5, 0, 0.04, 1.6, 1.1, 0x3d8fd0).box(0, 2.5, 0, 0.3, 0.1, 1.6, 0x35c08a));
  else if (land === 'russie') { put(8, () => new Shape().box(0, 0, 0, 0.5, 1.7, 1.9, 0xf2ead9, 0.05).box(0.27, 0.5, 0, 0.04, 0.8, 0.5, 0x3c5a78).box(0, 1.7, 0, 0.66, 0.14, 2.05, 0xffffff)); for (let i = 0; i < 4; i += 1) { const t = nth(span(f, 0.6, 1), 4, i); const a = ((i + 0.5) / 4) * PI2; if (t > 0) g.add(new Shape().cyl(0, 0, 0, 0.5, 0.42, 2.6, 0xc94f3a, 12).ball(0, 3.1, 0, 0.62, [0x2678dc, 0x3f9d6a, 0xffb61b, 0xd8568a][i], 0.62, 12).cyl(0, 3.6, 0, 0.1, 0, 0.6, 0xffb61b, 6).rise(t), Math.cos(a) * 4.5, 0.1, Math.sin(a) * 4.5); } }
  else if (land === 'inde') { for (const lo of [0, 1]) for (let i = 0; i < 12; i += 1) { const t = nth(f, 24, lo * 12 + i); const a = ((i + (lo ? 0 : 0.5)) / 12) * PI2; const r = R + (lo ? 0.5 : -0.1); const h = lo ? 0.72 : 1; if (t > 0) g.add(petal([[0, 0, 0.5], [0.5, 0.22 * h, 0.86], [1.05, 0.55 * h, 0.92], [1.55, 1.0 * h, 0.6], [1.85, 1.5 * h, 0.05]], lo ? 0xf2a65a : 0xfbf1e0, lo ? 0xe08a3c : 0xf5d9b0).rise(t), Math.cos(a) * r, 0.2, Math.sin(a) * r, -a); } }
  else if (land === 'usa') put(6, (i) => new Shape().box(0, 0, 0, 0.36, 2.3, 0.36, 0x33415c, 0.03).box(-0.35, 2.3, 0, 1.1, 0.16, 2.9, 0xb9c6d2, 0.03).box(0.05, 1.2, 0, 0.12, 0.7, 2.7, i % 2 ? 0xb22234 : 0x3c5a9e));
  else put(24, (i) => new Shape().box(0, 0, 0, 0.16, 1.7 + Math.sin((i / 24) * PI2 * 3) * 0.5, 0.74, QUARTERS[Math.floor(i / 6)], 0.03).box(0, 1.75 + Math.sin((i / 24) * PI2 * 3) * 0.5, 0, 0.24, 0.1, 0.84, 0xffffff));
}
/** Un détail que l'on ne voit que là : robots, cheminées, bassin, antennes... */
function mark(g, land, f) {
  const at = (n, i, make, x, y, z, rot = 0) => { const t = nth(f, n, i); if (t > 0) g.add(make.rise(t), x, y, z, rot); };
  if (land === 'japon') for (let i = 0; i < 4; i += 1) at(4, i, new Shape().cyl(0, 0, 0, 0.3, 0.26, 0.4, 0x33415c, 12).box(0.1, 0.4, 0, 0.2, 1.2, 0.24, 0xff8a3c, 0.04).box(-0.35, 1.5, 0, 1.2, 0.2, 0.2, 0xff8a3c, 0.04).box(-0.9, 1.2, 0, 0.14, 0.4, 0.3, 0x33415c), 4.9 * (i % 2 ? 1 : -1), 0.1, 4.9 * (i > 1 ? 1 : -1), i * 1.57);
  else if (land === 'inde') { at(2, 0, new Shape().box(0, 0, 0, 3.4, 0.22, 1.5, 0xf1e7d2, 0.04).box(0, 0.2, 0, 3.1, 0.06, 1.2, 0x3fb7cf), -3.4, 0.1, 5.0); at(2, 1, new Shape().cyl(0, 0, 0, 0.6, 0.6, 1.6, 0xc9d3dc, 18).cyl(0, 1.6, 0, 0.6, 0.3, 0.3, 0xe8eef3, 18), 4.9, 0.1, 4.9); }
  else if (land === 'russie') for (let i = 0; i < 6; i += 1) at(6, i, new Shape().cyl(0, 0, 0, 0.34, 0.34, 0.95, i % 2 ? 0xe8eef3 : 0xffb61b, 14).cyl(0, 0.95, 0, 0.36, 0.3, 0.12, 0x33415c, 14), -5.0 + (i % 3) * 0.85, 0.1, 4.7 + Math.floor(i / 3) * 0.75);
  else if (land === 'usa') for (let i = 0; i < 3; i += 1) at(3, i, new Shape().cyl(0, 0, 0, 0.55, 0.42, 1.0, 0xf4f8fb, 16, false).cyl(0, 1.0, 0, 0.42, 0.55, 0.9, 0xf4f8fb, 16, false), -4.6 + i * 1.5, 0.1, 5.0);
  else if (land === 'chine') for (const [i, x] of [[0, -5], [1, 5]]) at(2, i, new Shape().box(0, 0, 0, 0.9, 0.5, 0.9, 0xd9d2c2, 0.05).cyl(0, 0.5, 0, 0.12, 0.12, 1.8, 0xc8321f, 8).ball(0, 1.9, 0, 0.42, 0xe0322a, 0.5, 12).cyl(0, 2.35, 0, 0.2, 0.2, 0.08, 0xf2c14e, 12), x, 0.1, 4.9);
  else if (land === 'coree') for (let i = 0; i < 5; i += 1) at(5, i, new Shape().box(0, 0, 0, 0.7, 1.1, 0.7, 0x1f3f63, 0.04).box(0, 0.25, 0.36, 0.5, 0.12, 0.03, 0x35c08a).box(0, 0.55, 0.36, 0.5, 0.12, 0.03, 0x35c08a).box(0, 0.85, 0.36, 0.5, 0.12, 0.03, 0x3d8fd0), -4.9 + i * 0.95, 0.1, 5.0);
  else for (let i = 0; i < 4; i += 1) at(4, i, new Shape().cyl(0, 0, 0, 0.05, 0.05, 2.6, 0xffffff, 6).box(0.42, 2.0, 0, 0.8, 0.5, 0.04, QUARTERS[i]), -4.8 + i * 1.1, 0.1, 5.1);
}
/** Terrain de la centrale d'un pays. `step` : étape en cours, de 0 à 5. `part` : part de cette étape. */
export function plantShape(land, step, part, H) {
  const g = new Shape(); const P = PLANTS[land]; const done = (k) => (step > k ? 1 : step === k ? part : 0); const [a, b, c] = flag(land); const y0 = 1.75 * P.tall;
  g.box(0, -0.05, 0, H * 2, 0.13, H * 2, 0xe3d3b0); const soil = done(0); if (soil) { const w = H * 2 * soil; g.box(-H + w / 2, 0.08, 0, w, 0.04, H * 2, 0xcfd6dc); const n = Math.max(3, Math.round(48 * soil)); g.ring(0.1, 3.0 * P.s, 3.45 * P.s, 0.16, 0xaeb9c4, n, 0, PI2 * soil); if (soil >= 1) g.cyl(0, 0.1, 0, 2.95 * P.s, 2.95 * P.s, 0.06, 0x8f9cab, 40); }
  if (soil < 1) for (let i = 0; i < 6; i += 1) g.cyl(-4.6 + i * 1.8, 0.08, 4.7, 0.55, 0.05, 0.6 * (1 - soil) + 0.05, 0xb98d5a, 10);
  const hall = done(1); if (hall) { // l'usine du fond, aux couleurs du pays
    const o = new Shape().box(0, 0, 0, 9.6, 2.5, 1.5, 0xeef2f6, 0.05).gable(0, 2.5, 0, 9.6, 1.5, 0.7, P.shell, 0.14, 0xeef2f6); for (let i = 0; i < 5; i += 1) o.box(-3.8 + i * 1.9, 0.9, 0.76, 1.1, 0.7, 0.05, 0x5aa9d8); [a, b, c].forEach((h, i) => o.box(0, 2.2 - i * 0.18, 0.78, 9.62, 0.18, 0.05, h)); g.add(o.rise(hall), 0, 0.1, -5.1); }
  const heart = done(2); if (heart) {
    const shell = span(heart, 0, 0.45); const n = Math.max(3, Math.round(44 * shell)); const PART = 9; for (let i = 0; i < PART; i += 1) { const t = nth(shell, PART, i); if (t <= 0) break; const s = (i / PART) * PI2; const e = s + PI2 / PART - 0.02; const hue = land === 'allemagne' ? QUARTERS[Math.floor((i / PART) * 4)] : i % 2 ? P.shell : 0xe8eef3; g.ring(y0 - 0.95, 1.08 * P.s, 1.2 * P.s, 1.9 * t, hue, 5, s, e).ring(y0 - 0.95, 2.72 * P.s, 2.84 * P.s, 0.95 * t, hue, 5, s, e).ring(y0 - 1.05, 1.08 * P.s, 2.84 * P.s, 0.1, 0x26304c, 5, s, e); }
    if (n > 40) g.cyl(0, 0.1, 0, 0.72 * P.s, 0.72 * P.s, y0 + 1.75 * P.tall, P.coil, 20).cyl(0, y0 + 1.75 * P.tall + 0.1, 0, 0.82 * P.s, 0.6 * P.s, 0.22, 0xffffff, 20);
    const D = bent(coil(P.coil), 0, P.tall); for (let i = 0; i < P.n; i += 1) { const t = nth(span(heart, 0.4, 1), P.n, i); if (t <= 0) break; const w = ((i + 0.5) / P.n) * PI2; const o = t < 1 ? bent(coil(P.coil), 0, P.tall).rise(t) : D; g.add(o, Math.cos(w) * P.s * 1.92, y0, Math.sin(w) * P.s * 1.92, -w, P.s * 0.96); } }
  const lid = done(3); if (lid) { crown(g, land, P, span(lid, 0, 0.8)); mark(g, land, span(lid, 0.6, 1)); }
  const end = done(4); if (end) { // pylônes et câbles vers le réseau mondial
    for (const [i, x] of [[0, -4.9], [1, 4.9]]) { const t = nth(span(end, 0, 0.6), 2, i); if (t > 0) { const o = new Shape(); for (let k = 0; k < 6; k += 1) { const r = 0.42 * (1 - k / 7); for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) o.box(u * r, k * 0.75, v * r, 0.07, 0.8, 0.07, 0x7f8fa3); } o.box(0, 3.4, 0, 2.0, 0.1, 0.1, 0x7f8fa3).box(0, 4.2, 0, 1.4, 0.1, 0.1, 0x7f8fa3); for (const u of [-0.9, 0.9]) o.cyl(u, 3.05, 0, 0.06, 0.06, 0.35, 0x35a58f, 6); g.add(o.rise(t), x, 0.1, 1.2, Math.PI / 2); } }
    const w = span(end, 0.55, 1); if (w) { g.box(0, 3.35, 0.3, 9.8 * w, 0.05, 0.05, 0x33415c).box(0, 3.35, 2.1, 9.8 * w, 0.05, 0.05, 0x33415c); g.ring(0.1, 4.55, 4.75, 0.12, 0xffb61b, Math.max(3, Math.round(48 * w)), 0, PI2 * w); } }
  g.cyl(-5.4, 0.1, -3.6, 0.05, 0.05, 4.2, 0xffffff, 6); [a, b, c].forEach((h, i) => g.box(-4.8, 4.0 - i * 0.26, -3.6, 1.15, 0.26, 0.04, h)); return g;
}

// --- Usines des produits exclusifs : la halle du pays et sa pièce en exposition
const GOODS = {
  chine: () => new Shape().torus(0.55, 0.7, 0.2, 0xe0a53a, 22, 8).torus(0.95, 0.7, 0.2, 0xc8321f, 22, 8),
  japon: () => new Shape().cyl(0, 0, 0, 0.42, 0.36, 0.3, 0x33415c, 14).box(0.05, 0.3, 0, 0.26, 1.1, 0.3, 0xff8a3c, 0.05).box(-0.42, 1.3, 0, 1.2, 0.24, 0.26, 0xff8a3c, 0.05).box(-0.95, 0.9, 0.12, 0.1, 0.45, 0.1, 0x33415c).box(-0.95, 0.9, -0.12, 0.1, 0.45, 0.1, 0x33415c),
  coree: () => { const g = new Shape().box(0, 0, 0, 1.7, 0.22, 1.7, 0x1f3f63, 0.04).box(0, 0.22, 0, 0.95, 0.16, 0.95, 0x35c08a, 0.03); for (let i = 0; i < 5; i += 1) g.box(-0.64 + i * 0.32, 0.22, 0.72, 0.12, 0.08, 0.2, 0xffd95a).box(-0.64 + i * 0.32, 0.22, -0.72, 0.12, 0.08, 0.2, 0xffd95a); return g; },
  russie: () => new Shape().cyl(-0.4, 0, 0, 0.36, 0.36, 1.0, 0xe8eef3, 14).cyl(-0.4, 0.4, 0, 0.38, 0.38, 0.18, 0x9ccf3a, 14, false).cyl(0.5, 0, 0.1, 0.36, 0.36, 1.0, 0xe8eef3, 14).cyl(0.5, 0.4, 0.1, 0.38, 0.38, 0.18, 0x9ccf3a, 14, false),
  inde: () => new Shape().ring(0, 0.85, 1.0, 1.1, 0xc9d3dc, 26).ring(0.45, 1.0, 1.08, 0.14, 0xd98a3d, 26).ring(1.05, 0.8, 1.06, 0.1, 0xe8eef3, 26),
  usa: () => new Shape().cyl(0, 0, 0, 0.75, 0.75, 0.14, 0x33415c, 20).cyl(0, 0.14, 0, 0.5, 0.5, 0.75, 0xe8823a, 20).cyl(0, 0.89, 0, 0.75, 0.75, 0.14, 0x33415c, 20),
  allemagne: () => { const g = new Shape(); QUARTERS.forEach((h, i) => g.torus(0.6, 0.75, 0.38, h, 6, 9, (i / 4) * PI2 + 0.06, ((i + 1) / 4) * PI2 - 0.06)); return g; },
};
const works = (land) => { const [a, b, c] = flag(land); const g = new Shape(); g.box(0, 0, -1.0, 5.0, 2.0, 2.6, 0xf4f6f8, 0.05).gable(0, 2.0, -1.0, 5.0, 2.6, 0.8, PLANTS[land].shell, 0.14, 0xf4f6f8); [a, b, c].forEach((h, i) => g.box(0, 1.55 - i * 0.16, 0.32, 5.04, 0.16, 0.04, h)); for (const x of [-1.6, 0, 1.6]) g.box(x, 0, 0.32, 1.1, 1.0, 0.05, 0x33415c); for (const x of [-1.2, 1.2]) g.box(x, 2.5, -1.0, 0.5, 0.5, 0.5, 0xc3ced9, 0.04); g.box(-1.35, 0, 1.75, 1.9, 0.16, 1.9, 0x3b4a63, 0.03).add(GOODS[land](), -1.35, 0.16, 1.75); for (let i = 0; i < 3; i += 1) g.box(1.2 + i * 0.62, 0, 1.9, 0.5, 0.45, 0.6, [0x2678dc, 0xe8823a, 0x35a58f][i], 0.03); return g; };
export const NATION_MODELS = Object.fromEntries(Object.keys(PLANTS).map((k) => [`p/x_${k}`, () => works(k)]));

// --- Maisons : la même forme, avec les murs, les volets et les toits du pays
export const STYLES = {
  chine: { wall: [0xf4efe4, 0xe9dcc4, 0xf7f2e8, 0xdf6b52], tile: [0x4d6b63, 0x3f5d57, 0x5b7a70], blue: 0xb8402f, pitch: 0.9, eave: 0.3, trim: 0xc8321f },
  japon: { wall: [0xfaf6ec, 0xe7d9bf, 0xf3ece0, 0xcbb08a], tile: [0x46505f, 0x3b4452, 0x56616f], blue: 0x8a5a36, pitch: 0.75, eave: 0.32, trim: 0x7d4b2a },
  coree: { wall: [0xf1ece0, 0xfaf7f0, 0xe3d9c6, 0xd9c7a4], tile: [0x2f7f7a, 0x276b68, 0x3b918b], blue: 0xb5563a, pitch: 0.8, eave: 0.28, trim: 0x3f8f77 },
  russie: { wall: [0xd9905a, 0xf0d28a, 0x8fc3d8, 0xe6a5a0], tile: [0x3f7fae, 0x4f8f63, 0x9a4b3b], blue: 0xffffff, pitch: 1.6, eave: 0.12, trim: 0xffffff },
  inde: { wall: [0xf5b48a, 0xf7d9a0, 0xf2a1a8, 0xfaf0dc], tile: [0xe8d9b8, 0xd98f5a, 0xf1e4c8], blue: 0x2f9d8f, pitch: 0.45, eave: 0.06, trim: 0xffffff },
  usa: { wall: [0xffffff, 0xb9d3e6, 0xf3e6b8, 0xcfdcc0], tile: [0x5b6470, 0x6d5a50, 0x48525f], blue: 0x33415c, pitch: 1.25, eave: 0.14, trim: 0xffffff },
  // Spécialités de quartier : brique et tôle, couleurs vives, ou façades claires et volets verts
  industriel: { wall: [0xb8694e, 0xa85a44, 0xc98468, 0x9c5a48], tile: [0x5b6470, 0x4d5562, 0x6b7582], blue: 0x33415c, pitch: 0.7, eave: 0.06, trim: 0x7b4638 },
  etudiant: { wall: [0x7cc7e8, 0xffd166, 0xf79ab5, 0x9ad9b0], tile: [0x7b57c4, 0x5b4aa8, 0x9a76d8], blue: 0xffffff, pitch: 0.9, eave: 0.14, trim: 0xffffff },
  calme: { wall: [0xfdf8ea, 0xf3f0dc, 0xffffff, 0xeaf1dc], tile: [0x7fae5f, 0x6d9c52, 0x93bf70], blue: 0x4f8f63, pitch: 1.1, eave: 0.2, trim: 0xcfe0b8 },
  allemagne: { wall: [0xfbf7ec, 0xf6e7c8, 0xffffff, 0xf0d9b0], tile: [0xa8432f, 0x8f3a2b, 0xb8523a], blue: 0x5b3a28, pitch: 1.5, eave: 0.12, trim: 0x5b3a28 },
};
export const isHome = (name) => /^p\/(house|flats|condo|tower)/.test(name);
/** Modèle d'une maison dans le style d'un pays, fabriqué à la première demande. */
export function styledHome(name, k, own = STYLES[k]) {
  if (!own) return CUSTOM[name](); const s = own; const g = withPalette(s, CUSTOM[name]); if (!k) return g; if (/house/.test(name)) { const f = Number(name.split('_')[1]) || 1; const h = f * 0.86 + 0.18; for (const x of [-0.75, 0.75]) for (const z of [-0.6, 0.6]) g.box(x, 0, z, 0.09, h, 0.09, s.trim); if (k === 'allemagne' || k === 'japon') g.box(0, h * 0.62, 0.61, 1.5, 0.07, 0.04, s.trim).box(0, h * 0.62, -0.61, 1.5, 0.07, 0.04, s.trim); }
  if (/flats/.test(name)) { const h = 0.17 + (Number(name.at(-1)) + 1) * 0.86; for (const x of [-1.4, 0.7]) for (const z of [-1.05, 0.65]) g.box(x, 0, z, 0.1, h, 0.1, s.trim); } return g;
}
