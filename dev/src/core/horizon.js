// Trois horizons du chantier (GDD R3, §12.1) : ce qui arrive en dernier et pourquoi, ce que l'étape suivante demandera, et le projet de ville épinglé.
// Lecture seule, sauf `pin` et la répétition facultative de la dernière étape. Aucun texte ici : ui/horizon.js les raconte.
import { workOf, workPart, activeWorks } from './grand.js';
import { STAGES, PARTS, BUILDINGS, LEVEL, SCIENTISTS, stageAt } from './data.js';
import { siteRate, stageOf, stageLeft, reserveOf, running, def, capOf } from './economy.js';
import { prereqs, bottleneck, makerOf } from './goals.js';
import { MODES, forecast, vehicles, mainLine, stockOf, onFret, eats, linesTo } from './fret.js';
import { civicState, CIVIC_KEYS, quarterOf, wishState, nameOf } from './civil.js';
import { hoodsOf } from './gaps.js';
import { planClash } from './site.js';
import { DAY, homeCurve } from './power.js';

const EPS = 1e-6; const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
/** Instant, en secondes, où la quantité `q` est réunie : débit continu par minute, arrivées datées, puis débit lointain après `lag` secondes. */
export function when(q, rate, coming = [], far = 0, lag = 0, pool = 0) {
  if (q <= EPS) return 0; const stops = [...coming.map((x) => ({ at: Math.max(0, x.at), q: x.q })), ...(pool > EPS ? [{ at: lag, q: pool }] : []), { at: lag, q: 0, far: true }].sort((a, b) => a.at - b.at); let have = 0; let t = 0; let v = rate;
  for (const s of stops) { const next = have + (v * (s.at - t)) / 60; if (next >= q - EPS) return t + ((q - have) / v) * 60; have = next + s.q; t = s.at; if (s.far) v += far; if (have >= q - EPS) return t; } return v > EPS ? t + ((q - have) / v) * 60 : Infinity;
}
const country = (r) => PARTS[r]?.land;
/** Une matière du chantier : livré, stock libre et protégé, transit, fabrication nette, usages concurrents, plafond de réception, date. `boost` : et si on en produisait `mul` fois plus ? */
export function matInfo(S, r, q, boost = null) {
  const got = Math.min(q, S.site[r] || 0); const left = Math.max(0, q - got); const F = S.flow.r[r]; const keep = Math.min(S.stock[r], reserveOf(S, r)); const aside = Math.min(S.stock[r] - keep, S.aside?.[r] || 0); const stock = Math.max(0, S.stock[r] - (S.aside?.[r] || 0));
  const land = country(r); const fret = land && onFret(S, land); const mul = boost?.r === r ? boost.mul : 1; const coming = (S.manifests || []).filter((x) => x.leg === 'retour' && x.goods[r] > 0 && x.from === 'cadarache').map((x) => ({ at: x.end - S.time, q: x.goods[r] })); const l = fret && mainLine(S, land);
  const made = F.made * mul; const other = Math.max(0, F.used - (F.use.chantier || 0) - (F.use.vente || 0) - (F.use.navire || 0) - (F.use.commande || 0)); const net = Math.max(0, made - other); const far = fret && !S.partners[land].off && l?.on ? (S.partners[land].rate?.[r] || 0) * mul : 0; const pool = fret && l?.on ? Math.floor((stockOf(S, land)[r] || 0) + EPS) : 0; const lag = l ? MODES[l.mode].every * 0.75 / Math.max(1, vehicles(S, l)) + MODES[l.mode].every / 2 : 0;
  const cap = siteRate(S); const stop = S.siteFar ? 'route' : !S.feedSite ? 'arret' : ''; const miss = Math.max(0, left - stock); const tIn = (left / cap) * 60; const tMade = when(miss, net, coming, far, lag, pool); const eta = left <= EPS ? 0 : stop ? Infinity : Math.max(tIn, tMade);
  const drain = () => { for (const [i] of Object.entries(PARTS[r]?.in || def({ type: makerOf(S, r) })?.in || {})) { const f = S.flow.r[i]; const loss = f.used - f.made; if (loss > 0.05 && (S.stock[i] / loss) * 60 < tMade) return i; } return null; };
  return { r, q, got, left, stock: S.stock[r], free: Math.max(0, S.stock[r] - keep - aside), keep: keep + aside, transit: coming.reduce((n, x) => n + x.q, 0) + pool, moving: coming.reduce((n, x) => n + x.q, 0), ready: pool, next: coming.length ? Math.min(...coming.map((x) => x.at)) : null, made: made + far, other, net: net + far, cap, tIn, tMade, eta, stop, land, brake: left <= EPS ? '' : stop || (Number.isFinite(eta) ? (tIn >= tMade ? 'reception' : coming.length && miss <= coming.reduce((n, x) => n + x.q, 0) + EPS ? 'transit' : 'production') : 'vide'), unsure: left > EPS && !stop && Number.isFinite(tMade) && tMade > 60 ? drain() : null };
}
/** L'étape en cours : chaque matière avec sa date, la dernière à arriver et la fin prévue, en secondes de jeu. */
export function stageView(S, boost = null) {
  const st = stageOf(S); if (!st || S.land) return null; const mats = Object.entries(st.need).map(([r, q]) => matInfo(S, r, q, boost)); const todo = mats.filter((m) => m.left > 0.01); const last = todo.sort((a, b) => b.eta - a.eta || b.left / b.q - a.left / a.q)[0] || null; return { st, mats, last, eta: last ? last.eta : 0 };
}
/** Dit une cadence avec des nombres entiers : { n, min }, par exemple 7 en 25 minutes. */
export function plainRate(v) { if (!(v > 0.004)) return null; for (const min of [1, 5, 10, 15, 20, 25, 30, 45, 60, 120]) { const n = v * min; if (n >= 2.5 && Math.abs(n - Math.round(n)) / n < 0.03) return { n: Math.round(n), min }; } return { n: Math.max(1, Math.round(v * 120)), min: 120 }; }

