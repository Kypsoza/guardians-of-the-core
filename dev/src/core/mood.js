// Bonheur de la ville : un seul visage, six causes. Chaque cause ajoute ou retire des points, et le jeu les montre toutes.
import { BUILDINGS, TAX, LEVEL } from './data.js';
import { funOf, variety } from './gaps.js';
import { civilJoy } from './civil.js';

export const CAUSES = ['besoins', 'air', 'loisirs', 'securite', 'impots', 'travail'];
export const HAPPY = 70; export const SAD = 35; export const ANGRY = 20; export const FROM = 80; // habitants à partir desquels le visage compte
export const FEST = { joy: 55, length: 300, every: 1500, meal: 0.4, cost: 2 };
const STRIKE = { after: 180, length: 60, rest: 1200 }; const SMOOTH = 90;
const cut = (v, a, b) => Math.max(a, Math.min(b, v));
const on = (b) => !b.far && !b.paused && !b.susp && !b.raw;
/** Places de loisirs et habitants protégés, bâtiments ouverts seulement. */
export const placesOf = (S, k) => S.buildings.reduce((n, b) => { const q = k === 'fun' ? BUILDINGS[b.type] && funOf(S, b.type) : BUILDINGS[b.type]?.[k]; return q && on(b) ? n + q * LEVEL.out(b.lvl) : n; }, 0);
/** Moins d'une maison sur six gênée par les fumées. */
export const airOk = (S) => (S.flow?.airHomes || 0) <= S.buildings.filter((b) => BUILDINGS[b.type]?.homes).length / 6;
const open = (S, type) => S.stage >= (BUILDINGS[type].from || 0);
export const moodOn = (S) => !S.land && S.prep == null && (S.flow?.pop || 0) >= FROM;
/** Points de chaque cause, lois et évènements compris. `F` : bilan du moment. */
export function causesOf(S, F = S.flow) {
  const pop = Math.max(1, F.pop); const cov = Math.min(S.sat.repas, S.sat.eau, F.power?.groups ? F.power.groups.maisons.v : 1); const out = {};
  out.besoins = Math.round(cov > 0.98 ? 14 : 14 - (1 - cov) * 70);
  const parks = S.buildings.reduce((n, b) => n + (b.type === 'parc' && on(b) ? b.k || 1 : 0), 0); const homes = S.buildings.reduce((n, b) => n + (BUILDINGS[b.type]?.homes ? 1 : 0), 0) || 1;
  out.air = Math.round(cut(parks / homes / 0.2, 0, 1) * 8 - Math.min(1, (F.airHomes || 0) / homes) * 22);
  const fun = placesOf(S, 'fun') / pop; out.loisirs = Math.round(cut(fun, 0, 1) * 20 - (open(S, 'musee') ? 9 : 0) + variety(S));
  out.securite = open(S, 'caserne') ? Math.round(cut(placesOf(S, 'guard') / pop, 0, 1) * 13 - 6) : 0;
  const h = F.hab || [1]; const n = h.reduce((a, b) => a + b, 0) || 1; const tax = h.reduce((a, x, i) => a + x * (S.tax[['o', 't', 'i', 's'][i]] ?? TAX.base), 0) / n; out.impots = Math.round(cut((TAX.base - tax) * 1.6, -26, 12));
  const idle = (F.idle || 0) / Math.max(1, n * 0.5); out.travail = S.fled ? -14 : Math.round(cut(8 - idle * 40, -14, 8));
  const cozy = Math.round(civilJoy(S)); if (cozy > 0) out.confort = cozy; const more = S.perk?.joie || 0; if (more) out.choix = Math.round(more); return out;
}
export const goalOf = (S, F) => cut(44 + Object.values(causesOf(S, F)).reduce((a, b) => a + b, 0), 0, 100);
export const joyOf = (S) => (S.root || S).joy ?? 60;
/** 'fete', 'bien', 'moyen', 'triste' ou 'colere'. */
export const faceOf = (n) => (n >= 85 ? 'fete' : n >= HAPPY ? 'bien' : n >= SAD ? 'moyen' : n >= ANGRY ? 'triste' : 'colere');
/** Avantages et défauts dus au bonheur. Lus par `perksOf`. */
export function joyPerk(S) { if (S.strike > 0) return { usines: -0.5, extraction: -0.5 }; const n = joyOf(S); return n >= HAPPY && moodOn(S) ? { usines: 0.05, extraction: 0.05 } : {}; }
/** Une ville heureuse grandit plus vite, une ville triste moins vite. */
export const joyWait = (S) => { if (!moodOn(S)) return 1; const n = joyOf(S); return n >= HAPPY ? 0.65 : n < SAD ? 1.8 : 1; };
export function festState(S) { if (!moodOn(S)) return { why: 'type' }; if (S.fest > S.time) return { why: 'repos', left: S.fest - S.time }; const meals = Math.ceil(S.flow.pop * FEST.meal / 5) * 5; const cost = Math.ceil(S.flow.pop * FEST.cost / 10) * 10; if (joyOf(S) < FEST.joy) return { why: 'joie', meals, cost }; if (S.stock.repas < Math.min(meals, 200)) return { why: 'repas', meals, cost }; if (S.credits < cost) return { why: 'argent', meals, cost }; return { ok: true, meals: Math.min(meals, 200), cost }; }
export function mood(S, F, dt, ev) {
  if (!moodOn(S)) return; const goal = goalOf(S, F); S.joy = joyOf(S) + (goal - joyOf(S)) * Math.min(1, dt / SMOOTH);
  if (S.strike > 0) { S.strike = Math.max(0, S.strike - dt); if (!S.strike) { S.sad = -STRIKE.rest; ev.push({ type: 'reprise' }); } return; }
  S.sad = S.joy < ANGRY ? (S.sad || 0) + dt : S.sad < 0 ? Math.min(0, S.sad + dt) : 0; if (S.sad >= STRIKE.after) { S.strike = STRIKE.length; S.sad = 0; ev.push({ type: 'greve' }); }
}
