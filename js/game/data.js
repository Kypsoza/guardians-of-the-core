// Données du jeu (v4, façon Production Chain Tycoon) : les ressources servent de monnaie.
// Chaque bâtiment se pose sur son terrain, se relie à un entrepôt (collé ou par la route),
// produit et consomme par seconde. Chaque niveau double la production ET la consommation.
// Tout l'équilibrage est ici.

export const MAP_N = 36;
export const ZONE = 12; // zones de 12 × 12 cases (3 × 3 zones)

// 23 ressources. tier : rang dans la chaîne (pour trier la barre du haut).
export const RES = {
  bois: { name: 'Bois', img: 'assets/v4/i_bois.svg', color: 0xb9773e, tier: 0 },
  pierre: { name: 'Pierre', img: 'assets/v4/i_pierre.svg', color: 0xa7adb5, tier: 0 },
  planches: { name: 'Planches', img: 'assets/v4/i_planches.svg', color: 0xe7b46a, tier: 1 },
  ble: { name: 'Blé', img: 'assets/v4/i_ble.svg', color: 0xf2c14e, tier: 1 },
  pain: { name: 'Pain', img: 'assets/v4/i_pain.svg', color: 0xe09b45, tier: 2 },
  sable: { name: 'Sable', img: 'assets/v2/i_sable.webp', color: 0xf1c75b, tier: 1 },
  beton: { name: 'Béton', img: 'assets/v2/i_beton.webp', color: 0xc9c4bb, tier: 2 },
  fer: { name: 'Minerai de fer', img: 'assets/v2/i_fer.webp', color: 0xc0582e, tier: 3 },
  charbon: { name: 'Charbon', img: 'assets/v3/i_charbon.svg', color: 0x2e2f36, tier: 3 },
  acier: { name: 'Acier', img: 'assets/v2/i_acier.webp', color: 0xa8b4c4, tier: 4 },
  outils: { name: 'Outils', img: 'assets/v4/i_outils.svg', color: 0x9aa3ad, tier: 5 },
  cuivre: { name: 'Cuivre', img: 'assets/v2/i_cuivre.webp', color: 0xe38b3c, tier: 6 },
  fil: { name: 'Fil de cuivre', img: 'assets/v2/i_fil.webp', color: 0xffb03a, tier: 7 },
  uranium: { name: 'Uranium', img: 'assets/v3/i_uranium.svg', color: 0x7ad13b, tier: 6 },
  combustible: { name: 'Combustible nucléaire', img: 'assets/v4/i_combustible.svg', color: 0x7ad13b, tier: 7 },
  verre: { name: 'Verre', img: 'assets/v4/i_verre.svg', color: 0xbfe9ff, tier: 7 },
  electronique: { name: 'Électronique', img: 'assets/v4/i_electronique.svg', color: 0x2f9e5b, tier: 8 },
  niobium: { name: 'Niobium', img: 'assets/v2/i_niobium.webp', color: 0x8a7ad8, tier: 8 },
  supra: { name: 'Câble supraconducteur', img: 'assets/v4/i_supra.svg', color: 0x5ab0ff, tier: 9 },
  bobine: { name: 'Bobine géante', img: 'assets/v2/i_bobine.webp', color: 0xff7a2f, tier: 10 },
  deuterium: { name: 'Deutérium', img: 'assets/v2/i_deuterium.webp', color: 0x58a6ff, tier: 10 },
  lithium: { name: 'Lithium', img: 'assets/v2/i_lithium.webp', color: 0xd8e0ea, tier: 10 },
  tritium: { name: 'Tritium', img: 'assets/v2/i_tritium.webp', color: 0xff6ad5, tier: 11 },
  regolithe: { name: 'Régolithe', img: 'assets/v5/i_regolithe.svg', color: 0x9b96a0, tier: 12 },
  helium3: { name: 'Hélium-3', img: 'assets/v5/i_helium3.svg', color: 0xc389ff, tier: 13 },
  glace: { name: 'Glace martienne', img: 'assets/v5/i_glace.svg', color: 0xbfe9ff, tier: 12 },
  methane: { name: 'Méthane', img: 'assets/v5/i_methane.svg', color: 0xff8a4a, tier: 13 },
  gemme: { name: 'Gemmes', img: 'assets/v5/i_gemme.svg', color: 0x5ab0ff, tier: 98 },
  argent: { name: 'Argent', img: 'assets/v5/i_argent.svg', color: 0xf2c14e, tier: 99 },
};

// Change : convertir une ressource en gemmes, pour acheter dans la boutique sans que les prix
// n'explosent (plus une ressource est avancée, moins il en faut pour le même lot de gemmes).
// Le taux est fixe, il n'augmente jamais avec les achats ou le temps.
export const GEM_BATCH = 100; // gemmes données à chaque échange
// Un seul échange par ressource toutes les GEM_COOLDOWN secondes, et au plus GEM_HOURLY_CAP gemmes
// obtenues par échange sur une fenêtre glissante d'une heure (empêche de vider un stock immense
// d'un coup contre une pile de gemmes).
export const GEM_COOLDOWN = 300; // 5 min
export const GEM_HOURLY_CAP = 600;
export const GEM_RATE = {
  bois: 100000, pierre: 100000, planches: 50000, ble: 50000, sable: 50000, pain: 50000, beton: 50000,
  fer: 20000, charbon: 20000, acier: 10000, outils: 10000, cuivre: 5000, uranium: 5000,
  fil: 2000, combustible: 2000, verre: 2000, electronique: 2000, niobium: 2000, supra: 1000,
  bobine: 500, deuterium: 500, lithium: 500, tritium: 500, regolithe: 200, glace: 200, helium3: 100, methane: 100,
};

