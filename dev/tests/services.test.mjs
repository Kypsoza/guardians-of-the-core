import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { RES_KEYS, MODES, SERVICES, SERVICE_KEYS, WEAR, AIR } from '../src/core/data.js';
import { suggest } from '../src/core/world.js';
import { alerts } from '../src/core/goals.js';
import { pack, open, checksum } from '../src/core/save.js';

const BASE = ['ble', 'pierre', 'bois', 'fer', 'repas', 'mobilier', 'beton', 'acier', 'poutre'];
const run = (S, n) => { const ev = []; for (let i = 0; i < n; i += 1) ev.push(...E.step(S, 1)); return ev; };
const town = (list, seed = 7, mode = 'normal') => {
  const S = C.newGame({ village: true, seed, mode }); S.credits = 1e5;
  for (const t of list) { for (const r of BASE) S.stock[r] = Math.max(S.stock[r], 20); const p = suggest(S, t); const x = C.build(S, t, p.c, p.r); assert.ok(x.ok, `${t} ${JSON.stringify(x)}`); C.pave(S, x.b); }
  return S;
};
const homes = (n) => Array(n).fill('residence');
const of = (S, type) => S.buildings.find((b) => b.type === type);

test('Eau : foyers et vivres d’abord, puis les usines, avec la bonne cause affichée', () => {
  const S = town(['ferme', 'ferme', 'cuisine', 'cuisine', ...homes(6), 'cimenterie']); S.stock.ble = 0; S.stock.beton = 0; S.stock.pierre = 60; S.flow = E.compute(S); const F = S.flow;
  assert.ok(F.serv.eau.need > F.serv.eau.cap); assert.ok(F.cov.eau > 0.5 && F.cov.eau < 1);
  const u = F.b.get(of(S, 'cimenterie').id); assert.equal(u.causes[0].k, 'eau'); assert.equal(u.rate, 0); assert.ok(F.b.get(of(S, 'ferme').id).rate > 0);
  assert.deepEqual(alerts(S).find((a) => a.id === 'eau').fix, { build: 'pompe' });
  const p = suggest(S, 'pompe'); C.pave(S, C.build(S, 'pompe', p.c, p.r).b); assert.ok(S.flow.b.get(of(S, 'cimenterie').id).rate > 0); assert.ok(!alerts(S).some((a) => a.id === 'eau'));
});

test('Courant : une usine à moitié alimentée tourne à moitié, et la somme servie ne dépasse pas la capacité', () => {
  const S = town(['ferme', 'cuisine', ...homes(7), 'mine_fer', 'scierie', 'menuiserie', 'cimenterie', 'pompe']); S.grid.buy = false; for (const r of BASE) { S.reserve[r] = 100; S.stock[r] = 5; } S.stock.pierre = 15; S.stock.bois = 15; S.flow = E.compute(S); const F = S.flow;
  let used = F.serv.courant.home; for (const b of S.buildings) used += E.useOf(S, b, 'courant') * (F.b.get(b.id)?.x || 0);
  assert.ok(F.serv.courant.need > F.serv.courant.cap); assert.ok(used <= F.serv.courant.cap + 1e-6, `${used} / ${F.serv.courant.cap}`); assert.ok([...F.b.values()].some((f) => f.causes[0]?.k === 'courant'));
});

test('Déchets : jamais une usine freinée, seulement un revenu plus bas, puis tout revient', () => {
  const S = town(['ferme', 'cuisine', 'cuisine', ...homes(8), 'marche', 'pompe', 'biomasse', 'mine_fer', 'menuiserie', 'cimenterie', 'mine_fer', 'cimenterie']); for (const r of BASE) { S.reserve[r] = 100; S.stock[r] = 15; } run(S, 5);
  assert.ok(S.flow.serv.dechets.need > S.flow.serv.dechets.cap); assert.ok(![...S.flow.b.values()].some((f) => f.causes.some((c) => c.k === 'dechets')));
  for (const b of S.buildings) b.lock = true; S.sat.dechets = 1; S.flow = E.compute(S); const base = S.flow.money.homes; for (let i = 0; i < 24; i += 1) { run(S, 10); for (const r of ['fer', 'beton', 'mobilier']) S.stock[r] = 0; } assert.ok(S.flow.money.homes < base, 'revenu réduit'); assert.ok(S.flow.money.homes > base * 0.75, 'perte bornée');
  S.stock.bois = 20; const p = suggest(S, 'tri'); C.pave(S, C.build(S, 'tri', p.c, p.r).b); run(S, 400); assert.ok(S.sat.dechets > 0.99);
});

test('Aucune impasse : sans aucune installation, ruinée ou non, chaque ville peut repartir', () => {
  for (const mode of Object.keys(MODES)) {
    const S = town(['ferme', 'ferme', 'cuisine', 'cuisine', ...homes(9), 'mine_fer', 'scierie', 'menuiserie', 'cimenterie', 'labo', 'acierie'], 5, mode); for (const b of S.buildings) if (b.type === 'residence') { b.lvl = 2; b.act = 2; }
    S.credits = 0; S.advance = 500; for (const r of RES_KEYS) S.stock[r] = 0; for (const k of Object.keys(S.sat)) S.sat[k] = 0; S.occ = 0.6; run(S, 900);
    for (let i = 0; i < 6 && S.credits < SERVICES.eau.base + 400; i += 1) { if (C.redressReady(S)) C.startRedress(S); run(S, 100); }
    assert.ok(S.credits >= 140, `${mode} ${S.credits} net ${S.flow.net}`); assert.ok(S.sat.eau >= 0.3, `${mode} eau ${S.sat.eau}`); assert.ok(S.flow.r.repas.made > 0, mode); const p = suggest(S, 'pompe'); C.pave(S, C.build(S, 'pompe', p.c, p.r).b); run(S, 600); assert.ok(S.sat.eau > 0.95, `${mode} eau rétablie ${S.sat.eau}`);
  }
});

