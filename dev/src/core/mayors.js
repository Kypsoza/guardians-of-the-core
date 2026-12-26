// Maires des villes voisines : chacun a son caractère, un avis sur le joueur (0 à 100), et des raisons de changer d'avis.
// Aucune dispute ne fait perdre la partie : une amitié aide, une brouille coûte un peu.
import { TOWNS } from './market.js';
import { CLIENT_KEYS, clientState, trustOf } from './exports.js';
import { RES, BUILDINGS } from './data.js';
import { boost, unit } from './choices.js';

export const FROM = 3; // étape finie qui ouvre la page
/** `likes` : effet de chaque ton. `pact` : avantage de l'accord. */
export const MAYORS = {
  aurore: { who: 'hector', start: 35, likes: { flatte: 8, franc: -5, rire: 2 }, pact: { usines: 0.05 } }, // vantard, et rival
  valclair: { who: 'rosalie', start: 55, likes: { flatte: -2, franc: 7, rire: 3 }, pact: { joie: 4, table: -0.05 } }, // calme, attachée à la nature
  montrude: { who: 'baptiste', start: 45, likes: { flatte: -6, franc: 5, rire: 4 }, pact: { extraction: 0.06 } }, // bourru, mais de parole
  belrive: { who: 'isadora', start: 50, likes: { flatte: 3, franc: -3, rire: 8 }, pact: { foyers: 0.05 }, wants: ['mobilier', 'repas', 'vetements', 'electronique'] }, // artiste et fêtarde
};
export const MAYOR_KEYS = Object.keys(MAYORS); export const TONES = ['flatte', 'franc', 'rire'];
export const FRIEND = 70; export const BREAK = 45; export const COLD = 25;
export const PAUSE = { talk: 420, gift: 600 }; const EVERY = { race: [1500, 2100], covet: [1200, 1800] }; export const RACE = 600; export const COVET = 300; const SNATCH = 600;
export const mayorsOn = (S) => !S.land && S.stage >= FROM && S.prep == null;
export const box = (S) => (S.mayors ??= { rel: Object.fromEntries(MAYOR_KEYS.map((k) => [k, MAYORS[k].start])), talk: {}, gift: {}, tone: {}, pacts: [], race: null, covet: null });
export const relOf = (S, k) => S.mayors?.rel[k] ?? MAYORS[k].start;
/** 'ami', 'bien', 'neutre', 'froid' ou 'fache'. */
export const faceOf = (n) => (n >= FRIEND ? 'ami' : n >= 55 ? 'bien' : n >= 40 ? 'neutre' : n >= COLD ? 'froid' : 'fache');
const cut = (v, a, b) => Math.max(a, Math.min(b, v));
export function shift(S, k, n) { const M = box(S); M.rel[k] = cut(relOf(S, k) + n, 0, 100); return n; }
const count = (S, f) => S.buildings.reduce((n, b) => n + (!b.far && !b.paused && f(b) ? 1 : 0), 0);
/** Ce que chaque maire retient de la ville : { raison: points }. Tout est montré au joueur. */
export function opinion(S, k) {
  const o = {}; const add = (id, v) => { if (Math.round(v)) o[id] = Math.round(v); }; const laws = S.laws || []; const buys = TOWNS[k] ? TOWNS[k].makes.filter((r) => S.autobuy?.[r] > 0).length : 0; const sells = (MAYORS[k].wants || TOWNS[k].wants).filter((r) => S.autosell?.[r]).length;
  add('vend', Math.min(12, sells * 4)); if (buys) add('achete', Math.min(10, buys * 5));
  if (k === 'aurore') { add('jaloux', -Math.min(18, Object.values(S.deals?.done || {}).reduce((a, b) => a + b, 0) * 3)); add('usines', Math.min(10, count(S, (b) => BUILDINGS[b.type].cat === 'industrie') / 2)); }
  if (k === 'valclair') { add('fumee', -Math.min(22, count(S, (b) => BUILDINGS[b.type].poll >= 0.8) * 3)); add('parcs', Math.min(12, count(S, (b) => b.type === 'parc') * 2)); add('propre', laws.includes('energie_propre') ? 10 : 0); }
  if (k === 'montrude') { const t = CLIENT_KEYS.reduce((n, c) => n + trustOf(S, c), 0); add('parole', Math.min(14, t * 2)); add('retard', S.deals?.run?.late ? -14 : 0); add('mines', Math.min(8, count(S, (b) => BUILDINGS[b.type].cat === 'extraction') / 2)); }
  if (k === 'belrive') { const j = S.joy ?? 60; add('visages', cut((j - 55) / 2, -18, 14)); add('musee', count(S, (b) => b.type === 'musee') ? 8 : 0); add('fete', S.fest > S.time ? 5 : 0); }
  return o;
}
export const goalOf = (S, k) => cut(MAYORS[k].start + Object.values(opinion(S, k)).reduce((a, b) => a + b, 0) + ((S.mayors?.pacts || []).includes(k) ? 8 : 0), 0, 100);

