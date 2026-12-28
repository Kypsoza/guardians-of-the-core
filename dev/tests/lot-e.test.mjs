// Lot E du GDD R3 : fret international, modes de transport, réserves, partenaires, Inde, Russie, absence.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as C from '../src/core/commands.js'; import * as E from '../src/core/economy.js'; import * as Store from '../src/core/save.js'; import * as Fr from '../src/core/fret.js';
import { LANDS, PARTS, RES_KEYS, STAGES } from '../src/core/data.js';

const LAND = Object.keys(LANDS); const near = (a, b, e = 1e-6, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} ≠ ${b}`);
const game = (stage = 5) => { const S = C.newGame({ seed: 7, open: true }); delete S.prep; delete S.paid; S.stage = stage; S.credits = 1e6; S.feedSite = false; for (const r of RES_KEYS) S.stock[r] = PARTS[r] ? 0 : 5000; S.reserve = Object.fromEntries(RES_KEYS.map((r) => [r, 0])); S.flow = E.compute(S); return S; };
const reload = (S) => Store.open(JSON.parse(JSON.stringify(Store.pack(S, 'd', 0))));
const run = (S, s, dt = 1) => { const ev = []; for (let i = 0; i < s; i += dt) ev.push(...E.step(S, dt)); return ev; };
const sign = (S, ...l) => { const n = S.stage; S.stage = 8; for (const k of l) assert.ok(C.sign(S, k).ok); S.stage = n; }; const equip = (S, type) => { S.buildings.push({ id: 900 + S.buildings.length, type, lvl: 1, c: null, r: null }); };
/** Bilan d'une pièce : ce qui existe est ce qui a été fait, moins ce que d'autres pièces ont mangé. */
const balance = (S, r, from) => { let used = 0; for (const p in PARTS) if (PARTS[p].in[r]) used += (S.made[p] || 0) * PARTS[p].in[r] / PARTS[p].out; return from - used; };

test('E01 une ligne charge, voyage, livre une fois, rapporte les pièces ; une destination pleine garde le reste à quai', () => {
  const S = game(); sign(S, 'inde'); assert.ok(S.partners.inde.fret); assert.equal(Fr.forecast(S, 'inde').brake, 'ligne'); run(S, 60); near(S.stock.paroi, 0); const steel = S.stock.acier;
  const w = Fr.preset(S, 'inde'); assert.equal(w.mode, 'public'); const r = Fr.openLine(S, { to: 'inde', ...w }); assert.ok(r.ok); assert.equal(Fr.openLine(S, { to: 'inde', mode: 'public' }).error, 'fret_deja');
  run(S, 25); assert.equal(S.manifests.length, 1); const x = S.manifests[0]; assert.ok(x.goods.acier > 0 && x.leg === 'aller' && x.end > S.time); near(steel - S.stock.acier, x.goods.acier + (r.l.load.acier || 0), 1e-6, 'débité une seule fois');
  assert.equal(Fr.stockOf(S, 'inde').acier || 0, 0); run(S, 1500); assert.ok(S.stock.paroi >= 1, 'les parois reviennent'); assert.equal(S.stock.paroi % 1, 0, 'pièces entières'); for (const r2 of ['acier', 'pieces']) near(Fr.everywhere(S, r2), balance(S, r2, 5000), 1e-6, r2);
  // suspendue : le voyage en cours finit, plus rien ne part, le quai rend sa marchandise
  Fr.editLine(S, r.l.id, { on: false }); near(Object.values(r.l.load).reduce((a, b) => a + b, 0), 0); const n = r.l.runs; run(S, 700); assert.equal(r.l.runs, n); assert.equal(S.manifests.length, 0); near(Fr.everywhere(S, 'acier'), balance(S, 'acier', 5000));
  // destination pleine : le reliquat attend et garde le véhicule
  Fr.editLine(S, r.l.id, { on: true, n: 1, goods: { acier: 30 } }); Fr.stockOf(S, 'inde').acier = 1e4; S.partners.inde.off = true; const ev = run(S, 400); assert.ok(ev.some((e) => e.type === 'fret_quai')); const q = S.manifests.find((y) => y.leg === 'quai'); assert.ok(q.goods.acier > 0); const runs = r.l.runs; run(S, 600); assert.equal(r.l.runs, runs, 'le véhicule reste occupé');
  Fr.stockOf(S, 'inde').acier = 0; run(S, 60); assert.ok(!S.manifests.some((y) => y.leg === 'quai')); assert.ok(Fr.closeLine(S, r.l.id).ok); run(S, 400); assert.equal(S.manifests.length, 0);
  const T = reload(S); assert.deepEqual(T.freightLines, S.freightLines); assert.deepEqual(T.partnerStocks, S.partnerStocks);
});

test('E01 fin du contrat : les envois s’arrêtent, la dernière pièce arrive, le site peut se reconvertir', () => {
  const S = game(); S.site = {}; sign(S, 'inde'); for (const r of LANDS.inde.lines) S.stock[r] = E.awaited(S, r) - 2; const l = Fr.openLine(S, { to: 'inde', mode: 'public', n: 2 }).l; const ev = run(S, 2400); assert.equal(ev.filter((e) => e.type === 'fret_fini').length, 1);
  assert.equal(S.stock.paroi, E.awaited(S, 'paroi')); const n = l.runs; run(S, 600); assert.equal(l.runs, n, 'plus aucun envoi'); assert.ok(Fr.reconvert(S, 'inde').ok); run(S, 1500); assert.ok(l.runs > n); assert.ok(S.flow.money.abroad > 0); assert.ok(Fr.stockOf(S, 'inde').poutre >= 0);
});

test('E02 cinq moyens : transporteur public d’abord, puis camion, train, navire, avion', () => {
  const S = game(); sign(S, ...LAND); assert.deepEqual(Fr.MODE_KEYS.filter((k) => Fr.modeState(S, k, Fr.HOME, 'inde') === 'ok'), ['public']); assert.equal(Fr.modeState(S, 'camion', Fr.HOME, 'allemagne'), 'ok'); assert.equal(Fr.modeState(S, 'camion', Fr.HOME, 'japon'), 'pays');
  for (const [k, type, land] of [['train', 'gare', 'russie'], ['navire', 'port', 'japon'], ['avion', 'aeroport', 'usa']]) {
    assert.equal(Fr.modeState(S, k, Fr.HOME, land), 'equipement'); assert.equal(Fr.openLine(S, { to: land, mode: k }).type, type); equip(S, type); assert.equal(Fr.modeState(S, k, Fr.HOME, land), 'ok'); S.partners[land].lvl = 5; const l = Fr.openLine(S, { to: land, mode: k, n: 1 }).l; run(S, 21); const x = Fr.trips(S, l.id)[0]; assert.ok(x, k); const q = Object.values(x.goods).reduce((a, b) => a + b, 0); assert.ok(q > 0 && q <= Fr.MODES[k].cap + 1e-6, `${k} ${q}`); assert.equal(x.end - x.at, Fr.MODES[k].every / 2);
  }
  S.buildings = S.buildings.filter((b) => b.type !== 'gare'); const l = Fr.mainLine(S, 'russie'); const n = l.runs; run(S, 600); assert.equal(l.runs, n, 'sans gare, plus de départ'); assert.ok(Fr.editLine(S, l.id, { mode: 'public' }).ok); run(S, 400); assert.ok(l.runs > n);
});

test('E03 un bien protégé ne part pas, et une unité ne sert jamais deux fois', () => {
  const S = game(); sign(S, 'inde'); S.stock.acier = 100; S.stock.pieces = 100; S.reserve.acier = 40; S.aside = { pieces: 95 }; const l = Fr.openLine(S, { to: 'inde', mode: 'public', n: 2 }).l; run(S, 1500);
  assert.ok(S.stock.acier >= 40 - 1e-6, `${S.stock.acier}`); assert.ok(S.stock.pieces >= 95 - 1e-6); const s = Fr.shares(S, 'acier'); near(s.keep, 40, 1e-6); near(s.free, s.all - 40); Fr.editLine(S, l.id, { min: { acier: 80 } }); S.stock.acier = 90; const was = S.stock.acier; run(S, 900); assert.ok(S.stock.acier >= 80 - 1e-6 && S.stock.acier < was + 1);
  // vente automatique et ligne dans le même pas : le bilan tombe juste
  const T = game(); sign(T, 'inde'); equip(T, 'comptoir'); T.stock.acier = 300; T.autosell = { acier: true }; T.reserve.acier = 0; Fr.openLine(T, { to: 'inde', mode: 'public', n: 2 }); let sold = 0; for (let i = 0; i < 900; i += 1) { E.step(T, 1); sold += (T.flow.r.acier.use.vente || 0) / 60; } near(Fr.everywhere(T, 'acier') + sold, balance(T, 'acier', 300), 1e-6);
  assert.equal(E.partnersOf(T).length, 0, 'aucun ancien prélèvement'); assert.ok(!T.flow.r.acier.use.pays);
});

test('E04 les sept sites : cadence, frein, choix chiffrés, prévisions, et aucune autre ville à gérer', () => {
  const S = game(); sign(S, ...LAND); for (const k of LAND) {
    assert.equal(C.takeLand(S, k).error, 'type'); const w = Fr.preset(S, k); assert.ok(Fr.openLine(S, { to: k, ...w }).ok); const f = Fr.forecast(S, k); assert.ok(['atelier', 'transport', 'matiere', 'demande'].includes(f.brake), `${k} ${f.brake}`); for (const x of f.lines) assert.ok(x.cap > 0 && x.eta >= 0);
    for (const at of Fr.PICK_AT) { assert.equal(Fr.PICKS[k][at].length, 2); assert.equal(Fr.pickState(S, k, at), 'plus_tard'); } S.partners[k].lvl = 6; const o = Fr.PICKS[k][3][0]; const g = Fr.pickGain(S, k, 3, o); assert.ok(g.gain >= -1e-6, `${k} ${o} ${g.gain}`); assert.ok(Fr.pick(S, k, 3, o).ok); assert.equal(Fr.pick(S, k, 3, Fr.PICKS[k][3][1]).error, 'type', 'une seule option');
  }
  assert.equal(Object.keys(S.lands).length, 0); run(S, 1200, 5); const T = reload(S); T.flow = E.compute(T); for (const k of LAND) assert.deepEqual(Fr.forecast(T, k).lines.map((x) => x.r), LANDS[k].lines);
});

test('E05 Inde : trente places toutes les cinq minutes suffisent au niveau 1, pas au niveau 5', () => {
  const S = game(); sign(S, 'inde'); const F = (lvl, picks, n = 1) => { S.partners.inde.lvl = lvl; S.partners.inde.picks = picks; S.freightLines = []; Fr.openLine(S, { to: 'inde', mode: 'public', n }); return Fr.forecast(S, 'inde'); };
  const a = F(1); near(a.lines[0].cap, 0.28, 0.02); near(a.haul, 1); assert.equal(a.brake, 'atelier'); const unit = a.lines[0].cap / 0.28; const b = F(5); near(b.lines[0].cap / unit, 0.56, 0.01); near(b.haul * unit, 0.6, 0.02); near(b.lines[0].rate, 0.336, 0.01); assert.equal(b.brake, 'transport');
  const c = F(5, { 3: 'local' }); near(c.lines[0].rate, 0.42, 0.012); assert.equal(c.brake, 'transport'); near(c.total / b.total, 0.8, 1e-6); const d = F(5, {}, 2); near(d.haul, 1); assert.equal(d.brake, 'atelier');
  // et la simulation donne la cadence annoncée, réserves vides
  F(5); run(S, 1500); const n = S.made.paroi; run(S, 3000); near((S.made.paroi - n) / 50, 0.336, 0.03);
});

test('E06 Russie : quarante supraconducteurs avant le Japon, livraison directe, arbitrage américain', () => {
  const S = game(5); sign(S, 'russie'); Fr.openLine(S, { to: 'russie', mode: 'public', n: 2 }); assert.ok(Fr.left(S, 'conducteur') > 40); run(S, 2700); assert.ok(S.stock.conducteur >= 40, `${S.stock.conducteur}`);
  sign(S, 'japon', 'usa'); S.partners.japon.lvl = 3; Fr.openLine(S, { to: 'japon', mode: 'public', n: 2 }); assert.equal(Fr.pick(S, 'japon', 3, 'direct').ok, true); const d = S.freightLines.find((l) => l.from === 'russie' && l.to === 'japon'); assert.ok(d); run(S, 2400); assert.ok(S.freightLines.includes(d) && d.runs > 0); assert.ok(S.made.bobine > 0); near(Fr.everywhere(S, 'conducteur'), S.made.conducteur - (S.made.bobine || 0) * 20, 1e-3);
  Fr.editLine(S, d.id, { on: false }); const u = Fr.openLine(S, { to: 'usa', mode: 'public', n: 2 }).l; const got = (prio) => { const T = reload(S); T.flow = E.compute(T); T.stock.conducteur = 3; T.partners.russie.off = true; T.manifests = []; T.partnerStocks = {}; for (const l of T.freightLines) { l.load = {}; l.next = T.time + 5; } Fr.editLine(T, prio ? u.id : Fr.mainLine(T, 'japon').id, { prio: true }); run(T, 6); return T.manifests.find((x) => x.to === 'usa')?.goods.conducteur || 0; }; assert.ok(got(true) > got(false) + 0.5, 'la priorité décide qui est servi d’abord');
});

test('E07 absence : huit heures par grands pas donnent le même résultat, chargement et trajet en cours compris', () => {
  const S = game(); sign(S, 'inde', 'russie'); for (const k of ['inde', 'russie']) Fr.openLine(S, { to: k, mode: 'public', n: 2 }); run(S, 130); assert.ok(S.manifests.length > 0 && S.freightLines.some((l) => Object.keys(l.load).length)); const A = reload(S); const B = reload(S); for (const T of [A, B]) { T.flow = E.compute(T); T.stock.acier = T.stock.cuivre = T.stock.alliage = T.stock.pieces = 1e5; }
  for (let t = 0; t < 8 * 3600; t += 5) E.step(A, 5, { away: true }); E.catchUp(B, 8 * 3600); near(A.time, B.time, 1); for (const r of ['paroi', 'conducteur']) near(Fr.everywhere(A, r), Fr.everywhere(B, r), Math.max(1.5, Fr.everywhere(A, r) * 0.04), r); near(Fr.everywhere(A, 'acier'), Fr.everywhere(B, 'acier'), 40);
});

test('E04 une partie d’avant garde ses pays, et convertit celui que l’on choisit sans rien perdre', () => {
  const S = Store.open(JSON.parse(fs.readFileSync(new URL('./parties/088-manuel.json', import.meta.url)))); S.flow = E.compute(S); const k = Object.keys(S.partners).find((x) => S.partners[x].mode === 'self') || Object.keys(S.partners)[0]; assert.ok(k); assert.ok(!S.partners[k].fret); const L = S.lands[k]; const sum = (r) => Fr.everywhere(S, r) + (S.lands[k]?.stock[r] || 0); const before = Object.fromEntries(RES_KEYS.map((r) => [r, sum(r)])); const p = Fr.convertPlan(S, k); assert.ok(p.back >= 0 && Object.keys(p.before).length); const cr = S.credits;
  assert.ok(Fr.convert(S, k).ok); for (const r of RES_KEYS) near(sum(r), before[r], 1e-6, r); near(S.credits, cr + p.back); if (L) assert.ok(!S.lands[k]); assert.ok(S.partners[k].fret && Fr.mainLine(S, k)); run(S, 900); assert.ok(STAGES.length); const o = Object.keys(S.partners).filter((x) => x !== k); for (const x of o) assert.ok(!S.partners[x].fret);
});
test('E01 la dernière fraction d’une pièce rentre toujours : une étape ne reste jamais à 15,19 sur 16', () => {
  const S = game(7); sign(S, 'japon'); assert.ok(Fr.openLine(S, { to: 'japon', ...Fr.preset(S, 'japon') }).ok); const total = STAGES.reduce((n, x) => n + (x.need.bobine || 0), 0); Fr.stockOf(S, 'japon').bobine = 0.81; const keep = total - 0.81; S.site.bobine = Math.min(STAGES[7].need.bobine || 0, keep); S.stock.bobine = keep - S.site.bobine; assert.ok(Fr.left(S, 'bobine') < 1e-6, String(Fr.left(S, 'bobine')));
  run(S, 900); assert.ok((S.partnerStocks.japon.bobine || 0) < 1e-6, String(S.partnerStocks.japon.bobine)); near(S.stock.bobine + (S.site.bobine || 0), total, 1e-6);
});
