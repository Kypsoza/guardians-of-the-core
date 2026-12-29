// Composition de chaque bâtiment : pièces du paquet de modèles et pièces provençales faites sur mesure.
// Une pièce : [modèle, x, z, { w: largeur, h: hauteur, s: échelle, rot, y, sq: étirement }].
import { LODES } from './lodes.js';
import { Shape } from './geo.js';
import { lookOf, BUILDINGS } from '../core/data.js';
import { MODELS, transportParts } from './traffic.js';
import { LEISURE, leisureParts } from './leisure.js';
import { PLOTS7, fullParts, fullSmoke } from './plots.js';
import { CUP_LATE, GIFT_LATE } from './own2.js';
import { OWN_LATE, ownParts, ownSmoke } from './own.js';
import { SHOPS, BLOCKS, COZY, shopParts, towerParts } from './own3.js';


const WALL = [0xf3d69d, 0xeec28c, 0xf7e6c4, 0xf0b98d]; const TILE = [0xd8663a, 0xc95a33, 0xe07a45]; let BLUE = 0x2f74c8; let PITCH = 1; let EAVE = 0.14; let PLAIN = [0xf8f5ec, 0xd5dde4, 0x2678dc];
/** Construit une forme avec les couleurs et les toits d'un autre pays, puis remet celles de la Provence. */
export function withPalette(s, make) { const was = [[...WALL], [...TILE], BLUE, PITCH, EAVE, PLAIN]; WALL.splice(0, 4, ...s.wall); TILE.splice(0, 3, ...s.tile); BLUE = s.blue; PITCH = s.pitch; EAVE = s.eave; PLAIN = [s.wall[0], s.tile[2], s.tile[0]]; try { return make(); } finally { WALL.splice(0, 4, ...was[0]); TILE.splice(0, 3, ...was[1]); [, , BLUE, PITCH, EAVE, PLAIN] = was; } }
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
  g.box(0, 0, 0, w, h, d, WALL[v % 4], 0.03); openings(g, 0, 0, w, d, 0.06, floors, 2, v % 3 === 1 ? 0x4b9c8e : BLUE); g.gable(0, h, 0, w, d, 0.5 * PITCH, TILE[v % 3], EAVE, WALL[v % 4]);
  g.box(0.42, h + 0.2, -0.22, 0.2, 0.5, 0.2, 0xe9cfa4).box(0.42, h + 0.7, -0.22, 0.26, 0.06, 0.26, TILE[0]);
  return g;
}
function flats(n = 3) { // techniciens : petit immeuble avec boutique, de 2 à 5 étages
  const g = new Shape(); const h = 0.17 + n * 0.86;
  g.box(-0.35, 0, -0.2, 2.1, h, 1.7, WALL[2], 0.04); openings(g, -0.35, -0.2, 2.1, 1.7, 0.1, n, 3); g.hip(-0.35, h, -0.2, 2.1, 1.7, 0.62 * PITCH, TILE[0], EAVE);
  for (let f = 1; f < n; f += 1) g.box(-0.35, f * 0.86, -0.2, 2.16, 0.07, 1.76, 0xfff3d8);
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
/** Sapin de montagne : trois étages d'aiguilles, un peu de neige à la pointe. */
const fir = () => new Shape().cyl(0, 0, 0, 0.09, 0.07, 0.35, wood, 6).cyl(0, 0.25, 0, 0.62, 0.16, 0.75, 0x2c6650, 8).cyl(0, 0.75, 0, 0.5, 0.1, 0.7, 0x347358, 8).cyl(0, 1.2, 0, 0.36, 0, 0.75, 0x3f8263, 8).cyl(0, 1.66, 0, 0.15, 0, 0.32, 0xf4f8fa, 8);
const cypress = () => new Shape().cyl(0, 0, 0, 0.07, 0.06, 0.25, wood, 6).cyl(0, 0.18, 0, 0.2, 0.3, 0.45, 0x2f6b3c, 8, false).cyl(0, 0.63, 0, 0.3, 0, 1.75, 0x37784a, 8);
const plane = () => new Shape().cyl(0, 0, 0, 0.13, 0.09, 1.1, 0xb99b78, 7).ball(0, 1.6, 0, 0.72, 0x86b944, 0.52).ball(0.4, 1.4, 0.24, 0.46, 0x78ab3a, 0.36).ball(-0.36, 1.45, -0.22, 0.48, 0x92c553, 0.38);
/** Pin parasol : un tronc nu et une ombrelle, sur les pentes des massifs. */
const pine = () => new Shape().cyl(0, 0, 0, 0.12, 0.07, 1.25, 0x9c7656, 6).ball(0, 1.5, 0, 0.72, 0x5f8f4a, 0.3, 8).ball(0.36, 1.38, 0.2, 0.42, 0x537f42, 0.2, 7).ball(-0.34, 1.42, -0.16, 0.44, 0x6b9b53, 0.22, 7);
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
function vault() { // dépôt sécurisé : bloc de béton, portes jaunes et noires, deux cuves
  const g = new Shape(); g.box(-0.35, 0, -0.45, 2.3, 1.15, 1.7, 0xd5dbe2, 0.12).box(-0.35, 1.15, -0.45, 2.4, 0.14, 1.8, 0x8c97a8, 0.05).box(-0.35, 0, 0.42, 1.1, 0.9, 0.08, 0x3b4a63); for (let i = 0; i < 5; i += 1) g.box(-0.79 + i * 0.22, 0.9, 0.44, 0.22, 0.16, 0.08, i % 2 ? 0x24324c : 0xffc21f);
  for (const z of [-0.95, 0.05]) g.cyl(1.3, 0, z, 0.4, 0.4, 1.0, 0xffc21f, 14).ball(1.3, 1.0, z, 0.4, 0xffd75a, 0.24, 10).cyl(1.3, 0.45, z, 0.415, 0.415, 0.14, 0x24324c, 14, false); return g;
}
function museum() { // musée d'ITER : socle, colonnes, anneau de tokamak au-dessus de l'entrée
  const g = new Shape(); g.box(0, 0, -0.3, 3.0, 0.16, 2.1, 0xe9e2d2, 0.04).box(0, 0.16, -0.55, 2.6, 1.35, 1.4, 0xf7f1e3, 0.04).box(0, 1.51, -0.55, 2.76, 0.14, 1.56, 0xd9cdb5, 0.03); for (let i = 0; i < 6; i += 1) g.cyl(-1.15 + i * 0.46, 0.16, 0.42, 0.09, 0.08, 1.2, 0xffffff, 10); g.box(0, 1.36, 0.42, 2.6, 0.18, 0.36, 0xf7f1e3, 0.03);
  g.box(-1.0, 0.45, 0.16, 0.34, 0.75, 0.03, 0x3d8fd0).box(1.0, 0.45, 0.16, 0.34, 0.75, 0.03, 0x3d8fd0).box(0, 0.16, 0.17, 0.52, 0.95, 0.04, 0x243b5e); g.cyl(0, 1.65, -0.5, 0.75, 0.75, 0.3, 0xffb61b, 20).cyl(0, 1.96, -0.5, 0.5, 0.5, 0.02, 0xe06ac8, 18).cyl(0, 1.65, -0.5, 0.24, 0.24, 0.55, 0x3a5a8c, 12); for (let i = 0; i < 8; i += 1) { const a = i * 0.785; g.box(Math.cos(a) * 0.75, 1.62, -0.5 + Math.sin(a) * 0.75, 0.14, 0.42, 0.14, 0x8fa3bd); }
  for (const x of [-1.3, 1.3]) { g.cyl(x, 0, 0.95, 0.025, 0.025, 1.7, 0xdddddd, 5); g.box(x + 0.2, 1.3, 0.95, 0.36, 0.3, 0.02, x < 0 ? 0xffb61b : 0x2aa58c); } return g;
}
function firehouse() { // caserne : trois portes rouges et la tour à tuyaux
  const g = new Shape(); g.box(-0.35, 0, -0.45, 2.3, 1.25, 1.7, WALL[1], 0.03).box(-0.35, 1.25, -0.45, 2.42, 0.16, 1.82, 0xc8321f, 0.03); for (let i = 0; i < 3; i += 1) { const x = -1.08 + i * 0.73; g.box(x, 0, 0.41, 0.58, 0.88, 0.05, 0xd8392b); for (const y of [0.22, 0.44, 0.66]) g.box(x, y, 0.44, 0.5, 0.03, 0.03, 0xffffff); }
  g.box(1.15, 0, -0.75, 0.75, 2.9, 0.75, 0xe9d3b0, 0.03).hip(1.15, 2.9, -0.75, 0.75, 0.75, 0.42, TILE[0], 0.08); for (const y of [0.7, 1.4, 2.1]) g.box(1.15, y, -0.36, 0.26, 0.36, 0.03, 0x3d8fd0); g.box(-0.35, 1.0, 0.43, 0.9, 0.16, 0.04, 0xffffff); return g;
}
const firetruck = () => new Shape().box(-0.12, 0.12, 0, 0.85, 0.36, 0.36, 0xd8392b, 0.03).box(0.44, 0.12, 0, 0.28, 0.44, 0.36, 0xe8503f, 0.04).box(0.5, 0.34, 0, 0.18, 0.16, 0.38, 0x9fd6f0).box(-0.12, 0.5, 0, 0.8, 0.05, 0.14, 0xe9eef4).box(-0.12, 0.24, 0, 0.86, 0.06, 0.38, 0xffffff).box(0.42, 0.56, 0, 0.1, 0.06, 0.24, 0x3b8fe0).box(-0.36, 0, 0, 0.18, 0.2, 0.4, 0x24324c).box(0.34, 0, 0, 0.18, 0.2, 0.4, 0x24324c);
function qlab() { // ordinateur quantique : salle vitrée, cryostat doré suspendu
  const g = new Shape(); g.box(0, 0, -0.35, 2.9, 0.95, 1.9, 0xf4f8fb, 0.08).box(0, 0.3, -0.35, 2.94, 0.36, 1.94, 0x5b3f9b); g.box(-1.0, 0.95, -0.7, 0.7, 0.45, 0.9, 0xdfe7ee, 0.05); for (const [x, z] of [[-0.35, -1.0], [0.95, -1.0], [-0.35, 0.3], [0.95, 0.3]]) g.box(x, 0.95, z, 0.09, 1.75, 0.09, 0x8fa3bd); g.box(0.3, 2.66, -0.35, 1.55, 0.13, 1.55, 0x5b3f9b, 0.04);
  for (const [y, r] of [[2.4, 0.52], [2.06, 0.44], [1.74, 0.35], [1.44, 0.26]]) g.cyl(0.3, y, -0.35, r, r, 0.07, 0xffc638, 18); for (let i = 0; i < 6; i += 1) { const a = i * 1.047; g.cyl(0.3 + Math.cos(a) * 0.22, 1.45, -0.35 + Math.sin(a) * 0.22, 0.025, 0.025, 1.2, 0xe89a2c, 5); } g.cyl(0.3, 1.08, -0.35, 0.16, 0.16, 0.38, 0xd9822b, 14); g.box(0, 0, 0.62, 0.6, 0.7, 0.05, 0x243b5e); return g;
}
function tradeHouse() { // comptoir : halle ouverte à auvent rayé et enseigne à pièce
  const g = new Shape(); g.box(-0.2, 0, -0.55, 2.4, 1.25, 1.4, WALL[1], 0.03); openings(g, -0.2, -0.55, 2.4, 1.4, 0.06, 1, 3); g.hip(-0.2, 1.25, -0.55, 2.4, 1.4, 0.55, TILE[0]); for (let i = 0; i < 6; i += 1) { const x = -1.4 + i * 0.4; g.quad([x, 0.72, 0.75], [x + 0.4, 0.72, 0.75], [x + 0.4, 1.02, 0.15], [x, 1.02, 0.15], i % 2 ? 0xffffff : 0xffb61b); }
  g.box(1.35, 0, 0.7, 0.1, 1.7, 0.1, wood).cyl(1.35, 1.7, 0.7, 0.3, 0.3, 0.1, 0xffc21f, 16); return g;
}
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
function condo(n = 4) { // ingénieurs : immeuble moderne à terrasses, de 2 à 5 étages
  const g = new Shape(); for (let f = 0; f < n; f += 1) { const w = 2.5 - f * 0.28; const z = -0.35 - f * 0.1; g.box(-0.1, f * 0.82, z, w, 0.74, 1.7 - f * 0.12, PLAIN[0], 0.03).box(-0.1, f * 0.82 + 0.74, z + 0.06, w + 0.12, 0.08, 1.86 - f * 0.12, PLAIN[1]); for (let i = 0; i < 4 - (f > 2 ? 1 : 0); i += 1) g.box(-0.1 + (i - (f > 2 ? 1 : 1.5)) * 0.52, f * 0.82 + 0.16, z + 0.86 - f * 0.06, 0.36, 0.46, 0.04, 0x5aa9d8); g.box(-0.1 - w / 2 + 0.2, f * 0.82 + 0.82, z + 0.72, 0.3, 0.16, 0.2, 0x6fae48, 0.03); }
  g.box(1.25, 0, 0.35, 0.8, 1.6, 0.9, PLAIN[2], 0.04).box(1.25, 1.6, 0.35, 0.88, 0.08, 0.98, 0xf4f6f8); return g;
}
function tower(n = 6) { // scientifiques : tour vitrée au toit planté, de 3 à 9 étages
  const g = new Shape(); g.cyl(0, 0, -0.3, 1.25, 1.25, 0.5, 0xf4f6f8, 22); const y = (n - 6) * 0.62; for (let f = 0; f < n; f += 1) g.cyl(0, 0.5 + f * 0.62, -0.3, 1.02, 1.02, 0.5, f % 2 ? 0x7cc4e6 : 0x64b2da, 22, false).cyl(0, 1.0 + f * 0.62, -0.3, 1.12, 1.12, 0.12, PLAIN[0], 22);
  g.cyl(0, y + 4.24, -0.3, 1.0, 0.9, 0.16, 0x7dbb4c, 18).ball(0.3, y + 4.55, -0.1, 0.3, 0x5f9f3a, 0.26, 7).ball(-0.35, y + 4.5, -0.5, 0.26, 0x86b944, 0.22, 7).cyl(-0.1, y + 4.3, -0.4, 0.03, 0.02, 1.1, 0xc4ced8, 5).ball(-0.1, y + 5.45, -0.4, 0.07, 0xff7d3a, 0.07, 6); return g;
}
function clinic() { const g = new Shape(); g.box(0, 0, -0.45, 2.8, 1.5, 1.6, 0xfafcfd, 0.04).box(0, 1.5, -0.45, 2.92, 0.1, 1.72, 0x34a58c, 0.03).box(0, 0.62, -0.45, 2.84, 0.32, 1.64, 0x8fd0e8).box(0, 0, 0.5, 1.1, 0.9, 0.5, 0xe8f3f1, 0.03).box(0, 0.9, 0.5, 1.24, 0.08, 0.62, 0x34a58c); g.box(0, 1.6, -0.1, 0.9, 0.9, 0.14, 0xfafcfd, 0.03).box(0, 1.92, -0.01, 0.6, 0.2, 0.04, 0x2fa56f).box(0, 1.72, -0.01, 0.2, 0.6, 0.04, 0x2fa56f); return g; }
function school() { const g = new Shape(); g.box(0, 0, -0.55, 3.0, 1.6, 1.4, 0xf6d9a6, 0.03); openings(g, 0, -0.55, 3.0, 1.4, 0.08, 2, 5, 0x3f9d8f); g.gable(0, 1.65, -0.55, 3.0, 1.4, 0.55, TILE[0], 0.14, 0xf6d9a6); g.box(0, 1.6, 0.08, 0.9, 1.0, 0.5, 0xfff3d8, 0.03).hip(0, 2.6, 0.08, 0.9, 0.5, 0.4, TILE[0], 0.08).box(0, 2.0, 0.35, 0.4, 0.4, 0.03, 0xffffff).box(0, 2.19, 0.38, 0.04, 0.17, 0.02, 0x243b5e).box(0.05, 2.18, 0.38, 0.12, 0.04, 0.02, 0x243b5e); return g; }
function fibre() { const g = new Shape(); for (let i = 0; i < 5; i += 1) { g.box(0, 0, -1.3 + i * 0.62, 2.0, 0.16, 0.3, 0x5f8f43, 0.05); for (let k = 0; k < 6; k += 1) g.ball(-0.84 + k * 0.34, 0.27, -1.3 + i * 0.62, 0.13, 0xfffdf5, 0.11, 6); } return g; }
function pileShape(hex, light) { const g = new Shape(); g.cyl(-0.5, 0, -0.6, 1.2, 0.12, 1.35, hex, 14).cyl(0.65, 0, 0.35, 0.8, 0.08, 0.85, light, 12).cyl(-1.0, 0, 0.75, 0.55, 0.06, 0.55, light, 10); return g; }
function belt() { const g = new Shape(); for (let i = 0; i < 6; i += 1) g.box(0, 0.1 + i * 0.26, -0.75 + i * 0.3, 0.34, 0.07, 0.34, i % 2 ? 0x3b4a63 : 0x4b5c78); g.box(-0.2, 0, 0.55, 0.07, 1.4, 0.07, 0xffb61b).box(0.2, 0, 0.55, 0.07, 1.4, 0.07, 0xffb61b).box(0, 1.45, 0.78, 0.44, 0.3, 0.44, 0xffb61b, 0.03); return g; }
function cleanroom() { const g = new Shape(); g.box(0, 0, -0.45, 3.0, 1.25, 1.8, 0xf7fafc, 0.08).box(0, 0.5, -0.45, 3.04, 0.26, 1.84, 0x2f6bd8).box(-0.7, 1.25, -0.5, 1.2, 0.45, 1.2, 0xe2ecf3, 0.05).box(0.8, 1.25, -0.6, 0.9, 0.22, 0.9, 0xc3ced9, 0.04); for (let i = 0; i < 4; i += 1) g.box(-1.05 + i * 0.24, 1.7, -0.5, 0.1, 0.12, 0.9, 0x9fb4c8); g.box(0.9, 0, 0.5, 0.6, 0.8, 0.1, 0x243b5e).box(-0.6, 0.82, 0.48, 0.5, 0.3, 0.04, 0x35c08a); return g; }
function bigDome() { const g = new Shape(); g.cyl(0, 0, -0.2, 1.5, 1.5, 0.95, 0xf4f8fb, 26).cyl(0, 0.4, -0.2, 1.53, 1.53, 0.28, 0x8a63d2, 26, false); for (let i = 0; i < 6; i += 1) { const a0 = i * 0.262; const a1 = (i + 1) * 0.262; g.cyl(0, 0.95 + Math.sin(a0) * 1.35, -0.2, Math.cos(a0) * 1.35, Math.cos(a1) * 1.35, (Math.sin(a1) - Math.sin(a0)) * 1.35, i % 2 ? 0xd9e6f0 : 0xf7fafc, 24); } g.box(0.35, 1.7, 0.45, 0.4, 0.3, 0.9, 0x33415c, 0.03).box(0, 0, 1.3, 0.7, 0.7, 0.3, 0x243b5e); return g; }
export const FLAG = { inde: [0xff9933, 0xffffff, 0x138808], russie: [0xffffff, 0x0039a6, 0xd52b1e], coree: [0xffffff, 0xcd2e3a, 0x0047a0], japon: [0xffffff, 0xbc002d, 0xffffff], usa: [0x3c3b6e, 0xffffff, 0xb22234], chine: [0xde2910, 0xffde00, 0xde2910], allemagne: [0x222222, 0xdd0000, 0xffce00] };
/** Pièce d'ITER en taille d'exposition, posée devant l'usine qui la fabrique. */
export function sample(r) {
  const g = new Shape(); const steel = 0xb9c6d2; if (r === 'bobine') { g.add(coil(0xd98a3d), -0.2, 0.75, 0, 0, 0.55); return g; }
  if (r === 'secteur') return g.torus(0.55, 0.9, 0.45, steel, 8, 10, 0.9, 2.2, 1.15); if (r === 'paroi') return g.ring(0, 1.0, 1.12, 1.0, 0xc9d3dc, 8, 0.9, 2.2).ring(0.45, 1.12, 1.2, 0.1, 0x8c97a8, 8, 0.9, 2.2);
  if (r === 'solenoide') { for (let i = 0; i < 3; i += 1) g.cyl(0, i * 0.36, 0, 0.42, 0.42, 0.32, i % 2 ? 0xffb61b : 0x2678dc, 18); return g; } if (r === 'conducteur') return g.torus(0.18, 0.5, 0.13, 0xd98a3d, 20, 8).torus(0.42, 0.5, 0.13, 0xe7a35a, 20, 8);
  if (r === 'ecran') { for (let i = 0; i < 4; i += 1) for (let j = 0; j < 2; j += 1) g.box(-0.5 + i * 0.34, j * 0.42, 0, 0.3, 0.38, 0.22, (i + j) % 2 ? 0x8fa7bd : 0xb9c6d2, 0.03); return g; } if (r === 'alim') { for (let i = 0; i < 3; i += 1) g.box(-0.45 + i * 0.44, 0, 0, 0.38, 0.95, 0.4, 0xf4f6f8, 0.03).box(-0.45 + i * 0.44, 0.6, 0.21, 0.24, 0.18, 0.02, 0x35c08a); return g; }
  if (r === 'module') return g.cyl(0, 0, 0, 0.6, 0.6, 0.2, 0x33415c, 18).torus(0.5, 0.42, 0.2, 0xb9c6d2, 18, 8).ring(0.44, 0.6, 0.66, 0.12, 0xff7de0, 20).cyl(0, 0.72, 0, 0.3, 0.2, 0.2, 0xffb61b, 14);
  g.box(0, 0, 0, 1.2, 0.18, 0.5, 0x3b4a63, 0.03); for (let i = 0; i < 6; i += 1) g.box(-0.48 + i * 0.19, 0.18, 0, 0.14, 0.42, 0.42, i % 2 ? 0x6b7b90 : 0x8fa7bd, 0.02); return g;
}
/** Bobine en D, plan radial : la jambe droite est tournée vers le centre. */
export function coil(hex) { const g = new Shape(); const pts = [[1.0, -1.35], [1.0, 1.35], [1.45, 1.72], [2.05, 1.6], [2.62, 1.05], [2.85, 0], [2.62, -1.05], [2.05, -1.6], [1.45, -1.72]]; for (let i = 0; i < pts.length; i += 1) { const [a, b] = pts[i]; const [c, d] = pts[(i + 1) % pts.length]; const l = Math.hypot(c - a, d - b) + 0.12; const o = new Shape().box(0, -l / 2, 0, 0.26, l, 0.24, hex, 0.03); const w = Math.atan2(c - a, d - b); const cs = Math.cos(w); const sn = Math.sin(w); for (let k = 0; k < o.p.length; k += 3) { const x = o.p[k]; const y = o.p[k + 1]; o.p[k] = x * cs + y * sn; o.p[k + 1] = -x * sn + y * cs; const nx = o.n[k]; const ny = o.n[k + 1]; o.n[k] = nx * cs + ny * sn; o.n[k + 1] = -nx * sn + ny * cs; } g.add(o, (a + c) / 2 - 1.9, (b + d) / 2, 0); } return g; }
// --- Centrale à fusion, atelier des modules et monuments
function fusionPlant() { const g = new Shape(); g.cyl(-0.2, 0, -0.3, 1.35, 1.35, 1.0, 0xf4f8fb, 26).cyl(-0.2, 0.35, -0.3, 1.38, 1.38, 0.2, 0xff7de0, 26, false).ball(-0.2, 1.0, -0.3, 1.3, 0xdfe9f1, 1.0, 20).cyl(-0.2, 1.9, -0.3, 0.4, 0.3, 0.3, 0xffb61b, 16); for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; g.box(-0.2 + Math.cos(a) * 1.42, 0, -0.3 + Math.sin(a) * 1.42, 0.2, 1.1, 0.2, 0x2678dc, 0.03); } g.box(1.35, 0, 0.9, 0.7, 0.8, 1.2, 0x33415c, 0.04).cyl(1.35, 0.8, 0.6, 0.06, 0.06, 0.7, 0xc3ced9, 6).cyl(1.35, 0.8, 1.1, 0.06, 0.06, 0.7, 0xc3ced9, 6); return g; }
function moduleHall() { const g = new Shape(); g.box(0, 0, -0.5, 3.2, 1.5, 1.8, 0xf4f8fb, 0.05).box(0, 0.4, -0.5, 3.24, 0.22, 1.84, 0xff7de0); for (let i = 0; i < 4; i += 1) { const x = -1.2 + i * 0.8; g.quad([x - 0.4, 1.5, 0.4], [x + 0.4, 1.5, 0.4], [x + 0.4, 1.95, -0.1], [x - 0.4, 1.95, -0.1], 0x7cc4e6).box(x, 1.5, -0.7, 0.78, 0.44, 1.1, 0xdfe9f1); } g.box(0, 0, 0.42, 1.0, 1.0, 0.06, 0x24324c); return g; }
const LAND_MARKS = {
  france() { // tour Eiffel
    const g = new Shape(); const iron = 0x9a6b45; const leg = (y0, y1, r0, r1, w) => { for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let i = 0; i < 5; i += 1) { const k = i / 5; const r = r0 + (r1 - r0) * k; g.box(a * r, y0 + (y1 - y0) * k, b * r, w * (1 - k * 0.3), (y1 - y0) / 5 + 0.02, w * (1 - k * 0.3), iron); } };
    leg(0, 1.2, 1.0, 0.62, 0.34); g.box(0, 1.2, 0, 1.6, 0.14, 1.6, 0xb8855a, 0.03); leg(1.34, 2.3, 0.52, 0.34, 0.24); g.box(0, 2.3, 0, 0.95, 0.12, 0.95, 0xb8855a, 0.03).cyl(0, 2.42, 0, 0.32, 0.09, 2.2, iron, 4).cyl(0, 4.62, 0, 0.16, 0.16, 0.12, 0xb8855a, 8).cyl(0, 4.74, 0, 0.03, 0.02, 0.5, iron, 5); for (const [x, z, w, d] of [[0, 0.8, 1.2, 0.08], [0, -0.8, 1.2, 0.08], [0.8, 0, 0.08, 1.2], [-0.8, 0, 0.08, 1.2]]) g.box(x, 0.86, z, w, 0.12, d, iron); return g;
  },
  inde() { const g = new Shape(); const w = 0xfbf8f2; g.box(0, 0, 0, 3.0, 0.26, 3.0, 0xf1e7d8, 0.05).box(0, 0.26, 0, 1.7, 1.15, 1.7, w, 0.16).cyl(0, 1.41, 0, 0.5, 0.5, 0.25, w, 18).ball(0, 1.95, 0, 0.62, w, 0.62, 16).cyl(0, 2.5, 0, 0.12, 0, 0.5, 0xffb61b, 8); for (const s of [-1, 1]) { g.box(0, 0.26, s * 0.87, 0.5, 0.85, 0.06, 0xcfc4b0).box(s * 0.87, 0.26, 0, 0.06, 0.85, 0.5, 0xcfc4b0); for (const q of [-1, 1]) g.cyl(s * 1.3, 0.26, q * 1.3, 0.13, 0.1, 1.7, w, 10).ball(s * 1.3, 2.05, q * 1.3, 0.16, w, 0.17, 9).ball(s * 0.55, 1.55, q * 0.55, 0.2, w, 0.22, 9); } return g; },
  russie() { const g = new Shape(); g.box(0, 0, 0, 2.2, 0.8, 2.2, 0xc94f3a, 0.05).box(0, 0.8, 0, 2.26, 0.08, 2.26, 0xffffff).cyl(0, 0.88, 0, 0.42, 0.36, 1.5, 0xc94f3a, 8).cyl(0, 2.38, 0, 0.42, 0.05, 1.1, 0xf4e3c2, 8).ball(0, 3.5, 0, 0.2, 0xffb61b, 0.22, 9); [[0.72, 0.72, 0x2678dc], [-0.72, 0.72, 0x35a58f], [0.72, -0.72, 0xd83a3a], [-0.72, -0.72, 0xffb61b]].forEach(([x, z, c], i) => { const h = 1.0 + (i % 2) * 0.35; g.cyl(x, 0.88, z, 0.26, 0.24, h, 0xe07a5a, 8).cyl(x, 0.88 + h, z, 0.3, 0.3, 0.08, 0xffffff, 10).ball(x, 1.24 + h, z, 0.34, c, 0.36, 12).cyl(x, 1.55 + h, z, 0.09, 0, 0.36, 0xffb61b, 6); }); return g; },
  coree() { const g = new Shape(); g.box(0, 0, 0, 3.0, 0.4, 2.0, 0xd9d2c2, 0.04).box(0, 0.4, 0, 2.3, 0.8, 1.2, 0x9c3b2c, 0.02); for (let i = 0; i < 5; i += 1) g.cyl(-1.1 + i * 0.55, 0.4, 0.72, 0.08, 0.08, 0.8, 0x3f8f77, 8); g.box(0, 1.2, 0, 2.7, 0.12, 1.7, 0x3f8f77).hip(0, 1.32, 0, 3.0, 2.0, 0.6, 0x4b5563, 0.18).box(0, 1.7, 0, 1.6, 0.5, 0.8, 0x9c3b2c).box(0, 2.2, 0, 1.9, 0.1, 1.1, 0x3f8f77).hip(0, 2.3, 0, 2.1, 1.3, 0.55, 0x4b5563, 0.18); return g; },
  japon() { const g = new Shape(); g.box(0, 0, 0, 1.9, 0.25, 1.9, 0xd9d2c2, 0.04); for (let i = 0; i < 5; i += 1) { const w = 1.35 - i * 0.16; const y = 0.25 + i * 0.78; g.box(0, y, 0, w, 0.52, w, i % 2 ? 0xf7efe0 : 0xb8402f, 0.02).hip(0, y + 0.52, 0, w + 0.35, w + 0.35, 0.3, 0x4b5563, 0.16); } g.cyl(0, 4.4, 0, 0.05, 0.02, 1.0, 0xffb61b, 6); return g; },
  usa() { const g = new Shape(); const c = 0x6fb59f; g.box(0, 0, 0, 1.8, 0.4, 1.8, 0xd9cdb4, 0.06).box(0, 0.4, 0, 1.0, 1.1, 1.0, 0xe9dfc9, 0.08).cyl(0, 1.5, 0, 0.42, 0.26, 1.5, c, 12).cyl(0, 2.9, 0, 0.3, 0.2, 0.3, c, 10).ball(0, 3.36, 0, 0.2, c, 0.22, 10); for (let i = 0; i < 7; i += 1) { const a = -1.2 + i * 0.4; g.box(Math.sin(a) * 0.28, 3.44 + Math.cos(a) * 0.22, 0, 0.05, 0.2, 0.05, c); } g.box(0.42, 2.9, 0, 0.16, 0.9, 0.16, c).cyl(0.42, 3.8, 0, 0.08, 0.14, 0.2, 0xffb61b, 8).ball(0.42, 4.1, 0, 0.13, 0xff9d2f, 0.17, 8).box(-0.3, 2.3, 0.22, 0.3, 0.5, 0.1, c); return g; },
  chine() { const g = new Shape(); for (let i = 0; i < 3; i += 1) g.cyl(0, i * 0.2, 0, 1.6 - i * 0.22, 1.6 - i * 0.22, 0.2, 0xf4efe4, 30); for (let i = 0; i < 3; i += 1) { const r = 0.95 - i * 0.2; const y = 0.6 + i * 0.78; g.cyl(0, y, 0, r, r, 0.45, 0xb8402f, 24).cyl(0, y + 0.45, 0, r + 0.02, r + 0.02, 0.08, 0x3f8f77, 24).cyl(0, y + 0.53, 0, r + 0.32, r - 0.16, 0.3, 0x2456b8, 24); } g.cyl(0, 2.95, 0, 0.4, 0.06, 0.4, 0x2456b8, 18).ball(0, 3.42, 0, 0.12, 0xffb61b, 0.15, 8); return g; },
  allemagne() { const g = new Shape(); const s = 0xe6d3a8; g.box(0, 0, 0, 3.2, 0.14, 1.3, 0xcdbd96); for (let i = 0; i < 6; i += 1) for (const z of [-0.4, 0.4]) g.cyl(-1.3 + i * 0.52, 0.14, z, 0.13, 0.11, 1.45, s, 10); g.box(0, 1.59, 0, 3.0, 0.4, 1.15, s, 0.03).box(0, 1.99, 0, 1.9, 0.26, 0.95, s, 0.03).box(0, 2.25, 0, 0.7, 0.16, 0.5, 0x5f9f8a); for (let i = 0; i < 4; i += 1) g.box(-0.45 + i * 0.3, 2.25, 0.3, 0.13, 0.36, 0.4, 0x5f9f8a, 0.03); g.cyl(0, 2.41, 0, 0.1, 0.07, 0.5, 0x5f9f8a, 8).ball(0, 3.0, 0, 0.1, 0xffb61b, 0.1, 7); return g; },
};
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

