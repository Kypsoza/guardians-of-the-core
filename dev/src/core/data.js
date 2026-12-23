// Données de jeu (GDD V5.1). Aucun rendu ici : tout l'équilibrage se règle dans ce fichier.
// Unités : quantités par minute simulée, argent en crédits, recherche en points (PR).

export const VERSION = '5.2.0';
export const N = 24; // grille de Cadarache (24 × 24 cases), extensible aux lots suivants
export const SITE = { c: 9, r: 9, size: 6 }; // chantier central

// `rank` : ordre des chaînes, de la matière brute (0) au produit fini. `sale` : débouché maximal par minute.
export const RES = {
  ble: { rank: 0, price: 2, sale: 12, reserve: 15 },
  pierre: { rank: 0, price: 2.4, sale: 12, reserve: 25 },
  bois: { rank: 0, price: 3, sale: 8, reserve: 15 },
  fer: { rank: 0, price: 4, sale: 12, reserve: 15 },
  repas: { rank: 1, price: 6, sale: 6, reserve: 25 },
  mobilier: { rank: 1, price: 16, sale: 5, reserve: 8 },
  beton: { rank: 1, price: 8, sale: 8, reserve: 15 },
  acier: { rank: 1, price: 20, sale: 6, reserve: 12 },
  poutre: { rank: 2, price: 70, sale: 2, reserve: 4 },
};
export const RES_KEYS = Object.keys(RES).sort((a, b) => RES[a].rank - RES[b].rank);
export const BUY_FACTOR = 1.6; // achat extérieur : toujours plus cher que la meilleure vente

// Services globaux du territoire : ni tuyaux ni câbles à poser. La mairie en fournit une petite base, sans personnel :
// une ville sans rien d'autre peut donc toujours nourrir ses habitants et repartir.
export const SERVICES = {
  eau: { base: 20, person: [0.2, 0.2], maker: 'pompe' },
  courant: { base: 14, person: [0, 0.3], maker: 'centrale' }, // les foyers n'en ont besoin qu'au niveau 2
  dechets: { base: 16, person: [0.1, 0.1], maker: 'tri' },
  entretien: { base: 6, person: [0, 0], maker: 'maintenance' },
};
export const SERVICE_KEYS = Object.keys(SERVICES);
// Usure : `hp` va de 1 (neuf) à 0. Au-dessus de `ok`, aucun effet ; en dessous la cadence baisse, jamais sous `floor`.
export const WEAR = { unit: 0.005, ok: 0.5, floor: 0.5 };
// Pollution de voisinage : `poll` au pied du bâtiment, nulle à `reach` cases. Un parc en retire autour de lui.
export const AIR = { reach: 6, loss: 0.3, bad: 0.35 };
export const WASTE_LOSS = 0.2; // part du revenu des foyers perdue si aucun déchet n'est collecté
export const RELIEF = 1200; // secondes de réseau provisoire pour une partie commencée avant l'arrivée des services

