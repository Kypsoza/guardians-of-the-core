// Fret international (GDD R3, lot E) : tout ce qui part vers un pays partenaire voyage vraiment, et n'est débité qu'une fois.
// Une ligne charge à quai, un manifeste transporte, le site étranger transforme, le retour ramène les pièces. Aucun rendu.
import { BUILDINGS, LANDS, PARTS, RES, RES_KEYS, DIRECTOR_KEEPS, stageAt } from './data.js';
import { pactOn, pactEats, pactWants, pactWork } from './pacts.js';
import { owed } from './grand.js';
import { capOf, awaited, reserveOf, running, upkeepOf } from './economy.js';

const EPS = 1e-9; const no = (error, data) => ({ error, ...data }); export const HOME = 'cadarache';
/** `cap` : places par véhicule, `every` : durée d'un aller-retour en secondes, `fee` : crédits par aller-retour, `max` : véhicules, `needs` : équipement de la ville, `to` : pays desservis (tous si absent). */
export const MODES = {
  public: { cap: 30, every: 300, fee: 10, max: 2 }, camion: { cap: 45, every: 300, fee: 14, max: 4, to: ['allemagne'] },
  train: { cap: 120, every: 480, fee: 40, max: 3, needs: 'gare', to: ['allemagne', 'russie', 'chine'] }, navire: { cap: 260, every: 900, fee: 70, max: 3, needs: 'port' }, avion: { cap: 45, every: 150, fee: 90, max: 4, needs: 'aeroport' },
};
export const MODE_KEYS = Object.keys(MODES);
/** `hold` : minutes de matières gardées sur place, `room` : places au plus par matière, `out` : pièces finies gardées au plus, `local` : part faite sur place, `over` : son prix. */
export const SITE = { hold: 12, room: 60, out: 80, local: 0.25, over: 1.15, plus: 1.15, team: 0.35, civil: 6, margin: 1.35, smooth: 240 };
/** Deux décisions industrielles, au troisième et au sixième niveau du directeur. Une seule option à chaque fois. */
export const PICKS = {
  inde: { 3: ['plus', 'local'], 6: ['quai', 'stock'] }, russie: { 3: ['plus', 'quai'], 6: ['stock', 'local'] }, coree: { 3: ['equipes', 'quai'], 6: ['plus', 'stock'] }, japon: { 3: ['direct', 'stock'], 6: ['plus', 'quai'] },
  usa: { 3: ['plus', 'stock'], 6: ['quai', 'local'] }, chine: { 3: ['quai', 'local'], 6: ['plus', 'stock'] }, allemagne: { 3: ['quai', 'local'], 6: ['plus', 'stock'] },
};
export const PICK_AT = [3, 6];
/** Matière qu'un fournisseur local peut fabriquer, et bien civil travaillé après ITER. */
const LOCAL = { inde: 'acier', russie: 'cuivre', usa: 'pieces', chine: 'electronique', allemagne: 'outils' };
export const localGood = (land) => LOCAL[land] || '';
export const AFTER = { inde: 'poutre', russie: 'cuivre', coree: 'electronique', japon: 'pieces', usa: 'outils', chine: 'silicium', allemagne: 'aluminium' };

export const onFret = (S, land) => !!S.partners?.[land]?.fret; const lands = (S) => Object.keys(S.partners || {}).filter((k) => S.partners[k].fret);
export const picksOf = (S, land) => S.partners[land]?.picks || {}; const picked = (S, land, k) => Object.values(picksOf(S, land)).includes(k);
export const stockOf = (S, land) => (S.partnerStocks[land] ||= {}); export const lineOf = (S, id) => (S.freightLines || []).find((l) => l.id === id);
export const linesTo = (S, land) => (S.freightLines || []).filter((l) => l.to === land); export const mainLine = (S, land) => linesTo(S, land).find((l) => l.from === HOME);
export const trips = (S, id) => (S.manifests || []).filter((x) => x.line === id); const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0); const plus = (o, r, q) => { if (q > EPS) o[r] = (o[r] || 0) + q; };
export const maxVehicles = (S, l) => MODES[l.mode].max + (picked(S, l.to, 'quai') ? 1 : 0);
/** Un quai de plus, choisi avec le directeur, accepte un véhicule de plus sans le facturer. */
export const vehicles = (S, l) => l.n + (picked(S, l.to, 'quai') ? 1 : 0);
/** 'ok', ou ce qui empêche ce moyen de transport : 'pays' ou 'equipement'. */
export function modeState(S, k, from, to) { const m = MODES[k]; if (!m) return 'type'; if (m.to && ![from, to].every((x) => x === HOME || m.to.includes(x))) return 'pays'; return m.needs && !S.buildings.some((b) => b.type === m.needs && running(b)) ? 'equipement' : 'ok'; }

