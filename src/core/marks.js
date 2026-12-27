// Ce que le joueur a choisi et qui se voit sur la ville : découvertes, spécialités, lois.
// Une ligne : [cause, pièce, bâtiments, où]. Où : 'sol' (un coin libre du terrain), 'toit' (un toit plat, sinon le sol),
// 'maison' (la maison elle-même change), 'ville' (lumières de la ville). La vue place les pièces, ce fichier ne fait que dire lesquelles.
import { BUILDINGS } from './data.js';
import { spec } from './levels.js';

const cat = (...l) => Object.keys(BUILDINGS).filter((k) => l.includes(BUILDINGS[k].cat));
const HOME = ['residence']; const WORKS = cat('industrie'); const FIELDS = ['ferme', 'ferme_fibres', 'serre']; const MINES = cat('extraction').filter((k) => !['scierie', 'ferme_fibres', 'suberaie'].includes(k));
const SMOKY = [...WORKS, ...cat('energie')].filter((k) => BUILDINGS[k].poll > 0); const POWER = cat('energie').filter((k) => !['batterie', 'bassin', 'cuve', 'eol_mer', 'solaire', 'eolienne', 'hydrolienne', 'barrage'].includes(k));
const LABS = ['labo', 'campus', 'universite', 'institut', 'quantique']; const STOPS = ['bus', 'tramway', 'gare']; const SHOPS = ['comptoir', 'marche', 'port', 'aeroport']; const OUT = ['parc', 'promenade', 'mairie', 'plage'];

