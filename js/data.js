// Données de jeu du Confinement I : bâtiments, modificateurs de site, plans, événements,
// arbre de Savoir Résiduel et niveaux de difficulté. Tout l'équilibrage vit ici pour
// pouvoir être réglé sans toucher à la simulation (js/loop.js).

export const GENERATIONS_TOTAL = 12;

export const DIFFICULTIES = {
  facile: { label: 'Facile', demand: 150_000, instab: 0.75, ruinShare: 0.7, modifiers: 1 },
  difficile: { label: 'Difficile', demand: 220_000, instab: 1, ruinShare: 0.5, modifiers: 1 },
  'tres-difficile': { label: 'Très difficile', demand: 320_000, instab: 1.25, ruinShare: 0.35, modifiers: 2 },
};

// unlock(state) -> bool. `collapses` = nombre de générations déjà terminées.
export const BUILDINGS = {
  noyau: {
    name: 'Noyau Toroïdal', sprite: 'noyau', size: 2, unique: true,
    desc: "Source de toute l'Énergie. +25 % par Tour de Refroidissement adjacente.",
  },
  habitat: {
    name: "Module d'Habitat", sprite: 'habitat', cost: 40, time: 3,
    desc: "Loge les ingénieurs : +8 % de production globale, et fait tourner 2 Laboratoires à plein régime.",
    unlockText: 'Génération 1', unlock: () => true,
  },
  anneaux: {
    name: 'Anneaux Magnétiques', sprite: 'anneaux', cost: 60, time: 4,
    desc: "Réduisent l'Instabilité. Effet ×1,5 s'ils touchent le Noyau.",
    unlockText: "Génération 1, après la première poussée d'Instabilité",
    unlock: (s) => s.flags.firstSpike || s.collapses > 0,
  },
  refroidissement: {
    name: 'Tour de Refroidissement', sprite: 'refroidissement', cost: 120, time: 5,
    desc: "Adjacente au Noyau : +25 % d'Énergie. À côté d'Anneaux : bonus « Confinement Stable ».",
    unlockText: 'Génération 2', unlock: (s) => s.generation >= 2,
  },
  labo: {
    name: 'Laboratoire Plasma', sprite: 'labo', cost: 200, time: 6,
    desc: 'Produit du Savoir Résiduel en continu. Besoin de 1 Habitat pour 2 Laboratoires.',
    unlockText: 'Génération 3', unlock: (s) => s.generation >= 3,
  },
  silo: {
    name: 'Silo de Carburant', sprite: 'silo', cost: 260, time: 6,
    desc: "Adjacent au Noyau : +10 % d'Énergie et −20 % d'Instabilité générée par le Noyau.",
    unlockText: 'Génération 4', unlock: (s) => s.generation >= 4,
  },
  serre: {
    name: 'Serre Énergétique', sprite: 'serre', cost: 350, time: 7,
    desc: "Au-delà de 50 % d'Instabilité, en absorbe une partie et la convertit en Énergie.",
    unlockText: 'Génération 5', unlock: (s) => s.generation >= 5,
  },
  memorial: {
    name: 'Mémorial des Fondateurs', sprite: 'memorial', cost: 300, time: 8, unique: true,
    desc: 'Conserve 25 % de Savoir en plus à chaque collapse. Les Ruines adjacentes se réparent 2× plus vite (Lignée Continue).',
    unlockText: 'Après le premier collapse', unlock: (s) => s.collapses >= 1,
  },
  atelier: {
    name: 'Atelier de Recyclage', sprite: 'atelier', cost: 400, time: 8, unique: true,
    desc: 'Les Ruines coûtent 2× moins cher à récupérer et repartent à 75 % au lieu de 50 %.',
    unlockText: 'Après le deuxième collapse', unlock: (s) => s.collapses >= 2,
  },
};

export const BUILD_ORDER = ['habitat', 'anneaux', 'refroidissement', 'labo', 'silo', 'serre', 'memorial', 'atelier'];

// Modificateurs de Site : 1 à 2 tirés au début de chaque génération.
export const MODIFIERS = [
  { id: 'surtension', name: 'Surtension', desc: "+30 % d'Énergie, mais Instabilité +25 %", energy: 1.3, instab: 1.25 },
  { id: 'subventions', name: 'Subventions', desc: 'Constructions −50 %, Habitats deux fois moins efficaces', cost: 0.5, habitat: 0.5 },
  { id: 'aurore', name: 'Aurore calme', desc: 'Instabilité −20 %, Énergie −10 %', instab: 0.8, energy: 0.9 },
  { id: 'penurie', name: 'Pénurie de métaux', desc: 'Constructions +40 %, Énergie +15 %', cost: 1.4, energy: 1.15 },
  { id: 'chantier', name: 'Chantier éclair', desc: 'Minuteurs de construction ×2 plus rapides', buildSpeed: 2 },
  { id: 'champ', name: 'Champ instable', desc: 'Anneaux Magnétiques −30 % d’efficacité, Savoir +30 %', rings: 0.7, savoir: 1.3 },
];

