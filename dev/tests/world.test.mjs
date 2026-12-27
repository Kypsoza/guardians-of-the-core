// Zones, pays partenaires, métiers, niveaux et évènements du jeu complet.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { pack, open } from '../src/core/save.js';
import { walled, network, zoneOpen, zoneContent, suggest, mine, ZONES, terrain, placeError } from '../src/core/world.js';
import { BUILDINGS, LANDS, LAND_KEYS, PARTS, STAGES, RES, MAX_LEVEL, LEVEL, SCIENTISTS, N, zonePrice } from '../src/core/data.js';
import { zoneFor, hasLand, currentGoal, GOALS } from '../src/core/goals.js';

const rich = (seed = 7) => { const S = C.newGame({ village: true, seed }); S.credits = 1e6; S.relief = 1e9; return S; };
const add = (S, type, extra = {}) => { const p = suggest(S, type); assert.ok(p, type); S.roads = [...S.roads]; const b = { id: S.nextId++, type, ...p, lvl: 1, ...(BUILDINGS[type].homes ? { act: 1 } : {}), ...extra }; S.buildings.push(b); C.pave(S, b); C.relink(S); return b; };
const run = (S, s) => { const ev = []; for (let i = 0; i < s; i += 1) ev.push(...E.step(S)); return ev; };

