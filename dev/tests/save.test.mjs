import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { pack, open, compare } from '../src/core/save.js';
import { TEXTS } from '../src/core/i18n.js';
import { BUILDINGS, RES, TECHS, STAGES, STAGES_LATER } from '../src/core/data.js';
import { GOALS } from '../src/core/goals.js';

test('Sauvegarde : une partie rouverte continue à l’identique', () => {
  const S = C.newGame({ seed: 4 }); for (let i = 0; i < 200; i += 1) E.step(S); const T = open(JSON.parse(JSON.stringify(pack(S, 'a'))));
  for (let i = 0; i < 500; i += 1) { E.step(S); E.step(T); } assert.deepEqual({ ...S, flow: 0, undo: 0 }, { ...T, flow: 0, undo: 0 });
});
test('Sauvegarde : une partie abîmée est refusée', () => { const e = pack(C.newGame({ seed: 4 }), 'a'); assert.throws(() => open({ ...e, state: e.state.replace('650', '999999') }), /integrite/); assert.throws(() => open({}), /format/); assert.throws(() => open({ ...e, version: 99 }), /version/); });
test('Conflit : deux appareils divergents ne sont jamais départagés en silence', () => {
  const S = C.newGame({ seed: 4 }); const a1 = pack(S, 'tel'); const pc = pack(S, 'pc', a1.seen); const a2 = pack(S, 'tel', a1.seen);
  assert.equal(compare(a1, a1), 'same'); assert.equal(compare(pc, a1), 'left'); assert.equal(compare(a1, pc), 'right'); assert.equal(compare(a2, pc), 'conflict'); assert.equal(compare(a1, pack(C.newGame({ seed: 5 }), 'tel')), 'conflict');
});
test('Textes : tout existe en français et en anglais', () => {
  for (const [k, v] of Object.entries(TEXTS)) assert.ok(v.length === 2 && v[0] && v[1], k);
  const need = [...Object.keys(BUILDINGS), ...Object.keys(BUILDINGS).filter((k) => k !== 'mairie').map((k) => `d_${k}`), ...Object.keys(RES).map((k) => `r_${k}`), ...Object.keys(TECHS).flatMap((k) => [k, `${k}_d`, `${k}_c`]), ...STAGES.map((s) => `s_${s.id}`), ...STAGES_LATER.map((s) => `s_${s}`), ...GOALS.map((g) => `g_${g.id}`)];
  for (const k of need) assert.ok(TEXTS[k], `texte manquant ${k}`);
});
