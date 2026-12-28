// Les choix du joueur, dessinés : une petite pièce par découverte, spécialité ou loi (liste dans core/marks.js).
// Rien n'est placé à la main : on relève les hauteurs du bâtiment, puis on cherche un coin libre au sol ou un toit plat.
// Les maisons, trop nombreuses, sont refaites avec leur nouveau toit : pas une seule pièce de plus à dessiner.
import * as THREE from 'three';
import { Shape, lights } from './geo.js';
import { need } from './late.js';
import { styledHome, STYLES } from './nations.js';
import { active, specMarks, MARKS } from '../core/marks.js';
import { wideOf, tallOf } from '../core/world.js';

const N = (f) => f(new Shape()); const WOOD = 0x8a5a36; const STEEL = 0xaeb9c6; const DARK = 0x33415c; const LEAF = 0x6fae48; const LEAF2 = 0x86b944; const PANEL = 0x24508f; const LAMP = 0xfff3c4; const BLOOM = [0xf26d8f, 0xffd166, 0x9a78d6, 0xff8a5c];
const post = (g, x, z, h, hex = DARK, r = 0.04) => g.cyl(x, 0, z, r, r, h, hex, 6);
const bush = (g, x, y, z, r, hex = LEAF) => g.ball(x, y, z, r, hex, r * 0.8, 6);
const flower = (g, x, y, z, i) => g.ball(x, y, z, 0.08, BLOOM[i % 4], 0.07, 5);
const wheel = (g, x, z) => { for (let i = 0; i < 10; i += 1) { const a = (i / 10) * 6.283; const b = ((i + 1) / 10) * 6.283; g.box(x + Math.cos((a + b) / 2) * 0.15, 0.13 + Math.sin((a + b) / 2) * 0.15, z, 0.08, 0.05, 0.03, 0x2b3345); } };

