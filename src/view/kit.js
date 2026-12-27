// Petites briques communes aux dessins de bâtiments : roues, engrenages, tapis, rails, treillis.
import { Shape } from './geo.js';
import { round } from './plots.js';

export const WHITE = 0xf6f8fa; export const DARK = 0x33415c; export const NAVY = 0x24324c; export const PANE = 0x5aa9d8; export const GOLD = 0xffb61b; export const BLUE = 0x2678dc; export const TEAL = 0x2aa58c; export const RED = 0xd83a3a; export const STEEL = 0xc3ced9; export const GREY = 0x8b95a5; export const WOOD = 0x8a5a36; export const CREAM = 0xf3e3c0; export const BRICK = 0xb8593f; export const COPPER = 0xd98a3d; export const GLOW = 0xff9d4a; export const LEAF = 0x6fae48; export const PINK = 0xe884d8; export const VIOLET = 0x7b57c4;
export const PI = Math.PI; export const TAU = PI * 2;
/** Couche une forme : son axe vertical passe le long de x ('x') ou de z ('z'). */
export function lay(o, axis) { const n = new Shape(); n.c = o.c; for (const k of ['p', 'n']) for (let i = 0; i < o[k].length; i += 3) { const [x, y, z] = [o[k][i], o[k][i + 1], o[k][i + 2]]; if (axis === 'x') n[k].push(y, -x, z); else n[k].push(x, -z, y); } return n; }
/** Penche une forme autour de z, puis la pose. */
export function lean(o, a) { const c = Math.cos(a); const s = Math.sin(a); const n = new Shape(); n.c = o.c; for (const k of ['p', 'n']) for (let i = 0; i < o[k].length; i += 3) n[k].push(o[k][i] * c - o[k][i + 1] * s, o[k][i] * s + o[k][i + 1] * c, o[k][i + 2]); return n; }
export const S = () => new Shape();
/** Roue ou bobine debout, face à l'avant (axe z) ou de côté (axe x). */
export const drum = (g, x, y, z, r, w, hex, axis = 'z', seg = 18) => g.add(lay(S().cyl(0, 0, 0, r, r, w, hex, seg).cyl(0, 0.001, 0, 0, r, 0, hex, seg), axis), x - (axis === 'x' ? w / 2 : 0), y, z - (axis === 'z' ? w / 2 : 0));
export const hoop = (g, x, y, z, R, r, hex, axis = 'z', seg = 20, from = 0, to = TAU) => g.add(lay(S().torus(0, R, r, hex, seg, 7, from, to), axis), x, y, z);
export function gear(g, x, y, z, r, w, hex, hub = DARK, n = 10, axis = 'z') { const o = S().cyl(0, 0, 0, r, r, w, hex, 20).cyl(0, w, 0, r * 0.35, r * 0.35, 0.03, hub, 12); round(n, (a) => { o.add(S().box(r + 0.06, 0, 0, r * 0.3, w, r * 0.32, hex), 0, 0, 0, -a); }); return axis === 'y' ? g.add(o, x, y, z) : g.add(lay(o, axis), x, y, z); }
/** Tapis incliné de (x0, y0) à (x1, y1), dans le plan z. */
export function belt(g, x0, y0, x1, y1, z, load, w = 0.36) { const L = Math.hypot(x1 - x0, y1 - y0); const o = S().box(L / 2, 0, 0, L, 0.08, w, NAVY).box(L / 2, -0.03, w / 2, L, 0.16, 0.05, GOLD).box(L / 2, -0.03, -w / 2, L, 0.16, 0.05, GOLD); for (let i = 0.3; i < L; i += 0.42) o.box(i, 0.08, 0, 0.2, 0.12, w * 0.6, load, 0.03); g.add(lean(o, Math.atan2(y1 - y0, x1 - x0)), x0, y0, z); for (const t of [0.25, 0.75]) { const x = x0 + (x1 - x0) * t; g.box(x, 0, z, 0.1, y0 + (y1 - y0) * t, w * 0.8, STEEL); } return g; }
export const crate = (g, x, z, s, hex, y = 0) => g.box(x, y, z, s, s * 0.8, s, hex, 0.03);
export const cart = (g, x, z, hex, load) => { g.box(x, 0.14, z, 0.6, 0.3, 0.42, hex, 0.03).ball(x, 0.46, z, 0.26, load, 0.14, 7); for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) g.box(x + a, 0, z + b, 0.14, 0.14, 0.05, 0x20283a); return g; };
export const rails = (g, x0, x1, z) => { g.box((x0 + x1) / 2, 0.03, z - 0.14, x1 - x0, 0.05, 0.05, GREY).box((x0 + x1) / 2, 0.03, z + 0.14, x1 - x0, 0.05, 0.05, GREY); for (let x = x0 + 0.1; x < x1; x += 0.32) g.box(x, 0, z, 0.1, 0.04, 0.46, WOOD); return g; };
export const crystal = (g, x, y, z, h, hex, a = 0) => g.add(lean(S().cyl(0, 0, 0, h * 0.18, h * 0.2, h * 0.7, hex, 6, false).cyl(0, h * 0.7, 0, h * 0.2, 0, h * 0.3, hex, 6), a), x, y, z);
/** Poutrelle en treillis, debout. */
export function mast(g, x, z, h, w, hex, alt = hex) { const n = Math.max(2, Math.round(h / 0.6)); for (let i = 0; i < n; i += 1) { const k0 = 1 - (i / n) * 0.45; const c = i % 2 ? alt : hex; for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(x + a * w * k0, (i * h) / n, z + b * w * k0, 0.09, h / n + 0.02, 0.09, c); g.box(x, ((i + 1) * h) / n - 0.06, z, w * 2 * k0 + 0.06, 0.06, w * 2 * k0 + 0.06, c); } return g; }

