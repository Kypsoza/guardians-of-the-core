// Aide permanente : un sujet par règle du jeu. Une seule table pour les bulles du guide, la page Aide, le « ? » des écrans et la recherche.
// Pour ajouter un sujet : une ligne ici, un titre lt_<id> et un texte le_<id> dans les deux langues, et son moment dans ui/guide.js s'il doit se présenter seul.
import { TEXTS } from './i18n.js';
import { access } from './town.js';
import { openMap } from './ten.js';

/** Rubriques de l'aide, dans l'ordre où le joueur les rencontre. */
export const THEMES = { debut: 'livre', ville: 'home', production: 'usine', reseaux: 'courant', argent: 'credits', iter: 'site', monde: 'monde', loin: 'grands' };
const f = (S, r) => S.flow.r[r]; const n1 = (v) => Math.round(v * 10) / 10;
/** who : qui parle · in : rubrique · icon · pages : écrans où le « ? » propose ce sujet · go : bouton « Voir » · fact : exemple pris dans la ville, clé puis valeurs · words : autres mots cherchés. */
export const TOPICS = {
  habitants: { who: 'camille', in: 'debut', icon: 'pop', pages: ['habitants'], go: ['quarter', ''], words: 'famille maison parcelle population', fact: (S) => ['hf_habitants', { n: access(S).n, p: S.flow.pop }] },
  terrain: { who: 'marcel', in: 'debut', icon: 'map', pages: ['etape'], go: ['open', 'etape'], words: 'acheter terrain iter debut' },
  construire: { who: 'marcel', in: 'debut', icon: 'build', pages: ['build'], go: ['tab', 'build'], words: 'chaine batiment poser' },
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
  recu: { who: 'ines', in: 'iter', icon: 'check', pages: ['etape'], go: ['open', 'etape'], words: 'livre arrive ville recu quai route' },
  pays: { who: 'marcel', in: 'iter', icon: 'monde', pages: ['pays', 'carte'], go: ['open', 'pays'], words: 'accord partenaire signer usine' },
  fretligne: { who: 'marcel', in: 'monde', icon: 'convoi', pages: ['fret', 'line', 'cargo', 'pays', 'carte'], go: ['open', 'fret'], words: 'bateau ship empty convoy convoi vide retour aller chargement ligne' },
  carte: { who: 'camille', in: 'monde', icon: 'map', pages: ['build'], go: ['shelf', 'rues'], words: 'region pont tunnel crete relief zone' },
  voisins: { who: 'camille', in: 'monde', icon: 'hall', pages: ['voisins'], go: ['open', 'voisins'], words: 'maire hector paulette' },
};
export const TOPIC_IDS = Object.keys(TOPICS); export const titleOf = (k) => `lt_${k}`; export const bodyOf = (S, k) => (k === 'carte' && !openMap(S) ? 'le_carte0' : `le_${k}`);
/** Sujets proposés par le « ? » d'un écran. */
export const topicsFor = (page) => TOPIC_IDS.filter((k) => TOPICS[k].pages.includes(page));
/** Fiches d'aide pour la recherche du jeu. */
export const helpEntries = () => TOPIC_IDS.map((k) => ({ id: `help:${k}`, kind: 'help', key: k, name: titleOf(k), icon: TOPICS[k].icon, words: TOPICS[k].words, near: (TEXTS[`le_${k}`] || []).join(' '), sub: `hc_${TOPICS[k].in}`, go: ['helpon', k] }));