// --- Énergie : chaque centrale à sa taille. Les ouvrages du bord de l'eau regardent la rivière vers les x positifs.
const spin = (n, f) => { for (let i = 0; i < n; i += 1) f((i / n) * Math.PI * 2, i); };
function gasPlant() { // turbines à gaz : halle blanche, deux échappements, sphère de stockage
  const g = new Shape(); g.box(-0.45, 0, -0.55, 2.2, 1.2, 1.6, 0xf4f8fb, 0.05).box(-0.45, 0.7, -0.55, 2.24, 0.2, 1.64, 0x2f74c8).box(-0.45, 1.2, -0.55, 1.8, 0.16, 1.2, 0xc3ced9, 0.03); for (const x of [-0.95, 0.05]) g.box(x, 1.3, -0.9, 0.5, 0.5, 0.5, 0x8b95a5, 0.04).cyl(x, 1.8, -0.9, 0.2, 0.18, 0.95, 0xd9e2ea, 12).cyl(x, 2.6, -0.9, 0.21, 0.21, 0.1, 0xd83a3a, 12);
  spin(5, (a) => g.cyl(1.15 + Math.cos(a) * 0.42, 0, 0.75 + Math.sin(a) * 0.42, 0.05, 0.05, 0.75, 0x8b95a5, 6)); return g.ball(1.15, 0.95, 0.75, 0.56, 0xf4f8fb, 0.56, 14).cyl(1.15, 0.9, 0.75, 0.575, 0.575, 0.12, 0x2f74c8, 18, false).box(0.4, 0.3, 0.4, 1.0, 0.1, 0.1, 0xffb61b).box(-0.8, 0, 0.28, 0.6, 0.75, 0.05, 0x33415c).box(0.0, 0.25, 0.28, 0.6, 0.3, 0.04, 0x5aa9d8);
}
function mast() { // mât d'éolienne : les pales sont un objet à part, qui tourne
  return new Shape().cyl(0, 0, 0, 0.55, 0.5, 0.16, 0xd9d2c2, 16).cyl(0, 0.16, 0, 0.24, 0.12, 6.2, 0xfafcfd, 14).box(0, 6.3, -0.12, 0.36, 0.36, 0.95, 0xf4f6f8, 0.06).box(0, 0.16, 0.24, 0.2, 0.42, 0.06, 0x33415c).box(1.1, 0, -1.1, 0.7, 0.55, 0.5, 0xe9eef3, 0.04).box(1.1, 0.55, -1.1, 0.78, 0.06, 0.58, 0x35a58f);
}
/** Trois pales autour du moyeu, dans le plan x-y. */
export function rotor() {
  const g = new Shape(); g.ball(0, 0, 0.06, 0.2, 0xf4f6f8, 0.2, 10); const blade = new Shape(); const w = [[0.1, 0.1], [0.55, 0.17], [1.5, 0.12], [2.7, 0.03]]; const face = (z, dir) => { for (let i = 0; i < 3; i += 1) { const [a, p] = w[i]; const [b, q] = w[i + 1]; const v = [[-p, a, z], [p * 0.6, a, z], [q * 0.6, b, z], [-q, b, z]]; if (dir < 0) v.reverse(); const hex = i === 2 ? 0xf0f3f6 : 0xffffff; blade.quad(...v, hex); } }; face(0.06, 1); face(0.0, -1);
  spin(3, (a) => { const o = new Shape(); const c = Math.cos(a); const n = Math.sin(a); for (let i = 0; i < blade.p.length; i += 3) { o.p.push(blade.p[i] * c - blade.p[i + 1] * n, blade.p[i] * n + blade.p[i + 1] * c, blade.p[i + 2]); o.n.push(blade.n[i], blade.n[i + 1], blade.n[i + 2]); o.c.push(blade.c[i], blade.c[i + 1], blade.c[i + 2]); } g.add(o); }); return g;
}
function dam() { // barrage à vannes : un mur plein, puis un passage pour les péniches sous le pont roulant
  const g = new Shape(); const wall = 0xe3dccb; const X = 1.9; for (const [a, b] of [[0, 3.4], [6.9, 10.6]]) { g.box(X + (a + b) / 2, -1.7, 0, b - a, 2.35, 1.1, wall, 0.06).box(X + (a + b) / 2, 0.65, 0, b - a, 0.12, 1.3, 0xc9bfa8).box(X + (a + b) / 2, 0.77, 0.58, b - a, 0.3, 0.08, 0xf6ecd3); for (let x = a + 0.5; x < b - 0.2; x += 1.05) g.box(X + x, -1.5, 0.62, 0.62, 1.8, 0.14, 0x8fb7c9).box(X + x, 0.2, 0.68, 0.7, 0.12, 0.1, 0x2f74c8); }
  for (const x of [3.4, 6.9]) g.box(X + x, -1.7, 0, 0.7, 5.0, 1.5, 0xf1e7d2, 0.06).box(X + x, 3.3, 0, 0.9, 0.18, 1.7, TILE[0], 0.04); g.box(X + 5.15, 2.75, 0, 3.4, 0.3, 0.7, 0x2f74c8, 0.04).box(X + 5.15, 2.1, 0, 2.8, 0.65, 0.16, 0x9fb4c8); return g;
}
function damHouse() { const g = new Shape(); g.box(0.35, 0, -0.1, 2.3, 1.5, 1.9, WALL[2], 0.04); openings(g, 0.35, -0.1, 2.3, 1.9, 0.08, 1, 4); g.hip(0.35, 1.5, -0.1, 2.3, 1.9, 0.55, TILE[0]); for (let i = 0; i < 3; i += 1) g.box(-1.25, 0, -1.0 + i * 0.75, 0.42, 0.6, 0.5, 0x8b95a5, 0.04).cyl(-1.25, 0.6, -1.0 + i * 0.75, 0.05, 0.05, 0.35, 0xc98a5a, 6); return g; }
function tideMill() { // hydrolienne : cabane sur la berge et roue immergée tenue par un ponton
  const g = new Shape(); g.box(-0.6, 0, -0.5, 1.3, 0.85, 1.1, 0xe9eef3, 0.04).box(-0.6, 0.85, -0.5, 1.42, 0.1, 1.22, 0x2f74c8, 0.03).box(-0.6, 0.3, 0.07, 0.5, 0.3, 0.04, 0x5aa9d8).box(1.9, 0.0, 0, 3.4, 0.1, 0.5, 0xb98a5a); for (const x of [1.2, 2.4, 3.5]) g.cyl(x, -1.6, 0.2, 0.08, 0.08, 1.75, wood, 6);
  g.box(3.6, -0.55, 0.0, 1.3, 0.35, 1.6, 0xffb61b, 0.1).box(3.6, -0.2, 0, 0.2, 0.9, 0.2, 0xf4f6f8).cyl(3.6, 0.7, 0, 0.12, 0.12, 0.14, 0xd83a3a, 8); for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2; g.box(3.6 + Math.cos(a) * 0.42, -0.62, -1.05 + Math.sin(a) * 0.1, 0.12, 0.7, 0.12, 0x2f74c8); } return g;
}
function cells() { // batteries : armoires blanches alignées, voyant vert
  const g = new Shape(); for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3; i += 1) { const x = -1.05 + i * 1.05; const z = -1.0 + j * 0.95; g.box(x, 0, z, 0.86, 0.78, 0.55, 0xf4f8fb, 0.04).box(x, 0.5, z + 0.28, 0.6, 0.1, 0.03, 0x35c08a).box(x, 0.12, z + 0.28, 0.66, 0.28, 0.02, 0xc3ced9); } g.box(0, 0.05, 1.42, 2.9, 0.07, 0.14, 0xffb61b); return g;
}
function gasWell() { const g = new Shape(); for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) for (let i = 0; i < 6; i += 1) { const k = 1 - i * 0.14; g.box(-0.4 + x * k, i * 0.42, -0.5 + z * k, 0.09, 0.44, 0.09, i % 2 ? 0xffffff : 0xd83a3a); } for (let i = 0; i < 5; i += 1) { const w = 1.0 - i * 0.14; g.box(-0.4, 0.42 + i * 0.42, -0.5, w + 0.06, 0.05, w + 0.06, 0xe9eef3); } g.cyl(-0.4, 0, -0.5, 0.12, 0.12, 2.3, 0x33415c, 8).box(0.45, 0.25, -0.5, 1.5, 0.1, 0.1, 0xffb61b).cyl(1.2, 0, -0.5, 0.45, 0.45, 0.95, 0xf4f8fb, 16).ball(1.2, 0.95, -0.5, 0.45, 0xf4f8fb, 0.2, 10).cyl(1.2, 0.45, -0.5, 0.46, 0.46, 0.12, 0x2f74c8, 16, false).cyl(1.2, 0, 0.8, 0.05, 0.05, 1.5, 0x8b95a5, 6).cyl(1.2, 1.5, 0.8, 0.12, 0.02, 0.45, 0xff9d2f, 7); return g; }
function digesters() { const g = new Shape(); for (const [x, z, r] of [[-0.7, -0.6, 0.85], [0.95, -0.75, 0.65]]) g.cyl(x, 0, z, r, r, 0.6, 0xe9e4d8, 22).ball(x, 0.6, z, r * 0.98, 0x4f9d58, r * 0.62, 16).cyl(x, 0.52, z, r + 0.03, r + 0.03, 0.1, 0x2f6b3c, 22, false); return g.box(0.15, 0.2, 0.1, 1.5, 0.09, 0.09, 0xffb61b).box(1.0, 0, 0.75, 0.95, 0.75, 0.75, WALL[1], 0.03).gable(1.0, 0.75, 0.75, 0.95, 0.75, 0.32, TILE[1], 0.1, WALL[1]).box(-0.9, 0, 0.95, 1.1, 0.3, 0.7, 0x8f7a3e, 0.12); }
function fuelWorks() { // combustible : halle propre à bandeau jaune, assemblage de crayons exposé devant
  const g = new Shape(); g.box(-0.1, 0, -0.5, 2.9, 1.3, 1.7, 0xf7fafc, 0.06).box(-0.1, 0.8, -0.5, 2.94, 0.24, 1.74, 0xffc21f).box(-0.7, 1.3, -0.6, 1.1, 0.35, 1.0, 0xc3ced9, 0.04).box(0.8, 1.3, -0.7, 0.35, 0.8, 0.35, 0xe2ecf3, 0.03).box(-0.9, 0.2, 0.36, 0.9, 0.4, 0.03, 0x5aa9d8).box(0.6, 0, 0.37, 0.7, 0.8, 0.05, 0x24324c);
  g.box(1.2, 0, 1.15, 0.7, 0.12, 0.7, 0x33415c, 0.03); for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) g.cyl(1.0 + i * 0.2, 0.12, 0.95 + j * 0.2, 0.06, 0.06, 0.95, 0xb9c6d2, 6); return g.box(1.2, 0.5, 1.15, 0.6, 0.07, 0.6, 0xffc21f).box(1.2, 1.05, 1.15, 0.62, 0.1, 0.62, 0xffc21f);
}
function hydroGas() { const g = new Shape(); for (let i = 0; i < 2; i += 1) g.box(-0.75, 0, -1.0 + i * 0.95, 1.7, 0.85, 0.7, 0xf4f8fb, 0.04).box(-0.75, 0.55, -0.64 + i * 0.95, 1.4, 0.12, 0.03, 0x35c08a); for (const z of [-1.05, -0.25, 0.55]) { g.cyl(1.05, 0, z, 0.32, 0.32, 1.6, 0x56c4ee, 14).ball(1.05, 1.6, z, 0.32, 0x8fd8f2, 0.2, 10).cyl(1.05, 0.75, z, 0.33, 0.33, 0.16, 0xffffff, 14, false); } return g.box(0.35, 0.9, -0.25, 1.1, 0.08, 0.08, 0x6b7b90).box(-0.2, 0.05, 1.2, 1.6, 0.1, 0.1, 0x56c4ee); }
/** Tour de refroidissement, en cinq anneaux qui se resserrent puis s'ouvrent. */
function cooling(g, x, z, s = 1) { const r = [1.75, 1.5, 1.28, 1.16, 1.14, 1.24]; for (let i = 0; i < 5; i += 1) g.cyl(x, 0.28 + i * 0.95 * s, z, r[i] * s, r[i + 1] * s, 0.95 * s, i === 4 ? 0xffffff : 0xf0ede4, 28, false); spin(14, (a) => g.box(x + Math.cos(a) * 1.7 * s, 0, z + Math.sin(a) * 1.7 * s, 0.12, 0.34, 0.12, 0xb9b3a4)); const y = 0.28 + 4.75 * s - 0.4; return g.cyl(x, y, z, 1.1 * s, 1.1 * s, 0.01, 0xcfd6dc, 24).cyl(x, 0.28 + 4.55 * s, z, 1.245 * s, 1.25 * s, 0.16, 0xd83a3a, 28, false); }
function reactor() { // centrale nucléaire : dôme, salle des machines, tour de refroidissement, piscine du combustible
  const g = new Shape(); cooling(g, 1.95, -1.6, 1); g.cyl(-1.7, 0, -1.5, 1.3, 1.3, 1.7, 0xf1ece0, 28).ball(-1.7, 1.7, -1.5, 1.3, 0xfaf7ee, 0.85, 22).cyl(-1.7, 1.55, -1.5, 1.33, 1.33, 0.16, 0xd9cfb8, 28, false).cyl(-1.7, 2.5, -1.5, 0.1, 0.08, 0.6, 0xc3ced9, 8);
  g.box(-1.2, 0, 0.75, 4.4, 1.35, 1.5, 0x9fc0d8, 0.05).box(-1.2, 1.35, 0.75, 4.5, 0.12, 1.6, 0x2f74c8, 0.03); for (let i = 0; i < 7; i += 1) g.box(-3.0 + i * 0.6, 0.75, 1.51, 0.4, 0.34, 0.03, 0x5aa9d8); g.box(-3.0, 0, -0.35, 0.9, 1.0, 0.9, 0xf4f8fb, 0.04).box(-0.1, 0, -1.4, 0.7, 1.15, 1.7, 0xf4f8fb, 0.04).box(-0.1, 1.15, -1.4, 0.78, 0.08, 1.8, 0xffc21f);
  for (let i = 0; i < 3; i += 1) g.box(1.9 + i * 0.62, 0, 1.6, 0.42, 0.55, 0.6, 0x8b95a5, 0.04).cyl(1.9 + i * 0.62, 0.55, 1.6, 0.05, 0.05, 0.35, 0xc98a5a, 6); g.box(-2.3, 0, 2.7, 1.5, 0.8, 0.8, WALL[2], 0.03).box(-2.3, 0.8, 2.7, 1.6, 0.08, 0.9, TILE[0]).box(-2.3, 0.3, 3.12, 1.0, 0.28, 0.03, 0x5aa9d8); return g;
}
function basin() { // station de pompage-turbinage : bassin en hauteur, conduite, usine au bord de l'eau
  const g = new Shape(); const n = 26; const P = (a, r, y) => [-1.0 + Math.cos(a) * r, y, -0.3 + Math.sin(a) * r * 1.05]; for (let i = 0; i < n; i += 1) { const a = (i / n) * Math.PI * 2; const b = ((i + 1) / n) * Math.PI * 2; g.quad(P(b, 2.75, 0), P(a, 2.75, 0), P(a, 2.1, 1.3), P(b, 2.1, 1.3), 0x8cbf57).quad(P(b, 2.1, 1.3), P(a, 2.1, 1.3), P(a, 1.85, 1.3), P(b, 1.85, 1.3), 0xe9dcbc).quad(P(b, 1.85, 1.3), P(a, 1.85, 1.3), P(a, 1.65, 1.0), P(b, 1.65, 1.0), 0xcfc3a4).tri(P(b, 1.66, 1.02), P(a, 1.66, 1.02), [-1.0, 1.02, -0.3], 0x3fb7cf); }
  for (const z of [-0.7, -0.1]) for (let i = 0; i < 6; i += 1) g.box(1.05 + i * 0.32, 1.0 - i * 0.17, z, 0.36, 0.22, 0.22, i % 2 ? 0xd9e2ea : 0xb9c6d2); g.box(3.0, 0, -0.4, 1.1, 1.1, 2.2, 0xf1e7d2, 0.04).box(3.0, 1.1, -0.4, 1.2, 0.1, 2.3, 0x2f74c8, 0.03); for (let i = 0; i < 4; i += 1) g.box(3.56, 0.35, -1.15 + i * 0.5, 0.03, 0.4, 0.3, 0x5aa9d8); return g;
}
function sunHut() { return new Shape().box(0, 0, 0, 1.0, 0.7, 0.7, 0xf4f8fb, 0.04).box(0, 0.7, 0, 1.08, 0.07, 0.78, 0xffb61b).box(-0.2, 0, 0.36, 0.3, 0.5, 0.03, 0x33415c).box(0.25, 0.3, 0.36, 0.3, 0.2, 0.03, 0x5aa9d8); }
function pylon() { const g = new Shape(); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 6; i += 1) { const k = 0.34 - i * 0.05; g.box(x * k, i * 0.55, z * k, 0.06, 0.58, 0.06, 0xb9c6d2); } for (const y of [2.2, 2.75, 3.2]) g.box(0, y, 0, 1.5 - (y - 2.2) * 0.5, 0.07, 0.09, 0xb9c6d2); return g; }
const large = (look, ground, w = 7.72) => { const g = new Shape(); const e = w / 2 - 0.14; g.box(0, 0, 0, w, 0.1 + look * 0.03, w, EDGE[look], 0.04).box(0, 0.1 + look * 0.03, 0, look ? w - 0.36 : w - 0.3, 0.02, look ? w - 0.36 : w - 0.3, ground); if (look >= 2) for (const [x, z] of [[-e, -e], [e, -e], [-e, e], [e, e]]) g.cyl(x, 0.1, z, 0.05, 0.04, 0.55, 0x33415c, 6).ball(x, 0.72, z, 0.11, 0xfff0b8, 0.11, 7); if (look >= 3) for (const x of [-e, e]) g.cyl(x, 0.7, e, 0.025, 0.025, 0.8, 0xffffff, 5).box(x + 0.2, 1.22, e, 0.36, 0.24, 0.03, 0xffb61b); return g; };
const orePile = (a, b, c) => () => new Shape().ball(0, 0.1, 0, 0.42, a, 0.34, 6).ball(0.4, 0.05, 0.2, 0.26, b, 0.22, 5).ball(-0.3, 0.05, 0.3, 0.2, c, 0.2, 5);
/** Serre verticale : trois étages de verre et de plantes. */
function greenhouse() { const g = new Shape(); for (let f = 0; f < 3; f += 1) { const w = 2.7 - f * 0.25; g.box(0, f * 0.85, -0.25, w, 0.12, 2.1 - f * 0.2, 0xf4f8fb, 0.03).box(0, f * 0.85 + 0.12, -0.25, w - 0.16, 0.22, 1.9 - f * 0.2, f % 2 ? 0x5fae4a : 0x7cc455, 0.06).box(0, f * 0.85 + 0.34, -0.25, w - 0.06, 0.51, 2.04 - f * 0.2, 0xb9e9ee, 0.02); for (const x of [-1, -0.34, 0.34, 1]) g.box(x * (w / 2 - 0.04), f * 0.85 + 0.12, 0.79 - f * 0.1, 0.07, 0.73, 0.05, 0xffffff); } return g.box(0, 2.55, -0.25, 2.25, 0.1, 1.75, 0xf4f8fb, 0.03).box(0.5, 2.65, -0.3, 0.8, 0.06, 0.9, 0x24477e).cyl(-0.65, 2.65, -0.3, 0.3, 0.3, 0.4, 0x2f86c8, 12); }
/** Bassins où l'eau s'évapore et laisse le lithium. */
function saltPans() { const g = new Shape(); const c = [0x4fc6c9, 0x79d9cf, 0xa9e6d2, 0xd8f1da]; for (let i = 0; i < 4; i += 1) { const x = i % 2 ? 0.72 : -0.78; const z = i > 1 ? 0.45 : -0.95; g.box(x, 0, z, 1.42, 0.16, 1.3, 0xf3efe4, 0.04).box(x, 0.16, z, 1.24, 0.02, 1.12, c[i]); } return g.cyl(1.35, 0, 1.35, 0.3, 0, 0.42, 0xffffff, 10).cyl(0.85, 0, 1.42, 0.22, 0, 0.3, 0xf6f6f2, 10); }
const ingots = () => { const g = new Shape(); for (let f = 0; f < 3; f += 1) for (let i = 0; i < 3 - f; i += 1) g.box((i - (2 - f) / 2) * 0.36, f * 0.2, 0, 0.32, 0.18, 0.95, f % 2 ? 0xdfe7ef : 0xc4d0dc, 0.03); return g; };
const drums = () => { const g = new Shape(); [[-0.4, 0, 0xe8569a], [0, 0.05, 0xffb61b], [0.4, 0, 0x36b0a8], [-0.2, 0.42, 0x3d8fd0], [0.22, 0.4, 0xffffff]].forEach(([x, z, c]) => g.cyl(x, 0, z, 0.18, 0.18, 0.46, c, 10).cyl(x, 0.2, z, 0.19, 0.19, 0.05, 0x33415c, 10, false)); return g; };
const MADE = { 'p/oreba': orePile(0xb5583a, 0xd97a4c, 0x8f4028), 'p/oreli': orePile(0xf2efe6, 0x8fd8d0, 0xffffff), 'p/orenb': orePile(0x6d7690, 0x9fb4e0, 0x4d5670), 'p/orew': orePile(0x4a4f5c, 0xd6dbe6, 0x2f333d), 'p/greens': greenhouse, 'p/pans': saltPans, 'p/ingots': ingots, 'p/drums': drums, 
  ...Object.fromEntries([0, 1, 2, 3].flatMap((k) => [[`p/plotM${k || ''}`, () => large(k, 0xe2d7c1, 5.72)], [`p/gardenM${k || ''}`, () => large(k, 0x9ccb57, 5.72)]])) };
