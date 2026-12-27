import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { BUILDINGS, RES, RES_KEYS, MODES, N } from '../src/core/data.js';
import { terrain, suggest, placeError, connection } from '../src/core/world.js';
import { TRIALS } from '../src/core/trials.js';

const BASE = ['ble', 'pierre', 'bois', 'fer', 'repas', 'mobilier', 'beton', 'acier', 'poutre']; // chaînes du début : tout le reste démarre à zéro
const run = (S, n) => { const ev = []; for (let i = 0; i < n; i += 1) ev.push(...E.step(S, 1)); return ev; };
const rich = (seed = 7) => { const S = C.newGame({ village: true, seed }); S.relief = 1e9; S.credits = 1e5; for (const r of BASE) S.stock[r] = 15; return S; };
const add = (S, type, extra = {}) => { S.stock.pierre = Math.max(20, S.stock.pierre); S.stock.beton = Math.max(15, S.stock.beton); const p = suggest(S, type); const x = C.build(S, type, p.c, p.r); assert.ok(x.ok, `${type} ${JSON.stringify(x)}`); C.pave(S, x.b); Object.assign(x.b, extra); return x.b; };

test('Production : à fond même sans demande, 6 techniciens sur 8 donnent 60 sur 80', () => {
  const old = BUILDINGS.acierie; const S = rich();
  try {
    BUILDINGS.acierie = { ...old, in: {}, out: { acier: 80 }, jobs: { t: 8 } };
    const b = add(S, 'acierie'); S.buildings.filter((x) => x.type === 'residence')[0].act = 2; S.buildings.filter((x) => x.type === 'residence')[0].lvl = 2; S.buildings.filter((x) => x.type === 'residence')[0].size = 2; S.occ = 0.6; // 12 habitants N2, 6 techniciens
    S.feedSite = false; S.reserve.acier = 15; S.stock.acier = 15; S.stock.repas = 50;
    const F = E.compute(S); const f = F.b.get(b.id);
    assert.equal(F.jobs.t.have, 6); assert.equal(F.r.acier.demand, 0);
    assert.ok(Math.abs(f.rate - 60) < 1e-6, `débit ${f.rate}`); assert.equal(f.causes[0].k, 'travail');
  } finally { BUILDINGS.acierie = old; }
});

test('Conservation : chaque unité produite se retrouve en stock, livrée ou consommée', () => {
  const S = rich(); for (const t of ['ferme', 'cuisine', 'scierie', 'menuiserie', 'mine_fer', 'cimenterie', 'residence', 'residence', 'residence']) add(S, t);
  const t0 = Object.fromEntries(RES_KEYS.map((r) => [r, S.stock[r]])); const made = {}; const used = {};
  for (let i = 0; i < 1800; i += 1) { E.step(S, 1); for (const r of RES_KEYS) { made[r] = (made[r] || 0) + S.flow.r[r].made / 60; used[r] = (used[r] || 0) + S.flow.r[r].used / 60; } }
  for (const r of RES_KEYS) assert.ok(Math.abs(t0[r] + made[r] - used[r] - S.stock[r]) < 1e-6, `${r} ${t0[r] + made[r] - used[r]} vs ${S.stock[r]}`);
});

test('Stocks : la capacité n’est jamais dépassée et rien ne devient négatif', () => {
  const S = rich(); for (const t of ['ferme', 'scierie', 'mine_fer', 'cimenterie']) add(S, t); S.feedSite = false; for (const r of RES_KEYS) S.stock[r] = Math.min(S.stock[r], 20);
  for (let i = 0; i < 2400; i += 1) { E.step(S, 1); for (const r of RES_KEYS) assert.ok(S.stock[r] >= 0 && (RES[r].part || S.stock[r] <= E.storeCap(S) + 0.5), `${r} ${S.stock[r]}`); }
  assert.ok(S.stock.bois > 19.5); const cut = S.buildings.find((b) => b.type === 'scierie'); assert.equal(S.flow.b.get(cut.id).causes.at(-1).k, 'place'); const n = E.storeCap(S); add(S, 'entrepot'); assert.equal(E.storeCap(S), n + 200); run(S, 1300); assert.ok(S.stock.bois > 60, `surplus ${S.stock.bois}`);
});

