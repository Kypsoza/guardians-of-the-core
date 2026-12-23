// Composition de chaque bâtiment : pièces du paquet de modèles et pièces provençales faites sur mesure.
// Une pièce : [modèle, x, z, { w: largeur, h: hauteur, s: échelle, rot, y, sq: étirement }].
import { Shape } from './geo.js';
import { lookOf, BUILDINGS } from '../core/data.js';

const WALL = [0xf3d69d, 0xeec28c, 0xf7e6c4, 0xf0b98d]; const TILE = [0xd8663a, 0xc95a33, 0xe07a45]; const BLUE = 0x2f74c8;
const wood = 0x8a5a36;

function openings(g, x, z, w, d, y, floors, n, shutter = BLUE) {
  for (let f = 0; f < floors; f += 1) for (const s of [1, -1]) for (let i = 0; i < n; i += 1) {
    const px = x + (i - (n - 1) / 2) * (w / n); const py = y + f * 0.86 + 0.42;
    if (f === 0 && i === 0 && s === 1) { g.box(px, y, z + (d / 2) * s, 0.34, 0.62, 0.08, wood); continue; }
    g.box(px, py, z + (d / 2) * s, 0.26, 0.38, 0.06, 0x3c5a78); g.box(px - 0.2, py - 0.02, z + (d / 2) * s, 0.13, 0.42, 0.1, shutter); g.box(px + 0.2, py - 0.02, z + (d / 2) * s, 0.13, 0.42, 0.1, shutter);
  }
}
function house(v, floors = 1) {
  const g = new Shape(); const w = 1.5; const d = 1.2; const h = floors * 0.86 + 0.18;
  g.box(0, 0, 0, w, h, d, WALL[v % 4], 0.03); openings(g, 0, 0, w, d, 0.06, floors, 2, v % 3 === 1 ? 0x4b9c8e : BLUE); g.gable(0, h, 0, w, d, 0.5, TILE[v % 3], 0.14, WALL[v % 4]);
  g.box(0.42, h + 0.2, -0.22, 0.2, 0.5, 0.2, 0xe9cfa4).box(0.42, h + 0.7, -0.22, 0.26, 0.06, 0.26, TILE[0]);
  return g;
}
function flats() { // niveau 2 : petit immeuble de techniciens avec boutique
  const g = new Shape(); const h = 2.75;
  g.box(-0.35, 0, -0.2, 2.1, h, 1.7, WALL[2], 0.04); openings(g, -0.35, -0.2, 2.1, 1.7, 0.1, 3, 3); g.hip(-0.35, h, -0.2, 2.1, 1.7, 0.62, TILE[0]);
  g.box(-0.35, 0.86, -0.2, 2.16, 0.07, 1.76, 0xfff3d8); g.box(-0.35, 1.72, -0.2, 2.16, 0.07, 1.76, 0xfff3d8);
  for (let i = 0; i < 6; i += 1) { const x = -1.27 + i * 0.37; g.quad([x, 0.62, 1.08], [x + 0.37, 0.62, 1.08], [x + 0.37, 0.86, 0.66], [x, 0.86, 0.66], i % 2 ? 0xffffff : 0xffb61b); }
  g.box(1.15, 0, -0.45, 0.95, 1.5, 1.2, WALL[1], 0.03); openings(g, 1.15, -0.45, 0.95, 1.2, 0.06, 1, 1); g.box(1.15, 1.5, -0.45, 1.03, 0.08, 1.28, 0xe6d3b0); g.box(1.15, 1.58, -0.85, 0.7, 0.28, 0.3, 0x2678dc);
  return g;
}
function townhall() {
  const g = new Shape();
  g.box(0, 0, -0.35, 2.5, 1.95, 1.5, WALL[2], 0.04); openings(g, 0, -0.35, 2.5, 1.5, 0.1, 2, 4); g.hip(0, 1.95, -0.35, 2.5, 1.5, 0.55, TILE[0]);
  g.box(0, 1.9, -0.1, 0.72, 1.35, 0.72, 0xf7e6c4, 0.03); g.hip(0, 3.25, -0.1, 0.72, 0.72, 0.5, 0x5c6b8a, 0.08); g.cyl(0, 2.75, 0.265, 0.2, 0.2, 0.001, 0xffffff, 14);
  g.box(0, 2.5, 0.27, 0.4, 0.4, 0.03, 0xffffff).box(0, 2.69, 0.3, 0.04, 0.17, 0.02, 0x243b5e).box(0.05, 2.68, 0.3, 0.12, 0.04, 0.02, 0x243b5e);
  g.cyl(0, 3.7, -0.1, 0.02, 0.02, 0.6, 0xdddddd, 5); g.box(0.1, 4.1, -0.1, 0.13, 0.2, 0.02, 0x2456b8).box(0.23, 4.1, -0.1, 0.13, 0.2, 0.02, 0xffffff).box(0.36, 4.1, -0.1, 0.13, 0.2, 0.02, 0xd83a3a);
  return g;
}
const cypress = () => new Shape().cyl(0, 0, 0, 0.07, 0.06, 0.25, wood, 6).cyl(0, 0.18, 0, 0.2, 0.3, 0.45, 0x2f6b3c, 8, false).cyl(0, 0.63, 0, 0.3, 0, 1.75, 0x37784a, 8);
const plane = () => new Shape().cyl(0, 0, 0, 0.13, 0.09, 1.1, 0xb99b78, 7).ball(0, 1.6, 0, 0.72, 0x86b944, 0.52).ball(0.4, 1.4, 0.24, 0.46, 0x78ab3a, 0.36).ball(-0.36, 1.45, -0.22, 0.48, 0x92c553, 0.38);
const olive = () => new Shape().cyl(0, 0, 0, 0.09, 0.06, 0.55, 0x8d7355, 6).ball(0, 0.85, 0, 0.45, 0x8fa66a, 0.34, 8).ball(0.22, 0.72, 0.15, 0.28, 0x7e9759, 0.22, 7);
function lavender() { const g = new Shape(); for (let i = 0; i < 4; i += 1) { g.box(0, 0, -0.62 + i * 0.41, 1.7, 0.13, 0.22, 0x6f9a55, 0.05); for (let k = 0; k < 6; k += 1) g.ball(-0.7 + k * 0.28, 0.2, -0.62 + i * 0.41, 0.15, k % 2 ? 0x9a78d6 : 0x8863c8, 0.13, 5); } return g; }
function wheat() { const g = new Shape(); g.box(0, 0, 0, 1.9, 0.05, 3.3, 0xb98d4a); for (let i = 0; i < 7; i += 1) g.box(-0.78 + i * 0.26, 0.05, 0, 0.17, 0.3, 3.1, i % 2 ? 0xf1c545 : 0xe6b437, 0.05); return g; }
const silo = () => new Shape().cyl(0, 0, 0, 0.42, 0.42, 1.7, 0xe9e4d8, 14, false).cyl(0, 1.7, 0, 0.46, 0.05, 0.4, 0x2678dc, 14).cyl(0, 0.5, 0, 0.44, 0.44, 0.08, 0xc9c2b2, 14, false).cyl(0, 1.1, 0, 0.44, 0.44, 0.08, 0xc9c2b2, 14, false);
const barn = () => { const g = new Shape(); g.box(0, 0, 0, 1.4, 0.95, 1.2, 0xe0b06c, 0.03).box(0, 0, 0.6, 0.5, 0.7, 0.06, 0x7d4b2a); return g.gable(0, 0.95, 0, 1.4, 1.2, 0.5, TILE[1], 0.14, 0xe0b06c); };
function kitchen() { const g = new Shape(); g.box(-0.2, 0, -0.35, 2.2, 1.25, 1.6, WALL[1], 0.03); openings(g, -0.2, -0.35, 2.2, 1.6, 0.06, 1, 3, 0xd8663a); g.gable(-0.2, 1.25, -0.35, 2.2, 1.6, 0.62, TILE[0], 0.14, WALL[1]); g.box(0.5, 1.45, -0.7, 0.36, 0.95, 0.36, 0xc98a5a, 0.02).box(0.5, 2.4, -0.7, 0.44, 0.08, 0.44, 0x8d5a3a); for (let i = 0; i < 6; i += 1) { const x = -1.15 + i * 0.32; g.quad([x, 0.72, 0.95], [x + 0.32, 0.72, 0.95], [x + 0.32, 0.98, 0.46], [x, 0.98, 0.46], i % 2 ? 0xffffff : 0xd8663a); } return g; }
function quarryPit() { const g = new Shape(); const t = [[1.5, 0xe9d9b6], [1.15, 0xdcc79c], [0.8, 0xcdb485]]; g.box(-0.35, 0, -0.45, 2.5, 0.5, 2.2, 0xd9c399, 0.1).box(-0.65, 0.5, -0.75, 1.8, 0.5, 1.5, 0xe6d4ae, 0.1).box(-0.95, 1, -1.0, 1.05, 0.45, 0.9, 0xf0e2c2, 0.1); for (const [r, c] of t) g.box(-0.2 - r * 0.3, 0.02, 0.75 - r * 0.1, r * 0.4, 0.28, 0.3, c, 0.06); return g; }
function mineShaft() { const g = new Shape(); g.box(-0.55, 0, -0.65, 2.0, 0.75, 1.7, 0xa9745a, 0.18).box(-0.7, 0.75, -0.8, 1.2, 0.5, 1.0, 0xbb8468, 0.16).box(-0.45, 0, 0.21, 0.62, 0.66, 0.08, 0x2a2320).box(-0.8, 0, 0.26, 0.1, 0.72, 0.1, wood).box(-0.1, 0, 0.26, 0.1, 0.72, 0.1, wood).box(-0.45, 0.7, 0.26, 0.86, 0.1, 0.12, wood); g.box(-0.6, 0.02, 0.9, 0.05, 0.04, 1.3, 0x5a6478).box(-0.3, 0.02, 0.9, 0.05, 0.04, 1.3, 0x5a6478).box(-0.45, 0.06, 1.0, 0.46, 0.3, 0.5, 0x3c4a63, 0.04).box(-0.45, 0.32, 1.0, 0.36, 0.1, 0.4, 0xb4664a, 0.04); return g; }
function headframe() { const g = new Shape(); for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) g.box(x, 0, z, 0.1, 1.9, 0.1, 0xffb61b); g.box(0, 0.9, 0, 0.72, 0.08, 0.72, 0xe09a10).box(0, 1.85, 0, 0.85, 0.12, 0.85, 0xe09a10); return g; }
function lab() { const g = new Shape(); g.box(0, 0, -0.4, 2.7, 1.05, 1.7, 0xf4f8fb, 0.08).box(0, 0.38, -0.4, 2.74, 0.34, 1.74, 0x3d8fd0).box(-0.6, 1.05, -0.4, 1.1, 0.5, 1.2, 0xe2ecf3, 0.06); for (let i = 0; i < 4; i += 1) { const a0 = i * 0.38; const a1 = (i + 1) * 0.38; g.cyl(0.65, 1.05 + Math.sin(a0) * 0.62, -0.4, Math.cos(a0) * 0.62, Math.cos(a1) * 0.62, (Math.sin(a1) - Math.sin(a0)) * 0.62, i % 2 ? 0x8fd8f2 : 0xbdeaf9, 16); } g.box(0, 0, 0.5, 0.5, 0.72, 0.1, 0x243b5e).cyl(-0.6, 1.55, -0.4, 0.03, 0.02, 0.9, 0xc4ced8, 5).ball(-0.6, 2.5, -0.4, 0.08, 0xff7d3a, 0.08, 6); return g; }
function depot() { const g = new Shape(); g.box(0, 0, -0.45, 2.9, 1.3, 1.7, 0xdfe7ee, 0.03).gable(0, 1.3, -0.45, 2.9, 1.7, 0.45, 0x2678dc, 0.1, 0xdfe7ee); for (let i = 0; i < 3; i += 1) g.box(-0.95 + i * 0.95, 0, 0.4, 0.7, 0.85, 0.06, i % 2 ? 0xffb61b : 0x3b4a63); return g; }
// Le socle raconte le niveau : pierre, puis bordure bleue (3), bornes lumineuses (6), et liseré doré avec fanions (10).
const EDGE = [0xf6efe0, 0x5b9be0, 0x2456b8, 0xffb61b];
function base(look, ground) {
  const g = new Shape(); g.box(0, 0, 0, 3.72, 0.1 + look * 0.03, 3.72, EDGE[look], 0.04).box(0, 0.1 + look * 0.03, 0, look ? 3.36 : 3.42, 0.02, look ? 3.36 : 3.42, ground);
  if (look >= 2) for (const [x, z] of [[-1.72, -1.72], [1.72, -1.72], [-1.72, 1.72], [1.72, 1.72]]) g.cyl(x, 0.1, z, 0.05, 0.04, 0.55, 0x33415c, 6).ball(x, 0.72, z, 0.11, 0xfff0b8, 0.11, 7);
  if (look >= 3) for (const [x, z] of [[-1.72, 1.72], [1.72, 1.72]]) g.cyl(x, 0.7, z, 0.025, 0.025, 0.8, 0xffffff, 5).box(x + 0.2, 1.22, z, 0.36, 0.24, 0.03, 0xffb61b);
  return g;
}
const plot = (look = 0) => base(look, 0xe2d7c1);
const garden = (look = 0) => base(look, 0x9ccb57).box(0, 0.12 + look * 0.03, 0.95, 0.42, 0.015, 1.5, 0xe9dcc0);
// --- Bâtiments de la seconde moitié de la campagne
function condo() { // ingénieurs : immeuble moderne à terrasses
  const g = new Shape(); for (let f = 0; f < 4; f += 1) { const w = 2.5 - f * 0.28; const z = -0.35 - f * 0.1; g.box(-0.1, f * 0.82, z, w, 0.74, 1.7 - f * 0.12, 0xf8f5ec, 0.03).box(-0.1, f * 0.82 + 0.74, z + 0.06, w + 0.12, 0.08, 1.86 - f * 0.12, 0xd5dde4); for (let i = 0; i < 4 - (f > 2 ? 1 : 0); i += 1) g.box(-0.1 + (i - (f > 2 ? 1 : 1.5)) * 0.52, f * 0.82 + 0.16, z + 0.86 - f * 0.06, 0.36, 0.46, 0.04, 0x5aa9d8); g.box(-0.1 - w / 2 + 0.2, f * 0.82 + 0.82, z + 0.72, 0.3, 0.16, 0.2, 0x6fae48, 0.03); }
  g.box(1.25, 0, 0.35, 0.8, 1.6, 0.9, 0x2678dc, 0.04).box(1.25, 1.6, 0.35, 0.88, 0.08, 0.98, 0xf4f6f8); return g;
}
function tower() { // scientifiques : tour vitrée au toit planté
  const g = new Shape(); g.cyl(0, 0, -0.3, 1.25, 1.25, 0.5, 0xf4f6f8, 22); for (let f = 0; f < 6; f += 1) g.cyl(0, 0.5 + f * 0.62, -0.3, 1.02, 1.02, 0.5, f % 2 ? 0x7cc4e6 : 0x64b2da, 22, false).cyl(0, 1.0 + f * 0.62, -0.3, 1.12, 1.12, 0.12, 0xf8f5ec, 22);
  g.cyl(0, 4.24, -0.3, 1.0, 0.9, 0.16, 0x7dbb4c, 18).ball(0.3, 4.55, -0.1, 0.3, 0x5f9f3a, 0.26, 7).ball(-0.35, 4.5, -0.5, 0.26, 0x86b944, 0.22, 7).cyl(-0.1, 4.3, -0.4, 0.03, 0.02, 1.1, 0xc4ced8, 5).ball(-0.1, 5.45, -0.4, 0.07, 0xff7d3a, 0.07, 6); return g;
}
function clinic() { const g = new Shape(); g.box(0, 0, -0.45, 2.8, 1.5, 1.6, 0xfafcfd, 0.04).box(0, 1.5, -0.45, 2.92, 0.1, 1.72, 0x34a58c, 0.03).box(0, 0.62, -0.45, 2.84, 0.32, 1.64, 0x8fd0e8).box(0, 0, 0.5, 1.1, 0.9, 0.5, 0xe8f3f1, 0.03).box(0, 0.9, 0.5, 1.24, 0.08, 0.62, 0x34a58c); g.box(0, 1.6, -0.1, 0.9, 0.9, 0.14, 0xfafcfd, 0.03).box(0, 1.92, -0.01, 0.6, 0.2, 0.04, 0x2fa56f).box(0, 1.72, -0.01, 0.2, 0.6, 0.04, 0x2fa56f); return g; }
function school() { const g = new Shape(); g.box(0, 0, -0.55, 3.0, 1.6, 1.4, 0xf6d9a6, 0.03); openings(g, 0, -0.55, 3.0, 1.4, 0.08, 2, 5, 0x3f9d8f); g.gable(0, 1.65, -0.55, 3.0, 1.4, 0.55, TILE[0], 0.14, 0xf6d9a6); g.box(0, 1.6, 0.08, 0.9, 1.0, 0.5, 0xfff3d8, 0.03).hip(0, 2.6, 0.08, 0.9, 0.5, 0.4, TILE[0], 0.08).box(0, 2.0, 0.35, 0.4, 0.4, 0.03, 0xffffff).box(0, 2.19, 0.38, 0.04, 0.17, 0.02, 0x243b5e).box(0.05, 2.18, 0.38, 0.12, 0.04, 0.02, 0x243b5e); return g; }
function fibre() { const g = new Shape(); for (let i = 0; i < 5; i += 1) { g.box(0, 0, -1.3 + i * 0.62, 2.0, 0.16, 0.3, 0x5f8f43, 0.05); for (let k = 0; k < 6; k += 1) g.ball(-0.84 + k * 0.34, 0.27, -1.3 + i * 0.62, 0.13, 0xfffdf5, 0.11, 6); } return g; }
function pileShape(hex, light) { const g = new Shape(); g.cyl(-0.5, 0, -0.6, 1.2, 0.12, 1.35, hex, 14).cyl(0.65, 0, 0.35, 0.8, 0.08, 0.85, light, 12).cyl(-1.0, 0, 0.75, 0.55, 0.06, 0.55, light, 10); return g; }
function belt() { const g = new Shape(); for (let i = 0; i < 6; i += 1) g.box(0, 0.1 + i * 0.26, -0.75 + i * 0.3, 0.34, 0.07, 0.34, i % 2 ? 0x3b4a63 : 0x4b5c78); g.box(-0.2, 0, 0.55, 0.07, 1.4, 0.07, 0xffb61b).box(0.2, 0, 0.55, 0.07, 1.4, 0.07, 0xffb61b).box(0, 1.45, 0.78, 0.44, 0.3, 0.44, 0xffb61b, 0.03); return g; }
const shaft = (rock, top, ore) => () => { const g = new Shape(); g.box(-0.55, 0, -0.65, 2.0, 0.75, 1.7, rock, 0.18).box(-0.7, 0.75, -0.8, 1.2, 0.5, 1.0, top, 0.16).box(-0.45, 0, 0.21, 0.62, 0.66, 0.08, 0x2a2320).box(-0.8, 0, 0.26, 0.1, 0.72, 0.1, wood).box(-0.1, 0, 0.26, 0.1, 0.72, 0.1, wood).box(-0.45, 0.7, 0.26, 0.86, 0.1, 0.12, wood); for (const [x, y, z] of [[-1.2, 0.75, 0.0], [0.3, 0.75, -0.5], [-0.3, 1.25, -0.6], [0.2, 0.3, 0.22]]) g.ball(x, y, z, 0.17, ore, 0.15, 5); g.box(-0.45, 0.06, 1.0, 0.46, 0.3, 0.5, 0x3c4a63, 0.04).box(-0.45, 0.32, 1.0, 0.36, 0.12, 0.4, ore, 0.04).cyl(1.15, 0, 0.55, 0.55, 0.06, 0.5, ore, 9); return g; };
function glasshouse() { const g = new Shape(); g.box(-0.3, 0, -0.5, 2.4, 1.2, 1.6, 0xeadfc8, 0.03).box(-0.3, 1.2, -0.5, 2.5, 0.1, 1.7, 0x22a7a6).cyl(-0.85, 1.3, -0.5, 0.45, 0.3, 0.7, 0xc98a5a, 12).cyl(-0.85, 2.0, -0.5, 0.2, 0.2, 0.5, 0x8d5a3a, 10); for (let i = 0; i < 3; i += 1) g.box(-1.05 + i * 0.75, 0.18, 0.31, 0.5, 0.7, 0.04, i === 1 ? 0xff9d4a : 0x9fdcf0); for (let i = 0; i < 4; i += 1) g.box(1.35, 0.05, -0.7 + i * 0.3, 0.7, 0.75, 0.05, i % 2 ? 0xb5e4f2 : 0x8ccfe6); return g; }
function cleanroom() { const g = new Shape(); g.box(0, 0, -0.45, 3.0, 1.25, 1.8, 0xf7fafc, 0.08).box(0, 0.5, -0.45, 3.04, 0.26, 1.84, 0x2f6bd8).box(-0.7, 1.25, -0.5, 1.2, 0.45, 1.2, 0xe2ecf3, 0.05).box(0.8, 1.25, -0.6, 0.9, 0.22, 0.9, 0xc3ced9, 0.04); for (let i = 0; i < 4; i += 1) g.box(-1.05 + i * 0.24, 1.7, -0.5, 0.1, 0.12, 0.9, 0x9fb4c8); g.box(0.9, 0, 0.5, 0.6, 0.8, 0.1, 0x243b5e).box(-0.6, 0.82, 0.48, 0.5, 0.3, 0.04, 0x35c08a); return g; }
function bigDome() { const g = new Shape(); g.cyl(0, 0, -0.2, 1.5, 1.5, 0.95, 0xf4f8fb, 26).cyl(0, 0.4, -0.2, 1.53, 1.53, 0.28, 0x8a63d2, 26, false); for (let i = 0; i < 6; i += 1) { const a0 = i * 0.262; const a1 = (i + 1) * 0.262; g.cyl(0, 0.95 + Math.sin(a0) * 1.35, -0.2, Math.cos(a0) * 1.35, Math.cos(a1) * 1.35, (Math.sin(a1) - Math.sin(a0)) * 1.35, i % 2 ? 0xd9e6f0 : 0xf7fafc, 24); } g.box(0.35, 1.7, 0.45, 0.4, 0.3, 0.9, 0x33415c, 0.03).box(0, 0, 1.3, 0.7, 0.7, 0.3, 0x243b5e); return g; }
export const FLAG = { inde: [0xff9933, 0xffffff, 0x138808], russie: [0xffffff, 0x0039a6, 0xd52b1e], coree: [0xffffff, 0xcd2e3a, 0x0047a0], japon: [0xffffff, 0xbc002d, 0xffffff], usa: [0x3c3b6e, 0xffffff, 0xb22234], chine: [0xde2910, 0xffde00, 0xde2910], allemagne: [0x222222, 0xdd0000, 0xffce00] };
/** Pièce d'ITER en taille d'exposition, posée devant l'usine qui la fabrique. */
export function sample(r) {
  const g = new Shape(); const steel = 0xb9c6d2; if (r === 'bobine') { g.add(coil(0xd98a3d), -0.2, 0.75, 0, 0, 0.55); return g; }
  if (r === 'secteur') return g.torus(0.55, 0.9, 0.45, steel, 8, 10, 0.9, 2.2, 1.15); if (r === 'paroi') return g.ring(0, 1.0, 1.12, 1.0, 0xc9d3dc, 8, 0.9, 2.2).ring(0.45, 1.12, 1.2, 0.1, 0x8c97a8, 8, 0.9, 2.2);
  if (r === 'solenoide') { for (let i = 0; i < 3; i += 1) g.cyl(0, i * 0.36, 0, 0.42, 0.42, 0.32, i % 2 ? 0xffb61b : 0x2678dc, 18); return g; } if (r === 'conducteur') return g.torus(0.18, 0.5, 0.13, 0xd98a3d, 20, 8).torus(0.42, 0.5, 0.13, 0xe7a35a, 20, 8);
  if (r === 'ecran') { for (let i = 0; i < 4; i += 1) for (let j = 0; j < 2; j += 1) g.box(-0.5 + i * 0.34, j * 0.42, 0, 0.3, 0.38, 0.22, (i + j) % 2 ? 0x8fa7bd : 0xb9c6d2, 0.03); return g; } if (r === 'alim') { for (let i = 0; i < 3; i += 1) g.box(-0.45 + i * 0.44, 0, 0, 0.38, 0.95, 0.4, 0xf4f6f8, 0.03).box(-0.45 + i * 0.44, 0.6, 0.21, 0.24, 0.18, 0.02, 0x35c08a); return g; }
  g.box(0, 0, 0, 1.2, 0.18, 0.5, 0x3b4a63, 0.03); for (let i = 0; i < 6; i += 1) g.box(-0.48 + i * 0.19, 0.18, 0, 0.14, 0.42, 0.42, i % 2 ? 0x6b7b90 : 0x8fa7bd, 0.02); return g;
}
/** Bobine en D, plan radial : la jambe droite est tournée vers le centre. */
export function coil(hex) { const g = new Shape(); const pts = [[1.0, -1.35], [1.0, 1.35], [1.45, 1.72], [2.05, 1.6], [2.62, 1.05], [2.85, 0], [2.62, -1.05], [2.05, -1.6], [1.45, -1.72]]; for (let i = 0; i < pts.length; i += 1) { const [a, b] = pts[i]; const [c, d] = pts[(i + 1) % pts.length]; const l = Math.hypot(c - a, d - b) + 0.12; const o = new Shape().box(0, -l / 2, 0, 0.26, l, 0.24, hex, 0.03); const w = Math.atan2(c - a, d - b); const cs = Math.cos(w); const sn = Math.sin(w); for (let k = 0; k < o.p.length; k += 3) { const x = o.p[k]; const y = o.p[k + 1]; o.p[k] = x * cs + y * sn; o.p[k + 1] = -x * sn + y * cs; const nx = o.n[k]; const ny = o.n[k + 1]; o.n[k] = nx * cs + ny * sn; o.n[k + 1] = -nx * sn + ny * cs; } g.add(o, (a + c) / 2 - 1.9, (b + d) / 2, 0); } return g; }
const works = (land) => () => { const [a, b, c] = FLAG[land]; const g = new Shape(); g.box(0, 0, -0.55, 3.2, 1.7, 1.7, 0xe9eef3, 0.04).gable(0, 1.7, -0.55, 3.2, 1.7, 0.5, 0x4b5c78, 0.1, 0xe9eef3); [a, b, c].forEach((h, i) => g.box(0, 1.25 - i * 0.14, 0.32, 3.24, 0.14, 0.04, h)); for (const x of [-0.95, 0.15]) g.box(x, 0, 0.32, 0.9, 0.9, 0.05, 0x33415c); g.cyl(1.55, 0, 1.5, 0.03, 0.03, 2.0, 0xffffff, 5); [a, b, c].forEach((h, i) => g.box(1.8, 1.86 - i * 0.12, 1.5, 0.48, 0.12, 0.03, h)); return g; };
function person(shirt) { return new Shape().cyl(0, 0, 0, 0.1, 0.09, 0.22, 0x33415c, 6).cyl(0, 0.2, 0, 0.13, 0.1, 0.25, shirt, 7).ball(0, 0.56, 0, 0.11, 0xf0b98d, 0.11, 7).cyl(0, 0.6, 0, 0.13, 0.05, 0.1, 0xffb61b, 7); }
function pump() { // station de pompage : bassin rond et maisonnette
  const g = new Shape(); g.cyl(0.75, 0, 0.75, 0.92, 0.92, 0.36, 0xf1e7d2, 20, false).cyl(0.75, 0.24, 0.75, 0.8, 0.8, 0.05, 0x3fb7cf, 20).cyl(0.75, 0.36, 0.75, 0.94, 0.94, 0.001, 0x3fb7cf, 20);
  for (let i = 0; i < 20; i += 1) { const a = (i / 20) * Math.PI * 2; g.box(0.75 + Math.cos(a) * 0.86, 0.3, 0.75 + Math.sin(a) * 0.86, 0.24, 0.14, 0.24, 0xf6ecd3, 0.02); }
  g.box(-0.85, 0, -0.55, 1.35, 1.0, 1.25, WALL[2], 0.03); openings(g, -0.85, -0.55, 1.35, 1.25, 0.06, 1, 2); g.gable(-0.85, 1.0, -0.55, 1.35, 1.25, 0.45, TILE[0], 0.14, WALL[2]);
  g.box(-0.1, 0.2, 0.45, 1.0, 0.16, 0.16, BLUE).box(-0.6, 0, 0.45, 0.16, 0.36, 0.16, BLUE).cyl(-0.6, 0.36, 0.45, 0.16, 0.16, 0.05, 0xd83a3a, 10); return g;
}
function solarRow() { // rangée de panneaux inclinés plein sud
  const g = new Shape(); const w = 1.5; for (const x of [-0.55, 0.55]) g.box(x, 0, 0.2, 0.07, 0.22, 0.07, 0x8c97a8).box(x, 0, -0.3, 0.07, 0.6, 0.07, 0x8c97a8);
  const p = (x, k) => [x, 0.2 + k * 0.5, 0.42 - k * 0.84]; g.quad(p(-w / 2, 0), p(w / 2, 0), p(w / 2, 1), p(-w / 2, 1), 0xe9f1f8).quad(p(-w / 2, 1), p(w / 2, 1), p(w / 2, 0), p(-w / 2, 0), 0x8c97a8);
  const up = (v) => [v[0], v[1] + 0.02, v[2] + 0.01]; for (let i = 0; i < 4; i += 1) for (let j = 0; j < 2; j += 1) { const a = -w / 2 + 0.04 + i * 0.36; const k = 0.04 + j * 0.47; g.quad(up(p(a, k)), up(p(a + 0.33, k)), up(p(a + 0.33, k + 0.44)), up(p(a, k + 0.44)), (i + j) % 2 ? 0x2456a8 : 0x2f6bc9); }
  return g;
}
function solar() { const g = new Shape(); g.box(0, 0, 0, 0.08, 0.3, 0.08, 0x8c97a8).quad([-0.4, 0.2, 0.3], [0.4, 0.2, 0.3], [0.4, 0.5, -0.3], [-0.4, 0.5, -0.3], 0x2456a8); return g; }

