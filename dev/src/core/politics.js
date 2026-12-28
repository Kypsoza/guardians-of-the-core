// Politique de la ville (0.7) : cap choisi, promesses aux conseillers, élections, journal. Aucune défaite ne termine la partie.
import { hoodsOf } from './gaps.js';
import { quarterOf, nameOf } from './civil.js';
import { turn, took } from './calm.js';
import { LAWS, LAW_KEYS, COUNCIL, COUNCIL_KEYS, lawsOpen, lawState, passed, trustOf, shift, balance } from './laws.js';
import { NEWS, newsNow, waveNow } from './cycles.js';

/** Cap de la ville : un avantage durable, un petit défaut, et des lois plus faciles à faire voter dans ce sens. */
export const COURSES = {
  verte: { tag: 'nature', perk: { air: 0.12, joie: 3, usines: -0.03 } }, savante: { tag: 'science', perk: { savoir: 0.12, etude: 0.05, foyers: -0.02 } },
  industrielle: { tag: 'travail', perk: { usines: 0.07, chantier: 0.05, joie: -3 } }, festive: { tag: 'fete', perk: { joie: 7, ventes: 0.03, conso: -0.03 } },
};
export const COURSE_KEYS = Object.keys(COURSES); export const COURSE = { from: 3, rest: 1800 };
export const courseOpen = (S) => lawsOpen(S) && S.stage >= COURSE.from;
export const courseWait = (S) => Math.max(0, (S.course?.next || 0) - S.time);
export function setCourse(S, k) { if (!courseOpen(S) || !COURSES[k] || S.course?.k === k || courseWait(S)) return { error: 'type' }; S.course = { k, next: S.time + COURSE.rest }; for (const who of COUNCIL_KEYS) { const like = COUNCIL[who][COURSES[k].tag] || 0; if (like) shift(S, who, like > 0 ? 0.5 : -0.5); } return { ok: true }; }
export const coursePerks = (S) => (S.course ? [COURSES[S.course.k].perk] : []);

// --- Promesses : un conseiller demande une loi. Dire oui engage la ville pendant un quart d'heure
export const VOW = { time: 900, plea: 420, every: [1200, 2000], grudge: 1200 };
export const vowNow = (S) => S.vow || null; export const pleaNow = (S) => (S.plea && S.plea.till > S.time ? S.plea : null);
const likes = (who, k) => Object.entries(LAWS[k].tags).reduce((n, [g, v]) => n + (COUNCIL[who][g] || 0) * v, 0);
function newPlea(S, rand) { const l = COUNCIL_KEYS.flatMap((who) => LAW_KEYS.filter((k) => !passed(S, k) && ['pret', 'attente'].includes(lawState(S, k)) && likes(who, k) >= 3).map((k) => ({ who, k }))); return l[Math.floor(rand() * l.length)] || null; }
export function answerPlea(S, yes) { const p = pleaNow(S); if (!p) return { error: 'type' }; S.plea = null; if (yes) S.vow = { who: p.who, k: p.k, end: S.time + VOW.time }; else shift(S, p.who, -0.3); return { ok: true, yes }; }

// --- Élection toutes les deux heures : chaque conseiller parle pour son camp
export const POLL = { from: 3, every: 7200, first: 3600, notice: 300 };
export function pollView(S) { const joy = S.joy ?? 60; const tag = S.course && COURSES[S.course.k].tag; const list = COUNCIL_KEYS.map((who) => ({ who, yes: (joy - 48) / 12 + trustOf(S, who) + (tag ? (COUNCIL[who][tag] || 0) * 0.5 : 0) > 0 })); return { list, yes: list.filter((x) => x.yes).length, ok: list.filter((x) => x.yes).length >= 3 }; }
const boost = (S, id, perk, min) => { (S.boosts ??= []).push({ id, perk, end: S.time + min * 60 }); };
function elect(S, ev) {
  const v = pollView(S); if (v.ok) boost(S, 'election', { joie: 6, chantier: 0.05 }, 20); else { boost(S, 'election', { joie: -4 }, 8); for (const x of v.list.filter((y) => !y.yes).slice(0, 2)) S.grudge = { ...S.grudge, [x.who]: S.time + 600 }; }
  S.polls = (S.polls || 0) + 1; S.lastPoll = { ok: v.ok, yes: v.yes, at: S.time }; ev.push({ type: 'election', ok: v.ok, yes: v.yes });
}

