// Recherche en arbres : chaque découverte prend du temps, une à la fois. Certaines ferment une autre voie, d'autres peuvent rater.
import { TECHS, BUILDINGS, LEVEL } from './data.js';
import './family.js';

export const TREES = ['industrie', 'energie', 'environnement', 'habitants', 'sciences', 'commerce', 'transports', 'culture', 'sante', 'batiment'];
export const REOPEN = 4; // changer de voie coûte quatre fois le prix
export const LEARN = 0.2; // ce qu'un essai raté apprend pour le suivant
const has = (S, id) => S.techs.includes(id); const root = (S) => S.root || S;
/** Vitesse d'étude : un ordinateur quantique la double, les lois et les découvertes s'y ajoutent. */
export function studySpeed(S) { const R = root(S); const q = R.buildings.some((b) => BUILDINGS[b.type]?.study && !b.far && !b.paused && !b.susp && (R.flow?.b?.get?.(b.id)?.x ?? 1) > 0.3); return (q ? 2 : 1) * (1 + (R.perk?.etude || 0)); }
/** Chance de réussir (0 à 1), essais ratés compris. 1 : découverte sans risque. */
export const chanceOf = (S, id) => (TECHS[id].risk ? Math.min(0.95, TECHS[id].risk + (root(S).know?.[id] || 0)) : 1);
/** Le mot simple montré au joueur. */
export const wordOf = (n) => (n >= 0.75 ? 'probable' : n >= 0.5 ? 'incertain' : 'ose');
export function techState(S, id) {
  const T = TECHS[id]; if (has(S, id)) return 'faite'; if (root(S).study?.id === id) return 'cours'; if (T.x && has(S, T.x)) return 'fermee';
  if ([T.after].flat().some((a) => a && !has(S, a))) return 'suite'; if (T.if && !T.if(root(S))) return 'condition'; if (root(S).study) return 'occupe'; return S.pr >= T.pr ? 'prete' : 'points';
}
export function research(S, id) {
  if (techState(S, id) !== 'prete') return { error: 'recherche' }; const R = root(S); S.pr -= TECHS[id].pr; R.study = { id, left: TECHS[id].min * 60, all: TECHS[id].min * 60 }; return { ok: true };
}
/** Abandonner rend les points : le temps passé est la seule perte. */
export function dropStudy(S) { const R = root(S); if (!R.study) return { error: 'type' }; S.pr += R.study.paid ?? TECHS[R.study.id].pr; R.study = null; return { ok: true }; }
/** Prendre l'autre voie : la première est abandonnée. */
export function switchTech(S, id) { const T = TECHS[id]; if (techState(S, id) !== 'fermee' || root(S).study) return { error: 'recherche' }; const n = T.pr * REOPEN; if (S.pr < n) return { error: 'points', lack: Math.ceil(n - S.pr) }; S.pr -= n; const R = root(S); R.techs = R.techs.filter((x) => x !== T.x); R.study = { id, left: T.min * 60, all: T.min * 60, paid: n }; return { ok: true }; }
export function study(S, dt, rand, ev) {
  const Q = S.study; if (!Q) return; Q.left -= dt * studySpeed(S); if (Q.left > 0) return; S.study = null; const n = chanceOf(S, Q.id);
  if (n < 1 && rand() > n) { S.know = { ...S.know, [Q.id]: (S.know?.[Q.id] || 0) + LEARN }; ev.push({ type: 'essai_rate', id: Q.id }); return; }
  S.techs.push(Q.id); ev.push({ type: 'decouverte', id: Q.id });
}
export const techPerks = (S) => S.techs.map((id) => TECHS[id]?.perk).filter(Boolean);
