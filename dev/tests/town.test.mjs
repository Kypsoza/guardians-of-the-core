import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { TAX, SHIP, MONEY, OFF } from '../src/core/data.js';
import { suggest, footprint, key, network } from '../src/core/world.js';
import { editLots, setTax, setStay, forecastTax, growthBlock, lotsFree, drawDistrict, nextLot } from '../src/core/town.js';
import { migrate } from '../src/core/save.js';

const run = (S, n) => { const ev = []; for (let i = 0; i < n; i += 1) ev.push(...E.step(S, 1)); return ev; };
const homes = (S) => S.buildings.filter((b) => b.type === 'residence').length;
const town = (list = ['ferme', 'cuisine', 'cuisine', 'marche', 'pompe'], mode = 'normal') => {
  const S = C.newGame({ village: true, seed: 7, mode }); S.relief = 1e9; S.credits = 1e5;
  for (const t of list) { for (const r of ['pierre', 'bois', 'beton', 'mobilier', 'repas']) S.stock[r] = Math.max(20, S.stock[r]); const p = suggest(S, t); const x = C.build(S, t, p.c, p.r); assert.ok(x.ok, `${t} ${JSON.stringify(x)}`); C.pave(S, x.b); } return S;
};
/** Dessine `n` parcelles le long des routes. */
const draw = (S, n) => { for (let i = 0; i < n; i += 1) { const p = suggest(S, 'residence'); const b = { ...p, id: -1 - i, type: 'residence' }; S.buildings.push(b); C.pave(S, b); } const l = S.buildings.filter((b) => b.id < 0); S.buildings = S.buildings.filter((b) => b.id > 0); for (const b of l) assert.ok(editLots(S, footprint(b.c, b.r)).ok); };

test('Quartier : les maisons viennent seules, sur les parcelles dessinées, gratuitement', () => {
  const S = town(); const n = homes(S); run(S, 120); assert.equal(homes(S), n, 'rien sans quartier'); draw(S, 3); assert.ok(lotsFree(S)); const c = S.credits; const ev = run(S, 240);
  assert.ok(homes(S) > n); assert.ok(ev.some((e) => e.type === 'maison')); assert.ok(S.credits > c); const lots = new Set(S.lots);
  for (const e of ev.filter((x) => x.type === 'maison')) { const b = C.find(S, e.id); assert.ok(footprint(b.c, b.r).every(([x, y]) => lots.has(key(x, y)))); }
});
test('Quartier : effacer retire les cases, une route est refusée', () => {
  const S = town(); draw(S, 1); const l = S.lots.map((k) => [k % 48, Math.floor(k / 48)]); assert.ok(editLots(S, l, false).n >= 4); assert.equal(S.lots.length, 0);
  const k = S.roads[0]; editLots(S, [[k % 48, Math.floor(k / 48)]]); assert.equal(S.lots.length, 0);
});
test('Croissance : sans repas en plus, la ville attend et dit pourquoi', () => { const S = town(['marche', 'pompe']); draw(S, 3); run(S, 60); assert.equal(growthBlock(S).why, 'repas'); });
test('Évolution : bloquée par le joueur, elle ne se fait pas', () => {
  const list = ['ferme', 'cuisine', 'cuisine', 'marche', 'pompe', 'scierie', 'menuiserie', 'labo']; const S = town(list); setStay(S, 'o', true); assert.ok(!run(S, 200).some((e) => e.type === 'promotion')); setStay(S, 'o', false); assert.ok(run(S, 200).some((e) => e.type === 'promotion'));
});
test('Impôts : la prévision est exacte, un taux élevé freine puis arrête les arrivées', () => {
  const S = town(); const f = forecastTax(S, 'h', 14); setTax(S, 'h', 14); assert.ok(Math.abs(S.flow.net - f) < 1e-9); setTax(S, 'h', TAX.stop); assert.equal(growthBlock(S).why, 'impots'); setTax(S, 'h', 99); assert.equal(S.tax.h, TAX.max);
});
test('Impôt trop haut : les habitants ne partent qu’en mode Exigeant', () => {
  for (const [mode, leave] of [['detente', false], ['normal', false], ['expert', true]]) { const S = town(undefined, mode); run(S, 60); const p = S.flow.pop; setTax(S, 'h', 20); run(S, 900); assert.equal(S.flow.pop < p - 1, leave, `${mode} ${p} ${S.flow.pop}`); }
});
test('Marchand : il passe, repart, et un manque de stock devient une livraison', () => {
  const S = town(['ferme', 'cuisine', 'cuisine', 'scierie', 'menuiserie']); S.stage = 1; S.stock.mobilier = 0; const ev = run(S, 400); assert.ok(ev.some((e) => e.type === 'marchand')); const i = S.merchant.offers.findIndex((o) => o.k === 'sell'); assert.ok(i >= 0);
  const o = S.merchant.offers[i]; S.stock[o.res] = 0; const n = S.orders.length; const r = C.deal(S, i); assert.ok(r.ok && r.later); assert.equal(S.orders.length, n + 1); assert.ok(C.deal(S, i).error, 'une seule fois'); assert.ok(run(S, 400).some((e) => e.type === 'marchand_part'));
});
test('Comptoir : l’achat automatique remplit jusqu’au seuil, et se paie', () => { const S = town(); S.stage = 1; S.stock.fer = 0; C.setAutobuy(S, 'fer', 20); const s0 = S.flow.money.buys; run(S, 400); assert.ok(S.stock.fer > 18 && S.stock.fer <= 21, String(S.stock.fer)); assert.ok(s0 > 0); });
test('Navire : il coûte à quai, rapporte chargé, et se revend moins cher', () => {
  const S = town(['scierie', 'scierie', 'menuiserie', 'menuiserie']); assert.ok(C.buyShip(S).error); S.stage = SHIP.from; const net = S.flow.net; const price = C.shipPrice(S); assert.ok(C.buyShip(S).ok); assert.ok(S.flow.net < net); const idle = S.flow.money.ships; C.loadShip(S, 0, 'mobilier'); run(S, 60); assert.ok(S.flow.money.ships > idle); assert.ok(C.sellShip(S, 0).back < price); assert.equal(S.ships.length, 0);
});
test('Faillite : seulement en mode Exigeant, après deux avertissements', () => {
  for (const mode of ['normal', 'expert']) { const S = town([], mode); S.stage = 3; S.ships = [{ res: '' }, { res: '' }, { res: '' }, { res: '' }, { res: '' }, { res: '' }]; S.credits = 0; S.flow = E.compute(S); const ev = run(S, MONEY.broke + 10); assert.equal(ev.filter((e) => e.type === 'alerte_faillite').length, mode === 'expert' ? 2 : 0); assert.equal(ev.some((e) => e.type === 'faillite'), mode === 'expert'); }
});
test('Partie d’avant la version 8 : marquée, sans rien perdre', () => { const S = town(); const n = S.buildings.length; const o = JSON.parse(JSON.stringify({ ...S, flow: undefined, undo: undefined })); delete o.lots; delete o.tax; delete o.ships; const M = migrate(o); assert.ok(M.flags.old8); assert.equal(M.buildings.length, n); assert.equal(M.tax.h, TAX.base); });

