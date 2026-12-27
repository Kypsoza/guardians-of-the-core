// Carte de la 0.8.1 : vocation des zones, portée des mines, et reprise des parties commencées avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { migrate } from '../src/core/save.js';
import { LEND, lacking } from '../src/core/remap.js';
import { terrain, roleOf, zoneContent, suggest, ZONES, key, zoneOpen } from '../src/core/world.js';
import { MAP_KEYS, seedFor } from '../src/core/maps.js';
import { BUILDINGS, HOME_ZONES, N } from '../src/core/data.js';

const ORES = ['pierre', 'fer', 'cuivre', 'sable', 'charbon', 'gaz', 'uranium', 'bauxite', 'lithium', 'niobium', 'tungstene'];
const rich = (seed = 7) => { const S = C.newGame({ village: true, seed }); S.credits = 1e6; S.relief = 1e9; S.stage = 6; return S; };
const put = (S, type, c, r, extra = {}) => { const w = BUILDINGS[type].size || 2; const b = { id: S.nextId++, type, c, r, lvl: 1, ...(w !== 2 ? { w } : {}), ...extra }; S.buildings.push(b); C.relink(S); return b; };

test('Régions : un tiers de mines, un tiers de champs, un tiers de plaines, sans gisement hors des mines', () => {
  for (const map of MAP_KEYS) for (let i = 1; i <= 25; i += 1) {
    const seed = seedFor(map, i * 104729); const n = { depart: 0, mines: 0, champs: 0, plaine: 0 }; for (let z = 0; z < ZONES; z += 1) { const role = roleOf(seed, z); n[role] += 1; if (map === 'ile' || role === 'mines' || role === 'depart') continue; const has = zoneContent(seed, z); assert.ok(ORES.every((k) => !has[k]), `${map} ${seed} zone ${z} ${role} ${JSON.stringify(has)}`); }
    assert.deepEqual(n, { depart: HOME_ZONES.length, mines: 11, champs: 10, plaine: 11 });
  }
});
test('Régions : la moitié de la terre est loin de tout gisement', () => {
  for (let i = 1; i <= 8; i += 1) { const t = terrain(i * 37); const ore = []; t.forEach((k, j) => { if (ORES.includes(k)) ore.push([j % N, Math.floor(j / N)]); }); let land = 0; let calm = 0; t.forEach((k, j) => { if (k === 'eau' || ORES.includes(k)) return; land += 1; const c = j % N; const r = (j - c) / N; if (!ore.some(([x, y]) => Math.hypot(x - c, y - r) <= 6)) calm += 1; }); assert.ok(calm / land > 0.45, `${calm / land}`); }
});
test('Pollution : une mine s’arrête à 3 cases de son bord, une grosse usine va plus loin', () => {
  const S = rich(); S.buildings = []; put(S, 'mine_charbon', 30, 30); let m = E.airOf(S); assert.ok(m[key(33, 31)] > 0); for (let c = 36; c < 42; c += 1) assert.equal(m[key(c, 31)], 0, `case ${c}`);
  S.buildings = []; put(S, 'centrale', 30, 30, { w: 4 }); m = E.airOf(S); assert.ok(m[key(36, 31)] > 0);
});
test('Ancienne partie : une mine hors de son gisement est remboursée, des convois tiennent la ville 45 minutes', () => {
  const S = rich(); S.time = 5000; for (const t of ['entrepot', 'ferme', 'carriere']) { const p = suggest(S, t); C.pave(S, C.build(S, t, p.c, p.r).b); } const plain = [...Array(ZONES).keys()].find((z) => roleOf(7, z) === 'plaine' && zoneOpen(S, z)); S.zones = [plain]; const c = (plain % 6) * 12 + 4; const r = Math.floor(plain / 6) * 12 + 4; assert.notEqual(terrain(7)[key(c, r)], 'charbon'); const mine = put(S, 'mine_charbon', c, r); C.pave(S, mine); assert.ok(!mine.far); const n = S.buildings.length; const credits = S.credits; const quarry = S.buildings.find((b) => b.type === 'carriere').id;
  const raw = JSON.parse(JSON.stringify({ ...S, flow: undefined, undo: undefined })); delete raw.regions; const M = migrate(raw); assert.equal(M.buildings.length, n - 1); assert.ok(!C.find(M, mine.id)); assert.ok(C.find(M, quarry), 'une carrière bien placée reste'); assert.ok(M.credits >= credits + BUILDINGS.mine_charbon.cost); assert.deepEqual(M.flags.carte.lost, ['charbon']); assert.ok(M.stock.charbon >= 100);
  assert.ok(M.zfree >= 1, 'une zone offerte pour retrouver du charbon'); M.flow = E.compute(M); assert.equal(C.nextZonePrice(M), 0); const before = M.stock.charbon; M.stock.charbon = 0; for (let i = 0; i < 60; i += 1) E.step(M, 1); assert.ok(M.stock.charbon > 5 && before > 0); assert.ok(Array.isArray(lacking(M)));
  let end = 0; for (let i = 0; i < LEND / 3 + 5; i += 1) if (E.step(M, 3).some((e) => e.type === 'convois_fin')) end += 1; assert.equal(end, 1); assert.ok(!M.lend);
  const again = migrate(JSON.parse(JSON.stringify({ ...M, flow: undefined, undo: undefined }))); assert.equal(again.buildings.length, M.buildings.length, 'une seule fois');
});
test('Ville de la 0.6.11 : tout ce qui part est remboursé, et la ville ne se vide pas pendant les convois', () => {
  const old = JSON.parse(readFileSync(new URL('./parties/villes-0.6.11.json', import.meta.url))); const S = migrate(structuredClone(old)); const x = S.flags.carte; assert.ok(x.n >= 0 && S.credits >= old.credits);
  let pop = 0; for (let i = 0; i < 900; i += 1) { E.step(S, 1); if (i === 60) pop = S.flow.pop; } assert.ok(S.flow.pop >= pop * 0.95, `${pop} → ${S.flow.pop}`); assert.ok(Number.isFinite(S.credits) && S.credits > 0);
});
test('Pollution : chaque bâtiment a sa force et sa zone, et la carte suit ce que le jeu annonce', () => {
  const far = (type) => { const S = rich(); S.buildings = []; const w = BUILDINGS[type].size || 2; const b = put(S, type, 30, 30, { w }); delete b.far; const m = E.airOf(S); let n = 0; while (m[key(30 + w + n, 30 + Math.floor(w / 2))] > 0) n += 1; return { n, top: m[key(30 + w, 31)] }; };
  const wood = far('menuiserie'); const cement = far('cimenterie'); assert.equal(E.smokeOf('menuiserie'), 2); assert.equal(E.smokeOf('cimenterie'), 6); assert.ok(cement.top > wood.top * 8, `${cement.top} ${wood.top}`);
  for (const [type, d] of Object.entries(BUILDINGS)) if (d.poll > 0) { const x = E.smokeOf(type); assert.ok(x >= 1 && x <= 6, type); const n = far(type).n; assert.ok(Math.abs(n - x) <= 1, `${type} annonce ${x}, atteint ${n}`); if (E.dirtOf(d.poll) === 'soft') assert.ok(x <= 2, type); }
});