test('Manque de courant : aucune maison ne change de type', () => {
  const S = town(['scierie', 'ferme', 'ferme', 'cuisine', 'cuisine', 'cuisine', 'cuisine', ...homes(12), 'marche', 'marche', 'marche', 'pompe', 'tri', 'menuiserie', 'menuiserie']); S.grid.buy = false; S.buildings.filter((b) => b.type === 'residence').forEach((b, i) => { if (i < 7) { b.lvl = 2; b.act = 2; } else b.lock = true; }); S.stock.repas = 100;
  const ev = run(S, 2400); assert.equal(ev.filter((e) => ['recul', 'retour'].includes(e.type)).length, 0); assert.equal(S.buildings.filter((b) => b.type === 'residence' && b.act === 2 && b.lvl === 2).length, 7);
  const c = suggest(S, 'biomasse'); S.credits = 1e4; S.stock.pierre = 20; C.pave(S, C.build(S, 'biomasse', c.c, c.r).b); run(S, 900); assert.ok(S.buildings.filter((b) => b.type === 'residence').every((b) => b.act === b.lvl), JSON.stringify(S.sat));
});

test('Fondations : une pompe en marche est demandée, et suffit', () => {
  const S = town([]); S.stage = 2; S.site = { beton: 40 }; run(S, 5); assert.equal(S.stage, 2); const p = suggest(S, 'pompe'); C.pave(S, C.build(S, 'pompe', p.c, p.r).b); run(S, 2); assert.equal(S.stage, 3);
});

test('Centrale : elle coûte selon la demande, et n’est jamais mise en veille faute d’argent', () => {
  const S = town(['biomasse', ...homes(2)]); const a = S.flow.b.get(of(S, 'biomasse').id); assert.ok(a.cost < a.costMax); S.credits = 0; run(S, 300); assert.ok(!of(S, 'biomasse').susp);
});

test('Ancienne sauvegarde : réseau provisoire, puis fin annoncée, sans rien perdre', () => {
  const S = town(['ferme', 'cuisine', ...homes(6), 'mine_fer', 'cimenterie']); run(S, 120); const env = pack(S, 'a'); const old = JSON.parse(env.state); delete old.relief; for (const k of SERVICE_KEYS) delete old.sat[k]; const state = JSON.stringify(old);
  const T = open({ ...env, version: 1, state, sum: checksum(state) }); assert.equal(T.relief, 1200); assert.equal(T.buildings.length, S.buildings.length); T.flow = E.compute(T); assert.ok(SERVICE_KEYS.every((k) => T.flow.cov[k] === 1));
  const ev = run(T, 1300); assert.ok(ev.some((e) => e.type === 'provisoire')); assert.equal(T.relief, 0);
});

test('Usure : sans atelier la cadence baisse sans jamais s’arrêter, avec un atelier tout revient', () => {
  const S = town(['ferme', 'cuisine', ...homes(6), 'pompe', 'biomasse', 'mine_fer', 'scierie', 'menuiserie', 'menuiserie']); for (const r of RES_KEYS) S.reserve[r] = 0; S.flags.comptoir = true; S.autosell = { bois: true, fer: true, mobilier: true }; S.feedSite = false;
  const mine = of(S, 'mine_fer'); run(S, 3 * 3600); const f = S.flow.b.get(mine.id);
  assert.ok(mine.hp < WEAR.ok, `état ${mine.hp}`); assert.ok(f.x < 1 && f.x >= WEAR.floor - 1e-6, `cadence ${f.x}`); assert.equal(f.causes[0].k, 'usure'); assert.ok(alerts(S).some((a) => a.id === 'entretien'));
  S.stock.pierre = 20; const p = suggest(S, 'maintenance'); C.pave(S, C.build(S, 'maintenance', p.c, p.r).b); run(S, 3600); assert.ok(mine.hp > 0.95, `réparé ${mine.hp}`); assert.ok(S.flow.b.get(mine.id).x > f.x);
});
test('Usure : rien ne s’abîme pendant une absence', () => { const S = town(['ferme', 'cuisine', ...homes(6), 'mine_fer', 'scierie', 'menuiserie', 'menuiserie']); run(S, 900); const hp = S.buildings.map((b) => b.hp ?? 1); E.catchUp(S, 8 * 3600); S.buildings.forEach((b, i) => assert.ok((b.hp ?? 1) >= hp[i])); });
test('Pollution : elle baisse avec la distance, coûte un revenu borné, et un parc la réduit', () => {
  const S = C.newGame({ village: true, seed: 7 }); S.buildings = S.buildings.filter((b) => b.type !== 'carriere'); S.flow = E.compute(S); const clean = S.flow.money.homes; assert.equal(S.flow.airLost, 0); const h = of(S, 'residence');
  S.buildings.push({ id: 90, type: 'acierie', c: h.c - 2, r: h.r, lvl: 1 }); const near = E.compute(S); assert.ok(near.money.homes < clean && near.money.homes > clean * (1 - AIR.loss)); assert.ok(near.airHomes > 0);
  S.buildings.at(-1).c = 0; S.buildings.at(-1).r = 0; assert.equal(E.compute(S).airLost, 0); S.buildings.at(-1).c = h.c - 2; S.buildings.at(-1).r = h.r; S.buildings.push({ id: 91, type: 'parc', c: h.c, r: h.r - 2, lvl: 1 }); assert.ok(E.compute(S).airLost < near.airLost);
});
