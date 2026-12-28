// Version 1.0 : les champs ajoutés à chaque partie, et la reprise des parties d'avant.
// Trois numéros séparés : le schéma (forme de la sauvegarde), le terrain (façon de dessiner la carte), le commerce (façon d'échanger avec les pays).
import { SITE, SITE_ROAD } from './data.js';

/** Forme de la sauvegarde. Une partie écrite avec un numéro plus grand vient d'un jeu plus récent : on ne l'ouvre pas, on ne l'écrase pas. */
export const SCHEMA = 12;
/** 1 : carte d'avant la 1.0, zones à acheter. 2 : carte ouverte, relief, implantation choisie. */
export const TERRAIN = 2;
/** 3 : Provence en fer à cheval, neuve ou dessinée autour d'une ville (core/region.js). */
export const TERRAIN_SHOE = 3;
/** 1 : les pays prélèvent directement dans le stock de la ville. 2 : tout voyage par des lignes de fret. */
export const TRADE = 2;

/** Champs de la 1.0, vides. Une fonction par champ : deux parties ne partagent jamais un tableau. */
const FIELDS = {
  sitePlacement: () => ({ c: SITE.c, r: SITE.r }), regionEntry: () => ({ ...SITE_ROAD }), plans: () => [], forestState: () => ({}),
  roadKinds: () => ({}), structures: () => ({}), zonePolicies: () => ({}), commercialLots: () => ({}),
  civilDemand: () => ({}), civicProjects: () => ({}), pinnedGoal: () => null,
  partnerContracts: () => ({}), freightLines: () => [], manifests: () => [], partnerStocks: () => ({}),
  nationalContracts: () => ({}), programs: () => ({}), allocations: () => ({}), milestones: () => ({}),
};
export const TEN_FIELDS = Object.keys(FIELDS);
/** Champs propres à Cadarache : un territoire dirigé à la main n'en garde pas de copie. */
export const ROOT_ONLY = [...TEN_FIELDS.filter((k) => !['roadKinds', 'zonePolicies'].includes(k)), 'schema', 'tradeVersion', 'depotAt', 'grace', 'lend', 'flat', 'region'];

/** Complète une partie neuve ou ancienne. Ouvrir deux fois de suite donne le même résultat. */
export function ten(S, { terrain = 1, trade = 1 } = {}) {
  for (const [k, make] of Object.entries(FIELDS)) if (S[k] === undefined) S[k] = make();
  S.terrainVersion ??= terrain; S.tradeVersion ??= trade; S.schema = SCHEMA; return S;
}
/** Partie commencée avec les règles de la carte ouverte. */
export const openMap = (S) => (S.terrainVersion || 1) >= 2;
