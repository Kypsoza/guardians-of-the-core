// Données de jeu (GDD V5.1). Aucun rendu ici : tout l'équilibrage se règle dans ce fichier.
// Unités : quantités par minute simulée, argent en crédits, recherche en points (PR).

import { MONUMENTS } from './chapters.js';
import { mapOf } from './maps.js';
import { NATIONS, NATION_KEYS } from './atlas.js';
import { OBJECTS, EXPOS } from './objects.js';
import { CIVIL_RES, CIVIL } from './goods.js';

export const VERSION = '0.13.1';
// La carte fait 6 × 6 zones de 12 cases. Les quatre du centre sont offertes, les autres s'achètent de proche en proche.
export const N = 72; export const ZONE = 12; export const OFF = 24; // OFF : décalage de l'ancienne carte de 24 cases
export const RING = 12; // largeur de la couronne ajoutée autour de la carte de 48 cases (0.6.6)
export const SITE = { c: 33, r: 33, size: 6 }; // chantier central
export const SITE_ROAD = { c: 32, r: 32 }; // entrée de la région : bout de la route du pont, fixe quel que soit l'emplacement du chantier
export const HOME_ZONES = [14, 15, 20, 21];
export const zonePrice = (n) => Math.round((1500 * 1.5 ** Math.min(n, 8) * (1 + 0.25 * Math.max(0, n - 8))) / 50) * 50; // n : zones déjà achetées

// `rank` : ordre des chaînes, de la matière brute (0) au produit fini. `sale` : débouché maximal par minute.
export const RES = {
  ble: { rank: 0, price: 2, sale: 12, reserve: 15 },
  pierre: { rank: 0, price: 2.4, sale: 12, reserve: 25 },
  bois: { rank: 0, price: 3, sale: 8, reserve: 15 },
  fer: { rank: 0, price: 4, sale: 12, reserve: 15 },
  fibres: { rank: 0, price: 2.5, sale: 10, reserve: 12 },
  sable: { rank: 0, price: 2.6, sale: 12, reserve: 15 },
  cuivre: { rank: 0, price: 6, sale: 10, reserve: 15 },
  charbon: { rank: 0, price: 4, sale: 10, reserve: 12 },
  gaz: { rank: 1, price: 5, sale: 10, reserve: 15 },
  uranium: { rank: 0, price: 14, sale: 3, reserve: 8 },
  bauxite: { rank: 0, price: 4.5, sale: 10, reserve: 10 }, // devient de l'aluminium
  lithium: { rank: 0, price: 10, sale: 5, reserve: 10 }, // batteries, puis tritium
  niobium: { rank: 0, price: 12, sale: 4, reserve: 10 }, // niobium et étain : fils des aimants
  tungstene: { rank: 0, price: 14, sale: 4, reserve: 10 }, // intérieur du tokamak
  repas: { rank: 1, price: 6, sale: 6, reserve: 25 },
  mobilier: { rank: 1, price: 16, sale: 5, reserve: 8 },
  beton: { rank: 1, price: 8, sale: 8, reserve: 15 },
  acier: { rank: 1, price: 20, sale: 6, reserve: 12 },
  vetements: { rank: 1, price: 12, sale: 6, reserve: 10 },
  plastique: { rank: 1, price: 14, sale: 6, reserve: 10 }, // fait à partir de plantes
  aluminium: { rank: 1, price: 24, sale: 6, reserve: 10 },
  silicium: { rank: 1, price: 18, sale: 5, reserve: 10 },
  alliage: { rank: 1, price: 24, sale: 4, reserve: 8 },
  poutre: { rank: 2, price: 70, sale: 2, reserve: 4 },
  outils: { rank: 2, price: 36, sale: 4, reserve: 8 },
  electronique: { rank: 2, price: 55, sale: 4, reserve: 8 },
  conducteur: { rank: 2, price: 80, sale: 1, reserve: 6 },
  helium: { rank: 2, price: 42, sale: 3, reserve: 8 }, // froid extrême des aimants
  pieces: { rank: 3, price: 110, sale: 2, reserve: 5 },
  verre: { rank: 1, price: 13, sale: 6, reserve: 8 }, // fenêtres, serres, télescope
  medicaments: { rank: 2, price: 46, sale: 3, reserve: 6 }, terres: { rank: 0, price: 16, sale: 4, reserve: 6 }, liege: { rank: 0, price: 7, sale: 7, reserve: 8 }, // terres rares : aimants et moteurs
  // Pièces d'ITER, fabriquées par les pays partenaires. Elles ne servent qu'au chantier : ni réserve, ni vente.
  bobine: { rank: 3, price: 900, part: true }, ecran: { rank: 3, price: 90, part: true }, alim: { rank: 3, price: 350, part: true }, diverteur: { rank: 3, price: 260, part: true },
  secteur: { rank: 4, price: 2600, part: true }, paroi: { rank: 4, price: 420, part: true }, solenoide: { rank: 4, price: 2400, part: true },
  combustible: { rank: 1, price: 95, sale: 0, reserve: 6 }, // uranium préparé pour un réacteur
  hydrogene: { rank: 1, price: 9, sale: 6, reserve: 0 }, // du courant en trop, gardé sous forme de gaz
  // Matières dangereuses : elles ne vont que dans un dépôt sécurisé. Sans lui, leurs usines ne démarrent pas.
  deuterium: { rank: 2, price: 60, reserve: 0, danger: true }, tritium: { rank: 3, price: 160, reserve: 0, danger: true }, usee: { rank: 0, price: 0, reserve: 0, danger: true }, // usee : combustible sorti du réacteur
  ...CIVIL_RES, // filières de la ville (1.0)
  module: { rank: 4, price: 700, reserve: 4 }, // module de fusion, pour les villes de l'énergie
  ...Object.fromEntries(NATION_KEYS.map((k) => [NATIONS[k].res, { rank: 4, price: 160, reserve: 0, nation: k }])), // produits que l'on ne fait que dans un pays
};
for (const r of Object.values(RES)) { r.sale ??= 0; r.reserve ??= 0; }
export const RES_KEYS = Object.keys(RES).sort((a, b) => RES[a].rank - RES[b].rank);
export const BUY_FACTOR = 1.8; // acheter coûte toujours plus cher que vendre, et le prix monte avec les quantités (market.js)

// Services globaux du territoire : ni tuyaux ni câbles à poser. Une petite base est fournie, sans personnel :
// une ville sans rien d'autre peut donc toujours nourrir ses habitants et repartir.
// Le courant suit sa propre règle (power.js) : `source` dit d'où il vient, `fuel` ce qui brûle à pleine puissance,
// `cell` une réserve, `shore` un bâtiment du bord de l'eau, `gap` les cases à laisser avec un autre du même type.
export const SERVICES = {
  eau: { base: 20, person: [0.2, 0.2, 0.2, 0.2], maker: 'pompe' },
  courant: { base: 14, person: [0, 0.3, 0.45, 0.6], maker: 'biomasse' }, // les foyers n'en ont besoin qu'au niveau 2
  dechets: { base: 16, person: [0.1, 0.1, 0.12, 0.14], maker: 'tri' },
  entretien: { base: 6, person: [0, 0, 0, 0], maker: 'maintenance' },
};
export const SERVICE_KEYS = Object.keys(SERVICES);
// Usure : `hp` va de 1 (neuf) à 0. Au-dessus de `ok`, aucun effet ; en dessous la cadence baisse, jamais sous `floor`.
export const WEAR = { unit: 0.005, ok: 0.5, floor: 0.5 };
// Pollution de voisinage : `poll` au pied du bâtiment, nulle à `reach` cases de son centre, ou à `mine` cases du bord d'une mine. Un parc en retire autour de lui.
/** `reach` : portée d'un parc. `mine` : fumée d'une mine, en cases depuis son bord ; les autres bâtiments ont la leur (`smoke`). `soft` et `hard` séparent une pollution légère, moyenne et forte. */
export const AIR = { reach: 6, mine: 3, soft: 0.3, hard: 0.6, seen: 0.015, loss: 0.3, bad: 0.35 };
export const WASTE_LOSS = 0.2; // part du revenu des foyers perdue si aucun déchet n'est collecté
export const RELIEF = 1200; // secondes de réseau provisoire pour une partie commencée avant l'arrivée des services

