// Distance entre un atelier et son entrepôt le plus proche, par la route des camions. Une perte légère, appliquée une seule fois à la cadence.
import { BUILDINGS, N, SITE_ROAD } from './data.js';
import { key, inside, around, wideOf, tallOf } from './world.js';
import { freightNet } from './roads.js';
import { openMap } from './ten.js';

/** Pleine cadence jusqu'à `free` cases, puis un point de moins toutes les deux cases, jamais plus de `max`. */
export const HAUL = { free: 12, step: 2, max: 10 };
export const lossAt = (d) => (d == null ? HAUL.max : Math.min(HAUL.max, Math.max(0, d - HAUL.free) / HAUL.step)) / 100;
/** Les distances comptent dans les parties nouvelles, et dans une ancienne ville quand le joueur les active. */
export const haulOn = (S) => !S.land && !S.grace && (openMap(S) || !!S.flags?.distances);
/** Un entrepôt ouvert : relié, en marche. La mairie sert de premier dépôt ; une ville commencée sans mairie a le sien à l'entrée de la région. */
export const isDepot = (b) => !!(BUILDINGS[b.type].store || b.type === 'mairie') && !b.far && !b.paused && !b.susp && !b.raw;
/** Seuls les ateliers et les récoltes comptent. Repas, eau, soins et secours n'y perdent jamais rien. */
export const hauls = (b) => { const d = BUILDINGS[b.type]; return !!d.out && !d.essential && !d.partner; };
const doors = (net, b) => around(b.c, b.r, wideOf(b), tallOf(b)).map(([c, r]) => key(c, r)).filter((k) => net.has(k));
/** Cases de route jusqu'au dépôt le plus proche, depuis chaque case du réseau. `extra` : entrepôt que l'on est en train de poser. */
export function depotMap(S, extra = null) {
  const net = freightNet(S); const d = new Map(); let edge = []; const from = (k) => { if (!d.has(k)) { d.set(k, 0); edge.push(k); } }; const list = S.buildings.filter(isDepot); if (extra) list.push(extra); for (const b of list) for (const k of doors(net, b)) from(k); const gate = key(SITE_ROAD.c, SITE_ROAD.r); if (net.has(gate) && !S.buildings.some((b) => b.type === 'mairie')) from(gate);
  for (let n = 1; edge.length; n += 1) { const next = []; for (const k of edge) { const c = k % N; const r = (k - c) / N; for (const [x, y] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) { const q = key(x, y); if (inside(x, y) && net.has(q) && !d.has(q)) { d.set(q, n); next.push(q); } } } edge = next; }
  return d;
}
/** Distance d'un bâtiment, ou null si aucun dépôt n'est accessible. */
export function haulOf(S, b, map = depotMap(S)) { let best = null; for (const [c, r] of around(b.c, b.r, wideOf(b), tallOf(b))) { const v = map.get(key(c, r)); if (v != null && (best == null || v < best)) best = v; } return best; }
/** `was.haul` : perte d'une mine avant que la région ne change. Son relais de route la garde à ce niveau, tant que le joueur ne la déplace pas. */
export function settleHaul(S) {
  if (!haulOn(S)) { for (const b of S.buildings) if (b.haul) delete b.haul; return; } const l = S.buildings.filter(hauls); if (!l.length) return; const map = depotMap(S);
  for (const b of l) { const v = b.far ? 0 : Math.min(lossAt(haulOf(S, b, map)), b.was?.haul ?? 1); if (v) b.haul = v; else delete b.haul; }
}
/** Diagnostic d'une ville : ateliers trop loin, perte moyenne, et ceux que rien ne dessert. */
export function haulView(S, extra = null) { const map = depotMap(S, extra); const l = S.buildings.filter((b) => hauls(b) && !b.far).map((b) => { const d = haulOf(S, b, map); return { b, d, v: Math.min(lossAt(d), b.was?.haul ?? 1) }; }); const slow = l.filter((x) => x.v > 0).sort((a, z) => z.v - a.v); return { all: l.length, slow, none: l.filter((x) => x.d == null).length, mean: l.length ? l.reduce((n, x) => n + x.v, 0) / l.length : 0, map }; }
/** Ateliers qui gagneraient à cet entrepôt : [{ b, gain }]. */
export function haulGain(S, extra) { const was = depotMap(S); const now = depotMap(S, extra); return S.buildings.filter((b) => hauls(b) && !b.far).map((b) => ({ b, gain: Math.min(lossAt(haulOf(S, b, was)), b.was?.haul ?? 1) - Math.min(lossAt(haulOf(S, b, now)), b.was?.haul ?? 1) })).filter((x) => x.gain > 0.0005).sort((a, z) => z.gain - a.gain); }