// Terrains. ore : ressource du gisement (les gisements sont infinis).
export const TERRAIN = {
  herbe: { name: 'Prairie' },
  foret: { name: 'Forêt', harvest: 'bois' },
  colline: { name: 'Colline', harvest: 'pierre' },
  sable: { name: 'Banc de sable', harvest: 'sable' },
  eau: { name: 'La Durance' },
  fer: { name: 'Gisement de fer', ore: 'fer' },
  charbon: { name: 'Gisement de charbon', ore: 'charbon' },
  cuivre: { name: 'Gisement de cuivre', ore: 'cuivre' },
  uranium: { name: 'Gisement d’uranium', ore: 'uranium' },
  niobium: { name: 'Gisement de niobium', ore: 'niobium' },
  lithium: { name: 'Gisement de lithium', ore: 'lithium' },
  ville: { name: 'Village' },
};

// kind : gather (récolte, sur son terrain) | factory (usine, n'importe où sur la prairie) |
//        power (centrale) | pylon (poteau électrique) | warehouse (entrepôt) | road
// on : terrain exigé ; river : doit toucher la Durance ; unlock : nombre d'étapes du chantier à finir
// prod / use : par seconde au niveau 1 ; kw : consommation électrique ; power : production électrique
// cost : prix du 1er exemplaire, ×growth pour chaque exemplaire déjà construit
// time : secondes de chantier ; poll : pollution par seconde
export const BUILDINGS = {
  entrepot: { kind: 'warehouse', cat: 'logi', unlock: 0, name: 'Entrepôt', cost: { bois: 20, pierre: 20 }, growth: 1.8, time: 3,
    desc: 'Tout ce qui arrive ici va dans ton stock commun. Les bâtiments doivent le toucher, ou y être reliés par une route.' },
  comptoir: { kind: 'logi', cat: 'logi', unlock: 0, name: 'Comptoir', cost: { bois: 40, pierre: 30 }, growth: 1.6, time: 4,
    desc: 'Vend tes ressources contre de l’argent à un prix qui varie, achète ce qui te manque, et propose parfois un contrat à prix fixe.' },
  labo: { kind: 'logi', cat: 'logi', unlock: 0, name: 'Laboratoire de recherche', cost: { bois: 60, pierre: 60 }, growth: 1.5, time: 5,
    desc: 'Chaque bâtiment doit être découvert ici avant de pouvoir être construit. Paie une recherche d’un coup, puis attends qu’elle aboutisse.' },
  route: { kind: 'road', cat: 'logi', unlock: 0, name: 'Route', size: 1, cost: {}, growth: 1, time: 0,
    desc: 'Gratuite. Relie un bâtiment à un entrepôt et transporte le courant des centrales. Glisse le doigt pour en poser plusieurs. Sur la Durance, elle devient un pont.' },
  port: { kind: 'logi', cat: 'logi', name: 'Port d’expédition', cost: { beton: 3000, acier: 1500 }, growth: 1, time: 8,
    desc: 'Des conteneurs et une grue pour expédier la centrale terminée vers le reste du monde. Il en faut un pour finir la mise en service.' },
  dome: { kind: 'logi', cat: 'logi', name: 'Dôme pressurisé', cost: { acier: 20000, verre: 8000 }, growth: 1.3, time: 14,
    desc: 'Une bulle étanche et pressurisée. Rien d’autre ne peut se construire ici tant qu’un dôme n’est pas posé.' },
  extracteur: { kind: 'gather', cat: 'gather', on: 'herbe', name: 'Extracteur de régolithe', cost: { acier: 8000, outils: 500 }, growth: 1.35, time: 8,
    prod: { regolithe: 0.5 }, kw: 8, desc: 'Racle la poussière lunaire pour en tirer du régolithe.' },
  raffinerie_helium: { kind: 'factory', cat: 'factory', name: 'Raffinerie d’hélium-3', cost: { acier: 30000, electronique: 4000 }, growth: 1.4, time: 12,
    use: { regolithe: 3 }, prod: { helium3: 0.15 }, kw: 40, desc: 'Chauffe le régolithe à très haute température pour en extraire l’hélium-3, rarissime sur Terre.' },
  extracteur_glace: { kind: 'gather', cat: 'gather', on: 'herbe', name: 'Foreuse à glace', cost: { acier: 10000, outils: 800 }, growth: 1.35, time: 9,
    prod: { glace: 0.5 }, kw: 10, desc: 'Fore le sous-sol martien pour en tirer de la glace d’eau.' },
  usine_methane: { kind: 'factory', cat: 'factory', name: 'Usine Sabatier', cost: { acier: 35000, electronique: 5000 }, growth: 1.4, time: 13,
    use: { glace: 3 }, prod: { methane: 0.15 }, kw: 45, desc: 'La réaction de Sabatier transforme l’eau et le CO2 de l’air en méthane : le carburant du vol retour.' },

  reforestation: { kind: 'gather', cat: 'green', unlock: 0, on: 'herbe', name: 'Reboisement', cost: { bois: 15, pierre: 10 }, growth: 1.3, time: 3,
    poll: -0.25, desc: 'Une haie d’arbres plantés qui absorbe un peu de pollution. Gratuit à faire tourner, aucun entretien.' },
  filtre_air: { kind: 'factory', cat: 'green', unlock: 3, name: 'Filtre à particules', cost: { acier: 300, beton: 400 }, growth: 1.4, time: 5,
    kw: 3, poll: -0.8, desc: 'Capte une partie de la pollution des usines alentour. A besoin d’électricité pour tourner.' },
  filtre_avance: { kind: 'factory', cat: 'green', unlock: 8, name: 'Filtre avancé', cost: { acier: 40000, electronique: 2000 }, growth: 1.45, time: 10,
    kw: 20, poll: -2.5, desc: 'Un filtrage industriel bien plus puissant, pour les très grosses installations.' },

  scierie: { kind: 'gather', cat: 'gather', unlock: 0, on: 'foret', name: 'Scierie', cost: { bois: 12 }, growth: 1.35, time: 3,
    prod: { bois: 0.5 }, desc: 'Se pose sur une forêt. Coupe du bois.' },
  carriere: { kind: 'gather', cat: 'gather', unlock: 0, on: 'colline', name: 'Carrière', cost: { bois: 18 }, growth: 1.35, time: 3,
    prod: { pierre: 0.5 }, desc: 'Se pose sur une colline. Taille de la pierre.' },
  menuiserie: { kind: 'factory', cat: 'factory', unlock: 0, name: 'Menuiserie', cost: { bois: 40, pierre: 25 }, growth: 1.4, time: 4,
    use: { bois: 1 }, prod: { planches: 0.5 }, kw: 1, desc: 'Scie le bois en planches. A besoin d’électricité.' },
  moulin: { kind: 'power', cat: 'power', unlock: 0, river: true, name: 'Moulin électrique', cost: { bois: 30, pierre: 20 }, growth: 1.3, time: 4,
    power: 4, desc: 'Une roue sur la Durance fait tourner une dynamo. Doit toucher la rivière, et une route pour envoyer le courant.' },

  ferme: { kind: 'gather', cat: 'gather', unlock: 1, on: 'herbe', name: 'Ferme', cost: { planches: 25, pierre: 15 }, growth: 1.3, time: 4,
    prod: { ble: 0.6 }, desc: 'Cultive du blé sur la prairie.' },
  boulangerie: { kind: 'factory', cat: 'factory', unlock: 1, name: 'Boulangerie', cost: { planches: 40, pierre: 40 }, growth: 1.4, time: 4,
    use: { ble: 1 }, prod: { pain: 0.5 }, kw: 1, desc: 'Fait du pain. Les mines et les usines lourdes en mangent.' },
  sabliere: { kind: 'gather', cat: 'gather', unlock: 1, on: 'sable', name: 'Sablière', cost: { planches: 30, pierre: 20 }, growth: 1.35, time: 3,
    prod: { sable: 0.5 }, desc: 'Se pose sur un banc de sable de la Durance.' },
  cimenterie: { kind: 'factory', cat: 'factory', unlock: 1, river: true, name: 'Cimenterie', cost: { planches: 60, pierre: 60 }, growth: 1.4, time: 5,
    use: { pierre: 1, sable: 1 }, prod: { beton: 0.5 }, kw: 2, poll: 0.1, desc: 'Fait du béton avec de l’eau de la Durance : doit toucher la rivière.' },

  mine_fer: { kind: 'gather', cat: 'gather', unlock: 2, on: 'fer', name: 'Mine de fer', cost: { planches: 150, beton: 60 }, growth: 1.35, time: 5,
    prod: { fer: 0.5 }, use: { pain: 0.05 }, poll: 0.1, desc: 'Se pose sur un gisement de fer. Les mineurs mangent du pain.' },
  mine_charbon: { kind: 'gather', cat: 'gather', unlock: 2, on: 'charbon', name: 'Mine de charbon', cost: { planches: 150, beton: 60 }, growth: 1.35, time: 5,
    prod: { charbon: 0.5 }, use: { pain: 0.05 }, poll: 0.2, desc: 'Se pose sur un gisement de charbon. Les mineurs mangent du pain.' },
  acierie: { kind: 'factory', cat: 'factory', unlock: 2, name: 'Aciérie', cost: { beton: 150, planches: 150 }, growth: 1.4, time: 6,
    use: { fer: 1, charbon: 0.5, pain: 0.05 }, prod: { acier: 0.5 }, kw: 4, poll: 0.5, desc: 'Fond le fer avec du charbon pour faire de l’acier.' },
  centrale_charbon: { kind: 'power', cat: 'power', unlock: 2, name: 'Centrale à charbon', cost: { beton: 200, fer: 80 }, growth: 1.4, time: 6,
    use: { charbon: 0.4 }, power: 25, poll: 1, desc: 'Beaucoup d’électricité, mais elle brûle du charbon et pollue.' },

  atelier: { kind: 'factory', cat: 'factory', unlock: 3, name: 'Atelier', cost: { acier: 80, beton: 150 }, growth: 1.4, time: 6,
    use: { acier: 0.5, planches: 0.5 }, prod: { outils: 0.25 }, kw: 3, desc: 'Fabrique des outils. Les mines modernes en usent.' },
  barrage: { kind: 'power', cat: 'power', unlock: 3, river: true, name: 'Barrage', cost: { beton: 1200, acier: 300 }, growth: 1.6, time: 10,
    power: 80, desc: 'Le barrage sur la Durance : propre et puissant. Doit toucher la rivière.' },

  mine_cuivre: { kind: 'gather', cat: 'gather', unlock: 4, on: 'cuivre', name: 'Mine de cuivre', cost: { acier: 300, beton: 500 }, growth: 1.35, time: 6,
    prod: { cuivre: 0.5 }, use: { pain: 0.1, outils: 0.02 }, kw: 4, poll: 0.2, desc: 'Se pose sur un gisement de cuivre.' },
  silo: { kind: 'logi', cat: 'green', unlock: 3, name: 'Silo blindé', cost: { beton: 2000, acier: 1200 }, growth: 1, time: 10,
    desc: 'Confinement obligatoire avant toute matière radioactive : uranium, combustible, deutérium, tritium. Rien de tout ça ne peut être extrait ou fabriqué sans lui.' },
  mine_uranium: { kind: 'gather', cat: 'gather', unlock: 4, on: 'uranium', name: 'Mine d’uranium', cost: { acier: 500, beton: 800 }, growth: 1.35, time: 6,
    prod: { uranium: 0.2 }, use: { pain: 0.1, outils: 0.04 }, kw: 6, poll: 0.2, desc: 'Se pose sur un gisement d’uranium.' },
  trefilerie: { kind: 'factory', cat: 'factory', unlock: 4, name: 'Tréfilerie', cost: { acier: 400, beton: 600 }, growth: 1.4, time: 6,
    use: { cuivre: 1 }, prod: { fil: 0.5 }, kw: 6, desc: 'Étire le cuivre en fil.' },
  usine_combustible: { kind: 'factory', cat: 'factory', unlock: 4, name: 'Usine de combustible', cost: { acier: 600, beton: 1000 }, growth: 1.4, time: 8,
    use: { uranium: 0.4 }, prod: { combustible: 0.1 }, kw: 10, desc: 'Transforme l’uranium en pastilles de combustible.' },

  centrale_fission: { kind: 'power', cat: 'power', unlock: 5, river: true, name: 'Centrale nucléaire', cost: { acier: 3000, beton: 6000 }, growth: 1.6, time: 12,
    use: { combustible: 0.02 }, power: 400, desc: 'La fission de l’uranium : énormément d’électricité, sans fumée. Refroidie par la Durance.' },
  verrerie: { kind: 'factory', cat: 'factory', unlock: 5, name: 'Verrerie', cost: { acier: 1500, beton: 2000 }, growth: 1.4, time: 8,
    use: { sable: 1, charbon: 0.2 }, prod: { verre: 0.5 }, kw: 10, poll: 0.3, desc: 'Fond le sable en verre.' },

  electronique: { kind: 'factory', cat: 'factory', unlock: 6, name: 'Usine d’électronique', cost: { acier: 5000, verre: 1000 }, growth: 1.45, time: 10,
    use: { fil: 0.5, verre: 0.5 }, prod: { electronique: 0.25 }, kw: 30, desc: 'Fabrique des cartes électroniques.' },
  mine_niobium: { kind: 'gather', cat: 'gather', unlock: 6, on: 'niobium', name: 'Mine de niobium', cost: { acier: 6000, outils: 300 }, growth: 1.35, time: 10,
    prod: { niobium: 0.3 }, use: { pain: 0.2, outils: 0.05 }, kw: 20, poll: 0.2, desc: 'Se pose sur un gisement de niobium.' },
  usine_supra: { kind: 'factory', cat: 'factory', unlock: 6, name: 'Câblerie supraconductrice', cost: { acier: 8000, electronique: 300 }, growth: 1.45, time: 10,
    use: { niobium: 0.5, fil: 0.5 }, prod: { supra: 0.25 }, kw: 40, desc: 'Fabrique le câble niobium-étain des aimants.' },
  bobinage: { kind: 'factory', cat: 'factory', unlock: 7, name: 'Atelier de bobinage', cost: { acier: 20000, electronique: 1000 }, growth: 1.5, time: 12,
    use: { supra: 1, acier: 1 }, prod: { bobine: 0.1 }, kw: 60, desc: 'Enroule les bobines géantes des aimants.' },

  usine_deuterium: { kind: 'gather', cat: 'gather', unlock: 8, river: true, on: 'herbe', name: 'Usine de deutérium', cost: { acier: 60000, electronique: 5000 }, growth: 1.45, time: 12,
    prod: { deuterium: 0.3 }, kw: 120, desc: 'Tire le deutérium de l’eau de la Durance : doit toucher la rivière.' },
  mine_lithium: { kind: 'gather', cat: 'gather', unlock: 8, on: 'lithium', name: 'Mine de lithium', cost: { acier: 50000, outils: 3000 }, growth: 1.35, time: 12,
    prod: { lithium: 0.4 }, use: { pain: 0.3, outils: 0.1 }, kw: 40, poll: 0.2, desc: 'Se pose sur un gisement de lithium.' },
  usine_tritium: { kind: 'factory', cat: 'factory', unlock: 9, name: 'Usine de tritium', cost: { acier: 120000, electronique: 20000 }, growth: 1.5, time: 14,
    use: { lithium: 1, deuterium: 0.2 }, prod: { tritium: 0.1 }, kw: 200, desc: 'Fabrique le tritium à partir du lithium.' },
  centrale_fusion: { kind: 'power', cat: 'power', unlock: 12, name: 'Mini-centrale à fusion', cost: { acier: 500000, bobine: 2000 }, growth: 1.6, time: 20,
    use: { deuterium: 0.05, tritium: 0.05 }, power: 5000, desc: 'Le rêve devenu réel : l’énergie des étoiles, sans pollution.' },

  chantier: { kind: 'project', name: 'Grand chantier', fixed: true, size: 4, desc: 'Le grand projet de l’ère. Paie chaque étape avec tes ressources.' },
};