// `use` : consommation de services à plein régime. `serv` : capacité fournie.
// Charges : [fixe, variable à plein régime].
// Métiers : o = ouvriers, t = techniciens, i = ingénieurs, s = scientifiques. `from` : étape finie qui débloque.
export const JOBS = ['o', 't', 'i', 's'];
export const BUILDINGS = {
  mairie: { size: 3, cat: 'ville', fixed: true, homes: [10, 10, 10, 10], cost: 0, jobs: {}, upkeep: [0, 0] },
  residence: { cat: 'ville', homes: [10, 20, 30, 40, 200, 240], cost: 120, jobs: {}, upkeep: [0, 0] },
  parc: { size: 2, sizes: { 1: 0.45, 2: 1, 3: 2.1 }, cat: 'ville', poll: -0.8, cost: 90, jobs: {}, upkeep: [2, 0] },
  musee: { size: 3, cat: 'ville', from: 3, fun: 250, cost: 900, mats: { beton: 25, mobilier: 15 }, jobs: { o: 4 }, use: { courant: 5 }, upkeep: [10, 8] },
  caserne: { size: 3, cat: 'ville', from: 4, essential: true, guard: 450, cost: 800, mats: { beton: 25, acier: 8 }, jobs: { o: 4 }, use: { eau: 4, courant: 3 }, upkeep: [9, 8] },
  cinema: { size: 3, cat: 'ville', from: 5, fun: 300, cost: 1800, mats: { beton: 40, mobilier: 30 }, jobs: { o: 5 }, use: { courant: 9 }, upkeep: [14, 12] },
  plage: { size: 4, deep: 2, lay: true, cat: 'ville', from: 4, shore: true, fun: 260, sun: true, cost: 1100, mats: { bois: 60, mobilier: 20 }, jobs: { o: 4 }, use: { eau: 3 }, upkeep: [8, 6] },
  stade: { size: 5, deep: 4, cat: 'ville', from: 6, fun: 800, cost: 5200, mats: { beton: 160, acier: 50 }, jobs: { o: 10 }, use: { courant: 12, eau: 6 }, upkeep: [34, 26] },
  decoupe: { size: 3, cat: 'services', from: 12, decom: true, unique: true, cost: 9000, mats: { acier: 120, electronique: 40, outils: 60 }, jobs: { t: 6 }, use: { courant: 24 }, upkeep: [40, 30] },
  promenade: { size: 3, cat: 'ville', from: 12, after: 'd_aimants', unique: true, fun: 200, perk: { foyers: 0.05, joie: 4 }, cost: 6000, mats: { pierre: 120, bois: 60 }, jobs: { o: 2 }, use: { eau: 4 }, upkeep: [10, 8] },
  civil: { size: 3, cat: 'services', from: 12, after: 'd_froid', unique: true, perk: { usines: 0.08 }, cost: 9000, mats: { acier: 120, outils: 60 }, jobs: { t: 6 }, use: { courant: 16 }, upkeep: [30, 24] },
  m_petit: { size: 3, cat: 'ville', start: 'petit', unique: true, fun: 220, cost: 6000, mats: { acier: 60 }, jobs: { t: 2 }, use: { courant: 6 }, upkeep: [12, 10] },
  m_ruban: { size: 3, cat: 'ville', start: 'ruban', unique: true, fun: 220, cost: 6000, mats: { acier: 60 }, jobs: { t: 2 }, use: { courant: 6 }, upkeep: [12, 10] },
  m_pistons: { size: 3, cat: 'ville', start: 'pistons', unique: true, fun: 220, cost: 6000, mats: { acier: 60 }, jobs: { t: 2 }, use: { courant: 6 }, upkeep: [12, 10] },
  m_anneaux: { size: 3, cat: 'ville', start: 'anneaux', unique: true, fun: 220, cost: 6000, mats: { acier: 60 }, jobs: { t: 2 }, use: { courant: 6 }, upkeep: [12, 10] },
  marche: { cat: 'ville', essential: true, service: { commerce: 60 }, cost: 160, jobs: { o: 3 }, upkeep: [4, 6] },
  clinique: { size: 3, cat: 'ville', from: 4, essential: true, service: { sante: 60 }, cost: 600, mats: { beton: 15, acier: 5 }, jobs: { t: 4 }, use: { courant: 5, eau: 3 }, upkeep: [10, 14] },
  ecole: { size: 3, cat: 'ville', from: 6, essential: true, service: { savoirs: 50 }, cost: 1400, mats: { beton: 30, mobilier: 20 }, jobs: { i: 3 }, use: { courant: 5 }, upkeep: [16, 24] },
  ferme: { size: 2, plots: true, cat: 'vivres', essential: true, field: 'champ', out: { ble: 12 }, cost: 100, jobs: { o: 4 }, use: { eau: 6 }, upkeep: [2, 8] },
  cuisine: { cat: 'vivres', essential: true, in: { ble: 6 }, out: { repas: 6 }, cost: 120, jobs: { o: 4 }, use: { eau: 2, dechets: 1 }, upkeep: [4, 10] },
  serre: { cat: 'vivres', from: 6, essential: true, out: { ble: 14 }, cost: 1800, mats: { acier: 20, plastique: 20 }, jobs: { t: 2 }, use: { eau: 3, courant: 16 }, upkeep: [10, 14] },
  carriere: { size: 4, poll: 0.4, cat: 'extraction', terrain: 'pierre', out: { pierre: 12 }, cost: 100, jobs: { o: 4 }, use: { entretien: 2, courant: 3, dechets: 2 }, upkeep: [2, 8] },
  scierie: { size: 2, cat: 'extraction', terrain: 'foret', out: { bois: 8 }, cost: 100, jobs: { o: 4 }, use: { entretien: 2, courant: 2 }, upkeep: [2, 8] },
  mine_fer: { size: 3, poll: 0.4, cat: 'extraction', terrain: 'fer', out: { fer: 12 }, cost: 200, mats: { pierre: 10 }, jobs: { o: 6 }, use: { entretien: 2, courant: 4, dechets: 2 }, upkeep: [4, 14] },
  ferme_fibres: { size: 2, plots: true, cat: 'extraction', from: 4, field: 'champ', out: { fibres: 10 }, cost: 220, mats: { bois: 10 }, jobs: { o: 4 }, use: { eau: 5 }, upkeep: [3, 9] },
  sabliere: { size: 3, poll: 0.3, cat: 'extraction', from: 5, terrain: 'sable', out: { sable: 12 }, cost: 400, mats: { beton: 10 }, jobs: { o: 5 }, use: { entretien: 2, courant: 4, dechets: 2 }, upkeep: [4, 12] },
  mine_cuivre: { size: 3, poll: 0.4, cat: 'extraction', from: 5, terrain: 'cuivre', out: { cuivre: 10 }, cost: 600, mats: { beton: 15, acier: 5 }, jobs: { o: 7 }, use: { entretien: 3, courant: 5, dechets: 2 }, upkeep: [8, 20] },
  mine_charbon: { size: 3, poll: 0.6, cat: 'extraction', from: 5, terrain: 'charbon', out: { charbon: 10 }, cost: 500, mats: { beton: 15, poutre: 2 }, jobs: { o: 7 }, use: { entretien: 3, courant: 5, dechets: 3 }, upkeep: [8, 18] },
  puits_gaz: { size: 1, poll: 0.15, smoke: 2, cat: 'extraction', from: 6, terrain: 'gaz', out: { gaz: 10 }, cost: 800, mats: { acier: 12, outils: 5 }, jobs: { t: 4 }, use: { entretien: 3, courant: 5 }, upkeep: [8, 14] },
  mine_uranium: { size: 4, poll: 0.5, cat: 'extraction', from: 6, terrain: 'uranium', out: { uranium: 4 }, cost: 2600, mats: { beton: 40, outils: 15 }, jobs: { t: 8 }, use: { entretien: 4, courant: 8, eau: 4, dechets: 3 }, upkeep: [14, 26] },
  mine_bauxite: { poll: 0.4, cat: 'extraction', from: 5, size: 3, terrain: 'bauxite', out: { bauxite: 12 }, cost: 700, mats: { beton: 20, outils: 5 }, jobs: { o: 7 }, use: { entretien: 3, courant: 5, dechets: 2 }, upkeep: [8, 18] },
  mine_lithium: { size: 5, deep: 3, poll: 0.3, cat: 'extraction', from: 6, terrain: 'lithium', out: { lithium: 6 }, cost: 1500, mats: { beton: 30, outils: 10 }, jobs: { t: 6 }, use: { entretien: 3, courant: 6, eau: 6, dechets: 2 }, upkeep: [12, 22] },
  mine_niobium: { poll: 0.5, cat: 'extraction', from: 7, size: 3, terrain: 'niobium', out: { niobium: 6 }, cost: 2200, mats: { beton: 40, outils: 15 }, jobs: { t: 7 }, use: { entretien: 4, courant: 8, dechets: 3 }, upkeep: [14, 26] },
  mine_tungstene: { poll: 0.5, cat: 'extraction', from: 8, size: 3, terrain: 'tungstene', out: { tungstene: 5 }, cost: 2800, mats: { beton: 40, pieces: 10 }, jobs: { t: 8 }, use: { entretien: 4, courant: 10, dechets: 3 }, upkeep: [16, 30] },
  menuiserie: { poll: 0.15, smoke: 2, cat: 'industrie', in: { bois: 4 }, out: { mobilier: 4 }, cost: 180, mats: { pierre: 10 }, jobs: { o: 5 }, use: { entretien: 4, courant: 4, dechets: 2 }, upkeep: [4, 12] },
  cimenterie: { size: 3, poll: 0.9, smoke: 6, cat: 'industrie', in: { pierre: 8 }, out: { beton: 8 }, cost: 260, mats: { pierre: 20 }, jobs: { o: 6 }, use: { entretien: 4, eau: 4, courant: 6, dechets: 4 }, upkeep: [6, 16] },
  acierie: { size: 4, deep: 3, poll: 1, smoke: 6, cat: 'industrie', in: { fer: 12 }, out: { acier: 6 }, cost: 480, mats: { beton: 15 }, jobs: { t: 8 }, use: { entretien: 4, eau: 4, courant: 12, dechets: 6 }, upkeep: [20, 80] },
  atelier: { poll: 0.2, smoke: 2, cat: 'industrie', in: { acier: 4 }, out: { poutre: 2 }, cost: 380, mats: { beton: 10 }, jobs: { t: 4 }, use: { entretien: 4, courant: 6, dechets: 3 }, upkeep: [10, 30] },
  textile: { poll: 0.1, smoke: 1, cat: 'industrie', from: 4, in: { fibres: 6 }, out: { vetements: 6 }, cost: 450, mats: { beton: 10 }, jobs: { o: 6 }, use: { entretien: 3, courant: 5, eau: 3, dechets: 2 }, upkeep: [8, 16] },
  outillage: { poll: 0.25, smoke: 2, cat: 'industrie', from: 4, in: { acier: 4 }, out: { outils: 4 }, cost: 700, mats: { beton: 15, acier: 10 }, jobs: { t: 5 }, use: { entretien: 4, courant: 8, dechets: 3 }, upkeep: [14, 36] },
  mecanique: { size: 3, poll: 0.35, smoke: 3, cat: 'industrie', from: 5, in: { acier: 4, outils: 2 }, out: { pieces: 2 }, cost: 1200, mats: { beton: 20, acier: 15, outils: 5 }, jobs: { i: 8 }, use: { entretien: 5, courant: 10, dechets: 3 }, upkeep: [24, 60] },
  verrerie: { poll: 0.55, smoke: 4, cat: 'industrie', from: 5, in: { sable: 8, charbon: 2 }, out: { silicium: 4 }, cost: 900, mats: { beton: 20, acier: 10 }, jobs: { t: 6 }, use: { entretien: 4, courant: 14, eau: 4, dechets: 3 }, upkeep: [18, 44] },
  electronique: { size: 3, deep: 2, cat: 'industrie', from: 5, in: { cuivre: 4, silicium: 4 }, out: { electronique: 4 }, cost: 1600, mats: { beton: 20, outils: 10 }, jobs: { i: 10 }, use: { entretien: 4, courant: 12, eau: 4, dechets: 3 }, upkeep: [30, 70] },
  fonderie: { size: 3, poll: 0.85, smoke: 5, cat: 'industrie', from: 5, in: { fer: 4, charbon: 4 }, out: { alliage: 4 }, cost: 1300, mats: { beton: 25, acier: 15 }, jobs: { t: 8 }, use: { entretien: 5, courant: 14, eau: 4, dechets: 5 }, upkeep: [24, 70] },
  usine_alu: { size: 4, deep: 2, poll: 0.7, smoke: 5, cat: 'industrie', from: 5, in: { bauxite: 8 }, out: { aluminium: 4 }, cost: 1500, mats: { beton: 30, acier: 15 }, jobs: { t: 6 }, use: { entretien: 4, courant: 28, eau: 4, dechets: 4 }, upkeep: [22, 44] },
  plasturgie: { poll: 0.25, smoke: 2, cat: 'industrie', from: 5, in: { fibres: 5 }, out: { plastique: 4 }, cost: 900, mats: { beton: 20, outils: 5 }, jobs: { o: 5 }, use: { entretien: 3, courant: 6, eau: 3, dechets: 2 }, upkeep: [10, 22] },
  usine_he: { cat: 'industrie', from: 7, in: { gaz: 5 }, out: { helium: 2 }, cost: 3500, mats: { acier: 40, electronique: 15 }, jobs: { i: 4 }, use: { entretien: 4, courant: 18 }, upkeep: [22, 34] },
  impression: { cat: 'industrie', from: 6, in: { plastique: 2, alliage: 1 }, out: { pieces: 2 }, cost: 3000, mats: { beton: 20, electronique: 25 }, jobs: { i: 3 }, use: { entretien: 5, courant: 16 }, upkeep: [24, 40] },
  biogaz: { poll: 0.15, smoke: 2, cat: 'industrie', from: 6, in: { ble: 5 }, out: { gaz: 4 }, cost: 700, mats: { beton: 20 }, jobs: { o: 4 }, use: { entretien: 3, courant: 3, eau: 3 }, upkeep: [6, 10] },
  usine_comb: { size: 3, cat: 'industrie', from: 6, in: { uranium: 4 }, out: { combustible: 1 }, cost: 7000, mats: { beton: 60, pieces: 15, electronique: 15 }, jobs: { i: 5 }, use: { entretien: 5, courant: 16, eau: 4, dechets: 1 }, upkeep: [26, 40] },
  electrolyseur: { cat: 'industrie', from: 8, soft: true, out: { hydrogene: 3 }, cost: 3200, mats: { acier: 20, electronique: 20 }, jobs: { t: 2 }, use: { entretien: 3, courant: 60, eau: 8 }, upkeep: [10, 10] },
  usine_d: { size: 3, cat: 'industrie', from: 9, out: { deuterium: 4 }, cost: 6000, mats: { beton: 60, pieces: 20 }, jobs: { i: 6 }, use: { entretien: 5, courant: 30, eau: 12, dechets: 1 }, upkeep: [30, 60] },
  usine_t: { size: 3, cat: 'industrie', from: 10, in: { deuterium: 2 }, out: { tritium: 2 }, cost: 9000, mats: { beton: 80, pieces: 30, electronique: 20 }, jobs: { i: 4, s: 3 }, use: { entretien: 6, courant: 30, eau: 4, dechets: 2 }, upkeep: [50, 80] },
  pompe: { field: 'nappe', cat: 'services', essential: true, serv: { eau: 40 }, cost: 140, jobs: { o: 2 }, upkeep: [2, 5] },
  biomasse: { size: 3, poll: 0.4, smoke: 4, cat: 'energie', essential: true, serv: { courant: 30 }, fuel: { bois: 2 }, cost: 220, mats: { pierre: 15 }, jobs: { o: 3 }, upkeep: [4, 10] },
  centrale: { size: 4, poll: 1, smoke: 6, cat: 'energie', from: 5, essential: true, serv: { courant: 60 }, fuel: { charbon: 3 }, cost: 480, mats: { beton: 15 }, jobs: { o: 4 }, upkeep: [6, 20] },
  gaz: { size: 3, poll: 0.3, smoke: 3, cat: 'energie', from: 6, essential: true, serv: { courant: 70 }, fuel: { gaz: 3 }, cost: 1300, mats: { beton: 20, acier: 10 }, jobs: { t: 2 }, upkeep: [10, 20] },
  solaire: { size: 5, cat: 'energie', from: 2, essential: true, source: 'soleil', serv: { courant: 48 }, cost: 620, mats: { beton: 10 }, jobs: {}, upkeep: [2, 0] },
  eolienne: { size: 1, clear: 1, cat: 'energie', from: 4, gap: 3, essential: true, source: 'vent', serv: { courant: 30 }, cost: 650, mats: { beton: 10, acier: 5 }, jobs: {}, upkeep: [3, 0] },
  hydrolienne: { cat: 'energie', from: 4, shore: true, gap: 1, essential: true, source: 'riviere', serv: { courant: 14 }, cost: 480, mats: { acier: 6 }, jobs: {}, upkeep: [2, 0] },
  barrage: { size: 4, deep: 2, wet: 3, cat: 'energie', from: 5, shore: true, gap: 8, essential: true, source: 'riviere', serv: { courant: 130 }, cost: 4500, mats: { beton: 120, acier: 30 }, jobs: { t: 3 }, upkeep: [20, 0] },
  incinerateur: { size: 3, poll: 0.55, smoke: 4, cat: 'energie', from: 5, essential: true, source: 'dechets', serv: { courant: 20 }, cost: 800, mats: { beton: 20, acier: 5 }, jobs: { o: 3 }, upkeep: [6, 8] },
  nucleaire: { size: 5, cat: 'energie', from: 7, essential: true, source: 'atome', serv: { courant: 420 }, fuel: { combustible: 0.4 }, waste: { usee: 0.2 }, cost: 24000, mats: { beton: 300, acier: 120, pieces: 40, electronique: 40 }, jobs: { t: 6, i: 6 }, use: { eau: 25, entretien: 8 }, upkeep: [90, 50] },
  batterie: { size: 3, deep: 2, cat: 'energie', from: 6, essential: true, cell: { size: 60, rate: 30 }, cost: 900, mats: { lithium: 15, electronique: 8 }, jobs: {}, upkeep: [2, 0] },
  bassin: { cat: 'energie', from: 7, size: 4, shore: true, essential: true, cell: { size: 420, rate: 90 }, cost: 8000, mats: { beton: 200, acier: 60 }, jobs: { t: 2 }, upkeep: [15, 0] },
  maintenance: { cat: 'services', essential: true, serv: { entretien: 20 }, cost: 200, mats: { pierre: 15 }, jobs: { o: 3 }, upkeep: [3, 7] },
  tri: { cat: 'services', essential: true, poll: 0.15, smoke: 2, serv: { dechets: 40 }, cost: 180, mats: { bois: 10 }, jobs: { o: 3 }, upkeep: [3, 7] },
  fusion: { size: 5, cat: 'energie', after: 'derniere', essential: true, source: 'fusion', serv: { courant: 600 }, cost: 14000, mats: { module: 6, beton: 100 }, jobs: { s: 3 }, upkeep: [40, 60] },
  assemblage: { size: 5, deep: 4, cat: 'industrie', after: 'derniere', in: { conducteur: 1.5, alliage: 3, electronique: 2 }, out: { module: 1 }, cost: 12000, mats: { beton: 80, pieces: 30, electronique: 30 }, jobs: { i: 6, s: 3 }, use: { entretien: 6, courant: 20, eau: 4, dechets: 3 }, upkeep: [60, 120] },
  labo: { cat: 'savoir', pr: 2, cost: 280, mats: { pierre: 15 }, jobs: { t: 1 }, use: { courant: 3 }, upkeep: [6, 10] },
  campus: { size: 3, cat: 'savoir', from: 12, after: 'd_batiments', unique: true, pr: 9, perk: { savoir: 0.15 }, cost: 12000, mats: { beton: 120, electronique: 40 }, jobs: { s: 6 }, use: { courant: 14 }, upkeep: [40, 40] },
  centre_mission: { size: 3, cat: 'savoir', from: 12, unique: true, pr: 6, cost: 12000, mats: { beton: 120, electronique: 60, verre: 40 }, jobs: { i: 4, s: 2 }, use: { courant: 18 }, upkeep: [40, 30] },
  institut_ocean: { size: 3, cat: 'savoir', from: 12, unique: true, pr: 6, cost: 10000, mats: { beton: 100, acier: 80, verre: 40 }, jobs: { i: 3, s: 2 }, use: { courant: 12, eau: 8 }, upkeep: [36, 30] },
  jardin_sols: { size: 3, cat: 'savoir', from: 12, unique: true, pr: 6, cost: 9000, mats: { bois: 80, verre: 60, beton: 60 }, jobs: { t: 4, s: 2 }, use: { courant: 8, eau: 10 }, upkeep: [32, 30] },
  universite: { size: 3, cat: 'savoir', from: 12, after: 'd_terrain', unique: true, pr: 6, perk: { equipe: 0.04 }, cost: 14000, mats: { pierre: 150, mobilier: 60 }, jobs: { s: 6 }, use: { courant: 12 }, upkeep: [40, 40] },
  institut: { size: 3, cat: 'savoir', from: 7, pr: 9, cost: 3500, mats: { beton: 40, electronique: 15 }, jobs: { s: 10 }, use: { courant: 12 }, upkeep: [40, 60] },
  quantique: { size: 3, cat: 'savoir', from: 6, tech: 'quantique1', unique: true, study: 1, cost: 9000, mats: { electronique: 60, helium: 40, beton: 40 }, jobs: { i: 4 }, use: { courant: 40 }, upkeep: [60, 20] },
  entrepot: { size: 3, sizes: { 2: 0.45, 3: 1, 4: 1.9 }, cat: 'savoir', store: 200, cost: 150, mats: { bois: 10 }, jobs: { o: 1 }, upkeep: [2, 2] },
  depot: { size: 3, cat: 'savoir', from: 7, safe: 100, cost: 4000, mats: { beton: 60, acier: 40 }, jobs: { t: 2 }, use: { courant: 6 }, upkeep: [20, 10] },
  comptoir: { cat: 'savoir', trade: true, unique: true, cost: 150, mats: { bois: 10 }, jobs: { o: 1 }, upkeep: [2, 2] },
  // Transports : `ride` est le nombre d'habitants emmenés, `perk` un avantage tant que le bâtiment est ouvert
  bus: { size: 3, cat: 'transport', from: 3, ride: 160, cost: 500, mats: { beton: 15 }, jobs: { o: 4 }, use: { entretien: 3, courant: 4 }, upkeep: [8, 10] },
  tramway: { size: 3, cat: 'transport', from: 5, ride: 320, line: 'tram', cost: 1600, mats: { beton: 30, acier: 20 }, jobs: { t: 4 }, use: { entretien: 4, courant: 14 }, upkeep: [14, 16] },
  gare: { size: 4, deep: 2, cat: 'transport', from: 6, ride: 260, line: 'train', cost: 2200, mats: { beton: 40, poutre: 8 }, jobs: { t: 3 }, use: { entretien: 4, courant: 10 }, upkeep: [12, 14] },
  port: { size: 4, deep: 3, wet: 2, cat: 'transport', from: 3, shore: true, unique: true, trade: true, perk: { ventes: 0.05 }, cost: 450, mats: { bois: 20 }, jobs: { o: 4 }, upkeep: [6, 6] },
  aeroport: { size: 7, deep: 3, poll: 0.4, smoke: 4, cat: 'transport', from: 6, unique: true, perk: { foyers: 0.04, savoir: 0.05 }, cost: 6000, mats: { beton: 120, acier: 40, electronique: 15 }, jobs: { t: 6 }, use: { entretien: 5, courant: 18, dechets: 3 }, upkeep: [40, 30] },
  // Autour du port et de l'aéroport : le joueur les agrandit morceau par morceau. `beside` : à deux cases au plus de l'un de ces bâtiments
  quai: { size: 3, deep: 2, wet: 2, cat: 'transport', from: 4, beside: ['port'], max: 3, perk: { ventes: 0.03 }, cost: 900, mats: { beton: 30, bois: 30 }, jobs: { o: 2 }, upkeep: [6, 4] },
  hangar: { size: 3, deep: 2, cat: 'transport', from: 4, beside: ['port', 'aeroport'], max: 4, store: 150, cost: 700, mats: { acier: 15, beton: 15 }, jobs: { o: 1 }, upkeep: [4, 2] },
  piste: { size: 7, deep: 2, cat: 'transport', from: 7, beside: ['aeroport'], max: 2, perk: { foyers: 0.03, savoir: 0.03 }, cost: 5000, mats: { beton: 160 }, jobs: { t: 2 }, use: { courant: 6 }, upkeep: [16, 8] },
  cuve: { cat: 'energie', from: 6, tank: 60, essential: true, cost: 600, mats: { acier: 15, beton: 10 }, jobs: {}, upkeep: [3, 0] }, // garde le gaz acheté
  // Technologies de la 0.7
  recyc_eau: { size: 3, deep: 2, cat: 'services', from: 4, tech: 'eau_cycle', essential: true, serv: { eau: 90 }, cost: 1400, mats: { beton: 30, outils: 8 }, jobs: { t: 3 }, use: { courant: 8 }, upkeep: [8, 12] },
  recyclerie: { size: 3, cat: 'industrie', from: 4, tech: 'recyclage', poll: 0.1, smoke: 1, out: { fer: 9 }, serv: { dechets: 15 }, cost: 900, mats: { beton: 20, acier: 10 }, jobs: { o: 6 }, use: { entretien: 3, courant: 8 }, upkeep: [8, 14] },
  cimenterie_v: { size: 3, cat: 'industrie', from: 5, tech: 'beton2', poll: 0.2, smoke: 2, in: { pierre: 6 }, out: { beton: 7 }, cost: 1200, mats: { beton: 30, outils: 8 }, jobs: { o: 6 }, use: { entretien: 4, eau: 4, courant: 10, dechets: 1 }, upkeep: [8, 18] },
  biotech: { size: 3, deep: 2, cat: 'industrie', from: 6, tech: 'biotechno', in: { ble: 4, verre: 1 }, out: { medicaments: 3 }, cost: 3200, mats: { beton: 30, electronique: 15 }, jobs: { i: 5 }, use: { entretien: 4, courant: 12, eau: 4 }, upkeep: [26, 50] },
  vitrerie: { cat: 'industrie', from: 5, poll: 0.35, smoke: 3, in: { sable: 7 }, out: { verre: 5 }, cost: 700, mats: { beton: 20 }, jobs: { o: 5 }, use: { entretien: 3, courant: 10, dechets: 2 }, upkeep: [10, 20] },
  mine_terres: { size: 3, poll: 0.5, cat: 'extraction', from: 7, terrain: 'niobium', out: { terres: 6 }, cost: 2400, mats: { beton: 40, outils: 15 }, jobs: { t: 7 }, use: { entretien: 4, courant: 8, eau: 4, dechets: 3 }, upkeep: [14, 26] },
  suberaie: { size: 3, cat: 'extraction', from: 4, terrain: 'foret', out: { liege: 6 }, cost: 300, mats: { bois: 10 }, jobs: { o: 4 }, use: { entretien: 1 }, upkeep: [3, 8] },
  eol_mer: { size: 4, deep: 2, wet: 3, sea: true, cat: 'energie', from: 6, tech: 'large', gap: 1, essential: true, source: 'large', serv: { courant: 90 }, cost: 3800, mats: { acier: 50, terres: 10 }, jobs: { t: 1 }, upkeep: [10, 0] },
  geothermie: { size: 3, cat: 'energie', from: 6, tech: 'chaleur_terre', drill: 0.6, essential: true, source: 'terre', serv: { courant: 80 }, cost: 3000, mats: { acier: 40, outils: 20 }, jobs: { t: 2 }, use: { eau: 4, entretien: 2 }, upkeep: [10, 4] },
  logistique: { size: 4, deep: 3, cat: 'savoir', from: 12, after: 'd_aimants', unique: true, store: 1000, perk: { ventes: 0.1 }, cost: 10000, mats: { acier: 120, beton: 120 }, jobs: { t: 6 }, use: { courant: 12 }, upkeep: [34, 26] },
  maison_pays: { size: 3, cat: 'ville', from: 12, after: 'd_batiments', unique: true, fun: 160, perk: { savoir: 0.06, equipe: 0.03, ventes: 0.04 }, cost: 11000, mats: { pierre: 120, mobilier: 60, verre: 40 }, jobs: { i: 4 }, use: { courant: 8 }, upkeep: [26, 20] },
  // Ville 1.0. `auto` : bâti par les habitants, jamais par le joueur. `team` : équipe que le joueur règle de zéro à dix.
  boutique: { cat: 'ville', auto: true, shop: true, cost: 0, jobs: { o: 2 }, use: { courant: 1 }, upkeep: [0, 0] },
  regie: { size: 2, cat: 'ville', from: 2, unique: true, team: 10, cost: 700, mats: { bois: 20, beton: 10 }, jobs: { o: 10 }, use: { eau: 3 }, upkeep: [2, 12] },
  ...CIVIL,
  ...MONUMENTS, ...EXPOS, ...OBJECTS,
};
export const CATS = ['ville', 'vivres', 'services', 'energie', 'extraction', 'industrie', 'artisanat', 'savoir', 'transport', 'monuments', 'expos', 'objets'];
export const SIZE = 2; // parcelle ordinaire de 2 × 2 cases ; `size` dans une fiche en demande une plus grande
export const BASE_STORE = 50; // place pour chaque matière avant le premier entrepôt
/** Ce qu'il faut pour agrandir une maison à la taille 2, 3 ou 4. La taille règle le nombre d'habitants, le métier règle qui y vit. */
export const WOOD_MATS = { 2: { mobilier: 4, bois: 8 }, 3: { mobilier: 8, bois: 16 }, 4: { mobilier: 12, bois: 24, verre: 4 } }; // maisons en bois, une fois la recherche faite
export const homeMats = (S, n) => (S.techs.includes('bois_maisons') ? WOOD_MATS : HOME_MATS)[n];
export const HOME_MATS = { 2: { mobilier: 4, beton: 5 }, 3: { mobilier: 8, beton: 10 }, 4: { mobilier: 12, beton: 15, acier: 8 } };
/** Rendement d'un bâtiment selon le sol, du plus pauvre au plus riche. `min` : en dessous, le sol ne donne rien. */
export const FERTILE = { min: 0.3, low: 0.7, high: 1.3 };
// Dix niveaux : la production monte plus vite que l'équipe et les charges, agrandir vaut donc mieux que multiplier.
/** Place d'un entrepôt, d'un dépôt ou d'une cuve selon le niveau. Elle suit les besoins du chantier : un entrepôt moyen garde
 *  1 600 par produit au niveau 5 et 5 200 au niveau 10, assez pour la plus grosse livraison d'une étape. */
