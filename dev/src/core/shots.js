// Essais d'ITER : batteries géantes à remplir, tirs de plasma avec un risque, usure de la machine, savoir gagné.
// Un tir raté coûte du temps et de l'usure, jamais la partie : il augmente les chances du tir suivant.
import { rng } from './world.js';

export const CELL_MAX = 1500; // énergie que les batteries géantes peuvent garder
export const FILL = { douce: 160, vite: 420 }; // courant pris pour les remplir : le courant en trop, ou autant que possible
export const COOL = 60; // secondes de froid entre deux tirs
export const FUND_GOAL = 120000; export const REPEAT = 0.35; // ce que rapporte une expérience déjà réussie
/**
 * Expériences. `need` : énergie du tir. `base` : chance de départ. `after` : ce qu'il faut avoir réussi.
 * `opens` : avantage durable donné par la première réussite (chapters.js). `help` : ce que la réussite change pour les tirs suivants.
 */
export const SHOTS = {
  allumage: { need: 300, base: 90, wear: 6, cr: 4000, pr: 60, fund: 8000 },
  long: { need: 900, base: 70, wear: 20, cr: 7000, pr: 220, fund: 14000, after: ['allumage'], opens: 'continuite', main: true },
  chaud: { need: 700, base: 55, wear: 14, cr: 14000, pr: 160, fund: 18000, after: ['allumage'], fail: 'arret', main: true },
  glacons: { need: 500, base: 70, wear: 8, cr: 5000, pr: 140, fund: 10000, after: ['allumage'], help: 'chance' },
  chaleur: { need: 600, base: 68, wear: 12, cr: 5000, pr: 150, fund: 10000, after: ['allumage'], help: 'usure' },
  equipes: { need: 500, base: 74, wear: 8, cr: 6000, pr: 200, fund: 10000, after: ['long'], opens: 'coordination', main: true },
  tritium: { need: 800, base: 60, wear: 12, cr: 9000, pr: 180, fund: 14000, after: ['chaud'], opens: 'matiere', main: true },
  alpha: { need: 800, base: 54, wear: 14, cr: 8000, pr: 260, fund: 12000, after: ['chaud'], help: 'chance' },
  laser: { need: 350, base: 86, wear: 4, cr: 3000, pr: 240, fund: 7000, after: ['allumage'] },
  marathon: { need: 1100, base: 66, wear: 16, cr: 9000, pr: 240, fund: 14000, after: ['long'], help: 'charge' },
  tempete: { need: 600, base: 72, wear: 22, cr: 5000, pr: 280, fund: 11000, after: ['allumage'], help: 'calme' },
  mur: { need: 700, base: 70, wear: 6, cr: 7000, pr: 200, fund: 12000, after: ['chaleur'], pick: true },
  pilote: { need: 650, base: 76, wear: 8, cr: 8000, pr: 260, fund: 12000, after: ['long'], tool: 'quantique', help: 'chance' },
  poire: { need: 750, base: 52, wear: 14, cr: 9000, pr: 260, fund: 13000, after: ['chaud'], help: 'chance' },
  dix: { need: 1500, base: 45, wear: 24, cr: 25000, pr: 500, fund: 24000, after: ['long', 'chaud', 'equipes', 'tritium'], opens: 'derniere' },
};
export const SHOT_KEYS = Object.keys(SHOTS);
/** Les deux murs comparés par l'expérience « mur neuf ». Le joueur garde celui qu'il préfère. */
export const WALLS = { tungstene: { wear: 0.75 }, lithium: { odds: 6 } };
export function pickWall(S, k) { if (!S.iter?.done.mur || S.iter.wall || !WALLS[k]) return { error: 'type' }; S.iter.wall = k; return { ok: true, k }; }
/** Réglage du tir : prudent, normal ou osé. */
export const STYLES = { prudent: { odds: 14, gain: 0.7, wear: 0.7 }, normal: { odds: 0, gain: 1, wear: 1 }, ose: { odds: -18, gain: 1.6, wear: 1.5 } };
const HAND = [-20, -5, 8, 18]; // le pilotage du joueur, de zéro à trois étoiles ; l'équipe seule ne change rien
const FAILS = ['court', 'froid', 'arret'];
export const WORN = 80; // au-delà, la machine doit être réparée avant de tirer

