// L'annonce des mises à jour : numéros, surveillance, déploiement incomplet, et indépendance entre DEV et l'adresse principale.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { order, newer, manifest, createWatch, landed, mark, EVERY, GAP } from '../src/core/maj.js';
import { build } from '../tools/version.mjs';
import { setLang } from '../src/core/i18n.js';
import { majBox, majNews } from '../src/ui/maj.js';

const home = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const read = (f) => fs.readFileSync(path.join(home, f), 'utf8');
const M = (version) => ({ version, channel: 'dev', news: [] }); const wait = () => new Promise((ok) => { setTimeout(ok, 0); });

test('numéros : morceau par morceau, jamais par ordre alphabétique', () => {
  assert.equal(order('0.10.9', '0.10.10'), -1); assert.equal(order('0.11.0', '0.10.10'), 1); assert.equal(order('0.11', '0.11.0'), 0); assert.equal(order('0.9.100', '0.10.0'), -1);
  for (const bad of ['', 'abc', '0.11.x', '0..1', null, undefined, 11, '1e3.0', '0.11.0-dev', ' 0.11.0']) { assert.equal(order(bad, '0.1.0'), null, String(bad)); assert.equal(newer(bad, '0.1.0'), false, String(bad)); }
  assert.equal(newer('0.11.0', '0.11.0'), false); assert.equal(newer('0.10.6', '0.11.0'), false); assert.equal(newer('0.11.1', '0.11.0'), true);
});
test('manifeste : un autre canal, un numéro illisible ou une forme inattendue sont ignorés', () => {
  assert.equal(manifest({ channel: 'jeu', version: '0.12.0' }, 'dev'), null); assert.equal(manifest({ channel: 'dev', version: 'neuf' }, 'dev'), null); for (const x of [null, 3, 'x', [], {}]) assert.equal(manifest(x, 'dev'), null);
  const m = manifest({ channel: 'dev', version: '0.12.0', news: [{ t: ['a', 'b'], d: ['c', 'd'] }, { t: ['a'] }, null, { t: [1, 2], d: ['c', 'd'] }] }, 'dev'); assert.equal(m.news.length, 1); assert.deepEqual(manifest({ channel: 'dev', version: '0.12.0', news: 'x' }, 'dev').news, []);
});
test('surveillance : une demande à la fois, une minute entre deux, et seulement visible et connecté', async () => {
  let clock = 1e6; let seen = true; let net = true; let asked = 0; const found = []; let answer = M('0.12.0'); let open; const gate = () => new Promise((ok) => { open = ok; });
  const w = createWatch({ mine: '0.11.0', load: async () => { asked += 1; await gate(); if (answer instanceof Error) throw answer; return answer; }, now: () => clock, visible: () => seen, online: () => net, onFind: (m) => found.push(m.version) });
  assert.ok(w.due()); const a = w.check(); const b = w.check(true); assert.equal(a, b, 'la même demande sert aux deux'); await wait(); open(); assert.equal((await a).state, 'new'); assert.equal(asked, 1); assert.deepEqual(found, ['0.12.0']);
  assert.equal(await w.check(), null); clock += GAP - 1; assert.equal(await w.check(), null); clock += 1; const c = w.check(); await wait(); open(); await c; assert.equal(asked, 2); assert.deepEqual(found, ['0.12.0'], 'une version ne s’annonce qu’une fois');
  assert.equal(w.due(), false); clock += EVERY; assert.equal(w.due(), true); seen = false; assert.equal(await w.check(), null); seen = true; net = false; assert.equal(await w.check(), null); assert.equal(asked, 2);
  net = true; answer = new Error('coupure'); const d = w.check(); await wait(); open(); assert.equal((await d).state, 'offline'); answer = null; const e = w.check(true); await wait(); open(); assert.equal((await e).state, 'same'); answer = M('0.10.9'); const f = w.check(true); await wait(); open(); assert.equal((await f).state, 'same');
});
test('une mise en ligne incomplète ne s’annonce pas, puis s’annonce une fois finie', async () => {
  let whole = false; const found = []; const w = createWatch({ mine: '0.11.0', load: async () => M('0.11.1'), sure: async () => whole, onFind: (m) => found.push(m.version) }); assert.equal((await w.check(true)).state, 'soon'); assert.equal(found.length, 0); whole = true; assert.equal((await w.check(true)).state, 'new'); assert.equal(found.length, 1);
});
test('au retour, seule la version vraiment chargée compte', () => { assert.equal(landed(null, '0.11.0'), ''); assert.equal(landed({ to: '0.11.1' }, '0.11.1'), 'fait'); assert.equal(landed({ to: '0.11.1' }, '0.11.2'), 'fait'); assert.equal(landed({ to: '0.11.1' }, '0.11.0'), 'encore'); });
test('version.json et fichiers.json suivent le jeu : lancer node tools/version.mjs après un changement', async () => {
  const out = await build(home, 'dev'); assert.equal(read('version.json'), out['version.json']); assert.equal(read('fichiers.json'), out['fichiers.json']); const v = JSON.parse(out['version.json']); assert.equal(v.channel, 'dev'); assert.ok(manifest(v, 'dev')); assert.equal(manifest(v, 'jeu'), null); for (const n of v.news) for (const s of [...n.t, ...n.d]) assert.ok(!/^nw_|undefined/.test(s), s);
  const l = JSON.parse(out['fichiers.json']); assert.ok(Object.keys(l.files).length > 100); assert.equal(l.files['src/core/data.js'], mark(read('src/core/data.js'))); assert.notEqual(mark('abc'), mark('abd'));
});
test('la page n’efface ni cache ni partie ; chaque adresse a son cache et son manifeste', () => {
  const up = read('src/update.js'); assert.doesNotMatch(up, /caches\.delete|unregister|deleteDatabase|indexedDB|localStorage\.(clear|removeItem)/); assert.match(up, /version\.json\?v=/); assert.doesNotMatch(up, /https?:\/\//, 'adresses relatives seulement');
  const sw = read('sw.js'); assert.match(sw, /=== 'no-store'/, 'le manifeste ne passe jamais par la copie hors ligne'); assert.match(sw, /KEPT\.has/); assert.match(read('tools/publier.sh'), /version\.mjs \./);
});
test('la carte et le bouton : deux langues, trois gestes, rien à toucher pendant la relance', () => {
  const m = { ...M('0.11.1'), news: [{ t: ['Titre <b>', 'Title'], d: ['Texte', 'Text'] }] };
  for (const l of ['fr', 'en']) { setLang(l); const h = majBox({ m, step: 'dit' }); for (const a of ['majgo', 'majlater', 'majnews']) assert.match(h, new RegExp(`data-a="${a}"`)); assert.match(h, /0\.11\.1/); assert.doesNotMatch(h, /mj_/); assert.doesNotMatch(majNews(m), /mj_|Titre <b>/); for (const s of ['garde', 'pose']) assert.doesNotMatch(majBox({ m, step: s }), /<button/); for (const s of ['echec', 'attente', 'coupe']) { const x = majBox({ m, step: s }); assert.match(x, /majgo/); assert.match(x, /majlater/); assert.doesNotMatch(x, /mj_/); } } setLang('fr');
  assert.doesNotMatch(majBox({ m: M('0.11.1'), step: 'dit' }), /majnews/, 'sans contenu, pas de bouton'); assert.match(majBox({ m, small: true }), /majopen/); assert.equal(majBox(null), '');
});
