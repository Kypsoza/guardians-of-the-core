import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { BUILDINGS, N, STAGES, SITE } from '../src/core/data.js';
import { suggest, terrain, field, key, around, wideOf, tallOf, railError, railKinds, zoneOpen, ZONES } from '../src/core/world.js';
import { MAP_KEYS, mapOf, seedFor, threeBoons, BOONS, byThePort } from '../src/core/maps.js';
import { linesOf, editLine, settleLines, riders, lackOf, LINES, BACK } from '../src/core/transit.js';
import * as M from '../src/core/mayors.js';
import * as D from '../src/core/chiefs.js';
import { migrate } from '../src/core/save.js';
import { sumUp, verdictOf } from '../src/core/measure.js';

const rich = (seed = 7) => { const S = C.newGame({ village: true, seed }); S.relief = 1e9; S.credits = 1e7; S.pr = 1e5; S.stage = 8; S.prep = null; for (let z = 0; z < ZONES; z += 1) if (zoneOpen(S, z)) C.buyZone(S, z); for (const r of Object.keys(S.stock)) S.stock[r] = 5000; return S; };
const add = (S, type, c, r) => { const p = suggest(S, type, c, r); assert.ok(p, type); const x = C.build(S, type, p.c, p.r); assert.ok(x.ok, `${type} ${JSON.stringify(x)}`); C.pave(S, x.b); return x.b; };
const span = (S, a, b) => { // chemin le plus court, sans passer par le chantier
  const from = new Map(); const q = []; for (const [c, r] of around(a.c, a.r, wideOf(a), tallOf(a))) if (!railError(S, c, r)) { from.set(key(c, r), -1); q.push(key(c, r)); } const goal = new Set(around(b.c, b.r, wideOf(b), tallOf(b)).map(([c, r]) => key(c, r)));
  for (const k of q) { if (goal.has(k)) { const p = []; for (let x = k; x !== -1; x = from.get(x)) p.push([x % N, Math.floor(x / N)]); return p; } for (const n of [k + 1, k - 1, k + N, k - N]) if (!from.has(n) && !railError(S, n % N, Math.floor(n / N))) { from.set(n, k); q.push(n); } } return null;
};

