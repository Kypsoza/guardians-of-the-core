// Données du jeu (v3) : ressources, bâtiments par ère, flotte, ères et étapes du chantier,
// recherche, sites du monde et imprévus. Tout l'équilibrage est ici.

export const MAP_N = 20;

// 10 ressources. price : prix de vente au Siège (crédits).
export const RES = {
  sable: { name: 'Sable', img: 'assets/v2/i_sable.webp', price: 1, color: 0xf1c75b },
  fer: { name: 'Minerai de fer', img: 'assets/v2/i_fer.webp', price: 2, color: 0xc0582e },
  beton: { name: 'Béton', img: 'assets/v2/i_beton.webp', price: 5, color: 0xc9c4bb },
  charbon: { name: 'Charbon', img: 'assets/v3/i_charbon.svg', price: 2, color: 0x2e2f36 },
  acier: { name: 'Acier', img: 'assets/v2/i_acier.webp', price: 9, color: 0xa8b4c4 },
  cuivre: { name: 'Cuivre', img: 'assets/v2/i_cuivre.webp', price: 4, color: 0xe38b3c },
  uranium: { name: 'Uranium', img: 'assets/v3/i_uranium.svg', price: 12, color: 0x7ad13b },
  fil: { name: 'Fil supraconducteur', img: 'assets/v2/i_fil.webp', price: 30, color: 0xffd23a },
  bobine: { name: 'Bobine géante', img: 'assets/v2/i_bobine.webp', price: 260, color: 0xff7a2f },
  deuterium: { name: 'Deutérium', img: 'assets/v2/i_deuterium.webp', price: 40, color: 0x58a6ff },
};

// Paliers : à ces niveaux, la production double (×2 cumulés).
export const MILESTONES = [10, 25, 50, 100, 150, 200, 300, 400, 500];
export const TIER_EVERY = 25; // l'apparence du bâtiment change tous les 25 niveaux

// kind : collector (récolte un gisement) | factory (recette) | power (énergie) | lab (recherche) | housing (ouvriers)
// slot : type d'emplacement accepté (any, river, ou une ressource de gisement)
// era : ère où le bâtiment est débloqué (0 = L'électricité)
// power : production d'énergie (kW, centrales) ; use : consommation (kW, usines)
// fuel : combustible consommé par seconde au niveau 1 par une centrale
export const BUILDINGS = {
  moulin: { kind: 'power', era: 0, slot: 'river', name: 'Moulin électrique', cost: 60, upg: 20, power: 6, use: 0,
    desc: 'Une roue sur la Durance fait tourner une dynamo. L’énergie la plus simple qui soit.' },
  carriere: { kind: 'collector', era: 0, slot: 'sable', res: 'sable', name: 'Carrière', cost: 40, upg: 10, rate: 1.2, use: 1,
    desc: 'Extrait le sable des bords de la Durance.' },
  mine_fer: { kind: 'collector', era: 0, slot: 'fer', res: 'fer', name: 'Mine de fer', cost: 80, upg: 15, rate: 0.9, use: 1.5,
    desc: 'Extrait le minerai de fer.' },
  cimenterie: { kind: 'factory', era: 0, slot: 'any', name: 'Cimenterie', cost: 200, upg: 40, use: 3,
    recipe: { in: { sable: 2 }, out: { beton: 1 }, time: 2.5 }, desc: '2 sables → 1 béton.' },
  cite: { kind: 'housing', era: 0, slot: 'any', name: 'Cité ouvrière', cost: 120, upg: 45, use: 0,
    desc: 'Loge des ouvriers. Chaque niveau en ajoute un.' },

  mine_charbon: { kind: 'collector', era: 1, slot: 'charbon', res: 'charbon', name: 'Mine de charbon', cost: 900, upg: 120, rate: 1, use: 3,
    desc: 'Extrait le charbon. Indispensable pour l’acier.' },
  acierie: { kind: 'factory', era: 1, slot: 'any', name: 'Aciérie', cost: 1500, upg: 200, use: 6,
    recipe: { in: { fer: 2, charbon: 1 }, out: { acier: 1 }, time: 3 }, desc: '2 fers + 1 charbon → 1 acier.' },
  centrale_charbon: { kind: 'power', era: 1, slot: 'any', name: 'Centrale à charbon', cost: 1200, upg: 160, power: 30, use: 0,
    fuel: { charbon: 0.25 }, pollution: 1, desc: 'Beaucoup d’énergie, mais elle brûle du charbon et pollue.' },
  barrage: { kind: 'power', era: 1, slot: 'river', name: 'Barrage', cost: 4000, upg: 500, power: 60, use: 0,
    desc: 'Le barrage de Cadarache sur la Durance : propre, puissant et gratuit à faire tourner.' },

  mine_cuivre: { kind: 'collector', era: 2, slot: 'cuivre', res: 'cuivre', name: 'Mine de cuivre', cost: 9000, upg: 900, rate: 1, use: 8,
    desc: 'Extrait le cuivre, pour les fils électriques.' },
  mine_uranium: { kind: 'collector', era: 2, slot: 'uranium', res: 'uranium', name: 'Mine d’uranium', cost: 15000, upg: 1500, rate: 0.4, use: 12,
    desc: 'Extrait l’uranium, le combustible des réacteurs de fission.' },
  centrale_fission: { kind: 'power', era: 2, slot: 'any', name: 'Centrale nucléaire', cost: 30000, upg: 3000, power: 250, use: 0,
    fuel: { uranium: 0.05 }, desc: 'La fission de l’uranium : énormément d’énergie, sans fumée.' },
  trefilerie: { kind: 'factory', era: 2, slot: 'any', name: 'Tréfilerie', cost: 20000, upg: 2000, use: 20,
    recipe: { in: { cuivre: 2, acier: 1 }, out: { fil: 1 }, time: 4 }, desc: '2 cuivres + 1 acier → 1 fil supraconducteur.' },

  labo: { kind: 'lab', era: 3, slot: 'any', name: 'Laboratoire', cost: 80000, upg: 8000, rate: 0.5, use: 40,
    desc: 'Produit des points de recherche pour découvrir de nouvelles technologies.' },
  bobinage: { kind: 'factory', era: 3, slot: 'any', name: 'Atelier de bobinage', cost: 120000, upg: 12000, use: 60,
    recipe: { in: { fil: 4, acier: 2 }, out: { bobine: 1 }, time: 8 }, desc: '4 fils + 2 aciers → 1 bobine géante.' },

  usine_deuterium: { kind: 'collector', era: 4, slot: 'river', res: 'deuterium', name: 'Usine de deutérium', cost: 600000, upg: 50000, rate: 0.3, use: 150,
    desc: 'Tire le deutérium de l’eau de la Durance. Gourmande en énergie.' },

  // Bâtiments fixes
  siege: { kind: 'hq', name: 'Siège', fixed: true, desc: 'L’entrepôt central : il garde un stock de chaque ressource et vend automatiquement ce qui dépasse.' },
  depot: { kind: 'depot', name: 'Dépôt des véhicules', fixed: true, desc: 'Les véhicules libres attendent ici. On crée les lignes depuis la fiche d’un bâtiment ou l’onglet Transport.' },
  chantier: { kind: 'project', name: 'Grand chantier', fixed: true, size: 4, desc: 'Le grand projet de l’ère en cours. Crée des lignes pour lui livrer ce qu’il demande.' },
};

