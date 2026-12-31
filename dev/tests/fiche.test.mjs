// Fiche d'un bâtiment (0.12.2) : l'essentiel et le choix à faire d'abord, le reste dans « Détails ».
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as E from '../src/core/economy.js'; import { ready } from '../src/core/tests.js'; import { renew } from '../src/core/renew.js'; import { setLang, t } from '../src/core/i18n.js';
import { choices, pending } from '../src/core/levels.js'; import { buildingPanel } from '../src/ui/panels.js';

const load = (f) => { const S = ready(JSON.parse(fs.readFileSync(new URL(`../assets/tests/${f}`, import.meta.url)))); renew(S); S.flow = E.compute(S); return S; };
const towns = fs.readdirSync(new URL('../assets/tests/', import.meta.url)).filter((f) => f.endsWith('.json')).map(load);
const pick = () => { for (const S of towns) for (const b of S.buildings) if (!b.far && !E.def(b).homes && !E.def(b).shop && choices(b.type, 3) && choices(b.type, 6)) return { S, b }; return null; };
const sheet = (S, b, bview = 'main') => buildingPanel(S, b.id, { specs: {}, bview });
const title = (n) => t('sp_t', { n });

test('un choix à faire est sur la fiche, un choix fait passe dans Détails', () => {
  setLang('fr'); const { S, b } = pick(); b.lvl = 6; b.spec = { 3: choices(b.type, 3)[0] }; S.flow = E.compute(S);
  assert.deepEqual(pending(b), [6]); const main = sheet(S, b); const more = sheet(S, b, 'more');
  assert.ok(main.body.includes(title(6)) && !main.body.includes(title(3)));
  assert.ok(more.body.includes(title(3)) && !more.body.includes(title(6)) && more.body.includes('data-a="spec"'));
  assert.deepEqual(main.tabs.map((x) => x[1]), ['main', 'more']); assert.equal(more.tab, 'more');
});
test('sans choix à faire, la fiche ne parle pas de spécialité', () => {
  const { S, b } = pick(); for (const [lvl, spec] of [[1, undefined], [4, { 3: choices(b.type, 3)[0] }], [10, undefined]]) {
    b.lvl = lvl; b.spec = spec; S.flow = E.compute(S); const body = sheet(S, b).body; assert.ok(!body.includes('box spec'), String(lvl)); assert.ok(!body.includes(t('lv_next', { n: 3 })) && !body.includes(t('lv_next', { n: 6 })), String(lvl));
  }
  assert.ok(sheet(S, b, 'more').body.includes(t('sp_all')));
});
test('les deux onglets de chaque bâtiment s’écrivent sans trou', () => {
  const bad = /undefined|NaN|Infinity|\{[a-z]\}|\[object/; for (const l of ['fr', 'en']) { setLang(l); for (const S of towns) for (const b of S.buildings) { const p = sheet(S, b, 'more'); assert.ok(!bad.test(p.body), `${l} ${b.type} ${p.body.match(bad)}`); assert.ok(p.body.trim()); } } setLang('fr');
});