/** Pièces. Chacune tient dans un petit carré, posée en (0, 0). */
export const TRIMS = {
  banc: () => N((g) => { g.box(0, 0.2, 0.32, 0.9, 0.07, 0.28, WOOD).box(0, 0.32, 0.47, 0.9, 0.22, 0.05, WOOD); for (const x of [-0.36, 0.36]) g.box(x, 0, 0.35, 0.07, 0.22, 0.26, DARK); return g.cyl(0, 0, -0.28, 0.34, 0.3, 0.2, 0xe6dfcf, 14).cyl(0, 0.2, -0.28, 0.25, 0.25, 0.02, 0x6cc6e8, 14).cyl(0, 0.2, -0.28, 0.06, 0.05, 0.3, 0xe6dfcf, 8).ball(0, 0.54, -0.28, 0.09, 0xbfe9f7, 0.07, 6); }),
  echoppe: () => N((g) => { g.box(0, 0, 0, 0.9, 0.42, 0.45, WOOD, 0.02); for (let i = 0; i < 4; i += 1) g.ball(-0.3 + i * 0.2, 0.46, 0.05, 0.09, [0xe8542f, 0xffc21f, 0x7fbf4a, 0xf08a3c][i], 0.08, 5); for (const x of [-0.42, 0.42]) for (const z of [-0.2, 0.3]) post(g, x, z, 1.0, 0xf4efe2, 0.03); for (let i = 0; i < 5; i += 1) g.quad([-0.5 + i * 0.2, 0.95, 0.42], [-0.3 + i * 0.2, 0.95, 0.42], [-0.3 + i * 0.2, 1.15, -0.28], [-0.5 + i * 0.2, 1.15, -0.28], i % 2 ? 0xffffff : 0xd83a3a); return g; }),
  jeux: () => N((o) => o.add(((g) => { g.box(0, 0, 0, 1.3, 0.03, 0.95, 0xf0d59a); for (const x of [-0.5, 0.1]) { g.box(x, 0, -0.2, 0.05, 0.85, 0.05, 0xd83a3a).box(x, 0, 0.2, 0.05, 0.85, 0.05, 0xd83a3a); } g.box(-0.2, 0.82, 0, 0.7, 0.06, 0.06, 0xd83a3a); for (const x of [-0.36, -0.04]) g.box(x, 0.28, 0, 0.02, 0.55, 0.02, 0xdddddd).box(x, 0.26, 0, 0.2, 0.04, 0.16, 0x2f74c8); g.box(0.45, 0, -0.3, 0.28, 0.6, 0.26, 0x2f9d8f); return g.quad([0.33, 0.62, -0.18], [0.33, 0.04, 0.42], [0.57, 0.04, 0.42], [0.57, 0.62, -0.18], 0xffc21f); })(new Shape()), 0, 0, 0, 0, 0.72)),
  totem: () => N((g) => { g.box(0, 0, 0, 0.55, 0.08, 0.3, DARK).box(0, 0.08, 0, 0.45, 1.15, 0.12, 0x1f3f63, 0.02).box(0, 0.68, 0.07, 0.34, 0.42, 0.02, LAMP).box(0, 0.68, -0.07, 0.34, 0.42, 0.02, LAMP); for (let i = 0; i < 3; i += 1) g.box(-0.1 + i * 0.1, 0.72, 0.085, 0.06, 0.1 + i * 0.1, 0.01, 0x2f9d5f); return g; }),
  massif: () => N((g) => { g.box(0, 0, 0, 1.0, 0.14, 0.6, 0xc98a5a, 0.03).box(0, 0.13, 0, 0.9, 0.03, 0.5, 0x5f8f43); for (let i = 0; i < 12; i += 1) flower(g, -0.37 + (i % 4) * 0.25, 0.23, -0.16 + Math.floor(i / 4) * 0.16, i + Math.floor(i / 4)); return g; }),
  compost: () => N((g) => { g.box(0, 0, 0, 0.6, 0.45, 0.5, 0x9a6b3e); for (let i = 0; i < 3; i += 1) g.box(0, 0.06 + i * 0.14, 0, 0.66, 0.07, 0.56, 0x7d5430); return bush(g, 0, 0.46, 0, 0.22, 0x5f8f43); }),
  haie: () => N((g) => { g.box(0, 0, -0.12, 1.2, 0.36, 0.22, 0x5f9f3a, 0.06); post(g, 0.4, 0.2, 0.95); return g.box(0.4, 0.95, 0.2, 0.18, 0.2, 0.18, LAMP, 0.03).hip(0.4, 1.14, 0.2, 0.18, 0.18, 0.1, DARK, 0.03); }),
  velos: () => N((g) => { for (let i = 0; i < 3; i += 1) { const z = -0.26 + i * 0.26; const h = [0xd83a3a, 0x2f9d8f, 0xffc21f][i]; wheel(g, -0.24, z); wheel(g, 0.24, z); g.box(0, 0.26, z, 0.4, 0.05, 0.03, h).box(-0.06, 0.12, z, 0.04, 0.26, 0.03, h).box(-0.06, 0.38, z, 0.14, 0.04, 0.08, DARK).box(0.2, 0.22, z, 0.03, 0.24, 0.03, h).box(0.2, 0.44, z, 0.04, 0.03, 0.2, DARK); } return g.box(0.42, 0, 0, 0.05, 0.3, 0.8, STEEL); }),
  arbre: () => N((g) => { g.cyl(0, 0, 0, 0.09, 0.06, 0.8, 0x9b7a55, 6); return bush(bush(bush(g, 0, 1.05, 0, 0.42, LEAF), 0.22, 0.92, 0.14, 0.28, LEAF2), -0.2, 0.98, -0.12, 0.3, 0x5f9f3a); }),
  borne: () => N((g) => { g.box(-0.62, 0, -0.1, 0.18, 0.7, 0.18, 0xf4f6f8, 0.03).box(-0.62, 0.42, 0, 0.12, 0.16, 0.02, 0x35c08a).box(-0.4, 0.3, 0, 0.35, 0.04, 0.04, 0x2b3345); g.box(0.15, 0.1, 0, 1.0, 0.24, 0.48, 0x35b58a, 0.05).box(0.1, 0.33, 0, 0.6, 0.2, 0.42, 0x24324c, 0.05).box(0.1, 0.5, 0, 0.5, 0.04, 0.36, 0x35b58a); for (const x of [-0.18, 0.47]) for (const z of [-0.23, 0.23]) g.box(x, 0, z, 0.2, 0.2, 0.06, 0x20283a, 0.04); return g; }),
  citerne: () => N((g) => { g.cyl(0, 0, 0, 0.3, 0.3, 0.75, 0x3f8f77, 12); for (const y of [0.15, 0.4, 0.62]) g.cyl(0, y, 0, 0.32, 0.32, 0.05, 0x2f6f5c, 12, false); return g.box(0.05, 0.75, -0.2, 0.07, 0.5, 0.07, STEEL).box(0.3, 0.12, 0, 0.12, 0.06, 0.06, 0xffc21f); }),
  bacs: () => N((g) => { [0xffc21f, 0x2f74c8, 0x5f9f3a, 0xd8663a].forEach((h, i) => g.box(-0.42 + i * 0.28, 0, 0, 0.24, 0.42, 0.3, h, 0.02).box(-0.42 + i * 0.28, 0.42, 0, 0.26, 0.05, 0.32, DARK)); return g; }),
  lampe: () => N((g) => { post(g, 0, 0, 1.35, STEEL); return g.box(0.12, 1.32, 0, 0.34, 0.05, 0.14, LAMP).quad([-0.2, 1.42, 0.17], [0.2, 1.42, 0.17], [0.2, 1.58, -0.15], [-0.2, 1.58, -0.15], PANEL).quad([0.2, 1.42, 0.17], [-0.2, 1.42, 0.17], [-0.2, 1.58, -0.15], [0.2, 1.58, -0.15], STEEL); }),
  robot: () => N((g) => { for (const [x, z] of [[-0.32, 0.1], [0.36, -0.12]]) { g.box(x, 0.04, z, 0.5, 0.14, 0.38, 0xffb61b, 0.03).box(x + 0.26, 0.09, z, 0.02, 0.05, 0.24, 0x35c08a).box(x, 0.18, z, 0.32, 0.26, 0.28, 0xc9975e, 0.02).box(x, 0.3, z, 0.33, 0.04, 0.06, 0xf0e2c0); } return g; }),
  antenne: () => N((g) => { g.box(0, 0, 0, 0.36, 0.2, 0.36, 0xf4f6f8, 0.03); post(g, 0, 0, 1.3, STEEL, 0.03); for (const [y, w] of [[0.7, 0.5], [0.9, 0.38], [1.1, 0.26]]) g.box(0, y, 0, w, 0.03, 0.03, STEEL); return g.ball(0, 1.34, 0, 0.07, 0xff5a3c, 0.07, 6); }),
  lingots: () => N((g) => { g.box(0, 0, 0, 0.9, 0.08, 0.6, WOOD); for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3 - j; i += 1) g.box(-0.26 + i * 0.26 + j * 0.13, 0.08 + j * 0.15, 0, 0.22, 0.14, 0.5, [0xd9e4ee, 0xf0c66a, 0xb9a6e0][j], 0.03); return g; }),
  filtre: () => N((g) => { g.box(0, 0.12, 0, 0.8, 0.5, 0.6, 0x4b9c8e, 0.04); for (let i = 0; i < 4; i += 1) g.box(-0.27 + i * 0.18, 0.2, 0.31, 0.1, 0.34, 0.02, 0xdff3ee); for (const x of [-0.3, 0.3]) g.box(x, 0, 0, 0.08, 0.14, 0.5, DARK); return g.cyl(0.16, 0.62, 0, 0.14, 0.14, 0.35, 0xe8eef3, 10).cyl(0.16, 0.92, 0, 0.17, 0.17, 0.06, 0x4b9c8e, 10); }),
  laveur: () => N((g) => { for (const x of [-0.26, 0.26]) g.cyl(x, 0, 0, 0.22, 0.22, 1.05, 0xf4f6f8, 12).ball(x, 1.05, 0, 0.22, 0xf4f6f8, 0.12, 8).cyl(x, 0.62, 0, 0.23, 0.23, 0.16, LEAF, 12, false); return g.box(0, 1.16, 0, 0.55, 0.09, 0.09, 0x4b9c8e).box(0, 0.12, 0.2, 0.5, 0.07, 0.07, 0x4b9c8e); }),
  boucle: () => N((g) => { g.cyl(-0.2, 0, 0, 0.3, 0.3, 0.5, 0x3f8fd8, 14).cyl(-0.2, 0.5, 0, 0.26, 0.26, 0.03, 0x9fe0f2, 14); for (const z of [-0.12, 0.12]) g.box(0.32, 0.1, z, 0.5, 0.08, 0.08, z < 0 ? 0x3f8fd8 : 0x5fc26a); return g.box(0.52, 0, 0, 0.18, 0.4, 0.4, 0xf4f6f8, 0.03); }),
  caisses: () => N((g) => g.box(-0.22, 0, 0, 0.42, 0.4, 0.42, 0xc9975e, 0.02).box(0.24, 0, 0.05, 0.4, 0.36, 0.4, 0xb8834a, 0.02).box(0.0, 0.4, 0, 0.38, 0.34, 0.38, 0xd8a86c, 0.02).box(-0.22, 0.16, 0.215, 0.42, 0.06, 0.01, WOOD).box(0.0, 0.54, 0.195, 0.38, 0.06, 0.01, WOOD)),
  cones: () => N((g) => { for (const x of [-0.36, 0.36]) g.box(x, 0, 0.15, 0.2, 0.03, 0.2, 0xe8542f).cyl(x, 0.03, 0.15, 0.09, 0.02, 0.3, 0xe8542f, 8).cyl(x, 0.12, 0.15, 0.076, 0.056, 0.08, 0xffffff, 8, false); post(g, 0, -0.1, 0.5, STEEL); return g.box(0, 0.42, -0.1, 0.5, 0.42, 0.05, 0xffc21f, 0.02).box(0, 0.54, -0.07, 0.08, 0.2, 0.01, DARK).box(0, 0.48, -0.07, 0.08, 0.04, 0.01, DARK); }),
  foreuse: () => N((g) => { for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) for (let i = 0; i < 4; i += 1) { const k = 1 - i * 0.2; g.box(x * k, i * 0.42, z * k, 0.07, 0.44, 0.07, i % 2 ? 0xffffff : 0xd8663a); } return g.box(0, 1.66, 0, 0.3, 0.1, 0.3, DARK).cyl(0, 0, 0, 0.06, 0.06, 1.7, STEEL, 7).cyl(0, 0, 0, 0.18, 0.12, 0.2, 0x8c97a8, 9); }),
  pupitre: () => N((g) => { g.box(0, 0, 0, 0.7, 0.75, 0.4, 0xe2ecf3, 0.04).box(0, 0.4, 0.21, 0.5, 0.22, 0.02, 0x24324c).box(-0.12, 0.46, 0.225, 0.06, 0.1, 0.01, 0x35c08a).box(0.0, 0.46, 0.225, 0.06, 0.06, 0.01, 0xffc21f).box(0.12, 0.46, 0.225, 0.06, 0.12, 0.01, 0x35c08a); return g; }),
  turbine: () => N((g) => { g.box(0, 0, 0, 0.95, 0.1, 0.8, DARK).cyl(0, 0.1, 0, 0.36, 0.42, 0.42, 0xe8eef3, 18).cyl(0, 0.52, 0, 0.34, 0.34, 0.01, 0x2b3345, 18); for (let i = 0; i < 6; i += 1) { const a = (i / 6) * 6.283; g.quad([0, 0.56, 0], [Math.cos(a) * 0.33, 0.55, Math.sin(a) * 0.33], [Math.cos(a - 0.5) * 0.33, 0.58, Math.sin(a - 0.5) * 0.33], [0, 0.57, 0], 0xffb61b).quad([0, 0.57, 0], [Math.cos(a - 0.5) * 0.33, 0.58, Math.sin(a - 0.5) * 0.33], [Math.cos(a) * 0.33, 0.55, Math.sin(a) * 0.33], [0, 0.56, 0], 0xffb61b); } return g.ball(0, 0.58, 0, 0.09, 0xf4f6f8, 0.08, 7); }),
  cable: () => N((g) => g.torus(0.16, 0.34, 0.09, 0x3fb8e8, 16, 6).torus(0.33, 0.34, 0.09, 0xe8eef3, 16, 6).torus(0.5, 0.34, 0.09, 0x3fb8e8, 16, 6).cyl(0, 0, 0, 0.12, 0.12, 0.75, 0xc98a5a, 9)),
  parabole: () => N((o) => o.add(((g) => { g.cyl(0, 0, 0, 0.16, 0.1, 0.4, STEEL, 9); const d = new Shape(); d.cyl(0, 0, 0, 0.08, 0.46, 0.2, 0xf4f6f8, 16, false).cyl(0, 0.02, 0, 0.05, 0.42, 0.17, 0xd5dde4, 16).cyl(0, 0.18, 0, 0.02, 0.02, 0.3, DARK, 5); for (let i = 0; i < d.p.length; i += 3) { for (const a of [d.p, d.n]) { const y = a[i + 1]; const z = a[i + 2]; a[i + 1] = y * 0.77 - z * 0.64; a[i + 2] = y * 0.64 + z * 0.77; } } return g.add(d, 0, 0.42, 0); })(new Shape()), 0, 0, 0, 0, 0.85)),
  coupole: () => N((o) => o.add(((g) => g.cyl(0, 0, 0, 0.44, 0.44, 0.26, 0xe2ecf3, 18).ball(0, 0.26, 0, 0.42, 0xf4f6f8, 0.4, 14).box(0, 0.32, 0.2, 0.14, 0.32, 0.36, 0x2b3345).cyl(0, 0.2, 0, 0.46, 0.46, 0.06, 0x3f7fae, 18))(new Shape()), 0, 0, 0, 0, 0.8)),
  anneau: () => N((o) => o.add(((g) => { g.cyl(0, 0, 0, 0.5, 0.45, 0.14, 0x33415c, 16).torus(0.42, 0.32, 0.13, 0xe884d8, 18, 8); for (let i = 0; i < 6; i += 1) { const a = (i / 6) * 6.283; g.box(Math.cos(a) * 0.46, 0.14, Math.sin(a) * 0.46, 0.08, 0.5, 0.08, 0xff8a3c); } return g; })(new Shape()), 0, 0, 0, 0, 0.75)),
  mat: () => N((g) => { post(g, 0, 0, 1.6, 0xf4f6f8, 0.035); g.box(0, 1.5, 0, 0.5, 0.03, 0.03, STEEL); for (const x of [-0.25, 0.25]) g.ball(x, 1.54, 0, 0.08, 0xd83a3a, 0.06, 6); return g.box(0, 0.6, 0, 0.26, 0.36, 0.26, 0xffffff, 0.02).box(0, 0.7, 0, 0.28, 0.03, 0.28, STEEL).box(0, 0.8, 0, 0.28, 0.03, 0.28, STEEL); }),
  panneaux: () => N((g) => { for (const [x, h] of [[-0.42, 0x2f9d8f], [0, 0xffb61b], [0.42, 0x7b57c4]]) { post(g, x, 0, 0.35); g.box(x, 0.32, 0, 0.36, 0.5, 0.05, 0xf4f6f8).box(x, 0.66, 0.03, 0.3, 0.1, 0.01, h).box(x, 0.4, 0.03, 0.26, 0.18, 0.01, 0xb9c6d2); } return g; }),
  colis: () => N((g) => { for (const [x, y, z, s, h, r] of [[-0.24, 0, 0, 0.4, 0xf26d8f, 0xffffff], [0.24, 0, 0.04, 0.36, 0x2f9d8f, 0xffd166], [0, 0.38, 0, 0.32, 0xffd166, 0xd83a3a]]) g.box(x, y, z, s, s * 0.95, s, h, 0.02).box(x, y, z, s * 0.18, s * 0.97, s * 1.02, r).box(x, y, z, s * 1.02, s * 0.97, s * 0.18, r); return g; }),
  enseigne: () => N((g) => { for (const x of [-0.4, 0.4]) post(g, x, 0, 1.4, STEEL); return g.box(0, 0.8, 0, 1.0, 0.55, 0.08, 0xffffff, 0.02).cyl(-0.24, 1.07, 0, 0.001, 0.001, 0.001, 0xffffff, 3).box(0.14, 1.1, 0.05, 0.5, 0.1, 0.02, 0x2f74c8).box(0.08, 0.93, 0.05, 0.38, 0.08, 0.02, STEEL).box(-0.28, 0.94, 0.05, 0.22, 0.27, 0.02, 0xff8a3c, 0.02); }),
  vitrine: () => N((g) => g.box(0, 0, 0, 0.6, 0.45, 0.6, 0x2b2540, 0.03).box(0, 0.45, 0, 0.62, 0.05, 0.62, 0xf0c66a).cyl(0, 0.5, 0, 0.18, 0.12, 0.08, 0xf0c66a, 10).cyl(0, 0.58, 0, 0.02, 0.17, 0.12, 0x7fe0f0, 8, false).cyl(0, 0.7, 0, 0.17, 0.1, 0.08, 0xbff2fa, 8)),
  quai2: () => N((o) => o.add(((g) => { g.box(-0.02, 0, -0.24, 1.2, 0.46, 0.42, 0xd8663a, 0.02).box(0.02, 0, 0.26, 1.2, 0.46, 0.42, 0x2f74c8, 0.02).box(0, 0.46, 0, 1.15, 0.44, 0.42, 0x2f9d5f, 0.02); for (let i = 0; i < 7; i += 1) g.box(-0.48 + i * 0.16, 0.03, 0.475, 0.04, 0.4, 0.01, 0x255fa5); return g; })(new Shape()), 0, 0, 0, 0, 0.75)),
  horloge: () => N((g) => { post(g, 0, 0, 1.3); return g.box(0, 1.1, 0, 0.46, 0.46, 0.12, DARK, 0.04).box(0, 1.15, 0, 0.36, 0.36, 0.14, 0xffffff).box(0, 1.32, 0, 0.03, 0.14, 0.16, DARK).box(0.05, 1.31, 0, 0.12, 0.03, 0.16, DARK).box(0, 0.45, 0, 0.44, 0.32, 0.06, 0x24324c).box(0, 0.6, 0.035, 0.36, 0.05, 0.01, 0xffb61b).box(0, 0.5, 0.035, 0.36, 0.05, 0.01, 0xffb61b); }),
  abri: () => N((g) => { for (const x of [-0.55, 0.55]) for (const z of [-0.22, 0.22]) post(g, x, z, 0.85, STEEL, 0.03); g.box(0, 0.85, 0, 1.3, 0.07, 0.62, DARK).box(0, 0.92, 0, 1.2, 0.06, 0.52, LEAF, 0.02).box(0, 0.1, -0.24, 1.1, 0.68, 0.02, 0xbfe3ee).box(0, 0.2, -0.08, 0.8, 0.05, 0.2, WOOD); return g; }),
  kiosque: () => N((o) => { const g = new Shape(); g.cyl(0, 0, 0, 0.72, 0.68, 0.2, 0xe6dfcf, 8); for (let i = 0; i < 8; i += 1) { const a = ((i + 0.5) / 8) * 6.283; g.cyl(Math.cos(a) * 0.58, 0.2, Math.sin(a) * 0.58, 0.03, 0.03, 0.75, 0xffffff, 5); } g.cyl(0, 0.95, 0, 0.78, 0.1, 0.38, 0x2f9d8f, 8).ball(0, 1.38, 0, 0.09, 0xf0c66a, 0.12, 6).box(0, 0.2, 0, 0.16, 0.3, 0.12, 0x2f74c8).ball(0, 0.58, 0, 0.08, 0xf0b98d, 0.09, 6).cyl(0.2, 0.3, 0.05, 0.04, 0.12, 0.14, 0xf0c66a, 8); return o.add(g, 0, 0, 0, 0, 0.68); }),
  banniere: () => N((g) => { for (const [x, h] of [[-0.36, 0x7b57c4], [0.36, 0xd83a3a]]) { post(g, x, 0, 1.6, STEEL); g.box(x + 0.15, 0.7, 0, 0.28, 0.82, 0.03, h).box(x + 0.15, 1.18, 0, 0.18, 0.18, 0.04, 0xffffff).box(x + 0.15, 0.82, 0, 0.18, 0.05, 0.04, 0xffffff); } return g; }),
  scene: () => N((g) => { g.box(0, 0, 0, 1.4, 0.22, 0.9, WOOD, 0.02); for (const x of [-0.64, 0.64]) g.box(x, 0.22, -0.36, 0.08, 1.0, 0.08, DARK); g.box(0, 1.2, -0.36, 1.4, 0.12, 0.1, DARK).box(0, 0.22, -0.4, 1.2, 0.98, 0.04, 0xa8324a); for (const x of [-0.4, 0, 0.4]) g.box(x, 1.1, -0.28, 0.12, 0.1, 0.1, LAMP); return g.box(0, 0.22, 0, 0.16, 0.34, 0.12, 0xffd166).ball(0, 0.64, 0, 0.09, 0xf0b98d, 0.1, 6); }),
  fanions: () => N((g) => { for (const [x, z] of [[-0.6, -0.25], [0.6, -0.25], [0, 0.35]]) post(g, x, z, 1.25, 0xf4efe2, 0.03); const line = (a, b) => { for (let i = 0; i < 6; i += 1) { const t = (i + 0.5) / 6; const x = a[0] + (b[0] - a[0]) * t; const z = a[1] + (b[1] - a[1]) * t; const y = 1.22 - Math.sin(t * 3.14) * 0.16; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const dx = ((b[0] - a[0]) / l) * 0.07; const dz = ((b[1] - a[1]) / l) * 0.07; const h = [0xd83a3a, 0xffc21f, 0x2f74c8, 0x5fc26a][i % 4]; g.tri([x - dx, y, z - dz], [x + dx, y, z + dz], [x, y - 0.2, z], h).tri([x + dx, y, z + dz], [x - dx, y, z - dz], [x, y - 0.2, z], h); } }; line([-0.6, -0.25], [0.6, -0.25]); line([0.6, -0.25], [0, 0.35]); line([0, 0.35], [-0.6, -0.25]); return g; }),
  statue: () => N((g) => g.box(0, 0, 0, 0.6, 0.12, 0.6, 0xd9cfb8, 0.02).box(0, 0.12, 0, 0.4, 0.42, 0.4, 0xe6dfcf, 0.03).cyl(0, 0.54, 0, 0.13, 0.1, 0.45, 0x5f8f7f, 9).ball(0, 1.1, 0, 0.1, 0x5f8f7f, 0.12, 7).box(0.14, 0.85, 0, 0.26, 0.06, 0.07, 0x5f8f7f).ball(0.3, 0.94, 0, 0.09, 0xf0c66a, 0.09, 7)),
  morris: () => N((g) => g.cyl(0, 0, 0, 0.25, 0.25, 0.14, 0x1f4f3f, 12).cyl(0, 0.14, 0, 0.21, 0.21, 0.85, 0xf4efe2, 12).box(0, 0.3, 0, 0.3, 0.5, 0.36, 0xd83a3a).box(0, 0.36, 0, 0.36, 0.42, 0.3, 0xffc21f).cyl(0, 0.99, 0, 0.28, 0.28, 0.07, 0x1f4f3f, 12).ball(0, 1.06, 0, 0.23, 0x1f4f3f, 0.18, 10).cyl(0, 1.2, 0, 0.03, 0.01, 0.16, 0xf0c66a, 5)),
  ambulance: () => N((g) => { g.box(-0.1, 0.12, 0, 0.8, 0.52, 0.5, 0xffffff, 0.04).box(0.42, 0.12, 0, 0.3, 0.3, 0.48, 0xffffff, 0.05).box(0.33, 0.4, 0, 0.12, 0.18, 0.42, 0x24324c, 0.02).box(-0.05, 0.28, 0, 1.02, 0.08, 0.515, 0xd83a3a).box(0.1, 0.64, 0, 0.14, 0.07, 0.3, 0x2f74f8).box(-0.15, 0.42, 0.255, 0.18, 0.06, 0.01, 0xd83a3a).box(-0.15, 0.36, 0.255, 0.06, 0.18, 0.01, 0xd83a3a); for (const x of [-0.3, 0.38]) for (const z of [-0.24, 0.24]) g.box(x, 0, z, 0.2, 0.2, 0.06, 0x20283a, 0.04); return g; }),
  panier: () => N((g) => { g.box(0, 0, 0.1, 1.0, 0.03, 1.0, 0xd8784f).box(0, 0.03, 0.1, 0.9, 0.01, 0.04, 0xffffff).box(0, 0, -0.4, 0.06, 1.1, 0.06, DARK).box(0, 0.95, -0.34, 0.5, 0.36, 0.04, 0xffffff).box(0, 1.02, -0.31, 0.18, 0.14, 0.01, 0xd83a3a); return g.box(0, 1.0, -0.2, 0.2, 0.03, 0.2, 0xff7d3a).ball(0.25, 0.12, 0.2, 0.09, 0xff8a3c, 0.09, 7); }),
  helico: () => N((g) => { g.cyl(0, 0, 0, 0.62, 0.62, 0.05, 0x47546c, 20).cyl(0, 0.05, 0, 0.55, 0.55, 0.01, 0xffffff, 20).cyl(0, 0.055, 0, 0.5, 0.5, 0.01, 0x47546c, 20); g.ball(0.05, 0.3, 0, 0.24, 0xd83a3a, 0.18, 10).box(-0.36, 0.3, 0, 0.5, 0.07, 0.07, 0xd83a3a).box(-0.6, 0.3, 0, 0.06, 0.2, 0.04, 0xffffff).box(0.18, 0.28, 0, 0.16, 0.14, 0.26, 0x24324c, 0.03); return g.box(0.05, 0.5, 0, 1.0, 0.02, 0.06, 0x2b3345).box(0.05, 0.5, 0, 0.06, 0.02, 1.0, 0x2b3345).box(0, 0.08, 0.14, 0.4, 0.03, 0.03, STEEL).box(0, 0.08, -0.14, 0.4, 0.03, 0.03, STEEL); }),
  geometre: () => N((g) => { for (const [x, z] of [[-0.2, 0.12], [0.2, 0.12], [0, -0.2]]) g.quad([x, 0, z], [x + 0.05, 0, z], [0.02, 0.7, 0], [-0.02, 0.7, 0], 0xffb61b).quad([x + 0.05, 0, z], [x, 0, z], [-0.02, 0.7, 0], [0.02, 0.7, 0], 0xffb61b); return g.box(0, 0.68, 0, 0.2, 0.18, 0.16, 0xd83a3a, 0.02).box(0, 0.74, 0.12, 0.08, 0.08, 0.1, DARK).box(0.45, 0, 0, 0.05, 1.0, 0.03, 0xffffff).box(0.45, 0.2, 0, 0.052, 0.2, 0.032, 0xd83a3a).box(0.45, 0.6, 0, 0.052, 0.2, 0.032, 0xd83a3a); }),
  lampions: () => N((g) => { for (const x of [-0.65, 0.65]) post(g, x, 0, 1.4, WOOD); g.box(0, 1.38, 0, 1.3, 0.02, 0.02, DARK); for (let i = 0; i < 5; i += 1) g.ball(-0.5 + i * 0.25, 1.25, 0, 0.1, i % 2 ? 0xff9d4a : LAMP, 0.11, 7); return g; }),
  tables: () => N((g) => { for (const x of [-0.32, 0.32]) { g.box(x, 0.3, 0, 0.34, 0.05, 0.8, 0xffc21f).box(x, 0, 0, 0.08, 0.3, 0.5, STEEL).box(x - 0.26, 0.17, 0, 0.12, 0.04, 0.8, WOOD).box(x + 0.26, 0.17, 0, 0.12, 0.04, 0.8, WOOD); for (const z of [-0.22, 0.16]) g.cyl(x, 0.35, z, 0.08, 0.08, 0.02, 0xffffff, 8).ball(x, 0.38, z, 0.045, 0xe8542f, 0.04, 5); } return g; }),
  gratuit: () => N((g) => { post(g, 0, 0, 1.0, STEEL); return g.box(0, 0.85, 0, 0.7, 0.42, 0.06, 0x2f9d5f, 0.02).box(0, 0.92, 0.035, 0.44, 0.22, 0.01, 0xffffff).box(0, 0.97, 0.045, 0.32, 0.1, 0.01, 0x2f74c8).box(-0.12, 0.92, 0.045, 0.07, 0.07, 0.01, DARK).box(0.12, 0.92, 0.045, 0.07, 0.07, 0.01, DARK); }),
  accu: () => N((g) => { for (const x of [-0.3, 0.3]) g.box(x, 0, 0, 0.52, 0.72, 0.42, 0xf4f8fb, 0.04).box(x, 0.46, 0.22, 0.34, 0.08, 0.02, 0x35c08a).box(x, 0.32, 0.22, 0.34, 0.08, 0.02, 0x35c08a); return g; }),
  suiveur: () => N((g) => { g.cyl(0, 0, 0, 0.12, 0.07, 0.6, STEEL, 8); const a = [-0.55, 0.42, 0.42]; const b = [0.55, 0.42, 0.42]; const c = [0.55, 1.05, -0.32]; const d = [-0.55, 1.05, -0.32]; const at = (u, v) => [a[0] + (b[0] - a[0]) * u, a[1] + (d[1] - a[1]) * v + 0.02, a[2] + (d[2] - a[2]) * v + 0.015]; g.quad(a, b, c, d, 0xf4f6f8).quad(b, a, d, c, STEEL); for (let i = 0; i < 4; i += 1) for (let j = 0; j < 2; j += 1) g.quad(at(i / 4 + 0.02, j / 2 + 0.04), at((i + 1) / 4 - 0.02, j / 2 + 0.04), at((i + 1) / 4 - 0.02, (j + 1) / 2 - 0.04), at(i / 4 + 0.02, (j + 1) / 2 - 0.04), PANEL); return g; }),
  badge: () => N((g) => { post(g, 0, 0, 0.8, STEEL); return g.box(0, 0.62, 0, 0.5, 0.5, 0.06, 0x1f3f63, 0.03).box(0, 0.76, 0.035, 0.24, 0.24, 0.02, 0xf0c66a, 0.02).box(-0.08, 0.64, 0.035, 0.08, 0.14, 0.01, 0xd83a3a).box(0.08, 0.64, 0.035, 0.08, 0.14, 0.01, 0xd83a3a); }),
  foyer: () => N((g) => { g.box(0, 0, 0, 0.8, 0.65, 0.6, 0xa85a44, 0.03).box(0, 0.12, 0.31, 0.4, 0.34, 0.02, 0x2a2320).box(0, 0.12, 0.325, 0.28, 0.22, 0.01, 0xff9d4a); return g.box(0, 0.65, 0, 0.9, 0.07, 0.7, DARK).cyl(0.2, 0.7, -0.1, 0.12, 0.1, 0.55, 0x5b6470, 9); }),
  convoyeur: () => N((g) => { g.box(0, 0.24, 0, 1.3, 0.08, 0.36, 0x2b3345).box(0, 0.22, 0.19, 1.3, 0.12, 0.03, 0xffb61b).box(0, 0.22, -0.19, 1.3, 0.12, 0.03, 0xffb61b); for (const x of [-0.5, 0.5]) g.box(x, 0, 0, 0.08, 0.24, 0.32, STEEL); for (const x of [-0.42, 0, 0.42]) g.box(x, 0.32, 0, 0.22, 0.2, 0.22, 0xc9975e, 0.02); return g; }),
  caisse_outils: () => N((g) => g.box(0, 0, 0, 0.62, 0.3, 0.34, 0xd83a3a, 0.03).box(0, 0.3, 0, 0.5, 0.05, 0.24, 0x9c2a2a).box(0, 0.42, 0, 0.3, 0.05, 0.05, DARK).box(-0.13, 0.33, 0, 0.04, 0.1, 0.05, DARK).box(0.13, 0.33, 0, 0.04, 0.1, 0.05, DARK).box(0.42, 0, 0.05, 0.08, 0.7, 0.08, STEEL).box(0.42, 0.62, 0.05, 0.24, 0.14, 0.09, STEEL, 0.02)),
};
/** Pièces déjà dans le paquet de modèles : [modèle, x, z, largeur, angle]. */
const KIT = { camionnette: [['car/van', 0, 0, 0.62, 0]], bras: [['fac/robot-arm-a', 0, 0, 0.75, 0.6]], camion: [['car/truck', 0, 0, 0.62, 0]], frigo: [['car/delivery', 0, 0, 0.62, 0]], compagnons: [['p/person', -0.22, 0, 0, 0.4], ['p/person3', 0.22, 0.06, 0, -0.5]] };
export const drawn = (k) => !!(TRIMS[k] || KIT[k]);

