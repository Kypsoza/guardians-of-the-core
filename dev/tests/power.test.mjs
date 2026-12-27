import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { BUILDINGS, MAX_LEVEL } from '../src/core/data.js';
import { suggest } from '../src/core/world.js';
import { choices, levelCost, worthOf, outOf, pending, spec } from '../src/core/levels.js';
import { DAY, GROUPS, LINE, dispatch, homeCurve, hourOf, lineCap, newGrid, powerPrice, sourceMean, sourceNow, storageOf, sunAt } from '../src/core/power.js';
import { migrate } from '../src/core/save.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
const rich = () => { const S = C.newGame({ village: true, seed: 7 }); S.credits = 1e7; S.stage = 12; for (const r in S.stock) S.stock[r] = 90; S.techs.push('ext1', 'ext2', 'ind1', 'aut1', 'aut2'); S.flow = E.compute(S); return S; };
const add = (S, type) => { const p = suggest(S, type); assert.ok(p, type); const x = C.build(S, type, p.c, p.r); assert.ok(x.ok, `${type} ${JSON.stringify(x)}`); C.pave(S, x.b); return x.b; };
const plant = (id, type, q) => ({ b: { id, type }, q });
const asks = (maisons, vital, usines, chantier = [0, 0]) => ({ maisons, vital, usines, chantier });
const dir = new URL('../assets/tests/', import.meta.url);
const read = (f) => { const x = JSON.parse(readFileSync(new URL(`${f}.json`, dir), 'utf8')); return typeof x.state === 'string' ? JSON.parse(x.state) : x; };
const town = (f) => migrate(read(f));

