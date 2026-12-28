// Maires des villes voisines : chacun a son caractère, un avis sur le joueur (0 à 100), et des raisons de changer d'avis.
// Aucune dispute ne fait perdre la partie : une amitié aide, une brouille coûte un peu.
import { turn, took } from './calm.js';
import { TOWNS } from './market.js';
import { CLIENT_KEYS, clientState, trustOf, runsOf, runOf } from './exports.js';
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
  if (k === 'montrude') { const t = CLIENT_KEYS.reduce((n, c) => n + trustOf(S, c), 0); add('parole', Math.min(14, t * 2)); add('retard', runsOf(S).some((r) => r.late) ? -14 : 0); add('mines', Math.min(8, count(S, (b) => BUILDINGS[b.type].cat === 'extraction') / 2)); }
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
// --- Diplomatie (0.7) : on choisit une demande, puis un argument. Le maire peut refuser.
/** `hard` : ce que la demande coûte à l'amitié. `perk` pendant `min` minutes. `aid` : matières envoyées. `only` : réservé à un maire. */
export const REQUESTS = {
  visite: { hard: 0, perk: { joie: 5, foyers: 0.04 }, min: 12 }, courant: { hard: 10, perk: { courant: 0.08 }, min: 15 }, passage: { hard: 14, perk: { ventes: 0.06, chantier: 0.06 }, min: 20 },
  aide: { hard: 18, aid: true }, clients: { hard: 12, only: 'aurore' }, pacte: { hard: 22 },
};
export const REQUEST_KEYS = Object.keys(REQUESTS); export const ARGS = ['interet', 'amitie', 'honneur', 'pression'];
/** Ce que vaut chaque argument selon le caractère du maire. */
const MOVES = { aurore: { interet: 4, amitie: -4, honneur: 18, pression: -10 }, valclair: { interet: -6, amitie: 16, honneur: 2, pression: -16 }, montrude: { interet: 12, amitie: -4, honneur: 10, pression: 2 }, belrive: { interet: -4, amitie: 14, honneur: 8, pression: -12 } };
export const argOf = (k, a) => MOVES[k][a];
/** Chance d'un oui, de 0.05 à 1. Un ami ne refuse jamais un accord. Le même argument deux fois de suite convainc moins. */
export function chanceOf(S, k, what, a) {
  if (what === 'pacte' && relOf(S, k) >= FRIEND) return 1; const M = box(S); const v = MOVES[k][a]; const again = M.arg?.[k] === a ? 10 : 0; const debt = (M.debt?.[k] || 0) > S.time ? 18 : 0; return cut((relOf(S, k) + 8 + v + debt - again - REQUESTS[what].hard) / 100, 0.05, 0.95);
}
export function requestState(S, k, what) { const r = REQUESTS[what]; if (!mayorsOn(S) || !r || (r.only && r.only !== k)) return 'non'; const M = box(S); if (what === 'pacte' && M.pacts.includes(k)) return 'signe'; if (what === 'clients' && (M.truce || 0) > S.time) return 'cours'; if (r.perk && (S.boosts || []).some((b) => b.id === `d_${k}_${what}` && b.end > S.time)) return 'cours'; if (((M.wait ??= {})[k] || 0) > S.time) return 'attente'; return 'pret'; }
/** Aide envoyée par une ville : ce qu'elle fabrique, et que la partie connaît. */
const aidOf = (S, k) => { const l = (TOWNS[k]?.makes || ['repas', 'mobilier']).filter((r) => S.made[r] > 0 || S.stock[r] > 0); const r = l[Math.floor(S.time / 600) % l.length] || 'repas'; return { r, q: Math.max(10, Math.round((unit(S) * 3) / RES[r].price / 5) * 5) }; };
export function request(S, k, what, a, rand) {
  if (requestState(S, k, what) !== 'pret' || !ARGS.includes(a)) return { error: 'type' }; const M = box(S); const n = chanceOf(S, k, what, a); const yes = rand() < n; const press = a === 'pression'; M.arg = { ...M.arg, [k]: a }; M.wait[k] = S.time + (yes ? 480 : 600);
  if (!yes) { shift(S, k, press ? -9 : -4); return { ok: true, yes, n: press ? -9 : -4 }; }
  const r = REQUESTS[what]; let aid = null; if (r.perk) boost(S, `d_${k}_${what}`, r.perk, r.min); if (what === 'clients') M.truce = S.time + 2400; if (what === 'pacte') M.pacts.push(k); if (r.aid) { aid = aidOf(S, k); S.stock[aid.r] += aid.q; } if (M.debt) delete M.debt[k]; const d = press ? -4 : what === 'pacte' ? 2 : -2; shift(S, k, d); return { ok: true, yes, n: d, aid };
}
/** Montrude dépanne une matière qui manque : prix un peu haut, une fois par quart d'heure. `cold` : relations trop froides. */
export const LOAN = { min: 5, rest: 900, over: 1.25, least: 10 };
export function depanneOf(S, r) {
  if (!mayorsOn(S) || RES[r].part || RES[r].danger || !S.flow?.r[r]) return null; const f = S.flow.r[r]; const lack = f.demand - f.made; if (lack < 0.5 || S.stock[r] > f.demand * 2 || (box(S).loan || 0) > S.time) return null;
  if (relOf(S, 'montrude') < COLD) return { cold: true }; const q = Math.max(LOAN.least, Math.round((f.demand * LOAN.min) / 5) * 5); return { q, cost: Math.round(q * RES[r].price * LOAN.over) };
}
export function depanne(S, r) { const o = depanneOf(S, r); if (!o || o.cold) return { error: 'type' }; if (S.credits < o.cost) return { error: 'credits', lack: Math.ceil(o.cost - S.credits) }; S.credits -= o.cost; S.stock[r] += o.q; box(S).loan = S.time + LOAN.rest; shift(S, 'montrude', 1); return { ok: true, q: o.q, cost: o.cost }; }
// --- Crise chez un voisin : l'aider vaut mieux que tous les cadeaux
export const CRISES = { crue: ['beton', 'pierre', 'bois'], recolte: ['repas', 'ble'], froid: ['vetements', 'bois', 'charbon'], incendie: ['outils', 'mobilier', 'medicaments'] };
export const CRISIS = { every: [1800, 2700], time: 600, gain: 18 };
function newCrisis(S, rand) { const ks = Object.keys(CRISES); const kind = ks[Math.floor(rand() * ks.length)]; const r = CRISES[kind].find((x) => S.stock[x] >= 1 && S.made[x] > 0); if (!r) return null; const k = MAYOR_KEYS[Math.floor(rand() * MAYOR_KEYS.length)]; return { k, kind, r, q: Math.min(200, Math.max(10, Math.round((unit(S) * 4) / RES[r].price / 5) * 5)), end: S.time + CRISIS.time }; }
export function rescue(S) { const M = box(S); const C = M.crisis; if (!C) return { error: 'type' }; if (S.stock[C.r] < C.q) return { error: 'matiere', res: C.r, lack: Math.ceil(C.q - S.stock[C.r]), need: C.q, top: Infinity }; S.stock[C.r] -= C.q; M.crisis = null; M.helped = (M.helped || 0) + 1; M.debt = { ...M.debt, [C.k]: S.time + 3600 }; boost(S, 'secours', { joie: 4 }, 10); return { ok: true, k: C.k, n: shift(S, C.k, CRISIS.gain) }; }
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
  M.nextRace ??= later(S, [400, 700], rand); if (!M.race && S.time >= M.nextRace && turn(S, 'defi')) { M.nextRace = later(S, EVERY.race, rand); M.race = newRace(S, rand); if (M.race) { took(S, 'defi'); ev.push({ type: 'defi', r: M.race.r }); } }
  // Hector tourne autour des clients libres, sauf si l'on est bien avec lui.
  const C = M.covet; if (C) { const st = clientState(S, C.k); if (st !== 'pret') { if (runOf(S, C.k)) { shift(S, 'aurore', -3); ev.push({ type: 'garde', k: C.k }); } M.covet = null; } else if (S.time >= C.end) { (S.deals ??= { run: null, trust: {}, done: {}, rest: {}, gifts: [] }).rest[C.k] = S.time + SNATCH; M.covet = null; shift(S, 'aurore', 3); ev.push({ type: 'rafle', k: C.k }); } }
  if (M.crisis && S.time >= M.crisis.end) { shift(S, M.crisis.k, -3); ev.push({ type: 'crise_fin', k: M.crisis.k }); M.crisis = null; } M.nextCrisis ??= later(S, [1200, 1800], rand); if (!M.crisis && S.time >= M.nextCrisis && turn(S, 'crise')) { M.nextCrisis = later(S, CRISIS.every, rand); M.crisis = newCrisis(S, rand); if (M.crisis) { took(S, 'crise'); ev.push({ type: 'crise', k: M.crisis.k, kind: M.crisis.kind }); } }
  M.nextCovet ??= later(S, [900, 1300], rand); if (!M.covet && S.time >= M.nextCovet && turn(S, 'convoite')) { M.nextCovet = later(S, EVERY.covet, rand); const l = CLIENT_KEYS.filter((k) => clientState(S, k) === 'pret'); if (l.length > 1 && M.rel.aurore < FRIEND && !(M.truce > S.time)) { M.covet = { k: l[Math.floor(rand() * l.length)], end: S.time + COVET }; took(S, 'convoite'); ev.push({ type: 'convoite', k: M.covet.k }); } }
}
