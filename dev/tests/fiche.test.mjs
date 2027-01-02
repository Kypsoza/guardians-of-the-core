// Fiche d'un bâtiment (0.16.0) : l'état, ce qui entre et sort, un problème au plus et la flèche avec son prix ; le reste dans « Détails ».
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as E from '../src/core/economy.js'; import { ready } from '../src/core/tests.js'; import { renew } from '../src/core/renew.js'; import { setLang } from '../src/core/i18n.js';
import { buildingPanel } from '../src/ui/panels.js';

const load = (f) => { const S = ready(JSON.parse(fs.readFileSync(new URL(`../assets/tests/${f}`, import.meta.url)))); renew(S); S.flow = E.compute(S); return S; };
const towns = fs.readdirSync(new URL('../assets/tests/', import.meta.url)).filter((f) => f.endsWith('.json')).map(load);
const sheet = (S, b, bview = 'main') => buildingPanel(S, b.id, { specs: {}, bview });
const works = (S, b) => !b.far && !E.def(b).homes && !E.def(b).shop && !E.def(b).fixed && E.def(b).out;

test('la fiche ne propose plus de spécialité, montre un problème au plus et la flèche d’amélioration', () => {
  setLang('fr'); let arrows = 0; for (const S of towns) for (const b of S.buildings) { const p = sheet(S, b); assert.ok(!p.body.includes('data-a="spec"') && !p.body.includes('box spec'), b.type); if (!works(S, b)) continue; assert.ok((p.body.match(/class="why/g) || []).length <= 2, `${b.type} ${p.body}`); if (p.body.includes('class="upg')) arrows += 1; }
  assert.ok(arrows > 0);
});
test('les deux onglets de chaque bâtiment s’écrivent sans trou', () => {
  const bad = /undefined|NaN|Infinity|\{[a-z]\}|\[object/; for (const l of ['fr', 'en']) { setLang(l); for (const S of towns) for (const b of S.buildings) for (const v of ['main', 'more']) { const p = sheet(S, b, v); assert.ok(!bad.test(p.body), `${l} ${b.type} ${p.body.match(bad)}`); assert.ok(p.body.trim()); } } setLang('fr');
});
