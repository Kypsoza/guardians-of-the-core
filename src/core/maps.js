// Cartes et avantages d'un nouveau départ. Le numéro de carte est rangé dans la graine (tranches d'un milliard) :
// une partie d'avant la 0.6.9 a une petite graine, et garde donc exactement la même Provence.
export const MAPS = {
  provence: { perk: {} },
  ile: { perk: { vent: 0.3, ventes: 0.08 } }, // peu de place, commerce par le port seulement
  montagne: { perk: { riviere: 0.4, extraction: 0.1 } }, // barrages et mines, peu de champs
  desert: { perk: { soleil: 0.4, eau: -0.2 } }, // beaucoup de soleil, peu d'eau
};
export const MAP_KEYS = Object.keys(MAPS);
const SLICE = 1e9;
export const mapOf = (seed) => MAP_KEYS[Math.floor((((seed || 0) % 2 ** 36) % 1e10) / SLICE)] || 'provence'; // la tranche de dix milliards porte le numéro du générateur (core/relief.js)
/** Graine d'une nouvelle partie sur cette carte. */
export const seedFor = (map, n = Math.floor(Math.random() * SLICE)) => Math.max(0, MAP_KEYS.indexOf(map)) * SLICE + (n % SLICE);
/** Sur une île, tout passe par la mer : le port remplace le comptoir. */
export const byThePort = (S) => !S.land && mapOf(S.seed) === 'ile';

/** Avantage gardé pour toute la partie. `cash` et `pr` sont donnés une seule fois. */
export const BOONS = {
  coffre: { cash: 1200 }, savants: { perk: { savoir: 0.15 } }, batisseurs: { perk: { chantier: 0.1 } },
  marchands: { perk: { ventes: 0.12 } }, jardiniers: { perk: { joie: 6 } }, compagnie: { perk: { equipe: 0.05 } },
};
export const BOON_KEYS = Object.keys(BOONS);
/** Trois propositions, toujours différentes entre elles. */
export function threeBoons(rand = Math.random) { const l = [...BOON_KEYS]; const out = []; while (out.length < 3) out.push(...l.splice(Math.floor(rand() * l.length), 1)); return out; }
export const mapPerks = (S) => (S.land ? [] : [MAPS[mapOf(S.seed)].perk, BOONS[S.boon]?.perk || {}]);