// --- Le site étranger
const plant = (S, land, r) => ({ id: `p_${r}`, type: `p_${r}`, lvl: S.partners[land].lvl });
/** Cadence installée par minute, avec les choix faits. `keep` : cadence acquise quand le joueur dirigeait lui-même ce pays. */
export function installed(S, land, r) {
  const P = S.partners[land]; const base = capOf(S, plant(S, land, r)); let k = picked(S, land, 'plus') ? SITE.plus : 1; if (picked(S, land, 'equipes')) k *= teams(S, land, r); return Math.max(base, (P.keep?.[r] || 0) * DIRECTOR_KEEPS) * k;
}
const later = (S, land, r) => { const c = capOf(S, plant(S, land, r)); return c > 0 ? left(S, r) / c : 0; };
/** Équipes réparties pour que les lignes finissent ensemble : la plus en retard gagne ce que l'autre laisse. */
function teams(S, land, r) { const l = LANDS[land].lines; const all = l.reduce((n, x) => n + later(S, land, x), 0); return all > 0 ? Math.min(1 + SITE.team, Math.max(1 - SITE.team, (later(S, land, r) * l.length) / all)) : 1; }
const per = (r, i) => PARTS[r].in[i] / PARTS[r].out; const localOf = (S, land, i) => (picked(S, land, 'local') && LOCAL[land] === i ? SITE.local : 0);
/** Tout ce qui existe déjà d'une pièce, où qu'elle soit. */
export function everywhere(S, r) { let n = S.stock[r] || 0; for (const k in S.partnerStocks || {}) n += S.partnerStocks[k][r] || 0; for (const x of S.manifests || []) n += x.goods[r] || 0; for (const l of S.freightLines || []) n += l.load?.[r] || 0; return n; }
/** Pièces encore à fabriquer : étapes futures comprises, et celles que d'autres pièces mangeront. On peut donc prendre de l'avance avant même de signer le pays suivant. */
export function left(S, r) { let n = awaited(S, r); const more = owed(S, r); if (more > 0) n += more + reserveOf(S, r); for (const p in PARTS) if (PARTS[p].in[r]) n += left(S, p) * per(p, r); return Math.max(0, n - everywhere(S, r)); }
export const landLeft = (S, land) => LANDS[land].lines.reduce((n, r) => n + left(S, r), 0);
/** Matières demandées par minute à pleine cadence, sans la part locale. `all` : avec. */
export function eats(S, land, all = false) { const o = {}; if (pactOn(S, land)) return pactEats(S, land); if (S.partners[land].after) return { [AFTER[land]]: SITE.civil }; for (const r of LANDS[land].lines) if (left(S, r) > EPS) for (const i in PARTS[r].in) plus(o, i, installed(S, land, r) * per(r, i) * (all ? 1 : 1 - localOf(S, land, i))); return o; }
const roomFor = (S, land, i, need) => Math.max(SITE.room, need * SITE.hold) * (picked(S, land, 'stock') ? 2 : 1);

/** Le site travaille pendant `m` minutes avec ce qu'il a sur place. */
function produce(S, land, m, got) {
  const P = S.partners[land]; const K = stockOf(S, land); if (P.off) return; if (pactOn(S, land)) { pactWork(S, land, m, K, got); return; }
  if (P.after) { const g = AFTER[land]; const q = Math.min(K[g] || 0, SITE.civil * m); K[g] = (K[g] || 0) - q; got[g] = (got[g] || 0) + q; return; }
  for (const r of LANDS[land].lines) {
    const cap = installed(S, land, r); let q = Math.min(cap * m, left(S, r), Math.max(0, SITE.out * (picked(S, land, 'stock') ? 2 : 1) - (K[r] || 0))); let why = q < cap * m - EPS ? (left(S, r) < cap * m ? 'demande' : 'retour') : 'atelier';
    for (const i in PARTS[r].in) { const need = per(r, i) * (1 - localOf(S, land, i)); const can = (K[i] || 0) / need; if (can < q - EPS) { q = can; why = 'matiere'; P.miss = i; } }
    q = Math.max(0, q); for (const i in PARTS[r].in) { const share = localOf(S, land, i); K[i] = Math.max(0, (K[i] || 0) - q * per(r, i) * (1 - share)); }
    plus(K, r, q); S.made[r] = (S.made[r] || 0) + q; got[r] = (got[r] || 0) + q; P.why = { ...P.why, [r]: why };
  }
}

