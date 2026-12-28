// Centrales des pays sous contrat (GDD R3, lot F) : cinq phases menées par le directeur, une décision propre à chaque pays, plusieurs contrats à la fois.
// La matière arrive par la ligne de fret du pays (fret.js). Aucune ville à diriger. Les récompenses et la fin du jeu restent celles de nations.js.
// `R` : la partie. `P` : l'état du contrat, avec son horloge `t`, arrêtée pendant une absence pour ce qui pourrait nuire.
import { NATIONS, NATION_KEYS, NAT_STEPS } from './atlas.js';
import { BUILDINGS, LEVEL, RES } from './data.js';
import { meets, compute } from './economy.js';
import { canPay } from './commands.js';
import { natNeed, natDone, nationsOpen, newNat, finishNation, stepPay, INVEST, TOWNS, MAJORITY } from './nations.js';
import { nudge, rivalNow } from './startups.js';
import { note } from './shots.js';
import { rng } from './world.js';

const EPS = 1e-9; const no = (error, data) => ({ error, ...data });
/** `work` : unités posées par minute et par matière. `aim` : minutes visées par phase pour conseiller une ligne. Durées des aléas en secondes de jeu présent. */
export const PACT = { work: 30, aim: 18, limit: 2700, dry: [420, 240], quake: [660, 150], cold: [480, 180], late: 0.6, night: 1.25, wages: 40, watts: 30, back: 2400 };
/** Décision propre à chaque pays : chaque option a un prix (crédits, matières prises en ville) et un effet durable sur le chantier. */
export const DECIDE = {
  inde: { eau: { cost: 3000, mats: { beton: 40 } }, etaler: {} }, japon: { usine: { cost: 1500, mats: { beton: 30 } }, chantier: { cost: 1500, mats: { beton: 30 } } },
  coree: { marge: {}, stockage: { cost: 5000, mats: { electronique: 20 } } }, russie: { reserve: { mats: { bois: 120 } }, logements: { cost: 5000 } },
  usa: { calme: {}, presse: {}, inventeur: {} }, chine: { renfort: {}, budget: {} }, allemagne: {},
};
const WISHES = [['bois', 60], ['beton', 60], ['acier', 40], ['repas', 40], ['outils', 25], ['mobilier', 25]];
export const pactOf = (R, land) => R.nationalContracts?.[land] || null; export const pactOn = (R, land) => { const P = pactOf(R, land); return !!P && !P.done; };
export const pactsOn = (R) => NATION_KEYS.filter((k) => pactOn(R, k)); export const pactStage = (R, land) => { const P = pactOf(R, land); return P && !P.done ? natNeed(R, land, P.step) : null; };
/** 'fini', 'cours', 'pret' ou 'ferme'. Plusieurs contrats peuvent avancer ensemble. */
export const pactState = (R, land) => (natDone(R, land) ? 'fini' : pactOn(R, land) || R.nat?.now === land ? 'cours' : nationsOpen(R) && R.partners?.[land]?.fret ? 'pret' : 'ferme');
const lvlOf = (R, land) => R.partners[land]?.lvl || 1; const making = (R, land) => { const P = pactOf(R, land); return 2 * Object.values(BUILDINGS[`x_${land}`].out)[0] * LEVEL.out(lvlOf(R, land)) * (P.opt === 'inventeur' ? INVEST.inventeur.pace : 1) * (P.opt === 'renfort' ? PACT.night : 1); };
/** Part de cadence gagnée par l'usine si le directeur prend un niveau. */
export const paceUp = (R, land) => { const T = { ...R, partners: { ...R.partners, [land]: { ...R.partners[land], lvl: lvlOf(R, land) + 1 } } }; return making(T, land) / making(R, land); };
/** Puissance gardée pour la Corée, prise sur le réseau de la ville. */
export const pactPower = (R) => (R.nationalContracts && !R.land && pactOn(R, 'coree') && pactOf(R, 'coree').opt === 'marge' ? PACT.watts : 0);
/** Ce qui ralentit ou retient le site : { k, v } avec `v` la part de cadence gardée. */
export function pactBrake(R, land) {
  const P = pactOf(R, land); if (!P) return null; if (land === 'usa' && !P.opt) return { k: 'investisseur', v: 0 }; if (land === 'allemagne' && votesOf(P) < MAJORITY) return { k: 'vote', v: 0 };
  if (land === 'russie' && P.bad && P.opt !== 'reserve' && P.opt !== 'logements') return { k: 'gel', v: 0 }; if (land === 'inde' && P.bad && P.opt !== 'eau') return { k: 'sec', v: P.opt === 'etaler' ? 0.8 : PACT.late };
  if (land === 'japon' && P.bad) return { k: 'seisme', v: 0.5, part: P.opt === 'usine' ? 'chantier' : P.opt === 'chantier' ? 'usine' : 'tout' }; if (land === 'coree' && !P.opt) return { k: 'marge', v: PACT.late }; return null;
}
const slow = (R, land, part) => { const b = pactBrake(R, land); return !b ? 1 : b.part && b.part !== 'tout' && b.part !== part ? 1 : b.part ? 0 : b.v; };
/** Reste à poser et à fabriquer pour la phase en cours. */
export const pactLeft = (R, land, r) => Math.max(0, (pactStage(R, land)?.need[r] || 0) - (pactOf(R, land)?.site[r] || 0));
const laterP = (R, land) => { const P = pactOf(R, land); let n = 0; for (let i = P.step; i < NAT_STEPS.length; i += 1) n += natNeed(R, land, i).need[NATIONS[land].res] || 0; return Math.max(0, n - (P.site[NATIONS[land].res] || 0) - (R.partnerStocks[land]?.[NATIONS[land].res] || 0)); };
const recipe = (land) => { const d = BUILDINGS[`x_${land}`]; const q = Object.values(d.out)[0]; return Object.entries(d.in).filter(([r]) => !RES[r].danger).map(([r, n]) => [r, n / q]); }; // une matière dangereuse vient du pays lui-même
/** Matières que la ligne doit apporter, par minute. */
export function pactEats(R, land) { const st = pactStage(R, land); const o = {}; if (!st) return o; const res = NATIONS[land].res; for (const r of Object.keys(st.need)) if (r !== res && pactLeft(R, land, r) > EPS) o[r] = Math.min(PACT.work, st.need[r] / PACT.aim); if (laterP(R, land) > EPS) for (const [r, q] of recipe(land)) o[r] = (o[r] || 0) + q * making(R, land); return o; }
/** Quantité encore utile d'une matière : le reste de cette phase, et ce qu'il faut pour le produit du pays. */
export function pactWants(R, land, r) { const res = NATIONS[land].res; return (r === res ? 0 : pactLeft(R, land, r)) + laterP(R, land) * (Object.fromEntries(recipe(land))[r] || 0); }
/** Le site travaille `m` minutes avec ce qu'il a reçu : il fabrique son produit, puis pose ce que la phase demande. */
export function pactWork(R, land, m, K, got) {
  const P = pactOf(R, land); const st = pactStage(R, land); if (!st) return; const res = NATIONS[land].res; let q = Math.min(making(R, land) * m * slow(R, land, 'usine'), laterP(R, land)); for (const [r, n] of recipe(land)) q = Math.min(q, (K[r] || 0) / n); q = Math.max(0, q); for (const [r, n] of recipe(land)) K[r] = Math.max(0, (K[r] || 0) - q * n); K[res] = (K[res] || 0) + q; got[res] = (got[res] || 0) + q;
  const v = slow(R, land, 'chantier'); for (const r of Object.keys(st.need)) { const x = Math.min(PACT.work * m * v, pactLeft(R, land, r), Math.max(0, K[r] || 0)); if (x > 0) { K[r] -= x; P.site[r] = (P.site[r] || 0) + x; } }
}
/** Part faite de la phase, de 0 à 1. */
export function pactPart(R, land) { const st = pactStage(R, land); if (!st) return natDone(R, land) ? 1 : 0; const P = pactOf(R, land); const l = Object.entries(st.need); const m = l.reduce((n, [r, q]) => n + Math.min(1, (P.site[r] || 0) / q), 0) / l.length; return st.hold ? m * 0.7 + Math.min(1, P.hold / st.hold) * 0.3 : m; }
export const pactCost = (R) => pactsOn(R).reduce((n, k) => n + (pactOf(R, k).opt === 'renfort' ? PACT.wages : 0) + 15, 0);
export const votesOf = (P) => TOWNS.filter((k) => P.asks?.[k]?.ok).length;
const phase = (R, land, P) => { P.site = {}; P.hold = 0; if (land === 'chine') { P.due = P.t + PACT.limit; P.told = false; } };
/** Horloges, décisions en cours et fin de phase. `away` : aucune mauvaise nouvelle pendant une absence. */
export function pactsTick(R, dt, ev, away) {
  for (const land of pactsOn(R)) {
    const P = pactOf(R, land); if (!away) { P.t += dt; const [calm, bad] = { inde: PACT.dry, japon: PACT.quake, russie: PACT.cold }[land] || []; if (calm && P.t > P.turn) { P.bad = !P.bad; P.turn = P.t + (P.bad ? bad : calm); if (P.bad && !P.said) { P.said = true; ev.push({ type: 'pacte_alea', at: land }); } }
      if (land === 'chine' && !P.told && P.t > P.due) { P.told = true; nudge(R, 8); } if (P.pay && P.t > P.pay && P.opt === 'presse') { const q = Math.min(INVEST.presse.back, Math.max(0, R.credits - 2000)); R.credits -= q; P.pay = 0; ev.push({ type: 'nat_rembourse', credits: q, land: null }); } } else if (P.bad) P.bad = false;
    const st = pactStage(R, land); const full = Object.keys(st.need).every((r) => pactLeft(R, land, r) < 1e-6); if (st.hold && full && P.hold < st.hold && !pactBrake(R, land) && meets(R, { cond: st.cond }).every((c) => c.ok)) P.hold = Math.min(st.hold, P.hold + dt);
    if (!full || (st.hold && P.hold < st.hold)) continue; const good = land === 'chine' && P.t <= P.due; stepPay(R, good, P); P.step += 1; ev.push({ type: 'pacte', at: land, n: P.step, id: st.id }); if (P.step < NAT_STEPS.length) { phase(R, land, P); continue; }
    P.done = true; delete P.site; if (P.opt === 'presse') P.pay = 0; finishNation(R, land, { share: P.opt === 'calme' ? INVEST.calme.share : 0 }, ev);
  }
}