function garage() { // atelier d'entretien : deux portes ouvertes, enseigne à clé
  const g = new Shape(); g.box(-0.1, 0, -0.55, 2.9, 1.3, 1.6, 0xf2e3c2, 0.03).box(-0.1, 1.3, -0.55, 3.02, 0.12, 1.72, 0xffb61b, 0.03).box(-0.1, 1.42, -0.55, 2.7, 0.06, 1.4, 0xd9e2ea);
  for (const x of [-0.85, 0.35]) { g.box(x, 0, 0.26, 0.95, 0.95, 0.06, 0x24324c).box(x, 0.8, 0.29, 0.99, 0.2, 0.07, 0x2678dc); g.box(x - 0.5, 0, 0.29, 0.07, 0.98, 0.07, 0xffffff).box(x + 0.5, 0, 0.29, 0.07, 0.98, 0.07, 0xffffff); }
  g.box(-0.25, 1.42, 0.1, 1.5, 0.5, 0.1, 0x12284a, 0.03).box(-0.3, 1.62, 0.16, 0.8, 0.1, 0.03, 0xffffff).box(-0.72, 1.55, 0.16, 0.1, 0.24, 0.03, 0xffffff).box(0.12, 1.55, 0.16, 0.1, 0.24, 0.03, 0xffffff).box(0.2, 1.52, 0.16, 0.16, 0.08, 0.03, 0xffffff).box(0.2, 1.74, 0.16, 0.16, 0.08, 0.03, 0xffffff);
  g.box(0.95, 1.48, -0.8, 0.5, 0.3, 0.5, 0xc3ced9, 0.03); return g;
}
function tools() { const g = new Shape(); g.box(0, 0, 0, 0.7, 0.42, 0.36, 0xd83a3a, 0.04).box(0, 0.2, 0.19, 0.6, 0.04, 0.02, 0xffffff).box(0, 0.42, 0, 0.36, 0.05, 0.08, 0x24324c); return g; }
function parkGround() { const g = new Shape(); g.box(0, 0, 0, 3.72, 0.1, 3.72, 0xf6efe0, 0.04).box(0, 0.1, 0, 3.42, 0.02, 3.42, 0x8cc44f).box(0, 0.12, 0, 0.5, 0.015, 3.42, 0xecdfc0).box(0, 0.12, 0, 3.42, 0.015, 0.5, 0xecdfc0).cyl(0, 0.12, 0, 0.88, 0.88, 0.02, 0xecdfc0, 24); for (const [x, z] of [[-0.95, 0.42], [0.95, -0.42]]) g.box(x, 0.12, z, 0.6, 0.16, 0.18, wood).box(x, 0.28, z + (z > 0 ? 0.08 : -0.08), 0.6, 0.16, 0.05, wood); return g; }