test('Amélioration : un bâtiment amélioré produit plus, même si la demande est déjà couverte', () => {
  const S = rich(); const b = add(S, 'scierie'); S.feedSite = false; S.stock.bois = 0; S.flow = E.compute(S); const before = S.flow.b.get(b.id).rate; assert.ok(C.upgrade(S, b.id).ok); S.stock.bois = 0; S.flow = E.compute(S); assert.ok(Math.abs(S.flow.b.get(b.id).rate / before - 1.25) < 1e-6);
});

test('Comptoir : fermé sans entrepôt, ouvert avec, et les achats restent dans la place disponible', () => {
  const S = rich(); assert.equal(C.buy(S, 'fer', 5).error, 'comptoir'); assert.equal(C.setAutosell(S, 'bois', true).error, 'comptoir'); add(S, 'comptoir'); S.stock.fer = 0; assert.equal(C.buy(S, 'fer', 500).q, 50); assert.equal(C.buy(S, 'fer', 1).error, 'entrepot'); assert.ok(C.setAutosell(S, 'bois', true).ok);
});

test('Temps : ×1, ×3 et avance donnent exactement la même partie', () => {
  const a = rich(3); add(a, 'ferme'); add(a, 'cuisine'); const b = JSON.parse(JSON.stringify(a));
  run(a, 900); while (b.time < 900) E.advance(b, () => b.time >= 900, 900 - b.time);
  const clean = (s) => JSON.stringify({ ...s, flow: 0 }); assert.equal(clean(a), clean(b));
});

test('Solvabilité : ville rasée, caisse vide, avance au plafond, une reprise reste possible', () => {
  for (const mode of Object.keys(MODES)) {
    const S = C.newGame({ village: true, seed: 5, mode }); for (const b of [...S.buildings]) if (b.type !== 'mairie') C.demolish(S, b.id);
    S.credits = 0; S.advance = 500; for (const r of RES_KEYS) S.stock[r] = 0; S.sat = { ...S.sat, repas: 0, commerce: 0 }; S.occ = 0.6; S.flow = E.compute(S);
    assert.ok(C.redressReady(S), 'commande proposée'); C.startRedress(S); run(S, 91);
    assert.ok(S.credits >= 220, `crédits ${S.credits}`); add(S, 'ferme'); add(S, 'cuisine'); run(S, 600);
    assert.ok(S.flow.r.repas.made > 0 && S.sat.repas > 0.9, 'repas rétablis');
  }
});

test('Déficit : la trésorerie s’arrête à zéro et les usines passent en veille, sans perte de bâtiment', () => {
  const S = TRIALS.deficit.make(); assert.ok(S.flow.net < 0, `solde ${S.flow.net}`); const n = S.buildings.length; const ev = run(S, 600);
  assert.ok(ev.some((e) => e.type === 'veille')); assert.equal(S.buildings.length, n); assert.ok(S.credits >= 0); assert.ok(S.flow.net > 0, `solde final ${S.flow.net}`);
});

test('Population : promotion, verrou, recul puis restauration sans dépense', () => {
  const S = rich(); for (const t of ['ferme', 'cuisine', 'cuisine', 'cuisine', 'marche', 'scierie', 'menuiserie', 'residence', 'residence', 'labo']) add(S, t); const home = S.buildings.find((b) => b.type === 'residence'); for (const b of S.buildings) if (b.type === 'residence' && b !== home) b.lock = true;
  const ev = run(S, 200); assert.ok(ev.some((e) => e.type === 'promotion' && e.id === home.id)); assert.equal(home.act, 2);
  const farm = S.buildings.find((b) => b.type === 'ferme'); C.setPaused(S, farm.id, true); S.stock.repas = 0; S.stock.ble = 0; run(S, 900); assert.equal(home.act, 1, 'recul'); assert.equal(home.lvl, 2, 'niveau acquis');
  const c0 = S.credits; C.setPaused(S, farm.id, false); run(S, 600); assert.equal(home.act, 2, 'restauration'); assert.ok(S.credits > c0);
});