export const CATS = [
  { id: 'gather', name: 'Récolte' },
  { id: 'factory', name: 'Usines' },
  { id: 'power', name: 'Énergie' },
  { id: 'green', name: 'Environnement' },
  { id: 'logi', name: 'Routes' },
];

export const ERAS = [
  { name: 'L’électricité', years: '1920', icon: '💡' },
  { name: 'L’industrie', years: '1950', icon: '🏭' },
  { name: 'L’atome', years: '1960', icon: '⚛️' },
  { name: 'La recherche', years: '1988', icon: '🔬' },
  { name: 'ITER', years: '2007', icon: '☀️' },
  { name: 'DEMO', years: '2050', icon: '🚀' },
];

// Étapes du grand chantier : payées d'un coup avec le stock, puis construites en quelques secondes.
// Finir une étape débloque de nouveaux bâtiments (unlock) ; la dernière étape d'une ère ouvre la suivante.
export const STAGES = [
  { era: 0, name: 'Poste électrique du village', need: { planches: 60, pierre: 80 }, model: 'poste' },
  { era: 0, name: 'Ligne vers Saint-Paul', need: { beton: 200, planches: 300, pain: 100 }, model: 'poste' },
  { era: 1, name: 'Usine de Cadarache', need: { acier: 200, beton: 600 }, model: 'usine' },
  { era: 1, name: 'Canal de la Durance', need: { acier: 1500, outils: 300, beton: 3000 }, model: 'usine' },
  { era: 2, name: 'Réacteur Rapsodie', need: { acier: 6000, combustible: 150, fil: 1500 }, model: 'rapsodie' },
  { era: 2, name: 'Centre de recherche', need: { fil: 6000, verre: 4000, acier: 15000 }, model: 'rapsodie' },
  { era: 3, name: 'Tore Supra : les aimants', need: { electronique: 1500, supra: 600 }, model: 'toresupra' },
  { era: 3, name: 'Tore Supra : plasma record', need: { bobine: 120, electronique: 4000, acier: 40000 }, model: 'toresupra' },
  { era: 4, name: 'ITER : fondations', need: { beton: 200000, acier: 120000 }, model: 'iter0' },
  { era: 4, name: 'ITER : cryostat', need: { acier: 300000, supra: 10000 }, model: 'iter1' },
  { era: 4, name: 'ITER : aimants', need: { bobine: 2000, supra: 25000 }, model: 'iter2' },
  { era: 4, name: 'ITER : premier plasma', need: { deuterium: 20000, tritium: 5000, bobine: 2000 }, model: 'iter3' },
  { era: 5, name: 'DEMO : enceinte', need: { acier: 1500000, beton: 2000000 }, model: 'demo0' },
  { era: 5, name: 'DEMO : couverture', need: { bobine: 12000, lithium: 150000, tritium: 25000 }, model: 'demo1' },
  { era: 5, name: 'DEMO : électricité sur le réseau', need: { deuterium: 200000, tritium: 80000, electronique: 300000 }, model: 'demo2' },
];
export const STAGE_TIME = 8; // secondes de construction d'une étape payée