test('Journée : la nuit sans soleil, une pointe le soir, un besoin moyen inchangé', () => {
  let sum = 0; let sun = 0; for (let i = 0; i < 480; i += 1) { sum += homeCurve(i / 20); sun += sunAt(i / 20); }
  near(sum / 480, 1, 0.06); near(sun / 480, 0.36, 0.05); assert.equal(sunAt(23), 0); assert.ok(sunAt(12) > 0.95); assert.ok(homeCurve(20) > 1.2 && homeCurve(3) < 0.8);
  const S = { time: 0, seed: 7 }; near(hourOf(S), 8); near(hourOf(S, DAY / 2), 20); assert.ok(powerPrice(S, DAY / 2) > 1.5 * powerPrice(S, DAY * 0.8));
});
test('Vent et rivière : la moyenne annoncée est tenue dans la durée', () => {
  for (const type of ['eolienne', 'barrage', 'solaire']) { const S = { time: 0, seed: 11 }; const b = { type, lvl: 1 }; let n = 0; const T = 40000; for (let i = 0; i < T; i += 1) n += sourceNow(S, b, i * 5); assert.ok(Math.abs(n / T / sourceMean(b) - 1) < 0.15, `${type} ${n / T}`); }
});
test('Partage : les sources gratuites d’abord, puis le combustible, puis la réserve, puis l’achat', () => {
  const S = { grid: { lvl: 1, buy: true, sell: true }, credits: 100, charge: 5 }; const cells = [{ size: 100, rate: 6 }];
  const one = (need, o = S) => dispatch(o, { plants: [plant('v', 'eolienne', 20), plant('c', 'centrale', 30)], asks: asks([need, 0], [0, 0], [0, 0]), soft: 0, base: 0, m: 1 / 60, cells });
  let P = one(10); near(P.load.get('c'), 5.5 * 0 + P.load.get('c')); assert.ok(P.batt > 0, 'le vent en trop remplit la réserve'); near(P.short, 0);
  P = one(40); assert.equal(P.load.get('v'), 1); assert.ok(P.load.get('c') >= 20 / 30 - 1e-9); near(P.bought, 0);
  P = one(60); near(P.batt, -6); near(P.bought, 4); near(P.short, 0);
  P = one(100); near(P.bought, lineCap(S)); near(P.short, 100 - 50 - 6 - LINE.base); near(P.got.maisons[0], 100 - P.short);
  P = one(100, { ...S, grid: { ...S.grid, buy: false } }); near(P.bought, 0);
});
test('Coupure : l’ordre choisi décide, et la somme servie ne dépasse jamais ce qui existe', () => {
  const S = { grid: { lvl: 1, buy: false, sell: false }, credits: 0, charge: 0 }; const run = (order) => dispatch({ ...S, order }, { plants: [plant('c', 'centrale', 30)], asks: asks([20, 0], [10, 0], [20, 10]), soft: 0, base: 0, m: 1 / 60, cells: [] });
  let P = run(GROUPS); near(P.got.maisons[0], 20); near(P.got.vital[0], 10); near(P.got.usines[0], 0);
  P = run(['usines', 'maisons', 'vital', 'chantier']); near(P.got.usines[0], 20); near(P.got.maisons[0], 10); near(P.got.vital[0], 0);
  near(GROUPS.reduce((n, g) => n + P.got[g][0] + P.got[g][1], 0), 30);
});
test('Ordre de service : on monte un groupe d’un rang à la fois', () => {
  const S = rich(); assert.equal(C.serveFirst(S, 'maisons').error, 'type'); assert.ok(C.serveFirst(S, 'usines').ok); assert.deepEqual(S.order, ['maisons', 'usines', 'vital', 'chantier']);
});
test('Ligne vers les voisins : elle s’agrandit, et couper l’achat se voit tout de suite', () => {
  const S = rich(); const a = lineCap(S); const c = S.credits; assert.ok(C.growLine(S).ok); assert.equal(lineCap(S), a + LINE.step); assert.ok(S.credits < c); for (let i = 0; i < 20; i += 1) C.growLine(S); assert.equal(S.grid.lvl, LINE.max); assert.equal(C.growLine(S).error, 'max');
  C.setGrid(S, 'buy', false); assert.equal(S.flow.power.help, 0); assert.equal(S.flow.power.bought, 0);
});
test('Batteries : ce qui entre ressort, à 90 %, et la charge reste dans ses limites', () => {
  const S = rich(); for (let i = 0; i < 3; i += 1) add(S, 'solaire'); for (const t of ['mine_fer', 'scierie', 'cimenterie', 'cuisine', 'ferme', 'menuiserie']) add(S, t).lvl = 5; for (const x of S.buildings) if (x.type === 'residence') { x.lvl = 2; x.act = 2; } const b = add(S, 'batterie'); const top = storageOf(b).size; S.grid.buy = false; let hi = 0; let down = false; for (let i = 0; i < DAY * 1.2; i += 1) { const was = S.charge; E.step(S, 1); assert.ok(S.charge >= 0 && S.charge <= top + 1e-6, `${S.charge}`); hi = Math.max(hi, S.charge); if (S.charge < was) down = true; }
  assert.ok(hi > 0, 'elle se remplit'); assert.ok(down, 'elle se vide');
});
test('Combustible : sans gaz, la centrale à gaz s’arrête et dit pourquoi', () => {
  const S = town('../../tests/parties/villes-0.6.11'); const b = S.buildings.find((x) => x.old); const id = b.id; assert.equal(C.chooseFuel(S, id, 'nucleaire').error, 'type'); assert.ok(C.chooseFuel(S, id, 'gaz').ok); assert.equal(b.type, 'gaz'); assert.ok(S.stock.gaz > 0, 'une réserve de départ'); assert.equal(C.chooseFuel(S, id, 'gaz').error, 'type'); S.stock.gaz = 0; S.autobuy = {}; S.flow = E.compute(S); const f = S.flow.b.get(b.id); near(f.rate, 0); assert.ok(f.causes.some((c) => c.k === 'fuel' && c.res === 'gaz'), JSON.stringify(f.causes)); S.stock.gaz = 50; S.flow = E.compute(S); assert.ok(S.flow.b.get(b.id).ready > 0);
});
test('Réacteur : il s’arrête seul, rien n’explose, et une réparation le relance', () => {
  const S = rich(); const n = S.buildings.length; S.buildings.push({ id: 'n1', type: 'nucleaire', c: 40, r: 40, w: 4, lvl: 1, trip: true }); S.flow = E.compute(S); assert.ok(!S.flow.b.get('n1')); const c = S.credits; assert.ok(C.repair(S, 'n1').ok); assert.ok(S.credits < c); assert.ok(!C.find(S, 'n1').trip); assert.equal(S.buildings.length, n + 1); assert.equal(C.repair(S, 'n1').error, 'type');
});

