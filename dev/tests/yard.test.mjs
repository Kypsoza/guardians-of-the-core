// Terrain d'ITER : aucune route automatique, une bande réservée, et des parties anciennes qui ne perdent aucun accès.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { migrate } from '../src/core/save.js';
import { STRIP, inSite, ringRoads, roadError, placeError, network, linked, wideOf, tallOf, key } from '../src/core/world.js';
import { SITE, N, PREP } from '../src/core/data.js';

test('Finir un travail ne pose jamais de route', () => {
  const S = C.newGame({ seed: 7 }); for (let i = 0; i < PREP.length; i += 1) { S.prep = i; S.paid = true; S.site = { ...PREP[i].need }; const n = S.roads.length; S.flow = E.compute(S); E.step(S); assert.equal(S.roads.length, n, PREP[i].id); }
  assert.equal(S.prep, undefined);
});
test('Le terrain est réservé jusqu’à sa clôture, et la rue du joueur passe juste derrière', () => {
  const S = C.newGame({ seed: 7 }); for (const prep of [0, 3, undefined]) { S.prep = prep; for (const k of STRIP) { const c = k % N; const r = (k - c) / N; assert.ok(inSite(S, c, r)); assert.equal(roadError(S, c, r), 'chantier'); assert.equal(placeError(S, 'residence', c, r), 'chantier'); } }
  assert.equal(inSite(S, SITE.c - 2, SITE.r), false); assert.equal(inSite(S, SITE.c, SITE.r - 1), false);
});
test('Une ancienne partie avec sa propre rue autour perd l’anneau en double', () => {
  const S = C.newGame({ seed: 7 }); delete S.prep; delete S.yard; const a = SITE.c - 2; const b = SITE.c + SITE.size + 1; const mineRoad = []; for (let r = SITE.r - 1; r <= b; r += 1) mineRoad.push(key(a, r), key(b, r)); for (let c = a; c <= b; c += 1) mineRoad.push(key(c, b));
  S.roads = [...new Set([...S.roads, ...ringRoads(), ...mineRoad])]; const T = migrate(JSON.parse(JSON.stringify(S))); const net = network(T.roads); assert.ok(STRIP.every((k) => !T.roads.includes(k))); assert.ok(mineRoad.every((k) => net.has(k)));
});
test('Les villes déjà bâties gardent tous leurs accès', () => {
  const dir = new URL('../assets/tests/', import.meta.url); for (const f of readdirSync(dir)) { const raw = JSON.parse(readFileSync(new URL(f, dir))); const S = typeof raw.state === 'string' ? JSON.parse(raw.state) : raw; const old = migrate(JSON.parse(JSON.stringify({ ...S, yard: 1 }))); const T = migrate(JSON.parse(JSON.stringify(S))); const ok = (X) => { const net = network(X.roads); return X.buildings.filter((b) => linked(net, b.c, b.r, wideOf(b), tallOf(b))).length; };
    assert.equal(ok(T), ok(old), f); assert.ok(T.roads.length <= old.roads.length); console.log(f, old.roads.filter((k) => STRIP.includes(k)).length, '->', T.roads.filter((k) => STRIP.includes(k)).length); }
});
