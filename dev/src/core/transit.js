// Transports : le joueur trace les voies, le reste se gère tout seul. Bus, trams et trains emmènent les habitants ;
// les trains et les trams portent aussi le fret des usines qu'ils longent. Aucun transport n'est obligatoire.
import { BUILDINGS, LEVEL, N } from './data.js';
import { avenueBus } from './roads.js';
import { wideOf, tallOf, gapOf, around, key, railError, railKinds } from './world.js';

/** `price` : crédits par case. `near` : distance servie, en cases. `fret` : gain des usines servies. */
export const LINES = { train: { price: 30, deep: 3, near: 6, fret: 0.08, from: 6, stop: 'gare' }, tram: { price: 20, near: 3, fret: 0.04, from: 5, stop: 'tramway' } };
export const LINE_KEYS = Object.keys(LINES); export const BACK = 0.5; // part rendue quand on enlève une voie
export const GAIN = { joie: 10, usines: 0.06, extraction: 0.06 }; // ville entièrement servie
const field = { train: 'rails', tram: 'trams' };
export const trackOf = (S, k) => S[field[k]] || [];
const beside = (k) => { const c = k % N; const o = []; if (c) o.push(k - 1); if (c < N - 1) o.push(k + 1); if (k >= N) o.push(k - N); if (k < N * (N - 1)) o.push(k + N); return o; };
const open = (b) => !b.far && !b.paused && !b.susp;

/** Voies en service : { k, cells, stops }. Un train relie au moins deux gares, un tram part de son dépôt. */
export function linesOf(S) {
  const out = []; if (S.land) return out;
  for (const k of LINE_KEYS) {
    const all = new Set(trackOf(S, k)); const seen = new Set(); const stops = S.buildings.filter((b) => b.type === LINES[k].stop);
    for (const a of all) {
      if (seen.has(a)) continue; const cells = [a]; seen.add(a); for (let i = 0; i < cells.length; i += 1) for (const n of beside(cells[i])) if (all.has(n) && !seen.has(n)) { seen.add(n); cells.push(n); }
      const on = new Set(cells); const at = stops.filter((b) => open(b) && around(b.c, b.r, wideOf(b), tallOf(b)).some(([c, r]) => on.has(key(c, r)))); out.push({ k, cells, stops: at.map((b) => b.id), on: k === 'train' ? at.length > 1 : at.length > 0 && cells.length >= 6 });
    }
  }
  return out;
}
/** Distance d'un bâtiment à la case la plus proche d'une liste. */
const gapTo = (b, cells) => { let d = 99; for (const k of cells) { const c = k % N; const r = (k - c) / N; d = Math.min(d, gapOf(b, c, r, 1, 1) + 1); if (d <= 1) break; } return d; };
const FREIGHT = new Set(['vivres', 'extraction', 'industrie', 'artisanat']);
/** Relit le réseau après une pose, un tracé ou une pause : quelles usines et quelles maisons sont servies. */
export function settleLines(S) {
  if (S.land) return; const lines = linesOf(S); const live = lines.filter((l) => l.on); S.lines = live.map((l) => ({ k: l.k, n: l.cells.length, stops: l.stops }));
  const spots = live.map((l) => [l.k, l.k === 'train' ? l.stops.flatMap((id) => { const b = S.buildings.find((x) => x.id === id); return around(b.c, b.r, wideOf(b), tallOf(b)).map(([c, r]) => key(c, r)); }) : l.cells]);
  for (const b of S.buildings) {
    const cat = BUILDINGS[b.type].cat; const homes = BUILDINGS[b.type].homes; if (!homes && !FREIGHT.has(cat)) continue; let best = 0; let ride = ''; for (const [k, cells] of spots) if (gapTo(b, cells) <= LINES[k].near) { if (homes) ride = k === 'train' || !ride ? k : ride; else best = Math.max(best, LINES[k].fret); }
    if (b.was?.fret && live.length) best = Math.max(best, b.was.fret); if (best) b.fret = best; else delete b.fret; if (ride) b.ride = ride; else delete b.ride;
  }
}
/** Habitants transportés, par moyen. */
export function riders(S, live, boost = 1) {
  const pop = { train: 0, tram: 0, all: 0 }; for (const b of S.buildings) if (BUILDINGS[b.type].homes) { const n = live(S, b); pop.all += n; if (b.ride) pop[b.ride] += n; }
  const cap = (type) => S.buildings.reduce((n, b) => n + (b.type === type && open(b) ? BUILDINGS[type].ride * LEVEL.out(b.lvl) : 0), 0) * boost;
  const on = (k) => (S.lines || []).some((l) => l.k === k); const train = on('train') ? Math.min(pop.train, cap('gare')) : 0; const tram = on('tram') ? Math.min(pop.tram + pop.train - train, cap('tramway')) : 0; const rest = pop.all - train - tram; const own = Math.min(rest, cap('bus')); const street = Math.min(rest - own, avenueBus(S, live).cap * boost); const bus = own + street; // un habitant déjà transporté n'est jamais recompté
  const moved = train + tram + bus; return { train, tram, bus, street, moved, pop: pop.all, cov: pop.all ? moved / pop.all : 0 };
}
/** Avantages de la ville servie, lus par `perksOf`. */
export const movePerk = (S) => { const v = S.move || 0; return v > 0.01 ? { joie: GAIN.joie * v, usines: GAIN.usines * v, extraction: GAIN.extraction * v } : {}; };

