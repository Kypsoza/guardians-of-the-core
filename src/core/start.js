// Le guide du début : six objectifs, lus dans la ville. Rien n'est joué à la place du joueur, rien ne dépend de l'ordre dans lequel il construit.
// Un geste (poser, tracer) et son effet (une récolte, un repas) sont deux tâches : l'effet se constate, il ne s'invente pas. Aucun texte ici (ui/tour.js).
import { farms, PLOTS } from './world.js';
import { access } from './town.js';
import { running } from './economy.js';

const own = (S, k) => S.buildings.filter((b) => b.type === k); const near = (S, k) => own(S, k).filter((b) => !b.far);
const makes = (S, r) => (S.flow?.r?.[r]?.made || 0) > 0.01;
/** Assez de parcelles au bord d'une route pour loger les premières familles. */
export const housed = (S) => { const n = near(S, 'residence').length; return n >= 4 || n + access(S).n >= 4; };
/** La première ferme sans vrais champs, ou undefined. */
export const bareFarm = (S) => own(S, 'ferme').find((b) => farms(b) && (b.plots?.length || 0) < 4);

/** `ok` : lu dans la ville. `read` : le joueur ferme lui-même l'explication. `late` : un effet qui prend du temps, on continue en attendant. `after` : a besoin d'une autre tâche. */
export const TASKS = {
  geste: { read: true, ok: (S) => S.lots?.length > 0 || S.buildings.some((b) => ['ferme', 'cuisine', 'residence'].includes(b.type)) },
  quartier: { ok: housed },
  maison: { late: true, after: 'quartier', ok: (S) => near(S, 'residence').length > 0 && S.flow?.pop > 0 },
  lire: { read: true, after: 'maison' },
  ferme: { ok: (S) => near(S, 'ferme').length > 0 },
  champs: { after: 'ferme', ok: (S) => near(S, 'ferme').length > 0 && !bareFarm(S) },
  recolte: { late: true, after: 'champs', of: 'ferme', ok: (S) => makes(S, 'ble') },
  cuisine: { ok: (S) => near(S, 'cuisine').length > 0 },
  plat: { late: true, after: 'cuisine', of: 'cuisine', ok: (S) => makes(S, 'repas') },
  marche: { ok: (S) => near(S, 'marche').length > 0 },
  bilan: { read: true, after: 'plat' },
  carriere: { ok: (S) => near(S, 'carriere').length > 0 },
  pierre: { late: true, after: 'carriere', of: 'carriere', ok: (S) => makes(S, 'pierre') },
  besoin: { read: true },
};
export const MISSIONS = { reperer: ['camille', 'geste'], loger: ['camille', 'quartier', 'maison', 'lire'], cultiver: ['marcel', 'ferme', 'champs', 'recolte'], nourrir: ['marcel', 'cuisine', 'plat', 'marche'], equilibrer: ['camille', 'bilan'], iter: ['ines', 'carriere', 'pierre', 'besoin'] };
export const MISSION_KEYS = Object.keys(MISSIONS); export const tasksOf = (m) => MISSIONS[m].slice(1); export const whoOf = (m) => MISSIONS[m][0];
export const missionOf = (k) => MISSION_KEYS.find((m) => tasksOf(m).includes(k));

