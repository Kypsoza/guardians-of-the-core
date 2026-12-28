// Lot D du GDD R3 : professions, hauteur, commerces, emploi, identité, filières, confort, vie locale.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as C from '../src/core/commands.js'; import * as E from '../src/core/economy.js'; import * as Store from '../src/core/save.js'; import * as Civ from '../src/core/civil.js'; import * as D from '../src/core/dense.js';
import { BUILDINGS, N, RES } from '../src/core/data.js'; import { CIVIL, CIVIL_RES, WISHES, WISH_KEYS } from '../src/core/goods.js'; import { MORE23 } from '../src/core/texts23.js';
import { hoodsOf, hoodAt, helpFolk, insteadOf, FOLK, FOLK_NEXT } from '../src/core/gaps.js'; import { chainOf } from '../src/core/goals.js'; import * as Town from '../src/core/town.js'; import { edition } from '../src/core/politics.js'; import { depanneOf, box } from '../src/core/mayors.js'; import { nextSpend } from '../src/core/chiefs.js';

const env = (n) => JSON.parse(fs.readFileSync(new URL(`./parties/${n}.json`, import.meta.url)));
const city = () => { const S = Store.open(env('088-directeur')); S.speed = 1; S.flow = E.compute(S); C.relink(S); return S; };
const reload = (S) => Store.open(JSON.parse(JSON.stringify(Store.pack(S, 'd', 0))));
const run = (S, s, dt = 1) => { const ev = []; for (let i = 0; i < s; i += dt) ev.push(...(E.step(S, dt) || [])); return ev; };
const jobs = (S) => Object.fromEntries(S.buildings.filter((b) => b.type === 'residence').map((b) => [b.id, b.lvl]));
const biggest = (S) => hoodsOf(S).sort((a, b) => b.cells.size - a.cells.size)[0];
/** Quatre maisons mûres côte à côte, seules dans leur ville. */
function four(shape = [[0, 0], [2, 0], [0, 2], [2, 2]], act = 1) {
  const S = C.newGame({ seed: 7, open: true }); delete S.prep; S.stage = 3; S.credits = 1e5; const lots = []; let id = 500; const c0 = 20; const r0 = 40; for (const [x, y] of shape) { S.buildings.push({ id: id++, type: 'residence', c: c0 + x, r: r0 + y, lvl: act, act, size: 4 }); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) lots.push((r0 + y + b) * N + c0 + x + a); } S.lots = lots; S.occ = 1; if (act > 1) S.kinds = Object.fromEntries(lots.map((k) => [k, act])); S.flow = E.compute(S); return S;
}

test('D01 la densité, la rénovation et le confort ne changent jamais un métier', () => {
  const S = city(); const h = biggest(S); assert.ok(C.setHeight(S, h.at, 'libre').ok); for (const id of ['ensembles', 'pain']) { S.stock[id] = 200; assert.ok(C.follow(S, h.at, id).ok); } const was = jobs(S); run(S, 900); for (const [id, l] of Object.entries(jobs(S))) if (was[id]) assert.equal(l, was[id], `maison ${id}`);
  for (const act of [1, 2, 3, 4]) { const T = four(undefined, act); D.startRise(T, D.nextRise(T)); T.rise.fund = T.rise.need; D.rise(T, 1, () => {}); const b = T.buildings.find((x) => x.size === 5); assert.equal(b.act, act); assert.equal(b.lvl, act); } assert.deepEqual([1, 2, 3, 4].map((k) => Town.kindOpen(S, k)), [true, true, true, true]);
});