const STORE_OUT = [1, 2, 3.5, 5.5, 8, 11, 14, 18, 22, 26];
export const storeOut = (l = 1) => STORE_OUT[Math.min(l, STORE_OUT.length) - 1];
export const LEVEL = { out: (l) => 1 + 0.25 * (l - 1), jobs: (l) => 1 + 0.125 * (l - 1), upkeep: (l) => 1 + 0.175 * (l - 1) };
export const MAX_LEVEL = 10;
export const LEVEL_CAP = [3, 5, 8, 10]; // niveau permis selon la recherche de la branche (aucune, I, II, III)
/** Prix d'un niveau de directeur, et ancien prix de tous les bâtiments avant la 0.6.6. Le nouveau est dans levels.js. */
export const levelPrice = (base, next) => Math.round((base * 0.42 * 1.5 ** (next - 2)) / 5) * 5;
export function levelMats(next) {
  if (next < 3) return {}; if (next <= 5) return { pierre: 8 * (next - 2), beton: 6 * (next - 2) };
  if (next <= 8) return { acier: 8 * (next - 4), outils: 6 * (next - 5) };
  return { pieces: 10 * (next - 8), electronique: 12 * (next - 8) };
}
/** L'allure d'un bâtiment change aux niveaux 3, 6 et 10. */
export const lookOf = (l) => (l >= 10 ? 3 : l >= 6 ? 2 : l >= 3 ? 1 : 0);
export const SCRAP = 0.5; // part récupérée à la démolition