// Zones (index = ligne × 3 + colonne). era : ère qui ouvre la zone ; cost : prix d'achat.
export const ZONES = [
  { name: 'Les collines du nord-ouest', era: 2, cost: { acier: 8000, beton: 15000, argent: 2000 } },
  { name: 'Saint-Paul', era: 0, cost: { planches: 120, pierre: 150, argent: 150 } },
  { name: 'Le plateau du nord-est', era: 3, cost: { electronique: 1500, acier: 50000, argent: 6000 } },
  { name: 'La vallée de l’ouest', era: 1, cost: { beton: 400, planches: 600, argent: 500 } },
  { name: 'Cadarache', era: 0, cost: {} },
  { name: 'Les mines de l’est', era: 1, cost: { beton: 500, planches: 1200, argent: 500 } },
  { name: 'Le bois du sud-ouest', era: 3, cost: { electronique: 3000, acier: 80000, argent: 6000 } },
  { name: 'Vinon', era: 2, cost: { acier: 12000, fil: 3000, argent: 2000 } },
  { name: 'La plaine d’Aix', era: 4, cost: { supra: 5000, acier: 400000, argent: 20000 } },
];
export const START_ZONE = 4;

export const UPGRADE_GROWTH = 2.2; // prix d'un niveau : prix de base × 2,2^niveau

