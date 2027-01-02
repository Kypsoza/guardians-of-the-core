// Aide permanente : un sujet par règle du jeu. Une seule table pour les bulles du guide, la page Aide, le « ? » des écrans et la recherche.
// Pour ajouter un sujet : une ligne ici, un titre lt_<id> et un texte le_<id> dans les deux langues, et son moment dans ui/guide.js s'il doit se présenter seul.
import { TEXTS } from './i18n.js';
import { access } from './town.js';
import { openMap } from './ten.js';
import { shelf } from './nav.js';
import { jobsView, civilOn, COZY } from './civil.js';
import { HAUL, haulOn, haulView } from './depots.js';
import { GROVE, living, groveView } from './forest.js';
import { pactsOn } from './pacts.js';
import { staffLeft } from './crews.js';
import { MOON, imports } from './moon.js';
import { WORK_KEYS, workState } from './grand.js';

/** Rubriques de l'aide, dans l'ordre où le joueur les rencontre. */
export const THEMES = { debut: 'livre', ville: 'home', production: 'usine', reseaux: 'courant', argent: 'credits', iter: 'site', monde: 'monde', loin: 'grands' };
const f = (S, r) => S.flow.r[r]; const n1 = (v) => Math.round(v * 10) / 10;
/** who : qui parle · in : rubrique · icon · pages : écrans où le « ? » propose ce sujet · go : bouton « Voir » · args : nombres de la règle · when : la ville a-t-elle de quoi donner un exemple ? · fact : exemple pris dans la ville, clé puis valeurs · words : autres mots cherchés. */
export const TOPICS = {
  pcecran: { who: 'camille', in: 'debut', icon: 'map', pages: ['build'], go: ['pc-visit', ''], words: 'ordinateur interface barre souris epingler favoris calque deux fenetres' },
  pccopie: { who: 'marcel', in: 'debut', icon: 'build', pages: ['build'], go: ['pc-tool', 'copy'], words: 'copier bloc dupliquer rectangle quartier ordinateur' },
  pctouches: { who: 'marcel', in: 'debut', icon: 't', pages: ['build'], go: ['sets', 'reglages'], words: 'raccourci clavier touche azerty qwerty echap maj' },
  habitants: { who: 'camille', in: 'debut', icon: 'pop', pages: ['habitants'], go: ['quarter', ''], words: 'famille maison parcelle population', fact: (S) => ['hf_habitants', { n: access(S).n, p: S.flow.pop }] },
  terrain: { who: 'marcel', in: 'debut', icon: 'map', pages: ['etape'], go: ['open', 'etape'], words: 'acheter terrain iter debut' },
  construire: { who: 'marcel', in: 'debut', icon: 'build', pages: ['build'], go: ['tab', 'build'], words: 'chaine batiment poser' },
  defricher: { who: 'marcel', in: 'debut', icon: 'tree', pages: ['build'], go: ['shelf', 'rues'], words: 'foret bois arbre terrain libre defricher raser' },
  routes: { who: 'marcel', in: 'debut', icon: 'route', pages: ['build'], go: ['shelf', 'rues'], words: 'rue relier acces' },
  quartier: { who: 'camille', in: 'debut', icon: 'home', pages: ['build'], go: ['shelf', 'rues'], words: 'zone logement tracer' },
  alerte: { who: 'camille', in: 'debut', icon: 'alert', pages: ['alertes'], go: ['open', 'alertes'], words: 'probleme icone rouge orange' },
  boucle: { who: 'camille', in: 'debut', icon: 'refresh', pages: ['habitants'], go: ['open', 'habitants'], words: 'economie cycle chomage' },
  types: { who: 'camille', in: 'ville', icon: 't', pages: ['habitants'], go: ['open', 'habitants'], words: 'ouvrier technicien ingenieur scientifique metier' },
  tech: { who: 'camille', in: 'ville', icon: 't', pages: ['habitants'], go: ['quarter', ''], words: 'technicien meuble courant' },
  bonheur: { who: 'camille', in: 'ville', icon: 'hand', pages: ['habitants'], go: ['open', 'habitants'], words: 'humeur visage content' },
  conseil: { who: 'camille', in: 'ville', icon: 'hall', pages: ['conseil'], go: ['open', 'conseil'], words: 'loi vote election' },
  air: { who: 'ines', in: 'ville', icon: 'air', pages: ['services', 'habitants'], go: ['layers', ''], words: 'pollution fumee parc filtre' },
  fumee: { who: 'ines', in: 'ville', icon: 'air', pages: ['build'], go: ['layers', ''], words: 'pollution usine emission' },
  transport: { who: 'marcel', in: 'ville', icon: 'bus', pages: ['transports'], go: ['open', 'transports'], words: 'bus depot trajet' },
  ligne: { who: 'marcel', in: 'ville', icon: 'tramway', pages: ['transports'], go: ['open', 'transports'], words: 'tram train tracer ligne' },
  mission: { who: 'camille', in: 'ville', icon: 'trophy', pages: ['defis'], go: ['open', 'defis'], words: 'recompense objectif' },
  event: { who: 'ines', in: 'ville', icon: 'fete', pages: ['defis'], go: ['open', 'defis'], words: 'canicule froid fete visite evenement' },
  ressources: { who: 'ines', in: 'production', icon: 'pierre', pages: ['build', 'stocks'], go: ['layers', ''], words: 'gisement mine carriere calque sol' },
  massifs: { who: 'ines', in: 'production', icon: 'pierre', pages: ['build'], go: ['layers', ''], words: 'filon gisement disparu mine massif montagne carriere signe plus deuxieme' },
  usine: { who: 'marcel', in: 'production', icon: 'usine', pages: ['building', 'batiments', 'res'], go: ['open', 'batiments'], words: 'production demande cadence capacite maximum', fact: (S) => ['hf_usine', { a: n1(f(S, 'repas').made), b: n1(f(S, 'repas').demand) }] },
  solde: { who: 'camille', in: 'production', icon: 'echange', pages: ['res', 'stocks'], go: ['res', 'repas'], words: 'stock debit combien de temps reste minute', fact: (S) => { const r = f(S, 'repas'); const d = r.demand - r.made; const s = Math.floor(S.stock.repas); return d > 0.05 ? ['hf_solde', { a: n1(r.made), b: n1(r.demand), s, m: Math.max(1, Math.floor(s / d)) }] : ['hf_solde0', { a: n1(r.made), b: n1(r.demand), s }]; } },
  store: { who: 'camille', in: 'production', icon: 'coffre', pages: ['stocks'], go: ['open', 'stocks'], words: 'surplus plein entrepot place' },
  reserve: { who: 'camille', in: 'production', icon: 'cadenas', pages: ['commerce', 'res', 'stocks'], go: ['open', 'commerce'], words: 'garder proteger seuil disponible' },
  spec: { who: 'marcel', in: 'production', icon: 'up', pages: ['building'], go: ['open', 'batiments'], words: 'niveau specialite ameliorer' },
  directeur: { who: 'ines', in: 'production', icon: 'directeur', pages: ['equipe', 'responsables'], go: ['open', 'equipe'], words: 'filiere budget automatique' },
  labo: { who: 'ines', in: 'production', icon: 'research', pages: ['research'], go: ['tab', 'research'], words: 'recherche point science' },
  arbre: { who: 'ines', in: 'production', icon: 'tree', pages: ['research'], go: ['tab', 'research'], words: 'recherche choix voie' },
  eau: { who: 'marcel', in: 'reseaux', icon: 'eau', pages: ['services'], go: ['open', 'services'], words: 'pompe station' },
  courant: { who: 'ines', in: 'reseaux', icon: 'courant', pages: ['services', 'courant'], go: ['open', 'courant'], words: 'electricite centrale energie' },
  soir: { who: 'ines', in: 'reseaux', icon: 'horloge', pages: ['courant'], go: ['open', 'courant'], words: 'nuit solaire heure' },
  vent: { who: 'marcel', in: 'reseaux', icon: 'vent', pages: ['courant'], go: ['open', 'courant'], words: 'eolienne batterie' },
  coupure: { who: 'ines', in: 'reseaux', icon: 'courant', pages: ['courant'], go: ['open', 'courant'], words: 'panne priorite noir' },
  dechets: { who: 'marcel', in: 'reseaux', icon: 'dechets', pages: ['services'], go: ['open', 'services'], words: 'tri ordure poubelle' },
  entretien: { who: 'marcel', in: 'reseaux', icon: 'entretien', pages: ['services', 'building'], go: ['open', 'services'], words: 'usure machine reparer' },
  net: { who: 'camille', in: 'argent', icon: 'credits', pages: ['bilan'], go: ['open', 'bilan'], words: 'impot depense deficit solde', fact: (S) => ['hf_net', { n: Math.round(S.flow.net), c: Math.round(S.credits) }] },
  vente: { who: 'camille', in: 'argent', icon: 'shop', pages: ['commerce'], go: ['open', 'commerce'], words: 'vendre acheter comptoir' },
  prix: { who: 'camille', in: 'argent', icon: 'echange', pages: ['commerce'], go: ['open', 'commerce'], words: 'cours marche cher' },
  contrat: { who: 'camille', in: 'argent', icon: 'contrat', pages: ['contrats'], go: ['open', 'contrats'], words: 'client commande livraison' },
  chantier: { who: 'marcel', in: 'iter', icon: 'site', pages: ['etape', 'plan'], go: ['open', 'etape'], words: 'etape livraison materiau' },
  placement: { who: 'marcel', in: 'iter', icon: 'route', pages: ['etape'], go: ['open', 'etape'], words: 'iter inactif route requise raccordement relier emplacement terrain deplacer camion orange' },
  recu: { who: 'ines', in: 'iter', icon: 'check', pages: ['etape'], go: ['open', 'etape'], words: 'livre arrive ville recu quai route' },
  pays: { who: 'marcel', in: 'iter', icon: 'monde', pages: ['pays', 'carte'], go: ['open', 'pays'], words: 'accord partenaire signer usine' },
  fretligne: { who: 'marcel', in: 'monde', icon: 'convoi', pages: ['fret', 'line', 'cargo', 'pays', 'carte'], go: ['open', 'fret'], words: 'bateau ship empty convoy convoi vide retour aller chargement ligne' },
  carte: { who: 'camille', in: 'monde', icon: 'map', pages: ['build'], go: ['shelf', 'rues'], words: 'region pont tunnel crete relief zone' },
  voisins: { who: 'camille', in: 'monde', icon: 'hall', pages: ['voisins'], go: ['open', 'voisins'], words: 'maire hector paulette' },
  besoins: { who: 'camille', in: 'ville', icon: 'home', pages: ['habitants', 'lots'], go: ['open', 'habitants'], words: 'confort obligatoire facultatif prerequis condition' },
  emplois: { who: 'camille', in: 'ville', icon: 'outils', pages: ['habitants', 'building'], go: ['open', 'habitants'], words: 'chomage travail poste vacant metier formation', when: civilOn, fact: (S) => { const v = jobsView(S); return ['hf_emplois', { i: v.idle, n: v.rows.reduce((a, r) => a + r.miss, 0) }]; } },
  immeubles: { who: 'camille', in: 'ville', icon: 'tour', pages: ['lots', 'habitants'], go: ['open', 'habitants'], words: 'residence tour hauteur etage fusion', when: civilOn, fact: (S) => { const l = S.buildings.filter((b) => b.type === 'residence'); return ['hf_immeubles', { n: l.filter((b) => b.size > 4).length, m: l.filter((b) => b.size === 4).length }]; } },
  confort: { who: 'camille', in: 'ville', icon: 'pain', pages: ['lots', 'shops', 'habitants'], go: ['shelf', 'rues'], words: 'pain boutique souhait commerce artisanat fleurs', args: { n: COZY.reach }, when: civilOn, fact: (S) => ['hf_confort', { n: Object.values(S.civicProjects || {}).reduce((a, q) => a + (q.on?.length || 0), 0), m: S.buildings.filter((b) => b.type === 'boutique').length }] },
  voies: { who: 'marcel', in: 'ville', icon: 'route', pages: ['build', 'transports'], go: ['shelf', 'rues'], words: 'avenue pieton camion acces', fact: (S) => { const l = Object.values(S.roadKinds || {}); return ['hf_voies', { a: l.filter((k) => k === 'avenue').length, b: l.filter((k) => k === 'pedestrian').length }]; } },
  foret: { who: 'marcel', in: 'production', icon: 'bois', pages: ['build', 'building'], go: ['layers', ''], words: 'arbre cabane bois coupe repousse', args: { n: Math.round((GROVE.cut + GROVE.young) / 60) }, when: living, fact: (S) => { const l = S.buildings.filter((b) => b.trees != null).map((b) => groveView(S, b)); return ['hf_foret', { a: l.reduce((n, v) => n + v.n.mature, 0), b: l.reduce((n, v) => n + v.total, 0) }]; } },
  distance: { who: 'marcel', in: 'production', icon: 'stock', pages: ['stocks', 'building'], go: ['open', 'stocks'], words: 'entrepot loin camion cadence trajet', args: { n: HAUL.free, m: HAUL.max }, when: haulOn, fact: (S) => { const v = haulView(S); return ['hf_distance', { a: v.slow.length, b: v.all }]; } },
  accords: { who: 'camille', in: 'argent', icon: 'contrat', pages: ['contrats', 'pays'], go: ['open', 'contrats'], words: 'commande accord contrat difference client pays engagement' },
  essais: { who: 'ines', in: 'iter', icon: 'atome', pages: ['iter'], go: ['open', 'iter'], words: 'tir plasma usure batterie experience risque', when: (S) => !!S.iter && !S.decom, fact: (S) => ['hf_essais', { n: Math.round(S.iter?.wear || 0), m: Object.keys(S.iter?.done || {}).length }] },
  demonter: { who: 'marcel', in: 'iter', icon: 'decoupe', pages: ['iter'], go: ['open', 'iter'], words: 'demontage dechets fonds terrain rendu fin exploitation' },
  reconvertir: { who: 'camille', in: 'iter', icon: 'pop', pages: ['iter'], go: ['open', 'iter'], words: 'equipe metier reconversion formation', when: (S) => !!S.decom?.staff, fact: (S) => ['hf_reconvertir', { n: staffLeft(S) }] },
  centrales: { who: 'ines', in: 'loin', icon: 'courant', pages: ['projets'], go: ['open', 'projets'], words: 'pays phase contrat centrale fusion', when: (S) => S.stage >= 12, fact: (S) => ['hf_centrales', { n: pactsOn(S).length }] },
  entreprises: { who: 'ines', in: 'loin', icon: 'startup', pages: ['starts'], go: ['open', 'starts'], words: 'start up startup investir racheter prototype' },
  programmes: { who: 'ines', in: 'loin', icon: 'grands', pages: ['grands', 'grand'], go: ['open', 'grands'], words: 'espace oceans deserts energie priorite partage', when: (S) => !!S.programs?.works, fact: (S) => ['hf_programmes', { n: WORK_KEYS.filter((k) => ['cours', 'pret'].includes(workState(S, k))).length, m: WORK_KEYS.filter((k) => workState(S, k) === 'fini').length }] },
  lunaire: { who: 'ines', in: 'loin', icon: 'lune', pages: ['grands', 'grand'], go: ['open', 'grands'], words: 'lune base module vol autonomie', args: { n: MOON.cap }, when: (S) => !!S.programs?.moon?.on, fact: (S) => ['hf_lunaire', { a: S.programs?.moon ? Math.round(imports(S.programs.moon)) : 0, b: MOON.free }] },
};
export const TOPIC_IDS = Object.keys(TOPICS); export const titleOf = (k) => `lt_${k}`; export const bodyOf = (S, k) => (k === 'carte' && !openMap(S) ? 'le_carte0' : `le_${k}`);
/** Sujets qui expliquent chaque famille de bâtiments (core/nav.js, SUBS). Un bâtiment nouveau hérite de sa famille ; une famille nouvelle doit avoir une ligne ici. */
export const FAMILY = {
  maisons: ['habitants', 'confort', 'immeubles'], vivres: ['usine', 'ressources'], extraction: ['ressources', 'usine', 'fumee'], industrie: ['usine', 'distance', 'fumee'], artisanat: ['confort', 'usine'], courant: ['courant', 'vent', 'soir'], reserve: ['courant', 'eau'], eau: ['eau'], dechets: ['dechets'], entretien: ['entretien'],
  public: ['habitants', 'bonheur'], stockage: ['store', 'distance'], voyageurs: ['transport', 'ligne'], fret: ['fretligne', 'prix'], recherche: ['labo', 'arbre'], installations: ['programmes', 'demonter'], loisirs: ['bonheur'], monuments: ['bonheur', 'air'], expos: ['contrat', 'bonheur'], objets: ['contrat'], pays: ['pays', 'fretligne'],
};
/** Sujets proposés par le « ? » d'un écran. Pour un bâtiment, ceux de sa famille d'abord. */
export const topicsFor = (page, type = '') => [...new Set([...((type && FAMILY[shelf(type)?.sub]) || []), ...TOPIC_IDS.filter((k) => TOPICS[k].pages.includes(page))])];
/** Fiches d'aide pour la recherche du jeu. */
export const helpEntries = () => TOPIC_IDS.map((k) => ({ id: `help:${k}`, kind: 'help', key: k, name: titleOf(k), icon: TOPICS[k].icon, words: TOPICS[k].words, near: (TEXTS[`le_${k}`] || []).join(' '), sub: `hc_${TOPICS[k].in}`, go: ['helpon', k] }));