// --- Les lignes
/** Marchandises voulues à destination : un ou deux allers d'avance, moins ce qui est sur place, à quai ou en route. Proportions de la recette gardées. */
export function wanted(S, l) {
  if (l.goods && !pactOn(S, l.to)) { const o = {}; for (const [r, q] of Object.entries(l.goods)) plus(o, r, q); return o; } if (!onFret(S, l.to)) return {}; const need = eats(S, l.to); const cap = MODES[l.mode].cap; const K = stockOf(S, l.to); const trip = MODES[l.mode].every / 60 / Math.max(1, vehicles(S, l)); const o = {}; const P = S.partners[l.to];
  for (const [i, rate] of Object.entries(need)) {
    if (l.only ? !l.only.includes(i) : (S.freightLines || []).some((x) => x.on && x !== l && x.to === l.to && x.only?.includes(i))) continue; let there = K[i] || 0; for (const x of S.manifests) if (x.to === l.to && x.leg !== 'retour') there += x.goods[i] || 0;
    let end = Infinity; if (pactOn(S, l.to)) end = pactWants(S, l.to, i); else if (!P.after) { end = 0; for (const r of LANDS[l.to].lines) if (PARTS[r].in[i]) end += left(S, r) * per(r, i) * (1 - localOf(S, l.to, i)); }
    plus(o, i, Math.max(0, Math.min(end, rate * Math.max(trip * 2, MODES[l.mode].every / 60 + trip), roomFor(S, l.to, i, rate)) - there));
  }
  const all = sum(o); if (all > cap) for (const i in o) o[i] *= cap / all; return o;
}
/** Ce que la ville doit amener à quai maintenant, par minute : [{ line, r, rate, keep }]. Le chargement s'étale jusqu'au départ. */
export function fretAsks(S, m) {
  const list = []; if (S.land || !S.freightLines?.length) return list;
  for (const l of [...S.freightLines].sort((a, b) => (b.prio || 0) - (a.prio || 0))) { if (!l.on || l.from !== HOME || modeState(S, l.mode, l.from, l.to) !== 'ok') continue; const w = wanted(S, l); const until = Math.max(m, Math.max(0, (l.next || 0) - S.time) / 60); for (const [r, q] of Object.entries(w)) { const miss = q - (l.load[r] || 0); if (miss > EPS) list.push({ line: l.id, r, rate: miss / until, keep: Math.max(reserveOf(S, r), S.aside?.[r] || 0, l.min?.[r] || 0) }); } } return list;
}
/** Frais des lignes en service, directeurs et fournisseurs locaux compris, par minute. */
export const fretCost = (S) => (S.freightLines || []).reduce((n, l) => n + (l.on && !S.grace && trips(S, l.id).length ? (MODES[l.mode].fee * l.n * 60) / MODES[l.mode].every : 0), 0) + lands(S).reduce((n, k) => n + (S.partners[k].off ? 0 : LANDS[k].lines.reduce((a, r) => { const [f, v] = upkeepOf(S, plant(S, k, r)); return a + (S.partners[k].after ? f / 2 : landLeft(S, k) > EPS ? f + v * Math.min(1, (S.partners[k].rate?.[r] || 0) / Math.max(EPS, installed(S, k, r))) : 0) + Object.keys(PARTS[r].in).reduce((c, i) => c + (S.partners[k].rate?.[r] || 0) * per(r, i) * localOf(S, k, i) * RES[i].price * SITE.over, 0); }, 0)), 0);
/** Ce que rapportent les sites reconvertis, par minute. */
export const fretEarn = (S) => lands(S).reduce((n, k) => n + (S.partners[k].after ? (S.partners[k].rate?.[AFTER[k]] || 0) * RES[AFTER[k]].price * SITE.margin : 0), 0);

