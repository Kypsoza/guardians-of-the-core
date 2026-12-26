// Démontage d'ITER : six étapes, trois sortes de déchets, des convois, puis un terrain rendu avec un anneau de pierre.
// Chaque étape est un projet (chapters.js) : ce fichier ajoute les déchets et ce qui se passe après.
import { DECOM_KEYS } from './chapters.js';

export const STEP_COST = 20000; export const LOW_MAX = 20; export const HIGH_MAX = 12; export const ROAD = 75; // un convoi reste 75 secondes sur la route
export const PARK_WAIT = 1800; export const PARK_COST = 5000; export const PARK_PERK = { foyers: 0.05, joie: 3 };
const PACK = 3; const BOX = 0.5; // déchets peu radioactifs emballés par minute, et béton utilisé pour chacun
/** Ce que chaque étape produit sur toute sa durée : peu radioactif, très radioactif, et matières qui repartent en ville. */
export const WASTE = {
  d_vider: { low: 12, high: 6, back: { cuivre: 40 } }, d_coeur: { low: 20, high: 34, back: { acier: 60 } }, d_aimants: { low: 16, high: 10, back: { conducteur: 60, cuivre: 120, acier: 150 } },
  d_froid: { low: 10, high: 3, back: { acier: 250, aluminium: 60 } }, d_batiments: { low: 14, high: 3, back: { acier: 200, pierre: 300, beton: 60 } }, d_terrain: { low: 8, high: 0, back: { pierre: 200 } },
};
export const newDecom = () => ({ low: 0, high: 0, normal: 0, boxed: 0, sent: 0, road: 0, auto: false, trips: 0 });
export const siteFree = (S) => (S.done || []).includes('d_terrain');
/** Étape de démontage en cours ou finie, de 0 à 6, et sa part faite : sert au dessin. */
export function decomAt(S) { if (!S.decom) return null; const n = DECOM_KEYS.filter((k) => S.done.includes(k)).length; const cur = DECOM_KEYS.includes(S.project) ? S.hold : S.shelf?.[DECOM_KEYS[n]]?.hold || 0; return { n, part: n < 6 ? Math.min(1, cur / STEP_TIME) : 0 }; }
export const STEP_TIME = 1200;
export const wasteOk = (S) => S.decom.low < LOW_MAX && S.decom.high < HIGH_MAX;
/** Une seconde de travail produit sa part de déchets ; les matières saines repartent dans les stocks tant qu'il y a de la place. */
export function wasteStep(S, id, dt, room) {
  const w = WASTE[id]; const D = S.decom; if (!w || !D) return; const k = dt / STEP_TIME; D.low += w.low * k; D.high += w.high * k; for (const [r, q] of Object.entries(w.back)) { D.normal += q * k; const x = Math.min(q * k, room(r)); if (x > 0) S.stock[r] += x; }
}
/** Emballage dans le béton et arrivée des convois : continue même quand rien ne se démonte. */
export function haul(S, dt, ev) {
  const D = S.decom; if (!D) return; if (D.low > 0 && S.stock.beton > 0) { const x = Math.min(D.low, (PACK * dt) / 60, S.stock.beton / BOX); D.low -= x; D.boxed += x; S.stock.beton -= x * BOX; }
  if (D.road && S.time >= D.road) { D.road = 0; ev.push({ type: 'convoi_ok', n: D.on }); D.on = 0; } if (D.auto && D.high >= HIGH_MAX * 0.75) sendConvoy(S);
  if (siteFree(S)) { D.free ??= S.time; if (!D.told && S.time >= D.free + PARK_WAIT) { D.told = true; ev.push({ type: 'terrain_libre' }); } }
}
export const PAY = [500, 1500, 3000, 5000]; // ce que verse le stockage national selon l'escorte
/** Fait partir les déchets très radioactifs vers le stockage national. `stars` : escorte menée par le joueur. */
export function sendConvoy(S, stars = null) { const D = S.decom; if (!D || D.road || D.high < 1) return { error: 'type' }; const n = D.high; D.high = 0; D.sent += n; D.on = Math.round(n); D.trips += 1; D.road = S.time + ROAD; const cr = PAY[stars ?? 0]; S.credits += cr; return { ok: true, cr }; }
export const parkLeft = (S) => (S.decom?.free == null ? Infinity : Math.max(0, S.decom.free + PARK_WAIT - S.time));