// Plafond de niveau par bâtiment : sans lui, un seul exemplaire poussé à fond suffit à tout
// produire (chaque niveau double la prod). Pour forcer à occuper plusieurs zones de la carte :
// - mines sur gisement rare (fer/charbon/cuivre/uranium/niobium/lithium) : plafond bas (6), la carte
//   n'a de toute façon la place que pour 3 à 5 mines par minerai, autant répartir la montée en charge.
// - récolte sur terrain abondant (bois/pierre/sable/blé/régolithe/glace) : plafond un peu plus haut (12).
// - usines, centrales et autres : plafond intermédiaire (10).
// - entrepôt, dôme, port, silo, environnement (reboisement/filtres) : pas de plafond (cas particuliers
//   gérés ailleurs : l'entrepôt doit suivre le stockage de fin de jeu, le reboisement est déjà amorti).
const ORE_MINES = ['mine_fer', 'mine_charbon', 'mine_cuivre', 'mine_uranium', 'mine_niobium', 'mine_lithium'];
const NO_CAP = ['entrepot', 'dome', 'port', 'silo', 'route', 'chantier'];
export function capCategory(type) {
  const d = BUILDINGS[type];
  if (!d || NO_CAP.includes(type) || d.cat === 'green') return null;
  if (ORE_MINES.includes(type)) return 'mine';
  if (d.kind === 'gather') return 'harvest';
  return 'factory';
}
const BASE_CAP = { mine: 6, harvest: 12, factory: 10 };
export function baseLevelCap(type) {
  const cat = capCategory(type);
  return cat ? BASE_CAP[cat] : Infinity;
}
// Le plafond ci-dessus force à occuper plusieurs zones, mais finit par bloquer un joueur qui a déjà
// tout occupé (plus de gisement libre). 2 recherches par catégorie au labo relèvent le plafond sans
// le supprimer (le choix de forcer la carte reste, juste repoussé plus loin pour la fin de partie).
export const CAP_NAMES = { mine: 'Extraction minière', harvest: 'Récolte intensive', factory: 'Production industrielle' };
export const CAP_TIERS = {
  mine: [
    { add: 3, labLvl: 2, cost: { outils: 500 }, time: 220 },
    { add: 4, labLvl: 4, cost: { electronique: 400 }, time: 280 },
  ],
  harvest: [
    { add: 4, labLvl: 2, cost: { outils: 400 }, time: 220 },
    { add: 5, labLvl: 4, cost: { electronique: 350 }, time: 280 },
  ],
  factory: [
    { add: 3, labLvl: 3, cost: { electronique: 400 }, time: 240 },
    { add: 4, labLvl: 5, cost: { supra: 150 }, time: 300 },
  ],
};