const room = (S, land, r) => { if (land === HOME) return Infinity; if (PARTS[r] && LANDS[land].lines.includes(r)) return Infinity; const need = eats(S, land)[r] || 0; return Math.max(0, roomFor(S, land, r, need) * 1.5 - (stockOf(S, land)[r] || 0)); };
const storeOf = (S, at) => (at === HOME ? S.stock : stockOf(S, at));
/** Décharge ce qui tient. Le reste attend à quai et garde la place du véhicule. */
function unload(S, x, at) { const K = storeOf(S, at); for (const [r, q] of Object.entries(x.goods)) { const n = Math.min(q, room(S, at, r)); K[r] = (K[r] || 0) + n; if (q - n > EPS) x.goods[r] = q - n; else delete x.goods[r]; } return !Object.keys(x.goods).length; }
function backLoad(S, l) { const K = storeOf(S, l.to); const o = {}; let free = MODES[l.mode].cap; if (l.from !== HOME || !onFret(S, l.to) || S.partners[l.to].after) return o; for (const r of LANDS[l.to].lines) { const spoken = (S.freightLines || []).filter((x) => x.on && x.from === l.to && x !== l).reduce((n, x) => n + (wanted(S, x)[r] || 0), 0); const has = (K[r] || 0) - spoken; const q = Math.min(free, left(S, r) > 1e-6 ? Math.floor(has + 1e-6) : has); /* la dernière livraison emporte aussi la fraction */ if (q > EPS) { o[r] = q; K[r] = Math.max(0, K[r] - q); free -= q; } } return o; }
function arrive(S, x, ev) {
  const l = lineOf(S, x.line); if (x.leg === 'aller' || x.leg === 'quai') { const full = !unload(S, x, x.to); if (full) { if (x.leg !== 'quai') ev.push({ type: 'fret_quai', land: null, at: x.to, line: x.line }); x.leg = 'quai'; x.end = S.time + 30; return; }
    if (!S.flags.fret1) { S.flags.fret1 = 1; ev.push({ type: 'fret_premier', at: x.to }); } const back = l ? backLoad(S, l) : {}; const half = MODES[x.mode].every / 2; x.leg = 'retour'; x.goods = back; x.at = x.end; x.end += half; const r0 = Object.keys(back).find((r) => PARTS[r]); if (r0 && !S.flags.fret3) { S.flags.fret3 = 1; if ((S.site?.[r0] || 0) + (S.stock[r0] || 0) < 1) ev.push({ type: 'fret_retour', at: x.to, goods: { ...back } }); } return; }
  unload(S, x, x.from); S.manifests = S.manifests.filter((y) => y !== x);
}
/** Ce qui est à quai suffit-il à finir tout ce que ce pays doit encore fabriquer ? Ce dernier chargement part même s'il est minuscule, sinon ITER attendrait sa dernière pièce pour toujours. */
function lastLoad(S, l) {
  if (l.from !== HOME || l.goods || !onFret(S, l.to) || pactOn(S, l.to) || S.partners[l.to].after || sum(l.load) <= 1e-6) return false; const K = stockOf(S, l.to); const need = {}; for (const r of LANDS[l.to].lines) if (left(S, r) > EPS) for (const i in PARTS[r].in) plus(need, i, left(S, r) * per(r, i) * (1 - localOf(S, l.to, i)));
  return Object.entries(need).every(([i, q]) => (K[i] || 0) + trips(S, l.id).reduce((n, x) => n + (x.leg === 'retour' ? 0 : x.goods[i] || 0), 0) + (l.load[i] || 0) >= q - 1e-6);
}
function depart(S, l, ev) {
  const m = MODES[l.mode]; const used = trips(S, l.id).length; const n = vehicles(S, l); const step = m.every / n; if (!l.on || modeState(S, l.mode, l.from, l.to) !== 'ok') { l.next = Math.max(l.next, S.time) + (l.on ? 30 : 0); if (!l.on) l.next = Infinity; return; }
  if (used >= n) { l.next = Math.min(...trips(S, l.id).map((x) => x.end)) + 1e-3; if (l.next <= S.time) l.next = S.time + 30; return; }
  if (l.from !== HOME) { const K = stockOf(S, l.from); const w = wanted(S, l); l.load = {}; for (const [r, q] of Object.entries(w)) { const x = Math.min(q, Math.max(0, (K[r] || 0) - (l.min?.[r] || 0))); if (x > EPS) { l.load[r] = x; K[r] -= x; } } }
  const K = onFret(S, l.to) && l.from === HOME && !S.partners[l.to].after ? LANDS[l.to].lines.reduce((a, r) => { const q = stockOf(S, l.to)[r] || 0; return a + (left(S, r) > 1e-6 ? Math.floor(q + 1e-6) : q > 1e-6 ? 1 : 0); }, 0) : 0; /* plus rien à fabriquer : la dernière fraction de pièce rentre aussi, sinon l'étape resterait à 15,19 sur 16 */ if (sum(l.load) < 0.5 && !K && !lastLoad(S, l)) { if (sum(l.load) > 0 && l.from !== HOME) { const back = stockOf(S, l.from); for (const [r, q] of Object.entries(l.load)) back[r] = (back[r] || 0) + q; l.load = {}; } l.next += 30; return; }
  if (!S.flags.fret0) { S.flags.fret0 = 1; if (!S.flags.fret1 && l.from === HOME && sum(l.load) >= 0.5) ev.push({ type: 'fret_depart', at: l.to }); }
  S.fretSeq = (S.fretSeq || 0) + 1; S.manifests.push({ id: S.fretSeq, line: l.id, mode: l.mode, from: l.from, to: l.to, goods: l.load, leg: 'aller', at: l.next, end: l.next + m.every / 2 }); l.load = {}; l.next += step; l.runs = (l.runs || 0) + 1;
}
/** Un pas de temps, coupé aux départs et aux arrivées. `ship` : ce que la ville a amené à quai pendant ce pas, par ligne. */
export function fretTick(S, dt, ship, ev) {
  if (S.land || !(S.freightLines?.length || lands(S).length)) return; const end = S.time; let now = end - dt; const got = {}; for (const [id, o] of Object.entries(ship || {})) { const l = lineOf(S, +id); if (l) for (const [r, q] of Object.entries(o)) plus(l.load, r, q); }
  for (let guard = 0; guard < 400; guard += 1) {
    let at = end; let what = null; for (const x of S.manifests) if (x.end <= at) { at = x.end; what = x; } for (const l of S.freightLines) if (Number.isFinite(l.next) && l.next < at) { at = Math.max(now, l.next); what = l; }
    const m = Math.max(0, at - now) / 60; if (m > 0) for (const k of lands(S)) produce(S, k, m, got[k] ||= {}); now = Math.max(now, at); if (!what) break; S.time = now; if (what.leg) arrive(S, what, ev); else { what.next = Math.max(what.next, now); depart(S, what, ev); }
  }
  S.time = end; const a = 1 - Math.exp(-dt / SITE.smooth); for (const k of lands(S)) { const P = S.partners[k]; const R = {}; for (const r of [...LANDS[k].lines, AFTER[k], ...(pactOn(S, k) ? Object.keys(got[k] || {}) : [])]) { const v = (P.rate?.[r] || 0) + (((got[k]?.[r] || 0) * 60) / dt - (P.rate?.[r] || 0)) * a; if (v > 1e-6) R[r] = v; } P.rate = R; if (!P.done && !P.after && landLeft(S, k) <= EPS && !LANDS[k].lines.some((r) => (stockOf(S, k)[r] || 0) > EPS) && !S.manifests.some((x) => x.to === k)) { P.done = true; for (const l of linesTo(S, k)) if (l.from === HOME) giveBack(S, l); ev.push({ type: 'fret_fini', at: k }); } }
}
/** La marchandise encore à quai au départ revient dans son stock : rien ne se perd. */
function giveBack(S, l) { const K = storeOf(S, l.from); for (const [r, q] of Object.entries(l.load)) K[r] = (K[r] || 0) + q; l.load = {}; }

