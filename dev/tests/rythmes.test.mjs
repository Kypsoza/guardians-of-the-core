// 0.7 : rythmes du marché, politique, diplomatie, suites des choix, champs, forages, monuments d'exposition, deux contrats.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BUILDINGS, N, RES } from '../src/core/data.js';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import * as Cy from '../src/core/cycles.js';
import * as P from '../src/core/politics.js';
import * as M from '../src/core/mayors.js';
import * as X from '../src/core/exports.js';
import * as W from '../src/core/world.js';
import { ASKS, ASK_KEYS, BACK, answer, findCat, holding } from '../src/core/choices.js';
import { EXPO_KEYS, OBJECT_KEYS, GIFTS, CUPS } from '../src/core/objects.js';
import { LAW_KEYS } from '../src/core/laws.js';
import { TEXTS } from '../src/core/i18n.js';
import { ready } from '../src/core/tests.js';

const town = (k) => { const S = ready(JSON.parse(fs.readFileSync(new URL(`../assets/tests/${k}.json`, import.meta.url)))); S.credits = 1e6; for (const r of Object.keys(S.stock)) S.stock[r] = 3000; E.step(S); return S; };
const wide = (k) => { const S = town(k); S.zones = [...Array(W.ZONES).keys()].filter((z) => !W.owns({ ...S, zones: [] }, z)); return S; };
const both = (k) => assert.ok(TEXTS[k]?.length >= 2 && TEXTS[k].every((x) => typeof x === 'string'), `texte ${k}`);

