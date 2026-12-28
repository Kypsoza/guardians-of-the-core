import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { STAGES, LANDS } from '../src/core/data.js';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import * as F from '../src/core/fret.js';
import * as Store from '../src/core/save.js';
import { newDecom, STEP_TIME } from '../src/core/decom.js';
import { DECOM_KEYS } from '../src/core/chapters.js';
import { machineAt, waiting, PIECES } from '../src/core/machine.js';
import { PLACES, placeOpen, placeNext } from '../src/core/places.js';
import { TEXTS as T } from '../src/core/i18n.js';

registerHooks({ resolve: (s, c, next) => (s === 'three' ? { url: new URL('../vendor/three.module.min.js', import.meta.url).href, format: 'module', shortCircuit: true } : next(s, c)) });
const at = (stage, site = {}) => { const S = C.newGame({ village: true, seed: 5 }); S.prep = null; S.stage = stage; S.site = site; return S; };
const read = (f) => fs.readFileSync(new URL(`./parties/${f}.json`, import.meta.url));

test('la machine montre exactement les pièces livrées, étape par étape', () => {
  assert.equal(machineAt(at(0)).at, 0); assert.equal(machineAt(at(5, { paroi: 20 })).n.paroi, 20); assert.equal(machineAt(at(6, { secteur: 1, bobine: 1, ecran: 12 })).n.bobine, 1);
  const a = machineAt(at(7, { secteur: 5, bobine: 9, ecran: 200 })).n; assert.deepEqual([a.secteur, a.bobine, a.ecran, a.sets], [6, 11, 248, 5]); assert.equal(machineAt(at(8, { solenoide: 4 })).n.solenoide, 4); assert.equal(machineAt(at(9, { diverteur: 27 })).n.diverteur, 27);
  const end = machineAt(at(STAGES.length)); assert.equal(end.at, 12); for (const [k, n] of Object.entries(PIECES)) assert.equal(end.n[k], n); for (const k of ['paroi', 'solenoide', 'diverteur', 'secteur', 'bobine', 'ecran']) assert.equal(STAGES.reduce((q, s) => q + (s.need[k] || 0), 0), PIECES[k]);
  assert.deepEqual(waiting({ stock: { bobine: 2.9, ecran: 0.4, acier: 90 } }), { bobine: 2 });
});
test('le démontage retire les pièces sans jamais en remettre', () => {
  const S = at(STAGES.length); S.decom = newDecom(); let last = 13; for (const k of DECOM_KEYS) { for (const h of [0, 0.5, 0.99]) { S.project = k; S.hold = STEP_TIME * h; const m = machineAt(S); assert.ok(m.back && m.at <= last); last = m.at; } S.done.push(k); } S.project = null; const m = machineAt(S); assert.ok(m.free); assert.equal(m.at, 0); assert.equal(Object.values(m.n).reduce((a, b) => a + b, 0), 0);
});
test('chaque lieu a son nom, sa phrase et son prochain jalon, en français et en anglais', () => {
  const S = at(0); S.prep = 1; for (const id of PLACES) { for (const k of [`lx_${id}`, `lxd_${id}`]) assert.equal(T[k]?.length, 2, k); const open = ['cadarache', 'monde'].includes(id); assert.equal(placeOpen(S, id), open, id); if (!open) assert.equal(T[placeNext(S, id)[0]]?.length, 2, id); }
  S.prep = null; S.stage = 1; assert.ok(placeOpen(S, 'iter')); for (const k of Object.keys(LANDS)) assert.equal(placeOpen(S, `pays:${k}`), false);
});
test('l’état d’une ligne suit la partie et sa lecture ne change rien', () => {
  const S = Store.open(JSON.parse(read('088-directeur'))); E.step(S, 1); F.convert(S, 'russie'); for (const r of ['cuivre', 'alliage', 'niobium']) S.stock[r] = 400; S.credits = 1e6; const l = F.mainLine(S, 'russie'); const seen = new Set();
  for (let i = 0; i < 1500; i += 1) { E.step(S, 1); const was = JSON.stringify(S.freightLines) + JSON.stringify(S.manifests); const st = F.lineState(S, l); seen.add(st); F.lineServes(S, l, 'etape'); assert.equal(JSON.stringify(S.freightLines) + JSON.stringify(S.manifests), was); assert.equal(T[`fs_${st}`]?.length, 2, st); }
  assert.ok(seen.has('route') && (seen.has('charge') || seen.has('pret')), [...seen].join()); assert.ok(F.lineServes(S, l, 'conducteur') && !F.lineServes(S, l, 'repas')); l.on = false; assert.equal(F.lineState(S, l), 'arret');
});
test('le chantier se dessine à toutes les étapes, sans toucher à la partie, et libère tout', async () => {
  const { build } = await import('../src/view/places/iter.js'); const S = at(0, { pierre: 10 }); S.flow = E.compute(S); const ctx = { low: true, calm: false, breathe: async () => {}, alive: () => true }; const sc = await build(ctx, S);
  const look = () => { const was = JSON.stringify(S.site) + S.stage + JSON.stringify(S.decom); sc.sync(S); for (let i = 0; i < 3; i += 1) { sc.tick(0.1, 1000 + i * 100, S, true, 12); sc.stage.tick(0.1, 1000 + i * 100); } assert.equal(JSON.stringify(S.site) + S.stage + JSON.stringify(S.decom), was); sc.stage.scene.traverse((o) => assert.ok(Number.isFinite(o.position.x + o.position.y + o.position.z + o.scale.x), o.type)); };
  for (let k = 0; k < STAGES.length; k += 1) for (const f of [0, 0.5]) { S.stage = k; S.site = Object.fromEntries(Object.entries(STAGES[k].need).map(([r, q]) => [r, Math.floor(q * f)])); look(); } S.stage = STAGES.length; S.site = {}; look(); assert.deepEqual(sc.views, ['it_v0', '', 'it_v2']);
  S.decom = newDecom(); for (const k of DECOM_KEYS) { S.project = k; S.hold = STEP_TIME / 2; look(); S.done.push(k); } S.project = null; look(); for (const v of [0, 1, 2]) { sc.view = v; look(); assert.equal(sc.views[v], `it_v${v}`); } sc.end(); sc.stage.dispose(); assert.equal(sc.stage.scene.children.length, 0);
});