/** État d'une ligne, pour la carte : 'arret', 'bloque', 'quai', 'route', 'retour', 'pret', 'charge' ou 'attente'. Lecture seule. */
export function lineState(S, l) {
  if (!l.on) return 'arret'; const go = trips(S, l.id); if (go.some((x) => x.leg === 'quai')) return 'quai'; if (go.length >= vehicles(S, l) || (go.length && sum(l.load) < 0.5)) return go.some((x) => x.leg === 'aller') ? 'route' : 'retour'; if (modeState(S, l.mode, l.from, l.to) !== 'ok') return 'bloque';
  const q = sum(l.load); if (q >= 0.5) return q >= Math.min(MODES[l.mode].cap, sum(wanted(S, l))) - 0.5 ? 'pret' : 'charge'; return go.length ? 'route' : 'attente';
}
/** Produits qui comptent pour l'étape en cours ou la suivante : les pièces demandées et ce qui sert à les fabriquer. */
export function stageGoods(S) { const o = new Set(); for (const i of [S.stage, S.stage + 1]) for (const r of Object.keys(stageAt(S, i)?.need || {})) if (PARTS[r]) { o.add(r); for (const k of Object.keys(PARTS[r].in)) o.add(k); } return o; }
/** Une ligne sert-elle ce filtre ? `f` : '', 'etape' ou un produit. */
export function lineServes(S, l, f) { if (!f) return true; const parts = LANDS[l.to]?.lines || []; if (f === 'etape') { const need = new Set(Object.keys({ ...stageAt(S)?.need, ...stageAt(S, S.stage + 1)?.need })); return parts.some((r) => need.has(r)); } return !!l.load?.[f] || parts.includes(f) || !!eats(S, l.to)[f] || trips(S, l.id).some((x) => x.goods[f]); }

