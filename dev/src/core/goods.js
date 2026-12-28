// Les douze filières de la ville : matières, ateliers et ce que chaque quartier peut souhaiter. Tout est facultatif.
// `civil` : l'atelier ne prend que ce que la ville et le chantier laissent, il ne prive jamais une cuisine.

export const CIVIL_RES = {
  farine: { rank: 1, price: 3.5, sale: 6, reserve: 6 }, pain: { rank: 2, price: 5, sale: 6, reserve: 8 },
  lait: { rank: 1, price: 4, sale: 5, reserve: 6 }, fromage: { rank: 2, price: 13, sale: 4, reserve: 6 },
  fruits: { rank: 0, price: 3, sale: 6, reserve: 6 }, jus: { rank: 1, price: 8, sale: 5, reserve: 6 },
  fleurs: { rank: 0, price: 3.5, sale: 5, reserve: 5 }, bouquets: { rank: 1, price: 12, sale: 4, reserve: 5 },
  papier: { rank: 1, price: 5, sale: 5, reserve: 6 }, livres: { rank: 2, price: 13, sale: 4, reserve: 6 },
  coton: { rank: 0, price: 3, sale: 6, reserve: 6 }, tissu: { rank: 1, price: 9, sale: 4, reserve: 6 }, tenues: { rank: 2, price: 30, sale: 3, reserve: 5 },
  ensembles: { rank: 2, price: 40, sale: 2, reserve: 4 }, decor: { rank: 2, price: 46, sale: 2, reserve: 4 },
  aromates: { rank: 0, price: 3.5, sale: 5, reserve: 5 }, soins: { rank: 1, price: 11, sale: 4, reserve: 6 },
  caoutchouc: { rank: 2, price: 18, sale: 3, reserve: 5 }, velos: { rank: 3, price: 62, sale: 2, reserve: 4 },
  appareils: { rank: 3, price: 92, sale: 2, reserve: 4 }, ordis: { rank: 3, price: 150, sale: 2, reserve: 4 },
};

