// Lieux du jeu : lesquels sont ouverts, ce qui ouvre le prochain, et ce que l'on peut y suivre. Ce fichier lit la partie, il ne la change jamais.
import { WORKS, workOf, isDone, workPart, grandsOpen } from './grand.js';
import { nationsOpen, natDone } from './nations.js';
import { pactOn } from './pacts.js';
import { LANDS } from './data.js';

export const PLACES = ['cadarache', 'iter', 'monde', 'centre', 'orbite', 'lune', 'mars', 'ocean', 'abysses', 'desert', 'fusion'];
export const ABROAD = Object.keys(LANDS);
/** Programme qui fait vivre chaque lieu, et le chantier à regarder en premier. */
export const PLACE_WORKS = { centre: ['e_controle', 'e_centre', 'e_fusee', 'e_lanceur2'], orbite: ['e_fusee', 'e_orbite', 'e_station', 'e_observatoire', 'e_mars', 'n_orbite', 'e_ascenseur'], lune: ['e_relais', 'e_base', 'e_implant2'], mars: ['e_mars2', 'e_mars3', 'e_mars4'], ocean: ['o_chantier', 'o_archipel', 'o_ville', 'e_ascenseur'], abysses: ['o_abysses'], desert: ['v_dessal', 'v_aqueduc', 'v_mer', 'v_metropoles'], fusion: ['n_lien1', 'n_lien2', 'n_lien3', 'n_anneau', 'n_orbite'] };
const chosen = (S, p) => S.programs?.study?.p === p || !!S.programs?.studied?.includes(p) || Object.keys(S.programs?.works || {}).some((k) => WORKS[k]?.p === p);
const RULES = {
  cadarache: () => true, monde: () => true, iter: (S) => S.prep == null && ((S.stage || 0) > 0 || !!S.paid || !!S.decom),
  centre: (S) => chosen(S, 'espace'), orbite: (S) => isDone(S, 'e_fusee'), lune: (S) => isDone(S, 'e_fusee'), mars: (S) => isDone(S, 'e_mars'),
  ocean: (S) => chosen(S, 'oceans'), abysses: (S) => isDone(S, 'o_ville'), desert: (S) => chosen(S, 'deserts'),
  fusion: (S) => nationsOpen(S) || !!S.nat?.done.length || Object.values(S.nationalContracts || {}).length > 0,
};
export const landOf = (id) => (id.startsWith('pays:') ? id.slice(5) : '');
export function placeOpen(S, id) { const l = landOf(id); return l ? !!S.partners?.[l]?.fret || pactOn(S, l) || natDone(S, l) : !!RULES[id]?.(S); }
/** Prochain jalon d'un lieu fermé : [clé de texte, chantier éventuel]. */
export function placeNext(S, id) {
  if (id === 'iter') return ['lx_n_site', '']; if (landOf(id)) return ['lx_n_pays', '']; if (!grandsOpen(S)) return ['lx_n_iter', ''];
  return { centre: ['lx_n_espace', ''], orbite: ['lx_n_work', 'e_fusee'], lune: ['lx_n_work', 'e_fusee'], mars: ['lx_n_work', 'e_mars'], ocean: ['lx_n_oceans', ''], abysses: ['lx_n_work', 'o_ville'], desert: ['lx_n_deserts', ''], fusion: ['lx_n_fusion', ''] }[id] || ['lx_n_iter', ''];
}
/** Chantiers d'un lieu, avec leur part faite. */
export const worksAt = (S, id) => (PLACE_WORKS[id] || []).map((k) => ({ id: k, st: workOf(S, k)?.st || '', part: workPart(S, k) }));
/** Quelque chose attend le joueur dans ce lieu : une fusée prête, un chantier en cours. */
export const placeCall = (S, id) => (worksAt(S, id).some((w) => w.st === 'pret') ? 'pret' : worksAt(S, id).some((w) => w.st === 'cours') ? 'cours' : '');
