// Diagnostic du chantier, en lecture seule : pour chaque matière de l'étape, où elle est, qui la fabrique, ce qui la retient et le geste utile.
// Le chantier, la carte du monde, la fiche d'un pays, celle d'une ligne et le retour d'absence lisent tous ce module. Aucun texte ici (ui/watch.js), aucune règle recopiée : tout vient de fret.js, economy.js et goals.js.
import { PARTS, LANDS, LEVEL, stageAt } from './data.js';
import { stageOf, siteRate, running, def, capOf, reserveOf } from './economy.js';
import { landState } from './commands.js';
import { prereqs, bottleneck, makerOf } from './goals.js';
import { HOME, MODES, onFret, mainLine, linesTo, trips, stockOf, eats, left as toMake, forecast, modeState, installed } from './fret.js';
import { ahead, cityNet } from './ahead.js';

const EPS = 1e-6; const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
/** Causes qui ne demandent aucun geste : tout avance. */
export const CALM = ['fait', 'reception', 'couvert', 'pretes', 'chargement', 'voyage', 'atelier', 'avance', 'remplit'];

// --- Prévisions gardées en mémoire. L'écran demande, le calcul se fait après l'affichage, un à la fois : jamais dans une image.
let memory = new Map(); let queue = []; const latest = new Map();
const signature = (S) => [S.id, S.stage, S.feedSite, !!S.siteFar, Math.floor(S.time / 60), S.buildings.length, S.buildings.reduce((n, b) => n + b.lvl + (b.paused ? 0.5 : 0), 0), ...Object.entries(S.partners || {}).map(([k, P]) => `${k}${P.lvl}${P.off ? 'x' : ''}${Object.values(P.picks || {})}`), ...(S.freightLines || []).map((l) => `${l.id}${l.mode}${l.n}${l.on}${l.prio || ''}${JSON.stringify([l.goods, l.min, l.only])}`), JSON.stringify(S.aside || {})].join('|');
/** La fin prévue avec ce changement, ou null tant que le calcul n'est pas fait. */
export function peek(S, change = {}) { const key = `${signature(S)}#${JSON.stringify(change)}`; const x = memory.get(key); if (x) return x; if (!queue.some((q) => q.key === key)) queue.push({ key, S, change }); return null; }
/** Fait un calcul en attente. Renvoie vrai s'il en reste. */
export function work() { const q = queue.pop(); if (!q) return false; if (memory.size > 60) memory = new Map([...memory].slice(-20)); const x = ahead(q.S, q.change); const y = x ? { ...x, time: q.S.time } : { at: {}, end: Infinity, time: q.S.time }; memory.set(q.key, y); if (q.key.endsWith('#{}')) { if (latest.size > 6) latest.clear(); latest.set(`${q.S.id}|${q.S.stage}`, y); } return queue.length > 0; }
export const waiting = () => queue.length > 0; export const forget = () => { queue = []; memory.clear(); latest.clear(); };
/** Tout calculer d'un coup : tests et retour d'absence. */
export function settle(fn) { let x = fn(); for (let i = 0; i < 12 && queue.length; i += 1) { while (work()); x = fn(); } return x; }
const togo = (S, A, r) => (!A ? null : A.at[r] === Infinity || A.at[r] === undefined ? Infinity : Math.max(0, A.at[r] - (S.time - A.time)));

/** Dernière fin calculée pour cette étape, pour le bandeau : jamais recalculée à chaque image, au plus toutes les cinq minutes de jeu. */
export function known(S) { const k = `${S.id}|${S.stage}`; const x = latest.get(k); if (!x || S.time - x.time > 300 || S.time < x.time) peek(S); return x && S.time >= x.time && S.time - x.time < 1200 ? Math.max(0, x.end - (S.time - x.time)) : 0; }

// --- Où est cette matière ?
/** Cinq endroits, dont la somme fait toujours la quantité demandée : reçu, en ville, en voyage, prêt chez le partenaire, encore à fabriquer. `more` : ce qui existe en plus. */
export function places(S, r, q) {
  const got = Math.min(q, S.site[r] || 0); let rest = q - got; const take = (n) => { const x = Math.min(rest, Math.max(0, n)); rest -= x; return x; }; const land = PARTS[r]?.land; const fret = land && onFret(S, land); const stock = Math.max(0, (S.stock[r] || 0) - (S.aside?.[r] || 0)); const back = fret ? (S.manifests || []).filter((x) => x.leg === 'retour' && x.from === HOME && x.goods[r] > EPS) : []; const away = back.reduce((n, x) => n + x.goods[r], 0); const there = fret ? stockOf(S, land)[r] || 0 : 0; const whole = Math.floor(there + EPS);
  const city = take(stock); const moving = take(away); const ready = take(whole); return { got, city, moving, ready, make: rest, started: rest > EPS ? Math.min(rest, Math.max(0, there - whole)) : 0, more: Math.max(0, stock + away + whole - city - moving - ready) };
}
/** D'autres fabrications attendent-elles la même matière ? Le stock est alors partagé, pas réservé. */
export const sharedWith = (S, r) => Object.keys(PARTS).filter((p) => PARTS[p].in[r] && toMake(S, p) > EPS && (S.partners[PARTS[p].land] || stageOf(S)?.need[p]));