export const newIter = () => ({ charge: 0, wear: 0, rest: 0, fund: 0, mode: 'douce', done: {}, tries: {}, shots: 0, wins: 0, fix: 0 });
/** Prépare les essais dès que le tokamak est fini. Une partie qui a déjà fait ses essais à l'ancienne les garde. */
export function openIter(S) {
  if (S.iter || S.stage < 12 || S.land) return S.iter; const I = S.iter = newIter(); const had = (k) => S.done.includes(k); const put = (...l) => { for (const k of l) I.done[k] = 1; };
  if (had('continuite')) put('allumage', 'long'); if (had('matiere')) put('allumage', 'chaud', 'tritium'); if (had('coordination')) put('allumage', 'long', 'equipes'); if (had('derniere')) { put('allumage', 'long', 'chaud', 'equipes', 'tritium', 'dix'); I.fund = FUND_GOAL; }
  return I;
}
/** La machine existe encore : le démontage n'a pas commencé. */
export const machineOn = (S) => !!S.iter && !S.decom;
export const shotOpen = (S, id) => (SHOTS[id].after || []).every((k) => S.iter.done[k]);
export const fueled = (S) => (S.stock.deuterium || 0) >= 4 && (S.stock.tritium || 0) >= 2;
/** Chance de réussite, de 5 à 97. `stars` : pilotage du joueur, ou null si l'équipe s'en charge. */
export function odds(S, id, style, stars = null) {
  const I = S.iter; const s = SHOTS[id]; const helps = SHOT_KEYS.filter((k) => SHOTS[k].help === 'chance' && I.done[k]).length;
  return Math.max(5, Math.min(97, s.base + STYLES[style].odds + Math.min(36, (I.tries[id] || 0) * 12) + (I.done[id] ? 10 : 0) + helps * 5 + (WALLS[I.wall]?.odds || 0) + (fueled(S) ? 6 : 0) - I.wear / 4 + (stars == null ? 0 : HAND[stars])));
}
export const oddsWord = (n) => (n >= 75 ? 'probable' : n >= 45 ? 'incertain' : 'ose');
export const wearOfShot = (S, id, style) => Math.round(SHOTS[id].wear * STYLES[style].wear * (S.iter.done.chaleur ? 0.75 : 1) * (WALLS[S.iter.wall]?.wear || 1));
/** Énergie d'un tir : le marathon apprend à en gaspiller moins. */
export const needOf = (S, id) => Math.round((SHOTS[id].need * (S.iter?.done.marathon && id !== 'marathon' ? 0.85 : 1)) / 10) * 10;
export const toolOk = (S, id) => !SHOTS[id].tool || S.buildings.some((b) => b.type === SHOTS[id].tool && !b.far && !b.paused && !b.susp);
export function gainOf(S, id, style) { const s = SHOTS[id]; const k = STYLES[style].gain * (S.iter.done[id] ? REPEAT : 1); const r = (n, u) => Math.round((n * k) / u) * u; return { cr: r(s.cr, 100), pr: r(s.pr, 5), fund: r(s.fund, 100) }; }
/** Ce qui empêche de tirer maintenant, ou null. */
export function shotBlock(S, id) {
  const I = S.iter; const s = SHOTS[id]; if (!I || !s || S.land) return { why: 'type' }; if (S.decom) return { why: 'fini' }; if (!shotOpen(S, id)) return { why: 'avant', list: s.after.filter((k) => !I.done[k]) };
  if (!toolOk(S, id)) return { why: 'outil', type: s.tool }; if (I.fix > S.time) return { why: 'repare', left: I.fix - S.time }; if (I.wear >= WORN) return { why: 'usure' }; if (I.rest > S.time) return { why: 'froid', left: I.rest - S.time }; if (I.charge < needOf(S, id) - 1e-6) return { why: 'charge', left: needOf(S, id) - I.charge }; return null;
}
/** Le tir lui-même. Renvoie la réussite, ce qu'elle rapporte ou la cause de l'échec, et ce que l'on a appris. */
export function fire(S, id, style = 'normal', stars = null) {
  if (!STYLES[style]) return { error: 'type' }; const b = shotBlock(S, id); if (b) return { error: 'tir', block: b }; const I = S.iter; const s = SHOTS[id]; const chance = odds(S, id, style, stars); const fuel = fueled(S);
  I.charge -= needOf(S, id); I.shots += 1; if (fuel) { S.stock.deuterium -= 4; S.stock.tritium -= 2; } const R = rng((S.seed || 1) + 6151 * I.shots + SHOT_KEYS.indexOf(id) * 97); R(); const won = R() * 100 < chance; let worn = wearOfShot(S, id, style); I.rest = S.time + COOL;
  if (!won) {
    const why = s.fail || FAILS[Math.floor(R() * FAILS.length)]; if (why === 'arret') worn += I.done.tempete ? 4 : 12; I.wear = Math.min(100, I.wear + worn); I.tries[id] = (I.tries[id] || 0) + 1; const pr = Math.round(s.pr * 0.1); S.pr += pr; note(S, 'rate', id); return { ok: true, won, why, pr, worn };
  }
  const g = gainOf(S, id, style); const first = !I.done[id]; I.wear = Math.min(100, I.wear + worn); I.done[id] = (I.done[id] || 0) + 1; I.wins += 1; I.tries[id] = 0; S.credits += g.cr; S.pr += g.pr; I.fund += g.fund; if (first) note(S, 'tir', id);
  const opens = first && s.opens && !S.done.includes(s.opens) ? s.opens : null; if (opens) S.done.push(opens); return { ok: true, won, first, worn, opens, ...g };
}
/** Prix d'une réparation : un peu de matériel, du temps, de l'argent. */
export const repairNeed = (S) => ({ outils: Math.max(1, Math.ceil(S.iter.wear / 10)), pieces: Math.max(1, Math.ceil(S.iter.wear / 20)) });
export const repairCost = (S) => Math.round((S.iter.wear * 40) / 100) * 100;
export const repairTime = (S) => Math.round(30 + S.iter.wear * 1.5);
/** Courant demandé pour les batteries. `spare` : ce que la ville peut encore produire sans se priver. */
export function wantCharge(S, spare) { const I = S.iter; if (!I || S.decom || S.land || I.off || I.charge >= CELL_MAX) return 0; return I.mode === 'vite' ? FILL.vite : Math.max(0, Math.min(FILL.douce, spare)); }

/** Journal de la partie, montré au musée : [heure, sorte, nom]. */
export function note(S, kind, id) { const l = (S.diary ||= []); l.push([Math.round(S.time), kind, id]); if (l.length > 90) l.splice(l.findIndex((x) => x[1] === 'rate') >= 0 ? l.findIndex((x) => x[1] === 'rate') : 0, 1); }