test('Absence : ni crise, ni dette, ni recul, quel que soit le solde', () => {
  for (const S of [TRIALS.deficit.make(), TRIALS.repas.make()]) {
    const c = S.credits; const acts = S.buildings.map((b) => b.act); const susp = S.buildings.map((b) => !!b.susp); const sat = { ...S.sat };
    const R = E.catchUp(S, 9 * 3600); assert.equal(R.seconds, 8 * 3600); assert.ok(S.credits >= c); assert.deepEqual(S.buildings.map((b) => b.act), acts); assert.deepEqual(S.buildings.map((b) => !!b.susp), susp); assert.ok(S.sat.repas >= sat.repas); assert.equal(S.advance, 0);
  }
});

test('Chantier : une étape livrée reste acquise et rapporte une seule fois', () => {
  const S = rich(); S.stock.pierre = 60; const ev = run(S, 200); const j = ev.filter((e) => e.type === 'jalon' && e.id === 'terrain'); assert.equal(j.length, 1); assert.ok(S.stage >= 1);
});

test('Commerce : aucun aller-retour achat puis vente n’est rentable', () => {
  const S = rich(); for (let t = 0; t < 6000; t += 50) { S.time = t; for (const r of RES_KEYS) if (!RES[r].danger) assert.ok(E.priceOf(S, r) < E.buyPrice(S, r)); }
});

test('Cartes : 300 graines offrent une place pour chaque bâtiment de départ', () => {
  for (let seed = 1; seed <= 300; seed += 1) { const S = C.newGame({ village: false, seed }); S.credits = 1e6; for (const r of BASE) S.stock[r] = 100;
    for (const t of ['ferme', 'cuisine', 'residence', 'residence', 'residence', 'scierie', 'menuiserie', 'mine_fer', 'cimenterie', 'acierie', 'atelier', 'labo', 'entrepot', 'residence', 'residence', 'ferme', 'mine_fer', 'cuisine']) { const p = suggest(S, t); assert.ok(p, `graine ${seed} ${t}`); const x = C.build(S, t, p.c, p.r); assert.ok(x.ok, JSON.stringify(x)); C.pave(S, x.b); }
    for (const b of S.buildings) assert.equal(connection(S, b.c, b.r, undefined, b.w || 2, b.h || b.w || 2)?.length, 0); }
});

test('Annuler une pose rembourse tout ; déplacer garde stock et niveau', () => {
  const S = rich(); S.stock.pierre = 20; const c = S.credits; const st = { ...S.stock }; const roads = S.roads.length; const q = suggest(S, 'mine_fer'); C.build(S, 'mine_fer', q.c, q.r); assert.ok(C.undo(S).ok); assert.equal(S.credits, c); assert.deepEqual(S.stock, st); assert.equal(S.roads.length, roads);
  const b = add(S, 'cuisine'); b.lvl = 2; const p = suggest(S, 'cuisine', 27, 36); assert.ok(C.move(S, b.id, p.c, p.r).ok); assert.equal(b.lvl, 2);
});

test('Essais : aucun n’est gagné d’avance, et chacun montre bien son problème', () => {
  const r = TRIALS.repas.make(); run(r, 240); assert.ok(!TRIALS.repas.won(r)); assert.ok(r.flow.r.repas.made < r.flow.r.repas.demand);
  const t = TRIALS.techniciens.make(); run(t, 60); assert.ok(!TRIALS.techniciens.won(t)); const f = t.flow.b.get(t.buildings.find((b) => b.type === 'acierie').id); assert.equal(f.causes[0].k, 'travail'); console.log('aciérie', f.x, t.flow.jobs.t);
});

