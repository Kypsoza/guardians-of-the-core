// Lot A du GDD R3 : continuité des parties, catalogue, simulation.
import { unmade, REFUND } from '../src/core/family.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { pack, open, newer, checksum } from '../src/core/save.js';
import { SCHEMA, TEN_FIELDS } from '../src/core/ten.js';
import { siteOf, terrain } from '../src/core/world.js';
import { SITE } from '../src/core/data.js';

const json = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
const DIR = '../reference/sauvegardes/'; const NINE = fs.readdirSync(new URL(DIR, import.meta.url)).sort(); const PAST = ['manuel', 'directeur', 'avant-cryostat', 'demontage'];
const saves = [...NINE.map((f) => [f, json(DIR + f)]), ...PAST.map((f) => [f, json(`./parties/088-${f}.json`)])];
/** Ce qu'une reprise ne doit jamais changer. */
const same = (S, was) => {
  const mine = (l) => l.map(({ kept, got, ...b }) => b); const paid = was.fam ? 0 : was.buildings.reduce((n, b) => n + unmade(b), 0) * REFUND; assert.equal(S.pr, was.pr + paid, 'pr'); // les choix jamais faits sont rendus une seule fois
  for (const k of ['id', 'slot', 'seed', 'mode', 'time', 'stage', 'credits', 'advance', 'nextId']) assert.equal(S[k], was[k], k);
  const kept = (now, old, k) => { for (const [r, q] of Object.entries(now)) assert.equal(q, old[r] ?? 0, `${k} ${r}`); for (const r of Object.keys(old)) assert.ok(r in now, `${k} ${r}`); }; kept(S.stock, was.stock, 'stock'); // les matières nouvelles arrivent à zéro
  for (const k of ['site', 'roads', 'rails', 'trams', 'lots', 'kinds', 'zones', 'partners', 'done', 'sites', 'ways', 'crew', 'techs', 'deals', 'items', 'orders', 'ships', 'prog', 'chal', 'mis', 'iter', 'decom', 'nat', 'boon', 'laws', 'chiefs', 'folk', 'starts']) assert.deepEqual(S[k], was[k], k);
  assert.deepEqual(mine(S.buildings), mine(was.buildings), 'buildings');
  assert.deepEqual(Object.keys(S.lands), Object.keys(was.lands)); for (const [k, L] of Object.entries(was.lands)) { kept(S.lands[k].stock, L.stock, k); for (const f of ['buildings', 'roads', 'lots', 'zones']) assert.deepEqual(f === 'buildings' ? mine(S.lands[k][f]) : S.lands[k][f], f === 'buildings' ? mine(L[f]) : L[f], `${k} ${f}`); }
};
for (const [name, env] of saves) test(`A01 : ${name} s'ouvre, s'exporte et se rouvre deux fois sans rien perdre`, () => {
  const was = JSON.parse(env.state); const raw = JSON.stringify(env); const S = open(env); same(S, was); assert.equal(S.schema, SCHEMA); assert.equal(S.terrainVersion, 1); assert.equal(S.tradeVersion, 1); for (const k of TEN_FIELDS) assert.notEqual(S[k], undefined, k);
  assert.deepEqual(siteOf(S), SITE); assert.equal(JSON.stringify(env), raw, 'l\'original reste intact');
  const a = JSON.parse(JSON.stringify(pack(S, 'x'))); const T = open(a); const b = JSON.parse(JSON.stringify(pack(T, 'x'))); const U = open(b); const c = pack(U, 'x'); assert.equal(a.sum, b.sum); assert.equal(b.sum, c.sum); same(U, was);
});
test('A01 : la carte d’une ancienne graine ne bouge pas', () => { // relevé sur la 0.8.8
  for (const [seed, sum] of Object.entries({ 7: json('./parties/terrain-088.json')[7], 12: json('./parties/terrain-088.json')[12], 1000000005: json('./parties/terrain-088.json')[1000000005], 2000000009: json('./parties/terrain-088.json')[2000000009], 3000000011: json('./parties/terrain-088.json')[3000000011] })) assert.equal(checksum(terrain(+seed).join()), sum, seed);
});
test('A02 : un territoire dirigé à la main et un directeur amélioré continuent comme avant', () => {
  const M = open(json('./parties/088-manuel.json')); assert.equal(M.partners.inde.mode, 'self'); const L = M.lands.inde; const n = L.buildings.length; assert.ok(n > 5); const made = M.made.paroi || 0; for (let i = 0; i < 900; i += 1) E.step(M); assert.equal(M.lands.inde.buildings.length >= n, true); assert.ok(M.partners.inde.mode === 'self'); assert.ok((M.made.paroi || 0) >= made);
  const D = open(json('./parties/088-directeur.json')); const lvl = D.partners.inde.lvl; assert.ok(lvl > 5); const t = E.partnersOf(D).find((b) => b.type === 'p_paroi'); assert.equal(t.lvl, lvl); for (let i = 0; i < 300; i += 1) E.step(D); assert.ok(D.made.paroi > 0);
});
test('A03 : aucune entrée du catalogue 0.8.8 n’a disparu', async () => {
  const inv = json('../reference/inventaire-088.json'); let n = 0;
  for (const [name, { module, ids }] of Object.entries(inv)) { if (!module || !ids) continue; const M = (await import(`../src/core/${module.replace(/\.js$/, '')}.js`))[name]; assert.ok(M, name); const now = new Set(Array.isArray(M) && M[0]?.id ? M.map((x) => x.id) : Object.keys(M)); for (const id of ids) { assert.ok(now.has(String(id)), `${name} ${id}`); n += 1; } }
  assert.ok(n > 600, String(n));
});
test('A04 : les mêmes gestes donnent le même état, quelle que soit la vitesse d’affichage', () => {
  const play = (chunk) => { const S = open(json('./parties/088-avant-cryostat.json')); let t = 0; const at = { 40: () => C.setPriority(S, 'industrie'), 90: () => C.editRoads(S, [[30, 40], [30, 41]], true), 200: () => C.setTax?.(S, 'o', 9) }; while (t < 600) for (let i = 0; i < chunk && t < 600; i += 1) { at[t]?.(); E.step(S, 1); t += 1; } return JSON.parse(pack(S, 'x').state); };
  const one = play(1); assert.deepEqual(play(3), one); assert.deepEqual(play(12), one);
});
test('A05 : huit heures d’absence au plus, sans dette ni bâtiment perdu', () => {
  const S = open(json(`${DIR}1-debut.json`)); const n = S.buildings.length; const cr = S.credits; const r = E.catchUp(S, 30 * 3600); assert.equal(r.seconds, 8 * 3600); assert.equal(S.buildings.length, n); assert.ok(S.credits >= cr - 1); assert.equal(S.speed, open(json(`${DIR}1-debut.json`)).speed);
});
test('Une sauvegarde d’un jeu plus récent est reconnue et refusée, jamais abîmée', () => {
  const S = C.newGame({ village: true, seed: 4 }); const e = pack(S, 'a'); assert.equal(newer(e), false); const f = { ...e, schema: SCHEMA + 1 }; assert.equal(newer(f), true); assert.throws(() => open(f), /version/); const g = { ...JSON.parse(e.state), schema: SCHEMA + 1 }; const state = JSON.stringify(g); assert.throws(() => open({ ...e, state, sum: checksum(state) }), /version/);
});
