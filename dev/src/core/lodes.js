// Les filons : où ils sont, lesquels sont exploités, et où une nouvelle mine peut vraiment se poser. Lecture seule, aucun rendu.
// Un filon est un ensemble de cases de la même matière qui se touchent par un côté. Une route ou une mine posée dessus ne le coupe pas en deux.
import { N, BUILDINGS } from './data.js';
import { terrain, key, inside, mine, zoneAt, zoneOpen, footprint, wideOf, tallOf, areaOf, turnsOf, occupancy, richAt, landError, connection, reach, around } from './world.js';

const SKIP = new Set(['herbe', 'eau', 'champ', 'roc']); const known = new WeakMap();
/** Tous les filons d'un terrain, une fois pour toutes : { id, kind, cells }. L'identifiant est leur première case : il ne change pas tant que la carte ne change pas. */
export function lodesIn(land) {
  const had = known.get(land); if (had) return had; const out = []; const at = new Int32Array(land.length).fill(-1);
  for (let i = 0; i < land.length; i += 1) {
    if (at[i] >= 0 || SKIP.has(land[i])) continue; const n = out.length; const cells = [i]; at[i] = n;
    for (let j = 0; j < cells.length; j += 1) { const c = cells[j] % N; const r = (cells[j] - c) / N; for (const [x, y] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) { const k = key(x, y); if (inside(x, y) && at[k] < 0 && land[k] === land[i]) { at[k] = n; cells.push(k); } } }
    out.push({ id: i, kind: land[i], cells });
  }
  known.set(land, out); out.at = at; return out;
}
/** Un bâtiment qui tire sa production d'un filon de cette matière. En pause ou en panne, il l'exploite toujours. */
const digsFor = (b, kind) => BUILDINGS[b.type].terrain === kind;
/** Filons exploités : ceux sur lesquels une mine de leur matière a au moins une case. */
export function usedLodes(S) {
  const l = lodesIn(terrain(S.seed)); const used = new Set(); for (const b of S.buildings) { const kind = BUILDINGS[b.type].terrain; if (!kind || b.c == null) continue; for (const [c, r] of footprint(b.c, b.r, wideOf(b), tallOf(b))) { const n = inside(c, r) ? l.at[key(c, r)] : -1; if (n >= 0 && digsFor(b, l[n].kind)) used.add(l[n].id); } } return used;
}
/** Un chiffre qui change dès que la ville change là où une mine pourrait aller : bâtiments, sens, taille, routes, voies, ITER, zones. */
export function townKey(S) {
  let h = 17; const add = (v) => { h = (Math.imul(h, 31) + (v | 0)) | 0; }; for (const b of S.buildings) { add(b.id); add(b.c); add(b.r); add(wideOf(b) * 8 + tallOf(b)); for (const k of b.plots || []) add(k); } let sum = 0; for (const k of S.roads) sum = (sum + Math.imul(k + 7, 2654435761)) | 0; add(sum); add(S.roads.length); sum = 0; for (const k of S.rails || []) sum = (sum + Math.imul(k + 3, 1597334677)) | 0; add(sum);
  const p = S.sitePlacement; add(p ? p.c * 100 + p.r : -1); for (const z of S.zones || []) add(z); return `${S.seed}|${S.land || ''}|${h}`;
}
/** Milieu libre d'un filon : la case où poser son rocher et son nom. Rien si moins de quatre cases restent libres. */
function heart(S, l, occ, roads) {
  const open = l.cells.filter((k) => { const c = k % N; const r = (k - c) / N; return (mine(S, c, r) || zoneOpen(S, zoneAt(c, r))) && !occ.has(k) && !roads.has(k); }); if (open.length < 4) return null; let mc = 0; let mr = 0; for (const k of open) { mc += k % N; mr += Math.floor(k / N); } mc /= open.length; mr /= open.length;
  let best = open[0]; let near = Infinity; for (const k of open) { const d = ((k % N) - mc) ** 2 + (Math.floor(k / N) - mr) ** 2; if (d < near) { near = d; best = k; } } return best;
}
/** Filons encore vierges et visibles : ce sont les seuls à porter un rocher et une étiquette. */
export function freeLodes(S) { const used = usedLodes(S); const occ = occupancy(S); const roads = new Set(S.roads); const out = []; for (const l of lodesIn(terrain(S.seed))) { if (used.has(l.id)) continue; const k = heart(S, l, occ, roads); if (k != null) out.push({ id: l.id, kind: l.kind, c: k % N, r: Math.floor(k / N), own: mine(S, k % N, Math.floor(k / N)) }); } return out; }
/** Les bâtiments qui se posent sur un filon. */
export const digger = (type) => { const k = BUILDINGS[type]?.terrain; return !!k && !SKIP.has(k); };
/**
 * Pour la mine que l'on tient, une réponse par filon de sa matière : { id, kind, used, spot: { c, r, w, h, turn } }, ou sans `spot` avec `why` : 'place' (aucune parcelle libre) ou 'acces' (parcelle libre, mais aucune route ne peut l'atteindre).
 * Le contrôle est celui de la pose, mot pour mot. L'argent n'entre pas en compte : une place reste une place.
 */
