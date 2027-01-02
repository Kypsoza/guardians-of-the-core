import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { migrate } from '../src/core/save.js';
import { terrain } from '../src/core/world.js';
import * as C from '../src/core/commands.js';
import { CLEAR, clearable, clearForest } from '../src/core/clear.js';
import * as E from '../src/core/economy.js';
import { N } from '../src/core/data.js';

const raw = () => fs.readFileSync(new URL('../assets/tests/villes.json', import.meta.url), 'utf8');
const town = () => { const S = migrate(JSON.parse(raw())); S.credits = 1e6; S.flow = E.compute(S); return S; };
const everywhere = Array.from({ length: N * N }, (_, k) => [k % N, Math.floor(k / N)]);

test('Défricher : payé, la case devient de l’herbe, annulable, et gardé au rechargement', () => {
  const S = town(); const free = clearable(S, everywhere); assert.ok(free.length > 3); const cells = free.slice(0, 3).map((k) => [k % N, Math.floor(k / N)]); const before = S.credits;
  const r = clearForest(S, cells); assert.equal(r.n, 3); assert.equal(S.credits, before - 3 * CLEAR.price); for (const k of free.slice(0, 3)) assert.equal(terrain(S.seed)[k], 'herbe');
  const saved = JSON.stringify({ ...S, flow: undefined, undo: undefined });
  assert.ok(C.undo(S).ok); assert.equal(S.credits, before); assert.equal(terrain(S.seed)[free[0]], 'foret'); assert.equal(S.cleared.length, 0);
  // Une autre partie sur la même graine retrouve sa forêt ; recharger deux fois la défrichée ne double rien.
  const again = migrate(JSON.parse(saved)); assert.equal(terrain(again.seed)[free[0]], 'herbe'); const twice = migrate(JSON.parse(JSON.stringify({ ...again, flow: undefined, undo: undefined }))); assert.deepEqual(twice.cleared, again.cleared); assert.equal(twice.credits, again.credits);
  const other = town(); assert.equal(terrain(other.seed)[free[0]], 'foret');
});
test('Défricher : refuse sans forêt, sans crédits, et épargne la forêt protégée', () => {
  const S = town(); const k = clearable(S, everywhere)[0]; const cell = [k % N, Math.floor(k / N)];
  assert.ok(clearForest(S, [[-1, -1]]).error); S.credits = 0; assert.equal(clearForest(S, [cell]).error, 'credits'); assert.equal(terrain(S.seed)[k], 'foret');
  S.forestState = { ...S.forestState, keep: [k] }; assert.deepEqual(clearable(S, [cell]), []);
});
