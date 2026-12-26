// Loisirs, atelier de découpe et machines des quatre start-up : formes faites sur mesure.
import { Shape } from './geo.js';

const PI2 = Math.PI * 2; const STEEL = 0xc3ced9; const DARK = 0x33415c; const WHITE = 0xf6f8fa; const PLASMA = 0xe06ac8; const COPPER = 0xd98a3d;
const wood = 0xb98a5c;
/** Gradins : quatre rangées de sièges autour d'un terrain rayé, quatre mâts d'éclairage. */
function stadium() {
  const g = new Shape(); for (let i = 0; i < 6; i += 1) g.box(-1.875 + i * 0.75, 0.02, 0, 0.75, 0.05, 2.9, i % 2 ? 0x6cbf4f : 0x7fce5e); g.box(0, 0.075, 0, 0.05, 0.01, 2.9, 0xffffff).ring(0.075, 0.42, 0.47, 0.01, 0xffffff, 24);
  for (const s of [-1, 1]) { g.box(s * 2.1, 0.07, 0, 0.04, 0.34, 0.8, 0xffffff); g.box(s * 1.7, 0.075, 0, 0.03, 0.01, 1.5, 0xffffff); }
  for (let k = 0; k < 4; k += 1) { const h = 0.32 + k * 0.32; const c = k % 2 ? 0x2678dc : 0xffb61b; for (const s of [-1, 1]) { g.box(0, 0, s * (1.75 + k * 0.34), 5.1 + k * 0.5, h, 0.34, 0xdfe5ec).box(0, h, s * (1.72 + k * 0.34), 4.9 + k * 0.5, 0.1, 0.18, c); g.box(s * (2.65 + k * 0.3), 0, 0, 0.3, h, 3.3 + k * 0.66, 0xd3dbe4).box(s * (2.62 + k * 0.3), h, 0, 0.16, 0.1, 3.1 + k * 0.66, c); } }
  for (const s of [-1, 1]) { g.box(0, 1.85, s * 2.72, 5.8, 0.1, 1.1, 0xf4f6f8, 0.02); for (let i = 0; i < 5; i += 1) g.box(-2.6 + i * 1.3, 0, s * 3.05, 0.1, 1.9, 0.1, 0x8fa3bd); }
  for (const x of [-3.3, 3.3]) for (const z of [-2.9, 2.9]) { g.cyl(x, 0, z, 0.08, 0.06, 3.3, 0x8fa3bd, 7).box(x, 3.25, z, 0.66, 0.42, 0.14, DARK); for (const q of [-0.2, 0, 0.2]) g.box(x + q, 3.32, z - Math.sign(z) * 0.08, 0.15, 0.26, 0.04, 0xfff0b8); }
  return g;
}
/** Façade arrondie, grande enseigne lumineuse et affiches. */
function cinema() {
  const g = new Shape(); g.box(0, 0, -0.45, 3.1, 1.7, 1.8, 0x7a2f4c, 0.05).box(0, 1.7, -0.45, 3.2, 0.12, 1.9, 0xf3d69d, 0.03).box(0, 0, 0.48, 2.7, 0.95, 0.12, 0x2b2140).box(0, 0.05, 0.56, 1.0, 0.75, 0.05, 0xfff0b8); for (const x of [-1.05, 1.05]) g.box(x, 0.18, 0.56, 0.46, 0.62, 0.04, x < 0 ? 0x36b0a8 : 0xffb61b).box(x, 0.36, 0.59, 0.22, 0.22, 0.03, 0xffffff);
  g.box(0, 0.98, 0.78, 2.9, 0.26, 0.72, 0xc8321f, 0.03); for (let i = 0; i < 12; i += 1) g.box(-1.32 + i * 0.24, 1.05, 1.15, 0.1, 0.1, 0.04, 0xfff0b8); g.box(0, 1.24, 0.55, 0.5, 1.75, 0.3, 0xffb61b, 0.04); for (let i = 0; i < 5; i += 1) g.box(0, 1.4 + i * 0.3, 0.72, 0.3, 0.17, 0.03, 0xc8321f);
  const reel = new Shape().cyl(0, 0, 0, 0.42, 0.42, 0.12, 0x24324c, 18); for (let i = 0; i < 5; i += 1) reel.cyl(Math.cos((i * PI2) / 5) * 0.24, 0.12, Math.sin((i * PI2) / 5) * 0.24, 0.09, 0.09, 0.02, 0xf3d69d, 8); return g.add(reel, -0.95, 1.82, -0.4).add(reel, 0.95, 1.82, -0.4, 0.4, 0.8);
}
/** Sable, parasols, chaises longues, poste de secours et ponton. */
function beach() {
  const g = new Shape(); g.box(0, 0.1, 0, 5.3, 0.1, 5.3, 0xfbe3a6, 0.06).cyl(1.2, 0.18, 1.4, 1.1, 0.3, 0.08, 0xf6d98f, 12).cyl(-1.6, 0.18, -1.7, 0.9, 0.2, 0.07, 0xf6d98f, 12);
  const shade = [0xe8543f, 0x2678dc, 0xffb61b, 0x2aa58c]; [[-1.7, 0.3], [0.1, 0.9], [1.8, -0.2], [-0.5, -1.0], [1.3, -1.7]].forEach(([x, z], i) => { const c = shade[i % 4]; g.cyl(x, 0.18, z, 0.035, 0.035, 1.15, 0xffffff, 6); for (let k = 0; k < 8; k += 1) { const a = (k / 8) * PI2; const b = ((k + 1) / 8) * PI2; g.tri([x, 1.5, z], [x + Math.cos(b) * 0.66, 1.18, z + Math.sin(b) * 0.66], [x + Math.cos(a) * 0.66, 1.18, z + Math.sin(a) * 0.66], k % 2 ? 0xffffff : c); } for (const s of [-0.45, 0.45]) g.box(x + s, 0.3, z + 0.35, 0.28, 0.05, 0.75, c).box(x + s, 0.32, z + 0.02, 0.28, 0.3, 0.06, c).box(x + s, 0.18, z + 0.35, 0.24, 0.12, 0.6, 0xf3ead8); });
  for (const x of [-2.25, -1.55]) for (const z of [-2.35, -1.75]) g.box(x, 0.15, z, 0.09, 0.95, 0.09, wood); g.box(-1.9, 1.1, -2.05, 1.05, 0.08, 0.95, wood).box(-1.9, 1.18, -2.15, 0.8, 0.65, 0.6, 0xffffff, 0.03).box(-1.9, 1.38, -1.84, 0.5, 0.26, 0.03, 0x3d8fd0).hip(-1.9, 1.83, -2.15, 0.95, 0.75, 0.32, 0xe8543f, 0.08).cyl(-1.9, 2.1, -2.15, 0.02, 0.02, 0.6, 0xffffff, 5).box(-1.72, 2.45, -2.15, 0.34, 0.22, 0.02, 0x2aa58c);
  g.torus(0.24, 0.24, 0.075, 0xffffff, 14, 6).ball(2.1, 0.34, 1.9, 0.18, 0xffb61b, 0.18, 8); for (let i = 0; i < 7; i += 1) g.box(2.35, 0.22, -2.4 + i * 0.36, 0.7, 0.06, 0.28, i % 2 ? 0xc69a6b : wood); return g;
}
/** Atelier vitré : deux bras de robot découpent une pièce derrière la vitre, une cabine de pilotage au-dessus. */
function cutter() {
  const g = new Shape(); g.box(0, 0, -0.55, 3.2, 0.16, 1.9, 0x8c97a8, 0.03).box(0, 0.16, -1.4, 3.2, 1.9, 0.16, 0xdfe7ee).box(-1.5, 0.16, -0.55, 0.16, 1.9, 1.8, 0xdfe7ee).box(1.5, 0.16, -0.55, 0.16, 1.9, 1.8, 0xdfe7ee).box(0, 2.06, -0.55, 3.3, 0.14, 2.0, 0x2aa58c, 0.03).box(0.75, 2.2, -0.6, 1.3, 0.7, 1.1, WHITE, 0.05).box(0.75, 2.42, -0.03, 1.1, 0.3, 0.04, 0x5aa9d8);
  g.box(0, 0.16, -0.7, 1.2, 0.3, 0.7, DARK, 0.03).torus(0.72, 0.36, 0.13, STEEL, 18, 7).box(0, 0.46, -0.7, 0.5, 0.35, 0.3, 0xe06a3a, 0.02); for (const s of [-1, 1]) { g.cyl(s * 1.0, 0.16, -0.6, 0.2, 0.17, 0.22, DARK, 10).box(s * 1.0, 0.36, -0.6, 0.15, 0.8, 0.15, 0xffb61b, 0.02).box(s * 0.72, 1.08, -0.6, 0.72, 0.14, 0.14, 0xffb61b, 0.02).box(s * 0.42, 0.88, -0.6, 0.09, 0.26, 0.09, 0x8fa3bd).ball(s * 0.42, 0.86, -0.6, 0.06, 0xfff0b8, 0.06, 6); }
  for (let i = 0; i < 6; i += 1) g.box(-1.35 + i * 0.54, 0, 0.55, 0.54, 0.14, 0.14, i % 2 ? 0x24324c : 0xffc21f); for (let i = 0; i < 3; i += 1) g.cyl(-1.25 + i * 0.42, 0, 1.15, 0.17, 0.17, 0.42, 0xffc21f, 10).cyl(-1.25 + i * 0.42, 0.16, 1.15, 0.178, 0.178, 0.1, 0x24324c, 10, false); return g;
}
const stand = (c) => { const g = new Shape().cyl(0, 0, 0, 1.75, 1.7, 0.2, 0xe9e2d2, 28).cyl(0, 0.2, 0, 1.5, 1.5, 0.05, c, 28); for (let i = 0; i < 8; i += 1) { const a = (i / 8) * PI2 + 0.4; g.cyl(Math.cos(a) * 1.68, 0.1, Math.sin(a) * 1.68, 0.03, 0.03, 0.42, 0xffc638, 5).ball(Math.cos(a) * 1.68, 0.55, Math.sin(a) * 1.68, 0.05, 0xffc638, 0.05, 6); } return g; };
/** Petit tokamak : un anneau serré entre douze gros aimants très proches. */
function small() { const g = stand(0x24324c); g.torus(1.05, 0.72, 0.34, PLASMA, 30, 10); for (let i = 0; i < 12; i += 1) { const a = (i / 12) * PI2; const m = new Shape().box(0, 0.42, 0, 0.98, 0.16, 0.2, COPPER, 0.02).box(0, 1.52, 0, 0.98, 0.16, 0.2, COPPER, 0.02).box(0.42, 0.42, 0, 0.16, 1.26, 0.2, COPPER, 0.02); g.add(m, Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72, -a); } return g.cyl(0, 0.25, 0, 0.24, 0.24, 1.75, 0x5b6f8f, 14).cyl(0, 2.0, 0, 0.34, 0.2, 0.22, 0x2678dc, 14).ring(0.3, 1.28, 1.42, 0.12, STEEL, 28).ring(1.62, 1.2, 1.34, 0.1, STEEL, 28); }
/** Stellarator : un ruban de plasma vrillé qui monte et descend, entouré d'aimants penchés. */
function ribbon() {
  const g = stand(0x3b6b8f); const n = 44; const at = (i, s) => { const a = (i / n) * PI2; const tw = a * 2.5; const r = 1.05 + Math.cos(tw + s) * 0.24; return [Math.cos(a) * r, 1.05 + Math.sin(a * 5) * 0.12 + Math.sin(tw + s) * 0.27, Math.sin(a) * r]; };
  for (let i = 0; i < n; i += 1) for (let s = 0; s < 4; s += 1) { const p = (s * PI2) / 4; const q = ((s + 1) * PI2) / 4; const wrap = (k, x) => (k === n ? at(0, x + 2.5 * PI2) : at(k, x)); g.quad(at(i, p), wrap(i + 1, p), wrap(i + 1, q), at(i, q), s % 2 ? 0xe06ac8 : 0xf08ad8); g.quad(at(i, q), wrap(i + 1, q), wrap(i + 1, p), at(i, p), s % 2 ? 0xe06ac8 : 0xf08ad8); }
  for (let i = 0; i < 10; i += 1) { const a = (i / 10) * PI2; const hoop = new Shape(); const M = 16; const y = 1.05 + Math.sin(a * 5) * 0.12; const c = i % 2 ? 0x2aa58c : 0x4b9cf0; const p = (k, r, z) => { const u = (k / M) * PI2; const q = r * (1 + 0.14 * Math.sin(2 * u + i)); return [Math.cos(u) * q, y + Math.sin(u) * q, z + Math.sin(u * 2) * 0.09]; };
    for (let k = 0; k < M; k += 1) { hoop.quad(p(k, 0.52, 0.07), p(k + 1, 0.52, 0.07), p(k + 1, 0.52, -0.07), p(k, 0.52, -0.07), c).quad(p(k, 0.52, -0.07), p(k + 1, 0.52, -0.07), p(k + 1, 0.52, 0.07), p(k, 0.52, 0.07), c); for (const z of [-0.07, 0.07]) hoop.quad(p(k, 0.4, z), p(k, 0.52, z), p(k + 1, 0.52, z), p(k + 1, 0.4, z), c).quad(p(k + 1, 0.4, z), p(k + 1, 0.52, z), p(k, 0.52, z), p(k, 0.4, z), c); }
    g.add(hoop, Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05, -a).cyl(Math.cos(a) * 1.05, 0.2, Math.sin(a) * 1.05, 0.05, 0.05, 0.4, STEEL, 6); }
  return g;
}
/** Boule de métal liquide, entourée de pistons qui frappent ensemble. */
function pistons() {
  const g = stand(0x6b4a3a); g.ball(0, 1.35, 0, 0.72, STEEL, 0.72, 14).ring(1.29, 0.7, 0.78, 0.12, 0xff8a3c, 26); const arm = (x) => new Shape().box(x, -0.13, 0, 0.5, 0.26, 0.26, 0xffb61b, 0.03).box(x + 0.35, -0.08, 0, 0.36, 0.16, 0.16, 0x8fa3bd, 0.02).box(x + 0.56, -0.19, 0, 0.14, 0.38, 0.38, DARK, 0.03);
  for (const [y, n, r] of [[1.35, 10, 0.78], [1.86, 6, 0.6], [0.84, 6, 0.6]]) for (let i = 0; i < n; i += 1) { const a = (i / n) * PI2 + y; g.add(arm(r + 0.1), 0, y, 0, a); } for (let i = 0; i < 4; i += 1) { const a = i * 1.571 + 0.78; g.box(Math.cos(a) * 0.95, 0.2, Math.sin(a) * 0.95, 0.14, 0.62, 0.14, DARK); }
  return g.cyl(0, 1.98, 0, 0.16, 0.12, 0.6, 0xff8a3c, 10).ball(0, 2.62, 0, 0.13, 0xff9d4a, 0.13, 8);
}
/** Longue machine couchée : deux anneaux de plasma foncent l'un vers l'autre vers la chambre du centre. */
function rings() {
  const g = stand(0x4a3a7a); const lie = (r0, r1, x, w, hex) => { for (let i = 0; i < 16; i += 1) { const a = (i / 16) * PI2; const b = ((i + 1) / 16) * PI2; const p = (u, r, q) => [q, 1.15 + Math.sin(u) * r, Math.cos(u) * r]; g.quad(p(a, r1, x - w / 2), p(b, r1, x - w / 2), p(b, r1, x + w / 2), p(a, r1, x + w / 2), hex); g.quad(p(a, r1, x + w / 2), p(b, r1, x + w / 2), p(b, r0, x + w / 2), p(a, r0, x + w / 2), hex); g.quad(p(b, r1, x - w / 2), p(a, r1, x - w / 2), p(a, r0, x - w / 2), p(b, r0, x - w / 2), hex); g.quad(p(b, r0, x - w / 2), p(a, r0, x - w / 2), p(a, r0, x + w / 2), p(b, r0, x + w / 2), hex); } };
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i += 1) lie(0.42, 0.6 - i * 0.03, s * (0.62 + i * 0.32), 0.17, i % 2 ? 0x4b9cf0 : COPPER); lie(0.16, 0.34, s * 0.95, 0.16, PLASMA); lie(0.16, 0.34, s * 1.42, 0.14, 0xf08ad8); for (const x of [0.65, 1.5]) g.box(s * x, 0.2, 0, 0.12, 0.5, 0.8, DARK); g.box(s * 1.72, 0.85, 0, 0.12, 0.6, 0.6, 0x5b6f8f, 0.04); }
  lie(0.3, 0.82, 0, 0.5, WHITE); lie(0, 0.3, 0, 0.42, 0xff9d4a); lie(0.6, 0.88, 0, 0.12, 0xffb61b); return g.box(0, 0.2, 0, 0.5, 0.35, 1.1, DARK, 0.03).cyl(0, 1.95, 0, 0.1, 0.1, 0.45, STEEL, 8);
}
/** Allée d'arbres : dalles claires, bancs, lampadaires, et une grande bobine d'ITER en arche au bout. */
function walk() {
  const g = new Shape(); g.box(0, 0.06, 0, 1.5, 0.06, 5.2, 0xf0e2c4, 0.02); for (let i = 0; i < 9; i += 1) g.box(0, 0.12, -2.4 + i * 0.6, 1.5, 0.012, 0.05, 0xd8c49a); g.cyl(0, 0.06, 0.5, 1.15, 1.15, 0.07, 0xf6ecd6, 26).ring(0.13, 0.86, 1.0, 0.02, 0x2aa58c, 26).cyl(0, 0.13, 0.5, 0.42, 0.4, 0.16, 0xdfe5ec, 18).torus(0.5, 0.26, 0.1, PLASMA, 20, 7);
  const arch = new Shape(); const M = 18; for (let k = 0; k < M; k += 1) { const p = (j, r, z) => { const u = (j / M) * Math.PI; return [Math.cos(u) * r, 0.1 + Math.sin(u) * r * 1.35, z]; }; for (const [r, s] of [[1.12, 1], [0.8, -1]]) { const q = [p(k, r, 0.17), p(k + 1, r, 0.17), p(k + 1, r, -0.17), p(k, r, -0.17)]; if (s > 0) arch.quad(...q.reverse(), COPPER); else arch.quad(...q, 0xb8763a); } arch.quad(p(k, 0.8, 0.17), p(k, 1.12, 0.17), p(k + 1, 1.12, 0.17), p(k + 1, 0.8, 0.17), 0xe8a860).quad(p(k + 1, 0.8, -0.17), p(k + 1, 1.12, -0.17), p(k, 1.12, -0.17), p(k, 0.8, -0.17), 0xe8a860); }
  for (const s of [-1, 1]) arch.box(s * 0.96, 0, 0, 0.5, 0.2, 0.5, 0x8c97a8, 0.03); g.add(arch, 0, 0, -1.95);
  for (const s of [-1, 1]) for (const z of [-0.95, 1.95]) { g.box(s * 0.98, 0.1, z, 0.28, 0.2, 0.7, wood, 0.02).box(s * 1.1, 0.28, z, 0.06, 0.24, 0.7, wood, 0.01).cyl(s * 0.95, 0.06, z + 0.62, 0.035, 0.03, 1.15, DARK, 6).ball(s * 0.95, 1.28, z + 0.62, 0.1, 0xfff0b8, 0.1, 8); } return g;
}
/** Grande halle à toit en dents de scie, pont roulant jaune et pièces posées devant. */
function hall() {
  const g = new Shape(); g.box(0, 0, -0.5, 3.3, 1.35, 2.0, 0xe9d9bb, 0.04).box(0, 0, -0.5, 3.36, 0.3, 2.06, 0xe8823a, 0.04); for (let i = 0; i < 3; i += 1) { const x = -1.1 + i * 1.1; g.tri([x - 0.55, 1.35, 0.5], [x + 0.55, 1.35, 0.5], [x - 0.55, 1.95, 0.5], 0xe9d9bb).tri([x - 0.55, 1.95, -1.5], [x + 0.55, 1.35, -1.5], [x - 0.55, 1.35, -1.5], 0xe9d9bb).quad([x - 0.55, 1.95, 0.5], [x + 0.55, 1.35, 0.5], [x + 0.55, 1.35, -1.5], [x - 0.55, 1.95, -1.5], 0x5b6f8f).quad([x - 0.55, 1.35, -1.5], [x - 0.55, 1.35, 0.5], [x - 0.55, 1.95, 0.5], [x - 0.55, 1.95, -1.5], 0x9ad4ee); }
  for (const x of [-1.05, 0, 1.05]) g.box(x, 0.05, 0.52, 0.78, 0.95, 0.05, x ? 0xc7d2de : 0x33415c).box(x, 1.05, 0.53, 0.78, 0.1, 0.06, 0xe8823a); for (const s of [-1, 1]) g.box(s * 1.45, 0, 1.35, 0.12, 1.25, 0.12, 0xffb61b); g.box(0, 1.25, 1.35, 3.1, 0.16, 0.18, 0xffb61b, 0.02).box(0.35, 1.12, 1.35, 0.3, 0.14, 0.3, DARK).box(0.35, 0.62, 1.35, 0.03, 0.5, 0.03, DARK).box(0.35, 0.32, 1.35, 0.55, 0.3, 0.3, STEEL, 0.02);
  g.cyl(-0.65, 0, 1.35, 0.3, 0.3, 0.34, COPPER, 16).cyl(-0.65, 0.34, 1.35, 0.14, 0.14, 0.02, DARK, 12); return g;
}
/** Deux ailes blanches vitrées autour d'une rotonde, avec un anneau de plasma sur le toit. */
function labs() {
  const g = new Shape(); for (const s of [-1, 1]) { g.box(s * 1.2, 0, -0.55, 1.35, 1.25, 1.5, WHITE, 0.05).box(s * 1.2, 1.25, -0.55, 1.45, 0.1, 1.6, 0x2678dc, 0.03); for (const y of [0.25, 0.78]) g.box(s * 1.2, y, 0.21, 1.1, 0.32, 0.03, 0x5aa9d8).box(s * 1.885, y, -0.55, 0.03, 0.32, 1.2, 0x5aa9d8); g.box(s * 1.2, 1.35, -0.55, 0.9, 0.05, 0.9, 0x24406e).box(s * 1.2, 1.4, -0.55, 0.8, 0.02, 0.8, 0x3d6fb8); }
  g.cyl(0, 0, -0.3, 0.78, 0.78, 1.7, 0x9ad4ee, 22); for (let i = 0; i < 11; i += 1) { const a = (i / 11) * PI2; g.box(Math.cos(a) * 0.78, 0, -0.3 + Math.sin(a) * 0.78, 0.07, 1.7, 0.07, WHITE); } g.cyl(0, 1.7, -0.3, 0.88, 0.88, 0.12, WHITE, 22).cyl(0, 1.82, -0.3, 0.2, 0.16, 0.2, STEEL, 10); const ring = new Shape().torus(0.16, 0.46, 0.13, PLASMA, 22, 8); g.add(ring, 0, 1.95, -0.3); g.box(0, 0, 0.6, 0.62, 0.7, 0.2, DARK, 0.02).box(0, 0.7, 0.68, 0.9, 0.08, 0.45, 0x2678dc, 0.02);
  return g;
}
/** Façade de pierre à colonnes, fronton, deux ailes et une tour d'horloge. */
function faculty() {
  const g = new Shape(); const stone = 0xf3e2bd; const roof = 0xd8663a; for (const s of [-1, 1]) { g.box(s * 1.25, 0, -0.5, 1.2, 1.1, 1.4, stone, 0.03).hip(s * 1.25, 1.1, -0.5, 1.32, 1.52, 0.42, roof, 0.06); for (const y of [0.2, 0.65]) for (const x of [-0.32, 0, 0.32]) g.box(s * 1.25 + x, y, 0.21, 0.18, 0.3, 0.03, 0x4f7fae); }
  g.box(0, 0, -0.45, 1.5, 1.5, 1.5, stone, 0.03).box(0, 0, 0.55, 1.7, 0.12, 0.7, 0xe3d0a6).box(0, 0.12, 0.5, 1.6, 0.08, 0.55, 0xeedcb4); for (let i = 0; i < 5; i += 1) g.cyl(-0.62 + i * 0.31, 0.2, 0.52, 0.07, 0.06, 0.95, 0xffffff, 10); g.box(0, 1.15, 0.5, 1.6, 0.16, 0.42, 0xfff6de, 0.02).tri([-0.8, 1.31, 0.71], [0.8, 1.31, 0.71], [0, 1.72, 0.71], 0xfff6de).quad([-0.8, 1.31, 0.71], [0, 1.72, 0.71], [0, 1.72, 0.2], [-0.8, 1.31, 0.2], roof).quad([0, 1.72, 0.71], [0.8, 1.31, 0.71], [0.8, 1.31, 0.2], [0, 1.72, 0.2], roof).box(0, 0.2, 0.31, 0.34, 0.72, 0.03, 0x7a4a2c);
  g.hip(0, 1.5, -0.45, 1.6, 1.6, 0.35, roof, 0.06).box(0, 1.6, -0.5, 0.52, 0.95, 0.52, stone, 0.02).hip(0, 2.55, -0.5, 0.62, 0.62, 0.5, 0x2aa58c, 0.05); for (let i = 0; i < 14; i += 1) { const a = (i / 14) * PI2; const b = ((i + 1) / 14) * PI2; g.tri([0, 2.25, -0.22], [Math.cos(a) * 0.17, 2.25 + Math.sin(a) * 0.17, -0.22], [Math.cos(b) * 0.17, 2.25 + Math.sin(b) * 0.17, -0.22], 0xffffff); } g.box(0, 2.24, -0.21, 0.02, 0.13, 0.01, DARK).box(0.045, 2.24, -0.21, 0.09, 0.02, 0.01, DARK); return g;
}
export const LEISURE = { 'p/walk': walk, 'p/hallciv': hall, 'p/labs': labs, 'p/faculty': faculty, 'p/stadium': stadium, 'p/cinema': cinema, 'p/beach': beach, 'p/cutter': cutter, 'p/m_petit': small, 'p/m_ruban': ribbon, 'p/m_pistons': pistons, 'p/m_anneaux': rings };
/** Pièces d'un de ces bâtiments. Renvoie faux si ce n'en est pas un. */
export function leisureParts(b, add, up) {
  if (b.type === 'stade') { add('p/plotL', 0, 0); add('p/stadium', 0, 0, { s: 0.98, y: 0.1 }); return true; }
  if (b.type === 'cinema') { add('p/plotM', 0, 0); add('p/cinema', 0, -0.35, { s: 1.45 }); add('p/plane', -2.3, 2.1, { s: 0.8 }); add('p/plane', 2.3, 2.1, { s: 0.8 }); if (up) add('com/detail-parasol-a', 1.2, 2.2, { w: 0.8 }); return true; }
  if (b.type === 'plage') { add('p/gardenM', 0, 0); add('p/beach', 0, 0, { y: 0.03 }); add('p/person', 0.75, 1.9); add('p/person2', -1.0, 1.7); if (up) add('com/detail-parasol-b', -2.0, 1.6, { w: 0.9 }); return true; }
  if (b.type === 'decoupe') { add('p/plotM', 0, 0); add('p/cutter', 0, -0.2, { s: 1.5 }); add('car/truck', 1.4, 2.1, { w: 0.9, rot: Math.PI / 2 }); return true; }
  if (b.type === 'promenade') { add('p/gardenM', 0, 0); add('p/walk', 0, 0); for (const x of [-1.9, 1.9]) for (const z of [-1.9, 0, 1.9]) add('p/plane', x, z, { s: 0.85 }); add('p/person', 0.35, 1.9); add('p/person2', -0.4, -0.7); return true; }
  if (b.type === 'civil') { add('p/plotM', 0, 0); add('p/hallciv', 0, -0.25, { s: 1.45 }); add('car/truck', -1.7, 2.35, { w: 0.9, rot: Math.PI / 2 }); return true; }
  if (b.type === 'campus') { add('p/gardenM', 0, 0); add('p/labs', 0, -0.4, { s: 1.35 }); add('p/plane', -2.2, 1.9, { s: 0.8 }); add('p/plane', 2.2, 1.9, { s: 0.8 }); add('p/person', 0.6, 1.8); add('p/person3', -0.7, 2.1); return true; }
  if (b.type === 'universite') { add('p/gardenM', 0, 0); add('p/faculty', 0, -0.5, { s: 1.4 }); add('p/olive', -2.1, 2.0, { s: 0.85 }); add('p/olive', 2.1, 2.0, { s: 0.85 }); add('p/person', -0.8, 1.8); add('p/person2', 0.5, 2.1); add('p/person3', 1.1, 1.7); return true; }
  if (/^m_(petit|ruban|pistons|anneaux)$/.test(b.type)) { add('p/gardenM', 0, 0); add(`p/${b.type}`, 0, -0.1, { s: 1.35 }); add('p/person', -2.0, 2.2); add('p/person3', 1.5, 2.35); add('p/olive', 2.35, -2.3, { s: 0.8 }); add('p/olive', -2.35, -2.3, { s: 0.8 }); return true; }
  return false;
}