// `use` : consommation de services à plein régime. `serv` : capacité fournie.
// Emplois : o = ouvriers, t = techniciens. Charges : [fixe, variable à plein régime].
export const BUILDINGS = {
  mairie: { cat: 'ville', fixed: true, homes: [10, 10], cost: 0, jobs: {}, upkeep: [0, 0] },
  residence: { cat: 'ville', homes: [10, 15], cost: 120, jobs: {}, upkeep: [0, 0] },
  parc: { cat: 'ville', poll: -0.8, cost: 90, jobs: {}, upkeep: [2, 0] },
  marche: { cat: 'ville', essential: true, service: { commerce: 60 }, cost: 160, jobs: { o: 3 }, upkeep: [4, 6] },
  ferme: { cat: 'vivres', essential: true, terrain: 'champ', out: { ble: 12 }, cost: 100, jobs: { o: 4 }, use: { eau: 6 }, upkeep: [2, 8] },
  cuisine: { cat: 'vivres', essential: true, in: { ble: 6 }, out: { repas: 6 }, cost: 120, jobs: { o: 4 }, use: { eau: 2, dechets: 1 }, upkeep: [4, 10] },
  carriere: { poll: 0.4, cat: 'extraction', terrain: 'pierre', out: { pierre: 12 }, cost: 100, jobs: { o: 4 }, use: { entretien: 2, courant: 3, dechets: 2 }, upkeep: [2, 8] },
  scierie: { cat: 'extraction', terrain: 'foret', out: { bois: 8 }, cost: 100, jobs: { o: 4 }, use: { entretien: 2, courant: 2 }, upkeep: [2, 8] },
  mine_fer: { poll: 0.4, cat: 'extraction', terrain: 'fer', out: { fer: 12 }, cost: 200, mats: { pierre: 10 }, jobs: { o: 6 }, use: { entretien: 2, courant: 4, dechets: 2 }, upkeep: [4, 14] },
  menuiserie: { poll: 0.3, cat: 'industrie', in: { bois: 4 }, out: { mobilier: 4 }, cost: 180, mats: { pierre: 10 }, jobs: { o: 5 }, use: { entretien: 4, courant: 4, dechets: 2 }, upkeep: [4, 12] },
  cimenterie: { poll: 0.8, cat: 'industrie', in: { pierre: 8 }, out: { beton: 8 }, cost: 260, mats: { pierre: 20 }, jobs: { o: 6 }, use: { entretien: 4, eau: 4, courant: 6, dechets: 4 }, upkeep: [6, 16] },
  acierie: { poll: 1, cat: 'industrie', in: { fer: 12 }, out: { acier: 6 }, cost: 480, mats: { beton: 15 }, jobs: { t: 8 }, use: { entretien: 4, eau: 4, courant: 12, dechets: 6 }, upkeep: [20, 80] },
  atelier: { poll: 0.4, cat: 'industrie', in: { acier: 4 }, out: { poutre: 2 }, cost: 380, mats: { beton: 10 }, jobs: { t: 4 }, use: { entretien: 4, courant: 6, dechets: 3 }, upkeep: [10, 30] },
  pompe: { cat: 'services', essential: true, serv: { eau: 40 }, cost: 140, jobs: { o: 2 }, upkeep: [2, 5] },
  centrale: { poll: 0.7, cat: 'services', essential: true, serv: { courant: 40 }, cost: 240, mats: { pierre: 15 }, jobs: { o: 3 }, upkeep: [5, 20] },
  solaire: { cat: 'services', essential: true, serv: { courant: 14 }, cost: 320, mats: { beton: 8 }, jobs: {}, upkeep: [1, 0] },
  maintenance: { cat: 'services', essential: true, serv: { entretien: 20 }, cost: 200, mats: { pierre: 15 }, jobs: { o: 3 }, upkeep: [3, 7] },
  tri: { cat: 'services', essential: true, poll: 0.2, serv: { dechets: 40 }, cost: 180, mats: { bois: 10 }, jobs: { o: 3 }, upkeep: [3, 7] },
  labo: { cat: 'savoir', pr: 2, cost: 280, mats: { pierre: 15 }, jobs: { t: 1 }, use: { courant: 3 }, upkeep: [6, 10] },
  entrepot: { cat: 'savoir', store: 150, cost: 150, mats: { bois: 10 }, jobs: { o: 1 }, upkeep: [2, 2] },
};
export const CATS = ['ville', 'vivres', 'services', 'extraction', 'industrie', 'savoir'];
export const SIZE = 2; // tous les bâtiments occupent une parcelle de 2 × 2 cases
export const BASE_STORE = 220;
export const LEVEL = { out: [1, 1.5], jobs: [1, 1.25], upkeep: [1, 1.35] }; // niveaux 1 et 2
export const MAX_LEVEL = 2;
export const UPGRADE_COST = 0.8; // × coût initial
export const SCRAP = 0.5; // part récupérée à la démolition

