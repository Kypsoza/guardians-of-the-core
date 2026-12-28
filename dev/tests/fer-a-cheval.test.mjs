// La Provence en fer à cheval et ses filons : une route ne coupe pas un filon, une mine l'exploite, un « + » n'apparaît que là où la pose est vraiment possible.
import test from 'node:test';
import assert from 'node:assert/strict';
import { N, BUILDINGS } from '../src/core/data.js';
import { newGame, build, move, demolish, find, relink } from '../src/core/commands.js';
import { terrain, levels, key, placeError, areaOf, footprint, wideOf, tallOf, suggest } from '../src/core/world.js';
import { pits, inPlain, ORES } from '../src/core/shoe.js';
import { lodesIn, usedLodes, freeLodes, plusSpots, digger, townKey } from '../src/core/lodes.js';
import { compute } from '../src/core/economy.js';

const start = (seed) => { const S = newGame({ seed, map: 'provence', open: true, mode: 'normal' }); S.credits = 1e6; for (const r of Object.keys(S.stock)) S.stock[r] = 500; S.prep = null; S.stage = 9; relink(S); S.flow = compute(S); return S; };
const MINES = Object.keys(BUILDINGS).filter((k) => ORES.includes(BUILDINGS[k].terrain));

test('cent graines : chaque matière a au moins deux places de mine, jamais dans la plaine centrale', () => {
  for (let i = 1; i <= 100; i += 1) { const S = newGame({ seed: i * 7919, map: 'provence', open: true }); const t = terrain(S.seed); for (let k = 0; k < t.length; k += 1) if (ORES.includes(t[k])) assert.ok(!inPlain(k % N, Math.floor(k / N)), `graine ${i} : ${t[k]} au centre`); const n = pits({ t: [...t], l: levels(S.seed) }); for (const o of ORES) assert.ok(n[o] >= 2, `graine ${i} : ${o} ${n[o]}`); }
});
test('la même graine donne toujours le même terrain, deux graines voisines non', () => {
  const a = newGame({ seed: 4242, map: 'provence', open: true }); const b = newGame({ seed: 4242, map: 'provence', open: true }); const c = newGame({ seed: 4243, map: 'provence', open: true });
  assert.deepEqual([...terrain(a.seed)], [...terrain(b.seed)]); assert.notDeepEqual([...terrain(a.seed)], [...terrain(c.seed)]);
});
test('un filon est un ensemble de cases qui se touchent, et chaque case appartient à un seul', () => {
  const S = start(31); const t = terrain(S.seed); const l = lodesIn(t); const seen = new Set(); for (const x of l) for (const k of x.cells) { assert.equal(t[k], x.kind); assert.ok(!seen.has(k)); seen.add(k); }
  for (let k = 0; k < t.length; k += 1) if (k % N < N - 1 && l.at[k] >= 0 && t[k] === t[k + 1]) assert.equal(l.at[k], l.at[k + 1]);
});
test('chaque « + » est une pose acceptée, à la case près, pour toutes les mines', () => {
  for (const seed of [31, 7919, 202]) { const S = start(seed); for (const type of MINES) { const l = plusSpots(S, type); const ok = l.filter((x) => x.spot); assert.ok(ok.length, `${seed} : aucune place pour ${type}`); for (const { spot: s, kind } of ok) { assert.equal(kind, BUILDINGS[type].terrain); assert.deepEqual([s.w, s.h], areaOf(S, type, 0, s.turn)); assert.equal(placeError(S, type, s.c, s.r, 0, undefined, [s.w, s.h]), null, `${seed} ${type}`); } } }
});
test('une mine retire le repère de son filon, même en pause ; déplacée ou démolie, elle le rend', () => {
  const S = start(31); const spot = plusSpots(S, 'carriere').find((x) => x.spot); const before = freeLodes(S).filter((l) => l.id === spot.id).length; assert.equal(before, 1);
  const r = build(S, 'carriere', spot.spot.c, spot.spot.r, spot.spot.turn); assert.ok(!r.error, JSON.stringify(r)); assert.ok(usedLodes(S).has(spot.id)); assert.ok(!freeLodes(S).some((l) => l.id === spot.id));
  r.b.on = false; assert.ok(!freeLodes(S).some((l) => l.id === spot.id)); r.b.on = true;
  const other = plusSpots(S, 'carriere', { id: r.b.id }).find((x) => x.spot && x.id !== spot.id); assert.ok(other); const m = move(S, r.b.id, other.spot.c, other.spot.r, other.spot.turn); assert.ok(!m.error, JSON.stringify(m)); assert.ok(freeLodes(S).some((l) => l.id === spot.id)); assert.ok(!freeLodes(S).some((l) => l.id === other.id));
  demolish(S, r.b.id); assert.ok(freeLodes(S).some((l) => l.id === other.id));
});
test('une deuxième mine a son « + » tant qu’une place reste ; un filon plein n’en a plus', () => {
  const S = start(31); let guard = 0; const last = {}; for (;;) { const l = plusSpots(S, 'carriere').filter((x) => x.spot); if (!l.length || guard > 60) break; guard += 1; const s = l[0].spot; const r = build(S, 'carriere', s.c, s.r, s.turn); assert.ok(!r.error, JSON.stringify(r)); last[l[0].id] = (last[l[0].id] || 0) + 1; }
  assert.ok(guard >= 2 && guard < 60); assert.equal(suggest(S, 'carriere'), null); for (const x of plusSpots(S, 'carriere')) assert.ok(x.why === 'place' || x.why === 'acces');
});
test('l’argent ne change pas les places montrées', () => { const S = start(31); const a = plusSpots(S, 'mine_fer'); S.credits = 0; assert.deepEqual(plusSpots(S, 'mine_fer'), a); });
test('une route posée sur un filon ne le coupe pas en deux', () => {
  const S = start(31); const l = lodesIn(terrain(S.seed)).filter((x) => x.kind === 'fer').sort((a, b) => b.cells.length - a.cells.length)[0]; const n = lodesIn(terrain(S.seed)).length; const c = l.cells[Math.floor(l.cells.length / 2)] % N; const was = townKey(S); for (const k of l.cells) if (k % N === c) S.roads.push(k); relink(S);
  assert.equal(lodesIn(terrain(S.seed)).length, n); assert.ok(freeLodes(S).filter((x) => x.id === l.id).length <= 1); assert.notEqual(townKey(S), was);
});
test('la signature de la ville change avec chaque geste qui touche au sol', () => {
  const S = start(31); const keys = new Set([townKey(S)]); const s = plusSpots(S, 'mine_fer').find((x) => x.spot).spot; const r = build(S, 'mine_fer', s.c, s.r, s.turn); keys.add(townKey(S)); const o = plusSpots(S, 'mine_fer', { id: r.b.id }).find((x) => x.spot && (x.spot.c !== s.c || x.spot.r !== s.r)).spot; move(S, r.b.id, o.c, o.r, o.turn); keys.add(townKey(S)); S.roads.push(key(3, 3)); keys.add(townKey(S)); S.sitePlacement = { ...S.sitePlacement, c: S.sitePlacement.c + 1 }; keys.add(townKey(S)); assert.equal(keys.size, 5);
});
test('seuls les bâtiments posés sur un filon ont des « + »', () => { assert.ok(digger('carriere') && digger('puits_gaz')); assert.ok(!digger('ferme') && !digger('menuiserie')); assert.deepEqual(plusSpots(start(31), 'menuiserie'), []); });