// --- Prochain évènement réel
function nextOf(S, r, land, P) {
  const l = land && mainLine(S, land); if (!land || !onFret(S, land)) { if (P.city > EPS && S.feedSite && !S.siteFar) return { k: 'recoit', q: siteRate(S) }; const made = S.flow.r[r].made; return made > 0.004 ? { k: 'fabrique', q: made } : null; }
  const go = (S.manifests || []).filter((x) => x.to === land && x.from === HOME); const back = go.filter((x) => x.leg === 'retour' && x.goods[r] > EPS).sort((a, b) => a.end - b.end)[0]; if (back) return { k: 'ville', q: back.goods[r], at: back.end - S.time, id: back.id }; if (P.city > EPS && S.feedSite && !S.siteFar) return { k: 'recoit', q: siteRate(S) };
  const out = go.filter((x) => x.leg !== 'retour').sort((a, b) => a.end - b.end)[0]; if (out) return { k: out.leg === 'quai' ? 'quai' : P.ready > EPS ? 'enleve' : 'usine', q: P.ready, goods: { ...out.goods }, at: Math.max(0, out.end - S.time), id: out.id };
  return l?.on && Number.isFinite(l.next) && sum(l.load) >= 0.5 ? { k: 'depart', goods: { ...l.load }, at: Math.max(0, l.next - S.time), line: l.id } : null;
}

