import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { pack, open, compare, migrate } from '../src/core/save.js';
import { TEXTS } from '../src/core/i18n.js';
import { BUILDINGS, RES, TECHS, STAGES, LAND_KEYS, EVENTS, CHALLENGES, N, OFF, JOBS, PROGRAMS, WANTS } from '../src/core/data.js';

test('Sauvegarde : une partie rouverte continue à l’identique', () => {
  const S = C.newGame({ village: true, seed: 4 }); for (let i = 0; i < 200; i += 1) E.step(S); const T = open(JSON.parse(JSON.stringify(pack(S, 'a'))));
  for (let i = 0; i < 500; i += 1) { E.step(S); E.step(T); } assert.deepEqual({ ...S, flow: 0, undo: 0 }, { ...T, flow: 0, undo: 0 });
});
test('Sauvegarde : une partie abîmée est refusée', () => { const e = pack(C.newGame({ village: true, seed: 4 }), 'a'); assert.throws(() => open({ ...e, state: e.state.replace('650', '999999') }), /integrite/); assert.throws(() => open({}), /format/); assert.throws(() => open({ ...e, version: 99 }), /version/); });
test('Conflit : deux appareils divergents ne sont jamais départagés en silence', () => {
  const S = C.newGame({ village: true, seed: 4 }); const a1 = pack(S, 'tel'); const pc = pack(S, 'pc', a1.seen); const a2 = pack(S, 'tel', a1.seen);
  assert.equal(compare(a1, a1), 'same'); assert.equal(compare(pc, a1), 'left'); assert.equal(compare(a1, pc), 'right'); assert.equal(compare(a2, pc), 'conflict'); assert.equal(compare(a1, pack(C.newGame({ village: true, seed: 5 }), 'tel')), 'conflict');
});
test('Textes : tout existe en français et en anglais', () => {
  for (const [k, v] of Object.entries(TEXTS)) assert.ok(v.length === 2 && v[0] && v[1], k);
  const need = [...Object.keys(BUILDINGS), ...Object.keys(BUILDINGS).filter((k) => k !== 'mairie').map((k) => `d_${k}`), ...Object.keys(RES).map((k) => `r_${k}`), ...Object.keys(TECHS).flatMap((k) => [k, `${k}_d`, ...(TECHS[k].if.stage || TECHS[k].if.types ? [] : [`${k}_c`])]), ...STAGES.flatMap((s) => [`s_${s.id}`, `sf_${s.id}`]), ...LAND_KEYS.flatMap((k) => [k, `tr_${k}`]), ...Object.keys(EVENTS).flatMap((k) => [`ev_${k}`, `ev_${k}_d`]), ...Object.keys(CHALLENGES).map((k) => `c_${k}`), ...Object.keys(PROGRAMS).map((k) => `g_${k}`), ...JOBS.flatMap((k) => [`jobs_${k}`, `home_${k}`]), ...WANTS.flat().flatMap((k) => [`n_${k}`, `w_${k}`])];
  for (const k of need) assert.ok(TEXTS[k], `texte manquant ${k}`);
});

test('Une partie 5.2.1 garde sa ville, au centre de la grande carte', () => {
  const old = JSON.parse(JSON.stringify(C.newGame({ village: true, seed: 7 }))); const O = OFF; const cell = (k) => (Math.floor(k / N) - O) * 24 + (k % N) - O; old.time = 5000; old.gv = 2; // on refait une partie telle qu'elle était écrite : 24 cases, deux niveaux
  for (const b of old.buildings) { b.c -= O; b.r -= O; } old.roads = old.roads.filter((k) => k % N < O + 24).map(cell); old.buildings.find((b) => b.type === 'carriere').lvl = 2; for (const k of ['zones', 'partners', 'lands', 'prog', 'chal', 'held', 'event', 'flow']) delete old[k]; for (const k of ['fibres', 'bobine']) delete old.stock[k]; for (const k of ['sante', 'savoirs', 'vetements', 'electronique']) delete old.sat[k];
  const S = migrate(old); C.relink(S); const ref = C.newGame({ village: true, seed: 7 }); assert.deepEqual(S.buildings.map((b) => [b.type, b.c, b.r]), ref.buildings.map((b) => [b.type, b.c, b.r])); assert.ok(S.buildings.every((b) => !b.far)); assert.equal(S.buildings.find((b) => b.type === 'carriere').lvl, 3); assert.equal(S.flags.news, 'complet'); for (let i = 0; i < 300; i += 1) E.step(S); assert.ok(S.credits > 0);
});