export const ERAS = [
  { name: 'L’électricité', years: '1920', icon: '💡', zone: 0, music: 0 },
  { name: 'L’industrie', years: '1950', icon: '🏭', zone: 1, music: 1 },
  { name: 'L’atome', years: '1960', icon: '⚛️', zone: 2, music: 2 },
  { name: 'La recherche', years: '1988', icon: '🔬', zone: 3, music: 3 },
  { name: 'ITER', years: '2007', icon: '☀️', zone: 4, music: 4 },
  { name: 'DEMO', years: '2050', icon: '🚀', zone: 4, music: 4 },
];

// Étapes du grand chantier, par ère. Les produits sont livrés directement au chantier.
// model : apparence du chantier au centre de la carte.
export const STAGES = [
  { era: 0, name: 'Poste électrique du village', need: { beton: 20, fer: 20 }, reward: 300, model: 'poste' },
  { era: 0, name: 'Ligne vers Saint-Paul', need: { beton: 120, fer: 120 }, reward: 1500, model: 'poste' },
  { era: 1, name: 'Usine de Cadarache', need: { acier: 80, beton: 200 }, reward: 6000, model: 'usine' },
  { era: 1, name: 'Canal de la Durance', need: { acier: 500, beton: 1000 }, reward: 20000, model: 'usine' },
  { era: 2, name: 'Réacteur Rapsodie', need: { acier: 1500, uranium: 200 }, reward: 60000, model: 'rapsodie' },
  { era: 2, name: 'Centre de recherche', need: { fil: 300, acier: 1500 }, reward: 150000, model: 'rapsodie' },
  { era: 3, name: 'Tore Supra : les aimants', need: { bobine: 20, fil: 800 }, reward: 400000, model: 'toresupra' },
  { era: 3, name: 'Tore Supra : plasma record', need: { bobine: 60, acier: 8000 }, reward: 1000000, model: 'toresupra' },
  { era: 4, name: 'ITER : fondations', need: { beton: 60000, acier: 30000 }, reward: 2500000, model: 'iter0' },
  { era: 4, name: 'ITER : cryostat', need: { acier: 90000, fil: 9000 }, reward: 5000000, model: 'iter1' },
  { era: 4, name: 'ITER : aimants', need: { bobine: 600, fil: 18000 }, reward: 10000000, model: 'iter2' },
  { era: 4, name: 'ITER : premier plasma', need: { deuterium: 4500, bobine: 900 }, reward: 25000000, model: 'iter3' },
  { era: 5, name: 'DEMO : enceinte', need: { acier: 400000, beton: 600000 }, reward: 60000000, model: 'demo0' },
  { era: 5, name: 'DEMO : couverture', need: { bobine: 3000, deuterium: 15000 }, reward: 150000000, model: 'demo1' },
  { era: 5, name: 'DEMO : électricité sur le réseau', need: { deuterium: 40000, fil: 200000 }, reward: 400000000, model: 'demo2' },
];

