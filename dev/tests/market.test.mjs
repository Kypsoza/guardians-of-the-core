import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import * as M from '../src/core/market.js';
import * as X from '../src/core/exports.js';
import { BUILDINGS, RES, RES_KEYS, STAGES } from '../src/core/data.js';
import { migrate } from '../src/core/save.js';
import { TEXTS } from '../src/core/i18n.js';

const town = (f = '../../tests/parties/villes-0.6.11') => { let S = JSON.parse(readFileSync(new URL(`../assets/tests/${f}.json`, import.meta.url), 'utf8')); if (typeof S.state === 'string') S = JSON.parse(S.state); S = migrate(S); S.flow = E.compute(S); return S; };
const run = (S, n) => { const ev = []; for (let i = 0; i < n; i += 1) ev.push(...(E.step(S, 1) || [])); return ev; };

test('Marché : vendre beaucoup fait baisser le prix, puis il remonte tout seul', () => {
  const S = town(); const before = S.market.p.mobilier || 0; for (let i = 0; i < 20; i += 1) { S.stock.mobilier = 500; C.sell(S, 'mobilier', 200); } const low = S.market.p.mobilier; assert.ok(low < before - 0.1, `${before} ${low}`);
  S.autosell = {}; S.buildings.forEach((b) => { if (BUILDINGS[b.type].out?.mobilier) b.paused = true; }); S.flow = E.compute(S); run(S, 1200); assert.ok(S.market.p.mobilier > low + 0.05);
});
test('Marché : le prix reste toujours dans des bornes, et acheter coûte plus que vendre', () => {
  const S = town(); for (let i = 0; i < 40; i += 1) { run(S, 60); for (const r of RES_KEYS) if (RES[r].sale) { const l = M.levelOf(S, r); assert.ok(l > 0.4 && l < 2, `${r} ${l}`); assert.ok(E.buyPrice(S, r) > E.priceOf(S, r), r); } }
});
test('Marché : aucun gain à vendre puis racheter, même à fond', () => {
  const S = town(); S.stock.acier = 100; const c = S.credits; for (let i = 0; i < 30; i += 1) { C.sell(S, 'acier', 50); C.buy(S, 'acier', 50); } assert.ok(S.credits <= c);
});
test('Marché : chaque explication nomme une ville qui a un nom', () => {
  const S = town(); let n = 0; for (let i = 0; i < 30; i += 1) { run(S, 120); for (const r of RES_KEYS) { const w = M.why(S, r); if (w) { n += 1; assert.ok(TEXTS[`tw_${w.town}`], w.town); } } } assert.ok(n > 0);
});
test('Contrats : trois livraisons payées, confiance gagnée, cadeau à la deuxième', () => {
  const S = town(); let gift = 0; for (let k = 0; k < 2; k += 1) { assert.ok(C.startDeal(S, 'tempete').ok); const ev = []; for (let i = 0; i < 3000 && S.deals.run; i += 1) { for (const r of RES_KEYS) if (S.stock[r] < 400) S.stock[r] = 400; ev.push(...(E.step(S, 1) || [])); }
    assert.equal(ev.filter((e) => e.type === 'livraison').length, 3); assert.ok(ev.filter((e) => e.type === 'livraison').every((e) => e.credits > 0)); gift += ev.filter((e) => e.type === 'contrat' && e.gift).length; assert.equal(X.trustOf(S, 'tempete'), k + 1); assert.equal(X.clientState(S, 'tempete'), 'pause'); S.time = S.deals.rest.tempete + 1; }
  assert.equal(gift, 1); assert.deepEqual(S.deals.gifts, ['tempete']);
});
test('Contrats : un retard coûte de la confiance et une part du prix, jamais le contrat', () => {
  const S = town(); C.startDeal(S, 'tempete'); S.deals.trust.tempete = 2; const R = S.deals.run; for (const r of ['repas', 'bois']) S.stock[r] = 0; S.deals.run.left = 1; S.buildings.forEach((b) => { if (BUILDINGS[b.type].out) b.paused = true; }); S.flow = E.compute(S); const ev = run(S, 3);
  assert.equal(ev.filter((e) => e.type === 'retard').length, 1); assert.equal(X.trustOf(S, 'tempete'), 1); assert.ok(S.deals.run === R && R.late); assert.ok(C.dropDeal(S).ok); assert.equal(X.trustOf(S, 'tempete'), 0);
});
test('Contrats : la commande signée ne change pas si la ville grandit', () => {
  const S = town(); C.startDeal(S, 'tempete'); const a = JSON.stringify(X.legNow(S)); S.flow.pop *= 3; assert.equal(JSON.stringify(X.legNow(S)), a);
});
test('Contrats : tous les produits demandés se fabriquent, et chaque client a ses textes', () => {
  for (const k of X.CLIENT_KEYS) { for (const l of X.CLIENTS[k].legs) for (const r of Object.keys(l)) assert.ok(Object.values(BUILDINGS).some((d) => d.out?.[r]), r); for (const x of ['cl_', 'cd_', 'gf_']) assert.ok(TEXTS[x + k], x + k); }
});
test('Matières : tout ce que le chantier demande se fabrique avant l’étape qui en a besoin', () => {
  STAGES.forEach((s, i) => { for (const r of Object.keys(s.need)) assert.ok(Object.values(BUILDINGS).some((d) => d.out?.[r] && (d.from || 0) <= i), `${s.id} ${r}`); });
});
test('Parties en cours : rien ne bouge, l’étape en route garde ses besoins', () => {
  for (const f of ['villes', 'anneau', 'debut', 'pays']) { const old = town(f); delete old.market; delete old.skip; const S = migrate(JSON.parse(JSON.stringify({ ...old, flow: undefined }))); assert.ok(S.market, f); assert.equal(S.skip, S.stage); assert.ok(S.buildings.length); const again = migrate(JSON.parse(JSON.stringify({ ...S, flow: undefined }))); assert.equal(again.buildings.length, S.buildings.length); assert.equal(again.skip, S.skip); }
});
