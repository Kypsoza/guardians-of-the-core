// Version 9 : prérequis du chantier, causes des alertes, missions et leçons.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { migrate } from '../src/core/save.js';
import { BUILDINGS, STAGES } from '../src/core/data.js';
import { prereqs, chainOf, linkState } from '../src/core/goals.js';
import { MISSION_KEYS, MISSIONS, missions, checkMissions, takeMission } from '../src/core/missions.js';
import { signals, hint } from '../src/ui/advice.js';
import { LESSON_IDS } from '../src/ui/guide.js';
import { TEXTS } from '../src/core/i18n.js';

const fresh = () => { const S = C.newGame({ seed: 7 }); S.flow = E.compute(S); return S; };
test('Chaînes : du gisement au produit, sans doublon', () => {
  const S = fresh(); assert.deepEqual(chainOf(S, 'poutre').map((l) => l.type), ['mine_fer', 'acierie', 'atelier']); assert.deepEqual(chainOf(S, 'repas').map((l) => l.type), ['ferme', 'cuisine']);
});
test('Prérequis : chaque étape liste ses matériaux, et un bâtiment manquant compte dans les habitants nécessaires', () => {
  const S = fresh(); for (let i = 0; i < STAGES.length; i += 1) { S.stage = i; const p = prereqs(S, STAGES[i]); assert.equal(p.mats.length, Object.keys(STAGES[i].need).length); assert.ok(p.mats.every((m) => m.chain.length > 0)); }
  S.stage = 3; const p = prereqs(S, STAGES[3]); const tech = p.jobs.find((j) => j.k === 't'); assert.equal(tech.need, BUILDINGS.acierie.jobs.t + BUILDINGS.atelier.jobs.t); assert.equal(tech.ok, false); assert.equal(linkState(S, 'acierie').state, 'no'); assert.equal(linkState(S, 'carriere').state, 'ok');
});
test('Alertes : chacune a un titre, une cause écrite et un conseil', () => {
  const S = fresh(); S.stock.repas = 0; for (const k of ['repas', 'eau', 'courant', 'mobilier', 'commerce']) S.sat[k] = 0.3; S.credits = 50; for (let i = 0; i < 60; i += 1) E.step(S); const A = signals(S); assert.ok(A.some((a) => a.id === 'repas'));
  for (const a of A) { const h = hint(S, a.fix); for (const x of [a.title, a.why, h]) assert.ok(x && !/\b[a-z]{1,8}_[a-z_]+\b|undefined|NaN/.test(x), `${a.id} : ${x}`); }
});
test('Missions : récompense une seule fois, et une partie de la version 8 les reçoit', () => {
  const S = fresh(); S.made.repas = 80; assert.deepEqual(checkMissions(S), ['cuisine']); assert.deepEqual(checkMissions(S), []); const c = S.credits; assert.ok(takeMission(S, 'cuisine').ok); assert.equal(S.credits, c + MISSIONS.cuisine.pay[0]); assert.ok(takeMission(S, 'cuisine').error);
  const old = JSON.parse(JSON.stringify({ ...S, flow: undefined })); delete old.mis; assert.deepEqual(migrate(old).mis, {}); assert.ok(missions(S).every((m) => TEXTS[`mi_${m.k}`]));
});
test('Textes : missions et leçons existent dans les deux langues', () => { for (const k of [...MISSION_KEYS.map((x) => `mi_${x}`), ...LESSON_IDS.flatMap((x) => [`lt_${x}`, `le_${x}`])]) assert.ok(TEXTS[k]?.[0] && TEXTS[k]?.[1], k); });