/** Un pont ou un tunnel coûte plus cher qu'une voie posée au sol. */
const priceOf = (S, k, q) => LINES[k].price * (k === 'train' && ['pont', 'tunnel'].includes(railKinds(S, [q]).get(q)) ? LINES[k].deep : 1);
/** Pose (on) ou enlève des cases de voie. Renvoie le prix payé ou rendu. */
export function editLine(S, k, cells, on = true) {
  const L = LINES[k]; if (!L || S.land) return { error: 'type' }; if (S.stage < L.from) return { error: 'plus_tard' }; const set = new Set(trackOf(S, k)); const roads = new Set(S.roads); let n = 0; let why = null; let cash = 0; let poor = 0;
  for (const [c, r] of cells) {
    const q = key(c, r); if (!on) { if (set.delete(q)) { n += 1; cash += L.price * BACK; } continue; } if (set.has(q)) continue;
    const e = k === 'tram' ? (roads.has(q) ? null : 'rue') : railError(S, c, r); if (e) { why = e; continue; }
    const price = priceOf(S, k, q); if (S.credits + cash < price) { poor = price; break; } cash -= price; set.add(q); n += 1; S[field[k]] = [...set]; // la case suivante doit connaître celle-ci
  }
  S[field[k]] = [...set]; S.credits += cash; if (!n) return poor ? { error: 'credits', lack: Math.ceil(poor - S.credits) } : why ? { error: 'place', why } : { ok: true, n: 0 }; return { ok: true, n, cash, why };
}
/** Une rue effacée emporte la voie du tram posée dessus. */
export function trimTrams(S) { if (!S.trams?.length) return; const roads = new Set(S.roads); if (S.trams.some((k) => !roads.has(k))) S.trams = S.trams.filter((k) => roads.has(k)); }
/** Ce qu'il manque pour qu'un moyen de transport démarre : '', 'depot', 'voie', 'gares' ou 'route'. */
export function lackOf(S, k) {
  if (k === 'bus') return S.buildings.some((b) => b.type === 'bus' && open(b)) ? '' : 'depot'; if ((S.lines || []).some((l) => l.k === k)) return ''; const n = S.buildings.filter((b) => b.type === LINES[k].stop && open(b)).length;
  if (!n) return 'depot'; if (k === 'train' && n < 2) return 'gares'; return trackOf(S, k).length < 6 ? 'voie' : 'lien';
}
