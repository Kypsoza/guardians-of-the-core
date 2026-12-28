// Lot B du GDD R3 : rue, avenue et rue piétonne, toujours sur une seule case.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import * as R from '../src/core/roads.js';
import { pack, open } from '../src/core/save.js';
import { N, SITE } from '../src/core/data.js';
import { key, network, linked, wideOf, tallOf, occupancy, terrain } from '../src/core/world.js';
import { linesOf, riders } from '../src/core/transit.js';

const env = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')); const city = () => open(env('../reference/sauvegardes/3-anneau.json'));
const cell = (k) => [k % N, Math.floor(k / N)]; const again = (S) => { const T = open(JSON.parse(JSON.stringify(pack(S, 'x')))); C.relink(T); return T; };
const row = (S, r, a, b) => { const l = []; for (let c = a; c <= b; c += 1) l.push([c, r]); return l; };
const bare = () => { const S = C.newGame({ village: true, seed: 7 }); S.credits = 5000; return S; };
/** Une rue libre de douze cases au sud du village. */
const twelve = (S) => { const l = row(S, 0, 0, 11); for (let r = 40; r < 47; r += 1) for (let c = 25; c < 34; c += 1) { const x = l.map((_, i) => [c + i, r]); if (R.planRoad(S, x, 'rue').fresh.length === 12) return x; } throw new Error('pas de place'); };