export const PEOPLE = {
  work: 0.5, // part des habitants qui travaille
  // Impôt : chaque bien ou service reçu rapporte, en crédits par habitant et par minute au taux normal. Un métier paie aussi pour ceux d'avant.
  give: [{ repas: 0.8, eau: 0.5, commerce: 0.2 }, { courant: 0.3, mobilier: 0.4 }, { vetements: 0.7, sante: 0.5 }, { electronique: 1, savoirs: 0.6 }],
  meals: 0.1, // repas par habitant et par minute
  furniture: 0.02, // meubles, dès les techniciens
  clothes: 0.05, // vêtements, dès les ingénieurs
  devices: 0.04, // électronique, pour les scientifiques
};

// Ce que chaque métier demande en plus du précédent.
export const WANTS = [['repas', 'eau'], ['courant', 'mobilier'], ['vetements', 'sante'], ['electronique', 'savoirs']];
export const NEEDS = { ok: 0.9, low: 0.7, bad: 0.5, back: 0.8, regressAfter: 300, regressNext: 180, restoreEvery: 30, smooth: 45 };

// stay : part des habitants qui restent quoi qu'il arrive ; leave : secondes pour partir quand repas ou eau manquent.
export const MODES = {
  detente: { flee: 0.04, wait: 480, cost: 0.8, yield: 1.15, regress: 1.6, stay: 0.8, leave: 120, start: 900, redress: 320 },
  normal: { flee: 0.06, wait: 300, cost: 1, yield: 1, regress: 1, stay: 0.6, leave: 90, start: 650, redress: 260 },
  expert: { flee: 0.08, wait: 180, cost: 1.2, yield: 1, regress: 0.5, stay: 0.2, leave: 75, start: 480, redress: 260 },
};