// --- Pourquoi ça n'avance pas, ou pas assez
/** Le geste qui répond à un maillon faible trouvé par goals.js. */
export function gesture(S, f) { if (!f) return null; if (f.idle) return { a: 'select', v: f.idle, t: 'wa_see' }; if (f.build) return { a: 'type', v: f.build, t: 'wa_build', x: f.build }; if (f.zone) { const k = makerOf(S, f.res); return k ? { a: 'type', v: k, t: 'wa_build', x: k } : null; } if (f.open === 'pays') return { a: 'pays', v: f.land, t: 'wa_land', x: f.land }; return f.open ? { a: 'open', v: f.open, t: 'wa_see' } : null; }
/** Pourquoi une matière manque à Cadarache. `need` : ce qu'il en faut par minute. */
export function homeWhy(S, i, need = 0, keep = 0) {
  const F = S.flow.r[i]; const stock = S.stock[i]; const held = Math.max(reserveOf(S, i), S.aside?.[i] || 0, keep); const see = { a: 'res', v: i, t: 'wa_res', x: i }; const have = Math.max(0, cityNet(S, i)); const data = { i, need, have, stock, held };
  const makers = S.buildings.filter((b) => def(b).out?.[i]); const on = makers.filter(running); if (stock >= 1 && held >= stock - 0.5 && need > have) return { k: 'reserve', ...data, act: see }; if (!makers.length) return { k: 'absent', ...data, act: gesture(S, { build: makerOf(S, i) }) }; if (!on.length) return { k: 'arrete', ...data, act: { a: 'select', v: makers[0].id, t: 'wa_see' } };
  const sold = (F.use.vente || 0) + (F.use.navire || 0) + (F.use.commande || 0); if (sold > 0.05 && have < need && have + sold > have * 1.05) return { k: 'vente', ...data, sold, act: { a: 'open', v: 'commerce', t: 'wa_sales' } };
  for (const b of on) { const c = S.flow.b.get(b.id)?.causes || []; const w = c.find((x) => x.k === 'travail' && x.v < 0.9); if (w) return { k: 'personnel', ...data, type: b.type, act: { a: 'select', v: b.id, t: 'wa_see' } }; }
  for (const b of on) { const c = (S.flow.b.get(b.id)?.causes || []).find((x) => x.k === 'intrant' && x.v < 0.95); if (c) return { k: 'amont', ...data, type: b.type, y: c.res, act: gesture(S, bottleneck(S, i)) || see }; } return { k: 'production', ...data, type: makerOf(S, i), act: gesture(S, bottleneck(S, i)) || see };
}
/** Cause prouvée pour une pièce faite à l'étranger, puis pour ce dont elle a besoin. `seen` : protège des boucles entre pays. */
function landWhy(S, r, P, seen = []) {
  const land = PARTS[r].land; const X = S.partners[land]; const goLand = { a: 'pays', v: land, t: 'wa_land', x: land };
  if (!X) return landState(S, land) === 'pret' ? { k: 'accord', land, act: { ...goLand, t: 'wa_deal' } } : { k: 'accord_tard', land, n: LANDS[land].from, act: null };
  if (!X.fret) return X.off ? { k: 'pause', land, act: { a: 'rest', v: land, t: 'wa_wake' } } : { k: 'ancien', land, act: goLand };
  const l = mainLine(S, land); if (!l) return { k: 'ligne', land, act: { a: 'linenew', v: land, t: 'wa_prepare', x: land } }; const goLine = { a: 'line', v: l.id, t: 'wa_line' }; if (!l.on) return { k: 'ligne_arret', land, act: { ...goLine, t: 'wa_line_on' } }; const st = modeState(S, l.mode, l.from, l.to); if (st !== 'ok') return { k: 'equipement', land, mode: l.mode, type: MODES[l.mode].needs, act: goLine };
  if (X.off) return { k: 'pause', land, act: { a: 'rest', v: land, t: 'wa_wake' } }; if (P && P.ready > EPS && P.make < 0.01) return { k: 'pretes', land, n: P.ready, act: goLine };
  const f = forecast(S, land); const K = stockOf(S, land); const out = trips(S, l.id).filter((x) => x.leg !== 'retour'); if (out.some((x) => x.leg === 'quai')) return { k: 'quai', land, act: goLine };
  const ins = Object.keys(PARTS[r].in); const need = eats(S, land); const parts = [...ins].map((i) => ({ i, have: K[i] || 0, min: need[i] > EPS ? (K[i] || 0) / need[i] : Infinity })).sort((a, b) => a.min - b.min); const dry = parts[0];
  if (l.goods && dry && !(l.goods[dry.i] > 0) && need[dry.i] > EPS && !linesTo(S, land).some((x) => x !== l && x.on && x.only?.includes(dry.i))) return { k: 'filtre', land, i: dry.i, act: goLine };
  const first = !trips(S, l.id).length && !(l.runs > 0); if (f.brake === 'matiere') {
    const i = f.miss; const on = out.filter((x) => x.goods[i] > EPS).sort((a, b) => a.end - b.end)[0]; const enough = PARTS[i] ? false : Math.max(0, S.stock[i] - reserveOf(S, i)) > (need[i] || 0) * 10; if (on && enough) return { k: 'voyage', land, i, at: on.end - S.time, q: on.goods[i], min: need[i] ? (K[i] || 0) / need[i] : 0, act: { a: 'cargo', v: on.id, t: 'wa_follow' } }; if (first && enough) return { k: 'chargement', land, load: { ...l.load }, act: goLine };
    if (PARTS[i]) { if (seen.includes(i)) return { k: 'boucle', land, i, act: goLand }; const direct = linesTo(S, land).find((x) => x.only?.includes(i)); const root = landWhy(S, i, null, [...seen, r]); return { k: 'chaine', land, i, from: PARTS[i].land, direct: direct?.id || 0, root, act: root.act || goLand }; } const h = homeWhy(S, i, need[i] || 0, l.min?.[i] || 0); return { k: 'matiere', land, i, home: h, act: h.act };
  }
  if (first) return { k: 'chargement', land, load: { ...l.load }, act: goLine }; if (f.brake === 'transport') return { k: 'petite', land, need: sum(need), room: f.places, part: f.haul, act: { ...goLine, t: 'wa_line_big' } };
  if (S.partners[land].why?.[r] === 'retour') return { k: 'plein', land, n: Math.floor(K[r] || 0), act: goLine }; if (dry && dry.min < 0.3) { const on = out.sort((a, b) => a.end - b.end)[0]; if (on) return { k: 'voyage', land, i: dry.i, at: on.end - S.time, q: on.goods[dry.i] || 0, min: dry.min, act: { a: 'cargo', v: on.id, t: 'wa_follow' } }; if (!PARTS[dry.i]) { const free = S.stock[dry.i] - Math.max(reserveOf(S, dry.i), l.min?.[dry.i] || 0); if (free < need[dry.i] * 3) { const h = homeWhy(S, dry.i, Math.max(need[dry.i], cityNet(S, dry.i) * 1.1), l.min?.[dry.i] || 0); return { k: 'matiere', land, i: dry.i, home: h, act: h.act }; } } return { k: 'remplit', land, i: dry.i, act: goLine }; }
  return { k: 'atelier', land, rate: S.partners[land].rate?.[r] || 0, cap: installed(S, land, r), act: null };
}
function whyOf(S, r, P, land) {
  if (P.left <= 0.01) return { k: 'fait', act: null }; if (S.siteFar) return { k: 'route', act: { a: 'roads', v: '', t: 'wa_road' } }; if (!S.feedSite) return { k: 'coupe', act: { a: 'feed', v: '', t: 'wa_feed' } }; if (P.moving + P.ready + P.make < 0.01) return { k: 'reception', cap: siteRate(S), act: null }; if (land && P.ready + P.make < 0.01) return { k: 'couvert', n: P.moving, act: null }; if (land) return landWhy(S, r, P);
  const net = cityNet(S, r); if (net > 0.05) { const c = homeWhy(S, r, net * 1.5); return { ...(c.k === 'reserve' || c.k === 'vente' ? { k: 'production', type: makerOf(S, r) } : c), k: c.k === 'production' || c.k === 'reserve' || c.k === 'vente' ? 'avance' : c.k, i: r, rate: net, act: c.k === 'production' || c.k === 'reserve' || c.k === 'vente' ? null : c.act }; } return homeWhy(S, r, 1);
}
/** Tout ce qu'il faut savoir d'une matière de l'étape. */
export function pieceWatch(S, r, q) { const P = places(S, r, q); P.left = q - P.got; const land = PARTS[r]?.land || ''; return { r, q, land, type: land ? '' : makerOf(S, r), ...P, shared: sharedWith(S, r).filter((p) => p !== r), next: P.left > 0.01 ? nextOf(S, r, land, P) : null, why: whyOf(S, r, P, land) }; }

