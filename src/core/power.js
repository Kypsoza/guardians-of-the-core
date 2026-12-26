// Électricité : heure, soleil, vent, rivière, puis partage du courant. Tout passe par la route : un bâtiment relié est alimenté.
// Ordre d'utilisation : ce qui ne brûle rien (soleil, vent, eau, atome), puis le bois, le charbon, le gaz, puis les réserves, puis l'achat.
import { BUILDINGS } from './data.js';
import { rng } from './world.js';
import { SEASON_LENGTH } from './chapters.js';
import { spec, outOf } from './levels.js';

export const DAY = 480; // une journée dure huit minutes
const DAWN = 8; // une partie commence à 8 heures
const clock = (S) => (S.root || S).time || 0;
export const hourOf = (S, at = clock(S)) => (DAWN + (at / DAY) * 24) % 24;
const bell = (h, mid, w) => { const d = Math.min(Math.abs(h - mid), 24 - Math.abs(h - mid)); return Math.exp(-(d * d) / (2 * w * w)); };
/** Besoin des maisons au fil de la journée, 1 en moyenne : creux la nuit, petite pointe le matin, grande pointe le soir. */
export const homeCurve = (h) => (0.62 + 0.42 * bell(h, 8, 2) + 0.75 * bell(h, 20, 2.4)) / 0.9;
export const PEAK = homeCurve(20);
/** Soleil, de 0 (nuit) à 1 (midi). */
export const sunAt = (h) => (h <= 6 || h >= 19 ? 0 : Math.sin(((h - 6) / 13) * Math.PI) ** 0.8);
const seasonAt = (time) => Math.floor(time / SEASON_LENGTH) % 4;
const SUNNY = [1, 1.1, 0.95, 0.75]; const WET = [1.1, 0.75, 0.95, 1.05]; const WINDY = [0.4, 0.3, 0.45, 0.6]; // printemps, été, automne, hiver
const BREATH = 80; // secondes entre deux changements de vent
const gust = (S, n) => { const x = rng(((S.root || S).seed || 1) + n * 7919)(); const w = WINDY[seasonAt(n * BREATH)]; return x < w ? 3 : x < w + 0.38 ? 2 : 1; };
/** Force du vent : 1 faible, 2 moyen, 3 fort. */
export const windOf = (S, at = clock(S)) => gust(S, Math.floor(at / BREATH));
const FORCE = [0, 0.25, 0.65, 1];
const windAt = (S, at) => { const n = Math.floor(at / BREATH); const k = Math.min(1, (at - n * BREATH) / 12); const a = FORCE[gust(S, Math.max(0, n - 1))]; const b = FORCE[gust(S, n)]; return a + (b - a) * k; };
export const riverAt = (S, at = clock(S)) => WET[seasonAt(at)];
/** Part de la puissance disponible à cet instant pour une source gratuite, et sa moyenne sur une journée. */
export function sourceNow(S, b, at = clock(S)) {
  const k = BUILDINGS[b.type].source; if (k === 'soleil') return sunAt(hourOf(S, at)) * SUNNY[seasonAt(at)]; if (k === 'vent') return Math.max(spec(b, 'brise') ? 0.5 : 0, windAt(S, at)); if (k === 'large') return 0.55 + 0.45 * windAt(S, at); if (k === 'riviere') return riverAt(S, at); return 1;
}
const MEAN = { soleil: 0.36, vent: 0.65, riviere: 0.95, large: 0.85 };
export const sourceMean = (b) => (BUILDINGS[b.type].source === 'vent' && spec(b, 'brise') ? 0.75 : MEAN[BUILDINGS[b.type].source] ?? 1);

// --- Réserves et ligne vers les voisins
/** Énergie gardée au plus, et puissance d'entrée ou de sortie. */
export function storageOf(b) {
  const d = BUILDINGS[b.type].cell; const x = outOf(b); if (d) return { size: d.size * x, rate: d.rate * x }; if (b.type === 'solaire' && spec(b, 'accu')) return { size: 25 * x, rate: 12 * x }; return null;
}
export const LOSS = 0.9; // une réserve rend 90 % de ce qu'on y met
export const LINE = { max: 10, step: 25, base: 20 };
export const lineCap = (S) => LINE.base + LINE.step * ((S.grid?.lvl || 1) - 1);
export const linePrice = (S) => Math.round((900 * 1.7 ** ((S.grid?.lvl || 1) - 1)) / 50) * 50;
/** Prix du courant chez les voisins, par unité et par minute : cher le soir, bon marché la nuit et à midi. */
export const powerPrice = (S, at = clock(S)) => { const h = hourOf(S, at); return 1.1 * (0.75 + 0.75 * bell(h, 20, 2.4) + 0.25 * bell(h, 8, 2) - 0.2 * bell(h, 13, 2.5)); };
export const SELL_PART = 0.5; // les voisins reprennent le courant à moitié prix
export const newGrid = () => ({ lvl: 1, buy: true, sell: true });

