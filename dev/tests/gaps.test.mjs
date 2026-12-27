// 0.6.13 : façons de bâtir, quartiers, loisirs, habitants, imprévus, contrôle du sol, machines des start-up.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BUILDINGS, RES, STAGES, WAYS, stageAt } from '../src/core/data.js';
import * as G from '../src/core/gaps.js';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { ASKS, canPick, answer, moments, CHECKS } from '../src/core/choices.js';
import { SOIL, STEP_TIME, HIGH_MAX, robotsOn, soilOk, soilSpots, newDecom } from '../src/core/decom.js';
import { STARTUP_KEYS } from '../src/core/startups.js';
import { placesOf } from '../src/core/mood.js';
import { SEASON_LENGTH } from '../src/core/chapters.js';
import { TEXTS } from '../src/core/i18n.js';
import { ready, SANDBOX } from '../src/core/tests.js';
import { migrate } from '../src/core/save.js';

const town = (k) => { const S = ready(JSON.parse(fs.readFileSync(new URL(`../assets/tests/${k}.json`, import.meta.url)))); E.step(S); return S; };
const build = (S, type) => { const r = { b: { id: S.nextId++, type, c: S.buildings[0].c, r: S.buildings[0].r, lvl: 1 } }; S.buildings.push(r.b); return r.b; };

