// Diagnostic du chantier (0.10.1) : recettes 1 à 8 de la partie B du cahier des charges.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as E from '../src/core/economy.js'; import * as C from '../src/core/commands.js'; import * as F from '../src/core/fret.js'; import * as W from '../src/core/watch.js'; import { ahead } from '../src/core/ahead.js';
import { RES_KEYS, PARTS, LANDS } from '../src/core/data.js'; import { ready } from '../src/core/tests.js'; import { renew } from '../src/core/renew.js'; import * as St from '../src/core/save.js'; import { setLang } from '../src/core/i18n.js';
import { siteView, pieceRow } from '../src/ui/watch.js'; import { landCard } from '../src/ui/panels.js';

const at = (stage = 5) => { const S = C.newGame({ seed: 7, open: true }); delete S.prep; delete S.paid; S.stage = stage; S.credits = 1e6; for (const r of RES_KEYS) S.stock[r] = PARTS[r] ? 0 : 700; S.stock.acier = 5000; S.stock.pieces = 2000; S.reserve = Object.fromEntries(RES_KEYS.map((r) => [r, 0])); S.flow = E.compute(S); return S; };
const line = (S, land = 'inde') => { C.sign(S, land); F.openLine(S, { to: land, ...F.preset(S, land) }); return F.mainLine(S, land); };
const run = (S, s) => { for (let i = 0; i < s; i += 1) E.step(S, 1); }; const real = (k) => { const S = ready(JSON.parse(fs.readFileSync(new URL(`../assets/tests/${k}.json`, import.meta.url)))); renew(S); delete S.grace; S.flow = E.compute(S); return S; };
const see = (S) => W.settle(() => W.stageWatch(S)); const piece = (S, r = 'paroi') => see(S).list.find((x) => x.r === r); const flat = (S) => JSON.stringify({ ...S, flow: 0 });
const total = (x) => x.got + x.city + x.moving + x.ready + x.make;