// --- Gestes du joueur
/** Meilleur transport ouvert pour tenir la cadence, sinon le plus grand débit. */
export function preset(S, land, from = HOME) { const need = sum(eats(S, land)); const ok = MODE_KEYS.filter((k) => modeState(S, k, from, land) === 'ok').map((k) => ({ mode: k, n: Math.min(MODES[k].max, Math.max(1, Math.ceil((need * MODES[k].every) / 60 / MODES[k].cap - 1e-6))) })).map((x) => ({ ...x, flow: (MODES[x.mode].cap * x.n * 60) / MODES[x.mode].every, fee: (MODES[x.mode].fee * x.n * 60) / MODES[x.mode].every })); const good = ok.filter((x) => x.flow >= need - 1e-6).sort((a, b) => a.fee - b.fee); return good[0] || ok.sort((a, b) => b.flow - a.flow)[0]; }
export function openLine(S, { from = HOME, to, mode, n = 1, only, goods, min }) {
  if (S.land || !LANDS[to] || !onFret(S, to) || from === to || (from !== HOME && !onFret(S, from))) return no('type'); const st = modeState(S, mode, from, to); if (st !== 'ok') return no(st === 'pays' ? 'fret_pays' : 'fret_equip', { type: MODES[mode]?.needs }); if (from === HOME && mainLine(S, to)) return no('fret_deja'); if (from !== HOME && (!only?.length || !only.every((r) => LANDS[from].lines.includes(r) && LANDS[to].lines.some((p) => PARTS[p].in[r])))) return no('type');
  S.lineSeq = (S.lineSeq || 0) + 1; const l = { id: S.lineSeq, from, to, mode, n: Math.max(1, Math.min(MODES[mode].max, n)), on: true, load: {}, next: S.time + 20, born: S.time }; if (only) l.only = only; if (goods) l.goods = goods; if (min) l.min = min; S.freightLines.push(l); return { ok: true, l };
}
export function editLine(S, id, o) {
  const l = lineOf(S, id); if (!l) return no('type'); const mode = o.mode || l.mode; if (o.mode) { const st = modeState(S, mode, l.from, l.to); if (st !== 'ok') return no(st === 'pays' ? 'fret_pays' : 'fret_equip', { type: MODES[mode]?.needs }); l.mode = mode; l.n = Math.min(l.n, MODES[mode].max); if (sum(l.load) > MODES[mode].cap) giveBack(S, l); }
  if (o.prio !== undefined) for (const x of S.freightLines) x.prio = x === l && o.prio ? 1 : 0; if (o.n !== undefined) l.n = Math.max(1, Math.min(MODES[l.mode].max, o.n)); if (o.goods !== undefined) { if (o.goods && sum(o.goods) > 0) l.goods = o.goods; else delete l.goods; giveBack(S, l); } if (o.min !== undefined) { l.min = { ...l.min, ...o.min }; for (const r in l.min) if (!(l.min[r] > 0)) delete l.min[r]; }
  if (o.on !== undefined && o.on !== l.on) { l.on = o.on; if (!o.on) { giveBack(S, l); l.next = null; } else l.next = S.time + 20; } if (l.on && !Number.isFinite(l.next)) l.next = S.time + 20; return { ok: true, l };
}
/** Fermer une ligne : le quai rend sa marchandise, les véhicules partis finissent leur trajet et livrent. */
export function closeLine(S, id) { const l = lineOf(S, id); if (!l) return no('type'); giveBack(S, l); S.freightLines = S.freightLines.filter((x) => x !== l); return { ok: true }; }
export const pickState = (S, land, at) => { const P = S.partners[land]; return !P?.fret ? 'non' : P.picks?.[at] ? 'fait' : P.lvl >= at ? 'pret' : 'plus_tard'; };
export const pickCost = (S, land, at) => Math.round((LANDS[land].fee * (at === 3 ? 0.4 : 0.8)) / 50) * 50;
export function pick(S, land, at, k) { if (pickState(S, land, at) !== 'pret' || !PICKS[land][at].includes(k)) return no('type'); const cost = pickCost(S, land, at); if (S.credits < cost) return no('credits', { lack: Math.ceil(cost - S.credits) }); S.credits -= cost; S.partners[land].picks = { ...picksOf(S, land), [at]: k }; if (k === 'direct' && onFret(S, 'russie') && !S.freightLines.some((l) => l.from === 'russie' && l.to === land)) openLine(S, { from: 'russie', to: land, mode: 'public', n: 1, only: ['conducteur'] }); return { ok: true, cost }; }
/** Après la dernière pièce : le site travaille un bien de ta ville et le revend. La ligne reste la même. */
export function reconvert(S, land, on = true) { const P = S.partners[land]; if (!P?.fret || pactOn(S, land) || (on && landLeft(S, land) > EPS)) return no('type'); if (on) { P.after = true; const l = mainLine(S, land); if (l && !l.on) editLine(S, l.id, { on: true }); } else delete P.after; return { ok: true }; }

