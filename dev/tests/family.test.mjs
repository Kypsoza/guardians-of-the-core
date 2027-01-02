// Métiers (0.16.0) : les spécialités deviennent des découvertes de famille ; une ancienne partie garde ses effets.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js'; import * as E from '../src/core/economy.js'; import * as R from '../src/core/research.js';
import { TECHS } from '../src/core/data.js'; import { choices, spec } from '../src/core/levels.js'; import { FAMILIES, familyOf, optionOf, equip, keptOf, unmade, REFUND } from '../src/core/family.js';
import { migrate } from '../src/core/save.js'; import { setLang, t } from '../src/core/i18n.js';

const old = (list) => { const S = JSON.parse(JSON.stringify(C.newGame({ village: true, seed: 3 }))); delete S.fam; delete S.flow; S.pr = 10; S.buildings.push(...list.map(([lvl, picked], i) => ({ id: `z${i}`, type: 'mine_fer', c: 30 + i * 5, r: 30, w: 4, lvl, ...(picked ? { spec: picked } : {}) }))); return S; };

test('ancienne partie : effets gardés, choix jamais faits rendus une seule fois', () => {
  const [a] = choices('mine_fer', 3); const [c] = choices('mine_fer', 6);
  const was = old([[2], [3], [6, { 3: a }], [9, { 3: a, 6: c }], [10]]); const S = migrate(structuredClone(was));
  assert.equal(S.pr, 10 + 2 * REFUND); // le niveau 3 sans choix, et le niveau 6 à moitié choisi
  const z = S.buildings.filter((b) => /^z/.test(b.id)); assert.deepEqual(z.map((b) => (b.kept || []).length), [0, 0, 1, 2, 4]); assert.deepEqual(z.map((b) => b.spec), was.buildings.filter((b) => /^z/.test(b.id)).map((b) => b.spec));
  const again = migrate(structuredClone({ ...S, flow: undefined })); assert.equal(again.pr, S.pr); assert.deepEqual(again.buildings, S.buildings);
  assert.deepEqual(keptOf(z[4]).length, 4); assert.equal(unmade(z[4]), 0);
});
test('découverte : toute la famille en profite, jamais deux fois, pas les pays partenaires', () => {
  const S = C.newGame({ village: true, seed: 3 }); const fam = familyOf('mine_fer'); const id = `m_${fam}_a`; const x = optionOf('mine_fer', 'a'); const b = { id: 'z', type: 'mine_fer', c: 30, r: 30, w: 4, lvl: 1 }; S.buildings.push(b);
  S.pr = 1000; assert.equal(R.techState(S, id), 'prete'); assert.ok(R.research(S, id).ok); S.study.left = 0.5; R.study(S, 1, () => 0, []); assert.ok(S.techs.includes(id));
  equip(S); equip(S); assert.deepEqual(b.got, [x]); assert.ok(spec(b, x));
  const L = { land: 'inde', techs: S.techs, buildings: [{ type: 'mine_fer' }] }; equip(L); assert.equal(L.buildings[0].got, undefined);
  S.techs.length = 0; equip(S); assert.equal(b.got, undefined);
});
test('chaque découverte de métier a un nom et un effet dans les deux langues', () => {
  for (const l of ['fr', 'en']) { setLang(l); for (const f of FAMILIES) for (const k of Object.keys(TECHS).filter((x) => TECHS[x].fam === f.id)) for (const s of [k, `${k}_d`]) assert.ok(t(s) !== s && !/undefined|\{x\}/.test(t(s)), `${l} ${s} ${t(s)}`); } setLang('fr');
});