test('B01 : trois voies d’une case, exceptions gardées, effacées et rétablies', () => {
  const S = bare(); const l = twelve(S); C.setRoadKind(S, l, 'rue'); const n = S.roads.length; assert.deepEqual(S.roadKinds, {});
  C.setRoadKind(S, l.slice(0, 3), 'avenue'); C.setRoadKind(S, l.slice(3, 5), 'pedestrian'); assert.equal(S.roads.length, n); assert.equal(Object.keys(S.roadKinds).length, 5); assert.equal(R.roadKind(S, key(...l[0])), 'avenue'); assert.equal(R.roadKind(S, key(...l[4])), 'pedestrian'); assert.equal(R.roadKind(S, key(...l[7])), 'rue');
  assert.deepEqual(again(S).roadKinds, S.roadKinds); C.editRoads(S, [l[0]], false); assert.equal(S.roadKinds[key(...l[0])], undefined); C.undo(S); assert.equal(R.roadKind(S, key(...l[0])), 'avenue');
});
test('B02 : une rue bordée des deux côtés devient avenue sans déplacer une seule entrée', () => {
  const S = city(); C.relink(S); S.flow = E.compute(S); S.flow = E.compute(S); const net = network(S.roads); const doors = () => S.buildings.map((b) => [b.id, b.c, b.r, wideOf(b), tallOf(b), b.lvl, b.size || 0, b.act || 0, !!b.far, b.fret || 0]); const before = doors(); const roads = [...S.roads]; const occ = [...occupancy(S)]; const pop = E.compute(S).pop; const jobs = E.compute(S).jobs; const time = S.time;
  const rich = S.credits; const r = C.setRoadKind(S, S.roads.map(cell), 'avenue'); assert.ok(r.ok); assert.equal(r.n, roads.length); assert.equal(S.credits, rich - 20 * roads.length); assert.deepEqual(S.roads, roads); assert.deepEqual(doors(), before); assert.deepEqual([...occupancy(S)], occ); assert.equal(E.compute(S).pop, pop); assert.deepEqual(E.compute(S).jobs, jobs); assert.equal(S.time, time); assert.equal(network(S.roads).size, net.size);
});
test('B03 : le toucher prend le tronçon entre deux carrefours', () => {
  const S = bare(); const l = twelve(S); S.roads = [...S.roads]; const [c, r] = l[0]; const T = { ...S, roads: l.map(([x, y]) => key(x, y)) }; assert.equal(R.segmentAt(T, key(...l[5])).cells.length, 12); // impasse des deux côtés
  T.roads = [...T.roads, key(c + 6, r + 1), key(c + 6, r + 2)]; assert.equal(R.segmentAt(T, key(c + 2, r)).cells.length, 6); assert.deepEqual(R.segmentAt(T, key(c + 6, r)), { cells: [key(c + 6, r)], cross: true }); assert.equal(R.segmentAt(T, key(c + 6, r + 2)).cells.length, 2);
  const turn = { ...S, roads: [key(c, r), key(c + 1, r), key(c + 2, r), key(c + 2, r + 1), key(c + 2, r + 2)] }; assert.equal(R.segmentAt(turn, key(c, r)).cells.length, 5); // virage
  const loop = { ...S, roads: [key(c, r), key(c + 1, r), key(c + 2, r), key(c + 2, r + 1), key(c + 2, r + 2), key(c + 1, r + 2), key(c, r + 2), key(c, r + 1)] }; assert.equal(R.segmentAt(loop, key(c, r)).loop, true);
  const edge = { ...S, roads: row(S, 0, N - 4, N - 1).map(([x, y]) => key(x, y)) }; assert.equal(R.segmentAt(edge, key(N - 1, 0)).cells.length, 4); assert.deepEqual(R.segmentAt(edge, key(3, 3)).cells, []);
});
test('B04 : douze cases dont trois avenues coûtent 180, une seule fois, et tout se rend', () => {
  const S = bare(); const l = twelve(S); C.setRoadKind(S, l, 'rue'); C.setRoadKind(S, l.slice(0, 3), 'avenue'); const kinds = S.roadKinds; const cr = S.credits; const p = R.planRoad(S, [...l, ...l, ...l.slice(2, 6)], 'avenue'); assert.equal(p.cost, 180); assert.equal(p.cells.length, 9);
  S.credits = 179; assert.equal(C.setRoadKind(S, l, 'avenue').error, 'credits'); assert.equal(S.credits, 179); assert.equal(S.roadKinds, kinds); S.credits = cr;
  assert.equal(C.setRoadKind(S, [...l, ...l], 'avenue').cost, 180); assert.equal(S.credits, cr - 180); const r = C.setRoadKind(S, l, 'avenue'); assert.equal(r.n, 0); assert.equal(S.credits, cr - 180);
  C.undo(S); assert.equal(S.credits, cr); assert.deepEqual(S.roadKinds, kinds); assert.ok(C.undo(S).error); assert.equal(S.credits, cr);
  C.setRoadKind(S, l, 'avenue'); C.setRoadKind(S, l, 'rue'); assert.deepEqual(S.roadKinds, {}); assert.equal(S.credits, cr - 180, 'le retour en rue ne rapporte rien');
});
test('B04 : une avenue neuve se trace sur des cases libres et l’annulation enlève tout', () => { const S = bare(); const l = twelve(S); const n = S.roads.length; const r = C.setRoadKind(S, l, 'avenue'); assert.equal(r.fresh, 12); assert.equal(r.cost, 240); C.undo(S); assert.equal(S.roads.length, n); assert.equal(S.credits, 5000); });
test('B05 : ponts, passages à niveau, trams et arrêts restent en service', () => {
  const S = city(); S.credits = 1e6; S.stage = Math.max(S.stage, 6); const rails = [...S.rails]; const trams = [...S.trams]; const lines = JSON.stringify(linesOf(S)); const water = S.roads.filter((k) => terrain(S.seed)[k] === 'eau'); assert.ok(water.length >= 5, 'la route du pont passe sur l’eau');
  assert.ok(C.setRoadKind(S, S.roads.map(cell), 'avenue').ok); assert.deepEqual(S.rails, rails); assert.deepEqual(S.trams, trams); assert.equal(JSON.stringify(linesOf(S)), lines); for (const k of water) assert.equal(R.roadKind(S, k), 'avenue'); const T = again(S); assert.deepEqual(T.roadKinds, S.roadKinds); assert.equal(JSON.stringify(linesOf(T)), lines); assert.equal(C.editRoads(S, [cell(water[0])], false).error, 'place', 'un ouvrage protégé reste indestructible');
});
test('B06 : une rue piétonne ne coupe jamais une usine, le pont ou le train', () => {
  const S = city(); const pont = key(SITE.c + 8, SITE.r - 1); assert.equal(C.setRoadKind(S, [cell(pont)], 'pedestrian').why, 'pieton_pont'); const works = S.buildings.filter((b) => R.heavy(b) && !b.far); const kinds = S.roadKinds;
  const doors = S.roads.filter((k) => works.some((b) => linked(new Set([k]), b.c, b.r, wideOf(b), tallOf(b)))); const x = C.setRoadKind(S, doors.filter((k) => R.planRoad(S, [cell(k)], 'pedestrian').blocked?.why !== 'pieton_pont').map(cell), 'pedestrian'); assert.equal(x.why, 'pieton_acces'); assert.ok(x.cells.length && x.ids.length); assert.equal(S.roadKinds, kinds);
  let n = 0; for (const k of S.roads) if (!R.planRoad(S, [cell(k)], 'pedestrian').blocked) { C.setRoadKind(S, [cell(k)], 'pedestrian'); n += 1; } assert.ok(n > 5); for (const b of works) assert.ok(!b.far, b.type); // les commerces et les maisons gardent leur entrée
  assert.ok(S.buildings.filter((b) => !R.heavy(b)).every((b) => !b.far)); const walk = [...R.freightNet(S)].some((k) => R.roadKind(S, k) === 'pedestrian'); assert.equal(walk, false);
});
test('B08 : le bus des avenues roule seul, sans horaire et sans compter personne deux fois', () => {
  const S = city(); S.rails = []; S.trams = []; S.buildings = S.buildings.filter((b) => b.type !== 'bus'); C.relink(S); S.credits = 1e6; const none = riders(S, E.liveIn); assert.equal(none.street, 0); C.setRoadKind(S, S.roads.map(cell), 'avenue'); const a = riders(S, E.liveIn); assert.ok(a.street > 0); assert.ok(a.moved <= a.pop + 1e-9); assert.equal(a.moved, a.train + a.tram + a.bus);
  const few = city(); few.credits = 1e6; C.setRoadKind(few, [cell(few.roads[0])], 'avenue'); assert.equal(R.avenueBus(few, E.liveIn).on, false);
});