test('Routes : rien ne se trace tout seul, un bâtiment isolé attend, et effacer se rattrape', () => {
  const S = rich(); let p = null; for (let r = 0; r < N && !p; r += 1) for (let c = 0; c < N && !p; c += 1) if (!placeError(S, 'cuisine', c, r) && connection(S, c, r).length >= 3) p = { c, r };
  const roads = S.roads.length; const b = C.build(S, 'cuisine', p.c, p.r).b; assert.equal(S.roads.length, roads); assert.ok(b.far); assert.equal(S.flow.b.get(b.id)?.rate || 0, 0);
  const path = connection(S, b.c, b.r).map((k) => [k % N, Math.floor(k / N)]); assert.ok(C.editRoads(S, path.slice(1)).ok); assert.ok(b.far); assert.ok(C.editRoads(S, path).ok); assert.ok(!b.far);
  assert.ok(C.editRoads(S, [path[0]], false).ok); assert.ok(b.far); assert.ok(C.undo(S).ok); assert.ok(!b.far); assert.equal(C.editRoads(S, [[32, 32]], false).why, 'fixe');
});
test('Correction : dès que la cuisine suffit, les repas et les habitants reviennent aussitôt', () => {
  const S = C.newGame({ village: true, seed: 7 }); S.credits = 5000; S.stock.pierre = 60; for (const t of ['ferme', 'cuisine', ...Array(7).fill('residence')]) { const p = suggest(S, t); C.pave(S, C.build(S, t, p.c, p.r).b); }
  S.relief = 1e9; S.stock.repas = 0; S.stock.ble = 50; for (let i = 0; i < 400; i += 1) E.step(S); const short = S.sat.repas; assert.ok(short < 0.95 && S.occ < 1, `${short} ${S.occ}`);
  for (const t of ['cuisine', 'ferme']) { const p = suggest(S, t); C.pave(S, C.build(S, t, p.c, p.r).b); } E.settle(S); E.step(S); assert.equal(S.sat.repas, 1, JSON.stringify(S.flow.r.repas)); assert.equal(S.occ, 1);
  for (let i = 0; i < 300; i += 1) { E.step(S); assert.ok(S.occ === 1, 'pas de va-et-vient'); }
});

test('Matières dangereuses : sans dépôt sécurisé, l’usine attend ; avec lui, elle démarre, et l’entrepôt normal n’y change rien', () => {
  const S = rich(); S.stage = 10; S.credits = 1e6; add(S, 'entrepot'); const mats = () => { for (const r of ['beton', 'pieces', 'acier', 'electronique']) S.stock[r] = 100; }; for (const r of RES_KEYS) S.stock[r] = Math.min(S.stock[r], 100); for (let i = 0; i < 8; i += 1) { const h = add(S, 'residence'); h.lvl = 3; h.act = 3; h.size = 4; } mats(); const b = add(S, 'usine_d'); run(S, 30); assert.equal(S.stock.deuterium, 0); assert.ok(S.flow.b.get(b.id).causes.some((c) => c.k === 'coffre'));
  mats(); add(S, 'depot'); const cap = E.storeCap(S); assert.equal(E.safeCap(S), 100); assert.equal(E.capFor(S, 'tritium'), 100); assert.equal(E.capFor(S, 'bois'), cap); run(S, 60); assert.ok(S.stock.deuterium > 0);
});
test('Entrepôts : un grand niveau suffit à la plus grosse demande d’une étape', async () => {
  const { STAGES, storeOut, BUILDINGS } = await import('../src/core/data.js'); const S = C.newGame({ seed: 7 }); S.buildings.push({ id: 9001, type: 'entrepot', c: 0, r: 0, lvl: 5 }); const mid = E.storeCap(S); assert.ok(mid > 1500); S.buildings.at(-1).lvl = 10; const top = E.storeCap(S);
  for (const st of STAGES) for (const [r, q] of Object.entries(st.need)) if (!RES[r].danger && !RES[r].part) assert.ok(q * 1.25 <= top, `${st.id} ${r}`);
  for (let l = 2; l <= 10; l += 1) assert.ok(storeOut(l) > storeOut(l - 1)); assert.ok(BUILDINGS.depot.safe * storeOut(3) >= 300);
});