export function plusSpots(S, type, { id = 0, turn = null, size = 0 } = {}) {
  if (!digger(type)) return []; const land = terrain(S.seed); const all = lodesIn(land); const kind = BUILDINGS[type].terrain; const occ = occupancy(S, id); const far = reach(S, occ); const used = usedLodes(S); const found = new Map(); const turns = turn != null ? [turn] : turnsOf(type); const free = new Set();
  const seen = new Set(); const list = [];
  for (const tn of turns) { const box = areaOf(S, type, id, tn, size); const [w, h] = box; if (seen.has(`${w}x${h}`)) continue; seen.add(`${w}x${h}`); const hut = kind === 'foret';
    for (let r = 0; r + h <= N; r += 1) for (let c = 0; c + w <= N; c += 1) {
      const count = new Map(); for (let y = r - (hut ? 2 : 0); y < r + h + (hut ? 2 : 0); y += 1) for (let x = c - (hut ? 2 : 0); x < c + w + (hut ? 2 : 0); x += 1) { if (!inside(x, y)) continue; const n = all.at[key(x, y)]; if (n >= 0 && all[n].kind === kind) count.set(n, (count.get(n) || 0) + 1); } if (!count.size) continue;
      const top = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]; const n = top[0]; if (landError(S, type, c, r, occ, box, id)) continue; free.add(n); let way = Infinity; for (const [x, y] of around(c, r, w, h)) { const d = inside(x, y) ? far[key(x, y)] : -1; if (d >= 0 && d < way) way = d; } if (way === Infinity) continue;
      list.push([n, top[1] * 3 + richAt(S.seed, type, c, r, w, h) * 6 - way * 0.4, c, r, w, h, tn]); // d'abord la meilleure terre, puis la route la plus courte
    } }
  list.sort((a, b) => b[1] - a[1] || a[2] - b[2] || a[3] - b[3]); const tries = new Map(); for (const [n, , c, r, w, h, tn] of list) { if (found.has(n) || (tries.get(n) || 0) > 24) continue; tries.set(n, (tries.get(n) || 0) + 1); if (connection(S, c, r, occ, w, h)) found.set(n, { c, r, w, h, turn: tn }); }
  const roads = new Set(S.roads); const out = [];
  for (let n = 0; n < all.length; n += 1) { const l = all[n]; if (l.kind !== kind) continue; const spot = found.get(n); if (!spot && l.cells.length < 6) continue; const at = spot ? key(spot.c, spot.r) : heart(S, l, occ, roads) ?? l.cells[Math.floor(l.cells.length / 2)]; if (!spot && !mine(S, at % N, Math.floor(at / N))) continue; out.push({ id: l.id, kind, used: used.has(l.id), c: at % N, r: Math.floor(at / N), ...(spot ? { spot } : { why: free.has(n) ? 'acces' : 'place' }) }); }
  return out;
}