// --- Le journal : une édition tous les quarts d'heure, écrite avec ce qui s'est vraiment passé
export const PAPER = { from: 2, every: 900 };
export function edition(S, F = S.flow) {
  const l = []; const joy = S.joy ?? 60; const w = waveNow(S) || S.wave; const n = newsNow(S); const B = balance(S); const left = Object.keys(B).find((g) => B[g] <= -2); const last = S.laws?.at(-1);
  if (S.lastPoll && S.time - S.lastPoll.at < PAPER.every) l.push([S.lastPoll.ok ? 'gz_elu' : 'gz_batu', { n: S.lastPoll.yes }]); if (w) l.push([`gz_${w.k}`]);
  l.push([joy >= 80 ? 'gz_joie3' : joy >= 60 ? 'gz_joie2' : joy >= 40 ? 'gz_joie1' : 'gz_joie0', { n: Math.round(joy) }]);
  if (S.vow) l.push(['gz_vow', { who: S.vow.who, k: S.vow.k }]); if (last) l.push(['gz_loi', { k: last }]); if (left) l.push(['gz_oubli', { g: left }]); if (S.course) l.push([`gz_cap_${S.course.k}`]);
  if (n) l.push(['gz_prix', { id: n.id, up: NEWS[n.id].k > 0 }]); if ((F?.airHomes || 0) > 2) l.push(['gz_air', { n: F.airHomes }]); if ((F?.idle || 0) > 20) l.push(['gz_travail', { n: Math.round(F.idle) }]); const shops = S.buildings.filter((b) => b.type === 'boutique' && !b.far).length; const nadia = (S.folk?.nadia?.n || (S.folk?.nadia?.done ? 1 : 0)) > 0; const turn3 = (S.paper?.n || 0) % 3;
  if (nadia && turn3 === 0) l.splice(1, 0, ['gz_nadia']); else if (shops > 1 && turn3 === 1) l.splice(1, 0, ['gz_boutiques', { n: shops }]); else if (turn3 === 2) { const h = hoodsOf(S).find((x) => Object.keys(quarterOf(S, x)?.done || {}).length); if (h) l.splice(1, 0, ['gz_quartier', { x: nameOf(S, h) }]); }
  if (l.length < 4) l.push(['gz_chantier', { s: S.stage }]);
  return l.slice(0, 5);
}

/** Fait vivre la politique. `rand` : hasard de la partie. */
export function politics(S, F, dt, rand, ev) {
  if (!lawsOpen(S)) return;
  if (S.vow) { if (passed(S, S.vow.k)) { shift(S, S.vow.who, 1.5); ev.push({ type: 'promesse_tenue', who: S.vow.who }); S.vow = null; } else if (S.time >= S.vow.end) { S.grudge = { ...S.grudge, [S.vow.who]: S.time + VOW.grudge }; shift(S, S.vow.who, -1); ev.push({ type: 'promesse_rompue', who: S.vow.who }); S.vow = null; } }
  S.nextPlea ??= S.time + 900; if (!S.vow && !pleaNow(S) && S.time >= S.nextPlea && turn(S, 'promesse')) { S.nextPlea = S.time + VOW.every[0] + rand() * (VOW.every[1] - VOW.every[0]); const p = S.ask || S.play ? null : newPlea(S, rand); if (p) { took(S, 'promesse'); S.plea = { ...p, till: S.time + VOW.plea }; ev.push({ type: 'promesse', who: p.who, k: p.k }); } }
  if (S.stage >= POLL.from) { S.poll ??= { at: S.time + POLL.first }; if (!S.poll.said && S.time >= S.poll.at - POLL.notice) { S.poll.said = true; took(S, 'election'); ev.push({ type: 'election_bientot' }); } if (S.time >= S.poll.at) { elect(S, ev); S.poll = { at: S.time + POLL.every }; } }
  if (S.time - (S.paper?.at ?? -1e9) >= PAPER.every) { const first = !S.paper; S.paper = { n: (S.paper?.n || 0) + 1, at: S.time, list: edition(S, F) }; if (first) ev.push({ type: 'journal' }); }
}
/** Pendant une absence, aucune promesse ni élection n'arrive à son terme. */
export function politicsWait(S, dt) { if (S.vow) S.vow.end += dt; if (S.plea) S.plea.till += dt; if (S.poll) S.poll.at += dt; }