/** Impôts, en pour cent. `base` : taux neutre ; `stop` : plus personne ne s'installe ; `drag`/`push` : effet par point sur les usines. */
export const TAX = { base: 10, max: 20, stop: 16, flee: 15, drag: 0.04, push: 0.01, warn: 12 };
/** Taux de départ : un par métier, et un pour les entreprises (e). */
export const newTax = (h = TAX.base, e = TAX.base) => ({ o: h, t: h, i: h, s: h, e });
/** Impôt des entreprises selon la qualité du produit : brut, transformé, avancé, de pointe. */
export const QUALITY = [0.5, 1, 1.5, 2, 2];
/** Départ des habitants. `idle` + `share` : chômeurs tolérés ; `floor` : habitants qui restent toujours ; `time` : secondes pour partir. */
export const LEAVE = { idle: 20, share: 0.25, floor: 40, time: 120 };
/** Navires : chacun vend une marchandise au loin, plus cher qu'au comptoir. */
export const SHIP = { from: 3, max: 6, cost: 1500, more: 1.6, load: 6, gain: 1.3, upkeep: 25 };
export const BUY_RATE = 12; // achat automatique, par minute et par marchandise
/** Marchand de passage : arrivée, durée d'escale, prix par rapport au comptoir. */
export const MERCHANT = { from: 1, every: [540, 900], stay: 300, sell: 1.5, buy: 0.85 };
export const MONEY = { advanceStep: 250, advanceCap: 500, repay: 0.2, redressTime: 90, broke: 900, redressBelow: 60, redressNet: 25 };

