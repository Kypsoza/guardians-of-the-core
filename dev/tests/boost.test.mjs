// Fiches parlantes (0.10.3) : durée d'un stock, état d'un bâtiment, effet estimé d'une amélioration, sujets d'aide.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as E from '../src/core/economy.js'; import * as C from '../src/core/commands.js'; import * as B from '../src/core/boost.js';
import { RES, RES_KEYS } from '../src/core/data.js'; import { ready } from '../src/core/tests.js'; import { renew } from '../src/core/renew.js'; import { setLang, t } from '../src/core/i18n.js';
import * as H from '../src/core/help.js'; import { resourcePanel, buildingPanel } from '../src/ui/panels.js'; import { NOVEL, RELEASES } from '../src/core/novel.js'; import { VERSION } from '../src/core/data.js';

const load = (f) => { const S = ready(JSON.parse(fs.readFileSync(new URL(`../assets/tests/${f}`, import.meta.url)))); renew(S); S.flow = E.compute(S); return S; };
const files = fs.readdirSync(new URL('../assets/tests/', import.meta.url)).filter((f) => f.endsWith('.json')); const towns = files.map(load); const flat = (S) => JSON.stringify({ ...S, flow: 0 });
const goods = RES_KEYS.filter((r) => !RES[r].part && !RES[r].danger);

test('durée d’un stock : la phrase suit les entrées et les sorties', () => {
  const S = towns[0]; const F = S.flow.r.fer; const keep = { ...F }; S.reserve ||= {}; const was = [S.stock.fer, S.reserve.fer]; S.reserve.fer = 0; if (S.aside) delete S.aside.fer;
  S.stock.fer = 100; Object.assign(F, { made: 10, used: 30, ask: 30 }); assert.equal(B.runway(S, 'fer').min, 5); assert.equal(B.runway(S, 'fer').fill, null);
  Object.assign(F, { made: 30, used: 10, ask: 10 }); const x = B.runway(S, 'fer'); assert.equal(x.min, null); assert.ok(Math.abs(x.fill - (x.top - 100) / 20) < 1e-9);
  S.reserve.fer = 40; Object.assign(F, { made: 10, used: 30 }); assert.equal(B.runway(S, 'fer').safe, 3); assert.equal(B.runway(S, 'fer').free, 60);
  Object.assign(F, keep); [S.stock.fer, S.reserve.fer] = was;
});
test('la durée annoncée se vérifie en faisant tourner la ville', () => {
  let seen = 0; for (const f of files) { const S = load(f); for (const r of goods) { const x = B.runway(S, r); if (x.min == null || x.min < 10 || x.min > 400) continue; const G = structuredClone({ ...S, flow: undefined }); G.flow = E.compute(G); const from = G.stock[r]; for (let i = 0; i < 10; i += 1) E.step(G, 1); const y = B.runway(G, r); if (Math.abs(y.net - x.net) > Math.abs(x.net) * 0.05) continue; /* la ville a changé : l’estimation est refaite */ const lost = (from - G.stock[r]) * 6; const said = -x.net; seen += 1; assert.ok(Math.abs(lost - said) < said * 0.15 + 1, `${f} ${r} dit ${said.toFixed(1)} vu ${lost.toFixed(1)}`); } }
  assert.ok(seen > 3);
});
test('état d’un bâtiment : arrêt, attente et ralentissement ont une cause', () => {
  for (const S of towns) for (const b of S.buildings) { if (E.def(b).homes) continue; const h = B.health(S, b); assert.ok(['marche', 'lent', 'attente', 'arret'].includes(h.k)); if (h.k !== 'marche') assert.ok(h.cause?.k, b.type); if (b.paused || b.far) assert.equal(h.k, 'arret'); }
});
test('une amélioration estimée donne ce que l’action réelle donne, et l’essai ne touche à rien', () => {
  let tried = 0; for (const f of files) { const S = load(f); S.credits = Math.max(S.credits, 1e7); for (const r of goods.slice(0, 8)) { const was = flat(S); const l = B.boosts(S, r); assert.equal(flat(S), was, `${f} ${r}`); const o = l.find((x) => x.k === 'niveau' && x.can.ok && x.sure); if (!o || tried > 12) continue; const G = structuredClone({ ...S, flow: undefined }); G.flow = E.compute(G); const res = C.upgrade(G, o.id); if (res?.error) continue; const real = E.compute(G).r[r].made; tried += 1; assert.ok(Math.abs(real - o.then) <= Math.max(1, o.then * 0.05), `${f} ${r} ${o.then} ${real}`); } }
  assert.ok(tried >= 3, String(tried));
});
test('fiches : tout s’écrit dans les deux langues, sans trou ni nombre cassé', () => {
  const bad = /undefined|NaN|Infinity|\{[a-z]\}|\[object/; for (const l of ['fr', 'en']) { setLang(l); for (const S of towns) { for (const r of RES_KEYS) { const h = resourcePanel(S, r, {}); assert.ok(!bad.test(h.body + h.title + h.sub), `${l} ${r} ${h.body.match(bad)}`); } for (const b of S.buildings.slice(0, 60)) { const p = buildingPanel(S, b.id, { specs: {} }); assert.ok(!bad.test(p.body), `${l} ${b.type} ${p.body.match(bad)}`); } } } setLang('fr');
});
test('chaque sujet demandé a son texte, sa place et ses nombres', () => {
  for (const k of ['besoins', 'emplois', 'immeubles', 'confort', 'voies', 'foret', 'distance', 'accords', 'essais', 'demonter', 'reconvertir', 'centrales', 'entreprises', 'programmes', 'lunaire']) { assert.ok(H.TOPICS[k], k); for (const l of ['fr', 'en']) { setLang(l); const x = t(H.bodyOf(towns[0], k), H.TOPICS[k].args || {}); assert.ok(x.length > 40 && !/\{/.test(x), `${k} ${x}`); } } setLang('fr');
  for (const th of Object.keys(H.THEMES)) assert.ok(H.TOPIC_IDS.some((k) => H.TOPICS[k].in === th || H.TOPICS[k].in === H.THEMES[th]), th);
});
test('la version publiée a ses nouveautés', () => { assert.equal(RELEASES.at(-1), VERSION); assert.ok(NOVEL.some((n) => n.release === '0.10.3')); });
test('un conseil ouvert montre son bouton, dans chaque écran', async () => {
  const { tip, managePanel } = await import('../src/ui/panels.js'); for (const S of towns) for (const page of ['habitants', 'services', 'courant', 'bilan', 'stocks', 'alertes']) { const h = managePanel(S, { page }).body; for (const m of h.matchAll(/data-a="tip" data-v="([^"]+)"/g)) { tip.on = m[1]; assert.match(managePanel(S, { page }).body, /class="tipt"/); tip.on = ''; } }
  for (const S of towns.slice(0, 3)) for (const b of S.buildings.slice(0, 40)) for (const m of buildingPanel(S, b.id, { specs: {} }).body.matchAll(/data-a="tip" data-v="([^"]+)"/g)) { tip.on = m[1]; assert.match(buildingPanel(S, b.id, { specs: {} }).body, /class="tipt"/, m[1]); tip.on = ''; }
});
