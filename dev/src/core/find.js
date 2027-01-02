// Recherche dans le jeu, sans réseau : bâtiments, produits, pages, outils, problèmes. Elle trouve aussi les anciens noms et les fautes d'accent.
import { BUILDINGS, RES, RES_KEYS } from './data.js';
import { TEXTS, t } from './i18n.js';
import { PAGES, PAGE_KEYS, CATS, shelf } from './nav.js';

export const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();
const SMALL = new Set('de du des la le les un une et a au aux l d en mon ma mes ton ta tes the of my to an is are i il y'.split(' '));
/** Mots qui disent un manque : on cherche alors ce qui manque, et sa cause passe devant. */
const LACK = new Set('pas plus manque manquant sans rien aucun arret arrete vide lent bloque no not without missing lack stopped empty slow stuck'.split(' '));
const words = (s) => norm(s).split(' ').filter((w) => w && !SMALL.has(w));
const both = (k) => TEXTS[k] || [k, k];

/** Autres mots pour les mêmes choses, dans les deux langues. */
const MORE_TYPE = { marche: 'marche commerce market shop', entrepot: 'stockage depot reserve storage', depot: 'depot stockage matieres dangereuses coffre storage hazardous', bus: 'depot autobus transport en commun', tramway: 'depot tram', comptoir: 'commerce exporter vendre export trade', cuisine: 'cantine nourriture manger food canteen', ferme: 'champ cereales nourriture fields food', residence: 'logement quartier immeuble tour house flat housing', caserne: 'incendie feu fire', labo: 'recherche science points laboratory', clinique: 'sante hopital health hospital', ecole: 'savoirs education', pompe: 'eau water', tri: 'dechets poubelle waste', maintenance: 'reparer entretien usure repair', parc: 'air pollution arbres trees' };
const MORE_PAGE = { nouveautes: 'nouveau version mise a jour changement reprendre ou en etais je update changes resume',
  habitants: 'population emploi travail metier chomage impots bonheur people work job happiness', services: 'reseau eau dechets entretien network water waste', courant: 'electricite energie centrale batterie coupure power electricity blackout', transports: 'transport bus tram train voyageurs', conseil: 'loi voter election mairie law vote', bilan: 'argent credits impots depenses revenus solde money tax income', stocks: 'reserve stockage entrepot ressources matieres storage resources', commerce: 'marche vendre acheter prix commerce market sell price', contrats: 'contrat client livraison exposition contract deal', batiments: 'usine atelier liste factory list', equipe: 'directeur equipe garance bastien director team', responsables: 'equipe responsable recruter manager team hire', defis: 'defi objectif recompense trophee challenge reward', jeux: 'jeu arcade game', alertes: 'probleme alerte problem warning', etape: 'chantier iter etape prerequis step', iter: 'essai plasma allumage tir batterie geante shot', projets: 'projet apres plasma project', grands: 'programme espace ocean desert energie fusee lune space moon', starts: 'startup start up investir entreprise invest', pays: 'inde russie japon coree chine etats unis allemagne europe partenaire accord contrat piece paroi agreement partner country', plan: 'douze etapes liste 12 steps', carte: 'monde carte pays world map', fret: 'ligne convoi bateau navire camion avion livraison chargement transport freight ship line cargo', voisins: 'maire diplomatie voisin aurore valclair hector mayor diplomacy', lieux: 'visite vue 3d visit',
};
/** Outils de tracé et de carte : le geste, puis son nom et ses autres mots. */
export const TOOLS = { clear: { act: 'clearland', icon: 'tree', name: 'cl_t', d: 'cl_d', words: 'defricher foret bois arbre raser terrain libre clear forest' }, quarter: { act: 'quarter', icon: 'home', name: 'tl_quarter', d: 'tl_quarter_d', words: 'quartier zone logement maison parcelle district housing plot' }, shopzone: { act: 'shopzone', icon: 'boutique', name: 'tl_shopzone', d: 'tl_shopzone_d', words: 'marche commerce boutique artisanat zone shop market', from: 1 }, roads: { act: 'roads', icon: 'route', name: 'tl_roads', d: 'tl_roads_d', words: 'route rue avenue pieton boulevard pont tunnel road bridge' }, layers: { act: 'layers', icon: 'calques', name: 'tl_layers', d: 'tl_layers_d', words: 'calque fertile gisement pollution carte layer soil deposit' } };
/** Symptômes : ce que le joueur écrit quand quelque chose ne va pas, et l'écran qui en montre la cause. */
export const TROUBLES = {
  repas: { icon: 'repas', go: ['res', 'repas'], words: 'pas de repas faim manger nourriture famine no meals hungry food' },
  chomage: { icon: 'o', go: ['open', 'habitants'], words: 'chomage chomeur sans travail emploi unemployment no work jobs' },
  bateau: { icon: 'convoi', go: ['open', 'fret'], words: 'bateau vide navire vide convoi vide retour vide empty ship empty convoy' },
  argent: { icon: 'credits', go: ['open', 'bilan'], words: 'plus argent deficit perd de l argent solde negatif faillite losing money broke' },
  arret: { icon: 'zzz', go: ['stopped', ''], words: 'usine arretee batiment arret en panne ralenti stopped building factory broken slow' },
  courant: { icon: 'courant', go: ['open', 'courant'], words: 'coupure de courant panne noir electricite manque blackout no power' },
  eau: { icon: 'eau', go: ['open', 'services'], words: 'pas d eau manque eau no water' },
  chantier: { icon: 'site', go: ['open', 'etape'], words: 'chantier bloque lent iter avance pas etape site stuck' },
  plein: { icon: 'stock', go: ['open', 'stocks'], words: 'stock plein entrepot plein full storage' },
  piece: { icon: 'paroi', go: ['open', 'etape'], words: 'ou est ma piece paroi en route livraison where is my part' },
};

