// Calques de la carte : ce que chaque case raconte (air, terre, eau, gisements, maisons, routes). Aucun rendu ici.
import { AIR, FERTILE, N, NEEDS, WANTS } from './data.js';
import { terrain, field, key, mine, zoneAt, zoneOpen, footprint, wideOf, tallOf, network, occupancy } from './world.js';
import { airOf, airAt, trailOf } from './economy.js';
import { access } from './town.js';
import { kindsOf } from './roads.js';

export const LAYERS = ['mines', 'champ', 'nappe', 'air', 'maisons', 'routes'];
/** Couleur de chaque gisement, la même dans la légende. */
export const ORES = { foret: 0x2f8f3f, pierre: 0xe9e4d4, fer: 0xd0623c, sable: 0xffd95a, cuivre: 0x2fb39a, charbon: 0x2b2f3a, gaz: 0x8fd3ff, uranium: 0x7dff4a, bauxite: 0xff8f5e, lithium: 0xff7de0, niobium: 0x8f7bff, tungstene: 0x4d6a8f };
export const TONE = { good: 0x1fae4b, warn: 0xff8a1f, bad: 0xe5372f, road: 0x2f7dea, avenue: 0x0f348f, walk: 0xb06ee0 };
const mix = (a, b, x) => [16, 8, 0].reduce((n, s) => n | (Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * x) << s), 0);
/** Du jaune au rouge : air de plus en plus mauvais. */
export const smog = (a) => mix(0xffd23c, 0xe5372f, Math.min(1, a / 0.7));
/** De l'orange au vert : sol de plus en plus riche. */
export const soil = (v) => { const x = (v - FERTILE.low) / (FERTILE.high - FERTILE.low); return x < 0.5 ? mix(0xff8a2c, 0xffe14d, x * 2) : mix(0xffe14d, 0x1fae4b, x * 2 - 1); };
const cellsOfB = (b) => footprint(b.c, b.r, wideOf(b), tallOf(b)).map(([c, r]) => key(c, r));
/** Gisements visibles chez soi et dans les zones à vendre. */
export function oresOf(S) { const t = terrain(S.seed); const out = []; for (let k = 0; k < t.length; k += 1) if (ORES[t[k]]) { const c = k % N; const r = (k - c) / N; if (mine(S, c, r) || zoneOpen(S, zoneAt(c, r))) out.push([k, t[k]]); } return out; }
const LISTS = WANTS.map((l, i) => (i ? l : [...l, 'commerce']));
/** État d'une maison : 'bad' sans route, 'warn' s'il lui manque un bien ou si l'air y est mauvais, sinon 'good'. */
export const homeState = (S, b, m = airOf(S)) => (b.far ? 'bad' : LISTS.slice(0, b.act || 1).flat().some((n) => S.sat[n] < NEEDS.ok) || airAt(m, b) > AIR.bad ? 'warn' : 'good');
/** Zone d'un seul bâtiment qui pollue, ou verdure d'un parc. */
export function trailCells(S, b) { const out = []; trailOf(S, b).forEach((a, k) => { if (Math.abs(a) >= AIR.seen) out.push([k, a > 0 ? smog(a) : 0x1fae4b]); }); return out; }
/** Maisons que ce bâtiment touche, en mal ou en bien. */
export const touched = (S, b) => { const m = trailOf(S, b).map(Math.abs); return S.buildings.filter((x) => x.type === 'residence' && airAt(m, x) > 0.04).length; };
/** Calques de fonctionnement des bâtiments : 'good', 'warn', 'bad', ou rien si le bâtiment n'est pas concerné. */
const serviceTone = (k) => (S, b) => { const f = S.flow.b.get(b.id); if (!f || b.type === 'residence') return ''; const c = f.causes.find((x) => x.k === k); return c ? (c.v < 0.5 ? 'bad' : 'warn') : 'good'; };
const WORK = {
  courant: serviceTone('courant'), eau: serviceTone('eau'),
  emplois: (S, b) => { const f = S.flow.b.get(b.id); const need = Object.values(f?.jobs || {}).reduce((n, x) => n + x, 0); if (!need) return ''; const got = Object.values(f.staff || {}).reduce((n, x) => n + x, 0); return got >= need - 0.5 ? 'good' : got >= need / 2 ? 'warn' : 'bad'; },
  rendement: (S, b) => { const f = S.flow.b.get(b.id); if (!f || !f.cap) return ''; const x = f.rate / f.cap; return x >= 0.9 ? 'good' : x >= 0.4 ? 'warn' : 'bad'; },
};
export const WORK_LAYERS = Object.keys(WORK);
/** Cases colorées d'un calque : [[case, couleur]]. */
export function layerCells(S, id) {
  const out = [];
  if (id === 'region') { // ce que le passage à la nouvelle région a changé : l'ancienne place des mines, la nouvelle, et les routes offertes
    const g = S.region || {}; for (const m of g.moved || []) { const b = S.buildings.find((x) => x.id === m.id); if (!b) continue; const [w, h] = [wideOf(b), tallOf(b)]; for (const [c, r] of footprint(m.from[0], m.from[1], w, h)) out.push([key(c, r), TONE.warn]); for (const k of cellsOfB(b)) out.push([k, TONE.good]); } const on = new Set(S.roads); for (const k of g.roads || []) if (on.has(k)) out.push([k, TONE.road]);
  } else if (id === 'air') airOf(S).forEach((a, k) => { if (a >= AIR.seen) out.push([k, smog(a)]); });
  else if (id === 'champ' || id === 'nappe') { const occ = occupancy(S); const roads = new Set(S.roads); field(S.seed, id).forEach((v, k) => { const c = k % N; if (v && mine(S, c, (k - c) / N) && !occ.has(k) && !roads.has(k)) out.push([k, soil(v)]); }); } else if (id === 'mines') for (const [k, o] of oresOf(S)) out.push([k, ORES[o]]);
  else if (id === 'maisons') { const m = airOf(S); for (const b of S.buildings) if (b.type === 'residence') { const st = homeState(S, b, m); for (const k of cellsOfB(b)) out.push([k, TONE[st]]); } } else if (id === 'routes') {
    const net = network(S.roads); const kinds = kindsOf(S); for (const k of S.roads) out.push([k, net.has(k) ? { avenue: TONE.avenue, pedestrian: TONE.walk }[kinds[k]] || TONE.road : TONE.bad]); for (const b of S.buildings) if (b.far) for (const k of cellsOfB(b)) out.push([k, TONE.bad]); for (const k of access(S).far) out.push([k, TONE.warn]);
  }
  else if (WORK[id]) for (const b of S.buildings) { const tone = WORK[id](S, b); if (tone) for (const k of cellsOfB(b)) out.push([k, TONE[tone]]); }
  return out;
}