export const CUSTOM = {
  'p/garage': garage, 'p/tools': tools, 'p/park': parkGround,
  ...Object.fromEntries([0, 1, 2, 3].flatMap((k) => [[`p/plot${k || ''}`, () => plot(k)], [`p/garden${k || ''}`, () => garden(k)]])),
  'p/orecu': () => new Shape().ball(0, 0.1, 0, 0.42, 0x3aa68f, 0.34, 6).ball(0.4, 0.05, 0.2, 0.26, 0x62c6ad, 0.22, 5).ball(-0.3, 0.05, 0.3, 0.2, 0xc67c48, 0.2, 5), 'p/orech': () => new Shape().ball(0, 0.1, 0, 0.42, 0x2f3138, 0.34, 6).ball(0.4, 0.05, 0.2, 0.26, 0x43464f, 0.22, 5).ball(-0.3, 0.05, 0.3, 0.2, 0x24262c, 0.2, 5), 'p/dune': () => new Shape().cyl(0, 0, 0, 0.8, 0.1, 0.32, 0xfbe7ae, 10).cyl(0.5, 0, 0.3, 0.45, 0.06, 0.18, 0xf2d58a, 9),
  'p/cactus': () => new Shape().cyl(0, 0, 0, 0.16, 0.14, 1.25, 0x5b9a53, 8).box(0.28, 0.5, 0, 0.34, 0.14, 0.14, 0x5b9a53).box(0.4, 0.5, 0, 0.14, 0.45, 0.14, 0x68a95f).box(-0.26, 0.72, 0, 0.3, 0.13, 0.13, 0x5b9a53).box(-0.36, 0.72, 0, 0.13, 0.36, 0.13, 0x68a95f), 'p/cherry': () => new Shape().cyl(0, 0, 0, 0.11, 0.08, 0.9, 0x7a5442, 7).ball(0, 1.35, 0, 0.62, 0xf7a8c4, 0.46, 8).ball(0.36, 1.2, 0.2, 0.4, 0xfcc4d6, 0.32, 7).ball(-0.32, 1.22, -0.18, 0.42, 0xf28fb2, 0.32, 7),
  'p/condo': condo, 'p/tower': tower, 'p/clinic': clinic, 'p/school': school, 'p/fibre': fibre, 'p/sand': () => pileShape(0xefd89a, 0xf6e6b8), 'p/belt': belt, 'p/minecu': shaft(0x9a6b4a, 0xb07c55, 0x2fae9b), 'p/minech': shaft(0x55514f, 0x6a6663, 0x23262e), 'p/glass': glasshouse, 'p/clean': cleanroom, 'p/dome': bigDome,
  ...Object.fromEntries(Object.keys(FLAG).map((l) => [`p/w_${l}`, works(l)])), ...Object.fromEntries(Object.keys(BUILDINGS).filter((k) => k.startsWith('u_')).map((k) => [`p/s_${k.slice(2)}`, () => sample(k.slice(2))])), 'p/house0': () => house(0), 'p/house1': () => house(1), 'p/house2': () => house(2, 2), 'p/house3': () => house(3), 'p/flats': flats, 'p/hall': townhall, 'p/cypress': cypress, 'p/plane': plane, 'p/olive': olive,
  'p/lavender': lavender, 'p/wheat': wheat, 'p/silo': silo, 'p/barn': barn, 'p/kitchen': kitchen, 'p/pit': quarryPit, 'p/mine': mineShaft, 'p/headframe': headframe, 'p/lab': lab, 'p/depot': depot, 'p/pump': pump, 'p/solarrow': solarRow, 'p/person': () => person(0x2678dc), 'p/person2': () => person(0xe8823a), 'p/person3': () => person(0x4b9c8e), 'p/solar': solar,
};