// Coûts de construction progressifs : à partir du niveau MONEY_START_LEVEL, chaque amélioration
// demande en plus une ressource plus avancée (choisie logiquement : la première ressource, dans
// l'ordre des tiers, au-dessus de ce que le bâtiment coûte déjà, qu'il ne produit ni ne consomme
// déjà) et de l'argent, gagné au comptoir. Avant ce niveau, rien ne change (comme avant).
export const MONEY_START_LEVEL = 5;
const TIER_CHAIN = Object.keys(RES).filter((r) => r !== 'gemme' && r !== 'argent').sort((a, b) => RES[a].tier - RES[b].tier);
export function upgradeSecondary(type) {
  const d = BUILDINGS[type];
  const base = Object.keys(d.cost || {});
  const skip = new Set([...base, ...Object.keys(d.prod || {}), ...Object.keys(d.use || {})]);
  const maxTier = Math.max(0, ...base.map((r) => RES[r].tier));
  return TIER_CHAIN.find((r) => RES[r].tier > maxTier && !skip.has(r)) || null;
}
// lvl = niveau qu'on est en train de payer (celui qu'on va atteindre).
export function upgradeExtra(type, lvl) {
  if (lvl < MONEY_START_LEVEL) return {};
  const d = BUILDINGS[type];
  const over = lvl - MONEY_START_LEVEL;
  const extra = {};
  const sec = upgradeSecondary(type);
  if (sec) {
    const totalBase = Object.values(d.cost || {}).reduce((a, n) => a + n, 0) || 10;
    extra[sec] = Math.ceil(Math.max(5, totalBase * 0.08) * UPGRADE_GROWTH ** over);
  }
  extra.argent = Math.ceil(30 * 2 ** (d.unlock || 0) * UPGRADE_GROWTH ** over);
  return extra;
}

// Pannes : un bâtiment tombe en panne au hasard de temps en temps, et doit être réparé avec une
// ressource qu'il ne produit ET n'utilise PAS lui-même (sinon le réparer reviendrait à piocher
// dans son propre stock), prise dans une famille d'outils/matières adaptée à son niveau technique.
export const BREAKDOWN_MIN_GAP = 150; // secondes mini entre deux pannes
export const BREAKDOWN_MAX_GAP = 300; // secondes maxi entre deux pannes
export function repairResource(type) {
  const d = BUILDINGS[type];
  const skip = new Set([...Object.keys(d.prod || {}), ...Object.keys(d.use || {})]);
  const maxTier = Math.max(0, ...Object.keys(d.cost || {}).map((r) => RES[r].tier));
  const pool = maxTier >= 8 ? ['supra', 'electronique', 'outils', 'planches'] : maxTier >= 5 ? ['electronique', 'outils', 'planches', 'pierre'] : ['outils', 'planches', 'pierre', 'bois'];
  return pool.find((r) => !skip.has(r)) || 'planches';
}

// Labo de recherche : remplace le déblocage par étapes du chantier. Chaque bâtiment (sauf les
// quelques-uns fournis dès le départ) doit être recherché avant de pouvoir être construit, payé
// d'un coup puis en attente comme une étape de chantier. Les prérequis se déduisent tout seuls de
// la chaîne de production (il faut avoir découvert ce qui fabrique les ressources que ce bâtiment
// coûte ou consomme), donc ça couvre Cadarache, les 7 pays, la Lune et Mars sans table à la main.
export const FREE_RESEARCH = new Set(['entrepot', 'route', 'labo', 'scierie', 'carriere', 'moulin', 'comptoir', 'chantier']);
export function techList() {
  return Object.keys(BUILDINGS).filter((t) => !FREE_RESEARCH.has(t));
}
export function techPrereqs(type) {
  const d = BUILDINGS[type];
  const res = new Set([...Object.keys(d.cost || {}), ...Object.keys(d.use || {})]);
  const prereqs = new Set();
  for (const r of res) {
    for (const [t2, d2] of Object.entries(BUILDINGS)) {
      if (t2 === type || FREE_RESEARCH.has(t2)) continue;
      if (d2.prod?.[r]) prereqs.add(t2);
    }
  }
  return [...prereqs];
}
export function researchCost(type) {
  const d = BUILDINGS[type];
  const cost = {};
  for (const [r, n] of Object.entries(d.cost || {})) cost[r] = Math.ceil(n * 2);
  return cost;
}
export function researchTime(type) {
  const d = BUILDINGS[type];
  const tiers = [...Object.keys(d.cost || {}), ...Object.keys(d.use || {})].map((r) => RES[r].tier);
  const maxTier = Math.max(0, ...tiers);
  return Math.min(300, Math.round(Math.max(30, (d.time || 4) * 6) + maxTier * 20)); // 30 s à 5 min max
}
// Les recherches les plus avancées exigent un labo d'un certain niveau (pas juste construit).
export function researchLabLevel(type) {
  const d = BUILDINGS[type];
  const tiers = [...Object.keys(d.cost || {}), ...Object.keys(d.use || {})].map((r) => RES[r].tier);
  const maxTier = Math.max(0, ...tiers);
  return 1 + Math.floor(maxTier / 3);
}

