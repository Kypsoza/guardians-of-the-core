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

// Chapitres : un dialogue au début de chaque étape du tokamak, un autre quand elle est finie.
// Les faits cités sont ceux du vrai projet (site de Cadarache, cryostat indien, aimants japonais et européens…).
export const CHAPTERS = [
  {
    title: 'Chapitre 1 · Le terrain vide',
    intro: [
      ['camille', 'Un mot sur le projet : ici, en Provence, 35 pays construisent ensemble ITER. Le but : prouver qu’on peut produire de l’énergie comme le Soleil, par la fusion.'],
      ['marcel', 'Pour l’instant, c’est surtout des cailloux et des cigales. Il faut d’abord couler les fondations : du béton et de l’acier, beaucoup.'],
      ['ines', 'Et ne lésinez pas : le tokamak final pèsera environ 23 000 tonnes, autant que trois tours Eiffel.'],
    ],
    outro: [
      ['marcel', 'Fondations coulées ! Le vrai chantier a dû aplanir une plateforme de 42 hectares, on n’a pas chômé non plus.'],
      ['camille', 'Les membres d’ITER sont ravis. De nouveaux bâtiments sont prêts à être débloqués.'],
    ],
  },
  {
    title: 'Chapitre 2 · Le cryostat',
    intro: [
      ['ines', 'Le cryostat, c’est le thermos géant qui entoure le réacteur. Il garde les aimants à −269 °C.'],
      ['marcel', 'Dans la réalité, c’est l’Inde qui l’a fabriqué, en morceaux soudés sur place. Nous, on commence par sa base : acier et béton.'],
    ],
    outro: [
      ['ines', 'La base du cryostat est posée. Maintenant, place aux aimants supraconducteurs !'],
    ],
  },
  {
    title: 'Chapitre 3 · Les aimants géants',
    intro: [
      ['ines', 'Il faut 18 bobines de champ toroïdal pour confiner le plasma. Dans le vrai projet, le Japon et l’Europe les ont fabriquées.'],
      ['camille', 'Il nous faut du cuivre, du niobium-étain pour le fil supraconducteur, et de l’acier pour les boîtiers. Une vraie chaîne de production !'],
      ['marcel', 'Et des camions. Beaucoup de camions.'],
    ],
    outro: [
      ['ines', 'Les bobines sont en place. Il ne manque plus que le combustible : deutérium et tritium.'],
    ],
  },
  {
    title: 'Chapitre 4 · Le premier plasma',
    intro: [
      ['ines', 'Le deutérium se tire de l’eau, le tritium se fabrique à partir de lithium. Et le divertor, en tungstène, encaisse la chaleur du plasma.'],
      ['camille', 'C’est la dernière ligne droite. Tout le monde compte sur nous !'],
    ],
    outro: [
      ['ines', 'Premier plasma ! 150 millions de degrés, dix fois plus chaud que le cœur du Soleil.'],
      ['marcel', 'Bon. Et maintenant, on construit DEMO ?'],
    ],
  },
];