// --- Maisons : toits, plantes et bois, dans la même forme
const BASE = { wall: [0xf3d69d, 0xeec28c, 0xf7e6c4, 0xf0b98d], tile: [0xd8663a, 0xc95a33, 0xe07a45], blue: 0x2f74c8, pitch: 1, eave: 0.14, trim: 0x7d4b2a };
const TIMBER = [0xcf9359, 0xbd7c46, 0xf7e6c4, 0xc58750];
/** Panneaux solaires sur un pan de toit : le bas en `z0`, `y0`, le faîte en `z1`, `y1`. */
function solar(g, x0, x1, y0, z0, y1, z1, cols) {
  const s = Math.sign(z0 - z1); const a = 0.2; const b = 0.84; const up = 0.12; const P = (x, t, k = 0) => [x, y0 + (y1 - y0) * t + up + k, z0 + (z1 - z0) * t]; const face = (p, q, r, o, h) => (s > 0 ? g.quad(p, q, r, o, h) : g.quad(q, p, o, r, h));
  face(P(x0, a), P(x1, a), P(x1, b), P(x0, b), 0xeaf0f5); const w = (x1 - x0) / cols; for (let i = 0; i < cols; i += 1) for (let j = 0; j < 2; j += 1) { const l = x0 + i * w; const t0 = a + ((b - a) * j) / 2; const t1 = a + ((b - a) * (j + 1)) / 2; face(P(l + 0.025, t0 + 0.02, 0.012), P(l + w - 0.025, t0 + 0.02, 0.012), P(l + w - 0.025, t1 - 0.02, 0.012), P(l + 0.025, t1 - 0.02, 0.012), (i + j) % 2 ? 0x2a5a9c : PANEL); }
}
/** Rangée de panneaux sur un toit plat, tournés vers le sud. */
function rack(g, x, y, z, w) { g.quad([x - w / 2, y + 0.05, z + 0.2], [x + w / 2, y + 0.05, z + 0.2], [x + w / 2, y + 0.28, z - 0.14], [x - w / 2, y + 0.28, z - 0.14], PANEL).quad([x + w / 2, y + 0.05, z + 0.2], [x - w / 2, y + 0.05, z + 0.2], [x - w / 2, y + 0.28, z - 0.14], [x + w / 2, y + 0.28, z - 0.14], 0xc4ced8); const n = Math.max(2, Math.round(w / 0.3)); for (let i = 0; i <= n; i += 1) g.quad([x - w / 2 + (i * w) / n - 0.012, y + 0.06, z + 0.2], [x - w / 2 + (i * w) / n + 0.012, y + 0.06, z + 0.2], [x - w / 2 + (i * w) / n + 0.012, y + 0.29, z - 0.14], [x - w / 2 + (i * w) / n - 0.012, y + 0.29, z - 0.14], 0xeaf0f5); }
function garden(g, x, y, z, w, d) { g.box(x, y, z, w, 0.09, d, LEAF, 0.02); const n = Math.max(2, Math.round((w * d) / 0.28)); for (let i = 0; i < n; i += 1) { const a = i * 2.4; const r = Math.sqrt((i + 0.5) / n); const px = x + Math.cos(a) * r * w * 0.38; const pz = z + Math.sin(a) * r * d * 0.38; if (i % 3 === 2) flower(g, px, y + 0.13, pz, i); else bush(g, px, y + 0.13, pz, 0.13, i % 2 ? LEAF2 : 0x5f9f3a); } }