test('D02 bas, moyen, libre et taille gardée ; quatre maisons de 40 gardent leurs 160 habitants', () => {
  for (const shape of [undefined, [[0, 0], [2, 0], [4, 0], [6, 0]], [[0, 0], [0, 2], [0, 4], [0, 6]]]) {
    const S = four(shape); const people = () => S.buildings.reduce((n, b) => n + E.homesOf(b), 0); assert.equal(people(), 160); const p = D.nextRise(S); assert.ok(p); assert.equal(p.to, 5); D.startRise(S, p); const ev = []; S.rise.fund = S.rise.need - 0.01; D.rise(S, 60, (type) => ev.push(type)); assert.deepEqual(ev, ['immeuble']);
    const b = S.buildings.find((x) => x.size === 5); assert.equal(people(), 160); while (D.fillTowers(S)); assert.equal(people(), 200); const q = D.nextRise(S); assert.equal(q.to, 6); D.startRise(S, q); S.rise.fund = S.rise.need; D.rise(S, 1, () => {}); assert.equal(people(), 200); while (D.fillTowers(S)); assert.equal(E.homesOf(b), 240); S.joy = 5; assert.equal(E.homesOf(b), 240);
  }
  const at = 40 * N + 20; for (const [v, n] of [['bas', 2], ['moyen', 4], ['libre', 6]]) { const S = four(); assert.ok(D.setHeight(S, at, v).ok); assert.equal(D.capOf(S, S.buildings.at(-1)), n); assert.equal(!!D.nextRise(S), v === 'libre'); assert.equal(D.heightAt(reload(S), at), v); }
  const S = four(); S.buildings.at(-1).hold = true; assert.equal(D.nextRise(S), null); const old = city(); assert.equal(D.heightAt(old, old.lots[0]), 'moyen');
});

test('D02 matériaux de la ville : seulement si on l’autorise, et jamais sous la réserve', () => {
  const S = four(); D.startRise(S, D.nextRise(S)); const stock = { ...S.stock }; D.rise(S, 10, () => {}); assert.deepEqual(S.stock, stock); const f1 = S.rise.fund; C.riseMats(S, true); S.stock.beton = 0; D.rise(S, 10, () => {}); assert.equal(S.rise.fund, f1); assert.equal(S.rise.why, 'beton'); S.stock.beton = 500; S.stock.acier = 500; D.rise(S, 10, () => {}); assert.ok(S.rise.fund - f1 > f1 * 1.5); assert.ok(S.stock.beton < 500); D.setHeight(S, 40 * N + 20, 'bas'); assert.ok(!S.rise);
});

test('D03 une rue commerçante attire une boutique, ou dit ce qui lui manque', () => {
  const S = city(); const h = biggest(S); C.follow(S, h.at, 'pain'); S.stock.pain = 0; const homes = S.buildings.filter((b) => b.type === 'residence' && h.cells.has(b.r * N + b.c)); let spot = null; const T = reload(S);
  for (const k of S.roads) { const c0 = k % N; const r0 = Math.floor(k / N); if (spot || !homes.some((b) => Math.hypot(b.c - c0, b.r - r0) < 10)) continue; for (const [c, r] of [[c0 + 1, r0], [c0 - 2, r0], [c0, r0 + 1], [c0, r0 - 2]]) { const cells = [[c, r], [c + 1, r], [c, r + 1], [c + 1, r + 1]]; T.commercialLots = {}; if (C.editShops(T, cells).n === 4 && Civ.shopSpots(T).some((p) => p.road)) { spot = cells; break; } } } assert.ok(spot, 'parcelle au bord de la rue');
  assert.ok(C.editShops(S, spot).ok); const p = Civ.shopSpots(S)[0]; S.flow = E.compute(S); S.flow.idle = 50; for (const b of S.buildings.filter((x) => x.type === 'marche')) b.paused = true; S.flow = E.compute(S); assert.equal(Civ.shopIdea(S, p).why, 'biens'); S.stock.pain = 100; S.flow.idle = 0; assert.equal(Civ.shopIdea(S, p).why, 'personnel'); S.flow.idle = 50; assert.equal(Civ.shopIdea(S, p).sells, 'pain'); assert.equal(Civ.shopIdea(S, { ...p, road: false }).why, 'route'); C.follow(S, h.at, 'pain', false); assert.equal(Civ.shopIdea(S, p).why, 'clients'); C.follow(S, h.at, 'pain');
   const ev = []; S.civilDemand = { shop: 29.5 }; const F = S.flow; S.flow = { ...F, idle: 50 }; Civ.civilTick(S, { ...F, civil: [] }, 1, ev); const b = S.buildings.find((x) => x.type === 'boutique'); assert.ok(b, 'boutique ouverte'); assert.equal(b.sells, 'pain'); assert.equal(ev[0].k, 'ouvre'); const R = reload(S); assert.equal(R.buildings.find((x) => x.type === 'boutique').sells, 'pain'); assert.deepEqual(R.commercialLots, S.commercialLots);
  S.flow = E.compute(S); const use = S.flow.r.pain.use; assert.ok(use.quartiers > 0); assert.ok(Math.abs(S.flow.money.shops - use.quartiers * Civ.worth('pain')) < 1e-6); assert.equal(C.available({ ...S, slot: 'campagne' }, 'boutique'), false);
});

