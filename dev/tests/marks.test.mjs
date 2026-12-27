import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MARKS, SPEC_MARKS, active, specMarks, smokeKept, seen } from '../src/core/marks.js';
import { TECHS, BUILDINGS } from '../src/core/data.js';
import { LAWS } from '../src/core/laws.js';
import { t, setLang } from '../src/core/i18n.js';

test('chaque amélioration visible existe, a une pièce dessinée, un texte et des bâtiments', () => {
  const view = readFileSync(new URL('../src/view/upgrades.js', import.meta.url), 'utf8'); const kit = view.slice(view.indexOf('const KIT'), view.indexOf('export const drawn'));
  const has = (k) => new RegExp(`^  ${k}: \\(`, 'm').test(view) || kit.includes(`${k}: [`); const pieces = [...MARKS.filter((m) => m[3] === 'sol' || m[3] === 'toit').map((m) => m[1]), ...Object.values(SPEC_MARKS).map((m) => m[0])];
  for (const k of pieces) assert.ok(has(k), `pièce ${k}`);
  for (const [why, k, on] of MARKS) { assert.ok(why.startsWith('loi:') ? LAWS[why.slice(4)] : TECHS[why], why); assert.ok(k === 'nuit' || on.length, why); for (const b of on) assert.ok(BUILDINGS[b], `${why} ${b}`); }
  assert.equal(new Set(MARKS.map((m) => m[0])).size, MARKS.length);
  for (const l of ['fr', 'en']) { setLang(l); for (const k of new Set([...MARKS.map((m) => m[1]), ...Object.values(SPEC_MARKS).map((m) => m[0])])) assert.notEqual(t(`pc_${k}`), `pc_${k}`); } setLang('fr');
});
test('seules les améliorations faites se voient, et les filtres font moins de fumée', () => {
  const S = { techs: [], laws: [] }; const b = { type: 'cimenterie', lvl: 1 }; assert.equal(active(S).length, 0); assert.equal(smokeKept(S, b), 1); assert.equal(specMarks(b).length, 0);
  S.techs.push('filtres'); S.laws.push('marche_nuit'); assert.deepEqual(active(S).map((m) => m[0]), ['filtres', 'loi:marche_nuit']); assert.ok(smokeKept(S, b) < 1); assert.ok(seen('toits_sol')); assert.equal(seen('bat3'), null);
  assert.deepEqual(specMarks({ type: 'solaire', lvl: 6, spec: { 6: 'accu' } }).map((m) => m[1]), ['accu']);
});
