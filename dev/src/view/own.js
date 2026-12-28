// Un dessin par métier : deux bâtiments différents ne se ressemblent jamais, même de loin.
// Chaque usine montre ce qu'elle fabrique, en grand. Dessins à leur vraie taille, socle compris à part :
// une case vaut 2 unités. Un bâtiment posé plus petit autrefois garde sa surface, son dessin est réduit.
import { shed, chimney, silo, heap, gantry, fence, round } from './plots.js';
import { WHITE, DARK, NAVY, PANE, GOLD, RED, STEEL, GREY, WOOD, CREAM, BRICK, COPPER, GLOW, VIOLET, PI, TAU, S, lay, lean, drum, hoop, gear, belt, crate, cart, rails, crystal, mast } from './kit.js';
import { ABROAD } from './own2.js';
import { TOWN } from './own3.js';

// --- Extraction (3 × 3, l'uranium 4 × 4)
/** Cuivre : cratère en spirale, lac turquoise, pelle géante. */
function copperMine() {
  const g = S(); const C = [0xb8764a, 0xc98658, 0xa86a40, 0xd69a68]; for (let i = 0; i < 4; i += 1) { const r = 2.55 - i * 0.42; const y = 1.15 - i * 0.26; for (let q = 0; q < 26; q += 1) { const a = (q / 26) * TAU; if (a > 0.45 && a < 1.15) continue; const b = a + TAU / 26; const h = y + Math.sin(a * 3 + i) * 0.05; const P = (t, rr, yy) => [Math.cos(t) * rr, yy, Math.sin(t) * rr]; g.quad(P(a, r - 0.42, h), P(b, r - 0.42, h), P(b, r, h), P(a, r, h), C[i]).quad(P(b, r - 0.42, 0), P(a, r - 0.42, 0), P(a, r - 0.42, h), P(b, r - 0.42, h), C[(i + 1) % 4]); if (!i) g.quad(P(a, r, 0), P(b, r, 0), P(b, r, h), P(a, r, h), C[1]); } }
  g.cyl(-0.05, 0.06, -0.05, 0.95, 0.95, 0.06, 0x1fb5a8, 22); for (const [a, h] of [[2.4, 0.5], [3.4, 0.42], [4.6, 0.55], [5.6, 0.4]]) crystal(g, Math.cos(a) * 1.75, 0.6, Math.sin(a) * 1.75, h, 0x2fc4a4, 0.2);
  g.box(1.45, 0.15, 1.45, 0.7, 0.22, 0.9, 0x20283a, 0.04).box(1.45, 0.37, 1.45, 0.66, 0.5, 0.62, GOLD, 0.05).box(1.3, 0.55, 1.78, 0.3, 0.28, 0.02, PANE).add(lean(S().box(0.65, 0, 0, 1.3, 0.16, 0.16, GOLD), 0.75), 1.1, 0.7, 1.45, PI).add(lean(S().box(0.45, 0, 0, 0.9, 0.13, 0.13, GOLD), -0.7), 0.2, 1.55, 1.45, PI); return g.box(-0.42, 0.72, 1.45, 0.4, 0.34, 0.4, DARK, 0.04);
}
/** Charbon : grand terril noir, tour de lavage sur pieds, deux tapis, wagons. */
function coalMine() {
  const g = S(); heap(g, -1.35, -1.25, 1.35, 1.75, 0x2b2d34); heap(g, -0.4, -1.9, 0.75, 0.9, 0x3a3d46); for (const [x, z] of [[0.75, -1.7], [2.05, -1.7], [0.75, -0.5], [2.05, -0.5]]) g.box(x, 0, z, 0.16, 1.1, 0.16, DARK);
  g.box(1.4, 1.1, -1.1, 1.7, 1.5, 1.6, 0x5b6470, 0.04).gable(1.4, 2.6, -1.1, 1.7, 1.6, 0.5, 0xd8663a, 0.12, 0x5b6470); for (const x of [0.95, 1.4, 1.85]) g.box(x, 1.7, -0.29, 0.28, 0.4, 0.03, 0xfff0b8); belt(g, -1.3, 1.55, 0.75, 2.3, -1.2, 0x2b2d34); g.cyl(1.4, 0.62, -1.1, 0.12, 0.5, 0.5, GREY, 10);
  rails(g, -2.4, 2.4, 1.0); for (const x of [-1.5, -0.7, 0.1]) cart(g, x, 1.0, 0xd83a3a, 0x24262c); heap(g, 1.8, 2.0, 0.55, 0.45, 0x2b2d34); return g.box(-1.9, 0, 2.0, 0.8, 0.7, 0.7, 0xfff3d8, 0.03).box(-1.9, 0.7, 2.0, 0.92, 0.09, 0.82, 0xd8663a);
}
/** Bauxite : terre rouge en gradins, roue à godets. */
function redMine() {
  const g = S(); const C = [0xd4623a, 0xc4532e, 0xe07a4c]; for (let i = 0; i < 4; i += 1) g.box(0 - i * 0.12, i * 0.42, -1.85 + -0.1 * i + i * 0.12, 5.0 - i * 0.9, 0.42, 1.5 - i * 0.28, C[i % 3], 0.06); g.box(0.1, 0, -0.7, 4.6, 0.16, 0.9, C[2], 0.04);
  const w = S(); w.torus(0, 0.72, 0.09, GOLD, 18, 6).cyl(0, -0.1, 0, 0.16, 0.16, 0.2, DARK, 10); round(9, (a) => w.box(Math.cos(a) * 0.82, -0.14, Math.sin(a) * 0.82, 0.28, 0.28, 0.28, 0x8c97a8, 0.03)); round(4, (a) => w.box(Math.cos(a) * 0.36, -0.03, Math.sin(a) * 0.36, Math.abs(Math.cos(a)) * 0.6 + 0.07, 0.06, Math.abs(Math.sin(a)) * 0.6 + 0.07, GOLD)); g.add(lay(w, 'z'), -1.25, 1.0, 0.35);
  g.add(lean(S().box(1.1, 0, 0, 2.2, 0.16, 0.2, GOLD), 0.32), -1.25, 1.0, 0.62).box(0.85, 0.3, 0.6, 1.1, 0.6, 0.8, 0xf6f8fa, 0.04).box(0.85, 0.9, 0.6, 0.7, 0.55, 0.6, GOLD, 0.04).box(1.21, 1.02, 0.6, 0.02, 0.28, 0.4, PANE); for (const s of [0.18, 1.02]) g.box(0.85, 0, s, 1.4, 0.3, 0.26, 0x20283a, 0.05);
  belt(g, 1.2, 0.8, 2.3, 1.25, 1.35, 0xc4532e, 0.3); heap(g, 2.0, 2.0, 0.6, 0.6, C[0]); return heap(g, -1.9, 1.95, 0.7, 0.55, C[1]);
}
/** Niobium : tour d'extraction en béton, haute et bleue, avec ses deux molettes. */
function blueMine() {
  const g = S(); g.box(-0.7, 0, -0.9, 1.5, 3.4, 1.4, 0xe8edf3, 0.05).box(-0.7, 2.5, -0.9, 1.56, 0.5, 1.46, 0x3f6fd0).box(-0.7, 3.4, -0.9, 1.9, 0.16, 1.8, 0x33415c, 0.03); for (const z of [-1.3, -0.5]) { hoop(g, -0.7, 4.0, z, 0.48, 0.07, 0x3f6fd0); g.box(-0.7, 3.97, z, 0.95, 0.05, 0.05, STEEL).box(-0.7, 3.53, z, 0.05, 0.95, 0.05, STEEL); } for (const x of [-1.15, -0.25]) g.box(x, 3.5, -0.9, 0.1, 0.55, 1.1, STEEL);
  shed(g, 1.35, -1.3, 1.9, 1.9, 1.2, { band: 0x3f6fd0, roof: 'gable', top: 0x3f6fd0, doors: 1, panes: 0 }); belt(g, 0.1, 0.5, 1.5, 1.3, 0.35, 0x9db8f0, 0.3); for (const [x, z, h, a] of [[1.6, 1.5, 1.0, 0.15], [2.0, 1.8, 0.7, -0.3], [1.25, 1.8, 0.75, 0.35], [1.7, 2.1, 0.5, 0]]) crystal(g, x, 0, z, h, 0x9db8f0, a);
  cart(g, -1.4, 1.6, 0x3f6fd0, 0x9db8f0); cart(g, -0.5, 1.6, 0x3f6fd0, 0x9db8f0); return rails(g, -2.3, 0.6, 1.6);
}
/** Tungstène : galerie dans une falaise pointue, cristaux blancs. */
function peakMine() {
  const g = S(); const C = [0x5b606b, 0x6b717d, 0x4c515b]; for (const [x, z, r, h, c] of [[-0.8, -1.2, 1.45, 3.3, 0], [0.9, -1.5, 1.15, 2.4, 1], [-1.9, -0.5, 0.75, 1.4, 2], [1.9, -0.9, 0.7, 1.3, 0]]) { g.cyl(x, 0, z, r, r * 0.12, h, C[c], 7); g.cyl(x, h * 0.72, z, r * 0.37, r * 0.1, h * 0.29, 0xf4f8fb, 7); }
  drum(g, -0.4, 0.45, 0.05, 0.62, 0.5, 0x9b8058); drum(g, -0.4, 0.45, 0.32, 0.48, 0.02, 0x1a1c22); g.box(-0.4, 0, 0.05, 1.24, 0.45, 0.5, 0x9b8058).box(-0.4, 0, 0.32, 0.96, 0.46, 0.03, 0x1a1c22); g.add(rails(S(), -1.1, 1.1, 0), -0.4, 0, 1.4, PI / 2); g.add(cart(S(), 0, 0, GOLD, 0xffffff), -0.4, 0.05, 1.3, PI / 2);
  for (const [x, z, h, a] of [[1.35, 0.6, 1.1, 0.12], [1.75, 0.85, 0.8, -0.28], [1.0, 0.9, 0.75, 0.32], [1.4, 1.15, 0.5, 0], [-1.9, 0.9, 0.7, 0.2], [-1.6, 1.15, 0.45, -0.2]]) crystal(g, x, 0, z, h, 0xf6f8fa, a); g.box(1.7, 0, 2.1, 0.8, 0.75, 0.7, GOLD, 0.03).box(1.7, 0.75, 2.1, 0.95, 0.09, 0.85, DARK); return g;
}
/** Terres rares : bassins ronds de toutes les couleurs. */
function rareMine() {
  const g = S(); const C = [[-1.5, -0.2, 0.85, 0x9a5fd0], [0.35, 0.5, 0.85, 0xf28a3c], [-1.25, 1.75, 0.7, 0x35b58a], [1.95, 1.65, 0.62, 0xf26d8f], [0.35, 2.05, 0.5, 0xffd23f]]; for (const [x, z, r, h] of C) g.cyl(x, 0, z, r + 0.1, r, 0.42, 0xe6dfcf, 20).cyl(x, 0.42, z, r - 0.08, r - 0.08, 0.02, h, 20).box(x, 0.46, z, r * 1.9, 0.05, 0.09, GOLD).cyl(x, 0.42, z, 0.09, 0.09, 0.22, DARK, 8);
  shed(g, 0.3, -1.75, 3.6, 1.3, 1.5, { wall: WHITE, band: VIOLET, roof: 'saw', top: VIOLET, panes: 4 }); chimney(g, 2.4, -1.9, 2.6, 0.2, 0xf0ede4, VIOLET); for (const [i, h] of [0x9a5fd0, 0xf28a3c, 0x35b58a].entries()) silo(g, 1.75 + (i % 2) * 0.62, -0.75 + Math.floor(i / 2) * 0.62, 1.1, 0.26, WHITE, h); return g.box(-0.55, 0.16, 0.1, 0.12, 0.1, 1.4, STEEL);
}
/** Uranium : deux dômes gardés, fûts jaunes, clôture. 4 × 4. */
function yellowMine() {
  const g = S(); for (const [x, z, r] of [[-1.5, -1.4, 1.35], [1.3, -1.9, 0.95]]) { g.cyl(x, 0, z, r, r, 0.4, 0xd9d3bf, 24).ball(x, 0.4, z, r * 0.98, 0xe9e4d0, r * 0.75, 18).cyl(x, 0.28, z, r + 0.04, r + 0.04, 0.16, 0xc6d62f, 24, false).box(x, 0, z + r * 0.9, 0.7, 0.7, 0.5, DARK, 0.03).box(x, 0.7, z + r * 0.9, 0.8, 0.08, 0.6, 0xc6d62f); g.cyl(x, 0.4 + r * 0.72, z, 0.14, 0.14, 0.3, STEEL, 9); }
  mast(g, 2.6, 0.2, 2.6, 0.36, 0xc6d62f, WHITE); g.box(2.6, 2.6, 0.2, 0.7, 0.16, 0.7, DARK); for (let i = 0; i < 8; i += 1) { const x = -2.6 + (i % 4) * 0.42; const z = 1.4 + Math.floor(i / 4) * 0.45; g.cyl(x, 0, z, 0.18, 0.18, 0.46, 0xffd23f, 12).cyl(x, 0.18, z, 0.185, 0.185, 0.1, DARK, 12, false); } for (let i = 0; i < 3; i += 1) g.cyl(-2.4 + i * 0.42, 0.46, 1.6, 0.18, 0.18, 0.46, 0xffd23f, 12);
  g.box(0.9, 0, 1.0, 1.4, 0.95, 0.9, WHITE, 0.03).box(0.9, 0.95, 1.0, 1.55, 0.1, 1.05, 0x9ccf3a).box(0.9, 0.3, 1.46, 0.4, 0.6, 0.02, DARK).box(1.3, 0.45, 1.46, 0.25, 0.25, 0.02, PANE); return fence(g, 4, 4, 0xffd23f);
}

