// Directeurs de filière : avec le budget que le joueur leur donne, ils améliorent et réparent. Ils ne construisent jamais.
import { BUILDINGS, MAX_LEVEL } from './data.js';
import { canUpgrade, upgradePrice, upgradeMats, REPAIR, levelOf } from './commands.js';
import { reserveOf } from './economy.js';

export const CHIEFS = {
  recolte: { cats: ['extraction', 'vivres'], from: 4, cost: 1500 }, usines: { cats: ['industrie', 'artisanat'], from: 4, cost: 2000 },
  reseaux: { cats: ['energie', 'services'], from: 5, cost: 2000 }, ville: { cats: ['ville', 'savoir', 'transport'], from: 5, cost: 1800 },
};
export const CHIEF_KEYS = Object.keys(CHIEFS); export const BUDGETS = [0, 25, 50, 100, 200, 400]; const PURSE = 60; const EVERY = 20; const WORN = 0.6; const SERVICE = 0.08;
export const chiefState = (S, k) => (S.chiefs?.[k] ? 'la' : S.stage >= CHIEFS[k].from ? 'pret' : 'plus_tard');
export function hireChief(S, k) { if (S.land || !CHIEFS[k] || chiefState(S, k) !== 'pret') return { error: 'type' }; if (S.credits < CHIEFS[k].cost) return { error: 'credits', lack: Math.ceil(CHIEFS[k].cost - S.credits) }; S.credits -= CHIEFS[k].cost; (S.chiefs ??= {})[k] = { budget: 50, purse: 0, ups: 0, fixes: 0, last: null }; return { ok: true }; }
export function setBudget(S, k, n) { const c = S.chiefs?.[k]; if (!c || !BUDGETS.includes(n)) return { error: 'type' }; c.budget = n; if (!n) { S.credits += c.purse; c.purse = 0; } return { ok: true }; }
/** Bâtiments dont ce directeur s'occupe. */
export const team = (S, k) => S.buildings.filter((b) => CHIEFS[k].cats.includes(BUILDINGS[b.type].cat) && !BUILDINGS[b.type].fixed && !BUILDINGS[b.type].homes && !b.far && !b.paused);
/** La matière doit rester en réserve après l'achat : un directeur ne vide jamais les stocks du joueur. */
const spare = (S, mats) => Object.entries(mats).every(([r, q]) => S.stock[r] - q >= Math.max(reserveOf(S, r), S.aside?.[r] || 0));
/** Prochaine amélioration : le bâtiment le moins haut, puis le moins cher. */
export function nextUp(S, k) { return team(S, k).filter((b) => levelOf(b) < MAX_LEVEL && !['max', 'type', 'recherche'].includes(canUpgrade(S, b).error)).sort((a, b) => levelOf(a) - levelOf(b) || upgradePrice(a) - upgradePrice(b))[0] || null; }
/** Sa prochaine dépense, dite d'avance : { type, n, cost }. */
export function nextSpend(S, k) { const b = S.chiefs?.[k]?.budget ? nextUp(S, k) : null; return b ? { type: b.type, n: levelOf(b) + 1, cost: upgradePrice(b) } : null; }
/** Ce qui le retient : '' (il travaille), 'rien', 'argent', 'matiere' ou 'pause'. */
export function chiefWait(S, k) { const c = S.chiefs[k]; if (!c.budget) return 'pause'; const b = nextUp(S, k); if (!b) return 'rien'; return !spare(S, upgradeMats(b)) ? 'matiere' : c.purse < upgradePrice(b) ? 'argent' : ''; }
export function chiefs(S, F, dt, ev) {
  if (!S.chiefs || S.land) return; const m = dt / 60; let done = false;
  for (const [k, c] of Object.entries(S.chiefs)) {
    const top = c.budget * PURSE; const put = Math.min(c.budget * m, Math.max(0, top - c.purse), Math.max(0, S.credits - 200)); S.credits -= put; c.purse += put; c.clock = (c.clock || 0) + dt; if (c.clock < EVERY || !c.budget) continue; c.clock = 0;
    const sick = team(S, k).find((b) => b.trip || (b.hp ?? 1) < WORN); if (sick) { const cost = sick.trip ? REPAIR.cost : Math.round(BUILDINGS[sick.type].cost * SERVICE); const mats = sick.trip ? REPAIR.mats : {}; if (c.purse >= cost && spare(S, mats)) { c.purse -= cost; for (const [r, q] of Object.entries(mats)) S.stock[r] -= q; delete sick.trip; sick.hp = 1; c.fixes += 1; c.last = { k: 'fix', type: sick.type }; done = true; continue; } }
    const b = nextUp(S, k); if (!b) continue; const cost = upgradePrice(b); const mats = upgradeMats(b); if (c.purse < cost || !spare(S, mats)) continue;
    c.purse -= cost; for (const [r, q] of Object.entries(mats)) S.stock[r] -= q; b.lvl += 1; c.ups += 1; c.last = { k: 'up', type: b.type, n: b.lvl }; done = true; if (c.ups === 1 || c.ups % 10 === 0) ev.push({ type: 'directeur', k, building: b.type, n: c.ups });
  }
  if (done) S.undo = null;
}
