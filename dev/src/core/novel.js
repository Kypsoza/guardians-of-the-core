// Journal des nouveautés : une entrée par changement visible. L'ordre des versions est celui de RELEASES, jamais l'ordre alphabétique.
// Pour ajouter une nouveauté : voir dev/CLAUDE.md, « Faire vivre l'aide à chaque version ».
// Quatre choses restent séparées : la conversion de la partie (core/renew.js), son annonce, la lecture de l'explication, et le geste du joueur.

export const RELEASES = ['0.9.1', '0.10.0', '0.10.1', '0.10.2', '0.10.3', '0.10.4', '0.10.5', '0.10.6', '0.11.0', '0.11.1', '0.11.2', '0.11.3', '0.11.4', '0.12.0', '0.12.1', '0.12.2', '0.13.0', '0.13.1', '0.14.0', '0.15.0', '0.16.0'];
export const KINDS = ['ajout', 'regle', 'equilibre', 'deplace', 'renomme', 'retrait', 'remplace', 'corrige', 'migration'];
/**
 * id : sujet stable · rev : change seulement si la règle expliquée change, l'entrée revient alors aux joueurs · kind : voir KINDS · go : ce qu'ouvre « Voir ».
 * page : écran déplacé, dont core/nav.js connaît l'ancien et le nouveau chemin · topic : sujet d'aide.
 * only(S) : cette ville est-elle concernée ? sinon l'entrée n'existe pas pour elle · open(S) : déjà accessible ? sinon elle attend. Sans open, l'écran de `go` répond.
 * Un geste utile dans certaines villes : l'écrire dans CHECKS, core/news.js.
 * over : sujets plus anciens que celui-ci remplace.
 */