/** L'étape entière. `last` : ce qui fixe la fin. `block` : une condition qui n'est pas une matière et qui retient tout. */
export function stageWatch(S) {
  if (S.land || S.prep != null || !stageAt(S)) return null; const st = stageOf(S); const p = prereqs(S, st); const A = peek(S); const list = Object.entries(st.need).map(([r, q]) => ({ ...pieceWatch(S, r, q), eta: null })); for (const x of list) x.eta = x.left <= 0.01 ? 0 : togo(S, A, x.r);
  // Tout va bien aujourd'hui, mais une matière s'épuisera avant la fin : on le dit maintenant, avec le geste qui l'évite.
  if (A) for (const x of list) if (x.eta === Infinity && x.land && CALM.includes(x.why.k)) { const i = Object.keys(PARTS[x.r].in).filter((k) => A.dry?.[k] !== undefined).sort((a, b) => A.dry[a] - A.dry[b])[0]; if (i) { const h = homeWhy(S, i, Math.max(0.1, eats(S, x.land)[i] || 0), mainLine(S, x.land)?.min?.[i] || 0); x.why = { k: 'tarit', land: x.land, i, at: Math.max(0, A.dry[i] - (S.time - A.time)), home: h, act: h.act }; } }
  const todo = list.filter((x) => x.left > 0.01); const rank = (x) => (x.eta == null ? 0 : x.eta === Infinity ? 1e12 : x.eta) + (CALM.includes(x.why.k) ? 0 : 1e6) * (A ? 0 : 1); const sorted = [...todo].sort((a, b) => rank(b) - rank(a) || (CALM.includes(a.why.k) ? 1 : 0) - (CALM.includes(b.why.k) ? 1 : 0) || b.left / b.q - a.left / a.q); const last = sorted[0] || null;
  const same = last ? sorted.slice(1).filter((x) => (last.eta === Infinity ? x.eta === Infinity : last.eta > 0 && x.eta >= last.eta * 0.95)) : []; const cond = p.cond.filter((c) => !c.ok); return { st, list, todo, last, same, cond, block: !todo.length && cond.length ? cond[0] : null, eta: !todo.length ? 0 : last.eta, known: !!A };
}