// Pioche de plans à choix : 3 proposés au début de chaque génération, on en garde 1.
export const PLANS = [
  { id: 'noyau-plus', name: 'Bobines supraconductrices', desc: "Noyau +35 % d'Énergie", energy: 1.35 },
  { id: 'anneaux-moins', name: 'Aimants préfabriqués', desc: 'Anneaux Magnétiques −40 % de coût', ringCost: 0.6 },
  { id: 'stabilite', name: 'Protocole de confinement', desc: 'Instabilité −15 %', instab: 0.85 },
  { id: 'chantier', name: 'Équipes de nuit', desc: 'Constructions 2× plus rapides', buildSpeed: 2 },
  { id: 'savoir', name: 'Carnets partagés', desc: 'Savoir Résiduel +40 %', savoir: 1.4 },
  { id: 'capital', name: 'Fonds de démarrage', desc: '+300 Énergie immédiatement', startEnergy: 300 },
  { id: 'ruines', name: 'Inventaire des ruines', desc: 'Ruines récupérées gratuitement', ruinFree: true, needsRuins: true },
];

// Arbre de Savoir Résiduel (intra-Confinement) : acheté sur l'écran de Testament.
export const UPGRADES = [
  { id: 'rendement', name: 'Rendement du Noyau', desc: "+25 % d'Énergie par niveau", base: 8, growth: 1.8, max: 10 },
  { id: 'confinement', name: 'Physique du confinement', desc: "−8 % d'Instabilité par niveau", base: 10, growth: 1.9, max: 8 },
  { id: 'heritage', name: 'Héritage', desc: '+150 Énergie de départ par niveau', base: 6, growth: 1.6, max: 10 },
  { id: 'recyclage', name: 'Mémoire des ruines', desc: '+10 % de Ruines conservées par niveau', base: 12, growth: 2, max: 4 },
];

// Événements aléatoires (aspect rogue-lite). apply(state, choiceIndex) -> texte de résultat.
export const EVENTS = [
  {
    id: 'tempete', title: 'Tempête Magnétique', mood: 1,
    text: "Une tempête solaire frappe le site. Avec au moins 3 Anneaux, elle renforce le champ ; sinon, elle le perturbe.",
    choices: ['Laisser passer'],
    apply: (s, _c, h) => {
      if (h.count('anneaux') >= 3) { s.resources.instabilite = Math.max(0, s.resources.instabilite - 20); return 'Le champ tient bon : Instabilité −20.'; }
      s.resources.instabilite = Math.min(99, s.resources.instabilite + 12); return 'Le champ vacille : Instabilité +12.';
    },
  },
  {
    id: 'percee', title: 'Percée Scientifique Imprévue', mood: 0,
    text: 'Une équipe a trouvé un raccourci de fabrication. Le prochain bâtiment que tu construis sera gratuit.',
    choices: ['Super !'],
    apply: (s) => { s.gen.freeBuild = true; return 'Prochaine construction gratuite.'; },
  },
  {
    id: 'convoi', title: 'Convoi de Secours Inattendu', mood: 1,
    text: "Un convoi propose une grosse réserve d'Énergie. Mais un cadeau pareil attire toujours des ennuis…",
    choices: ['Accepter (+Énergie, Instabilité plus tard)', 'Refuser poliment'],
    apply: (s, c, h) => {
      if (c === 1) return 'Le convoi repart.';
      const gain = Math.round(200 + h.rate() * 40);
      s.resources.energie += gain; s.gen.poisoned = 45;
      return `+${gain} Énergie. Quelque chose se prépare…`;
    },
  },
  {
    id: 'greve', title: 'Grève des Ingénieurs', mood: 2,
    text: 'Le moral est au plus bas et les Laboratoires sont à l’arrêt.',
    choices: ['Céder (−25 % de ton Énergie)', 'Forcer la reprise (Instabilité +15)'],
    available: (s, h) => h.count('labo') > 0,
    apply: (s, c) => {
      if (c === 0) { s.resources.energie *= 0.75; return 'Accord trouvé, tout le monde reprend.'; }
      s.resources.instabilite = Math.min(99, s.resources.instabilite + 15); return 'Reprise forcée, l’ambiance est tendue.';
    },
  },
  {
    id: 'journal', title: 'Journal Retrouvé', mood: 0,
    text: "Dans les décombres, un carnet d'une génération passée : « Ne jamais surcharger avant d'avoir trois anneaux. »",
    choices: ['Le lire attentivement'],
    available: (s) => s.collapses > 0,
    apply: (s) => { s.resources.savoirResiduel += 3 + s.collapses; return `+${3 + s.collapses} Savoir Résiduel.`; },
  },
  {
    id: 'alignement', title: 'Alignement Stellaire', mood: 0,
    text: 'Une rare conjonction cosmique stabilise le plasma pendant 30 secondes.',
    choices: ['Profiter du spectacle'],
    apply: (s) => { s.gen.alignment = 30; return 'Énergie ×2 pendant 30 s.'; },
  },
  {
    id: 'financement', title: 'Choix Cornélien de Financement', mood: 1,
    text: 'Un sponsor offre 3 Savoir Résiduel tout de suite, contre des constructions plus chères jusqu’à la fin de la génération.',
    choices: ['Signer (+3 Savoir, coûts +25 %)', 'Décliner'],
    apply: (s, c) => {
      if (c === 1) return 'Le sponsor s’en va.';
      s.resources.savoirResiduel += 3; s.gen.costMult = (s.gen.costMult || 1) * 1.25; return 'Contrat signé.';
    },
  },
];

export const MASCOT_LINES = {
  calm: ['Tout est nominal, chef !', 'Le plasma ronronne.', 'Belle journée pour la fusion.'],
  worried: ['Ça commence à chauffer…', "Des Anneaux ne feraient pas de mal.", "L'Instabilité grimpe !"],
  panic: ['On va droit au collapse !', 'Dernier Recours ? Maintenant ?', 'Ça va faire une supernova !'],
};