// Flotte commune. cap : chargement, speed : cases/s, cost : prix du 1er véhicule.
export const FLEET = [
  { id: 'chariot', name: 'Chariot', era: 0, cap: 5, speed: 1.6, cost: 30, model: 'chariot' },
  { id: 'camionnette', name: 'Camionnette', era: 1, cap: 15, speed: 2.4, cost: 1500, model: 'camionnette' },
  { id: 'camion', name: 'Camion', era: 2, cap: 40, speed: 2.4, cost: 25000, model: 'camion' },
  { id: 'semi', name: 'Semi-remorque', era: 4, cap: 150, speed: 2.8, cost: 800000, model: 'semi' },
];
export const FLEET_GROWTH = 1.15; // chaque véhicule de plus coûte 15 % de plus
export const FLEET_LVL_COST = 4; // amélioration du modèle : 4 × prix du véhicule × 1,6^niveau
export const DEPOT_LVL_COST = 200; // amélioration du dépôt (vitesse +10 %)

// Priorités de livraison : le grand chantier d'abord, puis les bâtiments dans l'ordre de construction.
export const DEFAULT_PRIO = ['chantier'];

// Recherche (Laboratoire). cost en points de recherche.
export const TECHS = [
  { id: 'regulation', name: 'Régulateur de trafic', icon: '🚦', desc: 'Les véhicules libres livrent tout seuls, selon tes priorités.', cost: 30 },
  { id: 'moteurs', name: 'Moteurs efficaces', icon: '🚚', desc: 'Véhicules +25 % plus rapides.', cost: 50 },
  { id: 'filtres', name: 'Filtres à fumée', icon: '🌿', desc: 'Pollution des centrales divisée par deux.', cost: 80 },
  { id: 'silos', name: 'Grands silos', icon: '📦', desc: 'Stock du Siège ×2.', cost: 120 },
  { id: 'veille', name: 'Équipe de nuit', icon: '🌙', desc: 'Gains hors ligne jusqu’à 4 h.', cost: 200 },
  { id: 'marche', name: 'Marché européen', icon: '💶', desc: 'Prix de vente +25 %.', cost: 300 },
  { id: 'niobium', name: 'Niobium-étain', icon: '🧲', desc: 'Tréfilerie et bobinage 2 × plus rapides.', cost: 600 },
  { id: 'robots', name: 'Robots de chantier', icon: '🤖', desc: 'Toute la production +50 %.', cost: 1500 },
  { id: 'supra', name: 'Supraconducteurs HTS', icon: '❄️', desc: 'Usines : moitié moins d’énergie.', cost: 4000 },
];

