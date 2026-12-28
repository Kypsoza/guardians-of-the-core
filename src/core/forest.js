// Forêts des cartes 1.0 : chaque parcelle est mature, coupée, jeune, puis mature de nouveau. Elle repousse toujours, même sans cabane.
import { N, FERTILE } from './data.js';
import { terrain, key, inside, occupancy, woodRich, WOOD } from './world.js';
import { openMap } from './ten.js';

/** `wood` : bois d'une parcelle mature pour une cabane de niveau 1. `cut`, `young` : secondes passées dans chaque état. `hard` : la coupe intensive. */
export const GROVE = { wood: 16, cut: 300, young: 780, hard: { rate: 1.6, slow: 1.5, poor: 0.7 } };
export const living = (S) => !S.land && openMap(S);
const F = (S) => S.forestState || {};
/** État d'une parcelle : 'mature', 'coupe', 'jeune' ou 'garde' (protégée). */
export function treeState(S, k) { if (F(S).keep?.includes(k)) return 'garde'; const x = F(S).cut?.[k]; return !x || S.time >= x[1] ? 'mature' : S.time >= x[0] ? 'jeune' : 'coupe'; }
/** Parcelles de coupe d'une cabane : la forêt libre à portée, sauf celle que le joueur protège. Une parcelle partagée va à la cabane la plus proche. */
export function groveOf(S, b, occ = occupancy(S), roads = new Set(S.roads)) {
  const t = terrain(S.seed); const keep = new Set(F(S).keep || []); const near = (x, c, r) => Math.hypot(c - x.c - 0.5, r - x.r - 0.5); const huts = S.buildings.filter((x) => x.trees != null && x.id !== b.id && !x.far && !x.paused); const out = [];
  for (let r = Math.max(0, b.r - 5); r < Math.min(N, b.r + 7); r += 1) for (let c = Math.max(0, b.c - 5); c < Math.min(N, b.c + 7); c += 1) { const k = key(c, r); if (t[k] !== 'foret' || roads.has(k) || occ.has(k) || keep.has(k)) continue; const d = near(b, c, r); if (d > WOOD.reach + 1 || huts.some((x) => { const e = near(x, c, r); return e < d || (e === d && x.id < b.id); })) continue; out.push([d, k]); }
  return out.sort((a, z) => a[0] - z[0]).map((x) => x[1]);
}
export const hardOn = (b) => b.cut === 'dur';
/** Bilan d'une cabane : parcelles par état, bois durable par minute (niveau 1), et prochain retour à maturité. */
export function groveView(S, b, occ, roads) {
  const l = groveOf(S, b, occ, roads); const n = { mature: 0, coupe: 0, jeune: 0 }; let next = Infinity; for (const k of l) { const s = treeState(S, k); n[s] += 1; if (s !== 'mature') next = Math.min(next, F(S).cut[k][1]); }
  return { cells: l, n, total: l.length, sure: woodRich(l.length), next: next === Infinity ? 0 : next - S.time };
}
/** Rendement d'une cabane en ce moment. Sans parcelle mûre, elle attend. */
export function groveRich(S, b, occ, roads) { const v = groveView(S, b, occ, roads); if (!v.n.mature || !v.total) return 0; return Math.min(FERTILE.high, Math.max(0.05, v.total / WOOD.full)) * (hardOn(b) ? GROVE.hard.rate : 1); }
/** Le temps passe : le bois livré vient de vraies parcelles, coupées une à une, et replantées aussitôt. */
export function groveTick(S, m, rateOf) {
  if (!living(S)) return false; const C = F(S).cut || {}; let hit = false; let cut = C; for (const k in C) if (S.time >= C[k][1]) { if (cut === C) cut = { ...C }; delete cut[k]; hit = true; }
  const huts = S.buildings.filter((b) => b.trees != null); if (!huts.length) { if (hit) S.forestState = { ...F(S), cut }; return hit; }
  let occ = null; let roads = null;
  for (const b of huts) {
    const got = rateOf(b); if (!got) continue; b.saw = (b.saw || 0) + got * m / GROVE.wood; if (b.saw < 1) continue; occ ||= occupancy(S); roads ||= new Set(S.roads); if (cut === C) cut = { ...C }; S.forestState = { ...F(S), cut };
    const hard = hardOn(b); const slow = hard ? GROVE.hard.slow : 1; const list = groveOf(S, b, occ, roads);
    while (b.saw >= 1) { const k = list.find((q) => treeState(S, q) === 'mature'); if (k == null) { b.saw = Math.min(b.saw, 1); break; } b.saw -= 1 / (cut[k]?.[2] ? GROVE.hard.poor : 1); const a = S.time + GROVE.cut * slow; cut[k] = hard ? [a, a + GROVE.young * slow, 1] : [a, a + GROVE.young]; hit = true; }
  }
  if (hit) { S.forestState = { ...F(S), cut }; settleGroves(S, occ, roads); } return hit;
}
export function settleGroves(S, occ = null, roads = null) { for (const b of S.buildings) if (b.trees != null) b.trees = Math.round(groveRich(S, b, occ ||= occupancy(S), roads ||= new Set(S.roads)) * 100) / 100; }
/** Protège (on) ou libère des parcelles de forêt. */
export function protect(S, cells, on = true) {
  if (!living(S)) return { error: 'type' }; const t = terrain(S.seed); const keep = new Set(F(S).keep || []); let n = 0; for (const [c, r] of cells) { if (!inside(c, r)) continue; const k = key(c, r); if (on ? t[k] === 'foret' && !keep.has(k) : keep.has(k)) { if (on) keep.add(k); else keep.delete(k); n += 1; } }
  if (!n) return { ok: true, n: 0 }; S.forestState = { ...F(S), keep: [...keep] }; settleGroves(S); return { ok: true, n };
}
