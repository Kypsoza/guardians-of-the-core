// Version 9 : prérequis du chantier, causes des alertes, missions et leçons.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { migrate } from '../src/core/save.js';
import { BUILDINGS, STAGES, PREP, RES_KEYS } from '../src/core/data.js';
import { prereqs, chainOf, linkState } from '../src/core/goals.js';
import { MISSION_KEYS, MISSIONS, missions, checkMissions, takeMission } from '../src/core/missions.js';
import { signals, hint } from '../src/ui/advice.js';
import { LESSON_IDS } from '../src/ui/guide.js';
import { TEXTS } from '../src/core/i18n.js';
import { suggest, network } from '../src/core/world.js';
import { editLots } from '../src/core/town.js';

/** Dessine un quartier de `n` maisons au bord de la route. */
const draw = (S, n) => { const homes = []; for (let i = 0; i < n; i += 1) { const p = suggest(S, 'residence'); const f = { ...p, id: -1 - i, type: 'residence', lvl: 1, act: 1 }; S.buildings.push(f); C.pave(S, f); homes.push(f); } S.buildings = S.buildings.filter((b) => !homes.includes(b)); for (const p of homes) editLots(S, [[p.c, p.r], [p.c + 1, p.r], [p.c, p.r + 1], [p.c + 1, p.r + 1]]); };
const fresh = () => { const S = C.newGame({ village: true, seed: 7 }); S.flow = E.compute(S); return S; };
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
  const S = fresh(); S.made.repas = 80; assert.deepEqual(checkMissions(S), ['arrivee', 'cuisine']); assert.deepEqual(checkMissions(S), []); const c = S.credits; assert.ok(takeMission(S, 'cuisine').ok); assert.equal(S.credits, c + MISSIONS.cuisine.pay[0]); assert.ok(takeMission(S, 'cuisine').error);
  const old = JSON.parse(JSON.stringify({ ...S, flow: undefined })); delete old.mis; assert.deepEqual(migrate(old).mis, {}); assert.ok(missions(S).every((m) => TEXTS[`mi_${m.k}`]));
});
test('Textes : missions et leçons existent dans les deux langues', () => { for (const k of [...MISSION_KEYS.map((x) => `mi_${x}`), ...LESSON_IDS.flatMap((x) => [`lt_${x}`, `le_${x}`])]) assert.ok(TEXTS[k]?.[0] && TEXTS[k]?.[1], k); });

test('Terrain vide : ni bâtiment, ni habitant, seulement la route du chantier', () => {
  const S = C.newGame({ seed: 7 }); assert.equal(S.buildings.length, 0); assert.equal(S.lots.length, 0); assert.equal(S.flow.pop, 0); assert.ok(S.roads.length > 0);
  assert.deepEqual(signals(S).map((x) => x.id), ['vide']); for (let i = 0; i < 1200; i += 1) E.step(S); assert.equal(S.buildings.length, 0); assert.equal(S.credits, C.newGame({ seed: 7 }).credits, 'attendre ne coûte rien');
});
test('Terrain vide : un quartier au bord d’une route fait venir 40 habitants, puis la ville attend repas et marché', () => {
  const S = C.newGame({ seed: 7 }); draw(S, 8); for (let i = 0; i < 40; i += 1) E.step(S); assert.equal(S.flow.pop, 40); for (let i = 0; i < 300; i += 1) E.step(S); assert.equal(S.flow.popMax, 40);
  assert.ok(signals(S).some((x) => x.id === 'commerce')); for (const k of ['ferme', 'cuisine', 'marche']) { const p = suggest(S, k); assert.ok(C.pave(S, C.build(S, k, p.c, p.r).b)); } for (let i = 0; i < 300; i += 1) E.step(S); assert.ok(S.flow.popMax > 40, 'la ville grandit');
});
test('Terrain vague : dans chaque difficulté, on peut acheter le terrain, même en commençant par le mauvais bout', () => {
  for (const mode of ['detente', 'normal', 'expert']) for (const order of [['carriere', 'marche', 'cuisine', 'ferme'], ['ferme', 'cuisine', 'marche', 'carriere']]) {
    const S = C.newGame({ seed: 5, mode }); const put = (k) => { const p = suggest(S, k); const b = C.build(S, k, p.c, p.r); assert.ok(b.ok, `${mode} ${k} ${b.error}`); C.pave(S, b.b); };
    for (const k of order) put(k); for (let i = 0; i < 600; i += 1) E.step(S); assert.equal(S.prep, 0); draw(S, 14); const next = ['pompe', 'cuisine', 'marche']; for (let i = 0; i < 2400; i += 1) { E.step(S); if (next.length && S.credits > 200) put(next.shift()); } assert.ok(C.canPrep(S).ok, `${mode} ${order[0]} ${JSON.stringify(C.canPrep(S))} ${S.flow.pop}`); assert.ok(S.flow.net > 0, `${mode} net ${S.flow.net}`);
  }
});

test('Terrain vague : ni matière ni chantier au départ, puis achat, quatre travaux et ouverture', () => {
  const S = C.newGame({ seed: 7 }); assert.ok(RES_KEYS.every((r) => S.stock[r] === 0)); assert.equal(E.stageOf(S), null); assert.equal(S.roads.length, 40); assert.equal(network(S.roads).size, 40);
  assert.equal(C.startPrep(S).error, 'habitants'); assert.ok(C.build(S, 'marche', 32, 38).error, 'le tour du terrain est réservé'); draw(S, 10);
  for (let i = 0; i < 300; i += 1) E.step(S); assert.equal(S.flow.pop, 40); assert.equal(S.occ, 1, 'les premiers habitants ont leurs vivres'); assert.equal(S.stage, 0);
  S.flow.pop = 100; S.credits = 100; assert.equal(C.startPrep(S).error, 'credits'); S.credits = 5000; const seen = [];
  assert.ok(C.startPrep(S).ok); assert.equal(S.credits, 5000 - PREP[0].cost); assert.equal(S.prep, 1); assert.equal(E.stageOf(S), null, 'rien n’est livré avant de lancer un travail');
  for (const w of PREP.slice(1)) { S.credits = 5000; assert.ok(C.startPrep(S).ok); assert.equal(C.startPrep(S).error, 'type'); for (const [r, q] of Object.entries(w.need)) S.stock[r] = q + 60; for (let i = 0; i < 240 && S.paid; i += 1) for (const e of E.step(S)) if (e.type === 'travaux') seen.push(e.id); if (w.id === 'acces') assert.ok(S.roads.length > 28); }
  assert.deepEqual(seen, ['degager', 'acces', 'base', 'grue']); assert.equal(S.prep, undefined); assert.equal(E.stageOf(S).id, 'terrain'); assert.equal(S.stage, 0);
  const T = C.newGame({ village: true }); assert.equal(T.prep, undefined); assert.equal(E.stageOf(migrate(JSON.parse(JSON.stringify(T)))).id, 'terrain', 'une partie déjà commencée garde son chantier');
});
