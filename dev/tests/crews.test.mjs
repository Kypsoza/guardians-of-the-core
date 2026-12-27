// Attente avant la découpe, rythme selon le fonds, nouveaux métiers, lieux à bâtir en ville, deuxième recette (0.6.14).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../src/core/economy.js';
import * as C from '../src/core/commands.js';
import * as K from '../src/core/crews.js';
import * as G from '../src/core/gaps.js';
import { BUILDINGS } from '../src/core/data.js';
import { ALTS } from '../src/core/chapters.js';
import { STEP_COST, newDecom } from '../src/core/decom.js';
import { TEXTS } from '../src/core/i18n.js';
import { ready } from '../src/core/tests.js';
import { pack, open } from '../src/core/save.js';
import { iterPage } from '../src/ui/iter.js';

const town = (k) => { const S = ready(JSON.parse(fs.readFileSync(new URL(`../assets/tests/${k}.json`, import.meta.url)))); E.step(S); return S; };
const run = (S, n) => { const ev = []; for (let i = 0; i < n; i += 1) ev.push(...E.step(S)); return ev; };
const emptied = () => { const S = town('reconversion'); S.done.push('d_vider'); S.decom = newDecom(); S.credits = 1e5; Object.assign(S.stock, { electronique: 40, outils: 60, beton: 90 }); S.flow = E.compute(S); return S; };
const put = (S, type) => { const b = { id: `z${S.buildings.length}`, type, c: 60, r: 60, lvl: 1 }; S.buildings.push(b); return b; };
const text = (h) => h.replace(/<[^>]*>/g, ' '); const bad = /undefined|NaN|\b(pq|dp|tm|pl|dm)_[a-z0-9_]+\b/;