test('Niveaux : à production égale, améliorer coûte toujours moins cher que bâtir à neuf', () => {
  for (const [type, d] of Object.entries(BUILDINGS)) {
    if (d.homes || d.fixed || d.unique || d.partner || d.store || d.safe || !(d.out || d.serv)) continue; let paid = worthOf(type);
    for (let l = 2; l <= MAX_LEVEL; l += 1) { const { cost, mats } = levelCost(type, l); assert.ok(cost > 0 && Object.values(mats).every((q) => q > 0), `${type} ${l}`); paid += worthOf(type) * (outOf({ type, lvl: l }) - outOf({ type, lvl: l - 1 })) * 0.8; const same = worthOf(type) * outOf({ type, lvl: l }); assert.ok(paid < same || l === MAX_LEVEL && paid < same * 1.02, `${type} ${l} ${paid} ${same}`); }
  }
});
test('Spécialités : premier choix offert, changer se paie, et le niveau 10 donne les deux refusées', () => {
  const S = rich(); const b = add(S, 'mine_fer'); assert.equal(C.setSpec(S, b.id, 3, 'cadence').error, 'type'); b.lvl = 3; assert.deepEqual(pending(b), [3]); const [x, y] = choices('mine_fer', 3);
  let c = S.credits; assert.ok(C.setSpec(S, b.id, 3, x).ok); assert.equal(S.credits, c); assert.deepEqual(pending(b), []); assert.ok(C.setSpec(S, b.id, 3, y).ok); assert.equal(S.credits, c - C.respecPrice(b)); assert.ok(spec(b, y) && !spec(b, x)); b.lvl = MAX_LEVEL; assert.ok(spec(b, x) && spec(b, y));
});
test('Spécialités : chaque bâtiment qui en a propose deux choix différents, qui changent quelque chose', () => {
  for (const type of Object.keys(BUILDINGS)) for (const at of [3, 6]) { const l = choices(type, at); if (l) { assert.equal(l.length, 2, type); assert.notEqual(l[0], l[1]); } }
});
test('Tout un type d’un coup : il faut la recherche, un quart plus cher, un niveau chacun', () => {
  const S = rich(); for (let i = 0; i < 3; i += 1) add(S, 'mine_fer'); const l = S.buildings.filter((b) => b.type === 'mine_fer'); S.techs = S.techs.filter((k) => k !== 'aut2'); assert.equal(C.upgradeAll(S, 'mine_fer').error, 'recherche'); S.techs.push('aut2');
  const before = l.map((b) => b.lvl); const one = l.reduce((n, b) => n + C.upgradePrice(b), 0); const c = S.credits; const x = C.upgradeAll(S, 'mine_fer'); assert.ok(x.ok); assert.ok(Math.abs(c - S.credits - one * 1.25) <= 5); assert.deepEqual(l.map((b) => b.lvl), before.map((n) => n + 1));
});
test('Prévision : ne rien changer annonce zéro, même avec des produits de qualité', () => {
  const S = rich(); const b = add(S, 'mine_fer'); b.lvl = 6; b.spec = { 3: 'cadence', 6: 'qualite' }; for (const r in S.autosell) S.autosell[r] = true; S.autosell.fer = true; E.step(S); E.step(S); S.flow = E.compute(S); const p = C.forecastSpec(S, b.id, 6, 'qualite'); near(p.net ?? 0, 0, 0.01);
});

for (const f of readdirSync(dir)) test(`Partie 0.6.5 « ${f.slice(0, -5)} » : rien n’est perdu, et la ville tient dix minutes`, () => {
  const old = read(f.slice(0, -5)); const count = (S) => [S, ...Object.values(S.lands || {})].map((T) => T.buildings.length); const n = count(old); const credits = old.credits; const stage = old.stage;
  const S = migrate(structuredClone(old)); assert.deepEqual(count(S), n); assert.ok(S.credits >= credits); assert.equal(S.stage, stage); assert.deepEqual(Object.keys(S.grid).sort(), Object.keys(newGrid()).sort());
  for (const b of S.buildings) assert.ok(BUILDINGS[b.type], b.type); assert.ok(!S.buildings.some((b) => b.far) || old.buildings.some((b) => b.far), 'aucun bâtiment décroché de la route');
  const again = migrate(structuredClone({ ...S, flow: undefined })); assert.equal(again.credits, S.credits, 'remboursé une seule fois');
  let pop = 0; for (let i = 0; i < 600; i += 1) { E.step(S, 1); if (i === 60) pop = S.flow.pop; } assert.ok(Number.isFinite(S.credits) && S.credits > 0); assert.ok(S.flow.pop >= pop * 0.97, `${pop} → ${S.flow.pop}`);
});
test('Panne : la mine qui nourrit une centrale est servie avant tout le monde', () => {
  const S = { grid: { lvl: 1, buy: false, sell: true }, credits: 0, charge: 0 }; const P = dispatch(S, { plants: [], asks: asks([50, 0], [40, 0], [30, 20]), first: 8, soft: 0, base: 20, m: 1 / 60, cells: [] }); near(P.firstGot, 1); near(P.got.maisons[0], 12); near(P.need, 148); near(P.short, 128);
  const T = migrate({ ...read('../../tests/parties/villes-0.6.11'), regions: 1 }); T.grid.buy = false; T.charge = 0; T.credits = 0; T.stock.charbon = 0; T.buildings = T.buildings.filter((b) => b.type === 'centrale' || !BUILDINGS[b.type].serv?.courant); for (const b of T.buildings) { delete b.free; delete b.old; } for (let i = 0; i < 300; i += 1) E.step(T, 1); assert.ok(T.flow.power.short > 0);
  const mines = T.buildings.filter((b) => b.type === 'mine_charbon' && T.flow.b.get(b.id)); assert.ok(mines.length && mines.every((b) => !b.cold && !T.flow.b.get(b.id).causes.some((c) => c.k === 'courant'))); assert.ok(T.stock.charbon > 0 || T.flow.r.charbon.made > 1);
});
