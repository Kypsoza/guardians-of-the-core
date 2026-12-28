// Nouveautés et reprise (0.10.4) : le bon résumé pour la bonne ville, rien de rejoué, rien d'oublié.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as C from '../src/core/commands.js'; import * as E from '../src/core/economy.js'; import * as St from '../src/core/save.js'; import * as W from '../src/core/news.js';
import { NOVEL, RELEASES, KINDS, copyOf, mark, readNovel } from '../src/core/novel.js'; import { VERSION, BUILDINGS, RES_KEYS } from '../src/core/data.js'; import { TEXTS, setLang } from '../src/core/i18n.js'; import { hasIcon } from '../src/ui/icons.js';
import { PAGES, PAGE_KEYS, SUBS, shelf } from '../src/core/nav.js'; import { FAMILY, TOPICS, topicsFor } from '../src/core/help.js'; import { novelModal, novelPage, whereBox } from '../src/ui/novel.js'; import { resourcePanel } from '../src/ui/panels.js'; import { NO_TOPIC, table } from '../tools/couverture.mjs';

const game = () => { const S = C.newGame({ seed: 7, open: true }); S.flow = E.compute(S); return S; }; const old = () => { const S = game(); S.novel = []; delete S.novelAt; return S; };
const flat = (S) => JSON.stringify({ ...S, flow: 0 }); const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

