// Objectifs qui guident la première heure, et alertes expliquées avec leur remède.
import { BUILDINGS, RES_KEYS, NEEDS, SERVICES, SERVICE_KEYS, JOBS, PARTS, N } from './data.js';
import { terrain, mine, zoneOpen, zoneContent, zoneBox, ZONES } from './world.js';
import { PROJECTS, SITE_KEYS, MISSIONS_FOR_CITIES, CITIES_FOR_END } from './chapters.js';
import { stockTotal, storeCap, running, def, reserveOf } from './economy.js';

const count = (S, type) => S.buildings.filter((b) => b.type === type && !b.far).length;
const built = (type, n = 1) => ({ id: `b_${type}`, build: type, done: (S) => count(S, type) >= n });
const stage = (n) => ({ id: `j${n}`, open: 'chantier', done: (S) => S.stage >= n });
const made = (S, ch) => S.done.filter((k) => PROJECTS[k].ch === ch).length; const aim = (id, done, page) => ({ id: `x_${id}`, open: 'chantier', page, done });
const signed = (land) => ({ id: `p_${land}`, open: 'pays', land, done: (S) => !!S.partners[land] });
const folk = (id, lvl) => ({ id, lvl, open: 'habitants', done: (S) => S.buildings.some((b) => b.lvl >= lvl && b.type === 'residence') });
// La liste ne s'allonge que par la fin : les parties en cours retiennent leur rang.
export const GOALS = [
  { id: 'voir', see: 'carriere', done: (S) => !!S.flags.carriere },
  built('ferme'), built('cuisine'), { id: 'b_residence', quarter: true, done: (S) => S.lots.length >= 16 || count(S, 'residence') >= 6 },
  built('scierie'), built('pompe'), { id: 'j1', open: 'chantier', done: (S) => S.stage >= 1 },
  { id: 'b_centrale', build: 'centrale', done: (S) => S.buildings.some((b) => def(b).serv?.courant && !b.far) }, built('menuiserie'), { id: 'tech', open: 'habitants', done: (S) => S.buildings.some((b) => b.lvl > 1 && b.type === 'residence') },
  { id: 'j2', open: 'chantier', done: (S) => S.stage >= 2 }, built('labo'), built('cimenterie'), { id: 'recherche', open: 'recherche', done: (S) => S.techs.length >= 1 },
  { id: 'j3', open: 'chantier', done: (S) => S.stage >= 3 }, built('mine_fer'), built('tri'), built('maintenance'), built('acierie'),
  { id: 'equipe', open: 'habitants', done: (S) => S.buildings.some((b) => b.type === 'acierie') && S.flow?.jobs.t.have >= 8 },
  built('atelier'), stage(4),
  { id: 'niveau', see: 'acierie', up: true, done: (S) => S.stage >= 5 || S.buildings.some((b) => b.lvl >= 3 && b.type !== 'residence') }, { id: 'zone', zone: true, done: (S) => S.zones.length >= 1 },
  { id: 'vente', open: 'commerce', done: (S) => Object.keys(S.autosell).length > 0 || S.stage >= 5 },
  built('outillage'), built('ferme_fibres'), built('textile'), built('clinique'), stage(5), { id: 'navire', open: 'commerce', done: (S) => S.ships.length > 0 || S.stage >= 6 || Object.keys(S.partners).length > 0 },
  built('mecanique'), folk('inge', 3), signed('inde'), { id: 'cuivre', zone: 'cuivre', done: (S) => hasLand(S, 'cuivre') }, built('mine_cuivre'), { id: 'charbon', zone: 'charbon', done: (S) => hasLand(S, 'charbon') }, built('mine_charbon'), built('fonderie'), signed('russie'), stage(6),
  { id: 'sable', zone: 'sable', done: (S) => hasLand(S, 'sable') }, built('sabliere'), built('verrerie'), built('electronique'), signed('japon'), signed('coree'), stage(7),
  signed('usa'), built('ecole'), built('institut'), folk('savant', 4), stage(8), signed('chine'), signed('allemagne'), stage(9), stage(10), stage(11), stage(12),
  aim('essais', (S) => ['continuite', 'matiere', 'coordination'].every((k) => S.done.includes(k))), aim('derniere', (S) => S.done.includes('derniere')), aim('sites', (S) => SITE_KEYS.every((k) => S.sites[k]), 'sites'),
  aim('projets', (S) => made(S, 'projets') >= MISSIONS_FOR_CITIES), built('assemblage'), built('fusion'), aim('villes', (S) => made(S, 'villes') >= CITIES_FOR_END), aim('releve', (S) => S.done.includes('releve')),
];
export function currentGoal(S) { while (S.goal < GOALS.length && GOALS[S.goal].done(S)) S.goal += 1; return GOALS[S.goal] || null; }