// --- Ce que le joueur peut faire
export const waitOf = (S, k, what) => Math.max(0, (box(S)[what][k] || 0) - S.time);
/** Parler : le même ton deux fois de suite fait moins d'effet, et un ton mal choisi vexe. */
export function talk(S, k, tone) {
  const m = MAYORS[k]; if (!m || !mayorsOn(S) || !(tone in m.likes)) return { error: 'type' }; if (waitOf(S, k, 'talk')) return { error: 'type' }; const M = box(S); let n = m.likes[tone]; if (n > 0 && M.tone[k] === tone) n = Math.ceil(n / 3);
  M.tone[k] = tone; M.talk[k] = S.time + PAUSE.talk; shift(S, k, n); return { ok: true, n, again: n > 0 && n < m.likes[tone] };
}
/** Cadeau attendu en ce moment : une marchandise que cette ville cherche, et que la partie connaît. */
export function wish(S, k) {
  const l = (MAYORS[k].wants || TOWNS[k].wants).filter((r) => S.stock[r] >= 1 || S.made[r] > 0); const list = l.length ? l : ['repas']; const r = list[Math.floor(S.time / 1800) % list.length]; const q = Math.max(5, Math.round((unit(S) * 2.5) / RES[r].price / 5) * 5); return { r, q: Math.min(q, 150) };
}
export function gift(S, k) { if (!MAYORS[k] || !mayorsOn(S) || waitOf(S, k, 'gift')) return { error: 'type' }; const { r, q } = wish(S, k); if (S.stock[r] < q) return { error: 'matiere', res: r, lack: Math.ceil(q - S.stock[r]), need: q, top: Infinity }; S.stock[r] -= q; box(S).gift[k] = S.time + PAUSE.gift; return { ok: true, n: shift(S, k, 9), r, q }; }
export const pactState = (S, k) => (box(S).pacts.includes(k) ? 'signe' : relOf(S, k) >= FRIEND ? 'pret' : 'loin');
export function sign(S, k) { if (pactState(S, k) !== 'pret') return { error: 'type' }; box(S).pacts.push(k); return { ok: true }; }
export const mayorPerks = (S) => (S.mayors?.pacts || []).map((k) => MAYORS[k].pact);

