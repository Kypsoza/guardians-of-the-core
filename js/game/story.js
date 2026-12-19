// Histoire : le vrai chantier d'ITER à Cadarache, raconté par une petite équipe fictive.
// Personnages, portraits (SVG dessinés en code) et chapitres liés aux étapes du tokamak.

const face = ({ skin, hair, hat, glasses, bg, beard }) => `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="32" r="31" fill="${bg}" stroke="#3a2a1a" stroke-width="2"/>
  <path d="M10 64c2-14 11-20 22-20s20 6 22 20z" fill="${hat ? '#ff8a2f' : '#4a8cff'}" stroke="#3a2a1a" stroke-width="2"/>
  <circle cx="32" cy="30" r="15" fill="${skin}" stroke="#3a2a1a" stroke-width="2"/>
  ${hair ? `<path d="${hair}" fill="#5a3a22" stroke="#3a2a1a" stroke-width="2"/>` : ''}
  ${hat ? '<path d="M15 27c0-10 8-16 17-16s17 6 17 16z" fill="#ffd23a" stroke="#3a2a1a" stroke-width="2"/><rect x="12" y="25" width="40" height="5" rx="2.5" fill="#ffd23a" stroke="#3a2a1a" stroke-width="2"/>' : ''}
  ${beard ? '<path d="M20 34c2 9 7 12 12 12s10-3 12-12c-4 3-8 4-12 4s-8-1-12-4z" fill="#8a8a8a" stroke="#3a2a1a" stroke-width="1.5"/>' : ''}
  <circle cx="26" cy="31" r="2.2" fill="#3a2a1a"/><circle cx="38" cy="31" r="2.2" fill="#3a2a1a"/>
  ${glasses ? '<circle cx="26" cy="31" r="5" fill="none" stroke="#3a2a1a" stroke-width="2"/><circle cx="38" cy="31" r="5" fill="none" stroke="#3a2a1a" stroke-width="2"/><path d="M31 31h2" stroke="#3a2a1a" stroke-width="2"/>' : ''}
  <path d="M27 38q5 4 10 0" fill="none" stroke="#3a2a1a" stroke-width="2" stroke-linecap="round"/>
  <circle cx="22" cy="36" r="2.5" fill="#ff9aa8" opacity=".7"/><circle cx="42" cy="36" r="2.5" fill="#ff9aa8" opacity=".7"/>
</svg>`;

export const CAST = {
  camille: { name: 'Camille', role: 'Ingénieure en chef', img: 'assets/sprites/mascotte-0.png' },
  marcel: { name: 'Marcel', role: 'Chef de chantier', svg: face({ skin: '#f2c29b', hat: true, beard: true, bg: '#ffe7a8' }) },
  ines: { name: 'Inès', role: 'Physicienne des plasmas', svg: face({ skin: '#c98e62', hair: 'M17 30c-2-12 6-19 15-19s17 7 15 19c-3-6-9-9-15-9s-12 3-15 9z', glasses: true, bg: '#e2d8ff' }) },
};

// Représentants des 7 membres d'ITER (ils passent les contrats).
export const PARTNER_CAST = {
  'Union européenne': { name: 'Mme Lindqvist', flag: '🇪🇺' },
  Chine: { name: 'M. Zhao', flag: '🇨🇳' },
  Inde: { name: 'Mme Iyer', flag: '🇮🇳' },
  Japon: { name: 'M. Tanaka', flag: '🇯🇵' },
  'Corée du Sud': { name: 'Mme Park', flag: '🇰🇷' },
  Russie: { name: 'M. Volkov', flag: '🇷🇺' },
  'États-Unis': { name: 'Mme Carter', flag: '🇺🇸' },
};

export function avatarHtml(id, cls = '') {
  const c = CAST[id];
  if (!c) return '';
  return `<span class="avatar ${cls}">${c.img ? `<img src="${c.img}" alt="" />` : c.svg}</span>`;
}
export function partnerHtml(partner) {
  const p = PARTNER_CAST[partner];
  return p ? `<span class="avatar flag">${p.flag}</span>` : '';
}