// --- Accélérer : comparer avant de payer
/** Réglages qui pourraient faire arriver cette pièce plus tôt. `change` : à donner à `peek`. */
export function options(S, x) {
  const l = []; if (x.land) { const P = S.partners[x.land]; const line = P?.fret && mainLine(S, x.land); if (!line) return l; if (P.lvl < 10) l.push({ k: 'directeur', land: x.land, n: P.lvl + 1, change: { lvl: { [x.land]: P.lvl + 1 } } }); if (line.n < MODES[line.mode].max) l.push({ k: 'vehicule', land: x.land, line: line.id, mode: line.mode, n: line.n + 1, change: { line: { id: line.id, n: line.n + 1 } } }); return l; }
  const top = S.buildings.filter((b) => running(b) && def(b).out?.[x.r] && b.lvl < 10).sort((a, b) => capOf(S, b) - capOf(S, a))[0]; const F = S.flow.r[x.r]; if (top && F.made > EPS) l.push({ k: 'niveau', id: top.id, type: top.type, n: top.lvl + 1, change: { mul: { [x.r]: 1 + (capOf(S, top) * (LEVEL.out(top.lvl + 1) / LEVEL.out(top.lvl) - 1)) / F.made } } }); return l;
}
/** Matières de plus demandées par le niveau suivant, et ce que la ville ne peut pas suivre. */
export function levelNeeds(S, land) { const P = S.partners[land]; const T = { ...S, partners: { ...S.partners, [land]: { ...P, lvl: P.lvl + 1 } } }; const a = eats(S, land); const b = eats(T, land); return Object.keys(b).map((r) => { const have = PARTS[r] ? S.partners[PARTS[r].land]?.rate?.[r] || 0 : Math.max(0, cityNet(S, r)); return { r, more: b[r] - (a[r] || 0), need: b[r], lack: Math.max(0, b[r] - have), rich: S.stock[r] > b[r] * 60 }; }); }
/** Effet d'un réglage sur la pièce et sur toute l'étape, en secondes gagnées. null : calcul en cours. `sure` faux : la date reste inconnue. */
export function compare(S, x, change) { const a = peek(S); const b = peek(S, change); if (!a || !b) return null; const g = (u, v) => (Number.isFinite(u) && Number.isFinite(v) ? u - v : !Number.isFinite(u) && Number.isFinite(v) ? Infinity : 0); return { piece: g(a.at[x.r], b.at[x.r]), stage: g(a.end, b.end), sure: Number.isFinite(b.end), before: a.end, after: b.end, pieceBefore: a.at[x.r], pieceAfter: b.at[x.r] }; }
/** Le meilleur réglage pour ce qui fixe la fin. null : rien à proposer ou calcul en cours. */
export function better(S, W = stageWatch(S)) { if (!W?.last || !['atelier', 'petite', 'avance', 'plein'].includes(W.last.why.k)) return null; const l = options(S, W.last).map((o) => ({ ...o, c: compare(S, W.last, o.change) })); if (l.some((o) => !o.c)) return { wait: true }; const best = l.filter((o) => o.c.stage >= 60).sort((a, b) => b.c.stage - a.c.stage)[0]; return best || (l.length ? { none: true, list: l } : null); }
/** La chaîne d'une pièce, jusqu'aux matières de Cadarache : [{ r, land, depth, direct }]. Sans boucle. */
export function chain(S, r, depth = 0, seen = []) { const land = PARTS[r]?.land; if (!land || seen.includes(r)) return []; return Object.keys(PARTS[r].in).flatMap((i) => [{ r: i, for: r, land: PARTS[i]?.land || '', depth, direct: !!PARTS[i] && linesTo(S, land).some((x) => x.only?.includes(i)) }, ...chain(S, i, depth + 1, [...seen, r])]); }
/** Ce que l'accord engage, avant de signer ou après : matières par minute à pleine charge, comparées à ce que la ville produit en plus. */
export function dealOf(S, land) { const T = S.partners[land]?.fret ? S : { ...S, partners: { ...S.partners, [land]: { mode: 'dir', lvl: 1, fret: true } }, partnerStocks: { ...S.partnerStocks } }; const need = {}; for (const r of LANDS[land].lines) for (const i in PARTS[r].in) need[i] = (need[i] || 0) + (installed(T, land, r) * PARTS[r].in[i]) / PARTS[r].out; return { gives: Object.entries(need).map(([r, q]) => { const from = PARTS[r]?.land || ''; const net = from ? S.partners[from]?.rate?.[r] || 0 : Math.max(0, cityNet(S, r)); return { r, q, from, net, ok: net >= q * 0.98, stock: S.stock[r] || 0 }; }), makes: LANDS[land].lines.map((r) => ({ r, q: installed(T, land, r), need: stageOf(S)?.need?.[r] || 0, all: toMake(S, r) })), T }; }