test('Avant la découpe : trois préparations, puis le cœur s’ouvre', () => {
  const S = emptied(); assert.equal(C.projectState(S, 'd_coeur'), 'ferme'); assert.ok(C.startProject(S, 'd_coeur', 'a').error); assert.ok(!bad.test(text(iterPage(S, {})))); assert.match(iterPage(S, {}), /data-a="cutprep"/);
  const T = emptied(); T.stock.outils = 0; assert.equal(C.prepare(T, 'robots').error, 'matiere'); T.credits = 0; assert.equal(C.prepare(T, 'equipes').error, 'credits');
  for (const k of K.PREP_KEYS) assert.ok(C.prepare(S, k).ok, k); assert.ok(C.prepare(S, 'robots').error); assert.ok(K.drillOpen(S)); assert.match(iterPage(S, {}), /data-a="drill"/); const end = S.decom.prep.equipes; assert.ok(C.practise(S, 3).ok); assert.equal(S.decom.prep.equipes, end - 3 * K.DRILL); assert.ok(C.practise(S, 3).error, 'une seule fois');
  const ev = run(S, 305); assert.equal(ev.filter((e) => e.type === 'decoupe_prete').length, 1); assert.ok(K.prepDone(S)); assert.ok(!bad.test(text(iterPage(S, {})))); assert.ok(C.startProject(S, 'd_coeur', 'a').ok);
});
test('Une partie qui démontait déjà le cœur, ou qui l’a mis de côté, continue sans attendre', () => {
  const S = town('reconversion'); S.done.push('d_vider'); S.decom = newDecom(); S.project = 'd_coeur'; S.hold = 500; const T = open(pack(S, 'a')); assert.ok(K.prepDone(T)); run(T, 5); assert.ok(T.hold > 500 || T.project === 'd_coeur'); assert.equal(K.paceNow(T), 1);
  const U = emptied(); U.shelf = { d_coeur: { site: {}, hold: 300 } }; assert.equal(C.projectState(U, 'd_coeur'), 'pret'); const cash = U.credits; const f = U.iter.fund; assert.ok(C.startProject(U, 'd_coeur').ok); assert.equal(U.credits, cash); assert.equal(U.iter.fund, f);
});
test('Fonds trop petit : la ville ne paie rien, l’étape va moins vite', () => {
  const go = (fund) => { const S = town('reconversion'); S.iter.fund = fund; S.credits = 5000; assert.ok(C.startProject(S, 'd_vider', 'a').ok); assert.equal(S.credits, 5000); assert.equal(S.iter.fund, Math.max(0, fund - STEP_COST)); run(S, 60); assert.ok(!bad.test(text(iterPage(S, {})))); return S.hold; };
  const full = go(120000); const half = go(STEP_COST / 2); const none = go(0); assert.ok(full > 0); assert.ok(Math.abs(half / full - 0.75) < 0.03); assert.ok(Math.abs(none / full - 0.5) < 0.03);
});
test('Équipes : former pour garder, rappel, départ sans autre perte, et rien pendant une absence', () => {
  const S = emptied(); S.done.push('d_coeur'); const ev = run(S, 2); assert.ok(ev.some((e) => e.type === 'equipes_libres')); assert.equal(K.staffLeft(S), K.GROUPS); assert.ok(!bad.test(text(iterPage(S, {})))); const v = S.perk.ventes || 0; const cash = S.credits;
  assert.ok(C.retrain(S, 'export').ok); assert.equal(cash - S.credits, K.TRAIN); assert.ok(S.perk.ventes > v); assert.ok(C.retrain(S, 'x').error); const left = S.decom.staff.left; for (let i = 0; i < 50; i += 1) K.crewTick(S, 60, [], true); assert.equal(S.decom.staff.left, left);
  const out = []; for (let i = 0; i < K.STAY + 5; i += 1) K.crewTick(S, 1, out, false); assert.deepEqual(out.map((e) => e.type), ['equipes_bientot', 'equipes_parties']); assert.equal(out[1].n, 30); assert.ok(C.retrain(S, 'guide').error); assert.ok(E.perksOf(S).ventes > v, 'les formés restent'); assert.ok(!bad.test(text(iterPage(S, {}))));
  const T = emptied(); T.done.push('d_coeur'); run(T, 1); for (const k of K.TRADE_KEYS) assert.ok(C.retrain(T, k).ok); assert.equal(K.staffLeft(T), 0); assert.ok(K.pilotGain(T) > 1); const O = town('../../tests/parties/villes-0.6.11'); O.decom ??= newDecom(); run(O, 3); assert.ok(!O.decom.staff, 'terrain déjà rendu : rien ne s’ouvre');
});
test('Quatre lieux à bâtir en ville, un par étape, et l’université double les quartiers étudiants', () => {
  const S = town('reconversion'); for (const [k, id] of [['promenade', 'd_aimants'], ['civil', 'd_froid'], ['campus', 'd_batiments'], ['universite', 'd_terrain']]) { assert.equal(BUILDINGS[k].after, id); assert.ok(!C.available(S, k), k); S.done.push(id); assert.ok(C.available(S, k), k); const [p] = Object.keys(BUILDINGS[k].perk); const was = E.perksOf(S)[p] || 0; put(S, k); assert.ok((E.perksOf(S)[p] || 0) > was, k); assert.ok(TEXTS[k] && TEXTS[`d_${k}`]); }
  const a = G.hoodGain(S, 'etudiant', 0.5).savoir; S.buildings = S.buildings.filter((b) => b.type !== 'universite'); assert.equal(a, 2 * G.hoodGain(S, 'etudiant', 0.5).savoir);
});
test('Chaque usine a une deuxième recette qui produit, et le biogaz soulage les déchets', () => {
  for (const [k, d] of Object.entries(BUILDINGS)) if (d.cat === 'industrie' && d.out) assert.ok(ALTS[k] && TEXTS[`alt_${k}`], k);
  for (const k of ['atelier', 'outillage', 'usine_alu', 'plasturgie', 'usine_he', 'impression', 'biogaz', 'electrolyseur', 'serre', 'usine_d', 'usine_t', 'assemblage']) { const S = town('villes'); S.techs = [...new Set([...S.techs, ALTS[k].tech])]; const b = put(S, k); assert.ok(C.setAlt(S, b.id, true).ok, k); delete b.far; b.staff = 1; const d = E.def(b); for (const r of Object.keys(d.in || {})) S.stock[r] = 50; for (const r of Object.keys(d.out)) S.stock[r] = 0; const F = E.compute(S); const f = F.b.get(b.id); assert.ok(f && f.cap > 0, k); assert.ok(f.rate > 0 || (d.soft && f.causes.every((c) => c.k === 'surplus')), `${k} ${JSON.stringify(f.causes)}`); if (k === 'biogaz') { const cap = F.serv.dechets.cap; S.buildings.pop(); assert.ok(cap > E.compute(S).serv.dechets.cap); } }
});
