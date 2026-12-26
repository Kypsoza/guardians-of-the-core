// Essais et démontage d'ITER : batteries, chances, usure, fonds, déchets, terrain rendu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { PROJECTS, DECOM_KEYS } from '../src/core/chapters.js';
import { SHOTS, SHOT_KEYS, STYLES, CELL_MAX, FUND_GOAL, WORN, odds, oddsWord, openIter, toolOk, shotBlock, machineOn, newIter } from '../src/core/shots.js';
import { PREP_KEYS } from '../src/core/crews.js';
import { HIGH_MAX, LOW_MAX, WASTE, PARK_WAIT, siteFree, decomAt, newDecom } from '../src/core/decom.js';
import { TEXTS } from '../src/core/i18n.js';
import { ready } from '../src/core/tests.js';
import { migrate, pack, open } from '../src/core/save.js';
import { iterPage, museum, shotEnd, FACTS } from '../src/ui/iter.js';
import { plasma } from '../src/ui/games/plasma.js';

const town = async (k) => { const S = ready(JSON.parse(await readFile(new URL(`../assets/tests/${k}.json`, import.meta.url)))); S.flow = E.compute(S); return S; };
const run = (S, n, dt = 1) => { const ev = []; for (let i = 0; i < n; i += dt) ev.push(...E.step(S, dt)); return ev; };
const load = (S) => Object.assign(S.iter, { charge: CELL_MAX, rest: 0, fix: 0, wear: 0 });