test('D04 postes, réserve, équipe municipale, risque de départ', () => {
  const S = city(); const v = Civ.jobsView(S); assert.equal(v.rows.length, 4); for (const r of v.rows) assert.ok(r.posts >= 0 && r.own >= 0); const posts = v.rows.reduce((n, r) => n + r.posts, 0); assert.ok(posts > 100);
  S.buildings.push({ id: 9001, type: 'regie', c: S.buildings[0].c, r: S.buildings[0].r, lvl: 1 }); S.flow = E.compute(S); const all = Civ.civilJoy(S); assert.equal(E.jobsOf(S, S.buildings.at(-1)).o, 10); C.setTeam(S, 9001, 4); assert.equal(E.jobsOf(S, S.buildings.at(-1)).o, 4); assert.ok(Civ.civilJoy(S) < all); C.setTeam(S, 9001, 0); assert.equal(Math.round(Civ.civilJoy(S)), 0); assert.ok(S.buildings.some((b) => b.id === 9001)); assert.equal(reload(S).buildings.find((b) => b.id === 9001).team, 0);
});

test('D05 nom de quartier, et aucune gestion de tourisme', () => {
  const S = city(); const h = biggest(S); assert.ok(Civ.nameOf(S, h).length > 3); C.renameQuarter(S, h.at, 'Le <b>Port'); const R = reload(S); assert.equal(Civ.nameOf(R, biggest(R)), 'Le bPort'); C.renameQuarter(S, h.at, ''); assert.notEqual(Civ.nameOf(S, h), ''); assert.ok(!Object.keys(BUILDINGS).some((k) => /hotel|touris/.test(k)));
});

test('D06 chaque filière a une source, une recette, un débouché, des textes, et s’arrête sans matière', () => {
  assert.equal(WISH_KEYS.length, 12); const made = new Set(Object.values(CIVIL).flatMap((d) => Object.keys(d.out))); for (const r of Object.keys(CIVIL_RES)) { assert.ok(made.has(r), `source de ${r}`); assert.ok(RES[r]); assert.ok(MORE23[`r_${r}`]?.length === 2, r); const eaten = Object.values(CIVIL).some((d) => d.in?.[r]) || WISHES[r]; assert.ok(eaten, `débouché de ${r}`); }
  for (const [k, d] of Object.entries(CIVIL)) { assert.ok(MORE23[k] && MORE23[`d_${k}`], k); assert.ok(d.cost > 0 && Object.keys(d.jobs).length && d.upkeep, k); assert.ok(BUILDINGS[k].civil); }
  const S = city(); for (const id of WISH_KEYS) assert.ok(chainOf(S, id).length >= 2, id); assert.equal(chainOf(S, 'tenues').map((x) => x.type).join(), 'champ_coton,filature,couture');
  for (const [k, d] of Object.entries(CIVIL)) { if (!d.in) continue; const T = city(); const h = biggest(T); const o = Object.keys(d.out)[0]; if (WISHES[o]) C.follow(T, h.at, o); const w = d.size || 2; T.buildings.push({ id: 9002, type: k, c: T.buildings[0].c, r: T.buildings[0].r, lvl: 1, ...(w > 2 ? { w, h: w } : {}) }); for (const r in d.in) { T.stock[r] = 0; for (const b of T.buildings) if (b.id !== 9002 && BUILDINGS[b.type].out?.[r]) b.paused = true; } T.autobuy = {}; T.flow = E.compute(T); const f = T.flow.b.get(9002); assert.ok(f.rate < 0.01, `${k} sans matière : ${f.rate}`); }
});