const ENERGY = { 'p/gasplant': gasPlant, 'p/mast': mast, 'p/dam': dam, 'p/damhouse': damHouse, 'p/tidemill': tideMill, 'p/cells': cells, 'p/gaswell': gasWell, 'p/digesters': digesters, 'p/fuelworks': fuelWorks, 'p/hydrogas': hydroGas, 'p/reactor': reactor, 'p/basin': basin, 'p/sunhut': sunHut, 'p/pylon': pylon, ...Object.fromEntries([0, 1, 2, 3].flatMap((k) => [[`p/plotL${k || ''}`, () => large(k, 0xe2d7c1)], [`p/gardenL${k || ''}`, () => large(k, 0x9ccb57)]])) };

/** Modèles fabriqués seulement quand la ville en a besoin : ils sont nombreux, et rares à la fois. */
export const LATE = { ...PLOTS7, ...OWN_LATE, ...CUP_LATE, ...GIFT_LATE, ...SHOPS, ...BLOCKS, ...COZY };
export const CUSTOM = {
  ...Object.fromEntries(Object.entries(LODES).map(([k, f]) => [`p/lode_${k}`, f])),
  ...ENERGY, ...MADE, ...MODELS,
  'p/fusion': fusionPlant, 'p/modhall': moduleHall, 'p/s_module': () => sample('module'), ...Object.fromEntries(Object.entries(LAND_MARKS).map(([k, f]) => [`p/m_${k}`, f])),
  'p/vault': vault, 'p/museum': museum, 'p/firehouse': firehouse, 'p/firetruck': firetruck, 'p/qlab': qlab, 'p/trade': tradeHouse, 'p/garage': garage, 'p/tools': tools, 'p/park': parkGround,
  ...Object.fromEntries([0, 1, 2, 3].flatMap((k) => [[`p/plot${k || ''}`, () => plot(k)], [`p/garden${k || ''}`, () => garden(k)]])),
  'p/orecu': () => new Shape().ball(0, 0.1, 0, 0.42, 0x3aa68f, 0.34, 6).ball(0.4, 0.05, 0.2, 0.26, 0x62c6ad, 0.22, 5).ball(-0.3, 0.05, 0.3, 0.2, 0xc67c48, 0.2, 5), 'p/orech': () => new Shape().ball(0, 0.1, 0, 0.42, 0x2f3138, 0.34, 6).ball(0.4, 0.05, 0.2, 0.26, 0x43464f, 0.22, 5).ball(-0.3, 0.05, 0.3, 0.2, 0x24262c, 0.2, 5), 'p/oreur': () => new Shape().ball(0, 0.1, 0, 0.42, 0x8d8468, 0.34, 6).ball(0.4, 0.05, 0.2, 0.26, 0x9ccf3a, 0.22, 5).ball(-0.3, 0.05, 0.3, 0.2, 0xb6dd5a, 0.2, 5), 'p/vent': () => new Shape().ball(0, 0, 0, 0.45, 0xb9a98a, 0.22, 7).ball(0.45, 0, 0.25, 0.25, 0xa49372, 0.16, 6).cyl(0, 0.12, 0, 0.12, 0.05, 0.4, 0x6fc3dc, 7).cyl(0.42, 0.08, 0.25, 0.08, 0.03, 0.28, 0x9fdcec, 6), 'p/dune': () => new Shape().cyl(0, 0, 0, 0.8, 0.1, 0.32, 0xfbe7ae, 10).cyl(0.5, 0, 0.3, 0.45, 0.06, 0.18, 0xf2d58a, 9),
  'p/cactus': () => new Shape().cyl(0, 0, 0, 0.16, 0.14, 1.25, 0x5b9a53, 8).box(0.28, 0.5, 0, 0.34, 0.14, 0.14, 0x5b9a53).box(0.4, 0.5, 0, 0.14, 0.45, 0.14, 0x68a95f).box(-0.26, 0.72, 0, 0.3, 0.13, 0.13, 0x5b9a53).box(-0.36, 0.72, 0, 0.13, 0.36, 0.13, 0x68a95f), 'p/cherry': () => new Shape().cyl(0, 0, 0, 0.11, 0.08, 0.9, 0x7a5442, 7).ball(0, 1.35, 0, 0.62, 0xf7a8c4, 0.46, 8).ball(0.36, 1.2, 0.2, 0.4, 0xfcc4d6, 0.32, 7).ball(-0.32, 1.22, -0.18, 0.42, 0xf28fb2, 0.32, 7),
  ...Object.fromEntries([1, 2, 3, 4].flatMap((k) => [[`p/flats${k}`, () => flats(k + 1)], [`p/condo${k}`, () => condo(k + 1)], [`p/tower${k}`, () => tower(1 + k * 2)], ...[0, 1, 2, 3].map((v) => [`p/house${v}_${k}`, () => house(v, k)])])),
   ...LEISURE, 'p/clinic': clinic, 'p/school': school, 'p/fibre': fibre, 'p/sand': () => pileShape(0xefd89a, 0xf6e6b8), 'p/belt': belt, 'p/clean': cleanroom, 'p/dome': bigDome,
  ...Object.fromEntries(Object.keys(BUILDINGS).filter((k) => k.startsWith('u_')).map((k) => [`p/s_${k.slice(2)}`, () => sample(k.slice(2))])), 'p/hall': townhall, 'p/cypress': cypress, 'p/fir': fir, 'p/pine': pine, 'p/plane': plane, 'p/olive': olive,
  'p/lavender': lavender, 'p/wheat': wheat, 'p/silo': silo, 'p/barn': barn, 'p/kitchen': kitchen, 'p/pit': quarryPit, 'p/mine': mineShaft, 'p/headframe': headframe, 'p/lab': lab, 'p/depot': depot, 'p/pump': pump, 'p/solarrow': solarRow, 'p/person': () => person(0x2678dc), 'p/person2': () => person(0xe8823a), 'p/person3': () => person(0x4b9c8e), 'p/solar': solar,
};