// --- Le défi d'Hector : produire une quantité avant lui
const MAKE = 60;
function newRace(S, rand) {
  const F = S.flow; const l = Object.keys(F.r).filter((r) => RES[r].sale && RES[r].rank > 0 && F.r[r].made > 1); if (!l.length) return null; const r = l[Math.floor(rand() * l.length)];
  const q = Math.max(10, Math.round((F.r[r].made * (RACE / MAKE) * (0.9 + rand() * 0.25)) / 5) * 5); return { r, q, from: 0, end: 0, prize: Math.round((unit(S) * 6) / 10) * 10, stake: Math.round((unit(S) * 2) / 10) * 10, till: S.time + 300 };
}
export function accept(S, yes) {
  const M = box(S); const R = M.race; if (!R || R.end) return { error: 'type' }; if (!yes) { M.race = null; shift(S, 'aurore', -2); return { ok: true, no: true }; }
  R.from = S.made[R.r] || 0; R.end = S.time + RACE; return { ok: true };
}
/** Avancée du défi : ce que la ville a produit, et ce qu'annonce Hector. */
export const raceNow = (S) => { const R = S.mayors?.race; if (!R?.end) return null; const x = Math.max(0, 1 - (R.end - S.time) / RACE); return { r: R.r, q: R.q, me: Math.min(R.q, (S.made[R.r] || 0) - R.from), him: Math.min(R.q, R.q * x ** 1.15), left: Math.max(0, R.end - S.time) }; };
const later = (S, a, rand) => S.time + a[0] + rand() * (a[1] - a[0]);
/** Fait vivre les relations. `rand` : hasard de la partie. */
export function mayors(S, dt, rand, ev) {
  if (!mayorsOn(S)) return; const M = box(S); const m = dt / 60;
  for (const k of MAYOR_KEYS) { const g = goalOf(S, k); const d = g - M.rel[k]; M.rel[k] = cut(M.rel[k] + Math.sign(d) * Math.min(Math.abs(d), (0.4 + Math.abs(d) * 0.02) * m), 0, 100); if (M.pacts.includes(k) && M.rel[k] < BREAK) { M.pacts = M.pacts.filter((x) => x !== k); ev.push({ type: 'rupture', k }); } }
  const R = M.race; if (R?.end) {
    const mine = (S.made[R.r] || 0) - R.from; if (mine >= R.q || S.time >= R.end) { const won = mine >= R.q; if (won) { S.credits += R.prize; shift(S, 'aurore', -4); for (const k of ['montrude', 'belrive']) shift(S, k, 3); boost(S, 'defi', { joie: 6 }, 8); } else { S.credits = Math.max(0, S.credits - R.stake); shift(S, 'aurore', 7); } M.race = null; M.nextRace = later(S, EVERY.race, rand); M.won = (M.won || 0) + (won ? 1 : 0); ev.push({ type: 'defi_fin', won, credits: won ? R.prize : R.stake }); }
  } else if (R && S.time > R.till) M.race = null;
  M.nextRace ??= later(S, [400, 700], rand); if (!M.race && S.time >= M.nextRace) { M.nextRace = later(S, EVERY.race, rand); M.race = newRace(S, rand); if (M.race) ev.push({ type: 'defi', r: M.race.r }); }
  // Hector tourne autour des clients libres, sauf si l'on est bien avec lui.
  const C = M.covet; if (C) { const st = clientState(S, C.k); if (st !== 'pret') { if (S.deals?.run?.k === C.k) { shift(S, 'aurore', -3); ev.push({ type: 'garde', k: C.k }); } M.covet = null; } else if (S.time >= C.end) { (S.deals ??= { run: null, trust: {}, done: {}, rest: {}, gifts: [] }).rest[C.k] = S.time + SNATCH; M.covet = null; shift(S, 'aurore', 3); ev.push({ type: 'rafle', k: C.k }); } }
  M.nextCovet ??= later(S, [900, 1300], rand); if (!M.covet && S.time >= M.nextCovet) { M.nextCovet = later(S, EVERY.covet, rand); const l = CLIENT_KEYS.filter((k) => clientState(S, k) === 'pret'); if (l.length > 1 && M.rel.aurore < FRIEND) { M.covet = { k: l[Math.floor(rand() * l.length)], end: S.time + COVET }; ev.push({ type: 'convoite', k: M.covet.k }); } }
}