export const PEOPLE = {
  work: 0.5, // part des habitants qui travaille
  income: [1.5, 2.6], // crédits par habitant et par minute, par niveau
  meals: 0.1, // repas par habitant et par minute
  furniture: 0.05, // confort N2
  comfortBonus: 0.15,
};

export const NEEDS = { ok: 0.9, low: 0.7, bad: 0.5, back: 0.8, regressAfter: 300, regressNext: 180, restoreEvery: 30, smooth: 45 };

export const MODES = {
  detente: { cost: 0.8, yield: 1.15, regress: 1.6, start: 900, redress: 320 },
  normal: { cost: 1, yield: 1, regress: 1, start: 650, redress: 260 },
  expert: { cost: 1.2, yield: 1, regress: 0.8, start: 480, redress: 260 },
};

export const MONEY = { advanceStep: 250, advanceCap: 500, repay: 0.2, redressTime: 90, redressBelow: 60, redressNet: 25 };

// Jalons du chantier livrés dans cette version ; les huit suivants arrivent aux lots 04 et 05.
export const STAGES = [
  { id: 'terrain', need: { pierre: 40 }, credits: 200, pr: 4 },
  { id: 'excavation', need: { pierre: 50, bois: 20 }, credits: 300, pr: 6 },
  { id: 'fondations', need: { beton: 40 }, service: 'eau', credits: 450, pr: 8 },
  { id: 'structure', need: { acier: 20, poutre: 12 }, credits: 900, pr: 20 },
];
export const STAGES_LATER = ['hall', 'cryostat', 'module', 'anneau', 'solenoide', 'equipements', 'fermeture', 'tokamak'];
export const SITE_RATE = 30; // unités par minute que le chantier peut recevoir

export const TECHS = {
  ind1: { branch: 'industrie', pr: 10, if: (S) => S.stage >= 1 },
  ind2: { branch: 'industrie', pr: 25, after: 'ind1', if: (S) => S.stage >= 3 },
  aut1: { branch: 'automatisation', pr: 10, if: (S) => S.buildings.some((b) => BUILDINGS[b.type].cat === 'industrie') },
  aut2: { branch: 'automatisation', pr: 30, after: 'aut1', if: (S) => S.buildings.some((b) => b.type === 'acierie') },
  env1: { branch: 'environnement', pr: 10, if: (S) => S.buildings.some((b) => BUILDINGS[b.type].serv?.courant) },
  env2: { branch: 'environnement', pr: 30, after: 'env1', if: (S) => S.buildings.some((b) => b.type === 'pompe') },
  sci1: { branch: 'sciences', pr: 10, if: (S) => S.buildings.some((b) => b.type === 'residence' && b.lvl >= 2) },
};
export const BRANCHES = ['industrie', 'automatisation', 'environnement', 'sciences'];

// Commandes facultatives : jamais de date limite.
export const ORDERS = [
  { res: 'pierre', qty: 40, credits: 170 }, { res: 'mobilier', qty: 20, credits: 460 }, { res: 'repas', qty: 30, credits: 290 },
  { res: 'bois', qty: 40, credits: 210 }, { res: 'beton', qty: 40, credits: 500 }, { res: 'fer', qty: 50, credits: 310 },
  { res: 'acier', qty: 25, credits: 800 }, { res: 'poutre', qty: 8, credits: 880 },
];
export const ORDER_RATE = 20;

// Ce niveau 2 demande une recherche, sinon il est accessible tout de suite.
export function upgradeTech(type) {
  const def = BUILDINGS[type];
  if (type === 'labo') return 'sci1';
  if (def.cat === 'services') return 'env1';
  if (def.cat === 'extraction') return 'ind1';
  if (def.cat === 'industrie') return 'ind2';
  return null;
}
