// Marché : chaque prix monte et descend selon ce que les villes voisines vendent ou cherchent, et selon ce que le joueur vend ou achète.
// Rien n'est tiré au hasard pendant la partie : la même graine donne toujours les mêmes prix.
import { RES, RES_KEYS } from './data.js';
import { rng } from './world.js';
import { cycleOf, fixOf } from './cycles.js';

/** Villes voisines : ce qu'elles fabriquent fait baisser le prix, ce qu'elles cherchent le fait monter. */
export const TOWNS = {
  aurore: { makes: ['acier', 'charbon', 'aluminium', 'gaz', 'alliage', 'helium'], wants: ['repas', 'ble', 'vetements', 'pieces', 'lithium', 'bois'] },
  valclair: { makes: ['ble', 'repas', 'bois', 'fibres', 'vetements', 'plastique'], wants: ['outils', 'electronique', 'mobilier', 'gaz', 'acier', 'pierre'] },
  montrude: { makes: ['pierre', 'fer', 'cuivre', 'beton', 'sable', 'tungstene', 'niobium', 'lithium', 'bauxite'], wants: ['poutre', 'silicium', 'conducteur', 'charbon', 'fibres', 'plastique', 'aluminium'] },
};
export const TOWN_KEYS = Object.keys(TOWNS);
export const PHASE = 600; // une ville change d'humeur toutes les dix minutes
const SWING = 0.45; // écart de prix qu'une ville très active provoque
const TAU = 6; // minutes pour qu'un prix oublie ce que le joueur a vendu ou acheté
export const LOW = 0.4; export const TOP = 3;
const root = (S) => S.root || S;
const act = (S, i, n) => rng((root(S).seed || 1) + (i + 1) * 5003 + n * 7717)();
/** Activité d'une ville, de 0 à 1, qui passe doucement d'une phase à l'autre. */
export function mood(S, town, at = root(S).time) {
  const i = TOWN_KEYS.indexOf(town); const t = Math.max(0, at) + i * (PHASE / 3); const n = Math.floor(t / PHASE); const k = (t / PHASE - n) ** 2 * (3 - 2 * (t / PHASE - n)); return act(S, i, n) + (act(S, i, n + 1) - act(S, i, n)) * k;
}
const ORDER = Object.fromEntries(RES_KEYS.map((r, i) => [r, i]));
/** Prix du marché avant l'effet du joueur, autour de 1. */
export function trend(S, r, at = root(S).time) {
  let x = 1 + 0.06 * Math.sin(at / 420 + ORDER[r] * 1.7); for (const k of TOWN_KEYS) { const s = TOWNS[k].makes.includes(r) ? -1 : TOWNS[k].wants.includes(r) ? 1 : 0; if (s) x += s * SWING * (mood(S, k, at) - 0.35); } return Math.min(1.7, Math.max(0.6, x)); // les saisons, les nouvelles et les crises s'ajoutent ensuite
}
const near = new WeakMap(); // un prix sert plusieurs fois par seconde simulée
const trendNow = (S, r) => { const R = root(S); let c = near.get(R); if (!c || c.at !== R.time || c.seed !== R.seed) near.set(R, c = { at: R.time, seed: R.seed, v: {} }); return c.v[r] ??= trend(S, r) * cycleOf(S, r); };
/** Multiplicateur du prix d'un produit, effet du joueur compris. */
export const levelOf = (S, r) => fixOf(S, r)?.v ?? freeLevel(S, r);
/** Prix qu'aurait ce produit sans accord à prix fixe. */
export const freeLevel = (S, r) => Math.min(TOP, Math.max(LOW, trendNow(S, r) * (1 + (root(S).market?.p[r] || 0))));
export const newMarket = () => ({ p: {}, h: {}, sold: {}, at: 0 });

const deep = (r) => Math.max(1, RES[r].sale); // un produit très demandé supporte de plus gros volumes
/** Ce qu'une quantité vendue (positive) ou achetée (négative) fait au prix. */
export const push = (r, q) => (q > 0 ? (-0.22 * q) / (deep(r) * TAU) : (-0.8 * q) / (deep(r) * TAU));
export function moved(S, r, q) { const M = (root(S).market ??= newMarket()); M.p[r] = Math.min(2, Math.max(-0.6, (M.p[r] || 0) + push(r, q))); }
/** Prix moyen d'un échange fait d'un seul coup : une grosse quantité se vend moins bien, ou s'achète plus cher. */
export const slide = (S, r, q) => { const f = fixOf(S, r); if (f) return f.v; const a = levelOf(S, r); const p = root(S).market?.p[r] || 0; const b = Math.min(TOP, Math.max(LOW, trendNow(S, r) * (1 + Math.min(2, Math.max(-0.6, p + push(r, q)))))); return (a + b) / 2; };

// --- Renommée : plus la ville vend un produit, plus il devient connu et cher
export const FAME = [1500, 8000, 30000, 100000, 300000]; export const FAME_GAIN = 0.05;
export const fameOf = (S, r) => { const n = root(S).market?.sold[r] || 0; return FAME.filter((x) => n >= x).length; };
export const fameGain = (S, r) => 1 + FAME_GAIN * fameOf(S, r);

/** Avance d'un pas : les prix reviennent vers la tendance, et le graphique se souvient des vingt dernières minutes. */
export function market(S, F, dt) {
  const M = (S.market ??= newMarket()); const m = dt / 60; const back = Math.exp(-m / TAU);
  for (const r of RES_KEYS) {
    if (!RES[r].sale && !F.r[r].bought) { if (M.p[r]) M.p[r] *= back; continue; }
    const use = F.r[r].use; const out = (use.vente || 0) + (use.navire || 0) * 0.5; if (M.p[r]) M.p[r] *= back; if (Math.abs(M.p[r]) < 1e-4) delete M.p[r];
    if (out) moved(S, r, out * m); if (F.r[r].bought) moved(S, r, -F.r[r].bought * m); const all = (use.vente || 0) + (use.navire || 0) + (use.commande || 0) + (use.contrat || 0); if (all) M.sold[r] = (M.sold[r] || 0) + all * m * RES[r].price;
  }
  if (S.time - (M.at || 0) >= 100) { M.at = S.time; for (const r of RES_KEYS) if (RES[r].sale) { const h = (M.h[r] ??= []); h.push(Math.round(levelOf(S, r) * 100)); if (h.length > 12) h.shift(); } }
}
/** La ville qui pèse le plus sur ce prix en ce moment : { town, up }, ou null si aucune ne se détache. */
export function why(S, r) {
  let hit = null; for (const k of TOWN_KEYS) { const s = TOWNS[k].makes.includes(r) ? -1 : TOWNS[k].wants.includes(r) ? 1 : 0; const v = s * SWING * (mood(S, k) - 0.35); if (Math.abs(v) > 0.08 && Math.abs(v) > Math.abs(hit?.v || 0)) hit = { town: k, v, up: v > 0 }; } return hit;
}
/** Les meilleures ventes du moment : produits que les voisins cherchent, du plus cher au moins cher par rapport à l'habitude. */
export const hot = (S, list) => list.filter((r) => levelOf(S, r) > 1.15).sort((a, b) => levelOf(S, b) - levelOf(S, a));
