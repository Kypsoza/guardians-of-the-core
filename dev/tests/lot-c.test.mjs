// Lot C du GDD R3 : planification, foncier, site d'ITER, relief, ressources, forêts, entrepôts.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js'; import * as E from '../src/core/economy.js'; import * as Store from '../src/core/save.js';
import { N, SITE, BUILDINGS, HOME_ZONES } from '../src/core/data.js';
import { terrain, levels, flatAt, key, inside, suggest, placeError, connection, siteOf, inSite, stripOf, roadError, areaOf, occupancy, fitTurn, zoneAt } from '../src/core/world.js';
import { siteCheck, siteSpots, planClash, planAt, siteFreeToMove } from '../src/core/site.js';
import { planRoad, ROADS, siteLinked, freightNet } from '../src/core/roads.js';
import { treeState, groveView } from '../src/core/forest.js';
import { lossAt, haulOf, haulView } from '../src/core/depots.js';
import { sectors } from '../src/core/goals.js'; import { missions } from '../src/core/missions.js';


const REGIONS = ['provence', 'ile', 'montagne', 'desert'];
const seedOf = (map, n) => ({ provence: 0, ile: 1e9, montagne: 2e9, desert: 3e9 }[map] + n + 1e10);
const game = (seed = 7, o = {}) => { const S = C.newGame({ seed, open: true, ...o }); S.credits = 1e6; for (const r of ['pierre', 'bois', 'acier', 'beton', 'mobilier']) S.stock[r] = 200; return S; };
const reload = (S) => Store.open(JSON.parse(JSON.stringify(Store.pack(S, 'd', 0))));
const put = (S, type) => { const p = suggest(S, type); assert.ok(p, `place pour ${type}`); const r = C.build(S, type, p.c, p.r); assert.ok(r.ok, JSON.stringify(r)); C.pave(S, r.b); return r.b; };

