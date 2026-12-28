// Prévision du chantier : la suite de l'étape, jouée sur une copie. Les vraies règles du fret (fret.js) font voyager les pièces ; la ville garde son rythme actuel.
// Rien n'est dépensé ni modifié dans la partie. Une date donnée ici tient compte des voyages, des pièces entières, des réserves et de la réception.
import { stageAt } from './data.js';
import { siteRate, capFor } from './economy.js';
import { fretAsks, fretTick } from './fret.js';

const EPS = 1e-9; const copy = (o) => JSON.parse(JSON.stringify(o ?? null, (k, v) => (v === Infinity ? 1e15 : v)));
export const STEP = 30; export const SPAN = 9 * 3600; // secondes de jeu : pas, et durée regardée au plus
/** Débit propre à la ville, par minute, une fois servis les habitants et les usines. Le chantier, le fret et les ventes sont comptés ailleurs. */
export function cityNet(S, r, mul = 1) {
  const F = S.flow.r[r]; const u = F.use; const eat = Math.max(0, F.used - (u.chantier || 0) - (u.fret || 0) - (u.vente || 0) - (u.navire || 0) - (u.commande || 0)); const full = S.stock[r] >= capFor(S, r) - 0.5; return (F.abroad ? 0 : (full ? Math.max(F.made, F.cap) : F.made) * mul) - eat;
}
/** Joue l'étape en cours. `change` : { lvl: { inde: 4 }, line: { id, n, mode }, on: [pays], mul: { beton: 1.2 }, pick: { land, at, k } }. Renvoie { at: { r: secondes }, end, stock }. */
export function ahead(S, change = {}, span = SPAN) {
  const st = stageAt(S); if (!st || S.land || S.prep != null) return null; const T = { ...S, stock: { ...S.stock }, site: { ...S.site }, made: { ...S.made }, flags: { fret1: 1 }, partners: copy(S.partners) || {}, partnerStocks: copy(S.partnerStocks) || {}, freightLines: copy(S.freightLines) || [], manifests: copy(S.manifests) || [] };
  for (const [k, n] of Object.entries(change.lvl || {})) if (T.partners[k]) T.partners[k].lvl = n; for (const k of change.on || []) if (T.partners[k]) delete T.partners[k].off; if (change.pick) { const P = T.partners[change.pick.land]; P.picks = { ...P.picks, [change.pick.at]: change.pick.k }; } if (change.line) { const l = T.freightLines.find((x) => x.id === change.line.id); if (l) Object.assign(l, change.line); } if (change.open) T.freightLines.push({ id: -1, on: true, load: {}, next: T.time + 20, ...change.open });
  const cap = siteRate(S); const gain = 1 + Math.max(0, S.perk?.chantier || 0); const need = Object.entries(st.need); const at = {}; const open = S.feedSite && !S.siteFar; const m = STEP / 60; const goods = new Set(need.map(([r]) => r)); for (const l of T.freightLines) if (l.from === 'cadarache') for (const r of Object.keys(S.flow.r)) if (S.flow.r[r].use) goods.add(r);
  const net = new Map([...goods].map((r) => [r, cityNet(S, r, change.mul?.[r] || 1)])); const top = new Map([...goods].map((r) => [r, capFor(S, r)])); for (const [r, q] of need) if (q - (T.site[r] || 0) <= 0.01) at[r] = 0;
  let quiet = 0; let last = ''; let t = 0; const dry = {}; // ce qui s'épuise en route
  while (t < span && Object.keys(at).length < need.length) {
    t += STEP; T.time += STEP; const ship = {}; for (const [r, v] of net) if (v) { const s = T.stock[r]; T.stock[r] = Math.max(0, v > 0 && Number.isFinite(top.get(r)) ? Math.max(s, Math.min(top.get(r), s + v * m)) : s + v * m); }
    for (const x of fretAsks(T, m)) { const free = Math.max(0, T.stock[x.r] - x.keep); const q = Math.min(x.rate * m, free); if (free < 0.5 && dry[x.r] === undefined) dry[x.r] = t; else if (free > 5) delete dry[x.r]; if (q > EPS) { T.stock[x.r] -= q; (ship[x.line] ||= {})[x.r] = (ship[x.line][x.r] || 0) + q; } }
    if (open) for (const [r, q] of need) { const left = q - (T.site[r] || 0); if (left <= 0.01) continue; const x = Math.min(cap * m, left, Math.max(0, T.stock[r] - (S.aside?.[r] || 0))); if (x > EPS) { T.stock[r] -= x; T.site[r] = (T.site[r] || 0) + Math.min(x * gain, left); } if (q - T.site[r] <= 0.01) at[r] = t; }
    fretTick(T, STEP, ship, []);
    if ((t / STEP) % 60 === 0) { const now = need.map(([r]) => (T.site[r] || 0).toFixed(2)).join(); quiet = now === last ? quiet + 1 : 0; last = now; if (quiet > 1) break; } // une heure sans rien recevoir : personne n'arrive plus
  }
  return { at: Object.fromEntries(need.map(([r]) => [r, at[r] ?? Infinity])), end: need.length ? Math.max(...need.map(([r]) => at[r] ?? Infinity)) : 0, made: T.made, dry };
}