/** Ateliers, dans l'ordre des filières. Les recettes et les postes viennent du tableau du GDD. */
export const CIVIL = {
  moulin: { from: 1, in: { ble: 4 }, out: { farine: 4 }, cost: 220, mats: { pierre: 15 }, jobs: { o: 2 }, use: { courant: 2 }, upkeep: [2, 4] },
  boulangerie: { from: 1, in: { farine: 2 }, out: { pain: 4 }, cost: 260, mats: { beton: 5 }, jobs: { o: 4 }, use: { courant: 3, eau: 1 }, upkeep: [3, 6] },
  laiterie: { size: 3, from: 2, poll: 0.1, smoke: 1, in: { ble: 3 }, out: { lait: 3 }, cost: 360, mats: { bois: 20 }, jobs: { o: 3 }, use: { eau: 4 }, upkeep: [3, 5] },
  fromagerie: { from: 2, in: { lait: 3 }, out: { fromage: 2 }, cost: 380, mats: { pierre: 20 }, jobs: { o: 4 }, use: { courant: 2 }, upkeep: [3, 6] },
  verger: { size: 4, from: 2, field: 'champ', out: { fruits: 4 }, cost: 260, mats: { bois: 10 }, jobs: { o: 2 }, use: { eau: 4 }, upkeep: [2, 3] },
  pressoir: { from: 2, in: { fruits: 4 }, out: { jus: 3 }, cost: 320, mats: { bois: 15 }, jobs: { o: 3 }, use: { courant: 2, eau: 1 }, upkeep: [3, 5] },
  pepiniere: { size: 3, from: 3, field: 'champ', out: { fleurs: 3 }, cost: 380, mats: { bois: 10 }, jobs: { o: 2 }, use: { eau: 4 }, upkeep: [2, 3] },
  fleuriste: { from: 3, in: { fleurs: 3 }, out: { bouquets: 2 }, cost: 420, mats: { mobilier: 5 }, jobs: { o: 3 }, use: { eau: 1 }, upkeep: [3, 5] },
  papeterie: { size: 3, from: 3, poll: 0.25, smoke: 2, in: { bois: 3 }, out: { papier: 4 }, cost: 620, mats: { beton: 15 }, jobs: { o: 4 }, use: { eau: 5, courant: 4, dechets: 1 }, upkeep: [4, 8] },
  imprimerie: { from: 3, in: { papier: 2 }, out: { livres: 3 }, cost: 760, mats: { beton: 10, acier: 5 }, jobs: { t: 4 }, use: { courant: 5 }, upkeep: [6, 12] },
  champ_coton: { size: 3, from: 4, field: 'champ', out: { coton: 8 }, cost: 300, mats: { bois: 10 }, jobs: { o: 3 }, use: { eau: 5 }, upkeep: [2, 5] },
  filature: { from: 4, poll: 0.1, smoke: 1, in: { coton: 4 }, out: { tissu: 3 }, cost: 640, mats: { beton: 15 }, jobs: { o: 4 }, use: { courant: 5, eau: 2 }, upkeep: [4, 8] },
  couture: { from: 4, in: { tissu: 3 }, out: { tenues: 2 }, cost: 820, mats: { mobilier: 10 }, jobs: { o: 5 }, use: { courant: 3 }, upkeep: [6, 14] },
  ebenisterie: { from: 4, in: { mobilier: 2, bois: 1 }, out: { ensembles: 2 }, cost: 900, mats: { beton: 15, outils: 4 }, jobs: { o: 4 }, use: { courant: 4, dechets: 1 }, upkeep: [6, 14] },
  atelier_art: { from: 5, in: { verre: 3, cuivre: 1 }, out: { decor: 2 }, cost: 1300, mats: { beton: 20, verre: 8 }, jobs: { t: 3 }, use: { courant: 7 }, upkeep: [8, 16] },
  jardin_simples: { size: 3, from: 5, field: 'champ', out: { aromates: 3 }, cost: 460, mats: { bois: 10 }, jobs: { o: 2 }, use: { eau: 3 }, upkeep: [2, 3] },
  savonnerie: { from: 5, in: { aromates: 3 }, out: { soins: 3 }, cost: 980, mats: { beton: 15, verre: 6 }, jobs: { t: 3 }, use: { eau: 3, courant: 4 }, upkeep: [6, 12] },
  elastomere: { from: 6, poll: 0.25, smoke: 2, in: { plastique: 2 }, out: { caoutchouc: 2 }, cost: 1400, mats: { beton: 20, outils: 6 }, jobs: { t: 3 }, use: { courant: 6, dechets: 1 }, upkeep: [6, 12] },
  cycles: { from: 6, in: { acier: 2, caoutchouc: 1 }, out: { velos: 2 }, cost: 1900, mats: { beton: 20, outils: 10 }, jobs: { t: 5 }, use: { courant: 6 }, upkeep: [10, 24] },
  electromenager: { size: 3, from: 6, in: { cuivre: 2, electronique: 1, acier: 1 }, out: { appareils: 2 }, cost: 2600, mats: { beton: 30, outils: 12 }, jobs: { t: 5 }, use: { courant: 9, dechets: 1 }, upkeep: [12, 30] },
  informatique: { size: 3, from: 7, in: { electronique: 2, verre: 1, aluminium: 1 }, out: { ordis: 2 }, cost: 4800, mats: { beton: 30, electronique: 15 }, jobs: { i: 4 }, use: { courant: 12 }, upkeep: [18, 40] },
};
for (const d of Object.values(CIVIL)) { d.cat = 'artisanat'; d.civil = true; }

/** Rythmes : 'jour' se consomme sans arrêt, 'saison' suit les saisons, 'lot' équipe le quartier une fois, puis ses nouveaux habitants. */
export const BEATS = { jour: [1, 1, 1, 1], saison: null, lot: null };
/** Ce qu'un quartier peut souhaiter. `rate` : par habitant et par minute ; `per` : par habitant, une fois ; `at` : lieux publics qui le distribuent (vide : livré chez les gens). */
export const WISHES = {
  pain: { from: 1, beat: 'jour', rate: 0.02, at: ['marche'] },
  fromage: { from: 2, beat: 'jour', rate: 0.01, at: ['marche'] },
  jus: { from: 2, beat: 'jour', rate: 0.01, at: ['parc'] },
  bouquets: { from: 3, beat: 'saison', rate: 0.006, year: [1.6, 1.4, 0.7, 0.3], at: ['parc', 'musee'] },
  livres: { from: 3, beat: 'saison', rate: 0.008, year: [0.8, 0.7, 1.3, 1.2], at: ['ecole', 'universite'] },
  tenues: { from: 4, beat: 'saison', rate: 0.005, year: [1, 1.3, 1, 0.7], at: ['cinema', 'stade'] },
  ensembles: { from: 4, beat: 'lot', per: 0.1, at: [] },
  decor: { from: 5, beat: 'lot', per: 0.05, at: ['musee', 'parc'] },
  soins: { from: 5, beat: 'jour', rate: 0.008, at: ['clinique'] },
  velos: { from: 6, beat: 'lot', per: 0.12, at: ['bus', 'tramway', 'gare'] },
  appareils: { from: 6, beat: 'lot', per: 0.1, at: [], power: 0.2 },
  ordis: { from: 7, beat: 'lot', per: 0.05, at: ['ecole', 'institut', 'universite'] },
};
export const WISH_KEYS = Object.keys(WISHES);
