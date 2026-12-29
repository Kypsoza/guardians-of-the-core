// Relief des cartes 1.0 : des plateaux séparés d'un seul palier, et des crêtes de roche à contourner ou à percer.
// Le numéro du générateur est rangé dans la graine (tranche de dix milliards) : une partie d'avant garde son terrain, au détail près.
import { N, ZONE, OFF, HOME_ZONES, SITE_ROAD } from './data.js';
import { mapOf } from './maps.js';

export const GEN = 1e10;
/** Provence en fer à cheval : les nouvelles cartes de Provence, depuis la 0.11. */
export const SHOE = 3 * GEN;
/** Au-dessus de cette tranche, la région a été dessinée sur mesure pour une ville déjà bâtie : son sol est écrit dans la partie (core/region.js). */
export const OWN = 2 ** 36;
/** Façon de dessiner cette carte : 1 avant la 1.0, 2 avec relief, 3 en fer à cheval, 4 sur mesure. */
export const genOf = (seed) => (seed >= OWN ? 4 : seed >= SHOE ? 3 : seed >= GEN ? 2 : 1);
/** La graine d'avant la mise à jour de la région. Tout ce qui se tire au sort (noms, marché, météo) continue ainsi la même suite. */
export const oldOf = (seed) => (seed || 0) % OWN;
/** La même graine sans son numéro de générateur. */
export const baseOf = (seed) => oldOf(seed) % GEN;
const at = (c, r) => r * N + c; const within = (c, r) => c >= 0 && r >= 0 && c < N && r < N; const ACROSS = N / ZONE;
const wave = (p, c, r) => (Math.sin(c * 0.31 + p) + Math.sin(r * 0.27 - p * 1.3) + Math.sin((c + r) * 0.19 + p * 0.7)) / 3;
/** Paliers voulus selon la vocation : le minerai est en hauteur, les champs et la ville en bas. */
const RISE = { provence: { mines: [1, 2], plaine: [0, 1], champs: [0, 0] }, ile: { mines: [1, 1], plaine: [0, 1], champs: [0, 0] }, montagne: { mines: [2, 3], plaine: [1, 2], champs: [0, 1] }, desert: { mines: [1, 2], plaine: [0, 1], champs: [0, 0] } };
const WIDE = 4; // largeur d'une terrasse, en cases : jamais deux paliers d'un coup

/** Ajoute les crêtes sur le terrain `t`, puis calcule les paliers. `role` : vocation d'une zone. */
export function sculpt(seed, t, role, rng, flat = []) { // `flat` : zones d'une ville d'avant, gardées telles quelles
  const base = baseOf(seed); const R = rng(base + 100003); const map = mapOf(seed); const p = (base % 83) * 0.9; ridges(t, role, R, p, flat);
  const want = Array.from({ length: ACROSS * ACROSS }, (_, z) => { const q = RISE[map][role(z)]; const v = R(); return q ? (v < 0.5 ? q[0] : q[1]) : 0; });
  const h = new Float32Array(N * N);
  for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { const x = Math.max(0, Math.min(N - 1, Math.round(c + wave(p, c, r) * 3))); const y = Math.max(0, Math.min(N - 1, Math.round(r + wave(p + 2, r, c) * 3))); h[at(c, r)] = want[Math.floor(y / ZONE) * ACROSS + Math.floor(x / ZONE)]; }
  // Le bas de la carte : l'eau et sa rive, la route du pont, la plaine du départ.
  const low = new Set(); for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { const z = Math.floor(r / ZONE) * ACROSS + Math.floor(c / ZONE); if (t[at(c, r)] === 'eau' || HOME_ZONES.includes(z) || flat.includes(z) || (r === SITE_ROAD.r && c >= SITE_ROAD.c)) low.add(at(c, r)); }
  // Chaque case ne dépasse la plus basse de ses voisines que d'un palier, toutes les WIDE cases.
  const d = new Float32Array(N * N); for (let i = 0; i < N * N; i += 1) d[i] = low.has(i) ? -1 : h[i] * WIDE; // -1 : une marge d'une case au bord de l'eau
  for (let turn = 0; turn < 2; turn += 1) { for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { const i = at(c, r); if (c) d[i] = Math.min(d[i], d[i - 1] + 1); if (r) d[i] = Math.min(d[i], d[i - N] + 1); } for (let r = N - 1; r >= 0; r -= 1) for (let c = N - 1; c >= 0; c -= 1) { const i = at(c, r); if (c < N - 1) d[i] = Math.min(d[i], d[i + 1] + 1); if (r < N - 1) d[i] = Math.min(d[i], d[i + N] + 1); } }
  const out = new Uint8Array(N * N); for (let i = 0; i < N * N; i += 1) out[i] = Math.max(0, Math.ceil(d[i] / WIDE - 1e-6)); return out;
}
/** Deux ou trois crêtes de roche entre la ville et les bassins miniers. Elles laissent toujours un passage à chaque bout. */
function ridges(t, role, R, p, held) {
  const spots = []; for (let z = 0; z < ACROSS * ACROSS; z += 1) { if (HOME_ZONES.includes(z) || role(z) !== 'mines') continue; const x = z % ACROSS; const y = Math.floor(z / ACROSS); const mid = (ACROSS - 1) / 2; const flat = Math.abs(x - mid) > Math.abs(y - mid); spots.push({ x, y, flat, v: R() }); }
  spots.sort((a, b) => a.v - b.v); for (const { x, y, flat } of spots.slice(0, 3)) {
    const c0 = x * ZONE; const r0 = y * ZONE; const edge = flat ? (x < ACROSS / 2 ? c0 + ZONE - 1 : c0) : y < ACROSS / 2 ? r0 + ZONE - 1 : r0; const thick = 2 + Math.floor(R() * 2);
    for (let i = 2; i < ZONE - 2; i += 1) for (let j = 0; j < thick; j += 1) { const bend = Math.round(wave(p, i * 2, x + y * 7) * 1.2); const q = edge + (flat ? (x < ACROSS / 2 ? -j : j) : y < ACROSS / 2 ? -j : j) + bend; const c = flat ? q : c0 + i; const r = flat ? r0 + i : q; if (within(c, r) && !held.includes(Math.floor(r / ZONE) * ACROSS + Math.floor(c / ZONE)) && (t[at(c, r)] === 'herbe' || t[at(c, r)] === 'foret') && !(r >= SITE_ROAD.r - 1 && r <= SITE_ROAD.r + 1 && c >= SITE_ROAD.c - 1)) t[at(c, r)] = 'roc'; }
  }
}
