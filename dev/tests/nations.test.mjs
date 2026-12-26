// Centrales des pays, start-up et centres de données : règles propres, cadeaux, sauvegardes et textes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import * as Na from '../src/core/nations.js';
import * as Su from '../src/core/startups.js';
import * as Ui from '../src/ui/nations.js';
import { sitePanel, worldPanel, buildPanel } from '../src/ui/panels.js';
import { projectsPage } from '../src/ui/after.js';
import { STAGES, BUILDINGS, RES } from '../src/core/data.js';
import { EXPERTS } from '../src/core/atlas.js';
import { TEXTS, t } from '../src/core/i18n.js';
import { ready } from '../src/core/tests.js';
import * as Store from '../src/core/save.js';

const raw = await readFile(new URL('../assets/tests/villes.json', import.meta.url), 'utf8');
const world = () => { const R = ready(JSON.parse(raw)); R.credits = 1e6; R.pr = 5000; R.flow = E.compute(R); return R; };
const start = (k) => { const R = world(); const r = Na.startNation(R, k); assert.ok(r.ok, `${k} ${JSON.stringify(r.error)}`); return { R, L: r.L, N: R.nat.at[k] }; };
const run = (R, s) => { const all = []; for (let i = 0; i < s; i += 1) all.push(...E.step(R, 1)); return all; };
const fill = (L) => { const st = Na.natStage(L); for (const [r, q] of Object.entries(st.need)) L.site[r] = q; L.hold = st.hold || 0; };