/** Un ordinateur à la souris : seule cette interface a changé. */
const mouse = () => !!globalThis.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
export const NOVEL = [
  { id: 'partie.region', rev: 1, release: '0.9.1', kind: 'migration', icon: 'map', go: ['recap', ''], only: (S) => !!S.recap },
  { id: 'menus.rangement', rev: 1, release: '0.10.0', kind: 'deplace', icon: 'manage', go: ['tab', 'manage'], page: 'stocks' },
  { id: 'menus.monde', rev: 1, release: '0.10.0', kind: 'deplace', icon: 'monde', go: ['open', 'carte'], page: 'voisins' },
  { id: 'menus.trouver', rev: 1, release: '0.10.0', kind: 'ajout', icon: 'loupe', go: ['find', ''] },
  { id: 'chantier.suivre', rev: 1, release: '0.10.1', kind: 'ajout', icon: 'site', go: ['open', 'etape'], topic: 'chantier' },
  { id: 'pays.accord', rev: 1, release: '0.10.1', kind: 'ajout', icon: 'monde', go: ['open', 'pays'], topic: 'pays' },
  { id: 'fret.convois', rev: 1, release: '0.10.1', kind: 'ajout', icon: 'convoi', go: ['open', 'fret'], topic: 'fretligne' },
  { id: 'aide.page', rev: 1, release: '0.10.2', kind: 'ajout', icon: 'livre', go: ['helpall', ''] },
  { id: 'aide.guide', rev: 1, release: '0.10.2', kind: 'regle', icon: 'play', go: ['guidego', 'review'] },
  { id: 'fiches.temps', rev: 1, release: '0.10.3', kind: 'ajout', icon: 'horloge', go: ['res', 'repas'] },
  { id: 'fiches.etat', rev: 1, release: '0.10.3', kind: 'ajout', icon: 'usine', go: ['open', 'batiments'] },
  { id: 'journal.nouveautes', rev: 1, release: '0.10.4', kind: 'ajout', icon: 'journal', go: ['open', 'nouveautes'], page: 'nouveautes' },
  { id: 'carte.region', rev: 1, release: '0.11.0', kind: 'migration', icon: 'map', go: ['regionlist', ''], topic: 'massifs', only: (S) => !!S.region && !S.region.fresh },
  { id: 'carte.fer', rev: 1, release: '0.11.0', kind: 'ajout', icon: 'map', go: ['sets', 'partie'], topic: 'massifs', only: (S) => !S.region || !!S.region.fresh },
  { id: 'mines.places', rev: 1, release: '0.11.0', kind: 'ajout', icon: 'pierre', go: ['tab', 'build'], topic: 'massifs' },
  { id: 'chantier.libre', rev: 1, release: '0.11.0', kind: 'regle', icon: 'site', go: ['open', 'etape'], topic: 'placement' },
  { id: 'jeu.annonce', rev: 1, release: '0.11.0', kind: 'ajout', icon: 'refresh', go: ['sets', 'reglages'] },
  { id: 'fret.dernier', rev: 1, release: '0.11.0', kind: 'corrige', icon: 'convoi', go: ['open', 'fret'] },
  { id: 'chantier.deplace', rev: 1, release: '0.11.1', kind: 'regle', icon: 'move', go: ['open', 'etape'], topic: 'placement' },
  { id: 'eau.fouille', rev: 1, release: '0.11.1', kind: 'corrige', icon: 'site', go: ['open', 'etape'] },
  { id: 'pose.visible', rev: 1, release: '0.11.2', kind: 'corrige', icon: 'pin' },
  { id: 'plan.manque', rev: 1, release: '0.11.3', kind: 'corrige', icon: 'stock' },
  { id: 'camera.immobile', rev: 1, release: '0.11.4', kind: 'corrige', icon: 'eye' },
  { id: 'guide.vue', rev: 1, release: '0.12.1', kind: 'corrige', icon: 'eye' },
  { id: 'pc.ecran', rev: 1, release: '0.12.0', kind: 'deplace', icon: 'map', go: ['pc-visit', ''], topic: 'pcecran', only: () => mouse() },
  { id: 'pc.copie', rev: 1, release: '0.12.0', kind: 'ajout', icon: 'build', topic: 'pccopie', only: () => mouse() },
  { id: 'pc.touches', rev: 2, release: '0.13.0', kind: 'regle', icon: 't', go: ['sets', 'reglages'], topic: 'pctouches', only: () => mouse() },
  { id: 'fiche.allegee', rev: 1, release: '0.12.2', kind: 'deplace', icon: 'up', go: ['open', 'batiments'], topic: 'spec' },
  { id: 'pc.onglets', rev: 1, release: '0.13.0', kind: 'remplace', icon: 'map', go: ['pc-visit', ''], topic: 'pcecran', over: ['pc.ecran'], only: () => mouse() },
  { id: 'pc.bandeau', rev: 1, release: '0.13.1', kind: 'deplace', icon: 'map', go: ['pc-visit', ''], topic: 'pcecran', only: () => mouse() },
  { id: 'pc.gestes', rev: 1, release: '0.13.0', kind: 'regle', icon: 'build', topic: 'pcecran', only: () => mouse() },
  { id: 'ui.arbre', rev: 1, release: '0.14.0', kind: 'deplace', icon: 'research', go: ['tab', 'research'], topic: 'arbre' },
  { id: 'outil.defricher', rev: 1, release: '0.15.0', kind: 'ajout', icon: 'tree', go: ['shelf', 'rues'], topic: 'defricher' },
  { id: 'metiers.recherche', rev: 1, release: '0.16.0', kind: 'migration', icon: 'research', go: ['tab', 'research'], topic: 'spec' },
  { id: 'fiche.courte', rev: 1, release: '0.16.0', kind: 'deplace', icon: 'up', go: ['open', 'batiments'], topic: 'spec' },
  { id: 'scenes.attente', rev: 1, release: '0.10.5', kind: 'corrige', icon: 'eye' },
];
export const copyOf = (n) => `nw_${n.id.replace('.', '_')}`;
export const mark = (n) => `${n.id}@${n.rev}`;
/** Lu : la nouveauté ne revient plus. Cela ne valide aucune action du jeu. */
export function readNovel(S, ids) { const seen = new Set(S.novel || []); for (const n of NOVEL) if (!ids || ids.includes(n.id)) seen.add(mark(n)); S.novel = [...seen]; }
