// Les pays et leur centrale : données seulement, sans aucun import (data.js et chapters.js s'en servent au démarrage).
// L'Europe garde la clé `allemagne` : c'est le territoire déjà connu des parties en cours.
export const NATIONS = {
  // `res` : produit que l'on ne fait que là. `old` : anciens projets (avant la 0.6.12) qui allègent le chantier. `hard` : difficulté, de 1 à 3.
  chine: { res: 'n_aimant', in: { cuivre: 5, acier: 3 }, power: 24, hard: 2, tech: { usines: 0.08 }, who: 'li', old: ['delta'], more: { acier: 1.25 } },
  japon: { res: 'n_robot', in: { outils: 3, plastique: 3 }, power: 20, hard: 3, tech: { equipe: 0.06 }, who: 'kenji', old: ['maree'], more: {} },
  coree: { res: 'n_puce', in: { silicium: 4, cuivre: 3 }, power: 60, hard: 2, tech: { savoir: 0.15 }, who: 'jisoo', old: ['miroir'], more: { acier: 0.8 } },
  russie: { res: 'n_recycle', in: { usee: 2, beton: 3 }, power: 26, hard: 3, tech: { courant: 0.1 }, who: 'irina', old: ['boree'], more: { bois: 1.5 } },
  inde: { res: 'n_cuve', in: { acier: 6 }, power: 18, hard: 1, water: 24, tech: { eau: 0.15 }, who: 'anjali', old: ['mousson'], more: { beton: 1.25 } },
  usa: { res: 'n_supra', in: { cuivre: 4, alliage: 3 }, power: 30, hard: 2, tech: { ventes: 0.15 }, who: 'cole', old: ['caravane'], more: {} },
  allemagne: { res: 'n_morceau', in: { acier: 3, outils: 2 }, power: 20, hard: 1, tech: { charges: 0.05 }, who: 'greta', old: ['helice', 'seconde_vie'], more: {} },
};
export const NATION_KEYS = Object.keys(NATIONS);
/** Cinq étapes. `P` désigne le produit du pays. La dernière demande en plus un courant sûr pendant `hold` secondes. */
export const NAT_STEPS = [
  { id: 'sol', need: { beton: 280, pierre: 200, bois: 120 } },
  { id: 'usine', need: { acier: 170, beton: 160, P: 30 } },
  { id: 'coeur', need: { P: 100, acier: 200 } },
  { id: 'couverture', need: { P: 90, lithium: 60, outils: 90 } },
  { id: 'allumage', need: { P: 70, beton: 200, electronique: 30 }, cond: [{ k: 'serv', s: 'courant', v: 1.15 }], hold: 720 },
];
export const NATIONS_FOR_END = 3;
/** Spécialistes gagnés dans un pays. `cat` : ce qu'ils savent diriger. */
export const EXPERTS = { li: ['industrie'], kenji: ['industrie', 'extraction'], jisoo: ['savoir', 'industrie'], irina: ['services', 'extraction'], anjali: ['services', 'vivres'], cole: ['extraction', 'industrie'], greta: ['industrie', 'savoir'] };
