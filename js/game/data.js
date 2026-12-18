// Données du jeu de production ITER : ressources, bâtiments, recettes, transports,
// jalons du tokamak, partenaires et incidents. Tout l'équilibrage est ici.

export const MAP_N = 20; // carte de 20×20 cases

export const RES = {
  fer: { name: 'Minerai de fer', icon: 'fer', price: 3 },
  cuivre: { name: 'Minerai de cuivre', icon: 'cuivre', price: 4 },
  sable: { name: 'Sable et gravier', icon: 'sable', price: 2 },
  eau: { name: 'Eau', icon: 'eau', price: 1.5 },
  niobium: { name: 'Niobium-étain', icon: 'niobium', price: 10 },
  tungstene: { name: 'Tungstène', icon: 'tungstene', price: 12 },
  lithium: { name: 'Lithium', icon: 'lithium', price: 10 },
  acier: { name: 'Acier', icon: 'acier', price: 10 },
  lingot: { name: 'Lingot de cuivre', icon: 'lingot', price: 12 },
  beton: { name: 'Béton', icon: 'beton', price: 7 },
  fil: { name: 'Fil supraconducteur', icon: 'fil', price: 40 },
  bobine: { name: 'Bobine de champ', icon: 'bobine', price: 300 },
  divertor: { name: 'Module de divertor', icon: 'tungstene', price: 90 },
  deuterium: { name: 'Deutérium', icon: 'deuterium', price: 25 },
  tritium: { name: 'Tritium', icon: 'tritium', price: 60 },
};

// Gisements : ressource récoltée et collecteur compatible.
export const DEPOSITS = {
  fer: { sprite: 'g_fer', collector: 'mine' },
  cuivre: { sprite: 'g_cuivre', collector: 'mine' },
  niobium: { sprite: 'g_niobium', collector: 'mine' },
  tungstene: { sprite: 'g_tungstene', collector: 'mine' },
  sable: { sprite: 'g_sable', collector: 'carriere' },
  lithium: { sprite: 'g_lithium', collector: 'extracteur' },
  eau: { sprite: 't_eau', collector: 'pompe' },
};

// kind : collector | factory | power | storage | hq | tokamak
// stage : jalon du tokamak à atteindre pour débloquer le bâtiment.
export const BUILDINGS = {
  mine: { kind: 'collector', name: 'Mine', sprite: 'c_mine', size: 1, cost: 100, rate: 0.5, stage: 0,
    desc: 'Extrait le minerai du gisement sur lequel elle est posée (fer, cuivre, niobium ou tungstène).' },
  carriere: { kind: 'collector', name: 'Carrière', sprite: 'c_carriere', size: 1, cost: 80, rate: 0.6, stage: 0,
    desc: 'Extrait le sable et le gravier.' },
  pompe: { kind: 'collector', name: 'Station de pompage', sprite: 'c_pompe', size: 1, cost: 80, rate: 0.8, stage: 0,
    desc: "Pompe l'eau de la Durance. Se pose sur l'eau." },
  extracteur: { kind: 'collector', name: 'Extracteur de lithium', sprite: 'c_lithium', size: 1, cost: 600, rate: 0.3, stage: 3,
    desc: 'Extrait le lithium des bassins de saumure.' },
  solaire: { kind: 'power', name: 'Ferme solaire', sprite: 'c_solaire', size: 1, cost: 150, power: 8, stage: 0,
    desc: 'Produit 8 kW par niveau pour alimenter les usines.' },
  acierie: { kind: 'factory', name: 'Aciérie', sprite: 'u_acierie', size: 2, cost: 400, power: 4, stage: 0,
    recipe: { in: { fer: 2 }, out: { acier: 1 }, time: 4 }, desc: '2 minerais de fer → 1 acier.' },
  centrale_beton: { kind: 'factory', name: 'Centrale à béton', sprite: 'u_beton', size: 2, cost: 350, power: 3, stage: 0,
    recipe: { in: { sable: 2, eau: 1 }, out: { beton: 2 }, time: 5 }, desc: '2 sables + 1 eau → 2 bétons.' },
  fonderie: { kind: 'factory', name: 'Fonderie de cuivre', sprite: 'u_fonderie', size: 2, cost: 600, power: 4, stage: 1,
    recipe: { in: { cuivre: 2 }, out: { lingot: 1 }, time: 4 }, desc: '2 minerais de cuivre → 1 lingot.' },
  trefilerie: { kind: 'factory', name: 'Tréfilerie supraconducteur', sprite: 'u_trefilerie', size: 2, cost: 1500, power: 6, stage: 1,
    recipe: { in: { niobium: 1, lingot: 1 }, out: { fil: 1 }, time: 6 }, desc: '1 niobium + 1 lingot de cuivre → 1 fil supraconducteur.' },
  bobinage: { kind: 'factory', name: 'Atelier de bobinage', sprite: 'u_bobinage', size: 2, cost: 2500, power: 8, stage: 1,
    recipe: { in: { fil: 4, acier: 2 }, out: { bobine: 1 }, time: 12 }, desc: '4 fils + 2 aciers → 1 bobine de champ toroïdal.' },
  usine_tungstene: { kind: 'factory', name: 'Usine de divertor', sprite: 'u_tungstene', size: 2, cost: 2500, power: 6, stage: 2,
    recipe: { in: { tungstene: 2, acier: 1 }, out: { divertor: 1 }, time: 8 }, desc: '2 tungstènes + 1 acier → 1 module de divertor.' },
  usine_deuterium: { kind: 'factory', name: 'Séparation isotopique', sprite: 'u_deuterium', size: 2, cost: 3000, power: 8, stage: 2,
    recipe: { in: { eau: 4 }, out: { deuterium: 1 }, time: 6 }, desc: '4 eaux → 1 deutérium.' },
  usine_tritium: { kind: 'factory', name: 'Laboratoire de tritium', sprite: 'u_tritium', size: 2, cost: 4000, power: 10, stage: 3,
    recipe: { in: { lithium: 2 }, out: { tritium: 1 }, time: 8 }, desc: '2 lithiums → 1 tritium.' },
  entrepot: { kind: 'storage', name: 'Entrepôt', sprite: 'u_entrepot', size: 2, cost: 800, stage: 1,
    desc: 'Augmente de 300 la capacité de stockage du Siège pour chaque ressource.' },
  siege: { kind: 'hq', name: 'Siège du projet', sprite: 'u_bureau', size: 2, fixed: true, power: -10,
    desc: 'Stock central, marché et contrats des partenaires. Fournit 10 kW.' },
  tokamak: { kind: 'tokamak', name: 'Tokamak ITER', size: 3, fixed: true,
    desc: 'Livre-lui les composants de chaque étape pour avancer vers le premier plasma.' },
};