test('Batteries géantes : elles se remplissent du courant en trop sans priver la ville', async () => {
  const S = await town('apres'); assert.ok(machineOn(S)); const T = structuredClone({ ...S, flow: null }); T.iter.off = true; run(S, 300); run(T, 300); assert.ok(S.iter.charge > 100, `charge ${S.iter.charge}`); assert.equal(T.iter.charge, 0); assert.ok(S.flow.power.short < 0.05); assert.ok(Math.abs(S.flow.pop - T.flow.pop) < 12);
  assert.ok(Math.abs(S.flow.power.meanNeed - T.flow.power.meanNeed) < 40, 'le besoin de la ville ne compte pas les batteries'); const c = S.iter.charge; C.fillMode(S, 'vite'); run(S, 120); const fast = (S.iter.charge - c) / 2; assert.ok(fast > 100, `vite ${fast}`); S.iter.charge = CELL_MAX - 1; run(S, 60); assert.equal(S.iter.charge, CELL_MAX); C.fillMode(S, 'non'); S.iter.charge = 10; run(S, 30); assert.equal(S.iter.charge, 10);
});
test('Tirs : les chances annoncées sont tenues, un échec aide le suivant et ne coûte ni argent ni partie', async () => {
  const S = await town('apres'); for (const [id, style] of [['allumage', 'normal'], ['long', 'normal'], ['chaud', 'ose'], ['dix', 'prudent']]) {
    let won = 0; let sum = 0; const N = 400; for (let i = 0; i < N; i += 1) { S.iter = { ...newIter(), shots: i * 7, done: Object.fromEntries((SHOTS[id].after || []).map((k) => [k, 1])) }; load(S); S.done = []; sum += odds(S, id, style); const cash = S.credits; const r = C.shoot(S, id, style); assert.ok(r.ok); if (r.won) won += 1; else { assert.equal(S.credits, cash); assert.ok(r.pr > 0); } } assert.ok(Math.abs(won / N - sum / N / 100) < 0.08, `${id} ${won / N} contre ${sum / N}`);
  }
  S.iter = newIter(); const a = odds(S, 'allumage', 'normal'); S.iter.tries.allumage = 1; assert.ok(odds(S, 'allumage', 'normal') >= a); S.iter.wear = 60; assert.ok(odds(S, 'allumage', 'normal') < a); assert.ok(odds(S, 'chaud', 'ose') < odds(S, 'chaud', 'normal') && odds(S, 'chaud', 'prudent') > odds(S, 'chaud', 'normal')); assert.ok(odds(S, 'chaud', 'normal', 3) > odds(S, 'chaud', 'normal', 0));
  const words = new Set(SHOT_KEYS.flatMap((k) => Object.keys(STYLES).map((s) => oddsWord(odds({ ...S, iter: newIter() }, k, s))))); assert.equal(words.size, 3);
});
test('Tirs : ce qui bloque est clair, la machine se répare, et le but final ouvre le démontage', async () => {
  const S = await town('apres'); assert.equal(shotBlock(S, 'dix').why, 'avant'); assert.equal(shotBlock(S, 'allumage').why, 'charge'); load(S); S.iter.wear = WORN; assert.equal(shotBlock(S, 'allumage').why, 'usure'); S.stock.outils = 0; assert.equal(C.mend(S).error, 'matiere'); S.stock.outils = 20; S.stock.pieces = 10; assert.ok(C.mend(S).ok); assert.equal(shotBlock(S, 'allumage').why, 'repare'); run(S, 200); assert.equal(shotBlock(S, 'allumage'), null);
  assert.ok(!toolOk(S, 'pilote'), 'il faut un ordinateur quantique'); S.buildings.push({ id: 99999, type: 'quantique', c: 0, r: 0, lvl: 1, w: 3 });
  let n = 0; while (!S.done.includes('derniere') && n < 200) { const id = SHOT_KEYS.find((k) => !S.iter.done[k] && !['avant'].includes(shotBlock(S, k)?.why)); load(S); const r = C.shoot(S, id, 'normal'); assert.ok(r.ok, id); n += 1; assert.ok(!/undefined|NaN/.test(shotEnd(S, id, r, 2))); } assert.ok(n < 40, `${n} tirs`); for (const k of ['continuite', 'matiere', 'coordination']) assert.ok(S.done.includes(k)); assert.ok(S.perk.entretien > 0); assert.ok(S.iter.fund > FUND_GOAL * 0.6 && S.iter.fund < FUND_GOAL * 1.3, `${S.iter.fund}`); assert.equal(C.chapterLock(S, 'demontage'), null); assert.equal(shotBlock(S, 'allumage').why, 'froid');
});
const prepped = (S) => { S.decom.prep = Object.fromEntries(PREP_KEYS.map((k) => [k, S.time])); };
test('Démontage : deux heures, des convois, puis le terrain rendu et le parc', async () => {
  const S = await town('reconversion'); const at = S.time; const seen = new Set(); let trips = 0; let last = 13; assert.equal(C.chapterLock(S, 'projets').why, 'demontage');
  for (const id of DECOM_KEYS) {
    if (id === 'd_coeur') prepped(S); const c = C.stepCost(S); const cash = S.credits; const fund = S.iter.fund; assert.ok(C.startProject(S, id, 'b').ok, id); assert.equal(S.credits, cash); assert.equal(S.iter.fund, fund - c.fund); assert.equal(shotBlock(S, 'allumage').why, 'fini'); let n = 0;
    while (!S.done.includes(id) && n < 6000) { for (const r of Object.keys(PROJECTS[id].ways.b.need)) S.stock[r] = Math.max(S.stock[r], 30); S.stock.beton = Math.max(S.stock.beton, 10); if (S.decom.soil?.st === 'sale') C.soil(S, 'laver'); run(S, 20); n += 20; const d = decomAt(S); const v = d.n + d.part; assert.ok(v >= 0 && v <= 6); if (S.decom.high >= HIGH_MAX && C.convoy(S, trips % 4).ok) trips += 1; assert.ok(S.decom.high < HIGH_MAX + 1 && S.decom.low <= LOW_MAX + 1); } assert.ok(S.done.includes(id), id); seen.add(id); last = n;
  }
  const h = (S.time - at) / 3600; assert.ok(h > 1.9 && h < 3, `${h} h`); assert.ok(trips >= 3 && trips <= 7, `${trips} convois`); assert.ok(siteFree(S) && last); assert.equal(C.chapterLock(S, 'projets'), null); assert.ok(C.openPark(S).error); const ev = run(S, PARK_WAIT + 20, 10); assert.ok(ev.some((e) => e.type === 'terrain_libre')); const f = S.perk.foyers || 0; assert.ok(C.openPark(S).ok); assert.ok(S.perk.foyers > f); assert.ok(C.openPark(S).error);
  const T = open(pack(S, 'a')); assert.ok(T.decom.park && T.iter.done.dix && T.diary.length);
});
test('Démontage : les déchets arrêtent le travail sans rien perdre, et les convois peuvent partir seuls', async () => {
  const S = await town('reconversion'); S.done.push('d_vider'); S.decom = newDecom(); prepped(S); assert.ok(C.startProject(S, 'd_coeur', 'a').ok); S.decom.high = HIGH_MAX; run(S, 30); assert.equal(S.hold, 0); assert.ok(C.convoy(S).ok); assert.ok(C.convoy(S).error, 'un convoi à la fois'); run(S, 90); assert.ok(S.hold > 60 && !S.decom.road); assert.ok(C.autoConvoy(S).error); S.decom.trips = 2; assert.ok(C.autoConvoy(S).ok); S.decom.high = 10; run(S, 3); assert.ok(S.decom.high < 1); for (const w of Object.values(WASTE)) assert.ok(w.low >= 0 && w.high >= 0);
});
test('Parties en cours : rien ne se perd, et l’ancienne reconversion garde ses droits', async () => {
  const old = C.newGame({ village: true, seed: 5 }); old.stage = 12; old.time = 9999; old.done = ['continuite']; old.project = 'matiere'; old.site = { acier: 100 }; old.hold = 50; old.shelf = { coordination: { site: { electronique: 10 }, hold: 3 } }; const cash = old.credits; const S = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(S.project, null); assert.ok(S.credits >= cash + 100 * 20 + 10 * 55); assert.ok(S.iter.done.long && !S.iter.done.chaud); assert.ok(S.flags.tirs); const again = migrate(JSON.parse(JSON.stringify(S))); assert.equal(again.credits, S.credits);
  const L = C.newGame({ village: true, seed: 5 }); L.stage = 12; L.done = ['continuite', 'matiere', 'coordination', 'derniere']; L.sites = { hall: 'civil', ateliers: 'produire', laboratoire: 'partage', terrain: 'solaire' }; const M = migrate(JSON.parse(JSON.stringify(L))); assert.equal(C.chapterLock(M, 'projets'), null, 'les projets des pays restent ouverts'); assert.equal(M.iter.fund, FUND_GOAL); assert.ok(E.perksOf(M).courant > 0);
  const N = C.newGame({ village: true, seed: 5 }); assert.ok(!N.iter && !openIter(N));
});
test('Pages et textes : essais, démontage, musée, dans les deux langues', async () => {
  const S = await town('apres'); const bad = /undefined|NaN|\b(q|qd|od|st|ws|bk|re|mp|fa|dy)_[a-z0-9_]+\b/; const text = (h) => h.replace(/<[^>]*>/g, ' '); for (const k of ['', ...SHOT_KEYS]) assert.ok(!bad.test(text(iterPage(S, { shot: k, style: 'ose' }))), k);
  for (const k of SHOT_KEYS) S.iter.done[k] = 1; S.done.push('continuite', 'matiere', 'coordination', 'derniere'); assert.ok(!bad.test(text(iterPage(S, {})))); C.startProject(S, 'd_vider', 'a'); assert.ok(!bad.test(text(iterPage(S, {})))); S.diary = [[1, 'jalon', 'hall'], [2, 'tir', 'dix'], [3, 'rate', 'chaud'], [4, 'projet', 'd_vider'], [5, 'parc', 'parc']]; for (let i = 0; i < FACTS; i += 1) assert.ok(!bad.test(text(museum(S, i))));
  for (const [k, v] of Object.entries(TEXTS)) if (/^(q|qd|mp|fa|re|bk|dm|ws|cv|tr|mu)_/.test(k)) assert.ok(v.length === 2 && v[0] && v[1], k); for (const w of ['court', 'froid', 'arret']) assert.ok(TEXTS[`re_${w}`]);
});
test('Mini-jeu plasma : gagnable, même osé, et perdu si l’on ne fait rien ou si l’on reste au milieu', () => {
  const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const go = (hard, seed, how) => { let out = null; const g = plasma({ W: 400, H: 540, rand: rng(seed), beep() {}, end(n) { out ??= n; }, hard }); let next = 0; for (let s = 0; out == null && s < 31; s += 1 / 60) { g.tick(1 / 60); if (how === 'rien' || s < next) continue; next = s + 0.2; const p = g.peek(); if (how === 'milieu') { g.down(p.cx, p.cy); continue; } const x = (p.x - p.cx) / p.R + (p.vx / p.R) * 0.5; const y = (p.y - p.cy) / p.R + (p.vy / p.R) * 0.5; const n = Math.hypot(x, y); if (n < 0.04) { g.up(); continue; } const k = Math.max(0.35, 1.35 - (n * 6) / 3.4) * p.R; g.down(p.x + (x / n) * k, p.y + (y / n) * k); } return out ?? g.late(); };
  for (const hard of [0.8, 1, 1.62]) for (let s = 1; s <= 5; s += 1) { assert.ok(go(hard, s, 'soin') >= 0.88, `${hard} ${s} ${go(hard, s, 'soin')}`); assert.ok(go(hard, s, 'rien') < 0.35); assert.ok(go(hard, s, 'milieu') < 0.2); }
});
