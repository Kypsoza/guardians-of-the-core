// Niveaux et effets. Un niveau ajoute un quart de production et coûte un peu moins cher qu'un nouveau bâtiment
// à production égale. Les effets des anciennes spécialités viennent des technologies de métier (core/family.js).
import { BUILDINGS, RES, LEVEL, MAX_LEVEL, storeOut } from './data.js';

export const SPEC_AT = [3, 6];
const PLANT = {
  biomasse: ['filtre', 'foyer'], centrale: ['filtre', 'foyer'], gaz: ['filtre', 'foyer'], incinerateur: ['filtre', 'foyer'], eolienne: ['pales', 'brise'], solaire: ['suiveur', 'accu'],
  barrage: ['chute', 'irrigue'], nucleaire: ['longue', 'chaleur'],
};
/** Matière en plus donnée par la spécialité « Sous-produit ». */
export const EXTRA = {
  carriere: 'sable', scierie: 'fibres', mine_fer: 'pierre', mine_cuivre: 'pierre', mine_charbon: 'pierre', mine_uranium: 'pierre', sabliere: 'pierre', ferme: 'fibres', ferme_fibres: 'ble', cuisine: 'ble', menuiserie: 'bois', cimenterie: 'sable', acierie: 'pierre',
  atelier: 'fer', textile: 'fibres', outillage: 'fer', mecanique: 'fer', verrerie: 'sable', electronique: 'cuivre', fonderie: 'fer', usine_t: 'deuterium', puits_gaz: 'charbon', biogaz: 'ble', mine_bauxite: 'fer', mine_lithium: 'pierre', mine_niobium: 'pierre', mine_tungstene: 'cuivre', usine_alu: 'fer', plasturgie: 'fibres', usine_he: 'gaz', impression: 'plastique', serre: 'fibres',
};
export const EXTRA_RATE = 0.2;
/** Les deux choix d'un bâtiment à ce palier, ou null s'il n'y en a pas. */
export function choices(type, at) {
  const d = BUILDINGS[type]; if (!d || d.homes || d.fixed || d.unique || d.partner || d.monument) return null;
  if (d.poll < 0) return at === 3 ? ['fleurs', 'allees'] : null;
  if (at === 3) return Object.keys(d.jobs || {}).length ? ['equipe', 'cadence'] : ['solide', 'cadence'];
  if (PLANT[type]) return PLANT[type]; if (d.out) return EXTRA[type] ? ['qualite', 'sous'] : ['qualite', 'econome'];
  return d.serv || d.service || d.pr ? ['econome', d.poll > 0 ? 'propre' : 'solide'] : null;
}
/** Le bâtiment a-t-il cet effet ? Gardé d'une ancienne partie (`kept`) ou donné par une technologie de métier (`got`). */
export const spec = (b, k) => !!(b.kept?.includes(k) || b.got?.includes(k));

const NONE = { out: 1, jobs: 1, upkeep: 1, use: 1, poll: 1, fuel: 1 };
const memo = new WeakMap(); // le même calcul revient des centaines de fois par seconde
/** Coefficients tirés de ces effets. À lire seulement : l’objet est partagé. */
export function gains(b) {
  if (!b.kept && !b.got) return NONE; const old = memo.get(b);
  if (old && old.kept === b.kept && old.got === b.got) return old.g;
  const g = gainsOf(b); memo.set(b, { kept: b.kept, got: b.got, g }); return g;
}
function gainsOf(b) {
  const g = { ...NONE }; const on = (k) => spec(b, k);
  // « Équipe réduite » : un bâtiment qui l'avait garde −30 %, la technologie de métier donne −20 %.
  if (b.kept?.includes('equipe')) g.jobs *= 0.7; else if (on('equipe')) g.jobs *= 0.8;
  if (on('cadence')) g.out *= 1.15; if (on('solide')) { g.upkeep *= 0.5; } if (on('econome')) { g.use *= 0.65; g.upkeep *= 0.75; }
  if (on('filtre') || on('propre')) g.poll *= 0.4; if (on('foyer')) g.out *= 1.2; if (on('pales') || on('suiveur') || on('chute')) g.out *= 1.25; if (on('longue')) g.fuel *= 0.6; if (on('fleurs')) g.poll *= 1.4;
  return g;
}
export const outOf = (b) => LEVEL.out(b.lvl) * gains(b).out;

// --- Prix d'un niveau
/** Valeur d'un bâtiment neuf, matériaux compris. */
export const worthOf = (type) => { const d = BUILDINGS[type]; return d.cost + Object.entries(d.mats || {}).reduce((n, [r, q]) => n + q * RES[r].price, 0); };
const CHEAP = 0.8; // un niveau coûte 80 % de ce que coûterait la même production dans un bâtiment neuf
const TIERS = [[2, []], [5, ['beton']], [8, ['acier', 'outils']], [10, ['pieces', 'electronique']]];
const costs = new Map();
/** Crédits et matériaux pour atteindre le niveau `next`. */
export function levelCost(type, next) {
  const id = `${type}${next}`; if (costs.has(id)) return costs.get(id); const d = BUILDINGS[type]; const gain = d.store || d.safe ? storeOut(next) - storeOut(next - 1) : LEVEL.out(next) - LEVEL.out(next - 1);
  const total = worthOf(type) * gain * (d.store || d.safe ? CHEAP * 0.6 : CHEAP); const list = TIERS.find(([n]) => next <= n)[1]; const mats = {}; let left = total;
  for (const r of list) { const q = Math.floor((total * 0.4) / list.length / RES[r].price); if (q) { mats[r] = q; left -= q * RES[r].price; } }
  const v = { cost: Math.max(5, Math.round(left / 5) * 5), mats }; costs.set(id, v); return v;
}
/** Améliorer tout un type en un geste coûte un quart de plus. */
export const GROUP = 1.25;