const total = (f) => f.lines.reduce((n, x) => n + x.rate, 0); const swap = (S, land, over) => ({ ...S, partners: { ...S.partners, [land]: { ...S.partners[land], ...over } } });
/** Une intervention utile sur la matière la plus lente, avec la fin du chantier avant et après. Vide si rien ne change la date. */
export function intervention(S, V = stageView(S)) {
  const m = V?.last; if (!m || m.stop || m.brake === 'reception' || m.brake === 'transit') return null; const l = []; const add = (o, mul) => { if (!(mul > 1.001)) return; const after = stageView(S, { r: m.r, mul }).eta; if (after < V.eta - 1) l.push({ ...o, before: V.eta, after, gain: V.eta - after }); };
  if (m.land) {
    const P = S.partners[m.land]; if (!P) return { k: 'signer', land: m.land }; if (!P.fret) return { k: 'pays', land: m.land }; const f = forecast(S, m.land); if (f.brake === 'ligne') return { k: 'ligne', land: m.land }; const base = total(f); const line = mainLine(S, m.land); if (!(base > EPS)) return { k: f.brake, land: m.land, miss: f.miss };
    add({ k: 'directeur', land: m.land }, total(forecast(swap(S, m.land, { lvl: P.lvl + 1 }), m.land)) / base); if (line && line.n < MODES[line.mode].max) add({ k: 'vehicule', land: m.land, line: line.id, n: line.n + 1 }, total(forecast({ ...S, freightLines: S.freightLines.map((x) => (x === line ? { ...x, n: x.n + 1 } : x)) }, m.land)) / base);
    if (!l.length) return { k: f.brake, land: m.land, miss: f.miss };
  } else {
    const all = S.buildings.filter((b) => running(b) && def(b).out?.[m.r]); const sound = all.filter((b) => !(S.flow.b.get(b.id)?.causes || []).length && b.lvl < 10); const top = sound.sort((a, b) => capOf(S, b) - capOf(S, a))[0]; const F = S.flow.r[m.r]; if (top && F.made > EPS) add({ k: 'niveau', id: top.id, type: top.type }, 1 + (capOf(S, top) * (LEVEL.out(top.lvl + 1) / LEVEL.out(top.lvl) - 1)) / F.made);
    if (!l.length) return { k: 'maillon', fix: bottleneck(S, m.r) };
  }
  return l.sort((a, b) => b.gain - a.gain)[0];
}

