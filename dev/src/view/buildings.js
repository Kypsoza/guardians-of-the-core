// Composition de chaque bâtiment : pièces du paquet de modèles et pièces provençales faites sur mesure.
// Une pièce : [modèle, x, z, { w: largeur, h: hauteur, s: échelle, rot, y, sq: étirement }].
import { Shape } from './geo.js';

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
function plot() { const g = new Shape(); g.box(0, 0, 0, 3.72, 0.1, 3.72, 0xf6efe0, 0.04); g.box(0, 0.1, 0, 3.42, 0.02, 3.42, 0xe2d7c1); return g; }
function garden() { const g = new Shape(); g.box(0, 0, 0, 3.72, 0.1, 3.72, 0xf6efe0, 0.04); g.box(0, 0.1, 0, 3.42, 0.02, 3.42, 0x9ccb57); g.box(0, 0.12, 0.95, 0.42, 0.015, 1.5, 0xe9dcc0); return g; }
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
  'p/plot': plot, 'p/garden': garden, 'p/house0': () => house(0), 'p/house1': () => house(1), 'p/house2': () => house(2, 2), 'p/house3': () => house(3), 'p/flats': flats, 'p/hall': townhall, 'p/cypress': cypress, 'p/plane': plane, 'p/olive': olive,
  'p/lavender': lavender, 'p/wheat': wheat, 'p/silo': silo, 'p/barn': barn, 'p/kitchen': kitchen, 'p/pit': quarryPit, 'p/mine': mineShaft, 'p/headframe': headframe, 'p/lab': lab, 'p/depot': depot, 'p/pump': pump, 'p/solarrow': solarRow, 'p/person': () => person(0x2678dc), 'p/person2': () => person(0xe8823a), 'p/person3': () => person(0x4b9c8e), 'p/solar': solar,
};

const S1 = { s: 1 };
/** Liste des pièces d'un bâtiment selon son type, son niveau et son numéro (variantes stables). */
export function parts(b) {
  const v = b.id % 4; const up = b.lvl > 1; const P = [];
  const add = (m, x, z, o = S1) => P.push([m, x, z, o]);
  switch (b.type) {
    case 'mairie': add('p/plot', 0, 0); add('p/hall', 0, -0.35); add('fan/fountain-round', 0, 1.12, { w: 0.95 }); add('p/plane', -1.25, 1.1, { s: 0.85 }); add('p/plane', 1.25, 1.1, { s: 0.85 }); break;
    case 'residence':
      add('p/garden', 0, 0);
      if (b.act === 2) { add('p/flats', 0, -0.25); add('com/detail-parasol-a', -1.15, 1.25, { w: 0.75 }); add('p/plane', 1.2, 1.15, { s: 0.75 }); add('p/cypress', 1.5, -1.45, { s: 0.7 }); } else {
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
    default: add('p/plot', 0, 0);
  }
  return P;
}
/** Sommets d'où s'échappe de la fumée quand le bâtiment travaille. */
export const SMOKE = { centrale: [[1.2, 2.35, -1.05]], acierie: [[1.35, 3.4, -1.3], [1.35, 3.0, -0.55]], cuisine: [[0.5, 2.5, -1.05]], cimenterie: [[1.25, 2.1, -1.1]] };