test('Zones : on n\'achète que les voisines, le prix monte, et on ne bâtit que chez soi', () => {
  const S = rich(); const far = 0; assert.ok(!zoneOpen(S, far)); assert.equal(C.buyZone(S, far).error, 'zone'); assert.equal(C.nextZonePrice(S), zonePrice(0)); assert.equal(placeError(S, 'residence', 14, 14), 'zone');
  assert.ok(C.buyZone(S, 8).ok); assert.ok(zoneOpen(S, 7)); assert.ok(C.nextZonePrice(S) > zonePrice(0)); S.credits = 1e9; for (let i = 0; i < 40; i += 1) for (let z = 0; z < ZONES; z += 1) if (zoneOpen(S, z)) C.buyZone(S, z); assert.equal(S.zones.length, 32); assert.ok(mine(S, 0, 0) && mine(S, N - 1, N - 1));
});
test('Zones : chaque matière nouvelle se trouve à un achat du départ, et la zone conseillée en contient', () => {
  for (let seed = 1; seed <= 200; seed += 1) { const S = C.newGame({ village: true, seed }); for (const k of ['cuivre', 'charbon', 'sable']) { assert.ok(!hasLand(S, k)); const z = zoneFor(S, k); assert.ok(zoneContent(seed, z)[k] >= 6, `graine ${seed} ${k}`); } assert.ok(terrain(seed).filter((k) => k === 'champ').length > 40); }
});
test('Chaque matière a une usine, chaque pièce du chantier a son pays, avant l\'étape qui la demande', () => {
  for (const r of Object.keys(RES)) assert.ok(Object.values(BUILDINGS).some((d) => d.out?.[r] || d.waste?.[r]), r);
  STAGES.forEach((st, i) => { for (const r of Object.keys(st.need)) { const land = PARTS[r]?.land; if (land) assert.ok(LANDS[land].from <= i, `${st.id} ${land}`); else assert.ok(Object.values(BUILDINGS).some((d) => d.out?.[r] && (d.from || 0) <= i), `${st.id} ${r}`); } });
});
test('Pays : le directeur transforme les matières envoyées, sans dépasser le besoin du chantier', () => {
  const S = rich(); S.stage = 5; assert.equal(C.sign(S, 'usa').error, 'type'); assert.ok(C.sign(S, 'inde').ok); S.stock.acier = 80; S.stock.pieces = 40; const f = E.compute(S).b.get('p_paroi'); assert.ok(f.rate > 0.2); run(S, 600); assert.ok((S.site.paroi || 0) + S.stock.paroi > 2); assert.ok(S.stock.acier < 80);
  S.site.paroi = 54; S.stock.paroi = 0; assert.equal(E.awaited(S, 'paroi'), 0); assert.ok(E.compute(S).b.get('p_paroi').rate < 1e-6);
});
test('Pays : diriger soi-même partage la caisse, expédie les pièces, puis le directeur garde la cadence', () => {
  const S = rich(); S.stage = 5; C.sign(S, 'inde'); const { L } = C.takeLand(S, 'inde'); assert.equal(L.credits, S.credits); L.credits -= 1000; assert.equal(L.credits, S.credits); S.stock.acier = 90; S.stock.pieces = 60;
  const p = suggest(L, 'u_paroi'); for (const r of ['beton', 'acier']) L.stock[r] = 40; const b = C.build(L, 'u_paroi', p.c, p.r); assert.ok(b.ok, JSON.stringify(b)); C.pave(L, b.b); assert.equal(C.build(S, 'u_paroi', p.c, p.r).error, 'type'); run(S, 600); assert.ok(L.flow.r.paroi.made > 0.3, String(L.flow.r.paroi.made)); assert.ok(S.site.paroi > 2);
  const T = open(JSON.parse(JSON.stringify(pack(S, 'a')))); T.lands.inde.credits += 5; assert.equal(T.credits, S.credits + 5); C.leaveLand(S, 'inde'); assert.ok(S.partners.inde.keep.paroi > 0.2); assert.ok(L.buildings.length > 10);
});
test('Niveaux : dix niveaux, chacun utile, ouverts par la recherche', () => {
  const S = rich(); const b = add(S, 'cuisine'); for (const r of Object.keys(S.stock)) S.stock[r] = 0; let n = 1; const lab = { 4: 'env1', 6: 'env2', 9: 'env3' };
  while (n < MAX_LEVEL) { for (const r of ['pierre', 'beton', 'acier', 'outils', 'pieces', 'electronique']) S.stock[r] = 60; if (lab[n + 1]) { assert.equal(C.upgrade(S, b.id).error, 'recherche'); S.techs.push(lab[n + 1]); } const before = E.capOf(S, b); assert.ok(C.upgrade(S, b.id).ok, `niveau ${n + 1}`); assert.ok(E.capOf(S, b) > before); n += 1; }
  assert.equal(C.canUpgrade(S, b).error, 'max'); assert.ok(LEVEL.out(10) / LEVEL.jobs(10) > 1.3);
});
test('Mettre de côté : le chantier et les ventes laissent la matière', () => {
  const S = rich(); S.stage = 2; S.stock.beton = 12; C.setAside(S, 'beton', 12); C.setAutosell(S, 'beton', true); run(S, 120); assert.ok(S.stock.beton >= 11.9); C.setAside(S, 'beton', 0); run(S, 120); assert.ok(S.stock.beton < 1);
});
test('Métiers : les ingénieurs demandent clinique et vêtements', () => {
  const tradeOn = (S) => { S.flags.comptoir = true; return S; };
  const S = tradeOn(rich()); S.stage = 5; for (let i = 0; i < 6; i += 1) add(S, 'residence'); for (const k of ['ferme', 'cuisine', 'cuisine', 'marche']) add(S, k); const h = add(S, 'residence', { lvl: 2, act: 2 }); for (let i = 0; i < 3; i += 1) add(S, 'residence', { lvl: 2, act: 2 }); S.stock.repas = 100; S.flow = E.compute(S);
  assert.equal(E.promotionBlock(S, h, S.flow, true), 'mobilier'); S.stock.mobilier = 20; C.setAutobuy(S, 'mobilier', 20); assert.equal(E.promotionBlock(S, h, S.flow, true), 'vetements'); S.stock.vetements = 30; C.setAutobuy(S, 'vetements', 20); S.flow = E.compute(S); assert.equal(E.promotionBlock(S, h, S.flow, true), 'sante'); add(S, 'clinique'); S.flow = E.compute(S); assert.equal(E.promotionBlock(S, h, S.flow, true), null); for (const k of ['ferme', 'ferme', 'cuisine', 'cuisine', 'cuisine', 'marche', 'marche', 'biomasse', 'biomasse']) add(S, k); h.to = 3; run(S, 30); assert.equal(h.lvl, 3, S.climb); assert.ok(S.flow.hab[2] >= 10);
});
test('Évènements : annoncés cinq minutes avant, sans rien détruire', () => {
  const S = rich(); S.stage = 4; S.feedSite = false; const n = S.buildings.length; const ev = run(S, 3000); const a = ev.find((e) => e.type === 'annonce'); assert.ok(a); assert.ok(ev.some((e) => e.type === 'debut')); assert.ok(ev.some((e) => e.type === 'fin')); assert.equal(S.buildings.length, n); assert.equal(S.stage, 4);
});
test('Dernière étape : elle attend trente scientifiques et une centrale', () => {
  const S = rich(); S.stage = 11; for (const [r, q] of Object.entries(STAGES[11].need)) S.site[r] = q; run(S, 10); assert.equal(S.stage, 11); add(S, 'centrale'); S.sat.savoirs = 1; for (let i = 0; i < Math.ceil(SCIENTISTS / 25) + 2; i += 1) add(S, 'residence', { lvl: 4, act: 4 }); run(S, 10); assert.equal(S.stage, 12); assert.equal(E.stageOf(S), null); run(S, 30);
});
test('Objectifs : ils mènent jusqu\'au tokamak terminé', () => { const S = rich(); S.stage = 12; S.goal = GOALS.findIndex((g) => g.id === 'j12'); assert.equal(currentGoal(S).id, 'x_derniere'); S.goal = GOALS.length; assert.equal(currentGoal(S), null); assert.equal(LAND_KEYS.length, 7); });
test('Pause des autres territoires : seul le pays affiché avance, sans matière gratuite', () => {
  const S = rich(); S.stage = 5; C.sign(S, 'inde'); const { L } = C.takeLand(S, 'inde'); const p = suggest(L, 'u_paroi'); for (const r of ['beton', 'acier']) L.stock[r] = 40; C.pave(L, C.build(L, 'u_paroi', p.c, p.r).b); for (const r of Object.keys(L.stock)) L.stock[r] = 0;
  const all = (r) => S.stock[r] + L.stock[r]; S.stock.acier = 90; S.stock.pieces = 60; S.focus = 'inde'; const t0 = S.time, l0 = L.time; const was = all('acier'); run(S, 300); assert.equal(S.time, t0); assert.equal(L.time, l0 + 300); assert.ok(S.stock.paroi > 0); assert.ok(all('acier') < was);
  S.focus = ''; const l1 = L.time; const held = L.stock.acier; run(S, 60); assert.equal(S.time, t0 + 60); assert.equal(L.time, l1); assert.equal(L.stock.acier, held);
  E.catchUp(S, 600); assert.ok(L.time > l1); assert.equal(S.focus, ''); S.focus = null; run(S, 5); assert.ok(S.time > t0 + 600);
  S.focus = 'inde'; assert.ok(E.advance(S, undefined, 20).seconds <= 20);
});
test('Difficulté : un manque long vide la ville en mode exigeant, pas en mode normal, et une correction ramène tout le monde', () => {
  const low = {}; for (const mode of ['detente', 'normal', 'expert']) { const S = C.newGame({ village: true, seed: 7, mode }); S.credits = 1e6; S.relief = 1e9; const cook = S.buildings.filter((b) => BUILDINGS[b.type].out?.repas); for (const b of cook) b.paused = true; S.stock.repas = 0; const ev = run(S, 900); low[mode] = S.occ; assert.equal(ev.some((e) => e.type === 'depart'), mode === 'expert'); for (const b of cook) b.paused = false; S.stock.ble = 60; S.stock.repas = 60; run(S, 600); assert.ok(S.occ > 0.95, mode); }
  assert.ok(low.expert < 0.35 && low.normal >= 0.6 && low.detente >= 0.8, JSON.stringify(low));
});

test('Ville fermée : le jeu trouve le bâtiment qui bouche le passage', () => {
  const S = C.newGame({ village: false, seed: 7 }); assert.ok(walled(S, 'residence')); S.credits = 1e7; const p = suggest(S, 'residence'); const free = walled(S, 'residence'); assert.deepEqual(free.ids, []); assert.ok(p);
  const roads = new Set(S.roads); const ring = new Set(); for (const k of [...network(S.roads)]) for (const d of [1, -1, N, -N]) if (!roads.has(k + d)) ring.add(k + d); let id = 5000; for (const k of ring) S.buildings.push({ id: id++, type: 'residence', c: k % N, r: Math.floor(k / N), lvl: 1, act: 1, w: 1 });
  assert.equal(suggest(S, 'residence'), null); const w = walled(S, 'residence'); assert.equal(w.ids.length, 1); S.buildings = S.buildings.filter((b) => b.id !== w.ids[0]); assert.ok(suggest(S, 'residence'));
});