// --- Ensuite
/** Besoins de l'étape suivante, avec ce qu'il faut pour les fabriquer : [{ r, q, have, ok, land, signed, in: [{ r, q, have }] }]. */
export function nextNeeds(S) {
  if (S.land || S.prep != null) return null; const st = stageAt(S, S.stage + 1); if (!st) return null; const now = stageOf(S); return { st, list: Object.entries(st.need).map(([r, q]) => {
    const have = Math.max(0, S.stock[r] - (now ? stageLeft(S, r) : 0)) + (S.manifests || []).reduce((n, x) => n + (x.leg === 'retour' ? x.goods[r] || 0 : 0), 0); const part = PARTS[r]; const type = !part && makerOf(S, r); const d = type && BUILDINGS[type]; const per = part ? part.in : d?.in ? Object.fromEntries(Object.entries(d.in).map(([i, n]) => [i, n / d.out[r]])) : {}; const miss = Math.max(0, q - have);
    return { r, q, have: Math.min(q, have), ok: miss < 0.5, land: part?.land, signed: !part || !!S.partners[part.land], type, built: !type || S.buildings.some((b) => b.type === type && !b.far), in: Object.entries(per).map(([i, n]) => ({ r: i, q: Math.ceil(miss * n - 1e-6), have: Math.min(Math.ceil(miss * n), Math.floor(S.stock[i])), land: PARTS[i]?.land })).filter((x) => x.q > 0) };
  }) };
}
/** Acier caché dans les poutres d'une étape, pièces comprises. */
export const steelOf = (need) => { const per = (r, i) => (BUILDINGS[r]?.in?.[i] || 0) / (BUILDINGS[r]?.out ? sum(BUILDINGS[r].out) : 1); const beam = Object.keys(BUILDINGS).find((k) => BUILDINGS[k].out?.poutre && !BUILDINGS[k].land); const piece = Object.keys(BUILDINGS).find((k) => BUILDINGS[k].out?.pieces && BUILDINGS[k].in?.acier); return { direct: need.acier || 0, poutres: Math.round((need.poutre || 0) * per(beam, 'acier')), pieces: Math.round((need.pieces || 0) * per(piece, 'acier')) }; };
/** Partage des supraconducteurs entre le Japon, les États-Unis et Cadarache : effet de chaque priorité sur la prochaine pièce, en secondes. */
export function cableChoice(S) {
  const jp = onFret(S, 'japon') ? eats(S, 'japon').conducteur || 0 : 0; const us = onFret(S, 'usa') ? eats(S, 'usa').conducteur || 0 : 0; const ru = onFret(S, 'russie') ? S.partners.russie.rate?.conducteur || 0 : S.flow.r.conducteur.made; if (!(jp + us > EPS)) return null; const out = (land, r, x, all) => { const cap = forecast(S, land).lines.find((l) => l.r === r)?.cap || 0; const v = cap * Math.min(1, x / Math.max(EPS, all)); return v > EPS ? 60 / v : Infinity; };
  const split = (first) => { if (first === 'japon') { const a = Math.min(jp, ru); return [a, Math.min(us, ru - a)]; } if (first === 'usa') { const b = Math.min(us, ru); return [Math.min(jp, ru - b), b]; } if (first === 'stock') return [0, 0]; const k = Math.min(1, ru / (jp + us)); return [jp * k, us * k]; };
  const lineTo = (land) => mainLine(S, land); const now = lineTo('japon')?.prio ? 'japon' : lineTo('usa')?.prio ? 'usa' : lineTo('japon') && !lineTo('japon').on && lineTo('usa') && !lineTo('usa').on ? 'stock' : ''; return { made: ru, want: jp + us, now, list: ['japon', 'usa'].filter((k) => (k === 'japon' ? jp : us) > EPS && lineTo(k)).map((k) => { const [a, b] = split(k); return { k, bobine: jp ? out('japon', 'bobine', a, jp) : 0, solenoide: us ? out('usa', 'solenoide', b, us) : 0 }; }) };
}
/** Donne la priorité à une ligne et la retire à l'autre. */
export function favour(S, k) { for (const land of ['japon', 'usa']) for (const l of linesTo(S, land)) if (land === k && !l.prio) l.prio = true; else if (land !== k && l.prio) delete l.prio; return { ok: true }; }
/** Qui consomme l'électronique, par minute. */
export function chipUse(S) { const F = S.flow.r.electronique; const to = (land) => (onFret(S, land) ? eats(S, land).electronique || 0 : 0); return [['habitants', F.use.habitants || 0], ['chine', to('chine')], ['allemagne', to('allemagne')], ['coree', to('coree')], ['chantier', F.use.chantier || 0]].filter(([, q]) => q > 0.005); }
export const chipGuard = (S) => { const l = (S.freightLines || []).filter((x) => x.from === 'cadarache' && eats(S, x.to).electronique); return { lines: l, on: l.length > 0 && l.every((x) => (x.min?.electronique || 0) >= 30) }; };
export function guardChips(S, on) { const { lines } = chipGuard(S); if (!lines.length) return { error: 'type' }; for (const l of lines) { l.min = { ...l.min, electronique: on ? 30 : 0 }; if (!on) delete l.min.electronique; } return { ok: true }; }

