// Calques de la carte : pollution, terre, eau, gisements, maisons, routes.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { suggest, key, field, mine } from '../src/core/world.js';
import { BUILDINGS, N } from '../src/core/data.js';
import { LAYERS, TONE, ORES, layerCells, trailCells, touched, homeState, oresOf } from '../src/core/layers.js';

const town = () => { const S = C.newGame({ village: true, seed: 7 }); S.credits = 1e6; S.relief = 1e9; return S; };
const add = (S, type) => { const p = suggest(S, type); assert.ok(p, type); const b = { id: S.nextId++, type, ...p, lvl: 1, ...(BUILDINGS[type].homes ? { act: 1 } : {}) }; S.buildings.push(b); C.pave(S, b); C.relink(S); return b; };
const dirty = Object.keys(BUILDINGS).find((k) => BUILDINGS[k].poll > 0 && !BUILDINGS[k].site && k === 'carriere') || 'centrale';

test('Chaque calque donne des cases valides, sans modifier la partie', () => {
  const S = town(); add(S, dirty); add(S, 'residence'); const before = JSON.stringify(S);
  for (const id of LAYERS) for (const [k, color] of layerCells(S, id)) { assert.ok(Number.isInteger(k) && k >= 0 && k < N * N, id); assert.ok(Number.isInteger(color) && color >= 0, id); }
  assert.equal(JSON.stringify(S), before);
});
test('Un bâtiment qui pollue colore les cases autour de lui, un parc les nettoie', () => {
  const S = town(); const b = add(S, dirty); const own = trailCells(S, b); assert.ok(own.length > 8); assert.ok(own.some(([k]) => Math.abs((k % N) - b.c) <= 2 && Math.abs(Math.floor(k / N) - b.r) <= 2));
  const alone = E.airOf(S).reduce((n, a) => n + Math.max(0, a), 0); const p = { id: S.nextId++, type: 'parc', c: b.c + 3, r: b.r, lvl: 1 }; S.buildings.push(p);
  assert.ok(E.airOf(S).reduce((n, a) => n + Math.max(0, a), 0) < alone); assert.ok(trailCells(S, p).every(([, c]) => c === 0x1fae4b));
});
test('Les maisons touchées sont comptées, une maison sans route est rouge', () => {
  const S = town(); const b = add(S, dirty); const h = { id: S.nextId++, type: 'residence', c: b.c + 3, r: b.r + 1, lvl: 1, act: 1 }; const n = touched(S, b); S.buildings.push(h);
  assert.equal(touched(S, b), n + 1); assert.equal(homeState(S, { ...h, far: true }), 'bad');
  h.far = true; assert.ok(layerCells(S, 'maisons').some(([k, c]) => k === key(h.c, h.r) && c === TONE.bad));
});
test('Le calque Terre suit la fertilité, celui des gisements ne montre que des matières connues', () => {
  const S = town(); const f = field(S.seed, 'champ'); for (const [k] of layerCells(S, 'champ')) { assert.ok(f[k] > 0); assert.ok(mine(S, k % N, Math.floor(k / N))); }
  const ores = oresOf(S); assert.ok(ores.length); for (const [, o] of ores) assert.ok(o in ORES);
});
test('Une visite commencée avant la 0.7.5 reprend à la même leçon, une seule fois', async () => {
  const { migrate } = await import('../src/core/save.js'); const old = (n) => { const S = town(); S.flags.tour = n; return migrate(JSON.parse(JSON.stringify(S))).flags.tour; };
  assert.equal(old(0), 0); assert.equal(old(1), 6); assert.equal(old(8), 12); assert.equal(old(99), 99);
  const S = town(); S.flags.tour = 4; S.flags.tour2 = 1; assert.equal(migrate(S).flags.tour, 4);
});