test('recette 1 : accord signé, fermé, rouvert, une seule ligne et un seul paiement', () => {
  let S = at(); assert.equal(piece(S).why.k, 'accord'); const cash = S.credits; C.sign(S, 'inde'); const paid = cash - S.credits; assert.ok(paid > 0); C.sign(S, 'inde'); assert.equal(cash - S.credits, paid);
  S = St.open(St.pack(S, 'essai', 1)); S.flow = E.compute(S); const x = piece(S); assert.equal(x.why.k, 'ligne'); assert.deepEqual([x.why.act.a, x.why.act.v], ['linenew', 'inde']);
  F.openLine(S, { to: 'inde', ...F.preset(S, 'inde') }); const n = S.freightLines.length; const money = S.credits; F.openLine(S, { to: 'inde', ...F.preset(S, 'inde') }); assert.equal(S.freightLines.length, n); assert.equal(S.credits, money); assert.notEqual(piece(S).why.k, 'ligne');
});
test('recette 2 : une partie convertie montre sa ligne, sans nouvelle signature', () => {
  const S = real('anneau'); for (const land of Object.keys(S.partners)) { const x = see(S).list.find((p) => p.land === land); if (!x || !F.mainLine(S, land)) continue; assert.ok(!['accord', 'ligne'].includes(x.why.k), `${land} ${x.why.k}`); }
});
test('recette 3 : trois prêtes, deux en voyage, puis en ville sans être reçues', () => {
  const S = at(); const l = line(S); S.partnerStocks.inde = { paroi: 3 }; S.manifests = []; let x = piece(S); assert.equal(x.ready, 3); assert.equal(x.moving, 0); assert.ok(Math.abs(total(x) - x.q) < 1e-6);
  S.manifests.push({ id: 90, line: l.id, mode: l.mode, from: 'cadarache', to: 'inde', goods: { paroi: 2 }, leg: 'retour', at: S.time, end: S.time + 60 }); x = piece(S); assert.deepEqual([x.ready, x.moving, x.next.k, x.next.q], [3, 2, 'ville', 2]); assert.ok(Math.abs(total(x) - x.q) < 1e-6);
  S.feedSite = false; run(S, 61); x = W.pieceWatch(S, 'paroi', x.q); assert.equal(x.got, 0); assert.equal(x.city, 2); assert.ok(Math.abs(total(x) - x.q) < 1e-6);
});
test('recette 4 : aller seul, retour vide, convois superposés, quai et fraction', () => {
  const S = at(); const l = line(S); const go = (id, leg, goods, end) => ({ id, line: l.id, mode: l.mode, from: 'cadarache', to: 'inde', goods, leg, at: S.time, end: S.time + end }); S.partnerStocks.inde = {};
  S.manifests = [go(1, 'aller', { acier: 16 }, 40)]; let x = piece(S); assert.equal(x.moving, 0); assert.equal(x.next.k, 'usine'); assert.deepEqual(x.next.goods, { acier: 16 });
  S.manifests = [go(1, 'retour', {}, 40), go(2, 'retour', { paroi: 1 }, 90), go(3, 'retour', { paroi: 4 }, 50)]; x = piece(S); assert.equal(x.moving, 5); assert.equal(x.next.id, 3); assert.equal(x.next.q, 4);
  S.manifests = [go(1, 'quai', { acier: 9 }, 20)]; assert.equal(piece(S).why.k, 'quai');
  S.manifests = []; S.site.paroi = 53.4; S.partnerStocks.inde = { paroi: 0.6 }; x = piece(S); assert.equal(x.ready, 0); assert.ok(x.make > 0.5 && x.started > 0.5); assert.ok(Math.abs(total(x) - x.q) < 1e-6);
});
test('recette 5 : chaque ralentissement donne une cause et un geste', () => {
  const S = at(); const l = line(S); const why = () => W.pieceWatch(S, 'paroi', 54).why; assert.equal(why().k, 'chargement');
  S.feedSite = false; assert.deepEqual([why().k, why().act.a], ['coupe', 'feed']); S.feedSite = true; S.siteFar = true; assert.deepEqual([why().k, why().act.a], ['route', 'roads']); S.siteFar = false;
  C.restPartner(S, 'inde', true); assert.deepEqual([why().k, why().act.a], ['pause', 'rest']); C.restPartner(S, 'inde', false);
  l.on = false; assert.equal(why().k, 'ligne_arret'); l.on = true; const mode = l.mode; l.mode = 'avion'; assert.deepEqual([why().k, why().act.a], ['equipement', 'line']); l.mode = mode;
  l.goods = { pieces: 5 }; assert.deepEqual([why().k, why().i], ['filtre', 'acier']); delete l.goods; run(S, 1500); assert.ok(W.CALM.includes(why().k), why().k);
  S.stock.acier = 0; S.partnerStocks.inde.acier = 0; S.manifests = []; run(S, 90); const w = why(); assert.equal(w.k, 'matiere'); assert.equal(w.i, 'acier'); assert.ok(w.act); S.reserve.acier = 200; S.stock.acier = E.reserveOf(S, 'acier'); S.manifests = []; S.partnerStocks.inde.acier = 0; S.flow = E.compute(S); assert.equal(why().home?.k, 'reserve', JSON.stringify(why()));
  S.site.paroi = 54; assert.equal(why().k, 'fait'); S.site.paroi = 0; S.stock.paroi = 54; assert.equal(why().k, 'reception');
});
test('recette 6 : renforcer n’est promis que si la fin avance', () => {
  const S = at(); line(S); S.stock.beton = 1e5; S.stock.acier = 1e5; S.stock.pieces = 1e5; run(S, 1800); S.site.beton = 599; const gain = () => { W.forget(); const w = see(S); const x = w.list.find((p) => p.r === 'paroi'); return W.settle(() => W.compare(S, x, { lvl: { inde: 2 } })); };
  const g = gain(); assert.ok(g.piece > 60 && g.stage > 60, JSON.stringify(g)); const cost = flat(S); gain(); assert.equal(flat(S), cost);
  S.site.beton = 0; S.stock.beton = 0; for (const b of S.buildings) if (E.def(b).out?.beton) b.paused = true; S.flow = E.compute(S); const slow = gain(); assert.ok(slow.piece > 60); assert.ok(slow.stage < 60, JSON.stringify(slow));
  const T = at(); line(T); T.partners.inde.lvl = 10; assert.ok(!W.options(T, piece(T)).some((o) => o.k === 'directeur')); T.partners.inde.lvl = 1; T.credits = 0; assert.equal(C.canRaiseDirector(T, 'inde').ok, undefined);
});
test('recette 7 : Corée, Russie et Japon, étape complète', () => {
  assert.equal(LANDS.coree.lines.length, 2); const S = at(6); const deal = W.dealOf(S, 'coree'); assert.deepEqual(deal.makes.map((m) => m.r).sort(), [...LANDS.coree.lines].sort()); assert.ok(deal.makes.every((m) => m.q > 0));
  const chain = W.chain(S, 'bobine'); assert.ok(chain.some((x) => x.r === 'conducteur' && x.land === 'russie')); assert.ok(chain.length < 20);
  C.sign(S, 'japon'); F.openLine(S, { to: 'japon', ...F.preset(S, 'japon') }); run(S, 30); const why = W.pieceWatch(S, 'bobine', 2).why; assert.ok(why.k === 'chaine' ? why.root.act : why.act !== undefined, why.k);
  const Z = at(); Z.site = { beton: 600, paroi: 54 }; const w = see(Z); assert.equal(w.todo.length, 0); assert.equal(w.eta, 0); for (const lang of ['fr', 'en']) { setLang(lang); assert.doesNotMatch(siteView(Z, {}).top, /undefined|NaN|\{/); } setLang('fr');
});
test('recette 8 : consulter ne change ni la partie ni la suite', () => {
  for (const k of ['pays', 'anneau', 'plasma']) { const A = real(k); const B = structuredClone({ ...A, flow: null }); B.flow = E.compute(B); for (let i = 0; i < 4; i += 1) { run(A, 60); run(B, 60); const was = flat(A); const w = see(A); W.settle(() => W.better(A, W.stageWatch(A))); siteView(A, { piece: w?.last?.r }); for (const land in LANDS) landCard(A, land, {}); assert.equal(flat(A), was, k); } assert.equal(flat(A), flat(B), k); }
});
test('la date annoncée est proche de la date réelle', () => {
  const S = at(); line(S); run(S, 600); const a = ahead(S); const t0 = S.time; assert.ok(Number.isFinite(a.at.paroi)); while ((S.site.paroi || 0) < 53.99 && S.stage === 5 && S.time - t0 < 30000) E.step(S, 2); assert.ok(Math.abs(S.time - t0 - a.at.paroi) < Math.max(400, a.at.paroi * 0.12), `${a.at.paroi} contre ${S.time - t0}`);
});
test('premier accord : trois moments, une seule fois chacun, dans l’ordre', () => {
  const S = at(); line(S); const seen = []; for (let i = 0; i < 4000; i += 1) for (const e of E.step(S, 1) || []) if (/^fret_(depart|premier|retour)$/.test(e.type)) { seen.push(e.type); if (e.type === 'fret_retour') assert.ok(e.goods.paroi >= 1); } assert.deepEqual(seen, ['fret_depart', 'fret_premier', 'fret_retour']);
});
test('les écrans du chantier n’affichent aucun texte manquant, dans les deux langues', () => {
  for (const lang of ['fr', 'en']) { setLang(lang); for (const k of ['pays', 'anneau', 'plasma']) { const S = real(k); const w = see(S); let html = siteView(S, {}).top; for (const x of w.list) html += pieceRow(S, { piece: x.r }, x, w); for (const land in LANDS) html += landCard(S, land, { hint: land }) || ''; const words = html.replace(/<[^>]*>/g, ' '); assert.doesNotMatch(words, /undefined|NaN|Infinity|\{\w+\}/, `${lang} ${k}`); assert.doesNotMatch(words, /\b(?:ws|wp|nx|wy|wh|wa|wc|dl|ld|cg|tm|pa)_\w+/, `${lang} ${k}`); } } setLang('fr');
});
test('recettes 1 et 7 : l’interface tient les mêmes promesses', () => {
  const S = at(); let html = landCard(S, 'inde', { hint: 'inde' }); assert.match(html, /data-a="signland"/); C.sign(S, 'inde'); html = landCard(S, 'inde', { hint: 'inde' }); assert.doesNotMatch(html, /data-a="signland"/); assert.match(html, /data-a="linenew"/); F.openLine(S, { to: 'inde', ...F.preset(S, 'inde') }); html = landCard(S, 'inde', { hint: 'inde' }); assert.doesNotMatch(html, /data-a="linenew"/);
});