// Sites. cadarache = l'histoire principale ; les autres s'ouvrent après DEMO (carte du monde).
// Chaque centrale du monde a sa contrainte. mods : effets permanents sur ce site.
export const SITES = {
  cadarache: { name: 'Cadarache', flag: '🇫🇷', ground: 0x58cc32, start: 0, stages: [0, STAGES.length] },
  japon: { name: 'Japon', flag: '🇯🇵', ground: 0x6bcf5a, region: 'Asie', x: 86, y: 38,
    constraint: 'Séismes : de temps en temps, un bâtiment s’arrête 20 s.', mods: { quake: true } },
  inde: { name: 'Inde', flag: '🇮🇳', ground: 0x9ccf4a, region: 'Asie', x: 70, y: 50,
    constraint: 'Mousson : les mines ralentissent, mais l’eau donne plus d’énergie.', mods: { monsoon: true } },
  usa: { name: 'États-Unis', flag: '🇺🇸', ground: 0xe3c27a, region: 'Amérique', x: 22, y: 38,
    constraint: 'Désert : pas de rivière, donc ni moulin, ni barrage, ni deutérium facile.', mods: { noRiver: true } },
  chine: { name: 'Chine', flag: '🇨🇳', ground: 0x8fc94e, region: 'Asie', x: 78, y: 40,
    constraint: 'Air pur exigé : centrales à charbon interdites.', mods: { noCoal: true } },
  russie: { name: 'Russie', flag: '🇷🇺', ground: 0xe8f0f6, region: 'Europe', x: 66, y: 22,
    constraint: 'Grand froid : véhicules 30 % plus lents.', mods: { cold: true } },
  coree: { name: 'Corée du Sud', flag: '🇰🇷', ground: 0x7fd36a, region: 'Asie', x: 83, y: 40,
    constraint: 'Record KSTAR : le plasma demande 2 × plus de deutérium, mais les contrats paient double.', mods: { kstar: true } },
  europe: { name: 'Allemagne', flag: '🇩🇪', ground: 0x62c84a, region: 'Europe', x: 51, y: 28,
    constraint: 'Stellarator : 2 × plus de bobines, mais toute la production +20 %.', mods: { stellarator: true } },
  lune: { name: 'La Lune', flag: '🌕', ground: 0xc9cdd6, space: true,
    constraint: 'Pas d’air ni de rivière, mais les véhicules vont 50 % plus vite. On y récolte l’hélium-3.', mods: { noRiver: true, lowG: true } },
  mars: { name: 'Mars', flag: '🔴', ground: 0xd9734a, space: true,
    constraint: 'Tempêtes de poussière : de temps en temps, tout ralentit.', mods: { dust: true, noRiver: true } },
};
export const WORLD_ORDER = ['japon', 'inde', 'usa', 'chine', 'russie', 'coree', 'europe'];
export const SPACE_ORDER = ['lune', 'mars'];

// Centrale d'un pays : 3 étapes, partent de l'ère L'atome (technologies connues).
export function plantStages(site) {
  const m = SITES[site].mods || {};
  const k = SITES[site].space ? 3 : 1;
  const deut = (m.kstar ? 2 : 1) * k;
  const bob = (m.stellarator ? 2 : 1) * k;
  return [
    { era: 4, name: `${SITES[site].name} : fondations`, need: { beton: 30000 * k, acier: 20000 * k }, reward: 3000000 * k, model: 'iter0' },
    { era: 4, name: `${SITES[site].name} : aimants`, need: { bobine: 300 * bob, fil: 10000 * k }, reward: 10000000 * k, model: 'iter2' },
    { era: 4, name: `${SITES[site].name} : mise en service`, need: { deuterium: (m.noRiver ? 800 : 2500) * deut, bobine: 300 * bob }, reward: 30000000 * k, model: 'iter3' },
  ];
}

export const BUDGET = [0.5, 3, 20, 120, 600, 3000]; // subvention (crédits/s) par ère
export const STOCK_BASE = 100;
export const STAFF_MAX = 3; // ouvriers par bâtiment de production
export const SIEGE_WORKERS = 4; // ouvriers logés au Siège au départ // stock du Siège par ressource au départ
export const STOCK_LVL = 1.5; // ×1,5 par niveau du Siège
export const OFFLINE_BASE = 2 * 3600;
export const BUILD_TIME = 5; // secondes de chantier pour un nouveau bâtiment

export const PARTNERS = ['Union européenne', 'Chine', 'Inde', 'Japon', 'Corée du Sud', 'Russie', 'États-Unis'];

// Imprévus légers et amusants.
export const INCIDENTS = [
  { id: 'mistral', name: 'Coup de mistral', icon: '🌬️', desc: 'Les véhicules roulent 2 fois moins vite.', duration: 40, vehicleSpeed: 0.5 },
  { id: 'cigales', name: 'Concert de cigales', icon: '🦗', desc: 'Les ouvriers chantent : production +20 % !', duration: 45, prod: 1.2 },
  { id: 'sangliers', name: 'Sangliers sur la route', icon: '🐗', desc: 'Les véhicules attendent qu’ils passent.', duration: 20, vehicleSpeed: 0.3 },
  { id: 'visite', name: 'Visite d’une classe', icon: '🧒', desc: 'Les élèves offrent des étoiles.', duration: 0, stars: 2 },
  { id: 'subvention', name: 'Coup de pouce d’un partenaire', icon: '🤝', desc: 'Un partenaire verse une subvention.', duration: 0, credits: true },
  { id: 'canicule', name: 'Canicule provençale', icon: '🥵', desc: 'Les usines tournent à 80 %.', duration: 40, factory: 0.8 },
];

export const PRESTIGE_BONUS = 0.15; // +15 % de production et de prix par centrale terminée