// Départ sur un terrain vague : de l'argent, aucune matière. Les premiers habitants apportent leurs repas pour `time` secondes.
export const EMPTY = { credits: 260 };
export const CAMP = { people: 40, time: 900 };

// Avant la première étape, il n'y a pas de chantier : ITER attend une ville de `pop` habitants, le joueur achète le terrain,
// puis lance quatre travaux. Chacun se paie, puis reçoit ses matériaux. `S.prep` : rang en cours, absent quand le chantier est ouvert.
/** Déplacer ITER après le premier terrassement : argent et matériaux, de plus en plus chers à mesure que le chantier avance. `from` : étapes finies. */
export const SITE_MOVES = [
  { from: 0, cost: 3000, mats: { pierre: 60, bois: 30 } },
  { from: 3, cost: 8000, mats: { beton: 80, acier: 40 } },
  { from: 5, cost: 20000, mats: { beton: 150, acier: 100 } },
  { from: 8, cost: 40000, mats: { beton: 200, acier: 150, poutre: 50 } },
];
export const PREP = [
  { id: 'achat', pop: 100, cost: 1500, need: {} },
  { id: 'degager', cost: 150, need: { pierre: 20 } },
  { id: 'acces', cost: 200, need: { pierre: 40 } },
  { id: 'base', cost: 300, need: { bois: 30, mobilier: 8 } },
  { id: 'grue', cost: 500, need: { pierre: 30, bois: 30 } },
];

// Les douze étapes. Les nombres de pièces sont ceux du vrai ITER : 9 secteurs, 18 bobines, 440 écrans, 54 cassettes…
export const STAGES = [
  { id: 'terrain', need: { pierre: 40 }, credits: 200, pr: 4 },
  { id: 'excavation', need: { pierre: 50, bois: 20 }, credits: 300, pr: 6 },
  { id: 'fondations', need: { beton: 40 }, service: 'eau', credits: 450, pr: 8 },
  { id: 'structure', need: { acier: 20, poutre: 12 }, credits: 900, pr: 20 },
  { id: 'hall', need: { beton: 400, acier: 260, poutre: 60 }, credits: 2500, pr: 30 },
  { id: 'cryostat', need: { paroi: 54, beton: 600 }, credits: 5000, pr: 50 },
  { id: 'module', need: { secteur: 1, bobine: 2, ecran: 48 }, credits: 6000, pr: 70 },
  { id: 'anneau', need: { secteur: 8, bobine: 16, ecran: 392 }, credits: 15000, pr: 120 },
  { id: 'solenoide', need: { solenoide: 6, conducteur: 900, pieces: 350, niobium: 300 }, add: ['niobium'], credits: 12000, pr: 140 },
  { id: 'equipements', need: { diverteur: 54, alim: 32, electronique: 1200, tungstene: 250, helium: 100 }, add: ['tungstene', 'helium'], credits: 16000, pr: 160 },
  { id: 'fermeture', need: { acier: 3500, poutre: 900, pieces: 700 }, credits: 20000, pr: 200 },
  { id: 'tokamak', need: { electronique: 1600, outils: 1200, conducteur: 800, deuterium: 300, tritium: 120, helium: 150, lithium: 200 }, add: ['helium', 'lithium'], service: 'courant', cond: 's', credits: 50000, pr: 500 },
];
const plain = new Map(); // étapes modifiées par la partie, calculées une seule fois
/** Étape telle que la partie la vit : celle qui était en cours à l'arrivée des nouvelles matières (0.6.7) garde son ancienne liste. */
export function stageAt(S, i = S.stage) {
  const st = STAGES[i]; if (!st) return st; const old = st.add && S.skip === i; const way = S.plan?.[st.id]; if (!old && !way) return st;
  const k = `${i}${old ? '-' : ''}${way || ''}`; if (!plain.has(k)) { const cut = (way && WAYS[st.id]?.[way]?.mats) || {}; plain.set(k, { ...st, need: Object.fromEntries(Object.entries(st.need).filter(([r]) => !old || !st.add.includes(r)).map(([r, q]) => [r, Math.round(q * (cut[r] || 1))])) }); } return plain.get(k);
}
/** Deux façons de bâtir chaque étape. `mats` : facteur sur une matière, `perk` : tant que l'étape dure, `keep` : ensuite, pour toujours.
 *  Les pièces des pays partenaires ne changent jamais de nombre. La première étape n'a pas de choix : elle sert à apprendre. */
export const WAYS = {
  excavation: { a: { perk: { chantier: 0.3, joie: -5 }, keep: { extraction: 0.02 } }, b: { mats: { bois: 0.6 }, perk: { chantier: -0.1, joie: 4 }, keep: { savoir: 0.03 } } },
  fondations: { a: { mats: { beton: 1.2 }, perk: { chantier: 0.25 }, keep: { usure: -0.03 } }, b: { mats: { beton: 0.8 }, perk: { chantier: -0.1 }, keep: { charges: 0.01 } } },
  structure: { a: { mats: { poutre: 1.25 }, perk: { chantier: 0.3 }, keep: { usines: 0.01 } }, b: { mats: { acier: 0.75 }, perk: { conso: 0.05 }, keep: { conso: 0.02 } } },
  hall: { a: { mats: { acier: 0.8 }, perk: { chantier: 0.15 }, keep: { ventes: 0.02 } }, b: { mats: { beton: 0.8 }, perk: { joie: 4 }, keep: { courant: 0.02 } } },
  cryostat: { a: { mats: { beton: 1.15 }, perk: { chantier: 0.35, joie: -4 }, keep: { usines: 0.02 } }, b: { mats: { beton: 0.75 }, perk: { usure: 0.1 }, keep: { usure: -0.04 } } },
  module: { a: { perk: { chantier: 0.3, conso: -0.06 }, keep: { savoir: 0.04 } }, b: { perk: { savoir: 0.15, chantier: -0.05 }, keep: { equipe: 0.01 } } },
  anneau: { a: { perk: { chantier: 0.3, joie: -6 }, keep: { usines: 0.02 } }, b: { perk: { joie: 5, savoir: 0.1 }, keep: { joie: 1 } } },
  solenoide: { a: { mats: { conducteur: 1.15 }, perk: { chantier: 0.35 }, keep: { courant: 0.03 } }, b: { mats: { conducteur: 0.8, pieces: 0.85 }, perk: { conso: -0.05 }, keep: { conso: 0.02 } } },
  equipements: { a: { mats: { tungstene: 0.7 }, perk: { usure: 0.1 }, keep: { extraction: 0.03 } }, b: { mats: { electronique: 0.8 }, perk: { chantier: -0.05 }, keep: { savoir: 0.05 } } },
  fermeture: { a: { mats: { poutre: 0.8 }, perk: { chantier: 0.25, air: -0.05 }, keep: { ventes: 0.03 } }, b: { mats: { acier: 0.8 }, perk: { equipe: -0.03 }, keep: { charges: 0.02 } } },
  tokamak: { a: { mats: { outils: 0.75 }, perk: { chantier: 0.3, conso: -0.06 }, keep: { ventes: 0.03 } }, b: { mats: { electronique: 0.85 }, perk: { savoir: 0.15 }, keep: { savoir: 0.05 } } },
};
export const SCIENTISTS = 30; // équipe demandée pour le premier plasma
export const SITE_RATE = 40; // unités par minute que le chantier peut recevoir