test('Marché : saisons, nouvelles et vagues bougent le prix, un prix fixé ne bouge plus', () => {
  const S = town('villes'); S.wire = null; S.wave = null; const l = [0, 1, 2, 3].map((i) => Cy.seasonPrice('gaz', i * 1e9 % 1)); assert.ok(l.every((x) => Math.abs(x) <= 0.4));
  for (const s of Cy.SEASON_PRICE) for (const r of Object.keys(s)) assert.ok(RES[r], r);
  for (const id of Cy.NEWS_KEYS) for (const r of Cy.NEWS[id].r) assert.ok(RES[r]?.sale, `${id} ${r}`);
  const a = Cy.cycleOf(S, 'acier'); S.wire = { id: 'fonderie_arret', at: S.time, end: S.time + 400 }; assert.ok(Cy.cycleOf(S, 'acier') > a * 1.3); S.wire = null; S.wave = { k: 'crise', at: S.time - 1 }; assert.ok(Math.abs(Cy.cycleOf(S, 'acier') / a - 0.8) < 1e-9); S.wave = null;
  assert.ok(C.fixPrice(S, 'acier').ok); assert.ok(C.fixPrice(S, 'acier').error, 'déjà fixé'); assert.ok(C.fixPrice(S, 'beton').ok); assert.ok(C.fixPrice(S, 'verre').error, 'deux au plus');
});
test('Gisements : ils baissent jusqu’à la moitié, jamais plus, et la recherche les ranime', () => {
  const S = town('villes'); const b = { type: 'carriere', dug: 0 }; S.techs = S.techs.filter((k) => k !== 'filon'); assert.equal(Cy.digOf(S, b), 1); b.dug = 1e6; assert.equal(Cy.digOf(S, b), Cy.DIG.low); S.techs.push('filon'); assert.equal(Cy.digOf(S, b), Cy.DIG.better);
});
test('Absence : promesse, élection, nouvelles et vagues attendent le joueur', () => {
  const S = town('villes'); S.vow = { who: 'marcel', k: LAW_KEYS[0], end: S.time + 60 }; S.poll = { at: S.time + 60 }; S.wave = { k: 'crise', at: S.time + 60 }; const was = [S.vow.end, S.poll.at, S.wave.at].map((x) => x - S.time); S.time += 3600; P.politicsWait(S, 3600); Cy.cyclesWait(S, 3600); assert.deepEqual([S.vow.end, S.poll.at, S.wave.at].map((x) => x - S.time), was);
});
test('Politique : cap, promesse tenue ou rompue, élection, journal', () => {
  const S = town('villes'); const ev = []; const rand = () => 0.4; S.course = null; assert.ok(P.setCourse(S, 'verte').ok); assert.ok(P.setCourse(S, 'festive').error, 'une demi-heure entre deux caps');
  const go = (dt = 1) => { S.time += dt; P.politics(S, S.flow, dt, rand, ev); };
  S.plea = { who: 'marcel', k: LAW_KEYS[0], till: S.time + 100 }; S.laws = []; assert.ok(P.answerPlea(S, true).ok); go(P.VOW.time + 1); assert.ok(ev.some((e) => e.type === 'promesse_rompue'));
  S.vow = { who: 'marcel', k: LAW_KEYS[0], end: S.time + 500 }; S.laws = [LAW_KEYS[0]]; go(); assert.ok(ev.some((e) => e.type === 'promesse_tenue')); assert.equal(S.vow, null);
  S.poll = { at: S.time + 10 }; go(); assert.ok(ev.some((e) => e.type === 'election_bientot')); go(10); assert.equal(ev.filter((e) => e.type === 'election').length, 1); assert.ok(S.poll.at > S.time);
  S.paper = null; go(); assert.ok(S.paper.list.length >= 4 - 1); for (const [k] of S.paper.list) both(k); for (const k of P.COURSE_KEYS) both(`gz_cap_${k}`);
});
test('Diplomatie : demandes, arguments, crise d’un voisin', () => {
  const S = town('villes'); const Q = M.box(S); Q.wait = {}; for (const k of M.MAYOR_KEYS) for (const w of M.REQUEST_KEYS) for (const a of M.ARGS) { const n = M.chanceOf(S, k, w, a); assert.ok(n >= 0.05 && n <= 1); }
  Q.pacts = []; Q.rel.belrive = 80; assert.equal(M.chanceOf(S, 'belrive', 'pacte', 'pression'), 1, 'un ami ne refuse jamais un accord');
  const r = M.request(S, 'belrive', 'visite', 'amitie', () => 0); assert.ok(r.yes); assert.equal(M.requestState(S, 'belrive', 'visite'), 'cours'); assert.ok(M.request(S, 'belrive', 'courant', 'amitie', () => 0).error, 'il faut attendre');
  const no = M.request(S, 'valclair', 'courant', 'pression', () => 0.999); assert.equal(no.yes, false); assert.ok(no.n < 0);
  Q.crisis = { k: 'aurore', kind: 'crue', r: 'beton', q: 80, end: S.time + 100 }; const was = M.relOf(S, 'aurore'); const st = S.stock.beton; assert.ok(C.rescue(S).ok); assert.equal(st - S.stock.beton, 80); assert.ok(M.relOf(S, 'aurore') > was); assert.ok(M.CRISES && Object.values(M.CRISES).flat().every((x) => RES[x]));
});
test('Choix : les suites arrivent une heure après, le chat se retrouve, les grands choix arrêtent la partie', () => {
  const backs = ASK_KEYS.flatMap((id) => ASKS[id].opts.map((o, n) => [id, n, o]).filter((x) => x[2].back)); assert.ok(backs.length >= 6);
  for (const [id, n, o] of backs) { both(`su_${id}_${n}_w`); if (o.back.risk < 1) both(`su_${id}_${n}_l`); }
  const S = town('villes'); S.echoes = []; S.ask = { id: 'defaut', at: S.time }; assert.ok(holding(S)); assert.ok(answer(S, 0, () => 0.5).ok); assert.equal(S.echoes[0].at, S.time + BACK); assert.ok(!holding(S));
  S.ask = { id: 'chat', at: S.time }; answer(S, 0, () => 0.5); assert.ok(S.cat); const cr = S.credits; assert.ok(findCat(S).ok); assert.ok(S.credits > cr); assert.ok(findCat(S).error);
});
test('Champs : le joueur les peint, collés à la ferme, avec une limite, et les efface', () => {
  const S = wide('villes'); const p = W.suggest(S, 'ferme', S.buildings[0].c, S.buildings[0].r); assert.ok(p); const r = C.build(S, 'ferme', p.c, p.r); assert.ok(r.ok, JSON.stringify(r)); const b = r.b; assert.equal(b.plots.length, 0, 'aucun champ posé à la place du joueur'); assert.ok(C.editPlots(S, b.id, [[b.c + 5, b.r + 5]]).error);
  const best = W.bestPlots(S, b); for (const k of best) C.editPlots(S, b.id, [[k % N, Math.floor(k / N)]]); assert.ok(b.plots.length > 0 && b.plots.length <= W.PLOTS.max); const n = b.plots.length; assert.ok(C.editPlots(S, b.id, [[b.plots[0] % N, Math.floor(b.plots[0] / N)]], false).ok); assert.ok(b.plots.length < n);
});
test('Tailles : trois parcs, trois entrepôts, un prix par taille, remboursés à l’annulation', () => {
  for (const type of ['parc', 'depot'].filter((k) => BUILDINGS[k]?.sizes)) { const l = C.sizesOf(type); assert.equal(l.length, 3, type); const cost = l.map((n) => C.priceOf(type, n).cost); assert.ok(cost[0] < cost[1] && cost[1] < cost[2]); }
  const S = wide('villes'); const n = C.sizesOf('parc')[2]; let ok = null; const box = W.areaOf(S, 'parc', 0, null, n); for (let c = 0; c < N && !ok; c += 1) for (let r = 0; r < N && !ok; r += 1) if (!W.placeError(S, 'parc', c, r, 0, undefined, box)) { const cr = S.credits; ok = C.build(S, 'parc', c, r, null, n); assert.ok(ok.ok, JSON.stringify(ok)); assert.ok(C.undo(S).ok); assert.equal(S.credits, cr); } assert.ok(ok, 'grand parc posé');
});
test('Expositions : un monument par contrat réussi, trois livraisons', () => {
  const S = wide('villes'); S.deals ??= X.newDeals(); S.deals.done.expo = 1; assert.equal(X.expoLeft(S), 1); const p = W.suggest(S, 'e_aiguille', 40, 40); const r = C.build(S, 'e_aiguille', p.c, p.r); assert.ok(r.ok, JSON.stringify(r)); assert.equal(X.expoLeft(S), 0);
  const b = S.buildings.find((x) => x.id === r.b.id); for (let i = 1; i <= 3; i += 1) { assert.equal(b.raw, i); assert.ok(C.feedExpo(S, b.id).ok); assert.ok(C.feedExpo(S, b.id).error); for (let n = 0; n < 160 && b.work; n += 1) E.step(S); } assert.ok(!b.raw, 'fini');
});
test('Clients : deux contrats après la recherche, renoncer à l’un garde l’autre', () => {
  const S = town('villes'); S.deals = X.newDeals(); S.techs = S.techs.filter((k) => k !== 'deux_contrats'); const free = () => X.CLIENT_KEYS.filter((k) => X.clientState(S, k) === 'pret'); const [a, b] = free(); assert.ok(X.startDeal(S, a).ok); assert.ok(X.startDeal(S, b).error); S.techs.push('deux_contrats'); assert.ok(X.startDeal(S, b).ok); assert.equal(X.runsOf(S).length, 2); assert.equal(free().length, 0); assert.ok(C.dropDeal(S, a).ok); assert.equal(X.runsOf(S)[0].k, b); assert.equal(X.runsOf(S).length, 1);
});
test('Textes : clients, souvenirs, trophées, monuments en deux langues', () => {
  for (const k of X.CLIENT_KEYS) for (const p of ['cl_', 'cd_', 'gf_']) both(p + k); for (const k of [...OBJECT_KEYS, ...EXPO_KEYS]) { both(k); both(`d_${k}`); } assert.equal(OBJECT_KEYS.length, GIFTS.length + CUPS.length); for (const k of Cy.NEWS_KEYS) both(`nw_${k}`);
});
test('Une ancienne partie avance deux heures avec les nouvelles règles', () => {
  const S = town('villes'); for (let i = 0; i < 7200; i += 1) E.step(S); assert.ok(S.paper && S.polls >= 1); for (const v of Object.values(S.stock)) assert.ok(Number.isFinite(v) && v >= -1e-6); assert.ok(Number.isFinite(S.credits)); assert.doesNotThrow(() => JSON.stringify(S));
});