// Histoire courte : quelques répliques au début de chaque ère, et une à chaque étape finie.
// Humour léger, mais les faits cités sont vrais (Cadarache, Rapsodie, Tore Supra, ITER).
export const ERA_STORY = [
  { title: 'Ère 1 · L’électricité', lines: [
    ['camille', 'Bienvenue à Cadarache ! Avant ITER, il y a eu un village au bord de la Durance. On commence par lui apporter l’électricité.'],
    ['marcel', 'Ici, pas d’argent : on paie avec ce qu’on produit. Du bois, de la pierre, et tout ce que tu fabriqueras avec.'],
  ] },
  { title: 'Ère 2 · L’industrie', lines: [
    ['marcel', 'Le village tourne. Place aux usines : charbon, acier, et un vrai barrage sur la Durance.'],
    ['ines', 'Attention à la fumée des centrales à charbon. Trop de pollution, et tout le monde ralentit.'],
  ] },
  { title: 'Ère 3 · L’atome', lines: [
    ['ines', 'En 1959, le CEA s’installe à Cadarache. Son réacteur Rapsodie démarre en 1967.'],
    ['camille', 'La fission de l’uranium donne énormément d’énergie. Il nous faudra aussi du cuivre pour les fils.'],
  ] },
  { title: 'Ère 4 · La recherche', lines: [
    ['ines', 'En 1988, Tore Supra s’allume ici : un tokamak aux aimants supraconducteurs. Le premier du genre !'],
    ['camille', 'Il nous faut de l’électronique et du câble supraconducteur. Les chaînes vont s’allonger !'],
  ] },
  { title: 'Ère 5 · ITER', lines: [
    ['camille', 'Le grand jour : 35 pays choisissent Cadarache pour construire ITER, le plus grand tokamak du monde.'],
    ['marcel', 'Il pèsera 23 000 tonnes. Autant que trois tours Eiffel. Bon courage aux chariots.'],
  ] },
  { title: 'Ère 6 · DEMO', lines: [
    ['ines', 'ITER prouve que la fusion marche. DEMO doit maintenant envoyer de l’électricité sur le réseau.'],
  ] },
];
export const STAGE_LINES = [
  ['camille', 'Le poste électrique est branché : la première ampoule du village s’allume !'],
  ['marcel', 'La ligne file vers Saint-Paul. Les voisins nous adorent.'],
  ['marcel', 'L’usine de Cadarache sort ses premières poutres d’acier.'],
  ['camille', 'Le canal de la Durance est creusé. EDF l’a vraiment fait, dans les années 1950 à 1960.'],
  ['ines', 'Rapsodie diverge ! C’était le premier réacteur à neutrons rapides de France.'],
  ['ines', 'Le centre de recherche ouvre ses portes. Café gratuit pour les physiciens.'],
  ['ines', 'Les aimants de Tore Supra sont refroidis à −271 °C. Plus froid que l’espace.'],
  ['ines', 'Record ! En 2003, Tore Supra a tenu un plasma 6 minutes et demie.'],
  ['marcel', 'Les fondations d’ITER sont coulées : 493 piliers parasismiques. Ça ne bougera pas.'],
  ['ines', 'Le cryostat est fermé. C’est l’Inde qui l’a fabriqué, en morceaux soudés sur place.'],
  ['ines', 'Les bobines géantes sont en place. Chacune pèse 360 tonnes.'],
  ['camille', 'Premier plasma ! 150 millions de degrés, dix fois plus chaud que le cœur du Soleil.'],
  ['marcel', 'L’enceinte de DEMO est montée. Elle est encore plus grande, évidemment.'],
  ['ines', 'La couverture fabrique son propre tritium à partir de lithium. Malin.'],
  ['camille', 'DEMO envoie son électricité sur le réseau. La fusion est une réalité !'],
];
export const SITE_LINES = {
  japon: ['ines', 'Au Japon, le tokamak JT-60SA existe vraiment, à Naka. Gare aux séismes : on vérifie tout.'],
  inde: ['camille', 'En Inde, la mousson remplit les rivières. Les mines pataugent, mais les barrages adorent.'],
  usa: ['marcel', 'Le désert américain : pas une goutte d’eau. Le deutérium sera plus difficile à obtenir.'],
  chine: ['ines', 'La Chine a son tokamak EAST, champion des longues durées. Ici, l’air doit rester pur : pas de charbon.'],
  russie: ['marcel', 'Le mot « tokamak » est russe ! Par contre, il fait −30 °C. Les camions grelottent.'],
  coree: ['ines', 'En Corée, KSTAR bat des records de plasma à 100 millions de degrés. Il faudra du deutérium en masse.'],
  europe: ['ines', 'En Allemagne, Wendelstein 7-X est un stellarator : des bobines tordues dans tous les sens. Il en faut deux fois plus.'],
  lune: ['camille', 'Sur la Lune, il y a de l’hélium-3, un combustible de fusion rêvé. Et les camions sautent très loin.'],
  mars: ['marcel', 'Mars ! Le sable rouge s’infiltre partout. On ferme bien les portes.'],
};