// --- Prévisions : ce qui limite, et ce que changerait un choix
/** Cadences par minute : installée, tenue par le transport, par la matière, et la plus faible des trois. `brake` : 'atelier', 'transport', 'matiere', 'ligne', 'demande' ou 'pause'. */
export function forecast(S, land) {
  const P = S.partners[land]; const need = eats(S, land); const total = sum(need); const L = linesTo(S, land).filter((l) => l.on && modeState(S, l.mode, l.from, l.to) === 'ok'); const flow = (l) => (MODES[l.mode].cap * vehicles(S, l) * 60) / MODES[l.mode].every;
  let haul = 1; let miss = null; let matter = 1; const own = L.find((l) => l.from === HOME); const taken = L.filter((l) => l.only).flatMap((l) => l.only); const main = Object.entries(need).filter(([r]) => !taken.includes(r)).reduce((n, [, q]) => n + q, 0); if (main > EPS) haul = own ? Math.min(1, flow(own) / main) : 0; for (const l of L) if (l.only) { const q = l.only.reduce((n, r) => n + (need[r] || 0), 0); if (q > EPS) haul = Math.min(haul, flow(l) / q); }
  for (const [r, q] of Object.entries(need)) { const from = L.find((l) => l.only?.includes(r))?.from; const f = S.flow?.r?.[r]; const made = from ? (S.partners[from].rate?.[r] || 0) : PARTS[r] ? (everywhere(S, r) > q * 5 ? q : lands(S).reduce((n, k) => n + (S.partners[k].rate?.[r] || 0), 0)) : f ? (S.stock[r] > q * 10 ? q : Math.max(0, f.made - (f.demand - (f.fret || 0)))) : 0; const x = Math.min(1, made / q); if (x < matter) { matter = x; miss = r; } }
  const part = total > EPS ? Math.min(1, haul, matter) : 0; const rest = landLeft(S, land); const brake = P.off ? 'pause' : rest <= EPS && !P.after ? 'demande' : !own && !L.length ? 'ligne' : haul < 0.999 && haul <= matter ? 'transport' : matter < 0.999 ? 'matiere' : 'atelier';
  if (pactOn(S, land) && brake === 'demande') return { brake: !own ? 'ligne' : haul < 0.999 && haul <= matter ? 'transport' : matter < 0.999 ? 'matiere' : 'atelier', miss, haul, matter, part, need, total, places: L.reduce((n, l) => n + flow(l), 0), lines: [] }; return { brake, miss, haul, matter, part, need, total, places: L.reduce((n, l) => n + flow(l), 0), lines: LANDS[land].lines.map((r) => { const cap = installed(S, land, r); const rate = P.off ? 0 : cap * part; const n = left(S, r); return { r, cap, rate, left: n, eta: n <= EPS ? 0 : rate > EPS ? (n / rate) * 60 : Infinity }; }) };
}
const clone = (S, land, over) => ({ ...S, partners: { ...S.partners, [land]: { ...S.partners[land], ...over } } });
const slowest = (f) => Math.max(0, ...f.lines.filter((x) => x.left > EPS).map((x) => x.eta));
/** Gain réel d'une option, avant de la payer. `gain` : part de cadence en plus ; 0 : inutile en ce moment. */
export function pickGain(S, land, at, k) { const a = forecast(S, land); const b = forecast(clone(S, land, { picks: { ...picksOf(S, land), [at]: k } }), land); const x = slowest(a); const y = slowest(b); return { gain: Number.isFinite(x) && y > 0 ? x / y - 1 : Number.isFinite(y) && !Number.isFinite(x) ? 1 : 0, before: a, after: b }; }
/** Et si le directeur gagnait un niveau ? */
export function levelGain(S, land) { const x = slowest(forecast(S, land)); const y = slowest(forecast(clone(S, land, { lvl: S.partners[land].lvl + 1 }), land)); return Number.isFinite(x) && y > 0 ? x / y - 1 : 0; }
/** Toute la matière, en ville, à quai, en route et à l'étranger : le bilan doit toujours tomber juste. */
export const ledger = (S) => Object.fromEntries(RES_KEYS.map((r) => [r, everywhere(S, r)]));
/** Ce que l'on peut vraiment expédier d'un produit, et ce qui est protégé. */
export function shares(S, r) { const quay = (S.freightLines || []).reduce((n, l) => n + (l.from === HOME ? l.load[r] || 0 : 0), 0); const keep = Math.min(S.stock[r], reserveOf(S, r)); const aside = Math.min(Math.max(0, S.stock[r] - keep), Math.max(0, (S.aside?.[r] || 0) - keep)); return { all: S.stock[r], keep, aside, quay, free: Math.max(0, S.stock[r] - keep - aside), away: (S.manifests || []).reduce((n, x) => n + (x.goods[r] || 0), 0), there: Object.values(S.partnerStocks || {}).reduce((n, k) => n + (k[r] || 0), 0) }; }

