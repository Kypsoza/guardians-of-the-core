// Objectifs qui guident la première heure, et alertes expliquées avec leur remède.
import { BUILDINGS, RES_KEYS, NEEDS } from './data.js';
import { stockTotal, storeCap, running, def, reserveOf } from './economy.js';

const count = (S, type) => S.buildings.filter((b) => b.type === type && !b.far).length;
const built = (type, n = 1) => ({ id: `b_${type}`, build: type, done: (S) => count(S, type) >= n });
export const GOALS = [
  { id: 'voir', see: 'carriere', done: (S) => !!S.flags.carriere },
  built('ferme'), built('cuisine'), { id: 'b_residence', build: 'residence', done: (S) => count(S, 'residence') >= 5 },
  built('scierie'), { id: 'j1', open: 'chantier', done: (S) => S.stage >= 1 },
  built('labo'), { id: 'tech', open: 'habitants', done: (S) => S.buildings.some((b) => b.lvl > 1 && b.type === 'residence') },
  { id: 'j2', open: 'chantier', done: (S) => S.stage >= 2 }, built('cimenterie'), { id: 'recherche', open: 'recherche', done: (S) => S.techs.length >= 1 },
  { id: 'j3', open: 'chantier', done: (S) => S.stage >= 3 }, built('mine_fer'), built('acierie'),
  { id: 'equipe', open: 'habitants', done: (S) => S.buildings.some((b) => b.type === 'acierie') && S.flow?.jobs.t.have >= 8 },
  built('atelier'), { id: 'j4', open: 'chantier', done: (S) => S.stage >= 4 },
];
export function currentGoal(S) { while (S.goal < GOALS.length && GOALS[S.goal].done(S)) S.goal += 1; return GOALS[S.goal] || null; }

/** Bâtiment à ajouter en premier pour produire davantage d'une ressource : remonte jusqu'au vrai maillon faible. */
export function bottleneck(S, r, F = S.flow) {
  for (const b of S.buildings) { if (!running(b) || !def(b).out?.[r]) continue; const f = F.b.get(b.id); const c = f?.causes.find((x) => x.k === 'intrant'); if (c && c.v < 0.95) return bottleneck(S, c.res, F); }
  const type = Object.keys(BUILDINGS).find((k) => BUILDINGS[k].out?.[r]); const idle = S.buildings.find((b) => b.type === type && !running(b) && !b.far);
  return idle ? { idle: idle.id, res: r } : { build: type, res: r };
}
export function alerts(S) {
  const F = S.flow; const A = []; if (!F) return A;
  if (S.sat.repas < NEEDS.ok || (F.r.repas.made < F.r.repas.demand - 0.05 && S.stock.repas < reserveOf(S, 'repas') * 0.4)) A.push({ id: 'repas', big: S.sat.repas < NEEDS.low, n: Math.round(S.sat.repas * 100), fix: bottleneck(S, 'repas') });
  const far = S.buildings.filter((b) => b.far); if (far.length) A.push({ id: 'route', big: true, n: far.length, fix: { roads: far[0].id } });
  if (F.cov.commerce < NEEDS.ok) A.push({ id: 'commerce', n: Math.round(F.cov.commerce * 100), fix: { build: 'marche' } });
  for (const k of ['o', 't']) if (F.jobs[k].need > F.jobs[k].have + 0.05) A.push({ id: `jobs_${k}`, big: false, n: Math.ceil(F.jobs[k].need - F.jobs[k].have), fix: k === 'o' ? { build: 'residence' } : { open: 'habitants' } });
  if (F.net < 0) A.push({ id: 'solde', big: S.credits < -F.net * 3, n: Math.round(-F.net), min: Math.floor(S.credits / -F.net), fix: { open: 'bilan' } });
  const off = S.buildings.filter((b) => b.susp); if (off.length) A.push({ id: 'veille', big: true, n: off.length, fix: { idle: off[0].id } });
  if (stockTotal(S) > storeCap(S) * 0.95) A.push({ id: 'stock', n: Math.round((stockTotal(S) / storeCap(S)) * 100), fix: { build: 'entrepot' } });
  return A;
}
export const resourcesShort = (S) => RES_KEYS.filter((r) => S.flow.r[r].used > S.flow.r[r].made + 0.05);
