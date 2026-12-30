import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import { siteSpots, sitePrice, siteCheck } from '../src/core/site.js';
import { siteOf } from '../src/core/world.js';
import * as Store from '../src/core/save.js';
import { SITE_MOVES, STAGES } from '../src/core/data.js';

const rich = (S) => { S.credits = 1e6; for (const r of ['pierre', 'bois', 'beton', 'acier', 'poutre']) S.stock[r] = 1000; return S; };
const game = () => { const S = C.newGame({ seed: 7, open: true }); rich(S).flow = { ...S.flow, pop: 1e4 }; S.prep = 1; S.paid = false; assert.ok(C.startPrep(S).ok); rich(S); return S; };
const elsewhere = (S) => siteSpots(S).find((o) => o.c !== siteOf(S).c || o.r !== siteOf(S).r);

test('Avant le terrassement, déplacer reste gratuit ; après, c’est payant', () => {
  const S = C.newGame({ seed: 7 }); S.prep = 1; S.paid = false; assert.equal(sitePrice(S), null); assert.equal(sitePrice(game()), SITE_MOVES[0]);
});
test('Le prix suit l’avancement', () => {
  const S = game(); S.prep = null; const seen = STAGES.map((_, i) => { S.stage = i; return sitePrice(S).cost; }); assert.deepEqual(seen, [...seen].sort((a, b) => a - b)); S.stage = STAGES.length; assert.equal(sitePrice(S), SITE_MOVES.at(-1));
});
test('Payer déplace ITER sans toucher à sa progression, et la place est gardée au rechargement', () => {
  const S = game(); S.prep = null; S.stage = 5; S.site = { beton: 12 }; rich(S); const o = elsewhere(S); const price = sitePrice(S); const was = { credits: S.credits, stock: { ...S.stock } };
  assert.ok(C.relocateSite(S, o.c, o.r).ok); assert.deepEqual([siteOf(S).c, siteOf(S).r], [o.c, o.r]); assert.equal(S.credits, was.credits - price.cost); for (const [r, q] of Object.entries(price.mats)) assert.equal(S.stock[r], was.stock[r] - q);
  assert.equal(S.stage, 5); assert.deepEqual(S.site, { beton: 12 }); assert.ok(S.sitePlacement.locked);
  const T = Store.open(JSON.parse(JSON.stringify(Store.pack(S, 'd', 0)))); assert.deepEqual([siteOf(T).c, siteOf(T).r], [o.c, o.r]);
});
test('Sans les moyens, au même endroit, sur une mauvaise place ou pendant le démontage : rien n’est pris', () => {
  const S = game(); const o = elsewhere(S); const s = siteOf(S);
  const refuse = (error, c, r) => { const before = JSON.stringify([S.credits, S.stock, S.sitePlacement]); assert.equal(C.relocateSite(S, c, r).error, error); assert.equal(JSON.stringify([S.credits, S.stock, S.sitePlacement]), before); };
  refuse('site_ici', s.c, s.r); assert.ok(siteCheck(S, 0, 0).why); refuse('place', 0, 0); S.credits = 10; refuse('credits', o.c, o.r); rich(S); S.stock.pierre = 0; refuse('matiere', o.c, o.r); rich(S); S.decom = {}; refuse('site_fixe', o.c, o.r);
});

test('ITER sans route : le signal s’affiche sans erreur', async () => {
  const { signals } = await import('../src/ui/advice.js'); const S = game(); S.siteFar = true; S.flow = C.compute ? C.compute(S) : S.flow; assert.ok(signals(S).some((a) => a.id === 'chantier_route'));
});