test('registre : identifiants uniques, versions connues, deux langues, dessin, lien vivant', () => {
  assert.equal(new Set(NOVEL.map((n) => n.id)).size, NOVEL.length); assert.equal(RELEASES.at(-1), VERSION);
  for (const n of NOVEL) { assert.ok(RELEASES.includes(n.release), n.id); assert.ok(KINDS.includes(n.kind), n.id); assert.ok(hasIcon(n.icon), n.id); for (const k of [copyOf(n), `${copyOf(n)}_d`]) assert.ok(TEXTS[k]?.[0] && TEXTS[k]?.[1], k); if (n.topic) assert.ok(TOPICS[n.topic], n.id); if (n.page) assert.ok(PAGES[n.page], n.id); if (n.go) { assert.ok(main.includes(`case '${n.go[0]}'`), `${n.id} ${n.go[0]}`); if (n.go[0] === 'open') assert.ok(PAGES[n.go[1]], n.id); if (n.go[0] === 'res') assert.ok(RES_KEYS.includes(n.go[1])); } for (const o of n.over || []) assert.ok(NOVEL.some((x) => x.id === o), `${n.id} remplace un inconnu`); assert.equal(W.finalOf(n.id).id, W.live().find((x) => x.id === W.finalOf(n.id).id)?.id, 'pas de cycle'); }
  for (const k in W.CHECKS) assert.ok(NOVEL.some((n) => n.id === k), k);
});
test('une ville neuve n’a rien à rattraper ; une ancienne voit trois sujets au plus, une seule fois', () => {
  assert.equal(W.unseen(game()).length, 0); assert.equal(W.due(game()), false);
  const S = old(); assert.ok(W.due(S)); const h = novelModal(S); assert.ok((h.match(/<li>/g) || []).length <= 3); W.shown(S); assert.equal(W.due(S), false); assert.ok(W.fresh(S).length > 3, 'le reste garde sa pastille'); S.novelAt = '0.10.5'; assert.equal(W.due(S, NOVEL.filter((n) => RELEASES.indexOf(n.release) <= RELEASES.indexOf('0.10.6'))), false, 'une version sans nouveauté ne ramène pas le résumé'); S.novelAt = '0.10.2'; assert.ok(W.due(S)); const n = W.unseen(S).length; readNovel(S, [W.unseen(S)[0].id]); assert.equal(W.unseen(S).length, n - 1); readNovel(S); assert.equal(W.unseen(S).length, 0);
});
test('versions sautées : l’ordre des publications, pas l’alphabet ; un sujet remplacé deux fois mène à sa fin', () => {
  assert.ok(RELEASES.indexOf('0.9.1') < RELEASES.indexOf('0.10.0')); const S = old(); const l = [{ id: 'a.un', rev: 1, release: '0.9.1', kind: 'deplace', go: ['open', 'stocks'] }, { id: 'a.deux', rev: 1, release: '0.10.0', kind: 'deplace', go: ['open', 'bilan'], over: ['a.un'] }, { id: 'a.trois', rev: 1, release: '0.10.2', kind: 'renomme', go: ['open', 'habitants'], over: ['a.deux'] }, { id: 'b.x', rev: 1, release: '0.9.1', kind: 'ajout' }];
  assert.deepEqual(W.unseen(S, l).map((n) => n.id), ['b.x', 'a.trois']); assert.equal(W.finalOf('a.un', l).id, 'a.trois');
});
test('un correctif reste au journal ; une règle révisée revient seule', () => {
  const S = old(); const l = [{ id: 'c.petit', rev: 1, release: VERSION, kind: 'corrige' }, { id: 'c.regle', rev: 1, release: VERSION, kind: 'regle' }, { id: 'c.autre', rev: 1, release: VERSION, kind: 'ajout' }]; assert.deepEqual(W.fresh(S, l).map((n) => n.id), ['c.regle', 'c.autre']);
  S.novel = l.map(mark); assert.equal(W.unseen(S, l).length, 0); l[1] = { ...l[1], rev: 2 }; assert.deepEqual(W.unseen(S, l).map((n) => n.id), ['c.regle']);
});
test('une nouveauté encore fermée attend, avec sa condition, et ne déclenche aucun résumé', () => {
  const S = old(); const n = NOVEL.find((x) => x.go?.[1] === 'fret'); assert.equal(W.stateOf(S, n), 'attente'); assert.ok(!W.fresh(S).includes(n)); assert.ok(W.unseen(S).includes(n)); assert.equal(W.due(S, [n]), false); setLang('fr'); assert.match(novelPage(S), /Plus tard/);
});
test('menu déplacé : l’ancien et le nouveau chemin sont écrits', () => { for (const [l, a, b] of [['fr', 'Avant : Gestion, Usines, Stocks', 'Gérer, Économie, Stocks et flux'], ['en', 'Before: Manage, Industry, Stocks', 'Manage, Economy']]) { setLang(l); const h = novelPage(old()).replace(/[\u00a0\u202f]/g, ' '); assert.ok(h.includes(a) && h.includes(b), l); } setLang('fr'); });
test('bilan de conversion : gardé après l’annonce, relu sans rien rejouer', () => {
  const S = old(); assert.ok(!W.unseen(S).some((n) => n.id === 'partie.region')); S.flags.neuf = { zones: 2, zcash: 500, lands: [], min: 45 }; W.keepRecap(S, S.flags.neuf); delete S.flags.neuf; assert.equal(S.recap.zcash, 500); assert.equal(W.stateOf(S, NOVEL[0]), 'adapte'); const cash = S.credits; novelPage(S); novelPage(S); assert.equal(S.credits, cash);
  const back = St.open(St.pack(S, 'x', 1)); assert.deepEqual(back.recap, S.recap); assert.match(main, /keepRecap\(S, x\); readNovel\(S, \['partie\.region'\]\); delete S\.flags\.neuf/);
});
test('lire ne change rien d’autre, et chaque partie garde sa propre lecture', () => {
  const A = old(); const B = old(); const was = flat(A); W.unseen(A); W.fresh(A); novelModal(A); novelPage(A); whereBox(A, null); assert.equal(flat(A), was); readNovel(A); assert.equal(W.unseen(A).length, 0); assert.ok(W.unseen(B).length > 0);
  const C2 = St.open(St.pack(A, 'x', 1)); assert.equal(W.unseen(C2).length, 0, 'import et restauration gardent la lecture'); setLang('en'); assert.equal(W.unseen(C2).length, 0); setLang('fr');
});
test('« Où en étais-je ? » dit l’objectif et la cause dans les deux langues', () => {
  for (const f of ['anneau', 'debut', 'plasma']) for (const l of ['fr', 'en']) { setLang(l); const S = St.migrate(JSON.parse(fs.readFileSync(new URL(`../assets/tests/${f}.json`, import.meta.url)))); S.flow = E.compute(S); const h = whereBox(S, { icon: 'site', text: 'X', sub: '' }); assert.ok(h.includes('data-a="goal"')); assert.ok(!/undefined|NaN|\{\w\}/.test(h), h); } setLang('fr');
});
test('rien n’échappe à l’aide : familles, écrans et matières', () => {
  const subs = Object.values(SUBS).flat(); assert.deepEqual(Object.keys(FAMILY).sort(), [...subs].sort()); for (const l of Object.values(FAMILY)) for (const k of l) assert.ok(TOPICS[k], k);
  for (const k of Object.keys(BUILDINGS)) if (shelf(k)) assert.ok(topicsFor('building', k).length >= 1 && FAMILY[shelf(k).sub].includes(topicsFor('building', k)[0]), k);
  for (const p of PAGE_KEYS) assert.ok(topicsFor(p).length || NO_TOPIC[p], `${p} : écrire un sujet, ou dire pourquoi dans tools/couverture.mjs`); for (const p in NO_TOPIC) assert.ok(PAGES[p] && !topicsFor(p).length, p);
  const S = game(); for (const r of RES_KEYS) assert.ok(resourcePanel(S, r, {}).body.length > 50, r);
  assert.equal(fs.readFileSync(new URL('../COUVERTURE-AIDE.md', import.meta.url), 'utf8'), table(), 'relancer node tools/couverture.mjs');
});
test('la règle d’entretien est écrite et son exemple n’est pas publié', () => { const doc = fs.readFileSync(new URL('../CLAUDE.md', import.meta.url), 'utf8'); assert.match(doc, /Faire vivre l'aide à chaque version/); assert.ok(!NOVEL.some((n) => /exemple/.test(n.id))); });
