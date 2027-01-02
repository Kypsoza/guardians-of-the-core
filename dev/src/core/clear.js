// Défricher : des cases de forêt deviennent du terrain libre. Le sol vient de la graine et n'est pas sauvegardé : la partie garde seulement la liste des cases défrichées.
import { N } from './data.js';
import { terrain, key, inside, mine, inSite, occupancy, applyClearing } from './world.js';
import { settleGroves } from './forest.js';
import { compute } from './economy.js';

export const CLEAR = { price: 20 };
/** Les cases de cette liste que l'on peut défricher : forêt à toi, sans route, voie, bâtiment ni protection. */
export function clearable(S, cells) {
  const t = terrain(S.seed); const occ = occupancy(S); const taken = new Set([...S.roads, ...(S.rails || [])]); const keep = new Set(S.forestState?.keep || []); const out = new Set();
  for (const [c, r] of cells) { if (!inside(c, r)) continue; const k = key(c, r); if (t[k] !== 'foret' || !mine(S, c, r) || inSite(S, c, r) || taken.has(k) || occ.has(k) || keep.has(k)) continue; out.add(k); }
  return [...out];
}
export function clearForest(S, cells) {
  const list = clearable(S, cells); if (!list.length) return { error: 'place', why: 'sol:foret' };
  const cost = list.length * CLEAR.price; if (S.credits < cost) return { error: 'credits', lack: Math.ceil(cost - S.credits) };
  S.credits -= cost; S.cleared = [...(S.cleared || []), ...list]; S.undo = { cleared: list, cost }; refresh(S); return { ok: true, n: list.length, cost };
}
/** Annule le dernier défrichage : la forêt revient et les crédits sont rendus. */
export function unclear(S) {
  const u = S.undo; const gone = new Set(u.cleared); const taken = new Set([...S.roads, ...(S.rails || [])]); const occ = occupancy(S);
  if (u.cleared.some((k) => taken.has(k) || occ.has(k))) return { error: 'rien' };
  S.cleared = (S.cleared || []).filter((k) => !gone.has(k)); S.credits += u.cost; S.undo = null; refresh(S); return { ok: true };
}
function refresh(S) { applyClearing(S); settleGroves(S); S.flow = compute(S); }
/** Toutes les cases d'un rectangle tracé d'un coin à l'autre. */
export const rectCells = ([c0, r0], [c1, r1]) => { const out = []; for (let r = Math.max(0, Math.min(r0, r1)); r <= Math.min(N - 1, Math.max(r0, r1)); r += 1) for (let c = Math.max(0, Math.min(c0, c1)); c <= Math.min(N - 1, Math.max(c0, c1)); c += 1) out.push([c, r]); return out; };
