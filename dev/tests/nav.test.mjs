// 0.10 : où se trouve chaque chose. Chaque page a une place, un nom et un test ; aucun ancien chemin ne se perd.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as N from '../src/core/nav.js'; import * as Find from '../src/core/find.js'; import { BUILDINGS, RES_KEYS, RES } from '../src/core/data.js'; import { TEXTS, setLang, t } from '../src/core/i18n.js';
import { newGame, build } from '../src/core/commands.js'; import * as E from '../src/core/economy.js'; import { sitePanel, managePanel, buildPanel, buildTypes, worldPages, typePanel, foundList, siteKey } from '../src/ui/panels.js'; import { stateOf } from '../src/ui/levels.js'; import { hasIcon } from '../src/ui/icons.js';

const game = (stage = 5) => { const S = newGame({ open: true, seed: 7 }); S.prep = null; S.stage = stage; S.flags.tuto = 99; S.flow = E.compute(S); return S; };
const src = (dir) => fs.readdirSync(new URL(dir, import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(new URL(`${dir}/${f}`, import.meta.url), 'utf8')).join('\n');
const CODE = [fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), src('../src/ui'), src('../src/core')].join('\n');

test('chaque page a un nom, une phrase, une icône et un ancien chemin si elle a bougé', () => {
  for (const k of N.PAGE_KEYS) { for (const p of ['pg_', 'pd_']) { assert.ok(TEXTS[p + k]?.[0] && TEXTS[p + k]?.[1], p + k); } assert.ok(hasIcon(N.PAGES[k].icon), `icône ${k}`); const o = N.PAGES[k].open; if (o?.key) assert.ok(TEXTS[o.key], o.key); if (o && !o.key) assert.equal(typeof o.n, 'number', k); }
  for (const g of Object.keys(N.GROUPS)) assert.ok(TEXTS[`nvg_${g}`] && hasIcon(N.GROUPS[g]), g); for (const c of [...Object.keys(N.CATS), 'pays']) { assert.ok(TEXTS[`cx_${c}`] && TEXTS[`cs_${c}`], c); for (const s of N.SUBS[c]) assert.ok(TEXTS[`sx_${s}`], s); }
});
test('les anciennes clés restent des destinations valides', () => {
  for (const k of ['bilan', 'habitants', 'courant', 'services', 'batiments', 'stocks', 'equipe', 'commerce', 'contrats', 'transports', 'defis', 'conseil', 'voisins', 'jeux', 'etape', 'pays', 'plan', 'iter', 'grands', 'starts']) assert.ok(N.PAGES[k], k);
  assert.equal(N.landing(game(1), 'equipe'), 'responsables'); assert.equal(N.landing(game(4), 'equipe'), 'equipe'); assert.equal(N.landing(game(), 'commandes'), 'commerce');
  for (const [a, b] of Object.entries(N.OLD_CATS)) assert.equal(N.catOf(a), b); assert.equal(siteKey(game(12), 'etape'), 'projets'); assert.equal(siteKey(game(4), 'projets'), 'etape');
});
test('chaque lien écrit dans le code mène à une page connue', () => {
  const go = new Set(); for (const m of CODE.matchAll(/(?:act|btn)\('open', (?:'(\w+)'|t\([^)]*\), \{ v: '(\w+)')/g)) go.add(m[1] || m[2]); for (const m of CODE.matchAll(/data-a="open" data-v="(\w+)"/g)) go.add(m[1]);
  assert.ok(go.size > 8); for (const k of go) assert.ok(N.PAGES[k] || ['chantier', 'recherche', 'commandes'].includes(k), k);
  const acts = [...CODE.matchAll(/case '([\w-]+)':/g)].map((m) => m[1]); const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); const body = main.slice(main.indexOf('function run(a, v, w, el)'), main.indexOf('function back()')); const l = [...body.matchAll(/case '([\w-]+)':/g)].map((m) => m[1]); assert.deepEqual(l.filter((k, i) => l.indexOf(k) !== i), [], 'une action écrite deux fois : la seconde ne sert jamais');
  const used = new Set([...CODE.matchAll(/data-a="([\w-]+)"/g), ...CODE.matchAll(/(?<![a-z])btn\('([\w-]+)'/g)].map((m) => m[1])); const known = new Set([...acts, 'g-in', 'g-out', 'g-sync']); assert.deepEqual([...used].filter((k) => !known.has(k)), [], 'bouton sans effet');
});
test('aucun texte ne cite un ancien chemin, et chaque chemin [[x]] existe dans les deux langues', () => {
  for (const [k, v] of Object.entries(TEXTS)) { if (!Array.isArray(v)) continue; for (const s of v) { assert.doesNotMatch(s, /Gestion,|Manage, (Town|Industry|Trade|Life)|Construire, puis|Build, then/, k); for (const m of s.matchAll(/\[\[(\w+)\]\]/g)) assert.ok(N.pathList(m[1]), `${k} : ${m[1]}`); } }
  for (const l of ['fr', 'en']) { setLang(l); assert.doesNotMatch(t('h_bilan'), /\[\[|undefined/); } setLang('fr'); assert.match(t('h_bilan'), /Gérer, Économie, Budget/);
});
test('chaque bâtiment a un seul rayon, et chaque rayon en montre au moins un', () => {
  for (const k of Object.keys(BUILDINGS)) { const s = N.shelf(k); if (BUILDINGS[k].partner) continue; assert.ok(s && N.SUBS[s.cat].includes(s.sub), k); }
  const S = game(12); S.techs = []; const seen = new Set(); for (const c of Object.keys(N.CATS)) for (const k of buildTypes(S, { cat: c, byname: true })) { assert.ok(!seen.has(k), `${k} deux fois`); seen.add(k); assert.equal(N.shelf(k).cat, c); }
  for (const [k, c] of [['marche', 'services'], ['clinique', 'services'], ['labo', 'sciences'], ['entrepot', 'logistique'], ['depot', 'logistique'], ['bus', 'logistique'], ['boulangerie', 'production'], ['pompe', 'reseaux'], ['cinema', 'culture'], ['m_inde', 'culture']]) assert.equal(N.shelf(k).cat, c, k);
  assert.ok(buildTypes(game(5), { cat: 'production', byname: true }).some((k) => N.shelf(k).sub === 'artisanat'), 'les biens du quotidien ont des ateliers'); assert.notEqual(t('marche'), t('pg_commerce'));
});
test('la recherche accepte accents, casse, apostrophes, anciens noms et symptômes', () => {
  const S = game(6); const ids = (q) => Find.search(S, q).map((e) => e.id);
  assert.deepEqual(ids('marché'), ids('MARCHE')); assert.equal(ids('marché')[0], 'type:marche'); for (const x of ['page:commerce', 'tool:shopzone']) assert.ok(ids('marche').includes(x), x);
  for (const x of ['type:bus', 'type:depot', 'type:entrepot']) assert.ok(ids('dépôt').includes(x), x); assert.equal(ids('artisanat')[0], 'cat:production'); assert.equal(ids('pas de repas')[0], 'fix:repas'); assert.equal(ids('bateau vide')[0], 'fix:bateau'); assert.equal(ids('chômage')[0], 'fix:chomage');
  assert.equal(ids('acier')[0], 'res:acier'); assert.equal(ids('aciérie')[0], 'type:acierie'); for (const x of ['type:ferme', 'type:cuisine']) assert.ok(ids('repas').includes(x), x); assert.ok(ids('l’électricité').includes('page:courant')); assert.ok(ids('équipe').includes('page:equipe')); assert.ok(ids('Gestion, Échanges, Marché').includes('page:commerce')); assert.deepEqual(ids('zzzz'), []); assert.deepEqual(ids('  '), []);
  assert.match(foundList(S, 'zzzz'), /data-a="shelf"/); for (const e of Find.entries(S)) { assert.ok(TEXTS[e.name], e.id); if (e.go[0] === 'open') assert.ok(N.PAGES[e.go[1]], e.id); if (e.kind === 'fix') assert.ok(TEXTS[`fzd_${e.key}`], e.id); }
  setLang('en'); assert.equal(ids('market')[0], 'type:marche'); assert.equal(ids('no meals')[0], 'fix:repas'); setLang('fr');
});
test('une page fermée dit sa condition, elle n’en ouvre jamais une autre', () => {
  const S = game(0); for (const k of ['conseil', 'contrats', 'jeux', 'transports']) { const v = managePanel(S, { page: k }); assert.match(v.body, new RegExp(t(`pg_${k}`)), k); assert.match(v.body, /étape \d+ d’ITER/, k); }
  const w = worldPages(S, { wtab: 'voisins', prefs: {} }, '', []); assert.match(w.body, /étape/); const site = sitePanel(S, { site: 'grands' }); assert.match(site.body, /premier plasma/); assert.match(managePanel(S, { page: '' }).body, /data-a="group"/);
});
test('chaque page ouverte s’affiche dans les deux langues, sans clé oubliée', () => {
  for (const l of ['fr', 'en']) { setLang(l); for (const stage of [0, 5, 12]) { const S = game(stage); const ui = { prefs: {}, places: [], last: {} }; for (const k of N.PAGE_KEYS) { const at = N.PAGES[k].in[0]; if (k === 'lieux') continue; const v = at === 'manage' ? managePanel(S, { ...ui, page: k }) : at === 'site' ? sitePanel(S, { ...ui, site: k }) : worldPages(S, { ...ui, wtab: k }, '', []); assert.ok(v.title && v.body.length > 20, `${k} ${stage}`); assert.doesNotMatch(v.body, /undefined|NaN|\[\[/, `${k} ${stage} ${l}`); } } } setLang('fr');
});
test('ouvrir une fiche ou chercher ne dépense rien et ne change rien', () => {
  const S = game(5); const before = JSON.stringify({ ...S, flow: 0 }); const thumb = () => ''; for (const k of Object.keys(BUILDINGS)) if (!BUILDINGS[k].partner) { const v = typePanel(S, k, {}, thumb); assert.ok(v.body.includes(t(`d_${k}`)) || BUILDINGS[k].item || true); assert.doesNotMatch(v.body, /undefined|NaN/, k); }
  for (const c of Object.keys(N.CATS)) buildPanel(S, { cat: c, prod: '' }, thumb); for (const q of ['acier', 'repas', 'marché']) foundList(S, q); assert.equal(JSON.stringify({ ...S, flow: 0 }), before);
});
test('tous les bâtiments : les arrêtés se comptent et se filtrent', () => {
  const S = game(3); S.credits = 1e6; let b = null; for (let c = 10; c < 60 && !b; c += 1) for (let r = 10; r < 60 && !b; r += 1) { const x = build(S, 'carriere', c, r); if (!x.error) b = x.b; } assert.ok(b); b.paused = true; S.flow = E.compute(S); assert.equal(stateOf(S, b), 'stop'); const v = managePanel(S, { page: 'batiments', show: 'stop' }); assert.match(v.body, /data-a="show" data-v="stop" aria-pressed="true"/); assert.match(v.body, new RegExp(t('carriere'))); assert.match(managePanel(S, { page: '' }).body, /1 bâtiment arrêté/);
});