// --- Actions du joueur
export function startPact(R, land) { if (pactState(R, land) !== 'pret') return no('type'); const M = (R.nat ||= newNat()); if (!pactsOn(R).length && !M.now) { M.beaten = false; M.rival = rivalNow(R); } const P = { step: 0, site: {}, hold: 0, t: 0, t0: R.time }; const first = { inde: PACT.dry, japon: PACT.quake, russie: PACT.cold }[land]; if (first) P.turn = first[0]; if (land === 'allemagne') P.asks = asksOf(R); phase(R, land, P); R.nationalContracts[land] = P; delete R.partners[land].after; note(R, 'depart', land); R.flow = compute(R); return { ok: true }; }
/** Une centrale commencée dans la ville du pays continue ici, à la même phase, avec ce qui était déjà posé. */
export function resumePact(R, land, { step, site = {}, hold = 0, opt = '' }) { const r = startPact(R, land); if (r.error) return r; const P = pactOf(R, land); P.step = step; P.hold = hold; const need = pactStage(R, land).need; for (const [k, q] of Object.entries(site)) if (need[k]) P.site[k] = Math.min(q, need[k]); else if (R.stock[k] != null) R.stock[k] += q; if (opt && DECIDE[land][opt]) P.opt = opt; if (land === 'allemagne') for (const k of TOWNS) P.asks[k].ok = true; R.flow = compute(R); return { ok: true }; }
/** Quatre villes, quatre contributions : trois accords suffisent. */
function asksOf(R) { const r = rng((R.seed || 1) + 4211); r(); const o = {}; TOWNS.forEach((k, i) => { if (i === 2) o[k] = { cr: 2500 }; else if (i === 3) o[k] = { pr: 60 }; else { const [g, q] = WISHES[Math.floor(r() * WISHES.length)]; o[k] = { r: g, q }; } }); return o; }
export const decideState = (R, land) => { const P = pactOf(R, land); return P && !P.done && Object.keys(DECIDE[land]).length ? (P.opt ? 'fait' : 'attend') : land === 'allemagne' && P && !P.done && votesOf(P) < TOWNS.length ? (votesOf(P) < MAJORITY ? 'attend' : 'libre') : ''; };
const take = (R, cost, mats) => { const can = canPay(R, cost || 0, mats || {}); if (can.error) return can; R.credits -= cost || 0; for (const [r, q] of Object.entries(mats || {})) R.stock[r] -= q; return { ok: true }; };
export function decide(R, land, k) { const P = pactOf(R, land); const d = DECIDE[land]?.[k]; if (!d || decideState(R, land) !== 'attend') return no('type'); const r = take(R, d.cost, d.mats); if (r.error) return r; P.opt = k; if (land === 'usa') { R.credits += INVEST[k].cash; if (INVEST[k].time) P.pay = P.t + PACT.back; if (INVEST[k].nudge) nudge(R, INVEST[k].nudge); if (INVEST[k].part) for (const [r2, q] of Object.entries(pactStage(R, land).need)) if (r2 !== NATIONS.usa.res) P.site[r2] = Math.min(q, (P.site[r2] || 0) + Math.round(q * INVEST[k].part)); } R.flow = compute(R); return { ok: true }; }
export function contribute(R, k) { const P = pactOf(R, 'allemagne'); const a = P?.asks?.[k]; if (!a || a.ok || P.done) return no('type'); if (a.pr) { if (R.pr < a.pr) return no('points', { lack: Math.ceil(a.pr - R.pr) }); R.pr -= a.pr; } else { const r = take(R, a.cr, a.r ? { [a.r]: a.q } : {}); if (r.error) return r; } a.ok = true; if (votesOf(P) === TOWNS.length) R.pr += 60; R.flow = compute(R); return { ok: true, all: votesOf(P) === MAJORITY }; }
/** Effet chiffré d'une option : durée restante de la phase avant et après, en secondes de travail à pleine matière. */
export function decideGain(R, land, k) { const T = { ...R, nationalContracts: { ...R.nationalContracts, [land]: { ...pactOf(R, land), opt: k } } }; return { make: making(T, land) / Math.max(EPS, making(R, land)) - 1 }; }