export const MARKS = [
  ['toits_sol', 'soleil', HOME, 'maison'], ['toits_verts', 'vert', HOME, 'maison'], ['bois_maisons', 'bois', HOME, 'maison'],
  ['hab1', 'banc', [...HOME, ...OUT], 'sol'], ['hab3', 'echoppe', HOME, 'sol'], ['familles', 'jeux', [...HOME, 'ecole', 'parc'], 'sol'], ['affaires', 'totem', [...HOME, 'mairie', 'comptoir'], 'sol'], ['hab4', 'massif', [...HOME, ...OUT], 'sol'],
  ['hab2', 'compost', [...HOME, 'cuisine'], 'sol'], ['bat4', 'haie', HOME, 'sol'], ['sobriete', 'velos', [...HOME, 'mairie', 'ecole', 'campus'], 'sol'], ['foret2', 'arbre', [...HOME, ...WORKS, 'mairie', 'ecole', 'clinique'], 'sol'],
  ['tr_elec', 'borne', [...HOME, ...STOPS, 'mairie', 'marche'], 'sol'], ['pluie', 'citerne', [...HOME, 'pompe'], 'sol'], ['tri2', 'bacs', [...HOME, 'tri'], 'sol'], ['en1', 'lampe', [...OUT, 'ecole', 'campus'], 'sol'],
  ['aut1', 'camionnette', WORKS, 'sol'], ['aut2', 'bras', WORKS, 'sol'], ['robots', 'robot', [...WORKS, 'entrepot', 'logistique'], 'sol'], ['compagnons', 'compagnons', WORKS, 'sol'], ['aut3', 'antenne', [...WORKS, ...cat('services')], 'toit'],
  ['alliages', 'lingots', WORKS, 'sol'], ['filtres', 'filtre', SMOKY, 'toit'], ['env3', 'laveur', SMOKY, 'sol'], ['env2', 'boucle', [...WORKS, ...FIELDS], 'sol'], ['volume', 'caisses', [...WORKS, ...MINES], 'sol'], ['sa3', 'cones', [...WORKS, ...MINES], 'sol'],
  ['filon', 'foreuse', MINES, 'sol'], ['tr2', 'camion', [...MINES, 'entrepot', 'logistique'], 'sol'], ['tr3', 'frigo', ['cuisine', 'ferme', 'serre', 'marche'], 'sol'],
  ['en2', 'pupitre', POWER, 'sol'], ['turbines', 'turbine', POWER, 'sol'], ['supra', 'cable', [...POWER, 'batterie'], 'sol'],
  ['sci1', 'parabole', LABS, 'toit'], ['sci2', 'coupole', LABS, 'toit'], ['sci3', 'anneau', LABS, 'sol'], ['meteo', 'mat', [...LABS, 'mairie'], 'sol'], ['ouverte', 'panneaux', LABS, 'sol'],
  ['com1', 'colis', SHOPS, 'sol'], ['com2', 'enseigne', SHOPS, 'sol'], ['luxe', 'vitrine', SHOPS, 'sol'], ['deux_contrats', 'quai2', ['comptoir', 'port', 'entrepot', 'logistique'], 'sol'], ['tr1', 'horloge', [...STOPS, 'port', 'aeroport'], 'sol'], ['tr4', 'abri', [...STOPS, 'mairie', 'marche'], 'sol'],
  ['cu1', 'kiosque', ['parc', 'mairie', 'promenade', 'marche', 'stade', 'ecole'], 'sol'], ['cu2', 'banniere', ['musee', 'campus'], 'sol'], ['cu3', 'scene', ['cinema', 'parc', 'mairie', 'promenade'], 'sol'], ['festival', 'fanions', [...OUT, 'marche', 'stade'], 'sol'], ['patrimoine', 'statue', ['mairie', 'musee', 'parc', 'ecole'], 'sol'], ['cu4', 'morris', ['cinema', 'musee', 'mairie', 'marche', 'campus'], 'sol'],
  ['sa1', 'ambulance', ['clinique'], 'sol'], ['sa2', 'panier', ['ecole', 'parc', 'stade', 'campus'], 'sol'], ['sa4', 'helico', ['clinique'], 'toit'], ['bat1', 'geometre', ['civil', 'decoupe', 'maintenance', 'cimenterie', 'atelier'], 'sol'],
  // Lois
  ['loi:nuit_noire', 'nuit', [], 'ville'], ['loi:marche_nuit', 'lampions', ['marche'], 'sol'], ['loi:repas_ecole', 'tables', ['ecole'], 'sol'], ['loi:sans_voiture', 'velos', ['mairie', 'marche', 'ecole', 'cinema'], 'sol'], ['loi:portes_ouvertes', 'fanions', LABS, 'sol'], ['loi:apprentis', 'compagnons', WORKS, 'sol'], ['loi:transports_gratuits', 'gratuit', STOPS, 'sol'],
];
/** Spécialités : la pièce est toujours sur le bâtiment qui l'a choisie. */
export const SPEC_MARKS = { filtre: ['filtre', 'toit'], propre: ['laveur', 'sol'], accu: ['accu', 'sol'], suiveur: ['suiveur', 'sol'], fleurs: ['arbre', 'sol'], allees: ['banc', 'sol'], qualite: ['badge', 'sol'], sous: ['caisses', 'sol'], foyer: ['foyer', 'sol'], irrigue: ['citerne', 'sol'], chaleur: ['boucle', 'sol'], cadence: ['convoyeur', 'sol'], econome: ['pupitre', 'sol'], solide: ['caisse_outils', 'sol'] };

const BY = new Map(MARKS.map((m) => [m[0], m]));
/** Cette découverte ou cette loi se voit-elle quelque part ? */
export const seen = (why) => BY.get(why) || null;
const live = (S, why) => (why.startsWith('loi:') ? !!S.laws?.includes(why.slice(4)) : !!S.techs?.includes(why));
/** Les lignes actives pour cette ville. */
export const active = (S) => MARKS.filter((m) => live(S, m[0]));
export const specMarks = (b) => (b.spec || b.lvl >= 10 ? Object.keys(SPEC_MARKS).filter((k) => spec(b, k)).map((k) => [`spec:${k}`, SPEC_MARKS[k][0], null, SPEC_MARKS[k][1]]) : []);
/** Moins de fumée visible quand la ville ou le bâtiment a des filtres. */
export const smokeKept = (S, b) => (S.techs?.includes('filtres') ? 0.65 : 1) * (S.techs?.includes('env3') ? 0.55 : 1) * (spec(b, 'filtre') || spec(b, 'propre') ? 0.4 : 1);
