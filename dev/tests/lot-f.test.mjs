// Lot F du GDD R3 : trois horizons, anneau, finale et essais, centrales sous contrat.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises';
import * as C from '../src/core/commands.js'; import * as E from '../src/core/economy.js'; import * as Store from '../src/core/save.js'; import * as Fr from '../src/core/fret.js'; import * as Pa from '../src/core/pacts.js'; import * as Na from '../src/core/nations.js';
import { ready } from '../src/core/tests.js'; import { RES_KEYS, PARTS, LANDS } from '../src/core/data.js';

const raw = await readFile(new URL('../assets/tests/villes.json', import.meta.url), 'utf8'); const near = (a, b, e = 1e-6, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} ≠ ${b}`);
const world = () => { const R = ready(JSON.parse(raw)); R.credits = 1e6; R.pr = 5000; R.tradeVersion = 2; for (const k of Object.keys(LANDS)) { R.partners[k] = { mode: 'dir', lvl: 5, fret: true }; delete R.lands[k]; } R.reserve = Object.fromEntries(RES_KEYS.map((r) => [r, 0])); for (const r of RES_KEYS) if (!PARTS[r]) R.stock[r] = 1e5; R.flow = E.compute(R); return R; };
const run = (R, s, dt = 1, o = {}) => { const all = []; for (let i = 0; i < s; i += dt) all.push(...E.step(R, dt, o)); return all; };
const reload = (S) => { const T = Store.open(JSON.parse(JSON.stringify(Store.pack(S, 'd', 0)))); T.flow = E.compute(T); return T; };
const opt = { inde: 'eau', japon: 'usine', coree: 'stockage', russie: 'reserve', usa: 'calme', chine: 'budget' };

test('F04 les sept contrats avancent ensemble, sans ouvrir de ville, chacun avec sa décision', () => {
  const R = world(); for (const k of Na.NATION_KEYS) { assert.equal(Pa.pactState(R, k), 'pret'); assert.equal(Na.startNation(R, k).error, 'type', 'pas de prise en main dans une partie neuve'); assert.ok(Pa.startPact(R, k).ok); assert.ok(Fr.openLine(R, { to: k, ...Fr.preset(R, k) }).ok); }
  assert.equal(Object.keys(R.lands).length, 0); assert.equal(Pa.pactsOn(R).length, 7); assert.equal(Pa.pactBrake(R, 'usa').k, 'investisseur'); assert.equal(Pa.pactBrake(R, 'allemagne').k, 'vote');
  for (const [k, o] of Object.entries(opt)) { assert.equal(Pa.decideState(R, k), 'attend', k); assert.ok(Pa.decide(R, k, o).ok, k); assert.equal(Pa.decide(R, k, o).error, 'type'); } for (const k of ['lyon', 'munich', 'milan']) assert.ok(Pa.contribute(R, k).ok); for (const k of Na.NATION_KEYS) assert.equal(Pa.pactBrake(R, k), null, k);
  run(R, 1200, 5); for (const k of Na.NATION_KEYS) assert.ok(Pa.pactPart(R, k) > 0 || R.nationalContracts[k].step > 0, k); const T = reload(R); assert.deepEqual(T.nationalContracts, R.nationalContracts);
});
test('F04 cinq phases, primes uniques, cadeau, fin à trois, ville de l’énergie et relève', () => {
  const R = world(); R.flow = E.compute(R); const ks = ['inde', 'usa', 'coree', 'chine']; for (const k of ks) { Pa.startPact(R, k); Pa.decide(R, k, opt[k]); Fr.openLine(R, { to: k, ...Fr.preset(R, k) }); }
  const steps = Object.fromEntries(ks.map((k) => [k, 0])); let ends = 0; let last = 0; const paid = []; for (let i = 0; i < 4000 && ends < 4; i += 1) { for (const k of ks) { const P = R.nationalContracts[k]; const st = Pa.pactStage(R, k); if (st && i % 3 === 0) { for (const [r, q] of Object.entries(st.need)) P.site[r] = q; P.hold = st.hold || 0; } } for (const e of E.step(R, 1)) { if (e.type === 'pacte') steps[e.at] += 1; if (e.type === 'centrale') { ends += 1; paid.push(e.at); if (e.last) last += 1; } } }
  assert.deepEqual(Object.values(steps), [5, 5, 5, 5]); assert.equal(new Set(paid).size, 4); assert.equal(last, 1, 'une seule fin'); assert.equal(R.nat.done.length, 4); for (let i = 0; i < 4; i += 1) assert.ok(Na.pickGift(R, 'tech').ok); assert.equal(R.nat.pick, null); assert.equal(Pa.startPact(R, 'inde').error, 'type', 'jamais deux fois'); const cr = R.credits; E.step(R, 1); assert.ok(R.credits - cr < 5000); assert.ok(Fr.reconvert(R, 'inde').ok);
});
test('F04 une phase se construit vraiment avec ce que la ligne apporte ; le bilan de matière tombe juste', () => {
  const R = world(); Pa.startPact(R, 'chine'); Pa.decide(R, 'chine', 'renfort'); R.buildings.push({ id: 9901, type: 'gare', lvl: 1, c: null, r: null }); const w = Fr.preset(R, 'chine'); assert.ok(w.flow > 20); Fr.openLine(R, { to: 'chine', ...w }); let gone = 0; const b0 = Fr.everywhere(R, 'pierre'); let made = 0; for (let i = 0; i < 2400; i += 1) { E.step(R, 1); const f = R.flow.r.pierre; made += (f.made + (f.bought || 0)) / 60; gone += Object.entries(f.use).filter(([k]) => k !== 'fret').reduce((n, [, q]) => n + q, 0) / 60 + (f.used - Object.values(f.use).reduce((n, q) => n + q, 0)) / 60; if (R.nationalContracts.chine.step) break; }
  const P = R.nationalContracts.chine; assert.ok(P.step === 1 || Pa.pactPart(R, 'chine') > 0.5, `${P.step} ${Pa.pactPart(R, 'chine')}`); const used = P.step ? 200 : P.site.pierre || 0; near(Fr.everywhere(R, 'pierre') + used, b0 + made - gone, 0.5, 'pierre');
});
test('F04 rien de mauvais n’arrive pendant une absence, et un aléa ne perd jamais une pièce', () => {
  const R = world(); Pa.startPact(R, 'russie'); Pa.startPact(R, 'japon'); const r = E.catchUp(R, 7200); assert.ok(!r.events.some((e) => e.type === 'pacte_alea')); assert.equal(R.nationalContracts.russie.t, 0); const was = JSON.stringify(R.nationalContracts.russie.site); run(R, 700); assert.ok(R.nationalContracts.russie.bad || R.nationalContracts.japon.bad); assert.equal(JSON.stringify(R.nationalContracts.russie.site), was);
});