// Fiches « Le savais-tu ? » : une se débloque à chaque étape finie.
export const FACTS = [
  'La fusion assemble des noyaux légers (deutérium et tritium) : c’est ce qui fait briller le Soleil.',
  'Un gramme de combustible de fusion donne autant d’énergie que 8 tonnes de pétrole.',
  'ITER réunit 35 pays : l’Union européenne, la Chine, l’Inde, le Japon, la Corée du Sud, la Russie et les États-Unis.',
  'Le mot « tokamak » vient du russe : chambre toroïdale à bobines magnétiques.',
  'Le plasma d’ITER doit atteindre 150 millions de degrés.',
  'Les aimants d’ITER sont refroidis à −269 °C par de l’hélium liquide.',
  'ITER doit produire 10 fois plus d’énergie qu’il n’en reçoit pour chauffer le plasma.',
  'Le deutérium se trouve dans l’eau de mer : environ 33 grammes par mètre cube.',
  'Le tritium est rare : les réacteurs de fusion le fabriqueront à partir de lithium.',
  'Tore Supra, à Cadarache, a tenu un plasma 6 minutes 30 en 2003. Rebaptisé WEST, il teste aujourd’hui des pièces d’ITER.',
  'Le chantier d’ITER occupe une plateforme de 42 hectares, soit environ 60 terrains de football.',
  'La fusion ne produit pas de déchets à vie longue comme la fission, et la réaction s’arrête toute seule en cas de problème.',
  'Le câble supraconducteur des aimants d’ITER mesure plus de 100 000 km au total.',
  'Le cryostat d’ITER fait près de 30 mètres de haut et de large.',
  'DEMO est le nom du futur réacteur qui doit, après ITER, produire de l’électricité pour le réseau.',
];

// Quiz du jour (une question par jour, 2 étoiles pour une bonne réponse).
export const QUIZ = [
  { q: 'Quelle réaction fait briller le Soleil ?', a: ['La fusion', 'La fission', 'La combustion'], ok: 0 },
  { q: 'Où est construit ITER ?', a: ['À Cadarache', 'À Paris', 'À Genève'], ok: 0 },
  { q: 'Combien de pays participent à ITER ?', a: ['7', '35', '120'], ok: 1 },
  { q: 'Que veut dire « tokamak » ?', a: ['Une chambre toroïdale à bobines', 'Un four solaire', 'Un réacteur à eau'], ok: 0 },
  { q: 'Où trouve-t-on du deutérium ?', a: ['Dans l’eau', 'Dans le charbon', 'Dans le sable'], ok: 0 },
  { q: 'Quelle température vise le plasma d’ITER ?', a: ['1 500 °C', '15 millions °C', '150 millions °C'], ok: 2 },
  { q: 'À quoi servent les aimants d’un tokamak ?', a: ['À confiner le plasma', 'À attirer le fer', 'À faire tourner une roue'], ok: 0 },
  { q: 'Quel tokamak a battu un record de durée à Cadarache ?', a: ['Tore Supra', 'JET', 'Rapsodie'], ok: 0 },
  { q: 'Avec quoi fabrique-t-on le tritium ?', a: ['Du lithium', 'Du cuivre', 'Du sel'], ok: 0 },
  { q: 'Comment s’appellera le réacteur après ITER ?', a: ['DEMO', 'MEGA', 'SOLEIL'], ok: 0 },
];