test('Façons de bâtir : deux par étape sauf la première, avec un vrai effet et un avantage durable', () => {
  assert.deepEqual(Object.keys(WAYS), STAGES.slice(1).map((s) => s.id));
  for (const [id, two] of Object.entries(WAYS)) { const need = STAGES.find((s) => s.id === id).need; for (const w of ['a', 'b']) { const o = two[w]; assert.ok(Object.keys(o.keep).length && Object.keys(o.perk).length, id); for (const r of Object.keys(o.mats || {})) assert.ok(need[r] && !RES[r].part, `${id} ${r}`); for (const p of [o.perk, o.keep]) for (const k of Object.keys(p)) assert.ok(TEXTS[`k_${k}`], k); assert.ok(TEXTS[`wy_${id}_${w}`], id); } }
  const S = town('pays'); S.stage = 4; S.site = {}; S.plan = null; assert.equal(G.wayState(S), 'choix'); const was = stageAt(S).need.beton; assert.ok(C.pickWay(S, 'b').ok); assert.equal(stageAt(S).need.beton, Math.round(was * 0.8)); assert.equal(STAGES[4].need.beton, was, 'la liste commune ne bouge pas'); assert.ok(C.pickWay(S, 'a').error);
  const before = S.perk?.courant || 0; S.stage = 5; E.step(S); assert.ok(S.perk.courant >= 0.02 && before >= 0); S.site = { beton: 600, paroi: 54 }; assert.equal(G.wayState(S), '', 'trop tard une fois l’étape avancée');
});
test('Quartiers : plus il y a de maisons, plus l’effet est fort, et rien sans ce qu’il faut à côté', () => {
  const S = town('villes'); S.credits = 1e5; const h = G.hoodsOf(S).sort((a, b) => G.hoodInfo(S, b).homes - G.hoodInfo(S, a).homes)[0]; const i = G.hoodInfo(S, h, 'calme'); assert.ok(i.homes >= G.HOOD_MIN && i.ok); E.step(S); const joy = S.perk.joie || 0; const cash = S.credits; assert.ok(C.setHood(S, h.at, 'calme').ok); assert.equal(S.credits, cash, 'le premier choix est offert'); assert.ok(S.perk.joie > joy); assert.equal(G.kindAt(S, S.buildings.find((b) => b.type === 'residence' && h.cells.has(b.r * 60 + b.c)) || {}) || 'calme', 'calme');
  assert.ok(C.setHood(S, h.at, 'industriel').ok); assert.ok(S.credits < cash, 'en changer se paie'); assert.ok(C.setHood(S, h.at, '').ok); assert.ok(!S.hoods); for (const b of S.buildings) if (b.type === 'parc') b.paused = true; assert.ok(!G.hoodInfo(S, h, 'calme').ok);
  const back = JSON.parse(JSON.stringify(S)); assert.equal(G.hoodsOf(back).length, G.hoodsOf(S).length);
});
test('Loisirs : la plage vit avec les saisons, des lieux variés plaisent plus', () => {
  const S = town('apres'); const v = G.variety(S); S.time = SEASON_LENGTH + 5; const no = placesOf(S, 'fun'); build(S, 'plage'); const summer = placesOf(S, 'fun') - no; S.time = SEASON_LENGTH * 3 + 5; assert.ok(summer > 3 * (placesOf(S, 'fun') - no)); assert.ok(G.variety(S) >= v); build(S, 'cinema'); build(S, 'stade'); assert.ok(G.variety(S) > v); assert.ok(G.variety(S) <= 6);
});
test('Habitants : jamais une demande déjà satisfaite, une seule à la fois, un merci et un bonheur durable', () => {
  for (const k of G.FOLK_KEYS) { for (const p of ['', 'fs_', 'fr_', 'ft_', 'fn_']) assert.ok(TEXTS[p + k], p + k); const d = G.FOLK[k]; assert.ok(d.ok || d.give); if (d.build) assert.ok((BUILDINGS[d.build].from || 0) <= d.from, k); }
  const S = town('apres'); S.time = 1e5; S.nextFolk = 0; S.folk = undefined; const seen = []; for (let i = 0; i < 20; i += 1) {
    S.nextFolk = 0; const k = G.folkComes(S, () => 0.3); if (!k) break; assert.equal(G.folkState(S, k), G.FOLK[k].give ? G.folkState(S, k) : 'attend'); assert.equal(G.folkComes(S, () => 0.3), null); seen.push(k); if (G.FOLK[k].give) for (const [r, q] of Object.entries(G.FOLK[k].give)) S.stock[r] = q; if (G.FOLK[k].build) { const home = G.homeOf(S, k); for (let n = 0; n < 9; n += 1) { const b = build(S, G.FOLK[k].build); b.c = home.c + 2; b.r = home.r; } } if (G.FOLK[k].game) S.scores = { [G.FOLK[k].game]: [3, 100] };
    if (k === 'sami') { S.folk.sami.done = 1; continue; } if (k === 'nadia') S.sat.sante = 1; const cash = S.credits; const pr = S.pr; const r = C.helpFolk(S, k); assert.ok(r.ok, k); assert.ok(S.credits > cash || S.pr > pr); assert.ok(C.helpFolk(S, k).error);
  }
  assert.ok(seen.length >= 5, seen.join()); E.step(S); assert.ok(S.perk.joie >= seen.length - 3);
});
test('Imprévus : les pompiers demandent une caserne, l’inspectrice juge la ville et non le hasard', () => {
  for (const id of ['incendie', 'abimee', 'inspection', 'retardp', 'decouverte']) { const A = ASKS[id]; assert.ok(A && TEXTS[`aq_${id}`] && TEXTS[`ad_${id}`] && TEXTS[A.who], id); A.opts.forEach((o, i) => assert.ok(TEXTS[`a${i}_${id}`], id)); }
  const S = town('anneau'); S.credits = 1e5; S.buildings = S.buildings.filter((b) => b.type !== 'caserne'); assert.equal(canPick(S, ASKS.incendie.opts[0]).error, 'batiment'); build(S, 'caserne'); S.ask = { id: 'incendie', at: S.time }; assert.ok(answer(S, 0, () => 0.5).ok); assert.equal(S.play.id, 'pompiers');
  for (const ok of [true, false]) { S.ask = { id: 'inspection', at: S.time }; S.sat.dechets = ok ? 1 : 0.3; if (ok) S.flow.airHomes = 0; assert.equal(CHECKS.ordre(S), ok); assert.equal(answer(S, 0, () => 0).won, ok); }
  S.calm = null; S.play = null; S.ask = null; S.event = null; S.turns = 2; S.nextAsk = 0; S.nextFolk = 0; S.folk = {}; const ev = []; moments(S, {}, () => 0.4, ev); assert.ok(ev.length === 1);
});
test('Sol : contrôle à mi-chemin, nettoyage au choix, jamais d’impasse', () => {
  for (const how of ['laver', 'creuser']) {
    const S = town('villes'); S.done = S.done.filter((k) => k !== 'd_terrain'); S.nat = null; S.starts = null; S.project = 'd_terrain'; S.ways.d_terrain = 'a'; S.hold = STEP_TIME * SOIL.at - 1; S.site = { pierre: 999, bois: 999 }; S.decom = { low: 0, high: 0, normal: 0, boxed: 0, sent: 0, road: 0, auto: false, trips: 0, over: 700 }; S.credits = 1e5; S.flow = E.compute(S);
    const ev = []; for (let i = 0; i < 60; i += 1) ev.push(...E.step(S)); assert.ok(ev.some((e) => e.type === 'sol_sale')); assert.equal(S.decom.soil.n, soilSpots(S)); const held = S.hold; for (let i = 0; i < 30; i += 1) E.step(S); assert.equal(S.hold, held, 'le chantier attend'); if (how === 'laver') S.credits = 0; assert.ok(C.soil(S, how).ok); for (let i = 0; i < SOIL.wash * 3 + 5; i += 1) E.step(S); assert.ok(soilOk(S)); assert.ok(S.hold > held);
  }
});
test('Atelier de découpe : ouvert pendant le démontage seulement, plus rapide', () => {
  const S = town('reconversion'); assert.ok(C.available(S, 'decoupe')); assert.ok(!C.available(town('pays'), 'decoupe')); const run = (T) => { T.project = 'd_vider'; T.done = T.done.filter((k) => !k.startsWith('d_')); T.ways.d_vider = 'a'; T.hold = 0; T.decom ??= newDecom(); T.decom.low = T.decom.high = 0; T.flow = E.compute(T); for (let i = 0; i < 100; i += 1) E.step(T); return [T.hold, T.decom.high]; };
  const slow = run(S); const F = town('reconversion'); build(F, 'decoupe'); assert.ok(robotsOn(F)); const fast = run(F); assert.ok(fast[0] > slow[0] * 1.2); assert.ok(fast[1] < slow[1]); assert.ok(HIGH_MAX > 0);
});
test('Start-up : une machine à exposer par alliée qui réussit', () => {
  const S = town('nations'); for (const k of STARTUP_KEYS) { assert.equal(BUILDINGS[`m_${k}`].start, k); S.starts[k] = { ...S.starts[k], on: true, own: false, stake: 0 }; assert.ok(!C.available(S, `m_${k}`)); S.starts[k].stake = 10000; assert.ok(C.available(S, `m_${k}`)); } assert.ok(C.available(SANDBOX(), 'm_ruban'));
});
test('Anciennes parties : elles continuent, avec les nouveautés présentées une fois', () => {
  const S = migrate(JSON.parse(fs.readFileSync(new URL('./parties/villes-0.6.11.json', import.meta.url)))); assert.equal(S.gaps, 1); assert.ok(S.flags.villes); for (let i = 0; i < 200; i += 1) E.step(S); assert.ok(S.credits >= 0 && !S.plan && !S.hoods); assert.ok(!C.newGame({}).flags.villes);
});
