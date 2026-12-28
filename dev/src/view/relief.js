// Relief des cartes 1.0 : hauteur du sol en tout point, pentes sous les routes, talus entre deux paliers et entrées de tunnel.
// Une carte d'avant n'a qu'un palier : tout vaut alors zéro et rien n'est recalculé.
import { N } from '../core/data.js';
import { key, inside, levels, terrain } from '../core/world.js';
import { Shape } from './geo.js';

const T = 2; const HALF = (N * T) / 2; export const STEP = 0.9; // hauteur d'un palier
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function createRelief() {
  let S = null; let lv = null; let on = false; let ramps = new Map(); let seen = null; let sig = 0;
  const lvl = (c, r) => lv[key(Math.max(0, Math.min(N - 1, c)), Math.max(0, Math.min(N - 1, r)))];
  /** À rappeler quand la ville change. Rend un numéro qui ne bouge que si une pente apparaît ou disparaît. */
  function update(next) {
    S = next; lv = levels(S.seed); on = lv.some((v) => v); if (!on) { ramps = new Map(); sig = 0; seen = null; return sig; } if (seen && seen[0] === S.roads && seen[1] === S.rails && seen[2] === S.roads.length && seen[3] === S.seed) return sig; seen = [S.roads, S.rails, S.roads.length, S.seed];
    ramps = new Map(); sig = 1; for (const list of [S.roads, S.rails || []]) { const all = new Set(list); for (const k of list) { const c = k % N; const r = (k - c) / N; SIDES.forEach(([dx, dy], i) => { const q = key(c + dx, r + dy); if (!inside(c + dx, r + dy) || !all.has(q) || lv[q] === lv[k]) return; const e = ramps.get(k) || [0, 0, 0, 0]; e[i] = (lv[q] - lv[k]) / 2; ramps.set(k, e); sig = (sig * 31 + k * 4 + i) % 1e9; }); } } return sig;
  }
  /** Hauteur dans cette case, à la position u, v (de 0 à 1). */
  function inCell(c, r, u, v) { if (!on) return 0; const k = inside(c, r) ? key(c, r) : -1; const e = ramps.get(k); const h = lvl(c, r); return (e ? h + e[0] * u + e[1] * (1 - u) + e[2] * v + e[3] * (1 - v) : h) * STEP; }
  /** Hauteur du sol en ce point de la scène. */
  const at = (x, z) => { if (!on) return 0; const c = Math.floor((x + HALF) / T); const r = Math.floor((z + HALF) / T); return inCell(c, r, (x + HALF) / T - c, (z + HALF) / T - r); };
  /** Pose une forme plate sur le relief : chaque triangle suit la case où se trouve son milieu. */
  function drape(g) {
    if (!on) return g; const p = g.attributes.position; const a = p.array; for (let i = 0; i + 8 < a.length; i += 9) { const c = Math.floor(((a[i] + a[i + 3] + a[i + 6]) / 3 + HALF) / T); const r = Math.floor(((a[i + 2] + a[i + 5] + a[i + 8]) / 3 + HALF) / T); for (let j = 0; j < 9; j += 3) a[i + j + 1] += inCell(c, r, Math.max(0, Math.min(1, (a[i + j] + HALF) / T - c)), Math.max(0, Math.min(1, (a[i + j + 2] + HALF) / T - r))); }
    p.needsUpdate = true; g.computeBoundingSphere(); return g;
  }
  /** Une case au bord d'un autre palier : elle garde son propre sol, avec un talus. */
  const mixed = (c, r) => { if (!on || !inside(c, r)) return false; const h = lvl(c, r); for (let y = r - 1; y <= r + 1; y += 1) for (let x = c - 1; x <= c + 1; x += 1) if (inside(x, y) && lvl(x, y) !== h) return true; return false; };
  /** Talus entre deux cases : [[x1, z1, haut, bas], [x2, z2, haut, bas], sens]. */
  function banks(c, r) {
    const out = []; for (const [dx, dy] of SIDES) { const ends = dx ? [[dx > 0 ? 1 : 0, 0], [dx > 0 ? 1 : 0, 1]] : [[0, dy > 0 ? 1 : 0], [1, dy > 0 ? 1 : 0]]; const far = !inside(c + dx, r + dy); const row = ends.map(([u, v]) => { const mine = inCell(c, r, u, v); const other = far ? -0.4 : inCell(c + dx, r + dy, dx ? 1 - u : u, dy ? 1 - v : v); return [(c + u) * T - HALF, (r + v) * T - HALF, mine, other]; }); if (row.some((p) => p[2] - p[3] > 0.01)) out.push([row.map((p) => [p[0], p[1], p[2], Math.min(p[2], p[3])]), dx, dy]); } return out;
  }
  /** Entrées de tunnel et garde-corps des pentes. */
  function works(peak = () => 9) {
    const g = new Shape(); const t = terrain(S.seed); const roads = new Set(S.roads); let n = 0; if (S.structures) for (const id of Object.keys(S.structures)) {
      if (S.structures[id] !== 'tunnel') continue; const k = +id; const c = k % N; const r = (k - c) / N; if (Math.max(peak(c, r), peak(c + 1, r), peak(c, r + 1), peak(c + 1, r + 1)) < 2.4) { n += 1; const x = c * T - HALF + 1; const z = r * T - HALF + 1; const y = inCell(c, r, 0.5, 0.5); g.box(x, y - 0.2, z, 2.04, 1.75, 2.3, 0xa7a19a, 0.35).ball(x + 0.25, y + 1.25, z - 0.2, 0.85, 0x98938c, 0.6); } // une crête trop basse pour cacher la voie : la roche la couvre
      for (const [dx, dy] of SIDES) { const q = key(c + dx, r + dy); if (!inside(c + dx, r + dy) || !roads.has(q) || t[q] === 'roc') continue;
        const x = c * T - HALF + 1 + dx * 0.95; const z = r * T - HALF + 1 + dy * 0.95; const y = inCell(c, r, 0.5 + dx / 2, 0.5 + dy / 2); const w = dx ? 0.5 : 0.34; const d = dx ? 0.34 : 0.5; n += 1;
        for (const s of [-1, 1]) g.box(x + (dy ? s * 1.05 : 0), y - 0.1, z + (dx ? s * 1.05 : 0), w, 1.6, d, 0xcabfa8, 0.04); g.box(x, y + 1.35, z, dx ? 0.55 : 2.6, 0.45, dx ? 2.6 : 0.55, 0xd8cdb4, 0.05).box(x + dx * 0.12, y + 0.06, z + dy * 0.12, dx ? 0.06 : 1.62, 1.3, dx ? 1.62 : 0.06, 0x20283a).box(x + dx * 0.3, y + 1.48, z + dy * 0.3, dx ? 0.05 : 0.7, 0.2, dx ? 0.7 : 0.05, 0xffb61b); }
    } return n ? g : null;
  }
  return { update, at, inCell, drape, mixed, banks, works, get on() { return on; }, level: (c, r) => (on ? lvl(c, r) : 0) };
}
