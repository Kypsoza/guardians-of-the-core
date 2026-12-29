// Massifs calcaires d'une région en fer à cheval : falaises, crêtes et éperons dessinés à la demi-case, avec leur garrigue.
// La roche part de la hauteur exacte du sol voisin : aucune fissure, et la montagne continue au-delà de la carte.
import * as THREE from 'three';
import { N } from '../core/data.js';

const T = 2; const HALF = (N * T) / 2; export const PAD = 18; const K = 2; const W = (N + PAD * 2) * K + 1; const SIDE = N + PAD * 2; const STEP = 0.9;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); const inside = (c, r) => c >= 0 && r >= 0 && c < N && r < N;

/** `noise(x, y, s)` : bruit doux de la scène, de 0 à 1. */
export function createMassif(noise) {
  let key = ''; let H = new Float32Array(W * W); let B = new Float32Array(W * W); let D = null; let rock = new Uint8Array(SIDE * SIDE); let geo = null; let tint = '';
  const cell = (c, r) => (r + PAD) * SIDE + c + PAD; const node = (x, y) => y * W + x; const within = (c, r) => c >= -PAD && r >= -PAD && c < N + PAD && r < N + PAD;
  const at = (c, r) => within(c, r) && rock[cell(c, r)] === 1;
  /** Recalcule les hauteurs quand la région change. `wet` : l'eau, dedans et dehors. */
  function update(id, land, level, wet) {
    if (id === key) return false; key = id; geo = null; const t = (c, r) => land[clamp(r, 0, N - 1) * N + clamp(c, 0, N - 1)]; rock.fill(0);
    for (let r = -PAD; r < N + PAD; r += 1) for (let c = -PAD; c < N + PAD; c += 1) if (t(c, r) === 'roc' && !wet(c, r) && (inside(c, r) || (!wet(c - 1, r) && !wet(c + 1, r)))) rock[cell(c, r)] = 1;
    D = new Float32Array(W * W).fill(99); B.fill(0); for (let y = 0; y < W; y += 1) for (let x = 0; x < W; x += 1) { // distance au bord de la roche ; sol le plus haut autour du point
      const c = x / K - PAD; const r = y / K - PAD; const cs = Number.isInteger(c) ? [c - 1, c] : [Math.floor(c)]; const rs = Number.isInteger(r) ? [r - 1, r] : [Math.floor(r)]; let top = 0; let open = false; for (const a of cs) for (const b of rs) { top = Math.max(top, level(a, b)); if (within(a, b) && !at(a, b)) open = true; } if (open) D[node(x, y)] = 0; B[node(x, y)] = top * STEP; }
    const s = 1 / K; const d = s * Math.SQRT2; for (let y = 0; y < W; y += 1) for (let x = 0; x < W; x += 1) { const i = node(x, y); if (x) D[i] = Math.min(D[i], D[i - 1] + s); if (y) { D[i] = Math.min(D[i], D[i - W] + s); if (x) D[i] = Math.min(D[i], D[i - W - 1] + d); if (x < W - 1) D[i] = Math.min(D[i], D[i - W + 1] + d); } } for (let y = W - 1; y >= 0; y -= 1) for (let x = W - 1; x >= 0; x -= 1) { const i = node(x, y); if (x < W - 1) D[i] = Math.min(D[i], D[i + 1] + s); if (y < W - 1) { D[i] = Math.min(D[i], D[i + W] + s); if (x < W - 1) D[i] = Math.min(D[i], D[i + W + 1] + d); if (x) D[i] = Math.min(D[i], D[i + W - 1] + d); } }
    const seed = land.length ? id.length * 7 + (parseInt(id, 10) % 997) : 1; for (let y = 0; y < W; y += 1) for (let x = 0; x < W; x += 1) { const i = node(x, y); const v = D[i]; if (!v) { H[i] = 0; continue; } const c = x / K; const r = y / K; const ridge = 1 - Math.abs(noise(c / 4.6, r / 4.6, seed) * 2 - 1); const rough = noise(c / 1.3, r / 1.3, seed + 5) - 0.5; const wall = 2.5 * (1 - Math.exp(-v / 0.75)); H[i] = wall + Math.min(v, 14) * (0.42 + ridge * 0.72) + rough * Math.min(1.6, 0.5 + v * 0.3) + ridge * ridge * Math.min(2.4, v * 0.55); }
    return true;
  }
  /** Hauteur de la roche au-dessus du sol, au coin d'une case. */
  const peak = (c, r) => { if (!key || !within(c, r)) return 0; return H[node((c + PAD) * K, (r + PAD) * K)]; };
  /** Hauteur totale en un point, ou null hors de la roche. */
  const top = (c, r) => { if (!at(Math.floor(c), Math.floor(r))) return null; const i = node(clamp(Math.round((c + PAD) * K), 0, W - 1), clamp(Math.round((r + PAD) * K), 0, W - 1)); return H[i] + B[i]; };
  /** La montagne en une seule forme. `own(c, r)` : la case est-elle à la ville ? Le reste s'éteint un peu. */
  function build(look, own) {
    if (geo && look === tint) return geo; tint = look; const pos = []; const col = []; const stone = new THREE.Color(0xcfc4ae); const pale = new THREE.Color(0xe6dcc6); const dark = new THREE.Color(0xa99c88); const scrub = new THREE.Color(look === 'hiver' ? 0xdfe6e4 : look === 'automne' ? 0xa99a55 : 0x8da262); const far = new THREE.Color(0x7f978c); const c0 = new THREE.Color(); const y0 = (x, y) => H[node(x, y)] + B[node(x, y)]; const px = (x) => (x / K - PAD) * T - HALF;
    const tri = (a, b, c, shade) => { const ux = px(b[0]) - px(a[0]); const uz = px(b[1]) - px(a[1]); const vx = px(c[0]) - px(a[0]); const vz = px(c[1]) - px(a[1]); const uy = y0(...b) - y0(...a); const vy = y0(...c) - y0(...a); const nx = uy * vz - uz * vy; const ny = uz * vx - ux * vz; const nz = ux * vy - uy * vx; const flat = Math.abs(ny) / Math.hypot(nx, ny, nz); const mx = (a[0] + b[0] + c[0]) / 3; const my = (a[1] + b[1] + c[1]) / 3; const n = noise(mx / 5, my / 5, 91); const f = noise(mx / 1.7, my / 1.7, 33); c0.copy(stone).lerp(f > 0.5 ? pale : dark, Math.abs(f - 0.5) * 1.1); const green = clamp((flat - 0.52) * 3.4, 0, 1) * clamp((n - 0.28) * 3, 0, 1); c0.lerp(scrub, green * 0.9); if (!shade) c0.lerp(far, 0.3); for (const p of [a, b, c]) { pos.push(px(p[0]), y0(...p), px(p[1])); col.push(c0.r, c0.g, c0.b); } };
    for (let r = -PAD; r < N + PAD; r += 1) for (let c = -PAD; c < N + PAD; c += 1) {
      if (!at(c, r)) continue; const mineHere = own(c, r); const x0 = (c + PAD) * K; const z0 = (r + PAD) * K;
      for (let v = 0; v < K; v += 1) for (let u = 0; u < K; u += 1) { const x = x0 + u; const y = z0 + v; if ((x + y) % 2) { tri([x, y], [x, y + 1], [x + 1, y], mineHere); tri([x + 1, y], [x, y + 1], [x + 1, y + 1], mineHere); } else { tri([x, y], [x, y + 1], [x + 1, y + 1], mineHere); tri([x, y], [x + 1, y + 1], [x + 1, y], mineHere); } }
      // Jupe : du pied de la falaise jusqu'au sol voisin, un peu en dessous.
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!within(c + dx, r + dy) || at(c + dx, r + dy)) continue; for (let i = 0; i < K; i += 1) { const p = dx ? [x0 + (dx > 0 ? K : 0), z0 + i] : [x0 + i, z0 + (dy > 0 ? K : 0)]; const q = dx ? [p[0], p[1] + 1] : [p[0] + 1, p[1]]; const [a, b] = dx > 0 || dy < 0 ? [q, p] : [p, q]; const A = [px(a[0]), y0(...a), px(a[1])]; const C = [px(b[0]), y0(...b), px(b[1])]; const low = -0.5; pos.push(...A, A[0], low, A[2], ...C, ...C, A[0], low, A[2], C[0], low, C[2]); c0.copy(dark); for (let n = 0; n < 6; n += 1) col.push(c0.r, c0.g, c0.b); } }
    }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); return geo;
  }
  return { update, peak, top, at, build, near: (c, r) => (D && within(c, r) ? D[node((c + PAD) * K, (r + PAD) * K)] : 0), clear() { key = ''; } };
}
