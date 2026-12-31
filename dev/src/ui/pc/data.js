// Interface PC : ce qui se calcule sans écran. Treize catégories de construction, comptes de la ville, ressources épinglées.
import { BUILDINGS, RES } from '../../core/data.js';
import { shelf } from '../../core/nav.js';

export const CAT_ICONS = ['c_route', 'c_habitat', 'c_commerce', 'c_agri', 'c_extraction', 'c_industrie', 'c_energie', 'c_services', 'c_recherche', 'c_culture', 'c_amenagement', 'c_transport', 'c_iter'];
export const CAT_COUNT = CAT_ICONS.length;
const AGRI = ['ferme', 'serre', 'verger', 'ferme_fibres', 'champ_coton', 'jardin_simples', 'pepiniere', 'laiterie', 'suberaie'];
const HEAD = ['cimenterie', 'acierie', 'atelier', 'menuiserie', 'mecanique', 'outillage', 'textile', 'verrerie', 'electronique', 'fonderie', 'usine_alu', 'plasturgie'];

/** La catégorie d'un type de bâtiment, de 1 à 13. 0 : il n'est rangé nulle part. */
export function pcCat(k) {
  const d = BUILDINGS[k]; const s = shelf(k); if (!d || !s) return 0;
  if (s.cat === 'pays') return 13;
  if (k === 'residence') return 2;
  if (k === 'boutique' || k === 'marche') return 3;
  if (AGRI.includes(k)) return 4;
  if (k === 'assemblage' || s.sub === 'installations') return 13;
  if (s.sub === 'extraction') return 5;
  if (s.cat === 'production') return 6;
  if (s.cat === 'reseaux') return 7;
  if (k === 'ecole' || s.cat === 'sciences') return 9;
  if (s.cat === 'services') return 8;
  if (s.cat === 'logistique') return 12;
  if (k === 'parc' || k === 'promenade' || s.sub === 'monuments' || s.sub === 'objets') return 11;
  return 10;
}
/** Rang dans la rangée : les ateliers les plus courants d'abord, sinon l'ordre du jeu. */
export const pcRank = (k) => { const i = HEAD.indexOf(k); return i < 0 ? HEAD.length + 1 : i; };
export const typesOf = (cat) => Object.keys(BUILDINGS).filter((k) => pcCat(k) === cat).sort((a, b) => pcRank(a) - pcRank(b));

/** Revenus et dépenses par minute, séparés, à partir des comptes du jeu. Leur différence est le solde. */
export function money(F) {
  const m = F.money || {}; let gain = 0; let cost = 0;
  for (const k of ['homes', 'firms', 'sales', 'shops', 'ships', 'power', 'abroad', 'grands']) { const v = m[k] || 0; if (v > 0) gain += v; else cost -= v; }
  for (const k of ['fret', 'buys', 'charges', 'repay']) cost += m[k] || 0;
  return { gain, cost, net: F.net };
}
/** Main-d'œuvre : les habitants en âge de travailler, ceux qui sont libres, et la part sans poste. */
export function hands(F) {
  const all = Object.values(F.jobs || {}).reduce((n, j) => n + (j.own || 0), 0); const idle = Math.max(0, Math.floor(F.idle || 0));
  return { all, idle, rate: all > 0 ? Math.min(100, (idle / all) * 100) : 0 };
}
/** Les ressources montrées en haut : celles que le joueur a choisies, sinon celles que la ville connaît déjà. */
export const pinned = (list, known) => (Array.isArray(list) ? list.filter((r) => RES[r]) : known);
export function moveIn(list, key, step) {
  const l = [...list]; const i = l.indexOf(key); const j = i + step; if (i < 0 || j < 0 || j >= l.length) return l;
  [l[i], l[j]] = [l[j], l[i]]; return l;
}
/** Les calques par sujet. Une rubrique vide dit que le jeu n'a pas cette donnée. */
export const LAYER_GROUPS = [['pc_lg_net', ['courant', 'eau']], ['pc_lg_folk', ['maisons', 'emplois']], ['pc_lg_move', ['routes']], ['pc_lg_res', ['mines', 'champ', 'nappe']], ['pc_lg_env', ['air']], ['pc_lg_eco', ['rendement']]];
/** Les sortes de problèmes signalés sur la carte, que l'on peut masquer. */
export const PROBLEMS = ['road', 'stop', 'need', 'staff', 'input', 'serv', 'info'];
export const toggleIn = (list, key) => (list.includes(key) ? list.filter((x) => x !== key) : [...list, key]);

// Catalogue B1 : cinq onglets (et les favoris), des sous-catégories là où une seule rangée ne suffirait pas.
export const TABS = { habitat: [2, 3], industrie: [6, 5, 4, 13], services: [8, 9], reseaux: [1, 7, 12], loisirs: [10, 11] };
const words = (s) => s.split(' ');
export const SUBCATS = {
  industrie: [
    ['materiaux', words('scierie cimenterie acierie atelier cimenterie_v fonderie usine_alu vitrerie plasturgie')],
    ['extraction', words('mine_fer carriere sabliere mine_cuivre mine_charbon puits_gaz mine_uranium mine_bauxite mine_lithium mine_niobium mine_tungstene mine_terres')],
    ['alimentation', words('ferme serre laiterie verger pepiniere jardin_simples ferme_fibres suberaie champ_coton moulin boulangerie fromagerie pressoir cuisine')],
    ['artisanat', words('menuiserie ebenisterie textile filature couture verrerie savonnerie fleuriste papeterie imprimerie atelier_art cycles')],
    ['technologie', words('mecanique outillage electronique informatique electromenager impression')],
    ['chimie', words('usine_he usine_d usine_t usine_comb electrolyseur biogaz elastomere recyclerie biotech')],
    ['iter', words('assemblage centre_mission institut_ocean jardin_sols')],
  ],
  reseaux: [
    ['transport', words('bus tramway gare port aeroport quai hangar piste')],
    ['electricite', words('solaire eolienne hydrolienne barrage biomasse centrale gaz geothermie nucleaire fusion batterie bassin cuve')],
    ['eau', words('pompe recyc_eau incinerateur tri maintenance')],
    ['stockage', words('entrepot depot logistique')],
  ],
  loisirs: [
    ['loisirs', words('parc promenade musee cinema plage stade maison_pays')],
    ['expos', (k) => k.startsWith('e_')],
    ['monuments', (k) => k.startsWith('m_')],
    ['objets', (k) => k.startsWith('o_')],
  ],
};
const inSub = (test, k) => (typeof test === 'function' ? test(k) : test.includes(k));
/** Sous-catégorie d'un bâtiment dans son onglet : « autres » pour ce qu'aucune liste ne nomme. */
export const subOf = (tab, k) => (SUBCATS[tab] ? SUBCATS[tab].find(([, test]) => inSub(test, k))?.[0] || 'autres' : '');
export const tabOfCat = (c) => Object.keys(TABS).find((tab) => TABS[tab].includes(c));
export const tabOf = (k) => { const tab = tabOfCat(pcCat(k)); return { tab, sub: subOf(tab, k) }; };