/** Ce que l'on fabrique avec la production d'un bâtiment : chercher « repas » montre aussi la ferme. */
const NEXT = Object.fromEntries(Object.entries(BUILDINGS).map(([k, d]) => { const mine = Object.keys(d.out || {}); return [k, mine.length ? Object.assign({}, ...Object.values(BUILDINGS).filter((x) => !x.partner && !x.land && mine.some((r) => x.in?.[r])).map((x) => x.out)) : {}]; }));
const hidden = (S, k) => { const d = BUILDINGS[k]; return !!(d.partner || d.nation || d.auto && k !== 'boutique' || (d.item && !S.items?.includes(k)) || (d.land && d.land !== S.land)); };
/** Tout ce qui se cherche. `extra` : fiches d'aide et nouveautés, ajoutées par leurs propres modules. */
export function entries(S, extra = []) {
  const l = [];
  for (const k of Object.keys(BUILDINGS)) { if (hidden(S, k) || !shelf(k)) continue; const d = BUILDINGS[k]; const near = Object.keys({ ...d.out, ...d.serv, ...d.in, ...NEXT[k] }); l.push({ id: `type:${k}`, kind: 'type', key: k, name: k, words: `${MORE_TYPE[k] || ''} ${d.cat === 'artisanat' ? 'artisanat atelier crafts' : ''}`, near: near.flatMap((r) => both(RES[r] ? `r_${r}` : `v_${r}`)).join(' '), go: ['type', k] }); }
  for (const r of RES_KEYS) if (!RES[r].part || S.stage > 2) l.push({ id: `res:${r}`, kind: 'res', key: r, name: `r_${r}`, words: '', near: '', go: ['res', r] });
  for (const k of PAGE_KEYS) l.push({ id: `page:${k}`, kind: 'page', key: k, name: `pg_${k}`, words: MORE_PAGE[k] || '', near: (PAGES[k].was || []).join(' '), go: ['open', k] });
  for (const k of Object.keys(CATS)) l.push({ id: `cat:${k}`, kind: 'cat', key: k, name: `cx_${k}`, words: k === 'production' ? 'artisanat produits crafts goods' : '', near: '', go: ['shelf', k] });
  for (const [k, x] of Object.entries(TOOLS)) l.push({ id: `tool:${k}`, kind: 'tool', key: k, name: x.name, words: x.words, near: '', go: [x.act, ''] });
  for (const [k, x] of Object.entries(TROUBLES)) l.push({ id: `fix:${k}`, kind: 'fix', key: k, name: `fz_${k}`, words: x.words, near: '', go: x.go });
  return [...l, ...extra];
}
const hits = (list, w) => list.some((x) => x === w || (w.length > 2 && x.startsWith(w)) || (w.length > 4 && x.length > 3 && w.startsWith(x)));
/** Résultats, du plus proche au plus lointain. Le nom exact passe toujours devant une association. */
export function search(S, query, extra = [], max = 14) {
  const q = norm(query); if (!q) return []; const all = words(query); const lack = all.some((w) => LACK.has(w)); const ask = all.filter((w) => !LACK.has(w)); if (!all.length) return [];
  const out = [];
  for (const e of entries(S, extra)) {
    const names = both(e.name).map(norm); const nw = names.flatMap((n) => n.split(' ')); const ww = words(e.words); const aw = words(e.near); const want = ask.length ? ask : all;
    let v = names.includes(q) || names.includes(want.join(' ')) ? 100 : names.some((n) => q.length > 2 && n.startsWith(q)) ? 88 : want.every((w) => hits(nw, w)) ? 74 : want.every((w) => hits(ww, w) || hits(nw, w)) ? 56 : want.every((w) => hits(aw, w) || hits(ww, w) || hits(nw, w)) ? 26 : 0;
    if (!v) continue; if (e.kind === 'fix') v += lack || !ask.length ? 60 : all.length === 1 && (norm(both(e.name)[0]).includes(q) || e.words.startsWith(q)) ? 24 : -20; else if (lack && e.kind === 'res') v += 6; if (e.kind === 'help') v -= 8; if (e.kind === 'cat') v += v > 50 && v < 80 ? 12 : -6;
    out.push({ ...e, score: v });
  }
  return out.sort((a, b) => b.score - a.score || t(a.name).localeCompare(t(b.name))).slice(0, max);
}
