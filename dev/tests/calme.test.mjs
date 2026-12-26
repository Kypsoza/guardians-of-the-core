// Une seule sollicitation à la fois (core/calm.js), prévisions dans tous les territoires, outils du menu Test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ready, callsOpen, callNow } from '../src/core/tests.js';
import { GAP, turn, took } from '../src/core/calm.js';
import { ASKS } from '../src/core/choices.js';
import * as E from '../src/core/economy.js';
import * as C from '../src/core/commands.js';

const town = (id) => ready(JSON.parse(readFileSync(new URL(`../assets/tests/${id}.json`, import.meta.url))));
const CALL = ['demande', 'jeu', 'habitant', 'defi', 'convoite', 'crise', 'promesse', 'nouvelle', 'suite', 'vague_annonce', 'annonce', 'marchand'];

test('la file laisse passer le plus ancien, puis attend', () => {
  const S = { time: 100 }; assert.ok(turn(S, 'a')); took(S, 'a'); S.time += 1; assert.ok(!turn(S, 'b')); S.time += 1; assert.ok(!turn(S, 'b')); assert.ok(!turn(S, 'c'));
  for (; S.time < 101 + GAP; S.time += 1) { turn(S, 'c'); turn(S, 'b'); } assert.ok(!turn(S, 'c')); assert.ok(turn(S, 'b')); took(S, 'b'); assert.ok(!turn(S, 'c'));
});
test('en jouant, deux sollicitations sont toujours séparées', () => {
  const S = town('plasma'); S.slot = 'campagne'; let last = -1e9; let n = 0;
  for (let i = 0; i < 3600; i += 1) {
    S.credits = Math.max(S.credits, 1e5); for (const e of E.step(S, 1)) if (CALL.includes(e.type)) { assert.ok(S.time - last >= GAP - 2, `${e.type} après ${S.time - last} s`); last = S.time; n += 1; }
    if (S.ask && S.time - S.ask.at > 30) C.reply(S, ASKS[S.ask.id].safe); if (S.play && S.time - last > 30) S.play = null;
  }
  assert.ok(n >= 6, `${n} sollicitations en une heure`);
});
test('les prévisions marchent partout, même quand on dirige soi-même un pays', () => {
  const S = town('nations'); const own = Object.keys(S.partners).find((k) => S.partners[k].mode === 'self'); if (!own) S.partners[Object.keys(S.partners)[0]].mode = 'self';
  for (const L of [S, ...Object.values(S.lands)]) { assert.ok(Number.isFinite(C.forecastBuild(L, 'maison' in L ? 'maison' : 'parc').net)); }
});
test('chaque bouton « faire venir » donne ce qu’il annonce', () => {
  const want = { choix: 'demande', jeu: 'jeu', habitant: 'habitant', marchand: 'marchand', prix: 'nouvelle', vague: 'vague_annonce', promesse: 'promesse', defi: 'defi', crise: 'crise', evenement: 'annonce', election: 'election' };
  for (const k of callsOpen(town('villes'))) { const S = town('villes'); S.flow = E.compute(S); assert.ok(callNow(S, k).ok); if (!want[k]) continue; const got = []; for (let i = 0; i < 8; i += 1) got.push(...E.step(S, 1).map((e) => e.type)); assert.ok(got.includes(want[k]), `${k} : ${got}`); }
});
test('les économies cumulées ne rendent jamais la pollution négative', () => {
  const S = town('villes'); S.boosts = [{ id: 'x', perk: { air: 3, conso: 3, charges: 3 }, end: S.time + 1e6 }]; const p = E.perksOf(S); for (const [k, m] of Object.entries(E.PERK_MAX)) assert.equal(p[k], m);
});
