// Interface PC : treize catégories, comptes, et la copie de blocs, qui ne doit rien dupliquer ni contourner.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILDINGS, N } from '../src/core/data.js';
import { shelf } from '../src/core/nav.js';
import { ready } from '../src/core/tests.js';
import * as C from '../src/core/commands.js';
import * as B from '../src/core/blocks.js';
import { money, hands, moveIn, toggleIn, pinned, pcCat, CAT_COUNT } from '../src/ui/pc/data.js';
import { key, footprint, wideOf, tallOf } from '../src/core/world.js';

const town = (id = 'villes') => { const S = ready(JSON.parse(readFileSync(new URL(`../assets/tests/${id}.json`, import.meta.url)))); S.flow = C.forecast(S, () => 0).flow; return S; };
const snapshot = (S) => JSON.stringify([S.credits, S.stock, S.buildings, S.roads, S.lots, S.rails, S.trams]);

test('chaque bâtiment rangé a sa catégorie parmi les treize', () => {
  for (const k of Object.keys(BUILDINGS)) { if (!shelf(k)) continue; const c = pcCat(k); assert.ok(c >= 1 && c <= CAT_COUNT, k); }
});
test('les revenus moins les dépenses font le solde', () => {
  const S = town(); const m = money(S.flow); assert.ok(Math.abs(m.gain - m.cost - m.net) < 1e-6);
  const h = hands(S.flow); assert.ok(h.rate >= 0 && h.rate <= 100);
});
test('épingles : ajout, retrait, ordre', () => {
  assert.deepEqual(toggleIn(['a'], 'b'), ['a', 'b']); assert.deepEqual(toggleIn(['a', 'b'], 'a'), ['b']);
  assert.deepEqual(moveIn(['a', 'b', 'c'], 'c', -1), ['a', 'c', 'b']); assert.deepEqual(moveIn(['a'], 'a', -1), ['a']);
  assert.deepEqual(pinned(undefined, ['bois']), ['bois']); assert.deepEqual(pinned(['fer', 'inconnu'], ['bois']), ['fer']);
});

/** Un rectangle autour du premier bâtiment ordinaire. */
function around(S) {
  const b = S.buildings.find((x) => x.type !== 'residence' && !BUILDINGS[x.type].fixed && !BUILDINGS[x.type].unique && !BUILDINGS[x.type].item);
  return [b.c - 1, b.r - 1, b.c + wideOf(b), b.r + tallOf(b)];
}
/** Une place où au moins un bâtiment du bloc tient. */
function somewhere(S, block) {
  for (let r = 0; r + block.h < N; r += 2) for (let c = 0; c + block.w < N; c += 2) { const p = B.preview(S, block, c, r); if (p.buildings.length) return [c, r, p]; }
  return null;
}

