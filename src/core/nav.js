// Où se trouve chaque chose. Une seule table pour les menus, le fil d'Ariane, la recherche, l'aide, les nouveautés et les tests.
// Déplacer une page : changer sa ligne ici, garder son identifiant, et ajouter son ancien chemin dans `was`.
import { BUILDINGS, STAGES } from './data.js';
import { lawsOpen, LAWS_FROM } from './laws.js';
import { mayorsOn, FROM as MAYORS_FROM } from './mayors.js';
import { grandsOpen } from './grand.js';
import { t, setPaths } from './i18n.js';

const done = (S) => S.stage >= STAGES.length; const from = (n) => ({ ok: (S) => !S.land && S.stage >= n, n });
/** Rubriques de Gérer, dans l'ordre. L'icône reste celle que le joueur connaît. */
export const GROUPS = { ville: 'home', eco: 'credits', bat: 'usine', journal: 'journal' };
/** Destinations. `in` : l'écran et la rubrique ; `open` : la condition, avec l'étape à atteindre `n` ; `was` : anciens chemins, trouvés par la recherche. */
export const PAGES = {
  habitants: { in: ['manage', 'ville'], icon: 'pop', was: ['Gestion, Ville, Habitants', 'Manage, Town, People'] },
  services: { in: ['manage', 'ville'], icon: 'eau', was: ['Gestion, Ville, Services', 'Manage, Town, Services'] },
  courant: { in: ['manage', 'ville'], under: 'services', icon: 'courant', was: ['Gestion, Ville, Électricité', 'Manage, Town, Power'] },
  transports: { in: ['manage', 'ville'], icon: 'bus', open: from(BUILDINGS.bus.from), was: ['Gestion, Échanges, Transports', 'Manage, Trade, Transport'] },
  conseil: { in: ['manage', 'ville'], icon: 'hall', open: { ok: lawsOpen, n: LAWS_FROM }, was: ['Gestion, Vie, Conseil', 'Manage, Life, Council'] },
  bilan: { in: ['manage', 'eco'], icon: 'credits', was: ['Gestion, Ville, Argent', 'Manage, Town, Money'] },
  stocks: { in: ['manage', 'eco'], icon: 'stock', was: ['Gestion, Usines, Stocks', 'Manage, Industry, Stocks'] },
  commerce: { in: ['manage', 'eco'], icon: 'echange', open: { ok: (S) => !S.land, n: 0 }, was: ['Gestion, Échanges, Marché', 'Manage, Trade, Market'] },
  contrats: { in: ['manage', 'eco'], icon: 'contrat', open: from(2), was: ['Gestion, Échanges, Contrats', 'Manage, Trade, Contracts'] },
  batiments: { in: ['manage', 'bat'], icon: 'usine', was: ['Gestion, Usines, Bâtiments', 'Manage, Industry, Buildings'] },
  equipe: { in: ['manage', 'bat'], icon: 'directeur', open: from(3), was: ['Gestion, Usines, Équipe', 'Manage, Industry, Team'] },
  responsables: { in: ['manage', 'bat'], icon: 'o', open: { ok: (S) => !S.land, n: 0 }, was: ['Gestion, Usines, Équipe', 'Manage, Industry, Team'] },
  defis: { in: ['manage', 'journal'], icon: 'trophy', open: { ok: (S) => !S.land, n: 0 }, was: ['Gestion, Vie, Missions', 'Manage, Life, Missions'] },
  jeux: { in: ['manage', 'journal'], icon: 'jeu', open: from(2), was: ['Gestion, Vie, Jeux', 'Manage, Life, Games'] },
  alertes: { in: ['manage', 'journal'], icon: 'alert' },
  nouveautes: { in: ['manage', 'journal'], icon: 'livre', open: { ok: (S) => !S.land, n: 0 } },
  etape: { in: ['site'], icon: 'site', open: { ok: (S) => !done(S), n: 0 }, was: ['Chantier, Étape', 'Site, Step'] },
  iter: { in: ['site'], icon: 'atome', open: { ok: done, n: STAGES.length }, was: ['Chantier, ITER', 'Site, ITER'] },
  projets: { in: ['site'], icon: 'target', open: { ok: done, n: STAGES.length }, was: ['Chantier, Projets', 'Site, Projects'] },
  grands: { in: ['site'], icon: 'grands', open: { ok: grandsOpen, key: 'nv_grands' }, was: ['Chantier, Programmes', 'Site, Programmes'] },
  starts: { in: ['site'], icon: 'startup', open: { ok: (S) => !!S.starts, key: 'nv_starts' }, was: ['Chantier, Start-up', 'Site, Start-ups'] },
  pays: { in: ['site'], icon: 'monde', open: { ok: (S) => !done(S), key: 'nv_pays' }, was: ['Chantier, Pays partenaires', 'Site, Partner countries'] },
  plan: { in: ['site'], icon: 'check', was: ['Chantier, Les 12 étapes', 'Site, All 12 steps'] },
  carte: { in: ['world'], icon: 'monde', was: ['Carte du monde', 'World map'] },
  fret: { in: ['world'], icon: 'convoi', open: { ok: (S) => !!S.freightLines?.length, key: 'nv_fret' }, was: ['Gestion, Échanges, Marché, lignes de fret', 'Manage, Trade, Market, freight lines'] },
  voisins: { in: ['world'], icon: 'hall', open: { ok: mayorsOn, n: MAYORS_FROM }, was: ['Gestion, Vie, Voisins', 'Manage, Life, Neighbours'] },
  lieux: { in: ['world'], icon: 'pin' },
};
export const PAGE_KEYS = Object.keys(PAGES);
/** Une page est-elle ouverte ? Une page fermée garde sa place dans la recherche, avec sa condition. */
export const isOpen = (S, k) => PAGES[k]?.open?.ok(S) ?? true;
/** Pages montrées dans un écran, ou dans une rubrique de Gérer. */
export const pagesIn = (S, panel, group) => PAGE_KEYS.filter((k) => PAGES[k].in[0] === panel && (!group || PAGES[k].in[1] === group) && !PAGES[k].under && isOpen(S, k));
/** Où mène un ancien lien quand sa page n'est pas encore là : la page sœur, sinon la page elle-même, qui dit sa condition. */
export const landing = (S, k) => (k === 'equipe' && !isOpen(S, k) ? 'responsables' : k === 'commandes' ? 'commerce' : k);
export const groupOf = (k) => PAGES[k]?.in[1];