test('Cartes : la graine dit la carte, chaque carte a sa personnalité, une ancienne partie reste en Provence', () => {
  assert.equal(mapOf(7), 'provence'); assert.equal(mapOf(undefined), 'provence'); for (const k of MAP_KEYS) assert.equal(mapOf(seedFor(k, 12345)), k);
  const count = (k, what) => terrain(seedFor(k, 7)).filter((x) => x === what).length; assert.ok(count('ile', 'eau') > count('provence', 'eau') * 1.5, 'île entourée d’eau'); assert.ok(count('montagne', 'roc') > 60, 'sommets');
  for (const k of MAP_KEYS) { const S = rich(seedFor(k, 7)); assert.equal(byThePort(S), k === 'ile'); for (const b of ['ferme', 'port', 'aeroport', 'gare', 'usine_d']) assert.ok(suggest(S, b), `${k} ${b}`); }
  const good = (k) => field(seedFor(k, 7), 'champ').reduce((n, x) => n + (x ? 1 : 0), 0); assert.ok(good('desert') < good('provence') && good('montagne') < good('provence'), 'champs plus rares');
});
test('Cartes : aucune ne manque d’une matière, même rare', () => {
  for (const k of MAP_KEYS) for (let i = 1; i <= 40; i += 1) { const n = {}; for (const x of terrain(seedFor(k, i * 7919 + 12))) n[x] = (n[x] || 0) + 1; for (const x of ['uranium', 'gaz', 'bauxite', 'lithium', 'niobium', 'tungstene', 'cuivre', 'charbon', 'sable', 'fer', 'pierre', 'foret', 'champ']) assert.ok(n[x] >= 24, `${k} ${i} ${x} ${n[x]}`); }
});
test('Avantage de départ : trois propositions différentes, une seule gardée', () => {
  for (let i = 0; i < 20; i += 1) assert.equal(new Set(threeBoons()).size, 3); const plain = C.newGame({ seed: 7 }); const gold = C.newGame({ seed: 7, boon: 'coffre' }); assert.equal(gold.credits - plain.credits, BOONS.coffre.cash);
});
test('Train : deux gares reliées, sur l’eau et sous la ville', () => {
  const S = rich(); const a = add(S, 'gare', 20, 24); assert.equal(lackOf(S, 'train'), 'gares'); const b = add(S, 'gare', 48, 48); assert.equal(lackOf(S, 'train'), 'voie');
  const p = span(S, a, b); assert.ok(p); const before = S.credits; const r = C.editLine(S, 'train', p); assert.ok(r.ok, JSON.stringify(r)); const kinds = railKinds(S); const deep = [...kinds.values()].filter((k) => k === 'pont' || k === 'tunnel').length;
  assert.ok(before - S.credits >= p.length * LINES.train.price && before - S.credits <= (p.length + deep * 2) * LINES.train.price); assert.ok(linesOf(S).some((l) => l.k === 'train' && l.on)); assert.equal(lackOf(S, 'train'), '');
  assert.equal(railError(S, SITE.c + 2, SITE.r + 2), 'chantier'); const c0 = S.credits; const n = S.rails.length; C.editLine(S, 'train', p, false); assert.equal(S.rails.length, 0); assert.equal(S.credits - c0, n * LINES.train.price * BACK); assert.ok(!linesOf(S).length);
});
test('Voie ferrée : pont sur l’eau, tunnel sous un bâtiment, passage à niveau sur une rue', () => {
  const S = rich(); const t = terrain(S.seed); const wet = [...t].findIndex((k, i) => k === 'eau' && !railError(S, i % N, Math.floor(i / N))); const b = S.buildings.find((x) => !BUILDINGS[x.type].fixed); const roads = new Set(S.roads); const road = S.roads.find((k) => !railError(S, k % N, Math.floor(k / N)));
  const K = railKinds(S, [wet]); assert.equal(K.get(wet), 'pont'); assert.equal(railKinds(S, [key(b.c, b.r)]).get(key(b.c, b.r)), 'tunnel'); assert.equal(railKinds(S, [road]).get(road), 'rue');
  const next = [road + 1, road - 1, road + N, road - N].find((k) => roads.has(k)); assert.equal(railKinds(S, [road, next]).get(road), 'tunnel', 'une rue suivie passe dessous');
});
test('Tram : seulement sur les rues, enlevé avec elles ; la ville servie est plus heureuse', () => {
  const S = rich(); const d = add(S, 'tramway'); const off = [...Array(N * N).keys()].find((k) => !S.roads.includes(k)); assert.equal(C.editLine(S, 'tram', [[off % N, Math.floor(off / N)]]).why, 'rue');
  const cells = S.roads.map((k) => [k % N, Math.floor(k / N)]); assert.ok(C.editLine(S, 'tram', cells).ok); assert.ok(linesOf(S).some((l) => l.on && l.stops.includes(d.id))); const { move: was = 0 } = S; for (let i = 0; i < 40; i += 1) E.step(S, 1); assert.ok((S.move || 0) > was, `${S.move}`);
  const k = S.trams.at(-1); const cut = C.editRoads(S, [[k % N, Math.floor(k / N)]], false); assert.ok(cut.ok, JSON.stringify(cut)); assert.ok(!S.trams.includes(k));
});
test('Bus : un dépôt suffit, sans rien tracer', () => { const S = rich(); assert.equal(lackOf(S, 'bus'), 'depot'); add(S, 'bus'); settleLines(S); assert.equal(lackOf(S, 'bus'), ''); assert.ok(riders(S, () => 5).bus > 0); });
test('Maires : la réponse dépend du caractère, le cadeau rapproche, l’accord demande de l’amitié', () => {
  const S = rich(); assert.ok(M.mayorsOn(S)); for (const k of M.MAYOR_KEYS) { const got = M.TONES.map((tone) => { const T = structuredClone({ ...S, flow: null, undo: null }); return M.talk(T, k, tone).n; }); assert.ok(new Set(got).size > 1, k); }
  const k = M.MAYOR_KEYS[1]; const n = M.relOf(S, k); const { r, q } = M.wish(S, k); S.stock[r] = q + 1; assert.ok(M.gift(S, k).ok); assert.ok(M.relOf(S, k) > n); assert.ok(M.gift(S, k).error, 'pas deux cadeaux de suite'); assert.ok(M.sign(S, k).error); M.box(S).rel[k] = 90; assert.ok(M.sign(S, k).ok); assert.ok(M.mayorPerks(S).length === 1);
});
test('Course d’Hector : gagner rapporte, perdre coûte la mise sans jamais ruiner', () => {
  for (const win of [true, false]) { const S = rich(); const R = { r: 'acier', q: 50, prize: 900, stake: 300, till: S.time + 100 }; M.box(S).race = R; assert.ok(M.accept(S, true).ok); if (win) S.made.acier = (S.made.acier || 0) + 60; else { S.time = S.mayors.race.end; S.credits = 100; } const c = S.credits; const ev = []; M.mayors(S, 1, () => 0.5, ev); const e = ev.find((x) => x.type === 'defi_fin'); assert.equal(e.won, win); assert.equal(S.credits, win ? c + 900 : 0); assert.equal(S.mayors.race, null); }
});
test('Directeurs : ils améliorent dans leur budget et ne construisent jamais', () => {
  const S = rich(); const k = D.CHIEF_KEYS[0]; assert.ok(C.hireChief(S, k).ok); assert.ok(C.setBudget(S, k, 400).ok); assert.ok(C.setBudget(S, k, 33).error); const n = S.buildings.length; const sum = () => D.team(S, k).reduce((a, b) => a + b.lvl, 0); if (!D.team(S, k).length) add(S, 'ferme'); const n2 = S.buildings.length; const l0 = sum();
  for (let i = 0; i < 900; i += 1) { for (const r of ['pierre', 'beton', 'bois', 'acier', 'planche']) S.stock[r] = 900; E.step(S, 1); } assert.ok(S.buildings.filter((b) => !BUILDINGS[b.type].homes).length <= Math.max(n, n2)); assert.ok(sum() > l0, 'au moins une amélioration');
});
test('Une partie d’avant la 0.6.9 continue : rien ne bouge, tout s’ouvre', () => {
  const S = rich(); for (const k of ['rails', 'trams', 'lines', 'mayors', 'chiefs', 'boon', 'move']) delete S[k]; const { flow, undo, ...raw } = S; const T = migrate(JSON.parse(JSON.stringify({ ...raw, stage: Math.min(8, STAGES.length) }))); assert.equal(T.buildings.length, S.buildings.length); assert.deepEqual(T.buildings.map((b) => [b.c, b.r]), S.buildings.map((b) => [b.c, b.r])); for (let i = 0; i < 30; i += 1) E.step(T, 1); assert.ok(T.credits > 0 && Number.isFinite(T.credits));
});
test('Mesure sur l’appareil : même jugement pour tous', () => {
  const s = sumUp([...Array(95).fill(16.7), ...Array(5).fill(60)]); assert.equal(s.images, 100); assert.equal(s.lentes, 5); assert.equal(s.pire, 60); assert.equal(sumUp([]), null);
  assert.equal(verdictOf(sumUp(Array(100).fill(16.7))), 'fluide'); assert.equal(verdictOf(sumUp(Array(100).fill(30))), 'correct'); assert.equal(verdictOf(sumUp(Array(100).fill(80))), 'lent'); assert.equal(verdictOf(null), 'lent');
});