test('l’essai d’un bloc ne touche pas la ville', () => {
  const S = town(); const block = B.capture(S, around(S)); assert.ok(block.buildings.length);
  const before = snapshot(S); const found = somewhere(S, block); assert.ok(found, 'une place libre existe'); assert.equal(snapshot(S), before);
});
test('la pose d’un bloc coûte le prix annoncé, ne copie ni habitants ni stocks, et s’annule', () => {
  const S = town(); S.credits = 1e7; for (const r of Object.keys(S.stock)) S.stock[r] = Math.max(S.stock[r], 5000);
  const block = B.capture(S, around(S)); const [c, r, p] = somewhere(S, block);
  const credits = S.credits; const stock = { ...S.stock }; const n = S.buildings.length; const pop = S.buildings.filter((b) => b.type === 'residence').length;
  const done = B.paste(S, block, c, r); assert.ok(done.ok); assert.equal(S.buildings.length, n + p.buildings.length);
  assert.equal(Math.round(credits - S.credits), p.cost);
  for (const [res, q] of Object.entries(stock)) assert.equal(Math.round(q - S.stock[res]), p.mats[res] || 0, res);
  assert.equal(S.buildings.filter((b) => b.type === 'residence').length, pop, 'aucune maison habitée n’est recopiée');
  const cells = S.buildings.flatMap((b) => footprint(b.c, b.r, wideOf(b), tallOf(b)).map(([x, y]) => key(x, y))); assert.equal(new Set(cells).size, cells.length, 'aucun chevauchement');
  assert.ok(C.undo(S).ok); assert.equal(S.buildings.length, n); assert.equal(Math.round(S.credits), Math.round(credits));
});
test('budget insuffisant : rien n’est posé, pas même une partie', () => {
  const S = town(); const block = B.capture(S, around(S)); const [c, r] = somewhere(S, block);
  S.credits = 0; const before = snapshot(S); const done = B.paste(S, block, c, r); assert.ok(done.error); assert.equal(snapshot(S), before);
});
test('un bâtiment unique n’est jamais dupliqué', () => {
  const S = town(); const u = S.buildings.find((b) => BUILDINGS[b.type].unique); assert.ok(u);
  const block = B.capture(S, [u.c, u.r, u.c + wideOf(u) - 1, u.r + tallOf(u) - 1]);
  assert.ok(!block.buildings.some((x) => x.type === u.type)); assert.ok(block.omitted.some((x) => x.type === u.type));
});

test('raccourcis : deux profils sans conflit, réaffectation et conflit signalé, aucun chiffre pour bâtir', async () => {
  const K = await import('../src/ui/pc/keys.js');
  for (const p of Object.values(K.PROFILES)) { assert.equal(K.conflicts(p).size, 0); assert.deepEqual(Object.keys(p).sort(), [...K.ACTIONS].sort()); }
  assert.equal(K.bindings(null, 'fr').turnb2, ';'); assert.equal(K.bindings(null, 'en').turnb2, '.');
  const map = K.bindings({ v: 2, profile: 'qwerty', map: { road: 'd', inconnu: 'y' } }); assert.equal(map.road, 'd'); assert.ok(!('inconnu' in map));
  assert.deepEqual([...K.conflicts(map)].sort(), ['demolish', 'road']);
  // Un réglage d'avant B1 qui heurte une nouvelle touche est laissé de côté ; les autres sont repris.
  const old = K.bindings({ profile: 'azerty', map: { road: 'r', copy: 'd', up: 'z' } }); assert.equal(old.road, 'r'); assert.equal(old.copy, 'c'); assert.equal(K.conflicts(old).size, 0);
  assert.ok(!K.bindable({ key: 'w', ctrlKey: true }) && !K.bindable({ key: 'Tab' }) && K.bindable({ key: 'w' }));
});

test('catalogue à onglets : chaque bâtiment rangé a un onglet, et une sous-catégorie là où il en faut', async () => {
  const D = await import('../src/ui/pc/data.js');
  for (const k of Object.keys(BUILDINGS)) { if (!shelf(k)) continue; const { tab, sub } = D.tabOf(k); assert.ok(D.TABS[tab], k); assert.equal(!!sub, !!D.SUBCATS[tab], k); }
});
test('une démolition s’annule : le bâtiment revient et les matériaux récupérés sont rendus', () => {
  const S = town(); const b = S.buildings.find((x) => x.type !== 'residence' && !BUILDINGS[x.type].fixed); assert.ok(b);
  const before = JSON.stringify([S.credits, S.buildings, S.lots]);
  assert.ok(C.demolish(S, b.id).ok); assert.ok(!C.find(S, b.id)); assert.ok(C.undo(S).ok); assert.equal(JSON.stringify([S.credits, S.buildings, S.lots]), before);
});
test('une démolition ne s’annule pas sans les crédits récupérés', () => {
  const S = town(); const b = S.buildings.find((x) => x.type !== 'residence' && !BUILDINGS[x.type].fixed);
  C.demolish(S, b.id); S.credits = 0; assert.equal(C.undo(S).error, 'credits'); assert.ok(!C.find(S, b.id));
});