// --- Construire : sept rayons, un seul rangement par bâtiment
export const CATS = { rues: 'route', production: 'usine', reseaux: 'courant', services: 'sante', logistique: 'stock', sciences: 'pr', culture: 'tree' };
/** Anciens rayons, encore demandés par d'anciens liens. */
export const OLD_CATS = { produits: 'production', energie: 'reseaux', ville: 'services', artisanat: 'production', transport: 'logistique', monuments: 'culture', expos: 'culture', objets: 'culture' };
export const catOf = (k) => (CATS[k] || k === 'pays' ? k : OLD_CATS[k] || 'production');
/** Sous-rubriques, dans l'ordre d'affichage. */
export const SUBS = {
  rues: ['maisons'], production: ['vivres', 'extraction', 'industrie', 'artisanat'], reseaux: ['courant', 'reserve', 'eau', 'dechets', 'entretien'], services: ['public'],
  logistique: ['stockage', 'voyageurs', 'fret'], sciences: ['recherche', 'installations'], culture: ['loisirs', 'monuments', 'expos', 'objets'], pays: ['pays'],
};
const HAND = {
  residence: ['rues', 'maisons'], entrepot: ['logistique', 'stockage'], depot: ['logistique', 'stockage'], bus: ['logistique', 'voyageurs'], tramway: ['logistique', 'voyageurs'], gare: ['logistique', 'fret'],
  labo: ['sciences', 'recherche'], institut: ['sciences', 'recherche'], campus: ['sciences', 'recherche'], universite: ['sciences', 'recherche'], quantique: ['sciences', 'recherche'],
  centre_mission: ['sciences', 'installations'], institut_ocean: ['sciences', 'installations'], jardin_sols: ['sciences', 'installations'], decoupe: ['sciences', 'installations'],
  comptoir: ['logistique', 'fret'], logistique: ['logistique', 'fret'], quai: ['logistique', 'fret'], hangar: ['logistique', 'fret'], piste: ['logistique', 'fret'], port: ['logistique', 'fret'], aeroport: ['logistique', 'fret'],
  batterie: ['reseaux', 'reserve'], bassin: ['reseaux', 'reserve'], cuve: ['reseaux', 'reserve'], marche: ['services', 'public'], clinique: ['services', 'public'], ecole: ['services', 'public'], caserne: ['services', 'public'], regie: ['services', 'public'], civil: ['services', 'public'], mairie: ['services', 'public'],
  parc: ['culture', 'loisirs'], musee: ['culture', 'loisirs'], cinema: ['culture', 'loisirs'], plage: ['culture', 'loisirs'], stade: ['culture', 'loisirs'], promenade: ['culture', 'loisirs'], maison_pays: ['culture', 'loisirs'], boutique: ['rues', 'maisons'],
  m_petit: ['culture', 'expos'], m_ruban: ['culture', 'expos'], m_pistons: ['culture', 'expos'], m_anneaux: ['culture', 'expos'],
};
/** Le rayon d'un bâtiment : { cat, sub, product }. Null : ce type n'est rangé nulle part, et un test le refuse. */
export function shelf(type) {
  const d = BUILDINGS[type]; const product = Object.keys(d.out || {})[0]; const at = (cat, sub) => ({ cat, sub, ...(product ? { product } : {}) });
  if (d.cat === 'pays') return at('pays', 'pays'); if (HAND[type]) return at(...HAND[type]); if (product) return at('production', SUBS.production.includes(d.cat) ? d.cat : 'industrie');
  if (d.expo) return at('culture', 'expos'); if (d.item) return at('culture', 'objets'); if (d.monument) return at('culture', 'monuments');
  const s = Object.keys(d.serv || {})[0]; if (SUBS.reseaux.includes(s)) return at('reseaux', s); return null;
}

// --- Chemins écrits dans les textes, toujours justes : ils viennent de la table ci-dessus.
const ROOT = { manage: 'manage', site: 'site', world: 'world_t' };
export const pathList = (k) => { const p = PAGES[k]; if (p) return [t(ROOT[p.in[0]]), ...(p.in[1] ? [t(`nvg_${p.in[1]}`)] : []), t(`pg_${k}`)]; const c = k.replace('rayon_', ''); if (CATS[c]) return [t('build'), t(`cx_${c}`)]; /* rayon_services : le rayon, pas la page */ return { sauvegarde: () => [t('settings'), t('set_sauvegarde')], aide: () => [t('settings'), t('set_guide')] }[k]?.() || null; };
export const pathOf = (k) => pathList(k)?.join(', ') || k;
setPaths(pathOf);