const anyClass = (n) => (S) => S.buildings.some((b) => b.type === 'residence' && b.lvl >= n);
// Chaque condition garde ce qu'elle attend (`stage` ou `types`), pour que la page de recherche l'écrive.
const built = (...types) => Object.assign((S) => types.some((t) => S.buildings.some((b) => b.type === t)), { types }); const later = (stage) => Object.assign((S) => S.stage >= stage, { stage });
// `min` : durée d'étude en minutes. `after` : ce qu'il faut avoir trouvé avant. `x` : voie que celle-ci ferme. `risk` : chance de réussir. `at` : colonne dans l'arbre.
export const TECHS = {
  ind1: { branch: 'industrie', at: 0, pr: 10, min: 1, if: later(1) },
  ind2: { branch: 'industrie', at: 0, pr: 60, min: 3, after: 'ind1', if: later(4) },
  ind3: { branch: 'industrie', at: 0, pr: 700, min: 9, after: 'ind2', if: later(7) },
  aut1: { branch: 'industrie', at: 1, pr: 10, min: 1, if: (S) => S.buildings.some((b) => BUILDINGS[b.type].cat === 'industrie') },
  aut2: { branch: 'industrie', at: 1, pr: 60, min: 3, after: 'aut1', if: built('acierie') },
  robots: { branch: 'industrie', at: 1, pr: 260, min: 6, after: 'aut2', x: 'compagnons', if: later(5), perk: { equipe: 0.15, usure: 0.25 } },
  compagnons: { branch: 'industrie', at: 2, pr: 260, min: 6, after: 'aut2', x: 'robots', if: later(5), perk: { usines: 0.08, joie: 4 } },
  aut3: { branch: 'industrie', at: 1, pr: 600, min: 9, after: 'aut2', if: later(6) },
  filon: { branch: 'industrie', at: 2, pr: 240, min: 5, after: 'ind2', if: later(5) },
  beton2: { branch: 'batiment', at: 0, pr: 110, min: 4, after: 'bat1', if: later(4) },
  alliages: { branch: 'industrie', at: 0, pr: 420, min: 7, after: 'ind2', risk: 0.55, if: later(6), perk: { usines: 0.07, chantier: 0.05 } },
  en1: { branch: 'energie', at: 1, pr: 25, min: 2, if: later(2), perk: { conso: 0.05 } },
  en2: { branch: 'energie', at: 0, pr: 120, min: 4, after: 'en1', if: later(4), perk: { courant: 0.06 } },
  en3: { branch: 'energie', at: 2, pr: 120, min: 4, after: 'en1', if: later(4), perk: { conso: 0.06 } },
  turbines: { branch: 'energie', at: 0, pr: 380, min: 7, after: 'en2', x: 'sobriete', if: later(6), perk: { courant: 0.12, air: -0.08 } },
  sobriete: { branch: 'energie', at: 2, pr: 380, min: 7, after: 'en3', x: 'turbines', if: later(6), perk: { conso: 0.12, joie: -2 } },
  toits_sol: { branch: 'energie', at: 1, pr: 160, min: 4, after: 'en1', if: later(4) },
  chaleur_terre: { branch: 'energie', at: 0, pr: 260, min: 6, after: 'en2', if: later(5) },
  large: { branch: 'energie', at: 2, pr: 260, min: 6, after: 'en3', if: Object.assign((S) => S.stage >= 6 && mapOf(S.seed) === 'ile', { stage: 6, map: 'ile' }) },
  supra: { branch: 'energie', at: 1, pr: 800, min: 10, after: ['en2', 'en3'], risk: 0.4, if: later(8), perk: { courant: 0.1, conso: 0.06 } },
  env1: { branch: 'environnement', at: 1, pr: 10, min: 1, if: (S) => S.buildings.some((b) => BUILDINGS[b.type].serv?.courant) },
  env2: { branch: 'environnement', at: 1, pr: 60, min: 3, after: 'env1', if: built('pompe') },
  env3: { branch: 'environnement', at: 1, pr: 600, min: 9, after: 'env2', if: later(6) },
  filtres: { branch: 'environnement', at: 0, pr: 90, min: 4, after: 'env1', if: later(3), perk: { air: 0.15 } },
  tri2: { branch: 'environnement', at: 2, pr: 90, min: 4, after: 'env1', if: built('tri'), perk: { dechets: 0.15 } },
  foret2: { branch: 'environnement', at: 0, pr: 320, min: 6, after: 'filtres', if: later(5), perk: { joie: 5, air: 0.1 } },
  eau_cycle: { branch: 'environnement', at: 1, pr: 130, min: 4, after: 'env2', if: later(4) },
  recyclage: { branch: 'environnement', at: 2, pr: 150, min: 4, after: 'tri2', if: later(4) },
  pluie: { branch: 'environnement', at: 2, pr: 320, min: 6, after: 'tri2', risk: 0.75, if: later(5), perk: { eau: 0.15 } },
  hab1: { branch: 'habitants', at: 1, pr: 20, min: 2, if: later(2), perk: { joie: 3 } },
  hab2: { branch: 'habitants', at: 0, pr: 90, min: 4, after: 'hab1', if: later(3), perk: { table: -0.08 } },
  hab3: { branch: 'habitants', at: 2, pr: 90, min: 4, after: 'hab1', if: later(4), perk: { foyers: 0.05 } },
  familles: { branch: 'habitants', at: 0, pr: 340, min: 7, after: 'hab2', x: 'affaires', if: later(5), perk: { joie: 9 } },
  affaires: { branch: 'habitants', at: 2, pr: 340, min: 7, after: 'hab3', x: 'familles', if: later(5), perk: { foyers: 0.12, joie: -2 } },
  hab4: { branch: 'habitants', at: 1, pr: 650, min: 9, after: ['hab2', 'hab3'], if: later(7), perk: { foyers: 0.05, joie: 4 } },
  sci1: { branch: 'sciences', at: 1, pr: 10, min: 1, if: anyClass(2) },
  sci2: { branch: 'sciences', at: 1, pr: 120, min: 4, after: 'sci1', if: anyClass(3) },
  sci3: { branch: 'sciences', at: 1, pr: 700, min: 9, after: 'sci2', if: anyClass(4) },
  methode: { branch: 'sciences', at: 0, pr: 50, min: 3, after: 'sci1', if: later(3), perk: { etude: 0.2 } },
  quantique1: { branch: 'sciences', at: 2, pr: 450, min: 8, after: 'sci2', risk: 0.7, if: later(6) },
  meteo: { branch: 'sciences', at: 2, pr: 260, min: 6, after: 'sci2', if: later(5) },
  ouverte: { branch: 'sciences', at: 0, pr: 420, min: 7, after: 'methode', if: later(6), perk: { savoir: 0.12, joie: 2 } },
  com1: { branch: 'commerce', at: 1, pr: 30, min: 2, if: later(2), perk: { ventes: 0.04 } },
  com2: { branch: 'commerce', at: 0, pr: 110, min: 4, after: 'com1', if: later(3), perk: { ventes: 0.05 } },
  com3: { branch: 'commerce', at: 2, pr: 110, min: 4, after: 'com1', if: later(4), perk: { charges: 0.05 } },
  luxe: { branch: 'commerce', at: 0, pr: 360, min: 7, after: 'com2', x: 'volume', if: later(6), perk: { ventes: 0.12 } },
  volume: { branch: 'commerce', at: 2, pr: 360, min: 7, after: 'com3', x: 'luxe', if: later(6), perk: { usines: 0.05, extraction: 0.08 } },
  // Quatre arbres de la 0.7
  tr1: { branch: 'transports', at: 1, pr: 40, min: 2, if: later(3), perk: { trajets: 0.15 } },
  tr2: { branch: 'transports', at: 0, pr: 120, min: 4, after: 'tr1', if: later(4), perk: { usines: 0.03, extraction: 0.03 } },
  tr3: { branch: 'transports', at: 2, pr: 120, min: 4, after: 'tr1', if: later(4), perk: { ventes: 0.05 } },
  deux_contrats: { branch: 'transports', at: 1, pr: 200, min: 5, after: 'tr1', if: later(5) },
  tr_elec: { branch: 'transports', at: 0, pr: 340, min: 7, after: 'tr2', x: 'tr_vite', if: later(6), perk: { air: 0.15, joie: 3 } },
  tr_vite: { branch: 'transports', at: 2, pr: 340, min: 7, after: 'tr3', x: 'tr_elec', if: later(6), perk: { chantier: 0.08, ventes: 0.05 } },
  tr4: { branch: 'transports', at: 1, pr: 620, min: 9, after: 'deux_contrats', if: later(7), perk: { trajets: 0.25, foyers: 0.04 } },
  cu1: { branch: 'culture', at: 1, pr: 30, min: 2, if: later(3), perk: { joie: 3 } },
  cu2: { branch: 'culture', at: 0, pr: 110, min: 4, after: 'cu1', if: built('musee'), perk: { savoir: 0.06 } },
  cu3: { branch: 'culture', at: 2, pr: 110, min: 4, after: 'cu1', if: later(4), perk: { foyers: 0.04 } },
  festival: { branch: 'culture', at: 2, pr: 320, min: 6, after: 'cu3', x: 'patrimoine', if: later(6), perk: { joie: 8, conso: -0.02 } },
  patrimoine: { branch: 'culture', at: 0, pr: 320, min: 6, after: 'cu2', x: 'festival', if: later(6), perk: { foyers: 0.08, savoir: 0.05 } },
  cu4: { branch: 'culture', at: 1, pr: 560, min: 8, after: ['cu2', 'cu3'], if: later(7), perk: { foyers: 0.05, ventes: 0.05 } },
  sa1: { branch: 'sante', at: 1, pr: 40, min: 2, if: built('clinique'), perk: { soins: 0.15 } },
  sa2: { branch: 'sante', at: 0, pr: 120, min: 4, after: 'sa1', if: later(5), perk: { joie: 4 } },
  biotechno: { branch: 'sante', at: 2, pr: 260, min: 6, after: 'sa1', risk: 0.75, if: later(6) },
  sa3: { branch: 'sante', at: 0, pr: 330, min: 6, after: 'sa2', if: later(6), perk: { equipe: 0.05 } },
  sa4: { branch: 'sante', at: 2, pr: 520, min: 8, after: 'biotechno', if: later(7), perk: { soins: 0.25, foyers: 0.04 } },
  bat1: { branch: 'batiment', at: 1, pr: 30, min: 2, if: later(2), perk: { chantier: 0.04 } },
  bois_maisons: { branch: 'batiment', at: 2, pr: 110, min: 4, after: 'bat1', if: later(4), perk: { joie: 4, air: 0.05 } },
  toits_verts: { branch: 'batiment', at: 1, pr: 240, min: 5, after: 'bois_maisons', if: later(5), perk: { air: 0.1, conso: 0.04 } },
  bat3: { branch: 'batiment', at: 0, pr: 340, min: 7, after: 'beton2', x: 'bat4', if: later(6), perk: { chantier: 0.1 } },
  bat4: { branch: 'batiment', at: 2, pr: 340, min: 7, after: 'bois_maisons', x: 'bat3', if: later(6), perk: { foyers: 0.06, joie: 3 } },
};
// Programmes sans fin : chaque palier ajoute `gain`, et coûte plus cher que le précédent.
export const PROGRAMS = { extraction: 0.03, usines: 0.03, foyers: 0.02, savoir: 0.04 };
export const programPrice = (n) => Math.round(150 * 1.3 ** n); export const PROGRAMS_FROM = 5;
export const BRANCHES = ['industrie', 'energie', 'environnement', 'habitants', 'sciences', 'commerce', 'transports', 'culture', 'sante', 'batiment'];