/** Les améliorations que montre ce modèle de maison. Une maison sur deux a le toit planté, l'autre les murs en bois. */
export function homeUps(name, on) {
  const [, kind, v] = /^p\/(house|flats|condo|tower)(\d*)/.exec(name); const n = Number(v) || 0; let r = '';
  if (on.has('soleil')) r += 's'; if (on.has('vert') && kind !== 'tower' && (kind !== 'house' || n % 2 === 0)) r += 'v'; if (on.has('bois') && (kind === 'flats' || kind === 'condo' || (kind === 'house' && n % 2 === 1))) r += 'b'; return r;
}
/** Teintes de rue de la Provence : ocre, rose, crème et vert amande. Une rue garde la sienne, une maison sur cinq prend celle d'à côté. */
export const STREET = [null, { wall: [0xf2b9a0, 0xe89f86, 0xf6d2bd, 0xdd8d74], tile: [0xb5533a, 0xa3472f, 0xc4654a], blue: 0x5f9c8a, pitch: 1, eave: 0.14 }, { wall: [0xfaf1dc, 0xf1e2c0, 0xffffff, 0xe9d2a6], tile: [0x6f8fa8, 0x5f7f99, 0x86a5bd], blue: 0x3f6f9f, pitch: 1, eave: 0.14 }, { wall: [0xf3dc8c, 0xe9c565, 0xf9ecb8, 0xe0b04e], tile: [0x7f9f5a, 0x6c8c4a, 0x98b56e], blue: 0xb5563a, pitch: 1, eave: 0.14 }];
export function homeShape(name, k, ups, tint = 0) {
  const st = STYLES[k] || STREET[tint] || BASE; const wood = ups.includes('b'); const base = wood ? { ...st, wall: /house/.test(name) ? TIMBER : [st.wall[0], TIMBER[0], st.wall[2], st.wall[3]] } : st;
  const g = styledHome(name, k, wood || k || tint ? base : null); const P = st.pitch; const e = st.eave; const sun = ups.includes('s'); const green = ups.includes('v');
  if (/house/.test(name)) {
    const f = Number(name.split('_')[1]) || 1; const h = f * 0.86 + 0.18; const Z = 0.6 + e; const top = h + 0.5 * P; const lean = (z) => h - 0.04 + (0.5 * P + 0.04) * (1 - Math.abs(z) / Z) + 0.09;
    if (wood) for (let y = 0.2; y < h - 0.05; y += 0.2) g.box(0, y, 0, 1.52, 0.025, 1.22, 0x8a5a36);
    if (green) for (const s of [1, -1]) { const X = 0.72 + e; const a = [-X, lean(s * (Z - 0.03)) + 0.03, s * (Z - 0.03)]; const b = [X, a[1], a[2]]; const c = [X, top + 0.1, 0]; const d = [-X, top + 0.1, 0]; if (s > 0) g.quad(a, b, c, d, LEAF); else g.quad(b, a, d, c, LEAF); for (let i = 0; i < 6; i += 1) { const x = -0.66 + i * 0.26; const z = s * (0.18 + (i % 2) * 0.3); if (sun && Math.abs(x + 0.12) < 0.42) continue; if (i % 3) bush(g, x, lean(z) + 0.05, z, 0.11, i % 2 ? LEAF2 : 0x5f9f3a); else flower(g, x, lean(z) + 0.07, z, i); } }
    if (sun) { solar(g, green ? -0.5 : -0.62, green ? 0.26 : 0.62, h - 0.04, Z, top, 0, green ? 2 : 4); solar(g, -0.62, 0.22, h - 0.04, -Z, top, 0, 3); }
  } else if (/flats/.test(name)) {
    const h = 0.17 + (Number(name.at(-1)) + 1) * 0.86; const Z = 0.85 + e; if (sun) for (const s of [1, -1]) solar(g, -0.85, 0.15, h + 0.08, -0.2 + s * Z, h + 0.08 + 0.62 * P, -0.2, 3);
    if (green) { garden(g, 1.15, 1.58, -0.24, 0.9, 0.72); for (let f = 1; f <= Number(name.at(-1)); f += 1) for (const x of [-1.0, -0.35, 0.3]) g.box(x, f * 0.86 + 0.02, 0.72, 0.4, 0.1, 0.12, 0xc98a5a).ball(x - 0.1, f * 0.86 + 0.15, 0.73, 0.1, LEAF, 0.09, 5).ball(x + 0.1, f * 0.86 + 0.15, 0.73, 0.1, f % 2 ? BLOOM[0] : LEAF2, 0.08, 5); }
    if (wood) for (let y = 0.2; y < 1.45; y += 0.2) g.box(1.15, y, -0.45, 0.97, 0.025, 1.22, 0x8a5a36);
  } else if (/condo/.test(name)) {
    const n = Number(name.at(-1)) + 1; const f = n - 1; const w = 2.5 - f * 0.28; const z = -0.35 - f * 0.1; const y = f * 0.82 + 0.82; if (wood) { g.box(1.25, 0, 0.35, 0.83, 1.59, 0.93, TIMBER[0], 0.03); for (let q = 0.2; q < 1.5; q += 0.2) g.box(1.25, q, 0.35, 0.85, 0.025, 0.95, 0x8a5a36); } if (green) { garden(g, 1.25, 1.68, 0.35, 0.8, 0.9); garden(g, -0.1 + (sun ? w * 0.3 : 0), y, z, sun ? w * 0.36 : w * 0.9, 1.4 - f * 0.12); }
    if (sun) for (const d of [-0.42, 0.1, 0.58]) rack(g, green ? -0.1 - w * 0.2 : -0.1, y, z + d - 0.02, green ? w * 0.52 : w * 0.86);
  } else if (sun) { const n = Number(/tower(\d+)/.exec(name)[1]); const floors = 1 + 2 * n; const y = (floors - 6) * 0.62 + 4.4; for (const [x, z, w] of [[0, -0.95, 0.8], [0, 0.28, 0.9]]) rack(g, x, y, z, w); }
  return g;
}