// --- Reprise volontaire d'un pays d'avant
/** Avant de convertir : cadence avant et après, stocks et bâtiments repris, remboursement. Rien ne change encore. */
export function convertPlan(S, land) {
  const P = S.partners[land]; if (!P || P.fret) return null; const L = S.lands[land]; const self = P.mode === 'self'; const before = Object.fromEntries(LANDS[land].lines.map((r) => [r, self ? P.avg?.[r] || 0 : S.flow.b.get(`p_${r}`)?.rate || 0])); const stock = L ? Object.fromEntries(RES_KEYS.filter((r) => L.stock[r] >= 1).map((r) => [r, Math.floor(L.stock[r])])) : {};
  const back = L ? Math.round(L.buildings.reduce((n, b) => n + (BUILDINGS[b.type].fixed || BUILDINGS[b.type].homes ? 0 : BUILDINGS[b.type].cost * (b.k || 1) * 0.5), 0)) : 0; const keep = { ...(P.keep || {}) }; for (const [r, q] of Object.entries(P.avg || {})) keep[r] = Math.max(keep[r] || 0, q); const T = clone(S, land, { fret: true, mode: 'dir', keep, off: false }); const way = preset(T, land); const after = {}; if (way) { const F = { ...T, freightLines: [...S.freightLines, { id: -1, from: HOME, to: land, mode: way.mode, n: way.n, on: true, load: {}, next: 0 }] }; for (const x of forecast(F, land).lines) after[x.r] = x.cap * Math.min(1, forecast(F, land).haul); }
  return { before, after, stock, back, way, keep, n: L ? L.buildings.length : 0 };
}
export function convert(S, land) { const p = convertPlan(S, land); if (!p) return no('type'); const P = S.partners[land]; const K = stockOf(S, land); const L = S.lands[land]; if (L) { for (const r of RES_KEYS) if (L.stock[r] > EPS) { if (LANDS[land].lines.includes(r) || Object.keys(PARTS).some((x) => PARTS[x].in[r] && LANDS[land].lines.includes(x))) plus(K, r, L.stock[r]); else S.stock[r] += L.stock[r]; } delete S.lands[land]; S.credits += p.back; } P.mode = 'dir'; P.fret = true; P.keep = p.keep; delete P.avg; const w = p.way; S.tradeVersion = Math.max(2, S.tradeVersion || 1); if (w) openLine(S, { to: land, mode: w.mode, n: w.n }); return { ok: true, p }; }