const S1 = { s: 1 };
/** Liste des pièces d'un bâtiment selon son type, son niveau et son numéro (variantes stables). */
export function parts(b) {
  const wide = b.w || 2; const v = b.id % 4; const big = b.size || 1; const look = lookOf(b.act ? 1 : b.lvl); const up = look > 0; const P = [];
  const add = (m, x, z, o = S1) => P.push([look && /^p\/(plot|garden)[ML]?$/.test(m) ? `${m}${look}` : look && /^p\/(plot|garden)\dx\d$/.test(m) ? `${m}_${look}` : m, x, z, o]);
  if (shopParts(b, add) || towerParts(b, add)) return turnedWest(b, P);
  if (ownParts(b, add, look)) return turnedWest(b, P);
  if (fullParts(b, add, look)) return turnedWest(b, P); if (leisureParts(b, add, up)) return P;
  switch (b.type) {
    case 'mairie': add('p/plot', 0, 0); add('p/hall', 0, -0.35); add('fan/fountain-round', 0, 1.12, { w: 0.95 }); add('p/plane', -1.25, 1.1, { s: 0.85 }); add('p/plane', 1.25, 1.1, { s: 0.85 }); break;
    case 'residence':
      add('p/garden', 0, 0);
      if (b.act >= 4) { add(`p/tower${big}`, 0, 0); add('p/plane', -1.3, 1.25, { s: 0.7 }); add('p/plane', 1.35, 1.2, { s: 0.65 }); add('p/cypress', -1.5, -1.45, { s: 0.7 }); add('p/lavender', 0.2, 1.45, { s: 0.36 }); } else if (b.act === 3) { add(`p/condo${big}`, -0.05, 0); add('p/olive', -1.35, 1.35, { s: 0.85 }); add('p/plane', 1.35, 1.35, { s: 0.65 }); add('p/lavender', -0.2, 1.4, { s: 0.36 }); } else if (b.act === 2) { add(`p/flats${big}`, 0, -0.25); add('com/detail-parasol-a', -1.15, 1.25, { w: 0.75 }); add('p/plane', 1.2, 1.15, { s: 0.75 }); add('p/cypress', 1.5, -1.45, { s: 0.7 }); } else {
        const f = Math.max(1, big - 1); if (big === 1) add(`p/house${v}_1`, -0.1, -0.5, { s: 1.12 }); else { add(`p/house${v}_${f}`, -0.72, -0.65); add(`p/house${(v + 1) % 4}_${f}`, 0.95, -0.4, { rot: -Math.PI / 2 }); } add('p/cypress', -1.5, 0.5, { s: 0.7 }); add('p/olive', 1.2, 1.25, { s: 0.9 }); add('p/lavender', -0.95, 1.2, { s: 0.42 });
      } break;
    case 'marche': add('p/plot', 0, 0); add('fan/stall-red', -1.0, -0.8, { w: 1.15 }); add('fan/stall-green', 0.45, -0.9, { w: 1.15 }); add('com/detail-parasol-b', 1.35, 0.4, { w: 0.9 }); add('com/detail-parasol-a', -1.2, 0.8, { w: 0.85 }); add('p/plane', 0.15, 0.95, { s: 0.95 }); if (up) { add('fan/stall-red', 1.3, 1.35, { w: 0.9, rot: Math.PI }); add('fan/cart-high', -0.35, 1.4, { w: 0.8 }); } break;
    case 'ferme': case 'ferme_fibres': if (wide > 2) { // la ferme au milieu, les champs tout autour, un chemin jusqu'à la route
        const crop = b.type === 'ferme' ? 'p/wheat' : 'p/fibre'; const o = b.type === 'ferme' ? { y: 0.02 } : { s: 1.12, y: 0.02 }; add('p/gardenL', 0, 0); for (const x of [-2.72, 2.72]) for (const z of [-1.82, 1.82]) add(crop, x, z, o); add(crop, 0, -2.72, { ...o, rot: Math.PI / 2 }); for (const x of [-1.05, 1.05]) add(crop, x * 1.02, 2.62, { s: 0.52, y: 0.02 });
        add('p/barn', -0.35, -0.55, { s: 1.15 }); add(b.type === 'ferme' ? 'p/silo' : 'res/Textiles_Stack_Large', 1.05, -0.7, b.type === 'ferme' ? { s: 0.95 } : { w: 0.8 }); add('car/tractor', 0.35, 1.1, { w: 0.66, rot: 2.4 }); add('p/plane', -1.2, 1.0, { s: 0.8 }); if (up) { add(b.type === 'ferme' ? 'p/silo' : 'p/barn', 1.05, 0.3, { s: b.type === 'ferme' ? 0.95 : 0.6 }); add('p/olive', -1.35, 0.1, { s: 0.7 }); } break; }
      if (b.type === 'ferme_fibres') { add('p/garden', 0, 0); add('p/fibre', -0.6, 0, { y: 0.02 }); add('p/barn', 1.05, -0.95, { s: 0.85 }); add('car/tractor', 1.05, 1.15, { w: 0.6, rot: 2.6 }); if (up) add('res/Textiles_Stack_Large', 1.4, 0.15, { w: 0.55 }); break; }
      add('p/garden', 0, 0); add('p/wheat', -0.75, 0, { y: 0.1 }); add('p/barn', 0.95, -0.95); add('p/silo', 1.3, 0.35, { s: 0.75 }); add('car/tractor', 0.75, 1.25, { w: 0.6, rot: 2.4 }); if (up) { add('p/silo', 0.55, 0.35, { s: 0.75 }); add('res/Textiles_Stack_Large', 1.45, 1.35, { w: 0.5 }); } break;
    case 'cuisine': add('p/plot', 0, 0); add('p/kitchen', 0, -0.35); add('com/detail-parasol-a', -1.15, 1.2, { w: 0.8 }); add('com/detail-parasol-b', 0.05, 1.3, { w: 0.8 }); add('car/van', 1.3, 1.0, { w: 0.62, rot: Math.PI }); if (up) { add('p/olive', 1.45, -1.4, { s: 0.8 }); add('fan/stall-green', 1.4, -0.2, { w: 0.75, rot: Math.PI / 2 }); } break;
    case 'carriere': add('p/plot', 0, 0); add('p/pit', 0, 0); add('car/tractor-shovel', 1.05, 0.9, { w: 0.7, rot: -2.2 }); add('res/Stone_Bricks_Stack_Large', 1.25, -1.15, { w: 0.85 }); if (up) { add('fac/crane', 0.55, -0.4, { h: 1.9 }); add('res/Stone_Chunks_Large', -1.2, 1.35, { w: 0.7 }); } break;
    case 'scierie': add('p/garden', 0, 0); add('ind/building-i@tuile', 0.55, -0.75, { w: 1.75 }); add('res/Wood_Log_Stack', -1.05, 1.05, { w: 1.1 }); add('nat/Tree_1_A_Color1', -1.25, -1.15, { h: 1.7 }); add('nat/Tree_2_A_Color1', -0.55, -0.35, { h: 1.2 }); add('car/truck-flat', 0.95, 1.1, { w: 0.62, rot: Math.PI / 2 }); if (up) { add('res/Wood_Planks_Stack_Large', 1.4, 0.2, { w: 0.7 }); add('res/Wood_Log_Stack', -0.05, 1.4, { w: 0.8 }); } break;
    case 'mine_fer': add('p/plot', 0, 0); add('p/mine', 0, 0); add('p/headframe', 1.05, -0.95); add('res/Iron_Nuggets', 1.1, 0.4, { w: 0.8 }); add('car/truck', 1.0, 1.3, { w: 0.6, rot: Math.PI / 2 }); if (up) { add('fac/hopper-high-round', 1.35, -0.2, { h: 1.2 }); add('ind/shipping-container-b', -1.3, 1.35, { w: 0.9 }); } break;
    case 'acierie': add('p/plot', 0, 0); add('ind/building-e@bleu', -0.25, -0.4, { w: 2.8 }); add('ind/chimney-medium', 1.4, -1.35, { h: 3.4 }); add('ind/chimney-medium', 1.4, -0.6, { h: 3.0 }); add('res/Iron_Bars_Stack_Large', -1.15, 1.35, { w: 0.85 }); add('car/truck-flat', 0.75, 1.35, { w: 0.62, rot: Math.PI / 2 }); if (up) add('ind/detail-tank-large', 1.4, 0.35, { h: 1.3 }); break;
    case 'pompe': add('p/plot', 0, 0); add('p/pump', 0, 0); add('ind/water-tower', 0.95, -1.05, { h: 2.7 }); add('p/cypress', -1.5, 1.35, { s: 0.7 }); if (up) add('ind/detail-tank-large', -1.0, 1.0, { h: 0.95 }); break;
    case 'centrale': add('p/plot', 0, 0); add('ind/building-n@orange', -0.45, -0.5, { w: 1.7 }); add('ind/chimney-large', 1.2, -1.05, { h: 2.9 }); add('p/orech', 1.15, 0.5, { s: 1.5 }); add('p/orech', 0.7, 0.85, { s: 1.1, rot: 2 }); add('car/truck', -0.6, 1.4, { w: 0.6, rot: Math.PI / 2 }); if (up) add('ind/chimney-large', -1.35, 1.0, { h: 1.8 }); break;
    case 'biomasse': add('p/garden', 0, 0); add('ind/building-i@tuile', -0.5, -0.6, { w: 1.9 }); add('ind/chimney-medium', 1.05, -1.25, { h: 2.5 }); add('res/Wood_Log_Stack', 0.95, 0.15, { w: 1.1 }); add('res/Wood_Log_Stack', -1.0, 1.2, { w: 1.0, rot: 1.57 }); add('car/truck-flat', 0.55, 1.35, { w: 0.62, rot: Math.PI / 2 }); if (up) add('p/silo', 1.4, 1.25, { s: 0.75 }); break;
    case 'gaz': add('p/plot', 0, 0); add('p/gasplant', 0, 0); add('p/cypress', -1.5, 1.4, { s: 0.6 }); if (up) add('ind/detail-tank-large', -0.7, 1.2, { h: 0.9 }); break;
    case 'eolienne': add('p/garden', 0, 0); add('p/mast', 0, 0); add('p/lavender', -0.95, 1.2, { s: 0.42 }); add('nat/Bush_3_A_Color1', 1.3, 1.2, { w: 0.6 }); if (up) add('p/cells', -1.1, -1.1, { s: 0.36 }); break;
    case 'hydrolienne': add('p/plot', 0, 0); add('p/tidemill', 0, 0); add('p/olive', -1.35, 1.35, { s: 0.8 }); if (up) add('ind/detail-tank-large', -0.4, 1.2, { h: 0.7 }); break;
    case 'barrage': add('p/plot', 0, 0); add('p/dam', 0, 0); add('p/damhouse', 0, 0); add('p/pylon', -0.9, 1.35, { s: 0.75 }); if (up) add('p/cypress', 1.4, 1.45, { s: 0.7 }); break;
    case 'batterie': add('p/plot', 0, 0); add('p/cells', 0, 0); if (up) add('p/sunhut', 1.2, 1.35, { s: 0.7 }); break;
    case 'puits_gaz': add('p/plot', 0, 0); add('p/gaswell', 0, 0); add('car/truck', -0.3, 1.35, { w: 0.6, rot: Math.PI / 2 }); if (up) add('ind/detail-tank-large', -1.4, 0.8, { h: 0.9 }); break;
    case 'biogaz': add('p/garden', 0, 0); add('p/digesters', 0, 0); add('car/tractor', 0.1, 1.35, { w: 0.6, rot: 1.6 }); if (up) add('p/silo', -1.45, 1.35, { s: 0.6 }); break;
    case 'usine_comb': add('p/plot', 0, 0); add('p/fuelworks', 0, 0); add('car/van', -0.7, 1.35, { w: 0.6, rot: Math.PI / 2 }); if (up) add('ind/detail-tank-large', 1.45, -1.45, { h: 0.9 }); break;
    case 'electrolyseur': add('p/plot', 0, 0); add('p/hydrogas', 0, 0); if (up) add('ind/detail-tank-large', -1.3, 1.3, { h: 0.8 }); break;
    case 'nucleaire': add('p/plotL', 0, 0); add('p/reactor', 0, 0); add('p/pylon', 3.0, 3.0); add('p/pylon', 3.0, 0.4, { s: 0.85 }); add('car/truck', 0.4, 2.7, { w: 0.62, rot: Math.PI / 2 }); add('p/cypress', -3.4, 3.3, { s: 0.8 }); add('p/cypress', -3.4, 0.4, { s: 0.7 }); if (up) add('ind/detail-tank-large', 0.0, 0.0, { h: 1.0 }); break;
    case 'bassin': add('p/gardenL', 0, 0); add('p/basin', 0, 0); add('p/pylon', 2.9, 2.6); add('p/cypress', -3.3, 3.2, { s: 0.8 }); add('p/olive', -3.2, -3.2, { s: 1 }); add('p/plane', 1.6, 3.0, { s: 0.8 }); break;
    case 'solaire': if (wide > 2) { add('p/gardenL', 0, 0); for (let j = 0; j < 5; j += 1) for (let i = 0; i < 4; i += 1) if (j < 4 || i < 3) add('p/solarrow', -2.7 + i * 1.8, -2.95 + j * 1.45, { s: 1.12 }); add('p/sunhut', 2.75, 2.9); add('p/olive', 3.3, 1.9, { s: 0.7 }); if (up) add('p/cells', 1.6, 3.0, { s: 0.36 }); break; }
      add('p/garden', 0, 0); for (const [x, z] of [[-0.82, -1.1], [0.82, -1.1], [-0.82, 0], [0.82, 0]]) add('p/solarrow', x, z); add('p/olive', -1.35, 1.4, { s: 0.75 }); add('p/lavender', 0.65, 1.4, { s: 0.6 }); if (up) add('ind/detail-tank-large', 1.45, 1.4, { h: 0.7 }); break;
    case 'maintenance': add('p/plot', 0, 0); add('p/garage', 0, -0.2); add('p/tools', -1.3, 0.85); add('car/van', 0.45, 1.1, { w: 0.62 }); add('res/Parts_Pile_Large', 1.4, 0.45, { w: 0.6 }); add('fac/box-large', -0.75, 1.35, { w: 0.45 }); if (up) { add('fac/robot-arm-a', 1.4, 1.3, { h: 1.2 }); add('ind/detail-tank-large', -1.4, -1.4, { h: 1.1 }); } break;
    case 'parc': add('p/park', 0, 0); add('fan/fountain-round', 0, 0, { w: 1.1, y: 0.1 }); add('p/plane', -1.15, -1.1, { s: 1.05 }); add('p/plane', 1.2, 1.15, { s: 0.95 }); add('nat/Tree_2_A_Color1', 1.25, -1.2, { h: 1.6 }); add('p/olive', -1.35, 1.35, { s: 0.95 }); add('p/lavender', -0.8, 1.0, { s: 0.42 }); add('p/lavender', 0.85, -1.05, { s: 0.36 }); add('p/cypress', 1.55, -0.55, { s: 0.6 }); break;
    case 'labo': add('p/garden', 0, 0); add('p/lab', 0, -0.2); add('p/solar', -1.2, 1.25); add('p/solar', -0.75, 1.25, { s: 0.9 }); add('p/cypress', 1.45, 1.3, { s: 0.75 }); if (up) add('p/solar', 1.2, 0.95); break;
    case 'entrepot': add('p/plot', 0, 0); add('p/depot', 0, -0.25); add('ind/shipping-container-a', -1.1, 1.3, { w: 1.0 }); add('fac/box-large', 0.1, 1.3, { w: 0.55 }); add('car/truck', 1.2, 1.2, { w: 0.62, rot: Math.PI }); if (up) { add('ind/shipping-container-c', -1.1, 1.3, { w: 1.0, y: 0.62 }); } break;
    case 'depot': add('p/plot', 0, 0); add('p/vault', 0, 0); add('ind/shipping-container-c', -1.0, 1.35, { w: 0.9 }); add('car/truck', 0.6, 1.3, { w: 0.6, rot: Math.PI }); break;
    case 'musee': add('p/garden', 0, 0); add('p/museum', 0, 0); add('p/cypress', -1.55, 1.45, { s: 0.7 }); add('p/cypress', 1.55, 1.45, { s: 0.7 }); if (up) add('p/lavender', 0, 1.5, { s: 0.36 }); break;
    case 'caserne': add('p/plot', 0, 0); add('p/firehouse', 0, 0); add('p/firetruck', -0.35, 1.3); add('p/olive', 1.4, 1.35, { s: 0.75 }); if (up) add('ind/detail-tank-large', 1.4, 0.4, { h: 0.9 }); break;
    case 'quantique': add('p/garden', 0, 0); add('p/qlab', 0, 0); add('p/cypress', -1.5, 1.4, { s: 0.65 }); add('p/solar', 1.2, 1.35); break;
    case 'comptoir': add('p/plot', 0, 0); add('p/trade', 0, 0); add('fac/box-large', -1.2, 1.3, { w: 0.5 }); add('fac/box-large', -0.6, 1.4, { w: 0.4 }); add('car/van', 0.5, 1.35, { w: 0.6, rot: Math.PI / 2 }); break;
    case 'clinique': add('p/plot', 0, 0); add('p/clinic', 0, -0.1); add('car/van', 1.2, 1.25, { w: 0.6, rot: Math.PI / 2 }); add('p/olive', -1.35, 1.25, { s: 0.8 }); if (up) add('p/solar', -0.3, 1.4); break;
    case 'ecole': add('p/garden', 0, 0); add('p/school', 0, 0); add('p/plane', -1.25, 1.15, { s: 0.85 }); add('com/detail-parasol-a', 1.1, 1.2, { w: 0.75 }); if (up) add('p/lavender', 0.1, 1.45, { s: 0.36 }); break;
    case 'serre': add('p/plot', 0, 0); add('p/greens', 0, 0); add('car/van', 0.8, 1.35, { w: 0.6, rot: Math.PI / 2 }); if (up) add('ind/detail-tank-large', -1.35, 1.3, { h: 0.9 }); break;
    case 'mine_lithium': add('p/plot', 0, 0); add('p/pans', 0, 0); add('car/tractor-shovel', 0.05, 1.42, { w: 0.62, rot: 1.6 }); if (up) add('ind/detail-tank-large', -1.4, 1.4, { h: 0.9 }); break;
    case 'usine_alu': add('p/plot', 0, 0); add('ind/building-c@bleu', -0.35, -0.5, { w: 2.4 }); add('ind/chimney-medium', 1.4, -1.35, { h: 3.0 }); add('p/ingots', -1.1, 1.2, { s: 0.9 }); add('p/ingots', -0.1, 1.25, { s: 0.75 }); add('car/truck-flat', 1.0, 1.3, { w: 0.62, rot: Math.PI / 2 }); if (up) add('ind/detail-tank-large', 1.4, 0.1, { h: 1.2 }); break;
    case 'sabliere': add('p/plot', 0, 0); add('p/sand', 0, 0); add('p/belt', 1.15, -0.7); add('car/tractor-shovel', 0.55, 1.3, { w: 0.7, rot: -2 }); if (up) add('fac/hopper-high-round', -1.35, -1.3, { h: 1.3 }); break;
    case 'electronique': add('p/plot', 0, 0); add('p/clean', 0, -0.05); add('car/van', 1.2, 1.3, { w: 0.6, rot: Math.PI / 2 }); add('p/olive', -1.4, 1.35, { s: 0.75 }); if (up) add('p/solar', -0.3, 1.35); break;
    case 'institut': add('p/garden', 0, 0); add('p/dome', 0, 0); add('p/cypress', -1.5, 1.45, { s: 0.75 }); add('p/cypress', 1.5, 1.45, { s: 0.75 }); add('p/solar', -1.4, -1.35); if (up) add('p/solar', 1.4, -1.35); break;
    case 'fusion': if (wide > 2) { add('p/plotL', 0, 0); add('p/fusion', -0.3, -0.5, { s: 1.85 }); add('p/pylon', 3.0, 3.0); add('p/pylon', 3.0, 0.8, { s: 0.85 }); add('p/modhall', -2.0, 2.9, { s: 0.75 }); add('ind/detail-tank-large', 1.2, 3.0, { h: 1.3 }); add('ind/detail-tank-large', 0.3, 3.0, { h: 1.3 }); add('p/cypress', -3.4, -3.3, { s: 0.8 }); add('p/cypress', 3.4, -3.3, { s: 0.8 }); break; }
      add('p/plot', 0, 0); add('p/fusion', 0, 0); add('p/cypress', -1.5, 1.4, { s: 0.75 }); add('p/olive', -0.6, 1.45, { s: 0.7 }); if (up) add('ind/detail-tank-large', 1.4, -1.35, { h: 1.1 }); break;
    case 'assemblage': add('p/plot', 0, 0); add('p/modhall', 0, -0.1); add('p/s_module', -1.1, 1.2, { s: 0.9 }); add('fac/robot-arm-a', 0.35, 1.25, { h: 1.2 }); add('car/truck-flat', 1.35, 1.2, { w: 0.62, rot: Math.PI }); if (up) add('p/s_module', -1.1, 1.2, { s: 0.6, y: 0.7 }); break;
    case 'bus': case 'tramway': case 'gare': case 'port': case 'aeroport': transportParts(b, add, up); break;
    default: { if (BUILDINGS[b.type]?.monument) { const m = BUILDINGS[b.type].monument; add('p/garden', 0, 0); add(`p/m_${m}`, 0, m === 'allemagne' || m === 'coree' ? -0.3 : -0.15); add('p/lavender', -1.15, 1.45, { s: 0.36 }); add('p/lavender', 1.15, 1.45, { s: 0.36 }); break; } add('p/plot', 0, 0); }
  }
  if (wide > 2 && !P.some(([m]) => /^p\/(plot|garden)[ML]/.test(m))) spread(P, wide, b);
  return turnedWest(b, P);
}
/** Rivière à l'ouest : tout regarde de l'autre côté. */
function turnedWest(b, P) { if (b.side === -1) for (const p of P) { p[1] = -p[1]; p[2] = -p[2]; p[3] = { ...p[3], rot: (p[3].rot || 0) + Math.PI }; } return P; }
const GROW = { 3: 1.34, 4: 1.8 }; const VEHICLE = /^car\//;
// Ce qui remplit la cour d'un grand bâtiment, selon son métier.
const YARD = {
  vivres: ['res/Pallet_Wood_Covered_A', 'p/olive', 'fac/box-large'], extraction: ['ind/shipping-container-b', 'fac/hopper-high-square', 'fac/box-large'], industrie: ['ind/shipping-container-a', 'res/Pallet_Wood_Covered_A', 'ind/detail-tank-large'], energie: ['ind/detail-tank-large', 'p/pylon', 'fac/box-large'],
  savoir: ['p/olive', 'p/plane', 'p/lavender'], ville: ['p/plane', 'p/lavender', 'p/olive'], pays: ['ind/shipping-container-a', 'fac/crane', 'ind/detail-tank-large'],
};
const PROP = { 'ind/detail-tank-large': { h: 1.1 }, 'fac/hopper-high-square': { h: 1.5 }, 'fac/crane': { h: 2.2 }, 'fac/box-large': { w: 0.6 }, 'p/olive': { s: 0.9 }, 'p/plane': { s: 0.9 }, 'p/lavender': { s: 0.45 }, 'p/pylon': { s: 0.8 } };
/** Un bâtiment dessiné pour 2 cases en occupe 3 ou 4 : il grandit, et sa cour se remplit. Les véhicules gardent leur taille. */
function spread(P, wide, b) {
  const k = GROW[wide]; const off = wide === 3 ? -0.42 : -0.5; const out = wide - 0.62; const lay = wide - 0.95; // un conteneur couché reste dans la clôture
  for (const p of P) { const [m, , , o] = p; if (/^p\/(plot|garden)/.test(m)) { p[0] = m.replace(/^p\/(plot|garden)/, `p/$1${wide === 3 ? 'M' : 'L'}`); continue; } p[1] = p[1] * k + off; p[2] = p[2] * k + off; const g = VEHICLE.test(m) ? 1 : k; p[3] = { ...o, y: (o.y || 0) * k, ...(o.w ? { w: o.w * g } : o.h ? { h: o.h * g } : { s: (o.s || 1) * g }) }; }
  const [a, c, d] = YARD[BUILDINGS[b.type].cat] || YARD.industrie; const size = (m, x) => ({ ...(PROP[m] || { w: 1 }), ...x });
  P.push([a, lay, -out + 0.9, size(a, { rot: Math.PI / 2 })], [c, lay, 0.75, size(c)], [d, -out + 0.4, out - 0.1, size(d)], ...(BUILDINGS[b.type].cat === 'extraction' ? [] : [[a, 0.3, lay, size(a)]])); if (b.lvl >= 6) P.push([c, lay, lay, size(c)]);
}
/** Sorties de fumée d'un bâtiment, à sa taille. */
export function smokeOf(b) { const own = ownSmoke(b, lookOf(b.lvl)); if (own) return own.length ? own : undefined; const full = fullSmoke(b); if (full) return full; const l = SMOKE[b.type]; if (!l || !b.w || b.w === 2 || b.type === 'nucleaire') return l; const k = GROW[b.w]; const off = b.w === 3 ? -0.42 : -0.5; return l.map(([x, y, z]) => [x * k + off, y * k, z * k + off]); }
/** Sommets d'où s'échappe de la fumée quand le bâtiment travaille. */
export const SMOKE = { centrale: [[1.2, 2.95, -1.05]], biomasse: [[1.05, 2.5, -1.25]], gaz: [[-0.95, 2.75, -0.9], [0.05, 2.75, -0.9]], incinerateur: [[1.35, 3.4, -1.2]], nucleaire: [[1.95, 4.8, -1.6], [1.6, 4.8, -1.4], [2.3, 4.8, -1.7]], acierie: [[1.35, 3.4, -1.3], [1.35, 3.0, -0.55]], cuisine: [[0.5, 2.5, -1.05]], cimenterie: [[1.25, 2.1, -1.1]], fonderie: [[1.35, 3.0, -1.2]], usine_alu: [[1.4, 3.0, -1.35]], verrerie: [[-0.85, 2.6, -0.5]] };