// --- Usines (2 × 2)
/** Structures : une charpente orange en plein montage, sous sa grue. */
function frameShop() {
  const g = S(); const O = 0xe8702a; g.box(-0.1, 0, -0.55, 2.9, 0.1, 1.9, 0xb9c2cc); for (const x of [-1.45, -0.55, 0.35, 1.25]) { for (const z of [-1.4, 0.3]) g.box(x, 0.1, z, 0.16, 1.7, 0.16, O); g.box(x, 1.8, -0.55, 0.16, 0.16, 1.86, O); } for (const y of [0.95, 1.8]) for (const z of [-1.4, 0.3]) g.box(-0.1, y, z, 2.86, 0.13, 0.13, O); for (const z of [-0.98, -0.12]) g.box(-0.1, 1.86, z, 2.86, 0.09, 0.1, 0xf0914e);
  g.box(-1.0, 0.1, -0.55, 0.82, 1.62, 1.6, 0x7b8796).box(-1.0, 0.1, 0.27, 0.6, 1.0, 0.04, NAVY).box(-1.0, 1.96, -0.55, 1.1, 0.1, 1.96, 0x5b6470, 0.02).box(0.8, 0.1, -0.7, 0.6, 0.45, 1.0, STEEL, 0.03).ball(0.8, 0.62, -0.5, 0.13, GLOW, 0.12, 7);
  gantry(g, 0.15, 1.15, 2.4, 0.7, 1.15); for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3 - j; i += 1) g.box(-0.2, j * 0.17, 0.95 + i * 0.2 + j * 0.1, 1.7, 0.13, 0.14, j % 2 ? O : 0xb0563a); return g;
}
/** Outillage : atelier rouge, avec un marteau et une clé géants. */
function toolShop() {
  const g = S(); shed(g, -0.2, -0.65, 2.7, 1.7, 1.25, { wall: 0xe9dcc4, band: RED, top: 0xb8322c, doors: 2 }); g.add(lean(S().box(0, 0, 0, 0.16, 1.7, 0.16, 0xc98f52).box(0, 1.6, 0, 0.85, 0.36, 0.36, 0x5b6470, 0.05).box(-0.5, 1.68, 0, 0.18, 0.2, 0.3, 0x47546c), -0.5), -0.75, 1.25, -0.6); const k = S().box(0, 0, 0, 0.18, 1.35, 0.1, STEEL); hoop(k, 0, 1.55, 0, 0.25, 0.09, STEEL, 'z', 12, PI * 0.9, PI * 2.45); hoop(k, 0, -0.1, 0, 0.18, 0.08, STEEL, 'z', 12); g.add(lean(k, 0.55), 0.75, 1.45, -0.55);
  g.box(-1.0, 0, 1.05, 0.95, 0.4, 0.5, RED, 0.04).box(-1.0, 0.4, 1.05, 0.85, 0.12, 0.4, 0xb8322c, 0.03).box(-1.0, 0.6, 1.05, 0.5, 0.07, 0.08, DARK); for (const x of [-1.2, -0.8]) g.box(x, 0.5, 1.05, 0.06, 0.12, 0.08, DARK); for (let i = 0; i < 4; i += 1) g.box(0.4 + i * 0.3, 0.1, 1.1, 0.1, 0.55 + (i % 2) * 0.15, 0.06, WOOD).box(0.4 + i * 0.3, 0.62 + (i % 2) * 0.15, 1.1, 0.24, 0.14, 0.1, i % 2 ? RED : STEEL); return g.box(0.85, 0, 1.1, 1.3, 0.12, 0.35, DARK);
}
/** Menuiserie : halle en bois et chaise géante. */
function joinery() {
  const g = S(); const W = [0xd9a15f, 0xc98f4e]; g.box(-0.45, 0, -0.65, 2.3, 1.2, 1.7, W[0]); for (let x = -1.5; x < 0.7; x += 0.3) g.box(x, 0, 0.21, 0.14, 1.2, 0.04, W[1]); g.gable(-0.45, 1.2, -0.65, 2.3, 1.7, 0.75, 0xe9b13a, 0.16, W[0]).box(-0.45, 0, 0.24, 0.8, 0.85, 0.05, 0x7d4b2a); for (let z = -1.3; z < 0.1; z += 0.35) g.box(0.71, 0.0, z, 0.04, 1.2, 0.16, W[1]);
  const c = S(); for (const [x, z, h] of [[-0.3, 0.3, 0.75], [0.3, 0.3, 0.75], [-0.3, -0.3, 1.75], [0.3, -0.3, 1.75]]) c.box(x, 0, z, 0.12, h, 0.12, 0xc77d3a); c.box(0, 0.72, 0, 0.78, 0.12, 0.78, 0xe0953f, 0.03); for (const y of [1.05, 1.35, 1.62]) c.box(0, y, -0.3, 0.6, 0.14, 0.07, 0xe0953f); g.add(c, 1.15, 0, 0.75, -0.5);
  for (let j = 0; j < 3; j += 1) g.box(-1.05, j * 0.14, 1.1, 1.1, 0.12, 0.5, j % 2 ? 0xe8bd80 : 0xd9a15f); hoop(g, -0.05, 0.42, 1.05, 0.3, 0.05, STEEL, 'z', 14); return drum(g, -0.05, 0.42, 1.05, 0.3, 0.05, STEEL).box(-0.05, 0, 1.05, 0.7, 0.3, 0.5, 0x5b6470, 0.03);
}
/** Textile : toits en dents de scie roses, bobines et tissus qui sèchent. */
function textileMill() {
  const g = S(); shed(g, -0.25, -0.7, 2.8, 1.6, 1.15, { wall: 0xfdf3ee, band: 0xf26d8f, roof: 'saw', top: 0xd85a86, panes: 4 }); for (const [x, h] of [[1.35, 0x35a5d8], [1.35, 0xffc21f]].entries()) { const z = -0.95 + x * 0.85; g.cyl(1.38, 0, z, 0.36, 0.36, 0.1, WOOD, 14).cyl(1.38, 0.1, z, 0.24, 0.24, 0.62, h[1], 14).cyl(1.38, 0.72, z, 0.36, 0.36, 0.1, WOOD, 14); }
  for (const x of [-1.5, 0.75]) g.box(x, 0, 0.95, 0.07, 1.05, 0.07, WOOD); g.box(-0.37, 1.0, 0.95, 2.3, 0.04, 0.04, WOOD); [0xf26d8f, 0xffd166, 0x35a58f, 0x7b57c4].forEach((h, i) => g.box(-1.2 + i * 0.52, 0.25, 0.95, 0.44, 0.76, 0.04, h)); [0x7b57c4, 0xf26d8f, 0x35a5d8].forEach((h, i) => g.add(lay(S().cyl(0, 0, 0, 0.14, 0.14, 0.8, h, 10), 'x'), -0.4, i === 2 ? 0.36 : 0.14, 1.32 + (i === 2 ? 0.14 : i * 0.29))); return g;
}
/** Tri : quatre grands bacs de couleur et un tapis qui les remplit. */
function sorter() {
  const g = S(); const C = [0xffc21f, 0x2f74c8, 0x4f9f4a, 0x8c97a8]; C.forEach((h, i) => { const x = -1.2 + i * 0.8; g.box(x, 0, -1.2, 0.72, 0.95, 0.72, h, 0.03).box(x, 0.95, -1.2, 0.56, 0.02, 0.56, NAVY); g.ball(x - 0.1, 0.98, -1.25, 0.2, h, 0.16, 6).ball(x + 0.14, 0.98, -1.1, 0.16, WHITE, 0.14, 6); for (const s of [-1, 1]) g.box(x + s * 0.2, 0.35, -0.83, 0.07, 0.3, 0.02, WHITE); }); g.box(0, 1.35, -0.62, 3.2, 0.09, 0.4, NAVY).box(0, 1.3, -0.4, 3.2, 0.2, 0.05, 0x4f9f4a); for (const x of [-1.5, 0, 1.5]) g.box(x, 0, -0.6, 0.1, 1.3, 0.1, STEEL); for (let i = 0; i < 6; i += 1) g.box(-1.3 + i * 0.5, 1.44, -0.62, 0.22, 0.16, 0.2, C[(i * 3) % 4], 0.03);
  belt(g, -1.4, 0.35, 0.55, 1.35, 0.15, 0xc9975e, 0.4); g.box(1.1, 0, 0.5, 1.0, 1.0, 0.9, 0xdff0e4, 0.03).box(1.1, 1.0, 0.5, 1.12, 0.1, 1.02, 0x4f9f4a).box(1.1, 0.4, 0.96, 0.6, 0.35, 0.02, PANE); heap(g, -1.25, 0.95, 0.5, 0.42, 0xb8a58a); for (const [x, z, h] of [[-1.35, 0.9, 0xffc21f], [-1.1, 1.05, 0x2f74c8], [-1.2, 0.75, RED]]) crate(g, x, z, 0.16, h, 0.3); return g;
}
/** Incinérateur (3 × 3) : façade de carreaux de couleur, cheminée à boule dorée. */
function burner() {
  const g = S(); const C = [0xd83a3a, 0x2f74c8, 0xffc21f, 0x35a58f, 0xffffff]; g.box(-0.6, 0, -0.9, 3.4, 1.7, 2.6, 0xf4f1e8, 0.04).box(-1.2, 1.7, -1.2, 1.9, 1.0, 1.7, 0xf4f1e8, 0.04).box(-1.2, 2.7, -1.2, 2.0, 0.1, 1.8, 0x35a58f).box(0.45, 1.7, -0.9, 1.3, 0.1, 2.66, 0x35a58f); for (let i = 0; i < 9; i += 1) for (let j = 0; j < 4; j += 1) if ((i * 7 + j * 5) % 3) g.box(-2.1 + i * 0.38, 0.2 + j * 0.38, 0.41, 0.28 - (i % 2) * 0.06, 0.28 - (j % 2) * 0.05, 0.03, C[(i * 3 + j * 2) % 5]); for (let i = 0; i < 5; i += 1) for (let j = 0; j < 4; j += 1) if ((i + j * 2) % 3) g.box(1.11, 0.2 + j * 0.38, -1.9 + i * 0.45, 0.03, 0.26, 0.28, C[(i + j) % 5]);
  g.cyl(1.9, 0, -1.6, 0.4, 0.3, 4.2, 0xf4f1e8, 16).cyl(1.9, 1.2, -1.6, 0.41, 0.39, 0.3, 0x2f74c8, 16, false).cyl(1.9, 2.0, -1.6, 0.38, 0.36, 0.3, 0xd83a3a, 16, false).ball(1.9, 3.2, -1.6, 0.68, 0xf0b92a, 0.55, 14).cyl(1.9, 4.2, -1.6, 0.34, 0.34, 0.1, DARK, 14);
  g.box(-1.3, 0, 1.0, 1.4, 0.9, 1.0, 0x35a58f, 0.03).box(-1.3, 0, 1.52, 0.9, 0.7, 0.03, NAVY); heap(g, 0.6, 1.2, 0.6, 0.45, 0x8f7f68); for (const [x, z, h] of [[0.45, 1.3, RED], [0.8, 1.1, 0x2f74c8], [0.55, 0.95, 0xffc21f]]) crate(g, x, z, 0.2, h, 0.3); return g;
}
/** Plastique : silos de granulés aux couleurs vives, halle en vague. */
function plasticWorks() {
  const g = S(); [0xf26d8f, 0xffc21f, 0x35b5d8].forEach((h, i) => { const x = 1.2; const z = -1.25 + i * 0.85; for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) g.box(x + a, 0, z + b, 0.06, 0.6, 0.06, STEEL); g.cyl(x, 0.35, z, 0.1, 0.36, 0.35, h, 14).cyl(x, 0.7, z, 0.36, 0.36, 1.1, h, 14).ball(x, 1.8, z, 0.36, h, 0.2, 10).cyl(x, 1.1, z, 0.37, 0.37, 0.12, WHITE, 14, false); });
  g.box(-0.55, 0, -0.75, 2.1, 0.9, 1.6, WHITE, 0.03); for (let i = 0; i < 3; i += 1) g.add(lay(S().cyl(0, 0, 0, 0.36, 0.36, 1.7, [0x7bd0e8, 0xf9a8bd, 0xffdc7a][i], 14), 'z'), -1.23 + i * 0.7, 0.9, -1.6); for (const x of [-1.2, -0.5, 0.2]) g.box(x, 0.25, 0.06, 0.42, 0.45, 0.03, PANE);
  const duck = 0xffd23f; g.cyl(-1.0, 0, 1.0, 0.55, 0.5, 0.16, 0x35b5d8, 16).ball(-1.05, 0.42, 1.0, 0.36, duck, 0.26, 10).ball(-0.8, 0.8, 1.0, 0.22, duck, 0.21, 9).box(-0.55, 0.74, 1.0, 0.16, 0.08, 0.18, 0xff8a3c).ball(-0.68, 0.87, 1.13, 0.04, NAVY, 0.04, 5); [0xf26d8f, 0x35b5d8, 0x5fc26a, 0xffc21f].forEach((h, i) => g.cyl(0.1 + (i % 2) * 0.4, 0, 0.85 + Math.floor(i / 2) * 0.4, 0.17, 0.17, 0.36, h, 12)); return g;
}
/** Hélium : ballon géant et réservoirs couchés. */
function heliumWorks() {
  const g = S(); const V = 0x9a5fd0; g.ball(-0.75, 2.25, -0.6, 0.92, V, 1.05, 18).cyl(-0.75, 1.02, -0.6, 0.1, 0.26, 0.28, 0x7b45b0, 10).ball(-0.98, 2.65, -0.15, 0.2, 0xd9b8f2, 0.24, 7); for (const [x, z] of [[-1.35, -1.2], [-0.15, -1.2], [-1.35, 0], [-0.15, 0]]) g.quad([x - 0.02, 0, z], [x + 0.02, 0, z], [-0.73, 1.3, -0.6], [-0.77, 1.3, -0.6], DARK).quad([x + 0.02, 0, z], [x - 0.02, 0, z], [-0.77, 1.3, -0.6], [-0.73, 1.3, -0.6], DARK); g.cyl(-0.75, 0, -0.6, 0.85, 0.8, 0.14, 0xe8edf3, 20);
  for (let i = 0; i < 3; i += 1) { const z = -1.25 + i * 0.72; const y = 0.5; g.add(lay(S().cyl(0, 0, 0, 0.3, 0.3, 1.0, WHITE, 14).cyl(0, 0.4, 0, 0.31, 0.31, 0.2, V, 14, false), 'x'), 0.65, y, z).ball(0.65, y, z, 0.12, WHITE, 0.3, 8).ball(1.65, y, z, 0.12, WHITE, 0.3, 8); for (const x of [0.85, 1.45]) g.box(x, 0, z, 0.1, 0.26, 0.4, DARK); }
  g.box(-0.9, 0, 1.05, 1.2, 0.7, 0.7, WHITE, 0.03).box(-0.9, 0.7, 1.05, 1.32, 0.09, 0.82, V).box(-1.1, 0.22, 1.41, 0.5, 0.28, 0.02, PANE); for (let i = 0; i < 4; i += 1) g.cyl(0.2 + i * 0.28, 0, 1.2, 0.1, 0.1, 0.62, i % 2 ? V : 0xd9b8f2, 9).ball(0.2 + i * 0.28, 0.62, 1.2, 0.1, STEEL, 0.08, 7); return g;
}
/** Atelier 3D : une imprimante géante qui sort une petite maison. */
function printShop() {
  const g = S(); const P = 0xff7a3c; g.box(-0.15, 0, -0.35, 2.7, 0.16, 2.3, NAVY, 0.03); for (const x of [-1.4, 1.1]) for (const z of [-1.4, 0.7]) g.box(x, 0.16, z, 0.16, 2.1, 0.16, STEEL); for (const z of [-1.4, 0.7]) g.box(-0.15, 2.26, z, 2.7, 0.16, 0.16, VIOLET); for (const x of [-1.4, 1.1]) g.box(x, 2.26, -0.35, 0.16, 0.16, 2.3, VIOLET); g.box(-0.15, 1.78, -0.35, 2.4, 0.12, 0.14, GOLD).box(0.15, 1.6, -0.35, 0.42, 0.4, 0.42, WHITE, 0.04).cyl(0.15, 1.42, -0.35, 0.02, 0.09, 0.2, COPPER, 8);
  for (let i = 0; i < 6; i += 1) g.box(-0.15, 0.16 + i * 0.13, -0.35, 1.3 - (i % 2) * 0.03, 0.115, 1.05 - (i % 2) * 0.03, i % 2 ? 0xffa06a : P); for (let i = 0; i < 4; i += 1) g.box(-0.15, 0.94 + i * 0.12, -0.35, 1.3 - i * 0.3, 0.11, 1.05, i % 2 ? 0xffa06a : P); g.box(-0.15, 0.16, 0.18, 0.32, 0.5, 0.02, NAVY);
  g.box(1.4, 0.0, 1.2, 0.5, 0.9, 0.4, WHITE, 0.04).box(1.4, 0.5, 1.41, 0.34, 0.24, 0.02, 0x35c08a); [P, 0x35b5d8, 0x5fc26a].forEach((h, i) => { const x = -1.2 + i * 0.6; drum(g, x, 0.3, 1.25, 0.28, 0.24, h); drum(g, x, 0.3, 1.38, 0.3, 0.03, DARK); }); return g;
}
/** Verrerie : grand four en forme de bouteille et bocaux de couleur. */
function glassWorks() {
  const g = S(); const rows = [[0.0, 1.1, 1.05, 0.5], [0.5, 1.05, 0.85, 0.6], [1.1, 0.85, 0.5, 0.75], [1.85, 0.5, 0.34, 0.5], [2.35, 0.34, 0.34, 0.45]]; rows.forEach(([y, a, b, h], i) => g.cyl(-0.65, y, -0.6, a, b, h, i % 2 ? 0xc46a48 : BRICK, 20, i === 4)); g.cyl(-0.65, 2.78, -0.6, 0.38, 0.38, 0.08, DARK, 16); g.box(-0.65, 0, 0.42, 0.62, 0.62, 0.12, DARK).box(-0.65, 0.06, 0.49, 0.44, 0.44, 0.02, GLOW); g.box(0.42, 0, -0.35, 0.12, 0.5, 0.5, DARK).box(0.49, 0.06, -0.35, 0.02, 0.36, 0.36, GLOW);
  g.box(1.1, 0, -1.0, 1.1, 0.95, 1.2, 0xfaf3e4, 0.03).gable(1.1, 0.95, -1.0, 1.1, 1.2, 0.42, 0x4fb8c9, 0.1, 0xfaf3e4).box(1.1, 0.25, -0.39, 0.6, 0.45, 0.03, PANE); const jar = (x, z, s, h) => g.cyl(x, 0, z, 0.2 * s, 0.2 * s, 0.42 * s, h, 12).cyl(x, 0.42 * s, z, 0.2 * s, 0.08 * s, 0.14 * s, h, 12, false).cyl(x, 0.54 * s, z, 0.08 * s, 0.08 * s, 0.22 * s, h, 10); jar(1.35, 0.55, 1.35, 0x35b58a); jar(0.85, 0.95, 1.1, 0xf2a13c); jar(1.45, 1.2, 0.95, 0x4f9fe0); jar(-0.1, 1.2, 0.9, 0xe86a8c); return heap(g, -1.2, 1.15, 0.45, 0.4, 0xf0dca0);
}
/** Champ de fibres : grange blanche et verte, coton géant, balles rondes. */
function cottonFarm() {
  const g = S(); g.box(-0.6, 0, -0.65, 1.9, 0.85, 1.6, 0xfafaf5, 0.02); const X = 1.05; for (const s of [1, -1]) { const a = [[0.85, 0.92], [1.35, 0.6], [1.62, 0]]; for (let i = 0; i < 2; i += 1) { const [y0, z0] = a[i]; const [y1, z1] = a[i + 1]; const q = [[-0.6 - X, y0, -0.65 + s * z0], [-0.6 + X, y0, -0.65 + s * z0], [-0.6 + X, y1, -0.65 + s * z1], [-0.6 - X, y1, -0.65 + s * z1]]; if (s > 0) g.quad(...q, i ? 0x5f9f6a : 0x4f8f5c); else g.quad(q[1], q[0], q[3], q[2], i ? 0x5f9f6a : 0x4f8f5c); } }
  for (const s of [-0.95, 0.95]) { const x = -0.6 + s; g.box(x, 0.85, -0.65, 0.02, 0.5, 1.25, 0xfafaf5).box(x, 1.35, -0.65, 0.02, 0.18, 0.6, 0xfafaf5); } g.box(-0.6, 0, 0.16, 0.7, 0.68, 0.03, 0x4f8f5c).box(-0.6, 0.32, 0.18, 0.7, 0.05, 0.02, WHITE);
  g.cyl(1.15, 0, 0.1, 0.08, 0.06, 0.9, 0x6f9a55, 7); for (const [x, y, z] of [[0, 1.2, 0], [0.26, 1.02, 0.12], [-0.24, 1.02, 0.14], [0.05, 1.0, -0.24]]) g.ball(1.15 + x, y, 0.1 + z, 0.28, 0xffffff, 0.25, 9); round(4, (a) => g.quad([1.15, 0.72, 0.1], [1.15 + Math.cos(a) * 0.5, 0.95, 0.1 + Math.sin(a) * 0.5], [1.15 + Math.cos(a + 0.4) * 0.3, 0.9, 0.1 + Math.sin(a + 0.4) * 0.3], [1.15, 0.72, 0.1], 0x6f9a55)); for (const [x, z] of [[-1.2, 1.05], [-0.55, 1.15]]) drum(g, x, 0.32, z, 0.32, 0.5, 0xfffdf5, 'x'); return drum(g, 1.2, 0.3, 1.2, 0.3, 0.45, 0xfffdf5, 'x');
}