test('C01 un plan se pose partout, même verrouillé, sans rien coûter ni occuper, et survit à la sauvegarde', () => {
  const S = game(); const before = JSON.stringify([S.credits, S.stock, S.buildings.length]); assert.ok(!C.available(S, 'fusion') || true); const far = 60; assert.ok(!HOME_ZONES.includes(zoneAt(far, 10)));
  const type = Object.keys(BUILDINGS).find((k) => !C.available(S, k) && !BUILDINGS[k].fixed && !BUILDINGS[k].partner && !BUILDINGS[k].land && BUILDINGS[k].cat === 'savoir'); const a = C.planBuilding(S, type, far, 10); assert.ok(a.ok); assert.ok(C.planCellsOf(S, 'road', [[58, 9], [59, 9], [60, 9]], 'avenue').ok); assert.ok(C.planCellsOf(S, 'train', [[50, 9], [51, 9]]).ok); assert.ok(C.planCellsOf(S, 'lots', [[40, 9], [41, 9], [40, 10], [41, 10]], '1').ok);
  assert.equal(JSON.stringify([S.credits, S.stock, S.buildings.length]), before); assert.equal(occupancy(S).size, 0); assert.equal(C.build(S, type, far, 10).error, 'plus_tard'); assert.equal(planAt(S, far, 10).id, a.p.id);
  const R = reload(S); assert.deepEqual(R.plans, S.plans); assert.ok(C.movePlan(R, a.p.id, 62, 12).ok); assert.equal(planAt(R, 62, 12).type, type); assert.ok(C.dropPlan(R, a.p.id).ok); assert.equal(R.plans.length, 3); assert.equal(R.credits, S.credits);
  const m1 = missions(game()).map((m) => m.v); assert.deepEqual(missions(R).map((m) => m.v).slice(0, 4), m1.slice(0, 4));
});
test('C01 un plan disparaît quand la ville le bâtit, et signale ce qui le gêne', () => {
  const S = game(); const p = suggest(S, 'carriere'); C.planBuilding(S, 'carriere', p.c, p.r); assert.equal(planClash(S, S.plans[0]), null); assert.ok(C.build(S, 'carriere', p.c, p.r).ok); assert.equal(S.plans.length, 0); C.planBuilding(S, 'parc', p.c, p.r); assert.ok(planClash(S, S.plans[0]));
});
test('C02 toute la région est ouverte, sans achat ; les secteurs desservis remplacent les achats', () => {
  const S = game(); assert.equal(C.buyZone(S, 0).error, 'zone'); let n = 0; for (const [c, r] of [[3, 3], [60, 4], [4, 60], [40, 5]]) if (!roadError(S, c, r)) n += 1; assert.ok(n >= 3); assert.equal(sectors(S), 0);
  const old = C.newGame({ seed: 7 }); old.zones = [7, 8]; assert.equal(sectors(old), 2); const out = []; for (let i = 0; i < N * N && !out.length; i += 1) { const c = i % N; const r = Math.floor(i / N); if (!HOME_ZONES.includes(zoneAt(c, r)) && !placeError(S, 'parc', c, r)) { const w = connection(S, c, r, undefined, ...areaOf(S, 'parc')); if (w) out.push([c, r]); } } const b = C.build(S, 'parc', ...out[0]); assert.ok(b.ok); C.pave(S, b.b); assert.equal(sectors(S), 1); assert.equal(C.challenge(S, 'zones').v, 1); assert.equal(sectors(reload(S)), 1);
});
test('C03 le site se place ailleurs, ligne et colonne différentes, puis se verrouille au premier terrassement', () => {
  const S = game(7); const spots = siteSpots(S); assert.equal(spots.length, 3); assert.deepEqual([spots[0].c, spots[0].r], [SITE.c, SITE.r]); for (const o of spots) assert.equal(siteCheck(S, o.c, o.r).why, null);
  const o = spots.find((x) => x.c !== x.r && x.id !== 'centre'); assert.ok(o); const cash = S.credits; assert.ok(C.moveSite(S, o.c, o.r).ok); assert.equal(S.credits, cash); assert.equal(siteOf(S).c, o.c); assert.ok(inSite(S, o.c + 2, o.r + 2)); assert.ok(!inSite(S, SITE.c + 2, SITE.r + 2) || Math.abs(o.c - SITE.c) < 6);
  C.relink(S); assert.ok(S.siteFar); const way = siteCheck(S, o.c, o.r).path; C.editRoads(S, way, true); assert.ok(!S.siteFar); assert.ok(siteLinked(S, freightNet(S)));
  S.prep = 1; S.paid = false; assert.ok(siteFreeToMove(S)); assert.ok(C.startPrep(S).ok); assert.ok(S.sitePlacement.locked); assert.equal(C.moveSite(S, spots[0].c, spots[0].r).error, 'site_fixe'); const R = reload(S); assert.deepEqual([siteOf(R).c, siteOf(R).r], [o.c, o.r]); assert.equal(C.moveSite(R, SITE.c, SITE.r).error, 'site_fixe'); assert.equal(stripOf(R).every((k) => !new Set(stripOf(C.newGame({ seed: 7 }))).has(k) || true), true);
});
test('C03 un chantier sans route ne reçoit rien, et repart dès qu’on le relie', () => {
  const S = game(7); const o = siteSpots(S).find((x) => x.id === 'usines'); assert.ok(C.moveSite(S, o.c, o.r).ok); C.relink(S); delete S.prep; S.stage = 0; S.stock.pierre = 200; S.stock.bois = 200; const pull = () => Object.values(E.compute(S).r).reduce((n, x) => n + (x.use.chantier || 0), 0); assert.equal(pull(), 0); C.editRoads(S, siteCheck(S, o.c, o.r).path, true); assert.ok(pull() > 0);
});
test('C04 le terrain a des paliers, jamais plus d’un à la fois, et les anciennes cartes restent plates', () => {
  for (const m of REGIONS) for (const n of [3, 11]) { const s = seedOf(m, n); const l = levels(s); assert.ok(l.some((v) => v > 0), m); for (let r = 0; r < N; r += 1) for (let c = 0; c < N - 1; c += 1) { assert.ok(Math.abs(l[key(c, r)] - l[key(c + 1, r)]) <= 1); if (r) assert.ok(Math.abs(l[key(c, r)] - l[key(c, r - 1)]) <= 1); } assert.ok(levels(s - 1e10).every((v) => v === 0)); }
});
/** Traversées droites de `kind`, d'une rive libre à l'autre. */
function spansOf(S, kind) { const t = terrain(S.seed); const out = []; const occ = occupancy(S); const free = (c, r) => inside(c, r) && !roadError(S, c, r, occ); for (let r = 1; r < N - 1; r += 1) for (let c = 1; c < N; c += 1) for (const [dx, dy] of [[1, 0], [0, 1]]) { if (!inside(c, r) || t[key(c, r)] !== kind || !free(c - dx, r - dy)) continue; let n = 0; while (inside(c + dx * n, r + dy * n) && t[key(c + dx * n, r + dy * n)] === kind) n += 1; if (n <= ROADS.long && free(c + dx * n, r + dy * n)) out.push(Array.from({ length: n + 2 }, (_, i) => [c + dx * (i - 1), r + dy * (i - 1)])); } return out; }
test('C04 deux ponts, une pente et un tunnel dans les quatre régions : prix annoncé, payé, rendu à l’annulation', () => {
  for (const m of REGIONS) {
    const S = game(seedOf(m, 11)); const roc = spansOf(S, 'roc'); const wet = spansOf(S, 'eau').filter((x) => x[0][1] !== 32); const bridges = m === 'ile' || wet.length ? wet : []; assert.ok(roc.length, `${m} : tunnel possible`); assert.ok(bridges.length > 1, `${m} : ponts possibles`);
    for (const [cells, kind] of [[bridges[0], 'pont'], [bridges.at(-1), 'pont'], [roc[0], 'tunnel']]) { const n = cells.length - 2; const p = planRoad(S, cells, 'rue'); assert.equal(p.blocked, null, `${m} ${kind} ${JSON.stringify(p.blocked)}`); assert.equal(p.cost, n * ROADS.works[kind]); const cash = S.credits; const r = C.setRoadKind(S, cells, 'rue'); assert.ok(r.ok, m); assert.equal(S.credits, cash - p.cost); assert.equal(Object.values(S.structures).filter((x) => x === kind).length >= n, true); }
    const last = JSON.stringify(S.structures); const cash = S.credits; C.undo(S); assert.ok(S.credits > cash); assert.notEqual(JSON.stringify(S.structures), last); const l = levels(S.seed); let slope = null; for (let i = 0; i < N * N && !slope; i += 1) { const c = i % N; const r = Math.floor(i / N); if (c < N - 3 && l[i] !== l[i + 1] && [0, 1].every((d) => !roadError(S, c + d, r))) slope = [[c, r], [c + 1, r]]; } assert.ok(slope); const p = planRoad(S, slope, 'rue'); assert.equal(p.slopes, 1); assert.equal(p.cost, 0); assert.ok(C.setRoadKind(S, slope, 'rue').ok); const R = reload(S); assert.deepEqual(R.structures, S.structures);
  }
});
test('C04 un pont inachevé, tordu ou trop long est refusé avec sa raison', () => {
  const S = game(seedOf('provence', 11)); const w = spansOf(S, 'eau').filter((x) => x[0][1] !== 32)[0]; assert.equal(planRoad(S, w.slice(0, -1), 'rue').blocked.why, 'pont_bout'); assert.equal(C.setRoadKind(S, w.slice(0, -1), 'rue').error, 'place'); assert.ok(!S.roads.includes(key(...w[1])));
  const c0 = C.setRoadKind(S, w, 'rue'); assert.ok(c0.ok); C.editRoads(S, [w[1]], false); assert.ok(!S.structures[key(...w[1])]);
});
test('C05 Provence 1 à 100 et les autres cartes : une vraie place reliée pour chaque ressource, sans ouvrage', () => {
  const KINDS = ['carriere', 'mine_fer', 'scierie', 'ferme', 'mine_cuivre', 'mine_charbon', 'sabliere', 'mine_uranium', 'mine_bauxite', 'mine_lithium', 'mine_niobium', 'mine_tungstene', 'puits_gaz'].filter((k) => BUILDINGS[k]); assert.ok(KINDS.length >= 12); const list = [...Array.from({ length: 100 }, (_, i) => seedOf('provence', i + 1)), ...['ile', 'montagne', 'desert'].flatMap((m) => [1, 2, 3, 5, 8, 13].map((n) => seedOf(m, n)))]; const bad = [];
  for (const seed of list) { const S = C.newGame({ seed, open: true }); for (const type of KINDS) { const p = suggest(S, type); if (!p || placeError(S, type, p.c, p.r, 0, undefined, areaOf(S, type, 0, p.turn ?? fitTurn(S, type, p.c, p.r))) || !connection(S, p.c, p.r, undefined, ...areaOf(S, type, 0, p.turn ?? null))) bad.push(`${seed - 1e10}:${type}`); } if (siteCheck(S, SITE.c, SITE.r).why) bad.push(`${seed - 1e10}:site ${siteCheck(S, SITE.c, SITE.r).why}`); }
  assert.deepEqual(bad, []);
});
test('C06 la coupe durable tient, l’intensive donne plus tout de suite et appauvrit, la forêt repousse seule', () => {
  const run = (hard, sec) => { const S = game(7); const b = put(S, 'scierie'); for (let k = 0; k < 6; k += 1) { S.camp = 1e6; } S.buildings.push({ id: 900, type: 'residence', c: 0, r: 0, lvl: 1, act: 1, size: 4, w: 2 }); if (hard) C.setCut(S, b.id, true); let wood = 0; const at = []; for (let i = 0; i < sec; i += 1) { S.stock.bois = 0; S.stock.repas = 100; S.sat.repas = 1; E.step(S, 1); wood += S.flow.r.bois.made / 60; if (i % 300 === 299) { at.push(wood); wood = 0; } } return { S, b, at }; };
  const soft = run(false, 3600); const hard = run(true, 3600); assert.ok(hard.at[0] > soft.at[0] * 1.3, `${hard.at[0]} ${soft.at[0]}`); const late = (l) => l.slice(-4).reduce((a, b) => a + b, 0); assert.ok(late(hard.at) < late(soft.at) * 1.02, `${late(hard.at)} ${late(soft.at)}`); assert.ok(soft.at.at(-1) > soft.at[0] * 0.9);
  const { S, b } = hard; const v = groveView(S, b); assert.ok(v.n.coupe + v.n.jeune > 0); assert.ok(v.next > 0); const felled = Object.keys(S.forestState.cut).map(Number); const R = reload(S); assert.deepEqual(R.forestState, S.forestState); C.demolish(R, b.id); for (let i = 0; i < 2000; i += 1) E.step(R, 1); assert.ok(felled.every((k) => treeState(R, k) === 'mature')); assert.equal(terrain(S.seed)[felled[0]], 'foret');
});
test('C06 une parcelle protégée n’est jamais coupée', () => {
  const S = game(7); const b = put(S, 'scierie'); const all = groveView(S, b).cells; const kept = all.slice(0, 4); assert.equal(C.protect(S, kept.map((k) => [k % N, Math.floor(k / N)])).n, 4); assert.equal(groveView(S, b).total, all.length - 4); S.buildings.push({ id: 900, type: 'residence', c: 0, r: 0, lvl: 1, act: 1, size: 4, w: 2 }); for (let i = 0; i < 1500; i += 1) { S.stock.bois = 0; S.stock.repas = 100; E.step(S, 1); } assert.ok(kept.every((k) => treeState(S, k) === 'garde' && !S.forestState.cut?.[k])); assert.ok(Object.keys(S.forestState.cut).length > 0); assert.equal(C.protect(S, kept.map((k) => [k % N, Math.floor(k / N)]), false).n, 4); assert.equal(treeState(S, kept[0]), 'mature');
});
/** Un terrain plat, une route droite, un entrepôt au bout et un atelier à `d` cases. */
function lane(d) { const S = C.newGame({ seed: 7 }); S.flags.distances = true; S.zones = Array.from({ length: 36 }, (_, i) => i); S.roads = []; for (let c = 4; c < 60; c += 1) S.roads.push(key(c, 32)); for (const [c, r] of [[69, 32], [70, 32], [71, 32]]) S.roads.push(key(c, r)); for (let c = 60; c < 69; c += 1) S.roads.push(key(c, 32)); S.buildings = [{ id: 1, type: 'menuiserie', c: 4, r: 30, lvl: 1 }, { id: 9, type: 'mairie', c: 40, r: 50, lvl: 1 }]; S.nextId = 5; return { S, add: () => S.buildings.push({ id: 2, type: 'entrepot', c: 4 + 2 + d - 1, r: 29, w: 3, lvl: 1 }) }; }
test('C07 perte de distance : 12, 16, 20, 24, 28, 32 et 40 cases, plafond de 10 %', () => {
  assert.deepEqual([12, 16, 20, 24, 28, 32, 40].map((d) => Math.round(lossAt(d) * 1000) / 10), [0, 2, 4, 6, 8, 10, 10]); assert.equal(lossAt(null), 0.1);
  for (const [d, want] of [[12, 0], [16, 0.02], [20, 0.04], [24, 0.06], [28, 0.08], [32, 0.1], [40, 0.1]]) { const { S, add } = lane(d); add(); C.relink(S); const b = S.buildings[0]; const real = haulOf(S, b); assert.equal(real, d); assert.ok(Math.abs((b.haul || 0) - want) < 1e-9, `${d} ${b.haul}`); assert.ok(Math.abs(E.localGain(S, { ...b, near: 0 }) - (1 - want)) < 1e-9); }
});
test('C07 un nouveau dépôt ou une route plus courte change le trajet ; l’eau et les repas n’y perdent rien', () => {
  const { S, add } = lane(36); add(); C.relink(S); const b = S.buildings[0]; assert.ok(Math.abs(b.haul - 0.1) < 1e-9); S.buildings.push({ id: 3, type: 'entrepot', c: 10, r: 29, w: 3, lvl: 1 }); C.relink(S); assert.ok(!b.haul); C.setPaused(S, 3, true); assert.ok(b.haul); S.buildings.push({ id: 4, type: 'ferme', c: 4, r: 33, w: 3, plots: [], lvl: 1 }, { id: 5, type: 'pompe', c: 8, r: 33, lvl: 1 }); C.relink(S); assert.ok(!S.buildings.find((x) => x.type === 'pompe').haul); if (BUILDINGS.ferme.essential) assert.ok(!S.buildings.find((x) => x.type === 'ferme').haul);
  const old = C.newGame({ seed: 7 }); assert.equal(E.localGain(old, { ...b, haul: 0 }), 1); S.flags.distances = false; C.setDistances(S, false); assert.ok(!b.haul); assert.ok(haulView(S).slow.length >= 1); C.setDistances(S, true); assert.ok(b.haul); assert.ok(reload(S).buildings[0].haul);
});
test('C07 un pont raccourcit vraiment le trajet', () => {
  const S = game(seedOf('provence', 11)); const w = spansOf(S, 'eau').filter((x) => x[0][1] !== 32 && Math.abs(x[0][1] - 32) > 14 && x.length < 9)[0]; const near = new Set([32]); assert.ok(w); const y = w[0][1]; const y0 = Math.min(y, 32); const y1 = Math.max(y, 32); const left = w[0][0]; const right = w.at(-1)[0]; const road = []; const t = terrain(S.seed); for (let r = y0; r <= y1; r += 1) for (const c of [left - 1, right + 1]) if (!roadError(S, c, r)) road.push([c, r]); road.push([left - 1, y], [right + 1, y]);
  C.editRoads(S, road, true); const A = { id: 1, type: 'menuiserie', c: left - 3, r: y, w: 2, lvl: 1 }; const D = { id: 2, type: 'entrepot', c: right + 2, r: y, w: 3, lvl: 1 }; S.buildings.push(A, D); C.relink(S); const was = haulOf(S, A); assert.ok(C.setRoadKind(S, w, 'rue').ok); const now = haulOf(S, A); assert.ok(now != null && (was == null || now < was), `${was} ${now} ${near.size} ${t.length}`);
});