const guide = (S) => (S.guide ??= { on: false, read: {}, skip: {}, seen: {} });
/** Tâche remplie : la ville le montre, l'effet a déjà été vu, ou le joueur a lu l'explication. */
export function met(S, k) { const G = S.guide; const T = TASKS[k]; return !!(G?.read[k] || (T.late && G?.seen[k]) || T.ok?.(S)); }
const past = (S, k) => met(S, k) || !!S.guide?.skip[k];
/** Peut-on s'en occuper maintenant ? */
const ready = (S, k) => { const a = TASKS[k].after; return !a || past(S, a); };
/** Garde la trace des effets constatés : une panne plus tard n'efface pas ce qui a été compris. */
export function witness(S) { const G = guide(S); const l = []; for (const k in TASKS) if (TASKS[k].late && !G.seen[k] && TASKS[k].ok(S)) { G.seen[k] = 1; l.push(k); } return l; }
/** Où en est-on ? { m, k, wait } : la tâche à faire, ou l'effet attendu. null quand les six objectifs sont atteints. La tâche commencée garde sa place. */
export function current(S) {
  const G = guide(S); const open = (k) => !past(S, k) && ready(S, k) && !TASKS[k].late; if (G.now && TASKS[G.now] && open(G.now)) return { m: missionOf(G.now), k: G.now, wait: false };
  for (const m of MISSION_KEYS) for (const k of tasksOf(m)) if (open(k)) { G.now = k; return { m, k, wait: false }; } G.now = '';
  for (const m of MISSION_KEYS) for (const k of tasksOf(m)) if (!past(S, k)) return { m, k: TASKS[k].late ? k : tasksOf(m).find((x) => TASKS[x].late && !past(S, x)) || k, wait: true };
  return null;
}
export const complete = (S, m) => tasksOf(m).every((k) => past(S, k)); export const doneCount = (S) => MISSION_KEYS.filter((m) => complete(S, m)).length;
/** Tout est-il fait, sans que le joueur ait passé une étape ? */
export const allMet = (S) => Object.keys(TASKS).every((k) => met(S, k));

/** Ce qui retient un effet attendu, d'après la simulation : { k, res }. */
export function stall(S, k) {
  if (S.speed === 0) return { k: 'pause' }; const T = TASKS[k]; if (k === 'maison') return { k: housed(S) ? 'familles' : 'route' }; const l = T.of ? own(S, T.of) : []; const b = l.find((x) => !x.far) || l[0]; if (!b) return { k: 'temps' };
  if (b.far) return { k: 'route' }; if (b.paused || !running(b)) return { k: 'arret' }; const c = (S.flow?.b.get(b.id)?.causes || []).find((x) => !['demande', 'place', 'taxe'].includes(x.k) && x.v < 0.2); return c?.k === 'intrant' ? { k: 'intrant', res: c.res } : c?.k === 'travail' ? { k: 'travail' } : c?.k === 'eau' || c?.k === 'courant' ? { k: c.k } : { k: 'temps' };
}

// --- Commandes. Aucune ne touche à la ville.
export function start(S) { S.guide = { on: true, read: {}, skip: {}, seen: {} }; S.flags.tour = 0; S.flags.tour2 = 1; delete S.flags.pens; delete S.flags.idee; }
export function resume(S) { const G = guide(S); G.on = true; G.small = false; delete G.view; S.flags.tour = 0; S.flags.tour2 = 1; }
export function quit(S) { const G = guide(S); G.on = false; delete G.view; S.flags.tour = 99; }
export function read(S, k) { guide(S).read[k] = 1; }
export function skip(S, k) { guide(S).skip[k] = 1; }
/** Relire sans rien refaire : les objectifs défilent, la ville sert d'exemple. */
export function review(S, m = MISSION_KEYS[0]) { const G = guide(S); G.on = true; G.small = false; G.view = m; S.flags.tour = 0; S.flags.tour2 = 1; }
export function turnPage(S) { const G = guide(S); const i = MISSION_KEYS.indexOf(G.view) + 1; if (i >= MISSION_KEYS.length) quit(S); else G.view = MISSION_KEYS[i]; }
/** Une partie d'avant : une visite commencée continue, une visite jamais ouverte dans une ville toute neuve se propose, les autres gardent leur choix. */
export function adopt(S) {
  if (S.guide || S.land) return; const T = S.flags.tour; if (T != null && T < 99) { S.guide = { on: true, read: T > 0 ? { geste: 1 } : {}, skip: {}, seen: {} }; return; }
  if (T == null && S.slot === 'campagne' && S.stage === 0 && S.prep != null && S.flags.vide && S.time < 5400 && !(near(S, 'cuisine').length && near(S, 'marche').length)) { S.guide = { on: true, small: true, read: { geste: 1 }, skip: {}, seen: {} }; S.flags.tour = 0; S.flags.tour2 = 1; }
}
export const FULL_FIELD = PLOTS.full;