test('Quartier : toute la zone dessinée se remplit, avec ses rues reliées, puis un seul geste l’annule', () => {
  for (let seed = 1; seed <= 12; seed += 1) for (const box of [[OFF + 2, OFF + 15, OFF + 11, OFF + 22], [OFF + 10, OFF + 17, OFF + 16, OFF + 23], [OFF + 13, OFF + 16, OFF + 14, OFF + 17], [OFF, OFF + 17, OFF + 3, OFF + 23]]) {
    const S = C.newGame({ seed }); const roads = S.roads; const p = drawDistrict(S, box); assert.ok(p.ok, `${seed} ${box} ${p.why}`); const net = network(S.roads); assert.ok(p.roads.every((k) => net.has(k)), 'rues reliées'); assert.ok(S.lots.every((k) => !S.roads.includes(k)));
    let n = 0; for (let l = nextLot(S); l; l = nextLot(S)) { S.buildings.push({ id: S.nextId++, type: 'residence', ...l, lvl: 1, act: 1 }); n += 1; } assert.ok(n >= p.n * 0.85, `${seed} ${box} : ${n} maisons sur ${p.n}`); const w = box[2] - box[0] + 1; const h = box[3] - box[1] + 1; if (w * h >= 70 && seed < 3) assert.ok(n * 4 >= w * h * 0.6, `${n * 4} cases bâties sur ${w * h}`);
    S.buildings = []; assert.ok(C.undo(S).ok); assert.deepEqual(S.roads, roads); assert.equal(S.lots.length, 0);
  }
  const S = C.newGame({ seed: 7 }); assert.equal(drawDistrict(S, [0, 0, 5, 5]).error, 'place'); for (let i = 0; i < 1; i += 1) drawDistrict(S, [OFF + 2, OFF + 15, OFF + 11, OFF + 22]); for (let i = 0; i < 60; i += 1) E.step(S); assert.equal(S.flow.pop, 40);
});