// --- Usines (3 × 3)
/** Cimenterie : long four couché, tour de cuisson, silos gris. */
function cementWorks() {
  const g = S(); mast(g, -1.75, -1.7, 3.6, 0.5, 0xd5dbe2, 0xaab4c0); for (const [y, r] of [[2.7, 0.46], [1.7, 0.5]]) g.cyl(-1.75, y - 0.45, -1.7, 0.12, r, 0.45, CREAM, 14).cyl(-1.75, y, -1.7, r, r, 0.45, CREAM, 14); const k = S().cyl(0, 0, 0, 0.36, 0.36, 3.2, 0xb9a88c, 18); for (const y of [0.4, 1.5, 2.6]) k.cyl(0, y, 0, 0.43, 0.43, 0.16, DARK, 18); g.add(lean(lay(k, 'x'), -0.13), -1.35, 1.35, -1.6); for (const [x, h] of [[-0.8, 0.82], [0.3, 0.68], [1.35, 0.55]]) g.box(x, 0, -1.6, 0.36, h, 0.8, 0xc9c2b2, 0.02); g.box(2.05, 0, -1.6, 0.6, 1.4, 1.0, CREAM, 0.03).box(1.76, 0.6, -1.6, 0.04, 0.4, 0.4, GLOW);
  for (let i = 0; i < 3; i += 1) silo(g, -1.75 + i * 1.02, -0.05, 1.9, 0.46, 0xd9d5ca, 0x8c97a8); g.box(-0.73, 2.35, -0.05, 2.6, 0.12, 0.22, GOLD); g.box(1.7, 0, 0.1, 1.2, 1.0, 1.1, CREAM, 0.03).box(1.7, 1.0, 0.1, 1.32, 0.1, 1.22, 0x8c97a8).box(1.7, 0, 0.66, 0.7, 0.7, 0.03, DARK);
  for (let j = 0; j < 3; j += 1) for (let i = 0; i < 4 - j; i += 1) g.box(-2.0 + i * 0.44 + j * 0.22, j * 0.24, 1.6, 0.4, 0.22, 0.6, j % 2 ? 0xe0dccf : 0xcfc9b8, 0.05); heap(g, 1.6, 1.9, 0.65, 0.55, 0xcfc8b8); return g;
}
/** Mécanique : halle bleue, engrenages géants sur le toit. */
function gearWorks() {
  const g = S(); shed(g, -0.2, -1.1, 4.4, 2.4, 1.7, { wall: 0xdfe7f0, band: 0x2456b8, top: 0x33518f, panes: 5 }); gear(g, -1.0, 1.82, -1.1, 0.82, 0.3, GOLD, DARK, 11, 'y'); gear(g, 0.72, 1.82, -0.9, 0.6, 0.3, 0xe8edf3, DARK, 9, 'y'); g.box(0.85, 1.8, -1.85, 1.6, 0.35, 0.5, PANE, 0.03);
  gear(g, -1.75, 0.72, 0.95, 0.56, 0.24, 0x8c97a8, GOLD, 10); g.box(-1.75, 0, 1.05, 0.5, 0.2, 0.5, DARK); const a = S().box(0, 0, 0, 0.7, 0.2, 0.7, DARK, 0.03).cyl(0, 0.2, 0, 0.22, 0.18, 0.5, 0xff8a3c, 12); a.add(lean(S().box(0, 0, 0, 0.18, 0.95, 0.2, 0xff8a3c, 0.03), 0.35), 0, 0.65, 0).add(lean(S().box(0, 0, 0, 0.15, 0.8, 0.16, 0xff8a3c, 0.03), 1.9), -0.32, 1.5, 0).box(-1.08, 1.05, 0, 0.12, 0.22, 0.3, DARK); g.add(a, 1.9, 0, 1.5); g.box(0.35, 0, 1.6, 1.7, 0.42, 0.7, 0x5b6470, 0.03).add(lay(S().cyl(0, 0, 0, 0.13, 0.13, 1.4, STEEL, 12), 'x'), -0.35, 0.55, 1.6); drum(g, 0.35, 0.6, 1.6, 0.26, 0.2, GOLD, 'x'); return g;
}
/** Fonderie : creuset géant qui verse son métal rouge. */
function foundry() {
  const g = S(); const B = 0x7a4436; g.box(-0.5, 0, -1.45, 3.9, 2.0, 1.9, B, 0.03).gable(-0.5, 2.0, -1.45, 3.9, 1.9, 0.7, 0x3f4350, 0.14, B); for (let i = 0; i < 4; i += 1) { const x = -1.9 + i * 0.93; g.box(x, 0.3, -0.49, 0.5, 1.0, 0.03, GLOW); drum(g, x, 1.3, -0.49, 0.25, 0.03, GLOW, 'z', 12); } chimney(g, 1.95, -2.0, 4.0, 0.3, BRICK, 0x3f4350); chimney(g, 1.95, -1.1, 3.4, 0.26, BRICK, 0x3f4350);
  for (const x of [-1.6, 0.4]) g.box(x, 0, 0.75, 0.2, 1.8, 0.5, GOLD, 0.03); g.box(-0.6, 1.7, 0.75, 2.2, 0.16, 0.24, GOLD); const c = S().cyl(0, -0.55, 0, 0.45, 0.62, 1.05, 0x4c515b, 18).cyl(0, 0.5, 0, 0.55, 0.55, 0.02, 0xffb43c, 18).cyl(0, 0.3, 0, 0.64, 0.64, 0.12, 0x2f3138, 18, false); g.add(lean(c, -0.55), -0.6, 1.25, 0.75); g.box(0.12, 0.3, 0.75, 0.13, 1.05, 0.13, GLOW).box(0.35, 0, 0.75, 1.2, 0.3, 0.8, 0x4c515b, 0.03).box(0.35, 0.3, 0.75, 1.0, 0.02, 0.6, 0xffb43c);
  for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3 - j; i += 1) g.box(1.7 + i * 0.32 + j * 0.16 - 0.3, j * 0.2, 1.9, 0.28, 0.18, 0.8, j === 2 ? GLOW : 0xc9d3dc, 0.03); return heap(g, -1.9, 2.0, 0.55, 0.45, 0x8a5a48);
}
/** Deutérium : quatre hautes colonnes bleues et leurs passerelles. */
function heavyWater() {
  const g = S(); const C = 0x3f9fe0; for (let i = 0; i < 4; i += 1) { const x = -1.75 + i * 1.05; const h = 3.7 - i * 0.55; g.cyl(x, 0, -1.4, 0.44, 0.38, 0.25, DARK, 16).cyl(x, 0.25, -1.4, 0.34, 0.34, h, i % 2 ? 0xe8f3fa : C, 16).ball(x, h + 0.25, -1.4, 0.34, i % 2 ? 0xe8f3fa : C, 0.22, 10); for (const y of [0.35, 0.65, 0.9]) g.cyl(x, h * y, -1.4, 0.52, 0.52, 0.07, STEEL, 16); if (i < 3) g.box(x + 0.52, h * 0.55, -1.4, 0.7, 0.09, 0.09, GOLD); }
  g.cyl(-1.35, 0, 0.6, 0.85, 0.85, 0.75, WHITE, 22).cyl(-1.35, 0.75, 0.6, 0.76, 0.76, 0.02, 0x4fc3f0, 22).cyl(-1.35, 0.3, 0.6, 0.86, 0.86, 0.16, C, 22, false); g.box(0.95, 0, 0.55, 2.3, 1.0, 1.1, WHITE, 0.04).box(0.95, 1.0, 0.55, 2.45, 0.1, 1.25, C); for (const x of [0.3, 0.95, 1.6]) g.box(x, 0.3, 1.11, 0.42, 0.4, 0.02, PANE);
  const d = S(); d.cyl(0, 0, 0, 0.34, 0.34, 0.18, NAVY, 14).ball(0, 0.62, 0, 0.42, 0x4fc3f0, 0.44, 12).cyl(0, 0.92, 0, 0.26, 0, 0.55, 0x4fc3f0, 12); g.add(d, 1.95, 0, 1.95); return g.box(-0.3, 0.06, 1.75, 2.8, 0.12, 0.12, C);
}
/** Tritium : bunker vert et rond, porte blindée, anneau lumineux. */
function tritiumVault() {
  const g = S(); const C = 0x3fae6a; const L = 0x9cf06a; g.cyl(-0.4, 0, -0.8, 2.0, 1.85, 0.75, 0xc9cdd2, 8).cyl(-0.4, 0.75, -0.8, 1.65, 1.45, 0.65, 0xdde1e6, 8).cyl(-0.4, 1.4, -0.8, 1.2, 0.95, 0.45, C, 8).cyl(-0.4, 0.66, -0.8, 1.9, 1.9, 0.12, C, 8, false); g.add(S().torus(0, 0.62, 0.15, L, 22, 8), -0.4, 2.15, -0.8).cyl(-0.4, 1.85, -0.8, 0.22, 0.18, 0.5, WHITE, 12); drum(g, -0.4, 0.62, 1.05, 0.52, 0.22, DARK, 'z', 20); hoop(g, -0.4, 0.62, 1.18, 0.36, 0.06, GOLD); g.box(-0.4, 0, 1.0, 1.3, 0.5, 0.5, 0xc9cdd2, 0.03);
  for (let i = 0; i < 3; i += 1) { const z = -1.7 + i * 0.8; g.cyl(2.05, 0, z, 0.28, 0.28, 1.0, WHITE, 14).ball(2.05, 1.0, z, 0.28, C, 0.18, 9).cyl(2.05, 0.45, z, 0.29, 0.29, 0.14, L, 14, false); } g.box(1.75, 0.3, -0.9, 0.09, 0.09, 1.8, GOLD); for (let i = 0; i < 6; i += 1) g.box(1.05 + (i % 3) * 0.5, Math.floor(i / 3) * 0.42, 1.85, 0.42, 0.38, 0.5, i % 2 ? 0xffd23f : DARK, 0.03); g.box(-1.9, 0, 1.75, 0.8, 0.7, 0.7, WHITE, 0.03).box(-1.9, 0.7, 1.75, 0.92, 0.08, 0.82, C); return g;
}
// `at` : largeur en cases du dessin. `green` : socle d'herbe. `smoke` : sorties de fumée.
export const OWN = {
  mine_cuivre: { at: 3, make: copperMine }, mine_charbon: { at: 3, make: coalMine }, mine_bauxite: { at: 3, make: redMine }, mine_niobium: { at: 3, make: blueMine }, mine_tungstene: { at: 3, make: peakMine }, mine_terres: { at: 3, make: rareMine }, mine_uranium: { at: 4, make: yellowMine },
  atelier: { at: 2, make: frameShop, smoke: [[0.8, 0.8, -0.5]] }, outillage: { at: 2, make: toolShop, smoke: [[0.9, 1.4, -1.2]] }, menuiserie: { at: 2, make: joinery, smoke: [[-0.05, 0.8, 1.05]] }, textile: { at: 2, make: textileMill, smoke: [[-1.2, 1.7, -0.9]] }, tri: { at: 2, make: sorter }, incinerateur: { at: 3, make: burner, smoke: [[1.9, 4.3, -1.6]] },
  plasturgie: { at: 2, make: plasticWorks, smoke: [[0.2, 1.4, -1.2]] }, usine_he: { at: 2, make: heliumWorks }, impression: { at: 2, make: printShop }, verrerie: { at: 2, make: glassWorks, smoke: [[-0.65, 2.9, -0.6]] }, ferme_fibres: { at: 2, make: cottonFarm, green: true },
  ...ABROAD, ...TOWN,
  cimenterie: { at: 3, make: cementWorks, smoke: [[-1.75, 3.7, -1.7]] }, mecanique: { at: 3, make: gearWorks, smoke: [[1.6, 2.2, -1.85]] }, fonderie: { at: 3, make: foundry, smoke: [[1.95, 4.1, -2.0], [1.95, 3.5, -1.1]] }, usine_d: { at: 3, make: heavyWater }, usine_t: { at: 3, make: tritiumVault },
};

export const OWN_LATE = Object.fromEntries(Object.entries(OWN).map(([k, o]) => [`p/z_${k}`, o.make]));
/** Le même dessin sert à tous les niveaux : il est seulement étiré en hauteur, pour ne dessiner qu'un lot par métier. */
const tallAt = (look) => 1 + look * 0.08;
const scaleOf = (b) => (b.w || 2) / OWN[b.type].at;
export function ownParts(b, add, look) {
  const o = OWN[b.type]; const w = b.w || 2; if (!o || w > o.at || (b.h || w) !== w) return false; const size = w === 3 ? 'M' : w === 4 ? 'L' : w === 1 ? '1x1' : '';
  add(`p/${o.green ? 'garden' : 'plot'}${size}`, 0, 0, size ? { s: 1, y: -0.11 - 0.03 * look } : { s: 1 }); add(`p/z_${b.type}`, 0, 0, { s: scaleOf(b), y: 0.02, v: tallAt(look) }); return true;
}
export function ownSmoke(b, look) { const o = OWN[b.type]; if (!o || (b.w || 2) > o.at) return null; const k = scaleOf(b); return (o.smoke || []).map(([x, y, z]) => [x * k, y * k * tallAt(look), z * k]); }