// --- Anneau : huit ensembles de plus, comptés sur les livraisons
export const LOT = 49;
/** Module : 1 secteur, 2 bobines, 48 écrans. Anneau : min(8, secteurs, paires de bobines, lots complets de 49 écrans). Lecture seule, aucun débit. */
export function ringOf(S, stage = S.stage) {
  if (stage < 6) return null; const x = stage === 6 || stage === 7 ? S.site || {} : {}; const f = (n) => Math.floor(n + EPS); if (stage === 6) return { first: true, sect: f(x.secteur || 0), coils: f(x.bobine || 0), screens: f(x.ecran || 0), done: 0, lots: 0, pairs: 0 };
  if (stage > 7) return { sect: 8, coils: 16, screens: 392, pairs: 8, lots: 8, done: 8 }; const sect = Math.min(8, f(x.secteur || 0)); const coils = Math.min(16, f(x.bobine || 0)); const screens = Math.min(392, f(x.ecran || 0)); const pairs = Math.floor(coils / 2); const lots = Math.floor(screens / LOT); return { sect, coils, screens, pairs, lots, done: Math.min(8, sect, pairs, lots) };
}

// --- Répétition facultative avant le premier plasma : un cycle de huit minutes, pointe du soir comprise
export const PEAK = homeCurve(20);
export const canRehearse = (S) => !S.land && S.stage === STAGES.length - 1 && S.prep == null && !(S.rehearsal && S.rehearsal.end == null);
export function rehearse(S) { if (!canRehearse(S)) return { error: 'type' }; S.rehearsal = { at: S.time, low: 1 }; return { ok: true }; }
export function rehearsalTick(S, ev) { const X = S.rehearsal; if (!X || X.end != null) return; const P = S.flow.power; const need = S.flow.serv.courant.need; X.low = Math.min(X.low, need > EPS ? Math.max(0, 1 - (P?.short || 0) / need) : 1); if (S.time - X.at < DAY) return; X.end = S.time; X.team = Math.floor(S.flow.hab[3]); X.ok = X.low > 0.999 && X.team >= SCIENTISTS; ev.push({ type: 'repetition', ok: X.ok, low: X.low }); }

// --- Ma ville
const civicPart = (x) => (x.v.length ? x.v.reduce((n, c) => n + Math.min(1, c.v / c.to), 0) / x.v.length : 0);
/** Avancement d'un projet épinglé : { k, id, part, done, gone, ... }. */
export function pinState(S, p = S.pinnedGoal) {
  if (!p) return null; if (p.k === 'civic') { const x = civicState(S, p.id); return { ...p, x, part: x.st === 'fait' ? 1 : civicPart(x), done: x.st === 'fait', gone: x.st === 'plus_tard' }; }
  if (p.k === 'wish') { const h = hoodsOf(S).find((y) => quarterOf(S, y) && y.cells.has(+p.at)); if (!h) return { ...p, part: 0, gone: true }; const w = wishState(S, h, p.id); return { ...p, h, part: w.part, done: w.done, name: nameOf(S, h) }; }
  if (p.k === 'plan') { const x = S.plans?.find((y) => y.id === p.id); return x ? { ...p, plan: x, part: 0, clash: !!planClash(S, x) } : { ...p, part: 1, done: true }; } if (p.k === 'grand') { const g = workOf(S, p.id); return { ...p, part: workPart(S, p.id), done: g?.st === 'fini', gone: !g }; } return null;
}
export function pin(S, p) { if (!p) { S.pinnedGoal = null; return { ok: true }; } S.pinnedGoal = { k: p.k, id: p.id, ...(p.at != null ? { at: +p.at } : {}) }; const x = pinState(S); return x && !x.gone && !x.done ? { ok: true } : (S.pinnedGoal = null, { error: 'type' }); }
/** Projets urbains que l'on peut épingler : réalisations, souhaits suivis par un quartier, plans posés. Six au plus. */
export function pinChoices(S) {
  const l = CIVIC_KEYS.map((id) => ({ k: 'civic', id })).filter((p) => ['cours', 'pret'].includes(civicState(S, p.id).st)); for (const h of hoodsOf(S)) { const q = quarterOf(S, h); for (const id of q?.on || []) l.unshift({ k: 'wish', id, at: h.at }); } for (const id of activeWorks(S)) l.unshift({ k: 'grand', id }); for (const p of (S.plans || []).slice(-2)) if (p.k === 'b') l.push({ k: 'plan', id: p.id }); return l.slice(0, 7).map((p) => pinState(S, p)).filter((p) => p && !p.gone && !p.done);
}
export { prereqs };