test('D07 trois rythmes de demande ; manquer de confort ne fait perdre ni habitant ni métier', () => {
  assert.deepEqual([...new Set(WISH_KEYS.map((k) => WISHES[k].beat))].sort(), ['jour', 'lot', 'saison']); const S = city(); S.time = 0; const spring = Civ.rateFor(S, 'bouquets', 100); const all = new Set(); for (let i = 0; i < 40; i += 1) { S.time = i * 300; all.add(Civ.rateFor(S, 'bouquets', 100)); } assert.ok(all.size > 1 && spring > 0); assert.equal(Civ.rateFor(S, 'ensembles', 100, 10), 0); assert.ok(Civ.rateFor(S, 'ensembles', 120, 10) > 0);
  const T = city(); const h = biggest(T); C.follow(T, h.at, 'pain'); C.follow(T, h.at, 'ensembles'); assert.equal(C.follow(T, h.at, 'jus').error, 'deux'); T.stock.pain = 400; T.stock.ensembles = 60; const pay = T.flow.money.homes; run(T, 1100); const q = Civ.quarterOf(T, hoodAt(T, h.at % N, Math.floor(h.at / N))); assert.ok(q.done.ensembles && q.done.pain, JSON.stringify([q.got, q.held])); const used = 60 - T.stock.ensembles; assert.ok(Math.abs(used - q.got.ensembles) < 0.01, `${used} ${q.got.ensembles}`); const joy = Civ.civilJoy(T);
  const A = reload(T); const B = reload(T); const Q = (X) => Civ.quarterOf(X, biggest(X)); assert.ok(Q(A).done.pain); A.stock.pain = 0; B.stock.pain = 1e4; run(A, 900); run(B, 900); assert.equal(A.buildings.filter((b) => b.type === 'residence').length >= 1, true); assert.deepEqual(jobs(A), jobs(B)); assert.ok(Math.abs(A.flow.pop - B.flow.pop) <= Math.max(12, B.flow.pop * 0.02), `${A.flow.pop} ${B.flow.pop}`); assert.ok(Civ.civilJoy(A) > 0 && Civ.civilJoy(A) <= joy + 0.01); assert.ok(pay > 0);
});

test('D08 réalisations reconnues une fois, récits sans mini-jeu, journal, Baptiste et directeurs', () => {
  const S = city(); const h = biggest(S); S.civicProjects = { [h.at]: { on: [], done: { ensembles: 1, bouquets: 1, pain: 1, jus: 1 }, got: {}, held: {}, live: {} } }; for (const id of ['rehab', 'table']) { assert.equal(Civ.civicState(S, id).st, 'pret'); const cr = S.credits; const r = C.inaugurate(S, id); assert.ok(r.ok && r.cr > 0); assert.equal(Math.round(S.credits - cr), r.cr); assert.ok(C.inaugurate(S, id).error); assert.equal(Civ.civicState(reload(S), id).st, 'fait'); }
  for (const [k, d] of [...Object.entries(FOLK), ...Object.entries(FOLK_NEXT).flatMap(([k, l]) => l.map((x) => [k, x]))]) if (d.game) { const ch = d === FOLK[k] ? 1 : FOLK_NEXT[k].indexOf(d) + 2; S.folk = { [k]: { at: 0, ch, home: 0 } }; const o = insteadOf(S, k); assert.ok(o, `${k} ${d.game}`); for (const r in o) S.stock[r] = 0; assert.ok(helpFolk(S, k, 100, true).error); for (const r in o) S.stock[r] = o[r]; assert.ok(helpFolk(S, k, 100, true).ok); for (const r in o) assert.equal(S.stock[r], 0); assert.ok(helpFolk(S, k, 100, true).error); }
  S.folk = { nadia: { done: 1, n: 1 } }; S.paper = { n: 3, at: 0, list: [] }; assert.ok(edition(S).some(([k]) => k === 'gz_nadia'));
  box(S); S.stock.beton = 0; S.flow.r.beton = { ...S.flow.r.beton, demand: 40, made: 5 }; const o = depanneOf(S, 'beton'); assert.ok(o.q >= 10); const cr = S.credits; assert.ok(C.depanne(S, 'beton').ok); assert.equal(S.credits, cr - o.cost); assert.equal(depanneOf(S, 'beton'), null); S.mayors.loan = 0; S.mayors.rel.montrude = 5; assert.ok(depanneOf({ ...S, flow: { r: { beton: { demand: 40, made: 5 } } }, stock: { beton: 0 } }, 'beton').cold);
  const T = city(); for (const k of Object.keys(T.chiefs)) { T.chiefs[k].budget = 50; const n = nextSpend(T, k); if (n) assert.ok(n.cost > 0 && n.n > 1); } assert.ok(Object.keys(T.chiefs).some((k) => nextSpend(T, k)));
});