/** La ville possède-t-elle une place sur ce gisement ? */
export function hasLand(S, kind) { const t = terrain(S.seed); for (let i = 0; i < t.length; i += 1) if (t[i] === kind && mine(S, i % N, Math.floor(i / N))) return true; return false; }
/** Zone à acheter pour obtenir ce gisement (ou de la place si `kind` est vide) : la mieux fournie, sinon celle qui y mène. */
export function zoneFor(S, kind) {
  const all = Array.from({ length: ZONES }, (_, z) => ({ z, n: zoneContent(S.seed, z), box: zoneBox(z) })); const rich = (o) => (typeof kind === 'string' ? o.n[kind] || 0 : 144 - (o.n.eau || 0)); const far = all.filter((o) => rich(o) >= 6).map((o) => o.box);
  return all.filter((o) => zoneOpen(S, o.z)).map((o) => ({ z: o.z, v: rich(o) >= 6 ? 1000 + rich(o) : -Math.min(...far.map((f) => Math.hypot(f[0] - o.box[0], f[1] - o.box[1])), 999) })).sort((a, b) => b.v - a.v)[0]?.z ?? -1;
}
/** Bâtiment à ajouter en premier pour produire davantage d'une ressource : remonte jusqu'au vrai maillon faible. */
export function bottleneck(S, r, F = S.flow) {
  for (const b of S.buildings) { if (!running(b) || !def(b).out?.[r]) continue; const f = F.b.get(b.id); const u = f?.causes[0]; if (u?.k === 'usure') return serviceFix(S, 'entretien'); if (u?.k === 'travail' && u.v < 0.7 && !S.land && Object.keys(def(b).jobs || {}).some((j) => F.jobs[j].need > F.jobs[j].have + 0.5 && j !== 'o')) return { open: 'habitants', res: r }; const s = f?.causes.find((x) => SERVICES[x.k]); if (s && s.v < 0.95) return serviceFix(S, s.k); const c = f?.causes.find((x) => x.k === 'intrant'); if (c && c.v < 0.95) return bottleneck(S, c.res, F); }
  if (PARTS[r] && !S.land) return { open: 'pays', land: PARTS[r].land, res: r }; const type = makerOf(S, r); const idle = S.buildings.find((b) => b.type === type && !running(b) && !b.far);
  return idle ? { idle: idle.id, res: r } : BUILDINGS[type].terrain && !hasLand(S, BUILDINGS[type].terrain) ? { zone: BUILDINGS[type].terrain, res: r } : { build: type, res: r };
}
/** Bâtiment qui fabrique une ressource sur ce territoire. */
export const makerOf = (S, r) => Object.keys(BUILDINGS).find((k) => BUILDINGS[k].out?.[r] && (S.land ? !BUILDINGS[k].partner && (BUILDINGS[k].land || S.land) === S.land : !BUILDINGS[k].land));
/** Remède à un service saturé : relancer une installation arrêtée, sinon en construire une. */
export function serviceFix(S, k) { const off = S.buildings.find((b) => def(b).serv?.[k] && !running(b) && !b.far); return off ? { idle: off.id } : { build: SERVICES[k].maker }; }
export function alerts(S) {
  const F = S.flow; const A = []; if (!F) return A;
  if (S.sat.repas < NEEDS.ok || (F.r.repas.made < F.r.repas.demand - 0.05 && S.stock.repas < reserveOf(S, 'repas') * 0.4)) A.push({ id: 'repas', soon: S.sat.repas >= NEEDS.ok, big: S.sat.repas < NEEDS.low, n: Math.round(S.sat.repas * 100), min: Math.max(1, Math.round(S.stock.repas / Math.max(0.05, F.r.repas.demand - F.r.repas.made))), fix: bottleneck(S, 'repas') });
  const far = S.buildings.filter((b) => b.far); if (far.length) A.push({ id: 'route', big: true, n: far.length, fix: { roads: far[0].id } });
  if (F.cov.commerce < NEEDS.ok) A.push({ id: 'commerce', n: Math.round(F.cov.commerce * 100), fix: { build: 'marche' } });
  for (const [k, type] of [['sante', 'clinique'], ['savoirs', 'ecole']]) if (F.cov[k] < NEEDS.ok) A.push({ id: k, n: Math.round(F.cov[k] * 100), fix: { build: type } });
  for (const r of ['mobilier', 'vetements', 'electronique']) if (S.sat[r] < NEEDS.ok) A.push({ id: r, n: Math.round(S.sat[r] * 100), fix: bottleneck(S, r) });
  for (const k of SERVICE_KEYS) { const v = F.serv[k]; if (k !== 'entretien' && v.need > v.cap + 0.05) A.push({ id: k, big: S.sat[k] < NEEDS.low && !(S.relief > 0), n: Math.ceil(v.need - v.cap), min: Math.ceil(S.relief / 60), fix: serviceFix(S, k) }); }
  const worn = S.buildings.filter((b) => (b.hp ?? 1) < 0.75); if (worn.length && F.serv.entretien.need > F.serv.entretien.cap + 0.05) A.push({ id: 'entretien', big: worn.some((b) => b.hp < 0.5), n: worn.length, fix: serviceFix(S, 'entretien') });
  if (F.airHomes) A.push({ id: 'air', n: F.airHomes, min: Math.round(F.airLost), fix: { build: 'parc' } });
  for (const k of JOBS) if (F.jobs[k].need > F.jobs[k].have + 0.05) A.push({ id: `jobs_${k}`, big: false, n: Math.ceil(F.jobs[k].need - F.jobs[k].have), fix: k === 'o' ? { build: 'residence' } : { open: 'habitants' } });
  if (F.net < 0) A.push({ id: 'solde', big: S.credits < -F.net * 3, n: Math.round(-F.net), min: Math.floor(S.credits / -F.net), fix: { open: 'bilan' } });
  const off = S.buildings.filter((b) => b.susp); if (off.length) A.push({ id: 'veille', big: true, n: off.length, fix: { idle: off[0].id } });
  if (stockTotal(S) > storeCap(S) * 0.95) A.push({ id: 'stock', n: Math.round((stockTotal(S) / storeCap(S)) * 100), fix: { build: 'entrepot' } });
  return A;
}
export const resourcesShort = (S) => RES_KEYS.filter((r) => S.flow.r[r].used > S.flow.r[r].made + 0.05);
