// Mode test et bac à sable : des parties à part, qui ne touchent jamais à la campagne.
import { natStage } from './nations.js';
import { LAND_KEYS, RES, RES_KEYS, TECHS, STAGES } from './data.js';
import { ZONES, owns } from './world.js';
import { PROJECT_KEYS, PROJECTS, SEASONS, SEASON_LENGTH, seasonOf } from './chapters.js';
import * as E from './economy.js';
import { newDecom } from './decom.js';
import { newStarts } from './startups.js';
import { newGame, relink } from './commands.js';
import { migrate } from './save.js';
import { machineOn, openIter, CELL_MAX } from './shots.js';

/** Ville toute prête, enregistrée à un moment précis d'une partie jouée par le joueur automatique (tools/make-towns.mjs). */
export async function townOf(id) { const r = await fetch(`assets/tests/${id}.json`); if (!r.ok) throw new Error(`${id} ${r.status}`); return ready(await r.json()); }
export function ready(raw) { const S = migrate(raw); S.slot = 'test'; S.id = `test-${Date.now().toString(36)}`; S.speed = 1; S.flags.tuto = 99; S.flags.film = S.stage >= STAGES.length; delete S.flags.news; delete S.flags.tirs; delete S.flags.villes; delete S.flags.sept; relink(S); return S; }
/** Tout est ouvert, sans objectif. */
export function SANDBOX() {
  const S = newGame({ village: true, slot: 'libre', mode: 'detente' }); Object.assign(S, { stage: STAGES.length, credits: 1e6, pr: 5000, techs: Object.keys(TECHS), done: [...PROJECT_KEYS] }); S.flags.film = true; S.flags.tuto = 99; openIter(S); S.decom = { ...newDecom(), free: -1e4, told: true }; S.starts = Object.fromEntries(Object.entries(newStarts()).map(([k, s]) => [k, { ...s, prog: 100, on: true, own: true }]));
  for (const id of LAND_KEYS) S.partners[id] = { mode: 'dir', lvl: 1 }; for (let z = 0; z < ZONES; z += 1) if (!owns(S, z)) S.zones.push(z); for (const r of RES_KEYS) if (!RES[r].part) S.stock[r] = 20; S.flow = E.compute(S); return S;
}
/** Outils réservés aux parties de test. */
export function cheat(S, k) {
  if (S.slot !== 'test') return { error: 'type' };
  if (k === 'cash') S.credits += 50000; if (k === 'pr') S.pr += 1000;
  if (k === 'mats') { const list = RES_KEYS.filter((r) => !RES[r].part && (S.flow.r[r].made > 0 || S.stock[r] > 0)); const room = Math.max(0, E.storeCap(S) - E.stockTotal(S)); for (const r of list) S.stock[r] += room / list.length; }
  if (k === 'stage') { const L = S.land ? S : S.nat?.now && S.lands[S.nat.now]; const ns = L && natStage(L); if (ns) { for (const [r, q] of Object.entries(ns.need)) L.site[r] = q; L.hold = ns.hold || 0; L.flow = E.compute(L); return { ok: true }; } if (S.prep != null) { S.prep = Math.max(1, S.prep); S.paid = true; } const st = E.stageOf(S); if (!st && machineOn(S)) { Object.assign(S.iter, { charge: CELL_MAX, wear: 0, rest: 0, fix: 0 }); S.flow = E.compute(S); return { ok: true }; } if (!st) return { error: 'type' }; for (const [r, q] of Object.entries(st.need)) S.site[r] = q; if (st.ch) S.hold = st.hold; else if (!E.serviceReady(S, st)) S.waive = S.stage; }
  if (k === 'event') { S.event = null; S.nextEv = S.time; }
  if (k === 'season') { S.time = (Math.floor(S.time / SEASON_LENGTH) + 1) * SEASON_LENGTH + 1; return { ok: true, season: SEASONS[seasonOf(S)] }; }
  S.flow = E.compute(S); return { ok: true };
}
export const PROJECT_COUNT = Object.keys(PROJECTS).length;