// --- Placement
const CELL = 0.2;
/** Relevé des hauteurs d'un bâtiment, vu de dessus. */
function relief(models, list, w, h) {
  const W = Math.round((w * 2) / CELL); const H = Math.round((h * 2) / CELL); const at = new Float32Array(W * H).fill(-0.05);
  for (const [name, px, pz, o] of list) {
    const m = models[name]; if (!m) continue; const k = o.w ? o.w / m.s[0] : o.h ? o.h / m.s[1] : o.s || 1; const c = Math.cos(o.rot || 0) * k; const s = Math.sin(o.rot || 0) * k; const y0 = (o.y || 0) - (name === 'p/plot' || name === 'p/garden' ? 0.11 : 0);
    const p = m.g.attributes.position; const ix = m.g.index; const n = ix ? ix.count : p.count; const v = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < n; i += 3) {
      for (let j = 0; j < 3; j += 1) { const q = ix ? ix.getX(i + j) : i + j; const x = p.getX(q); const z = p.getZ(q); v[j][0] = (px + x * c + z * s + w) / CELL; v[j][1] = y0 + p.getY(q) * k * (o.v || 1); v[j][2] = (pz + z * c - x * s + h) / CELL; }
      const [a, b, d] = v; const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]))); const x1 = Math.min(W - 1, Math.floor(Math.max(a[0], b[0], d[0]) - 0.001)); const z0 = Math.max(0, Math.floor(Math.min(a[2], b[2], d[2]))); const z1 = Math.min(H - 1, Math.floor(Math.max(a[2], b[2], d[2]) - 0.001));
      const det = (b[2] - d[2]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[2] - d[2]); const top = Math.max(a[1], b[1], d[1]); const small = x1 - x0 < 1 && z1 - z0 < 1;
      for (let z = z0; z <= z1; z += 1) for (let x = x0; x <= x1; x += 1) { let y = top; if (!small) { if (Math.abs(det) < 1e-6) { y = top; } else { const X = x + 0.5; const Z = z + 0.5; const l = ((b[2] - d[2]) * (X - d[0]) + (d[0] - b[0]) * (Z - d[2])) / det; const m2 = ((d[2] - a[2]) * (X - d[0]) + (a[0] - d[0]) * (Z - d[2])) / det; const r = 1 - l - m2; if (l < -0.05 || m2 < -0.05 || r < -0.05) continue; y = l * a[1] + m2 * b[1] + r * d[1]; } } const q = z * W + x; if (y > at[q]) at[q] = y; }
    }
  }
  return { at, W, H, w, h };
}
/** Meilleure place pour un rectangle : au sol, devant de préférence, ou sur un toit plat. */
function spot(R, sx, sz, roof) {
  const nx = Math.ceil(sx / CELL); const nz = Math.ceil(sz / CELL); let best = null; let score = -1e9;
  for (let z = roof ? 0 : 1; z + nz <= R.H - (roof ? 0 : 1); z += 1) for (let x = roof ? 0 : 1; x + nx <= R.W - (roof ? 0 : 1); x += 1) {
    const mid = R.at[(z + (nz >> 1)) * R.W + x + (nx >> 1)]; if (roof ? mid < 0.6 || mid > 60 : mid > 0.32) continue; const s = (x + z) / (R.W + R.H) + (roof ? mid * 0.15 : 0); if (s <= score) continue; let lo = 1e9; let hi = -1e9;
    for (let j = 0; j < nz && hi - lo < 0.25; j += 1) for (let i = 0; i < nx; i += 1) { const y = R.at[(z + j) * R.W + x + i]; if (y < lo) lo = y; if (y > hi) hi = y; }
    if (roof ? hi - lo > 0.07 : hi > 0.32) continue; score = s; best = { x, z, nx, nz, y: roof ? hi : Math.max(0, mid) };
  }
  if (!best) return null; for (let j = -1; j <= best.nz; j += 1) for (let i = -1; i <= best.nx; i += 1) { const x = best.x + i; const z = best.z + j; if (x >= 0 && z >= 0 && x < R.W && z < R.H) R.at[z * R.W + x] = 99; }
  return { x: (best.x + best.nx / 2) * CELL - R.w, z: (best.z + best.nz / 2) * CELL - R.h, y: best.y };
}
const rank = (id, i) => { let h = (id * 374761393 + i * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; };
const INDEX = new Map(MARKS.map((m, i) => [m[0], i]));
const capOf = (b) => (b.type === 'residence' ? 2 : Math.min(4, Math.max(1, Math.min(wideOf(b), tallOf(b)))));

/** Suit les améliorations de la ville. `bare(b)` donne les pièces du bâtiment sans elles. */
export function createUpgrades(models, bare) {
  let key = ''; let on = new Set(); let picks = new Map(); const grids = new Map();
  function piece(k) {
    if (TRIMS[k]) { const name = `up/${k}`; if (!models[name]) { const g = lights(TRIMS[k]().geometry()); g.computeBoundingBox(); const s = new THREE.Vector3(); g.boundingBox.getSize(s); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); g.translate(-c.x, 0, -c.z); models[name] = { g, s: [s.x, s.y, s.z] }; } const s = models[name].s; return { sx: s[0], sz: s[2], list: [[name, 0, 0, { s: 1 }]] }; }
    let sx = 0; let sz = 0; const list = KIT[k].map(([m, x, z, w, rot]) => { need(models, m); const s = models[m].s; const q = w ? w / s[0] : 1; sx = Math.max(sx, 2 * Math.abs(x) + s[0] * q); sz = Math.max(sz, 2 * Math.abs(z) + s[2] * q); return [m, x, z, w ? { w, rot } : { s: 1, rot }]; }); return { sx, sz, list };
  }
  const put = (R, [why, k, , where], out) => {
    const p = piece(k); const a = (where === 'toit' && spot(R, p.sx + 0.1, p.sz + 0.1, true)) || spot(R, p.sx + 0.1, p.sz + 0.1, false); const turn = !a && spot(R, p.sz + 0.1, p.sx + 0.1, false); const q = a || turn; if (!q) return false;
    for (const [m, x, z, o] of p.list) out.list.push(turn ? [m, q.x + z, q.z - x, { ...o, y: q.y, rot: (o.rot || 0) + Math.PI / 2 }] : [m, q.x + x, q.z + z, { ...o, y: q.y }]); out.why.push(why); return true;
  };
  function gridOf(b) { const list = bare(b); const w = wideOf(b); const h = tallOf(b); const id = list.map((p) => `${p[0]}${p[1].toFixed(2)},${p[2].toFixed(2)},${p[3].rot || 0}`).join('|'); if (!grids.has(id)) { if (grids.size > 160) grids.clear(); grids.set(id, relief(models, list, w, h)); } const g = grids.get(id); return { ...g, at: g.at.slice() }; }
  const lookId = (b) => `${b.id}${b.type}${b.lvl}.${b.act || ''}.${b.size || ''}.${b.w || ''}x${b.h || ''}.${b.spec ? Object.values(b.spec).join() : ''}`; let cache = new Map();
  /** Refait le choix des pièces quand une découverte, une loi ou un bâtiment change. */
  function update(S) {
    const cause = `${S.techs?.join()}|${S.laws?.join() || ''}`; const next = `${S.seed}|${cause}|${S.buildings.map(lookId).join('|')}`; if (next === key) return; const same = key.startsWith(`${S.seed}|${cause}|`); key = next;
    const marks = active(S); on = new Set(marks.map((m) => m[1])); const free = marks.filter((m) => m[3] === 'sol' || m[3] === 'toit'); const old = same ? cache : new Map(); cache = new Map(); picks = new Map(); const held = new Map();
    /** Pièces d'un bâtiment : ses spécialités, puis `first` s'il le faut, puis les autres dans un ordre qui lui est propre. */
    const dress = (b, first) => {
      const mine = free.filter((m) => m[2].includes(b.type) && m !== first).sort((x, y) => rank(b.id, INDEX.get(x[0])) - rank(b.id, INDEX.get(y[0]))); const own = specMarks(b); if (!mine.length && !own.length && !first) return null;
      const r = { list: [], why: [], R: gridOf(b) }; if (first && !put(r.R, first, r)) return null; for (const m of own) put(r.R, m, r); let n = capOf(b) - (first ? 1 : 0); for (const m of mine) { if (n <= 0) break; if (put(r.R, m, r)) n -= 1; } return r;
    };
    const age = (w) => (S.techs || []).indexOf(w); const keep = (b, r) => { cache.set(lookId(b), r); picks.set(b.id, r); }; const add = (r, v) => { for (const w of r.why) held.set(w, (held.get(w) || 0) + v); };
    for (const b of S.buildings) { const r = old.get(lookId(b)) || dress(b); if (r) { keep(b, r); add(r, 1); } }
    // Aucune découverte oubliée : celle que personne ne montre va là où il reste de la place, ou remplace une pièce vue ailleurs ou plus ancienne.
    for (const m of free) {
      if (held.get(m[0])) continue; const l = S.buildings.filter((b) => m[2].includes(b.type) && picks.has(b.id)).sort((x, y) => rank(x.id, INDEX.get(m[0])) - rank(y.id, INDEX.get(m[0]))).slice(0, 12);
      if (l.some((b) => { const r = picks.get(b.id); if (!put(r.R, m, r)) return false; held.set(m[0], 1); return true; })) continue;
      for (const b of l) { const was = picks.get(b.id); const r = dress(b, m); if (!r || was.why.some((w) => !w.startsWith('spec:') && held.get(w) < 2 && !r.why.includes(w) && age(w) >= age(m[0]))) continue; add(was, -1); add(r, 1); keep(b, r); break; }
    }
    for (const r of picks.values()) r.sig = r.why.join();
  }
  return {
    update, on: () => on,
    sig: (b) => (b.type === 'residence' ? [...'svb'].filter((c, i) => on.has(['soleil', 'vert', 'bois'][i])).join('') : '') + (picks.get(b.id)?.sig || ''),
    list: (b) => picks.get(b.id)?.list || [],
    /** Les bâtiments qui montrent cette découverte. */
    holders(S, why) { const m = MARKS.find((x) => x[0] === why); if (!m) return []; if (m[3] === 'maison') return S.buildings.filter((b) => b.type === 'residence' && b.act && b.act < (m[1] === 'soleil' ? 9 : 4)); return S.buildings.filter((b) => picks.get(b.id)?.why.includes(why)); },
    count: () => [...picks.values()].reduce((n, r) => n + r.list.length, 0),
  };
}