export const BUILD_MENU = ['mine', 'carriere', 'pompe', 'solaire', 'acierie', 'centrale_beton', 'fonderie', 'trefilerie',
  'bobinage', 'entrepot', 'usine_tungstene', 'usine_deuterium', 'extracteur', 'usine_tritium'];

// Transports. Véhicules : capacité, vitesse (cases/s). Convoyeurs : débit (objets/s).
export const VEHICLES = [
  { tier: 1, name: 'Chariot élévateur', sprite: 'chariot', cap: 4, speed: 1.4, cost: 0, stage: 0 },
  { tier: 2, name: 'Camionnette', sprite: 'camionnette', cap: 10, speed: 2.4, cost: 300, stage: 1 },
  { tier: 3, name: 'Camion benne', sprite: 'camion', cap: 25, speed: 2.2, cost: 900, stage: 2 },
];
export const EXTRA_VEHICLE_COST = [0, 120, 350, 900];
export const BELTS = [
  { tier: 1, name: 'Convoyeur', sprite: 'b1', rate: 1.2, speed: 1.2, tileCost: 25, stage: 2 },
  { tier: 2, name: 'Convoyeur renforcé', sprite: 'b2', rate: 2.5, speed: 2, tileCost: 60, stage: 2 },
  { tier: 3, name: 'Convoyeur express', sprite: 'b3', rate: 5, speed: 3, tileCost: 150, stage: 3 },
];

// Jalons d'assemblage du tokamak.
export const STAGES = [
  { name: 'Fondations du tokamak', sprite: 'k_1_fosse', need: { beton: 60, acier: 30 }, reward: 1500,
    unlock: 'Fonderie, tréfilerie, bobinage, entrepôt et camionnettes débloqués.' },
  { name: 'Base du cryostat', sprite: 'k_2_cryostat', need: { acier: 150, beton: 100 }, reward: 4000,
    unlock: 'Convoyeurs, camions, usine de divertor et séparation isotopique débloqués.' },
  { name: 'Bobines de champ toroïdal', sprite: 'k_3_bobines', need: { bobine: 12 }, reward: 12000,
    unlock: 'Lithium, tritium et convoyeurs express débloqués.' },
  { name: 'Premier plasma', sprite: 'k_4_complet', need: { divertor: 20, deuterium: 40, tritium: 25 }, reward: 25000,
    unlock: 'ITER fonctionne ! Tu peux lancer le réacteur suivant, DEMO.' },
];
export const TOKAMAK_START_SPRITE = 'k_1_fosse';

// Budget versé en continu par les membres d'ITER (crédits/s), selon le jalon atteint.
export const BUDGET = [2, 4, 7, 12, 20];

export const PARTNERS = ['Union européenne', 'Chine', 'Inde', 'Japon', 'Corée du Sud', 'Russie', 'États-Unis'];

export const ZONE_COSTS = [1000, 2500, 5000, 9000];

// Incidents aléatoires (touche rogue-lite) : effets temporaires.
export const INCIDENTS = [
  { id: 'mistral', name: 'Coup de mistral', desc: 'Les véhicules roulent 2 fois moins vite.', duration: 45, vehicleSpeed: 0.5 },
  { id: 'crue', name: 'Crue de la Durance', desc: "Les stations de pompage sont à l'arrêt.", duration: 40, pumpsOff: true },
  { id: 'panne', name: 'Panne du réseau électrique', desc: 'Puissance disponible réduite de moitié.', duration: 30, power: 0.5 },
  { id: 'inspection', name: 'Inspection de sûreté', desc: 'Les usines tournent à 70 %.', duration: 60, factory: 0.7 },
  { id: 'aubaine', name: 'Coup de pouce d’un partenaire', desc: 'Un partenaire verse une subvention.', duration: 0, credits: true },
  { id: 'heatwave', name: 'Canicule provençale', desc: 'Les fermes solaires produisent 50 % de plus.', duration: 60, solar: 1.5 },
];

export const PRESTIGE_BONUS = 0.15; // +15 % de production et de prix par point de Savoir de fusion
