// État visible d'ITER, lu dans la partie : ce qui est posé, ce qui attend dans le hall, ce qui repart. Aucune règle, aucun effet.
import { STAGES, stageAt } from './data.js';
import { ringOf } from './horizon.js';
import { decomAt } from './decom.js';
import { CELL_MAX } from './shots.js';

/** Étape de construction à laquelle ressemble la machine au début de chaque phase du démontage. */
export const BACK = [12, 11, 8, 6, 4, 2, 0];
/** Pièces du tokamak, dans l'ordre de leur étape, et leur nombre total. */
export const PIECES = { paroi: 54, secteur: 9, bobine: 18, ecran: 440, solenoide: 6, diverteur: 54 };
const EPS = 1e-6; const cut = (x) => Math.min(1, Math.max(0, x)); const int = (x) => Math.floor(x + EPS);
/** Part livrée de l'étape en cours, toutes matières confondues. */
export function sitePart(S) { const st = S.prep == null && stageAt(S); if (!st) return 0; const k = Object.keys(st.need); return k.reduce((n, r) => n + Math.min(1, (S.site?.[r] || 0) / st.need[r]), 0) / k.length; }
/** `at` : étape atteinte, de 0 à 12, décimales comprises ; `n` : pièces posées ; `back` : le démontage est en cours ou fini. */
export function machineAt(S) {
  const d = decomAt(S); const at = d ? BACK[d.n] + (BACK[Math.min(6, d.n + 1)] - BACK[d.n]) * d.part : S.prep != null ? 0 : Math.min(STAGES.length, S.stage + (S.stage < STAGES.length ? Math.min(0.999, sitePart(S)) : 0));
  const done = (k) => cut(at - k); const live = !d && S.stage < STAGES.length; const own = (stage, r, max) => (live && S.stage === stage ? Math.min(max, int(S.site?.[r] || 0)) : Math.round(done(stage) * max)); const ring = live ? ringOf(S) : null;
  const first = ring?.first; const n = { paroi: own(5, 'paroi', 54), solenoide: own(8, 'solenoide', 6), diverteur: own(9, 'diverteur', 54) };
  if (first) Object.assign(n, { secteur: Math.min(1, ring.sect), bobine: Math.min(2, ring.coils), ecran: Math.min(48, ring.screens), sets: 0 }); else if (ring) Object.assign(n, { secteur: 1 + ring.sect, bobine: 2 + ring.coils, ecran: 48 + ring.screens, sets: 1 + ring.done }); else { const a = done(6); const b = done(7); Object.assign(n, { secteur: Math.round(a + b * 8), bobine: Math.round(a * 2 + b * 16), ecran: Math.round(a * 48 + b * 392), sets: Math.floor(a + b * 8 + EPS) }); }
  return { at, done, n, back: !!d, step: d ? d.n : -1, part: d ? d.part : 0, free: !!d && d.n >= 6, charge: S.iter ? cut(S.iter.charge / CELL_MAX) : 0 };
}
/** Pièces livrées à Cadarache et pas encore posées. */
export const waiting = (S) => Object.fromEntries(Object.keys(PIECES).map((r) => [r, int(S.stock?.[r] || 0)]).filter(([, q]) => q > 0));