// Routes à paliers : un vrai avantage global de production (logistique plus rapide), pas juste
// cosmétique, débloqué au labo (une seule chaîne, pas liée à un bâtiment précis).
export const ROAD_TIERS = [
  { id: 'chemin', name: 'Chemin de terre', mult: 1 },
  { id: 'route', name: 'Route asphaltée', cost: { beton: 2000, acier: 500 }, time: 180, mult: 1.08,
    desc: 'Un vrai revêtement sur tout le réseau : la logistique est plus rapide, +8 % de production partout.' },
  { id: 'autoroute', name: 'Autoroute automatisée', cost: { acier: 30000, electronique: 3000 }, time: 300, mult: 1.15,
    desc: 'Camions autonomes et flux optimisé sur tout le réseau : encore +15 % de production partout.' },
];

// Comptoir : prix de base par ressource (plus une ressource est avancée, plus elle vaut cher à
// l'unité), et dynamique de marché (une vente fait baisser son prix, un achat le fait monter,
// il revient tout seul vers son prix de base avec le temps si on arrête d'y toucher).
export function priceBase(res) {
  const t = Math.min(RES[res].tier, 13);
  return Math.round(2 * 1.5 ** t);
}
export const MARKET_RECOVER_TIME = 90; // secondes pour revenir à mi-chemin du prix de base
export const MARKET_OFFER_DURATION = 90; // secondes pendant lesquelles une offre de contrat reste valable
export const MARKET_CONTRACT_DURATION = 90; // durée du contrat une fois accepté

// Capacité de stockage : chaque entrepôt construit ajoute sa propre capacité (par ressource,
// toutes les ressources pareil), qui s'additionne entre plusieurs entrepôts. Beaucoup de niveaux
// sont nécessaires pour suivre les besoins de fin de jeu (jusqu'à plusieurs millions).
export const STORAGE_BASE = 900;
export const STORAGE_GROWTH = 2.2;

// Matières dangereuses : un silo blindé est obligatoire avant d'en extraire ou d'en fabriquer.
// Règle de Bastien : une matière dangereuse sur Terre le reste si on la réutilise ailleurs, et une
// matière propre à un seul endroit (Lune ou Mars, nulle part ailleurs) y est dangereuse par nature.
// Donc sur Terre : les matières nucléaires. Sur la Lune : le régolithe et l'hélium-3 (n'existent
// qu'là-bas). Sur Mars : la glace et le méthane (n'existent qu'là-bas, le méthane est inflammable).
export const RADIOACTIVE = ['uranium', 'combustible', 'deuterium', 'tritium'];
export const DANGEROUS = ['uranium', 'combustible', 'deuterium', 'tritium', 'regolithe', 'helium3', 'glace', 'methane'];
export const NUCLEAR_GATE = ['mine_uranium', 'usine_combustible', 'centrale_fission', 'usine_deuterium', 'usine_tritium', 'centrale_fusion'];
export const DANGER_GATE = [...NUCLEAR_GATE, 'extracteur', 'raffinerie_helium', 'extracteur_glace', 'usine_methane'];
export const BONUS_STEP = 0.05; // amélioration bonus : +5 % par niveau, sans consommation en plus
export const OFFLINE_MAX = 8 * 3600;
export const HARVEST = 1; // récolte à la main : +1 par toucher
export const START_STOCK = { bois: 30, pierre: 10 };
// Nettoyer un obstacle (rocher, buisson, souche) : prix selon l'ère de la zone.
export const CLEAR_COST = [{ bois: 8 }, { planches: 30 }, { beton: 120 }, { acier: 600 }, { acier: 4000 }, { acier: 20000 }];
// Ce que rapporte un obstacle nettoyé (selon l'ère de sa zone) : un rocher donne de la pierre,
// un buisson ou une souche du bois.
export const CLEAR_GIFT = [20, 80, 300, 1200, 6000, 25000];
// Pont : une route posée sur la Durance.
export const BRIDGE_COST = { planches: 25, pierre: 25 };

// Pollution : jauge douce. Au-delà du seuil, toute la production baisse un peu (jusqu'à −25 %).
export const POLL_FREE = 3;
export const POLL_MAX_MALUS = 0.25;
export const POLL_SPAN = 30;

// Bonus ponctuels, sans pub.
export const BONUSES = [
  { id: 'coffre', name: 'Un coffre flotte sur la Durance', icon: '🎁', desc: 'Touche-le pour l’ouvrir.' },
  { id: 'livraison', name: 'Livraison surprise', icon: '🚚', desc: 'Un camion de matériaux t’attend à l’entrepôt.' },
  { id: 'visite', name: 'Visite du ministre', icon: '🎩', desc: 'Tout le monde s’applique : production ×2 pendant 3 min.', boost: 2, duration: 180 },
];

// Boutique : des avantages payés en gemmes (jamais d'argent réel), à prix fixe qui n'augmente
// jamais, pour éviter l'écart qui rendait les achats suivants hors de portée.
export const SHOP_ITEMS = [
  { id: 'boost_prod', icon: '⚡', name: 'Boost de production', desc: 'Production ×2 pendant 10 minutes.', kind: 'boost', mins: 10, gems: 150 },
  { id: 'boost_speed', icon: '🏗️', name: 'Chantiers en vitesse', desc: 'Tout ce qui est en construction avance 2× plus vite pendant 10 minutes.', kind: 'buildboost', mins: 10, gems: 150 },
  { id: 'boost_build', icon: '🚀', name: 'Avance d’un coup', desc: 'Fait avancer tous les chantiers en cours de 10 minutes d’un coup.', kind: 'skip', mins: 10, gems: 200 },
  { id: 'prod_hour', icon: '⏩', name: '+1h de production', desc: 'Livre d’un coup ce que tes usines produiraient en 1 heure (toutes les ressources).', kind: 'gift', mins: 60, gems: 300 },
  { id: 'stage_materiaux', icon: '📦', name: 'Livraison de matériaux', desc: 'Reçois tout de suite 20 % de ce qu’il manque pour l’étape en cours.', kind: 'stage_gift', mins: 0, gems: 250 },
];