const S1 = { s: 1 };
/** Liste des pièces d'un bâtiment selon son type, son niveau et son numéro (variantes stables). */
export function parts(b) {
  const v = b.id % 4; const look = lookOf(b.act ? b.ext || 1 : b.lvl); const up = look > 0; const P = [];
  const add = (m, x, z, o = S1) => P.push([look && (m === 'p/plot' || m === 'p/garden') ? `${m}${look}` : m, x, z, o]);
  switch (b.type) {
    case 'mairie': add('p/plot', 0, 0); add('p/hall', 0, -0.35); add('fan/fountain-round', 0, 1.12, { w: 0.95 }); add('p/plane', -1.25, 1.1, { s: 0.85 }); add('p/plane', 1.25, 1.1, { s: 0.85 }); break;
    case 'residence':
      add('p/garden', 0, 0);
      if (b.act >= 4) { add('p/tower', 0, 0); add('p/plane', -1.3, 1.25, { s: 0.7 }); add('p/plane', 1.35, 1.2, { s: 0.65 }); add('p/cypress', -1.5, -1.45, { s: 0.7 }); add('p/lavender', 0.2, 1.45, { s: 0.36 }); } else if (b.act === 3) { add('p/condo', -0.05, 0); add('p/olive', -1.35, 1.35, { s: 0.85 }); add('p/plane', 1.35, 1.35, { s: 0.65 }); add('p/lavender', -0.2, 1.4, { s: 0.36 }); } else if (b.act === 2) { add('p/flats', 0, -0.25); add('com/detail-parasol-a', -1.15, 1.25, { w: 0.75 }); add('p/plane', 1.2, 1.15, { s: 0.75 }); add('p/cypress', 1.5, -1.45, { s: 0.7 }); } else {
        add(`p/house${v}`, -0.72, -0.65); add(`p/house${(v + 1) % 4}`, 0.95, -0.4, { rot: -Math.PI / 2 }); add('p/cypress', -1.5, 0.5, { s: 0.7 }); add('p/olive', 1.2, 1.25, { s: 0.9 }); add('p/lavender', -0.95, 1.2, { s: 0.42 });
      } break;
    case 'marche': add('p/plot', 0, 0); add('fan/stall-red', -1.0, -0.8, { w: 1.15 }); add('fan/stall-green', 0.45, -0.9, { w: 1.15 }); add('com/detail-parasol-b', 1.35, 0.4, { w: 0.9 }); add('com/detail-parasol-a', -1.2, 0.8, { w: 0.85 }); add('p/plane', 0.15, 0.95, { s: 0.95 }); if (up) { add('fan/stall-red', 1.3, 1.35, { w: 0.9, rot: Math.PI }); add('fan/cart-high', -0.35, 1.4, { w: 0.8 }); } break;
    case 'ferme': add('p/garden', 0, 0); add('p/wheat', -0.75, 0, { y: 0.1 }); add('p/barn', 0.95, -0.95); add('p/silo', 1.3, 0.35, { s: 0.75 }); add('car/tractor', 0.75, 1.25, { w: 0.6, rot: 2.4 }); if (up) { add('p/silo', 0.55, 0.35, { s: 0.75 }); add('res/Textiles_Stack_Large', 1.45, 1.35, { w: 0.5 }); } break;
    case 'cuisine': add('p/plot', 0, 0); add('p/kitchen', 0, -0.35); add('com/detail-parasol-a', -1.15, 1.2, { w: 0.8 }); add('com/detail-parasol-b', 0.05, 1.3, { w: 0.8 }); add('car/van', 1.3, 1.0, { w: 0.62, rot: Math.PI }); if (up) { add('p/olive', 1.45, -1.4, { s: 0.8 }); add('fan/stall-green', 1.4, -0.2, { w: 0.75, rot: Math.PI / 2 }); } break;
    case 'carriere': add('p/plot', 0, 0); add('p/pit', 0, 0); add('car/tractor-shovel', 1.05, 0.9, { w: 0.7, rot: -2.2 }); add('res/Stone_Bricks_Stack_Large', 1.25, -1.15, { w: 0.85 }); if (up) { add('fac/crane', 0.55, -0.4, { h: 1.9 }); add('res/Stone_Chunks_Large', -1.2, 1.35, { w: 0.7 }); } break;
    case 'scierie': add('p/garden', 0, 0); add('ind/building-i@tuile', 0.55, -0.75, { w: 1.75 }); add('res/Wood_Log_Stack', -1.05, 1.05, { w: 1.1 }); add('nat/Tree_1_A_Color1', -1.25, -1.15, { h: 1.7 }); add('nat/Tree_2_A_Color1', -0.55, -0.35, { h: 1.2 }); add('car/truck-flat', 0.95, 1.1, { w: 0.62, rot: Math.PI / 2 }); if (up) { add('res/Wood_Planks_Stack_Large', 1.4, 0.2, { w: 0.7 }); add('res/Wood_Log_Stack', -0.05, 1.4, { w: 0.8 }); } break;
    case 'mine_fer': add('p/plot', 0, 0); add('p/mine', 0, 0); add('p/headframe', 1.05, -0.95); add('res/Iron_Nuggets', 1.1, 0.4, { w: 0.8 }); add('car/truck', 1.0, 1.3, { w: 0.6, rot: Math.PI / 2 }); if (up) { add('fac/hopper-high-round', 1.35, -0.2, { h: 1.2 }); add('ind/shipping-container-b', -1.3, 1.35, { w: 0.9 }); } break;
    case 'menuiserie': add('p/plot', 0, 0); add('ind/building-h@tuile', -0.15, -0.5, { w: 2.5 }); add('res/Wood_Planks_Stack_Large', -1.05, 1.15, { w: 1.0 }); add('res/Pallet_Wood_Covered_A', 0.15, 1.25, { w: 0.8 }); add('car/delivery', 1.3, 1.05, { w: 0.62, rot: Math.PI }); if (up) add('ind/water-tower', 1.35, -1.3, { h: 2.4 }); break;
    case 'cimenterie': add('p/plot', 0, 0); add('ind/building-c@bleu', -0.35, -0.5, { w: 2.3 }); add('p/silo', 1.25, -1.1); add('p/silo', 1.25, -0.1); add('res/Stone_Bricks_Stack_Large', -1.1, 1.2, { w: 0.85 }); add('car/garbage-truck', 0.55, 1.25, { w: 0.65, rot: Math.PI / 2 }); if (up) add('fac/hopper-high-square', -0.2, 1.3, { h: 1.2 }); break;
    case 'acierie': add('p/plot', 0, 0); add('ind/building-e@bleu', -0.25, -0.4, { w: 2.8 }); add('ind/chimney-medium', 1.4, -1.35, { h: 3.4 }); add('ind/chimney-medium', 1.4, -0.6, { h: 3.0 }); add('res/Iron_Bars_Stack_Large', -1.15, 1.35, { w: 0.85 }); add('car/truck-flat', 0.75, 1.35, { w: 0.62, rot: Math.PI / 2 }); if (up) add('ind/detail-tank-large', 1.4, 0.35, { h: 1.3 }); break;
    case 'atelier': add('p/plot', 0, 0); add('ind/building-m@orange', -0.2, -0.5, { w: 2.5 }); add('fac/robot-arm-a', 1.35, -0.1, { h: 1.5 }); add('fac/conveyor-long-sides', 0.1, 1.25, { w: 0.5, rot: Math.PI / 2 }); add('res/Parts_Pile_Large', -1.3, 1.25, { w: 0.65 }); if (up) add('ind/shipping-container-a', 1.35, 1.25, { w: 0.8 }); break;
    case 'pompe': add('p/plot', 0, 0); add('p/pump', 0, 0); add('ind/water-tower', 0.95, -1.05, { h: 2.7 }); add('p/cypress', -1.5, 1.35, { s: 0.7 }); if (up) add('ind/detail-tank-large', -1.0, 1.0, { h: 0.95 }); break;
    case 'centrale': add('p/plot', 0, 0); add('ind/building-n@orange', -0.45, -0.5, { w: 1.7 }); add('ind/chimney-large', 1.2, -1.05, { h: 2.3 }); add('ind/detail-tank-large', 1.25, 0.35, { h: 1.0 }); add('car/truck', -0.6, 1.4, { w: 0.6, rot: Math.PI / 2 }); if (up) add('ind/chimney-large', -1.35, 1.0, { h: 1.6 }); break;
    case 'solaire': add('p/garden', 0, 0); for (const [x, z] of [[-0.82, -1.1], [0.82, -1.1], [-0.82, 0], [0.82, 0]]) add('p/solarrow', x, z); add('p/olive', -1.35, 1.4, { s: 0.75 }); add('p/lavender', 0.65, 1.4, { s: 0.6 }); if (up) add('ind/detail-tank-large', 1.45, 1.4, { h: 0.7 }); break;
    case 'tri': add('p/plot', 0, 0); add('ind/building-k@sarcelle', -0.3, -0.55, { w: 2.4 }); add('car/garbage-truck', 0.9, 1.25, { w: 0.66, rot: Math.PI / 2 }); add('ind/shipping-container-a', -1.15, 1.15, { w: 0.9 }); add('fac/hopper-high-square', 1.4, -0.6, { h: 1.25 }); add('res/Pallet_Wood_Covered_A', -0.2, 1.35, { w: 0.6 }); if (up) add('ind/shipping-container-b', -1.15, 1.15, { w: 0.9, y: 0.56 }); break;
    case 'maintenance': add('p/plot', 0, 0); add('p/garage', 0, -0.2); add('p/tools', -1.3, 0.85); add('car/van', 0.45, 1.1, { w: 0.62 }); add('res/Parts_Pile_Large', 1.4, 0.45, { w: 0.6 }); add('fac/box-large', -0.75, 1.35, { w: 0.45 }); if (up) { add('fac/robot-arm-a', 1.4, 1.3, { h: 1.2 }); add('ind/detail-tank-large', -1.4, -1.4, { h: 1.1 }); } break;
    case 'parc': add('p/park', 0, 0); add('fan/fountain-round', 0, 0, { w: 1.1, y: 0.1 }); add('p/plane', -1.15, -1.1, { s: 1.05 }); add('p/plane', 1.2, 1.15, { s: 0.95 }); add('nat/Tree_2_A_Color1', 1.25, -1.2, { h: 1.6 }); add('p/olive', -1.35, 1.35, { s: 0.95 }); add('p/lavender', -0.8, 1.0, { s: 0.42 }); add('p/lavender', 0.85, -1.05, { s: 0.36 }); add('p/cypress', 1.55, -0.55, { s: 0.6 }); break;
    case 'labo': add('p/garden', 0, 0); add('p/lab', 0, -0.2); add('p/solar', -1.2, 1.25); add('p/solar', -0.75, 1.25, { s: 0.9 }); add('p/cypress', 1.45, 1.3, { s: 0.75 }); if (up) add('p/solar', 1.2, 0.95); break;
    case 'entrepot': add('p/plot', 0, 0); add('p/depot', 0, -0.25); add('ind/shipping-container-a', -1.1, 1.3, { w: 1.0 }); add('fac/box-large', 0.1, 1.3, { w: 0.55 }); add('car/truck', 1.2, 1.2, { w: 0.62, rot: Math.PI }); if (up) { add('ind/shipping-container-c', -1.1, 1.3, { w: 1.0, y: 0.62 }); } break;
    case 'clinique': add('p/plot', 0, 0); add('p/clinic', 0, -0.1); add('car/van', 1.2, 1.25, { w: 0.6, rot: Math.PI / 2 }); add('p/olive', -1.35, 1.25, { s: 0.8 }); if (up) add('p/solar', -0.3, 1.4); break;
    case 'ecole': add('p/garden', 0, 0); add('p/school', 0, 0); add('p/plane', -1.25, 1.15, { s: 0.85 }); add('com/detail-parasol-a', 1.1, 1.2, { w: 0.75 }); if (up) add('p/lavender', 0.1, 1.45, { s: 0.36 }); break;
    case 'ferme_fibres': add('p/garden', 0, 0); add('p/fibre', -0.6, 0, { y: 0.02 }); add('p/barn', 1.05, -0.95, { s: 0.85 }); add('car/tractor', 1.05, 1.15, { w: 0.6, rot: 2.6 }); if (up) add('res/Textiles_Stack_Large', 1.4, 0.15, { w: 0.55 }); break;
    case 'textile': add('p/plot', 0, 0); add('ind/building-h@tuile', -0.1, -0.5, { w: 2.6 }); add('res/Textiles_Stack_Large', -1.1, 1.2, { w: 0.9 }); add('res/Textiles_Stack_Large', 0.05, 1.3, { w: 0.7, rot: 1 }); add('car/delivery', 1.3, 1.1, { w: 0.62, rot: Math.PI }); if (up) add('ind/water-tower', 1.4, -1.35, { h: 2.1 }); break;
    case 'outillage': add('p/plot', 0, 0); add('ind/building-m@orange', -0.2, -0.55, { w: 2.5 }); add('p/tools', -1.2, 1.15, { s: 1.15 }); add('p/tools', -0.2, 1.3); add('res/Iron_Bars_Stack_Large', 1.25, 1.2, { w: 0.8 }); if (up) add('ind/chimney-medium', 1.4, -1.3, { h: 2.6 }); break;
    case 'mecanique': add('p/plot', 0, 0); add('ind/building-c@bleu', -0.3, -0.5, { w: 2.4 }); add('fac/robot-arm-a', 1.3, -0.4, { h: 1.6 }); add('fac/robot-arm-a', 1.35, 0.75, { h: 1.3, rot: 2 }); add('res/Parts_Pile_Large', -1.1, 1.2, { w: 0.85 }); add('fac/conveyor-long-sides', 0.15, 1.3, { w: 0.5, rot: Math.PI / 2 }); if (up) add('fac/crane', -1.35, -0.2, { h: 1.8 }); break;
    case 'sabliere': add('p/plot', 0, 0); add('p/sand', 0, 0); add('p/belt', 1.15, -0.7); add('car/tractor-shovel', 0.55, 1.3, { w: 0.7, rot: -2 }); if (up) add('fac/hopper-high-round', -1.35, -1.3, { h: 1.3 }); break;
    case 'mine_cuivre': add('p/plot', 0, 0); add('p/minecu', 0, 0); add('p/headframe', 1.05, -0.95); add('car/truck', 0.55, 1.4, { w: 0.6, rot: Math.PI / 2 }); if (up) add('fac/hopper-high-round', 1.45, -0.1, { h: 1.2 }); break;
    case 'mine_charbon': add('p/plot', 0, 0); add('p/minech', 0, 0); add('p/headframe', 1.05, -0.95); add('car/truck', 0.55, 1.4, { w: 0.6, rot: Math.PI / 2 }); if (up) add('fac/hopper-high-square', 1.45, -0.1, { h: 1.2 }); break;
    case 'verrerie': add('p/plot', 0, 0); add('p/glass', 0, 0); add('p/silo', 1.35, -1.3, { s: 0.8 }); add('car/delivery', 0.9, 1.25, { w: 0.62, rot: Math.PI / 2 }); if (up) add('p/silo', -1.4, 1.2, { s: 0.7 }); break;
    case 'electronique': add('p/plot', 0, 0); add('p/clean', 0, -0.05); add('car/van', 1.2, 1.3, { w: 0.6, rot: Math.PI / 2 }); add('p/olive', -1.4, 1.35, { s: 0.75 }); if (up) add('p/solar', -0.3, 1.35); break;
    case 'fonderie': add('p/plot', 0, 0); add('ind/building-e@bleu', -0.25, -0.4, { w: 2.7 }); add('ind/chimney-large', 1.35, -1.2, { h: 3.0 }); add('ind/detail-tank-large', 1.35, 0.1, { h: 1.2 }); add('ind/shipping-container-b', -1.0, 1.35, { w: 0.9 }); if (up) add('ind/chimney-large', 1.4, 1.2, { h: 2.0 }); break;
    case 'institut': add('p/garden', 0, 0); add('p/dome', 0, 0); add('p/cypress', -1.5, 1.45, { s: 0.75 }); add('p/cypress', 1.5, 1.45, { s: 0.75 }); add('p/solar', -1.4, -1.35); if (up) add('p/solar', 1.4, -1.35); break;
    default: { add('p/plot', 0, 0); const d = BUILDINGS[b.type]; const r = b.type.slice(2); if (d?.land || d?.partner) { add(`p/w_${d.land || d.partner}`, 0, 0); add(`p/s_${r}`, -0.7, 1.2, { s: 0.85 }); if (up) add('fac/crane', 0.75, 0.9, { h: 1.7 }); } }
  }
  return P;
}
/** Sommets d'où s'échappe de la fumée quand le bâtiment travaille. */
export const SMOKE = { centrale: [[1.2, 2.35, -1.05]], acierie: [[1.35, 3.4, -1.3], [1.35, 3.0, -0.55]], cuisine: [[0.5, 2.5, -1.05]], cimenterie: [[1.25, 2.1, -1.1]], fonderie: [[1.35, 3.0, -1.2]], verrerie: [[-0.85, 2.6, -0.5]] };
