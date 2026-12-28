// Guide du début (0.10.2) : six objectifs lus dans la ville, dans n'importe quel ordre, sans jamais y toucher.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as C from '../src/core/commands.js'; import * as E from '../src/core/economy.js'; import * as M from '../src/core/start.js'; import * as St from '../src/core/save.js'; import { TEXTS } from '../src/core/i18n.js';

const fresh = () => { const S = C.newGame({ seed: 7, open: true, slot: 'campagne' }); S.flags.tuto = 99; S.flags.vide = true; S.flow = E.compute(S); M.start(S); return S; };
let id = 900; const put = (S, type, more = {}) => { const b = { id: id += 1, type, c: 1, r: id - 900, lv: 1, plots: [], ...more }; S.buildings.push(b); return b; };
const flow = (S, made = {}, pop = 0) => { S.flow = { ...S.flow, pop, r: { ...S.flow.r } }; for (const r in made) S.flow.r[r] = { ...S.flow.r[r], made: made[r] }; };
const load = (e) => (e.format ? St.open(e) : St.migrate(e.state || e)); const town = (S) => { const { guide, flags, ...x } = S; return JSON.stringify(x); };

test('une ville neuve commence par se repérer, puis loger', () => {
  const S = fresh(); assert.equal(M.doneCount(S), 0); assert.deepEqual(M.current(S), { m: 'reperer', k: 'geste', wait: false }); M.read(S, 'geste'); assert.equal(M.current(S).k, 'quartier'); assert.equal(M.doneCount(S), 1);
});
test('le stock de départ ne remplit aucun objectif', () => {
  const S = fresh(); S.stock.ble = 500; S.stock.repas = 500; S.stock.pierre = 500; for (const k of ['recolte', 'plat', 'pierre', 'cuisine', 'ferme']) assert.equal(M.met(S, k), false, k);
});
test('construire dans un autre ordre compte aussi', () => {
  const S = fresh(); put(S, 'carriere'); put(S, 'marche'); put(S, 'cuisine'); assert.ok(M.met(S, 'geste')); for (const k of ['carriere', 'marche', 'cuisine']) assert.ok(M.met(S, k), k); assert.equal(M.current(S).k, 'quartier');
  for (let i = 0; i < 4; i += 1) put(S, 'residence'); assert.ok(M.met(S, 'quartier')); assert.equal(M.current(S).m, 'cultiver');
});
test('un bâtiment sans route ne remplit pas la tâche', () => { const S = fresh(); put(S, 'cuisine', { far: true }); assert.equal(M.met(S, 'cuisine'), false); });
test('un effet attendu se constate, et une panne plus tard ne l’efface pas', () => {
  const S = fresh(); put(S, 'ferme', { plots: [1, 2, 3, 4, 5] }); assert.equal(M.met(S, 'recolte'), false); flow(S, { ble: 3 }); assert.ok(M.witness(S).includes('recolte')); assert.equal(M.witness(S).length, 0); flow(S, { ble: 0 }); assert.ok(M.met(S, 'recolte'));
});
test('un bâtiment démoli redemande la tâche', () => { const S = fresh(); put(S, 'marche'); assert.ok(M.met(S, 'marche')); S.buildings = []; assert.equal(M.met(S, 'marche'), false); });
test('pendant une attente, la cause vient de la simulation', () => {
  const S = fresh(); const b = put(S, 'cuisine'); S.speed = 0; assert.equal(M.stall(S, 'plat').k, 'pause'); S.speed = 1; b.far = true; assert.equal(M.stall(S, 'plat').k, 'route'); b.far = false; b.paused = true; assert.equal(M.stall(S, 'plat').k, 'arret'); b.paused = false;
  S.flow.b = new Map([[b.id, { causes: [{ k: 'intrant', res: 'ble', v: 0 }] }]]); assert.deepEqual(M.stall(S, 'plat'), { k: 'intrant', res: 'ble' }); S.flow.b = new Map([[b.id, { causes: [] }]]); assert.equal(M.stall(S, 'plat').k, 'temps');
});
test('passer, quitter, reprendre, relire : la ville ne bouge pas', () => {
  const S = fresh(); put(S, 'ferme'); const before = town(S); M.read(S, 'geste'); M.skip(S, 'quartier'); assert.notEqual(M.current(S).k, 'quartier'); assert.equal(M.allMet(S), false); const now = M.current(S).k;
  M.quit(S); assert.equal(S.guide.on, false); assert.equal(S.flags.tour, 99); M.resume(S); assert.equal(S.flags.tour, 0); assert.equal(M.current(S).k, now); M.review(S); for (let i = 0; i < M.MISSION_KEYS.length; i += 1) M.turnPage(S); assert.equal(S.guide.on, false); assert.equal(town(S), before);
});
test('tout passer mène à la fin, sans boucle', () => { const S = fresh(); let n = 0; for (let c = M.current(S); c && n < 40; c = M.current(S), n += 1) M.skip(S, c.k); assert.equal(M.current(S), null); assert.ok(n <= Object.keys(M.TASKS).length); assert.equal(M.doneCount(S), 6); });
test('le guide survit à une sauvegarde', () => { const S = fresh(); M.read(S, 'geste'); M.skip(S, 'quartier'); const k = M.current(S).k; const R = St.open(St.pack(S, 'essai', 1)); R.flow = E.compute(R); assert.equal(M.current(R).k, k); });
test('anciennes parties : visite en cours continuée, visite finie laissée tranquille', () => {
  const old = (tour, more = {}) => { const S = fresh(); delete S.guide; if (tour == null) delete S.flags.tour; else S.flags.tour = tour; Object.assign(S, more); M.adopt(S); return S; };
  assert.equal(old(3).guide.on, true); assert.equal(old(99).guide, undefined); assert.equal(old(null, { time: 90000 }).guide, undefined); assert.equal(old(null, { stage: 4 }).guide, undefined);
  for (const f of fs.readdirSync(new URL('./parties/', import.meta.url)).filter((x) => x.endsWith('.json') && !x.startsWith('terrain'))) { const S = load(JSON.parse(fs.readFileSync(new URL(`./parties/${f}`, import.meta.url)))); const was = JSON.stringify(S.buildings); M.adopt(S); if (S.flags.tour === 99) assert.equal(S.guide, undefined, f); assert.equal(JSON.stringify(S.buildings), was, f); }
});
test('chaque objectif et chaque tâche ont leurs phrases dans les deux langues', () => {
  const need = [...M.MISSION_KEYS.flatMap((m) => [`gut_${m}`, `gur_${m}`, `guf_${m}`]), ...Object.keys(M.TASKS).filter((k) => !M.TASKS[k].late).flatMap((k) => [`gum_${k}`, `guk_${k}`]), ...Object.keys(M.TASKS).filter((k) => M.TASKS[k].late).flatMap((k) => [`guw_${k}`, `m_g_${k}`]), ...['pause', 'familles', 'route', 'temps', 'arret', 'intrant', 'travail', 'eau', 'courant'].map((k) => `gus_${k}`)];
  assert.deepEqual(need.filter((k) => !TEXTS[k]?.[0] || !TEXTS[k]?.[1]), []);
});