test('Un pays à la fois : cinq étapes, un cadeau, puis le suivant ; la troisième centrale finit le jeu', () => {
  const R = world(); const gifts = ['tech', 'who', 'style']; const order = ['usa', 'inde', 'chine'];
  order.forEach((k, i) => {
    assert.ok(Na.startNation(R, k).ok); assert.equal(Na.startNation(R, 'japon').error, 'type'); const L = R.lands[k]; const seen = []; const bank = R.credits;
    for (let n = 0; n < 5; n += 1) { if (k === 'usa') Na.takeInvestor(L, 'calme'); fill(L); seen.push(...run(R, 2)); } assert.equal(seen.filter((e) => e.type === 'nation').length, 4); const end = seen.find((e) => e.type === 'centrale'); assert.equal(end.last, i === 2); assert.ok(R.credits > bank + 40000);
    assert.equal(R.nat.pick, k); assert.ok(Na.pickGift(R, gifts[i]).ok); assert.equal(R.nat.pick, null); assert.ok(Na.natDone(R, k));
  });
  assert.ok(E.perksOf(R).ventes >= 0.15); assert.equal(R.crew.anjali.lvl, 3); assert.equal(R.style, 'chine'); assert.ok(Na.setStyle(R, '').ok); assert.equal(Na.setStyle(R, 'usa').error, 'type');
  assert.ok(C.takeLand(R, 'inde').ok, 'une ville finie se rejoue'); assert.equal(Na.nationState(R, 'japon'), 'pret', 'les autres pays restent ouverts après la fin');
});
test('Le produit du pays : fabriqué sur place, jamais acheté ni vendu ailleurs', () => {
  for (const k of Na.NATION_KEYS) { const { R, L } = start(k); const r = Na.NATIONS[k].res; assert.ok(RES[r].nation); assert.ok(C.buy(R, r, 1).error); assert.ok(C.available(L, `x_${k}`), k); assert.ok(!C.available(R, `x_${k}`)); assert.ok(C.buy(L, 'acier', 1).error, 'pas de comptoir pendant le chantier'); assert.ok(BUILDINGS[`x_${k}`].out[r]); }
});
test('Chine : à temps une prime, en retard une rivale plus proche ; la nuit accélère', () => {
  const { R, L, N } = start('chine'); fill(L); assert.ok(run(R, 1).find((e) => e.type === 'nation').good); assert.equal(N.medals, 1); L.time = N.due + 1; const k = Su.rivalNow(R) || (run(R, 1), Su.rivalNow(R)); const p = R.starts[k].prog; assert.ok(run(R, 2).some((e) => e.type === 'nat_retard') || N.told); assert.ok(R.starts[k].prog >= p); fill(L); assert.ok(!run(R, 1).find((e) => e.type === 'nation').good);
  assert.ok(Na.nightShift(L).ok); assert.equal(Na.natCost(L), 1.3); assert.ok(Na.natPace(L, { type: 'cimenterie' }) > 1.19);
});
test('Japon : séisme annoncé, bâtiments renforcés épargnés, tout se répare', () => {
  const { R, L, N } = start('japon'); L.time = N.next - 30; assert.ok(run(R, 2).some((e) => e.type === 'nat_seisme_avant')); L.time = N.next + 1; const ev = run(R, 2); assert.ok(ev.some((e) => e.type === 'nat_seisme')); const n = L.buildings.filter((b) => b.hurt).length; assert.ok(n > 0); L.credits = 1e6; L.stock.beton = 900; L.stock.outils = 90; assert.equal(Na.healAll(L).n, n); assert.ok(!L.buildings.some((b) => b.hurt));
  L.stock.beton = 900; assert.ok(Na.reinforce(L).n > 0); while (Na.weak(L).length) { L.stock.beton = 900; assert.ok(Na.reinforce(L).ok); } L.time = N.next + 1; assert.equal(run(R, 2).find((e) => e.type === 'nat_abime').n, 0);
});
test('Corée, Russie et Inde : courant, froid et réservoir changent vraiment la partie', () => {
  { const { L } = start('coree'); assert.ok(Na.qualityOf({ ...L, flow: { power: { need: 100, ready: 90 } } }) < 0.3); assert.equal(Na.qualityOf({ ...L, flow: { power: { need: 100, ready: 130 } } }), 1); }
  { const { R, L, N } = start('russie'); L.time = N.cold + 1; assert.ok(run(R, 1).some((e) => e.type === 'nat_froid')); assert.equal(Na.natHome(L), 1.7); L.stock.bois = 50; assert.ok(Na.warmUp(L).ok); assert.equal(Na.natHome(L), 1.2); L.time = N.end + 1; run(R, 1); assert.equal(Na.natHome(L), 1); }
  { const { R, L, N } = start('inde'); N.level = 0; N.gate = 'ouvrir'; assert.equal(Na.natTrait(L, 'eau'), 0.55); assert.ok(Na.setGate(L, 'garder').ok); N.level = 99.9; N.rain = true; N.turn = L.time + 200; const ev = run(R, 60); assert.ok(ev.some((e) => e.type === 'nat_abime' && e.why === 'crue')); assert.equal(Na.setGate(L, 'zut').error, 'type'); }
});
test('États-Unis et Europe : sans investisseur ni majorité, rien n’est livré', () => {
  { const { L } = start('usa'); assert.equal(Na.natWait(L), 'investisseur'); assert.equal(Na.natCut(L), 0); const c = L.root.credits; assert.ok(Na.takeInvestor(L, 'presse').ok); assert.equal(L.root.credits, c + 15000); assert.equal(Na.natCut(L), 1); assert.ok(L.site.beton > 0); assert.equal(Na.takeInvestor(L, 'calme').error, 'type'); }
  { const { L, N } = start('allemagne'); assert.equal(Na.natWait(L), 'vote'); for (const k of Na.TOWNS) { const a = N.asks[k]; if (a.r) L.stock[a.r] = a.q; assert.ok(Na.convince(L, k).ok); } assert.equal(Na.natWait(L), ''); }
});
test('Convoi et absence : les camions arrivent, aucune règle ne frappe pendant l’absence', () => {
  const { R, L, N } = start('japon'); R.stock.beton = 100; const had = L.site.beton || 0; assert.ok(Na.sendGoods(R, 'beton').ok); assert.equal(Na.sendGoods(R, 'beton').error, 'type'); const ev = run(R, 95); assert.ok(ev.some((e) => e.type === 'nat_convoi')); assert.ok((L.site.beton || 0) > had + 50);
  const wait = N.next - L.time; const off = E.catchUp(R, 7200); assert.ok(!(off.events || []).some((e) => /seisme|abime/.test(e.type))); assert.ok(L.buildings.every((b) => !b.hurt)); assert.ok(Math.abs(N.next - L.time - wait) < 5 || N.next > L.time);
});
test('Start-up : miser, vendre, racheter ; un prototype raté apprend toujours quelque chose', () => {
  const R = world(); run(R, 1); assert.ok(Su.invest(R, 'petit').ok); assert.equal(Su.early(R, 'petit').error, 'type'); R.starts.petit.prog = 60; assert.ok(Su.early(R, 'petit').ok); assert.equal(Su.early(R, 'petit').error, 'type'); const w = Su.wantOf(R, 'ruban'); R.stock[w.r] = w.q; assert.equal(Su.sellTo(R, 'ruban').credits, w.credits); assert.ok(Su.wantOf(R, 'ruban').wait > 0); assert.ok(Su.buyOut(R, 'pistons').ok); assert.notEqual(Su.rivalNow(R), 'petit');
  let win = 0; let lose = 0; for (const k of Su.STARTUP_KEYS) for (let i = 0; i < 12 && !R.starts[k].on; i += 1) { R.starts[k].prog = 99.999; const pr = R.pr; const e = run(R, 1).find((x) => x.type.startsWith('proto_') && x.k === k); if (!e) continue; if (e.type === 'proto_ok') win += 1; else { lose += 1; assert.ok(R.pr >= pr + 40); } } assert.equal(win, 4); assert.ok(lose > 0);
});
test('Centre de données : payé en entier sans coupure, réduit sinon', () => {
  const R = world(); assert.ok(Su.takeCentre(R, 'petit').ok); assert.equal(Su.takeCentre(R, 'grand').error, 'type'); const need = R.flow.power.need; assert.ok(Su.dropCentre(R).ok); assert.ok(R.flow.power.need < need - 50); Su.takeCentre(R, 'petit'); const e = run(R, 482).find((x) => x.type === 'centre_fin'); assert.ok(e.credits > 0); if (e.good) assert.equal(e.credits, Su.CENTRES.petit.pay);
});
test('Sauvegarde : une centrale en cours reprend au même point, un ancien projet est remboursé', async () => {
  const { R } = start('japon'); run(R, 30); const env = Store.pack(R, 'x'); const T = Store.open(JSON.parse(JSON.stringify(env))); T.flow = E.compute(T); assert.equal(T.nat.now, 'japon'); const L = T.lands.japon; assert.equal(L.root, T); L.flow = E.compute(L); assert.ok(Na.natStage(L)); const a = JSON.stringify(run(T, 30).map((e) => e.type)); assert.equal(a, JSON.stringify(run(R, 30).map((e) => e.type)));
  const old = JSON.parse(await readFile(new URL('./parties/villes-0.6.11.json', import.meta.url), 'utf8')); delete old.nat; old.project = 'helice'; const r0 = 'acier'; old.site = { [r0]: 10 }; const was = old.credits; const N = ready(old); assert.equal(N.project, null); assert.ok(N.credits > was); assert.deepEqual(N.nat.done, []); assert.ok(N.done.includes('maree')); assert.equal(Na.natHelp(N, 'japon'), 0.75);
});
test('Fiches et textes : tout s’écrit, dans chaque pays et à chaque étape', () => {
  const bad = /undefined|NaN|\{[a-z]\}/; const look = (h, k) => { assert.ok(!bad.test(h), `${k} ${h.match(bad)?.index} ${h.slice(Math.max(0, h.search(bad) - 90), h.search(bad) + 40)}`); };
  const keys = [...Na.NATION_KEYS.flatMap((k) => [`nn_${k}`, `nr_${k}`, `nrd_${k}`, `nf_${k}`, `x_${k}`, `d_x_${k}`, `r_${Na.NATIONS[k].res}`, Na.NATIONS[k].who, ...Object.keys(Na.NATIONS[k].tech).map((p) => `k_${p}`)]), ...Na.NAT_STEPS.flatMap((s) => [`ns_${s.id}`, `nsd_${s.id}`]), ...Su.STARTUP_KEYS.flatMap((k) => [`su_${k}`, `su_${k}_d`, ...Object.keys(Su.STARTUPS[k].perk).map((p) => `k_${p}`)]), ...Object.keys(EXPERTS), 'e_sur_place', 'e_points']; for (const k of keys) assert.ok(TEXTS[k], k);
  for (const k of Na.NATION_KEYS) { const { R, L, N } = start(k); run(R, 5); for (let n = 0; n < 5; n += 1) { const ui = { cat: 'produits', prod: '', prefs: {} }; look(sitePanel(L, ui).body, `${k}${n}`); look(worldPanel(R, ui, k).body, k); look(buildPanel(L, ui, () => '').body, k); look(projectsPage(R), k); if (k === 'usa') Na.takeInvestor(L, 'inventeur'); fill(L); run(R, 1); } assert.equal(N.step, 5); look(Ui.giftModal(R), k); look(Ui.startsPage(R), k); assert.ok(Ui.gridLines(R).includes('glowline')); }
  const R = world(); look(Ui.centresBox(R), 'centres'); Su.takeCentre(R, 'grand'); look(Ui.centresBox(R), 'centres'); assert.ok(t('we_4').length > 5); assert.equal(R.stage, STAGES.length);
});