// Sites du monde après DEMO : une nouvelle carte par pays, avec sa contrainte.
export const SITES = {
  cadarache: { name: 'Cadarache', flag: '🇫🇷', ground: 0x58cc32, flagColor: 0x0055a4, x: 42, y: 44 },
  japon: { name: 'Japon', flag: '🇯🇵', ground: 0x6bcf5a, x: 86, y: 38, constraint: 'Peu de place : beaucoup de collines et d’obstacles.', mods: { crowded: true }, flagColor: 0xbc002d },
  inde: { name: 'Inde', flag: '🇮🇳', ground: 0x9ccf4a, x: 70, y: 50, constraint: 'Mousson : les fermes produisent double.', mods: { monsoon: true }, flagColor: 0xff9933 },
  usa: { name: 'États-Unis', flag: '🇺🇸', ground: 0xe3c27a, x: 22, y: 38, constraint: 'Désert : pas de rivière, donc ni moulin, ni barrage.', mods: { noRiver: true }, flagColor: 0x3c3b6e },
  chine: { name: 'Chine', flag: '🇨🇳', ground: 0x8fc94e, x: 78, y: 40, constraint: 'Air pur exigé : la pollution pèse deux fois plus.', mods: { cleanAir: true }, flagColor: 0xde2910 },
  russie: { name: 'Russie', flag: '🇷🇺', ground: 0xe8f0f6, x: 66, y: 22, constraint: 'Grand froid : les bâtiments consomment 30 % d’électricité en plus.', mods: { cold: true }, flagColor: 0x0039a6 },
  coree: { name: 'Corée du Sud', flag: '🇰🇷', ground: 0x7fd36a, x: 83, y: 40, constraint: 'Record KSTAR : le plasma demande 2 × plus de deutérium.', mods: { kstar: true }, flagColor: 0x003478 },
  europe: { name: 'Allemagne', flag: '🇩🇪', ground: 0x62c84a, x: 51, y: 28, constraint: 'Stellarator : 2 × plus de bobines, mais toute la production +20 %.', mods: { stellarator: true }, flagColor: 0xdd0000 },
};
export const WORLD_ORDER = ['japon', 'inde', 'usa', 'chine', 'russie', 'coree', 'europe'];
export const PRESTIGE_BONUS = 0.15; // +15 % de production par centrale terminée

// Phase 4 : la Lune, une fois le réseau mondial en service. Mode à part, gravité réduite,
// dôme obligatoire avant tout le reste, régolithe + hélium-3 comme ressources signature.
export const SITES_LUNE = {
  lune: { name: 'Lune', flag: '🌕', ground: 0xb7b2bb, flagColor: 0xe8e8ec, constraint: 'Gravité réduite : la construction va 25 % plus vite. Il faut d’abord un dôme pressurisé.', mods: { lowGrav: true, noRiver: true, noAir: true } },
};
Object.assign(SITES, SITES_LUNE);
export const MOON_PREP_COST = 4000; // crédits de réseau pour préparer le départ vers la Lune

// Base lunaire : 3 étapes (dôme, extraction, raffinerie + export de l'hélium-3).
export function moonStages() {
  return [
    { era: 4, name: 'Lune : dôme principal', need: { acier: 20000, verre: 8000 }, model: 'moon0' },
    { era: 4, name: 'Lune : extraction du régolithe', need: { regolithe: 15000, acier: 15000 }, model: 'moon1' },
    { era: 4, name: 'Lune : raffinerie d’hélium-3', need: { helium3: 4000, acier: 30000 }, model: 'moon2' },
  ];
}

// Phase 5 : Mars, une fois la base lunaire achevée. Même mode à part que la Lune (dôme obligatoire),
// mais glace d'eau + méthane (réaction de Sabatier) comme ressources signature du vol retour.
export const SITES_MARS = {
  mars: { name: 'Mars', flag: '🔴', ground: 0xc1572d, flagColor: 0xffd9c2, constraint: 'Le sable rouge s’infiltre partout. Il faut d’abord un dôme pressurisé.', mods: { lowGrav: true, noRiver: true, noAir: true } },
};
Object.assign(SITES, SITES_MARS);
export const MARS_PREP_COST = 10000; // crédits de réseau pour préparer le départ vers Mars

// Base martienne : 3 étapes (dôme, extraction de glace, usine de méthane pour le vol retour).
export function marsStages() {
  return [
    { era: 4, name: 'Mars : dôme principal', need: { acier: 30000, verre: 12000 }, model: 'mars0' },
    { era: 4, name: 'Mars : extraction de glace', need: { glace: 20000, acier: 25000 }, model: 'mars1' },
    { era: 4, name: 'Mars : usine Sabatier', need: { methane: 6000, acier: 45000 }, model: 'mars2' },
  ];
}

// Centrale d'un pays : 3 étapes. On y arrive avec les technologies de l'ère « La recherche ».
export function plantStages(site) {
  const m = SITES[site]?.mods || {};
  const deut = m.kstar ? 2 : 1; const bob = m.stellarator ? 2 : 1;
  const nm = SITES[site].name;
  return [
    { era: 4, name: `${nm} : fondations`, need: { beton: 200000, acier: 120000 }, model: 'iter0' },
    { era: 4, name: `${nm} : aimants`, need: { bobine: 2000 * bob, supra: 20000 }, model: 'iter2' },
    { era: 4, name: `${nm} : mise en service`, need: { deuterium: 30000 * deut, tritium: 8000, bobine: 2000 * bob }, model: 'iter3' },
  ];
}