export const GROUPS = ['maisons', 'vital', 'usines', 'chantier'];
export const groupOf = (d) => (d.essential ? 'vital' : 'usines');
const MERIT = { biomasse: 1, centrale: 2, gaz: 3 };

/**
 * Partage du courant à un instant donné.
 * `plants` : [{ b, q }] avec q la puissance prête, combustible compris. `asks` : besoin de chaque groupe, [sûr, surplus].
 * `soft` : besoin des machines qui n'utilisent que le courant en trop. Renvoie ce que chacun donne et reçoit.
 */
export function dispatch(S, { plants, asks, first = 0, soft, base, m, cells }) {
  const need = GROUPS.reduce((n, g) => n + asks[g][0] + asks[g][1], first); const load = new Map(); let left = Math.max(0, need - base); let spare = Math.max(0, base - need); let freeSpare = 0; const burn = [];
  const free = plants.filter((p) => !MERIT[p.b.type]); const total = free.reduce((n, p) => n + p.q, 0); const k = total > 0 ? Math.min(1, left / total) : 0;
  for (const p of free) load.set(p.b.id, k); left -= total * k; freeSpare = total * (1 - k);
  for (const rank of [1, 2, 3]) { const g = plants.filter((p) => MERIT[p.b.type] === rank); const sum = g.reduce((n, p) => n + p.q, 0); if (!sum) continue; const x = Math.min(1, left / sum); left -= sum * x; for (const p of g) { load.set(p.b.id, x); burn.push([p, p.q * (1 - x)]); } }
  const size = cells.reduce((n, c) => n + c.size, 0); const rate = cells.reduce((n, c) => n + c.rate, 0); const held = Math.min(size, S.charge || 0); let batt = 0;
  if (left > 1e-6 && rate) { batt = -Math.min(left, rate, held / m); left += batt; }
  let bought = 0; if (left > 1e-6 && S.grid?.buy !== false && (S.root || S).credits > 0) { bought = Math.min(left, lineCap(S)); left -= bought; }
  // Courant en trop : les réserves d'abord, puis l'hydrogène, puis la vente. Le combustible ne sert qu'à garder une réserve de sécurité.
  let over = freeSpare; if (over > 0 && rate && batt === 0) { const x = Math.min(over, rate, Math.max(0, size - held) / m / LOSS); batt += x; over -= x; }
  if (batt >= 0 && left <= 1e-6 && held < size * 0.5) for (const [p, room] of burn) { const x = Math.min(room, rate - batt, Math.max(0, size * 0.5 - held) / m / LOSS); if (x > 0) { batt += x; load.set(p.b.id, load.get(p.b.id) + x / p.q); } }
  const softGot = Math.min(soft, over); over -= softGot; const sold = S.grid?.sell === false ? 0 : Math.min(over, lineCap(S)); over -= sold;
  const used = freeSpare - over; if (total > 0) for (const p of free) load.set(p.b.id, load.get(p.b.id) + used / total);
  // Qui est servi quand il en manque : les besoins sûrs d'abord, dans l'ordre choisi par le joueur, puis le surplus des usines.
  let have = need - Math.max(0, left); const firstGot = first > 0 ? Math.min(1, have / first) : 1; have -= first * firstGot; const got = {}; for (const g of GROUPS) got[g] = [0, 0];
  for (const i of [0, 1]) for (const g of S.order || GROUPS) { const x = Math.min(asks[g][i], have); got[g][i] = x; have -= x; }
  const ready = base + plants.reduce((n, p) => n + p.q, 0) + Math.min(rate, held / m) + (S.grid?.buy !== false ? lineCap(S) : 0);
  return { need, load, short: Math.max(0, left), batt, held, size, rate, bought, sold, got, firstGot, ready, soft, softGot, waste: over, spare };
}