// Commandes facultatives : jamais de date limite.
export const ORDERS = [
  { res: 'pierre', qty: 40, credits: 170 }, { res: 'mobilier', qty: 20, credits: 460 }, { res: 'repas', qty: 30, credits: 290 },
  { res: 'bois', qty: 40, credits: 210 }, { res: 'beton', qty: 40, credits: 500 }, { res: 'fer', qty: 50, credits: 310 },
  { res: 'vetements', qty: 40, credits: 720 }, { res: 'outils', qty: 30, credits: 1500 }, { res: 'electronique', qty: 30, credits: 2300 }, { res: 'pieces', qty: 15, credits: 2300 }, { res: 'cuivre', qty: 60, credits: 520 },
  { res: 'acier', qty: 25, credits: 800 }, { res: 'poutre', qty: 8, credits: 880 },
];
export const ORDER_RATE = 20;

/** Branche de recherche qui ouvre les niveaux d'un bâtiment. */
export const branchOf = (type) => { const c = BUILDINGS[type].cat; return c === 'services' || c === 'energie' || c === 'vivres' ? 'env' : c === 'savoir' || c === 'ville' ? 'sci' : 'ind'; };

// Pays partenaires. `from` : étapes finies avant de pouvoir signer. `lines` : pièces fabriquées. `trait` : particularités du
// territoire quand on le dirige soi-même (coefficients), sinon un directeur s'occupe de tout.
export const LANDS = {
  inde: { from: 5, fee: 1500, lines: ['paroi'], trait: { eau: 0.75 }, best: 'jobs' },
  russie: { from: 5, fee: 2500, lines: ['conducteur'], trait: { froid: 1.6 }, best: 'extraction' },
  coree: { from: 6, fee: 4000, lines: ['secteur', 'ecran'], trait: { entretien: 1.3 }, best: 'usines' },
  japon: { from: 6, fee: 4000, lines: ['bobine'], trait: { zone: 1.6 }, best: 'usines' },
  usa: { from: 7, fee: 7000, lines: ['solenoide'], trait: { fixe: 1.4 }, best: 'foyers' },
  chine: { from: 8, fee: 9000, lines: ['alim'], trait: { courant: 1.25 }, best: 'jobs' },
  allemagne: { from: 8, fee: 9000, lines: ['diverteur'], trait: { equipe: 1.2 }, best: 'services' },
};
export const LAND_KEYS = Object.keys(LANDS);
// Recettes des pièces, par minute au niveau 1 du directeur. L'usine bâtie sur place va deux fois plus vite.
export const PARTS = {
  paroi: { in: { acier: 4, pieces: 1 }, out: 0.28 }, conducteur: { in: { cuivre: 4, alliage: 3 }, out: 2 }, secteur: { in: { acier: 4, pieces: 1.2 }, out: 0.04 }, ecran: { in: { acier: 2, electronique: 1 }, out: 1.7 },
  bobine: { in: { conducteur: 1.6, acier: 2 }, out: 0.08 }, solenoide: { in: { conducteur: 1.8, pieces: 1 }, out: 0.032 }, alim: { in: { electronique: 1.5, cuivre: 2 }, out: 0.18 }, diverteur: { in: { outils: 1.5, electronique: 1.2 }, out: 0.28 },
};
const twice = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v * 2]));
for (const land of LAND_KEYS) for (const r of LANDS[land].lines) {
  const p = PARTS[r]; p.land = land;
  BUILDINGS[`p_${r}`] = { cat: 'pays', partner: land, fixed: true, in: p.in, out: { [r]: p.out }, cost: LANDS[land].fee, jobs: {}, upkeep: [20, 60] };
  BUILDINGS[`u_${r}`] = { cat: 'pays', land, size: 3, poll: 0.35, smoke: 3, in: twice(p.in), out: { [r]: p.out * 2 }, cost: 1500, mats: { beton: 30, acier: 20 }, jobs: { t: 8 }, use: { entretien: 5, courant: 14, eau: 4, dechets: 4 }, upkeep: [20, 60] };
}
for (const k of NATION_KEYS) { const d = NATIONS[k]; BUILDINGS[`x_${k}`] = { cat: 'pays', land: k, nation: true, size: 3, poll: 0.25, smoke: 2, in: d.in, out: { [d.res]: 2 }, cost: 3000, mats: { beton: 40, acier: 30 }, jobs: { t: 8 }, use: { entretien: 5, courant: d.power, eau: d.water || 4, dechets: 3 }, upkeep: [20, 60] }; }
export const LAND_TAX = 0.5; // un pays partenaire garde la moitié de ses recettes
export const DIRECTOR_KEEPS = 0.8; // part de ta cadence que le directeur conserve quand tu lui rends un territoire

// Évènements doux : annoncés `EVENT.notice` secondes avant, jamais destructeurs. Bien préparés, ils rapportent.
export const EVENT = { notice: 300, length: 300, every: [2400, 4200], from: 3 };
export const EVENTS = {
  canicule: { need: 'eau', water: 1.35 }, froid: { need: 'courant', power: 1.6 }, fete: { need: 'repas', meals: 1.5, income: 1.2 }, visite: { need: 'dechets', income: 1 },
  mistral: { clean: true }, marche: { sale: 1.6 }, route: { site: 0.35 },
};

// Défis permanents, par paliers. `v` lit l'état, `n` donne les seuils.
const lvls = (n) => (S) => S.buildings.filter((b) => b.lvl >= n && !BUILDINGS[b.type].homes).length;
export const CHALLENGES = {
  habitants: { v: (S) => S.flow?.pop || 0, n: [80, 200, 400, 800] }, ingenieurs: { v: (S) => S.flow?.hab[2] || 0, n: [15, 60, 150] }, scientifiques: { v: (S) => S.flow?.hab[3] || 0, n: [15, 50, 120] },
  solde: { v: (S) => S.flow?.net || 0, n: [150, 500, 1500, 4000] }, repas: { v: (S) => S.made.repas || 0, n: [300, 3000, 15000] }, beton: { v: (S) => S.made.beton || 0, n: [150, 1000, 5000] }, acier: { v: (S) => S.made.acier || 0, n: [100, 1500, 8000] },
  electronique: { v: (S) => S.made.electronique || 0, n: [50, 500, 2500] }, niveau5: { v: lvls(5), n: [1, 8, 25] }, niveau10: { v: lvls(10), n: [1, 6, 20] }, zones: { v: (S) => S.zones.length, n: [1, 4, 8, 12] },
  commandes: { v: (S) => S.ordersDone, n: [3, 12, 40] }, savoir: { v: (S) => S.techs.length, n: [4, 8, 12] }, prevoyance: { v: (S) => S.held || 0, n: [1, 4, 10] }, pays: { v: (S) => Object.keys(S.partners).length, n: [1, 4, 7] },
};
export const CHALLENGE_PAY = [[400, 8], [1500, 25], [5000, 70], [15000, 150]];
