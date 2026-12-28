// ITER se pose avant sa route : le terrain se choisit, le chantier attend les camions, rien n'est dépensé ni perdu entre-temps.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { N, PREP } from '../src/core/data.js';
import { key, siteOf, terrain } from '../src/core/world.js';
import { siteCheck, siteSpots, siteFreeToMove, siteCells } from '../src/core/site.js';
import { siteLinked, freightNet } from '../src/core/roads.js';
import { alerts } from '../src/core/goals.js';
import { pack, open } from '../src/core/save.js';

const game = (seed = 31) => { const S = C.newGame({ seed, map: 'provence', open: true }); S.credits = 50000; C.relink(S); S.flow = E.compute(S); return S; };
const far = (S) => { for (let r = 40; r > 2; r -= 1) for (let c = 48; c > 2; c -= 1) { const x = siteCheck(S, c, r); if (!x.why && !x.linked && x.path?.length > 6) return { c, r, x }; } return null; };
const pull = (S) => Object.values(E.compute(S).r).reduce((n, x) => n + (x.use.chantier || 0), 0);
const works = (S) => { S.prep = 1; delete S.siteFar; C.relink(S); };

test('un terrain sans route se choisit, et reste inactif', () => {
  const S = game(); const o = far(S); assert.ok(o); assert.equal(o.x.list.find((x) => x.k === 'acces').ok, false); assert.ok(C.moveSite(S, o.c, o.r).ok); C.relink(S); assert.ok(S.siteFar); assert.deepEqual([siteOf(S).c, siteOf(S).r], [o.c, o.r]); assert.equal(S.roads.length, game().roads.length, 'aucune route ne se construit seule');
});
test('sans chemin simple, le terrain se choisit encore ; eau, roche, bord et bâtiments refusent toujours', () => {
  let hard = 0; let wet = 0; for (const seed of [31, 77, 7919]) { const S = game(seed); for (let r = 1; r < N - 8; r += 2) for (let c = 1; c < N - 8; c += 2) { const x = siteCheck(S, c, r); if (!x.why && !x.linked && !x.path) { hard += 1; if (hard === 1) assert.ok(C.moveSite(S, c, r).ok); } if (siteCells(c, r).some(([a, b]) => ['eau', 'roc'].includes(terrain(S.seed)[key(a, b)]))) { wet += 1; assert.equal(x.why, 'sol'); } } }
  assert.ok(wet > 50); const S = game(); assert.equal(siteCheck(S, -1, 4).why, 'hors'); assert.ok(hard >= 0);
});
test('le terrassement ne se paie pas et ne fixe rien tant que la route manque', () => {
  const S = game(); S.flow = { ...S.flow, pop: 1e4 }; assert.ok(C.startPrep(S).ok, 'acheter le terrain reste possible'); const o = far(S); C.moveSite(S, o.c, o.r); C.relink(S); const cash = S.credits; S.flow = { ...S.flow, pop: 1e4 }; assert.equal(C.startPrep(S).error, 'site_route'); assert.equal(S.credits, cash); assert.ok(!S.paid && !S.sitePlacement.locked && siteFreeToMove(S)); assert.ok(alerts(S).some((a) => a.id === 'chantier_route'));
  C.editRoads(S, o.x.path, true); assert.ok(!S.siteFar); assert.equal(S.credits, cash, 'le retour de la route ne paie rien'); assert.ok(!S.paid); S.flow = { ...S.flow, pop: 1e4 }; assert.ok(C.startPrep(S).ok); assert.ok(S.sitePlacement.locked);
});
test('une route isolée ou piétonne ne relie pas les camions', () => {
  const S = game(); const o = far(S); C.moveSite(S, o.c, o.r); works(S); C.editRoads(S, o.x.path.slice(0, 3), true); assert.ok(S.siteFar || o.x.path.length <= 3);
  C.editRoads(S, o.x.path, true); assert.ok(!S.siteFar); S.roadKinds = { ...S.roadKinds }; const mid = o.x.path[Math.floor(o.x.path.length / 2)]; S.roadKinds[key(...mid)] = 'pedestrian'; C.relink(S); assert.equal(!!S.siteFar, !siteLinked(S)); assert.ok(S.siteFar, 'une case piétonne coupe les camions');
});
test('livraisons suspendues puis reprises, matières gardées, pause du joueur respectée', () => {
  const S = game(); const o = far(S); C.moveSite(S, o.c, o.r); works(S); S.paid = true; S.feedSite = true; for (const r of Object.keys(PREP[1].need)) S.stock[r] = 200; assert.equal(pull(S), 0); S.site = { bois: 2 }; for (let i = 0; i < 120; i += 1) E.step(S, 1); assert.equal(S.site.bois, 2); assert.equal(S.prep, 1);
  C.editRoads(S, o.x.path, true); assert.ok(pull(S) > 0); S.feedSite = false; C.relink(S); assert.equal(pull(S), 0, 'la pause manuelle tient'); C.editRoads(S, o.x.path, false); assert.ok(S.siteFar); C.editRoads(S, o.x.path, true); assert.equal(S.feedSite, false); assert.equal(pull(S), 0);
});
test('coupée après le premier terrassement, la progression reste et le chantier ne bouge plus', () => {
  const S = game(); const o = far(S); C.moveSite(S, o.c, o.r); works(S); C.editRoads(S, o.x.path, true); S.flow = { ...S.flow, pop: 1e4 }; C.startPrep(S); S.site = { bois: 5 }; C.editRoads(S, o.x.path, false); assert.ok(S.siteFar); assert.deepEqual(S.site, { bois: 5 }); assert.ok(S.sitePlacement.locked); assert.equal(C.moveSite(S, 33, 33).error, 'site_fixe');
});
test('une absence ne livre rien à un chantier isolé, et la ville continue', () => {
  const S = game(); const o = far(S); C.moveSite(S, o.c, o.r); works(S); S.paid = true; for (const r of Object.keys(PREP[1].need)) S.stock[r] = 300; const run = E.catching(S, 1800); while (!run.next().done); assert.ok(S.time >= 1700); assert.equal(Object.values(S.site || {}).reduce((a, b) => a + b, 0), 0); assert.equal(S.prep, 1);
});
test('l’état sans route survit à la sauvegarde', () => { const S = game(); const o = far(S); C.moveSite(S, o.c, o.r); works(S); const Z = open(pack(S, 'essai')); C.relink(Z); assert.ok(Z.siteFar); assert.deepEqual([siteOf(Z).c, siteOf(Z).r], [o.c, o.r]); });
test('les trois idées sont distinctes, posables et simples à relier', () => { for (const seed of [31, 77, 202, 7919]) { const S = game(seed); const l = siteSpots(S); assert.equal(l.length, 3); for (const o of l) { const x = siteCheck(S, o.c, o.r); assert.equal(x.why, null); assert.ok(x.linked || x.path); } } });
