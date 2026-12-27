import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { BUILDINGS } from '../src/core/data.js';
import { newGame } from '../src/core/commands.js';
import { areaOf } from '../src/core/world.js';

registerHooks({ resolve: (s, c, next) => (s === 'three' ? { url: new URL('../vendor/three.module.min.js', import.meta.url).href, format: 'module', shortCircuit: true } : next(s, c)) });
const { parts, smokeOf, CUSTOM, LATE } = await import('../src/view/buildings.js');
const { OWN } = await import('../src/view/own.js');
const GROUND = /^p\/(plot|garden|park$|pocket$)/;
const pieces = (type, w, h, lvl = 1) => parts({ id: 0, type, lvl, w, h, act: type === 'residence' ? 1 : undefined });
const S = newGame({ seed: 7 }); const size = (k) => areaOf(S, k);

test('chaque type de bâtiment a au moins une pièce que nul autre ne montre', () => {
  const owners = {}; const mine = {};
  for (const k of Object.keys(BUILDINGS)) { mine[k] = [...new Set(pieces(k, ...size(k)).map((p) => p[0]))].filter((m) => !GROUND.test(m)); for (const m of mine[k]) (owners[m] ||= new Set()).add(k); }
  const twins = Object.keys(mine).filter((k) => !mine[k].some((m) => owners[m].size === 1)); assert.deepEqual(twins, []);
});
test('les pièces dessinées existent, et un ancien bâtiment plus petit garde sa surface', () => {
  for (const [k, o] of Object.entries(OWN)) {
    assert.ok(BUILDINGS[k], k); 
    const g = LATE[`p/z_${k}`](); assert.ok(g.p.length && g.p.every(Number.isFinite), k); let far = 0; for (let i = 0; i < g.p.length; i += 3) far = Math.max(far, Math.abs(g.p[i]), Math.abs(g.p[i + 2])); assert.ok(far <= o.at + 0.02, `${k} déborde : ${far} pour ${o.at}`);
    for (let w = 2; w <= o.at; w += 1) { const [, main] = pieces(k, w, w); assert.equal(main[0], `p/z_${k}`); assert.equal(main[3].s, w / o.at); assert.ok(pieces(k, w, w, 10)[1][3].v > main[3].v, `${k} grandit avec ses niveaux`); const puff = smokeOf({ type: k, lvl: 1, w, h: w }); assert.ok(!puff || puff.length, k); for (const [x, , z] of puff || []) assert.ok(Math.abs(x) <= w && Math.abs(z) <= w, k); }
  }
  for (const k of Object.keys(BUILDINGS)) { for (const lvl of [1, 10]) for (const [m] of pieces(k, ...size(k), lvl)) assert.ok(!m.startsWith('p/') || m === 'p/rotor' || CUSTOM[m] || LATE[m], `${k} ${m}`); }
});
