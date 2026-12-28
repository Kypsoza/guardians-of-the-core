// Journal des nouveautés : une entrée par changement visible. L'ordre des versions est celui de RELEASES, jamais l'ordre alphabétique.
// Pour ajouter une nouveauté : voir dev/CLAUDE.md, « Faire vivre l'aide à chaque version ».
export const RELEASES = ['0.10.0', '0.10.1', '0.10.2', '0.10.3'];
/** id : sujet stable · rev : change seulement si la règle expliquée change · kind : ajout, regle, equilibre, deplace, renomme, retrait, corrige · go : bouton « Me montrer ». */
export const NOVEL = [
  { id: 'menus.rangement', rev: 1, release: '0.10.0', kind: 'deplace', icon: 'manage', go: ['tab', 'manage'] },
  { id: 'menus.monde', rev: 1, release: '0.10.0', kind: 'deplace', icon: 'monde', go: ['open', 'fret'] },
  { id: 'menus.trouver', rev: 1, release: '0.10.0', kind: 'ajout', icon: 'loupe', go: ['find', ''] },
  { id: 'chantier.suivre', rev: 1, release: '0.10.1', kind: 'ajout', icon: 'site', go: ['open', 'etape'] },
  { id: 'pays.accord', rev: 1, release: '0.10.1', kind: 'ajout', icon: 'monde', go: ['open', 'pays'] },
  { id: 'fret.convois', rev: 1, release: '0.10.1', kind: 'ajout', icon: 'convoi', go: ['open', 'fret'] },
  { id: 'aide.page', rev: 1, release: '0.10.2', kind: 'ajout', icon: 'livre', go: ['helpall', ''] },
  { id: 'aide.guide', rev: 1, release: '0.10.2', kind: 'regle', icon: 'play', go: ['guidego', 'review'] },
  { id: 'fiches.temps', rev: 1, release: '0.10.3', kind: 'ajout', icon: 'horloge', go: ['res', 'repas'] },
  { id: 'fiches.etat', rev: 1, release: '0.10.3', kind: 'ajout', icon: 'usine', go: ['open', 'batiments'] },
];
export const copyOf = (n) => `nw_${n.id.replace('.', '_')}`;
const mark = (n) => `${n.id}@${n.rev}`;
/** Ce que cette partie n'a pas encore vu, dans l'ordre des publications. */
export const unseen = (S) => { const seen = new Set(S.novel || []); return NOVEL.filter((n) => !seen.has(mark(n))).sort((a, b) => RELEASES.indexOf(a.release) - RELEASES.indexOf(b.release)); };
/** Lu : la nouveauté ne revient plus. Cela ne valide aucune action du jeu. */
export function readNovel(S, ids) { const seen = new Set(S.novel || []); for (const n of NOVEL) if (!ids || ids.includes(n.id)) seen.add(mark(n)); S.novel = [...seen]; }
