import { newNat, nationState } from '../src/core/nations.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { BUILDINGS, RES_KEYS, STAGES, LAND_KEYS } from '../src/core/data.js';
import { openIter } from '../src/core/shots.js';
import { PROJECTS, PROJECT_KEYS, DECOM_KEYS, SITES, SITE_KEYS, ALTS, CREW, CREW_KEYS, MONUMENTS } from '../src/core/chapters.js';
import { suggest } from '../src/core/world.js';
import { TEXTS } from '../src/core/i18n.js';
import { migrate, pack, open } from '../src/core/save.js';
import { SANDBOX, cheat, ready } from '../src/core/tests.js';
import { BOOK, bookText, bookPanel } from '../src/ui/notebook.js';

const rich = () => { const S = C.newGame({ village: true, seed: 7 }); S.relief = 1e9; S.credits = 1e6; S.pr = 1e5; for (const k of ['pierre', 'beton', 'bois', 'acier']) S.stock[k] = 200; return S; };
const add = (S, type, c, r) => { const p = c == null ? suggest(S, type) : { c, r }; const x = C.build(S, type, p.c, p.r); assert.ok(x.ok, `${type} ${JSON.stringify(x)}`); C.pave(S, x.b); return x.b; };

test('Après le tokamak : les chapitres s’ouvrent dans l’ordre, jusqu’à la relève', () => {
  const S = rich(); assert.equal(C.startProject(S, 'continuite').error, 'type'); S.stage = STAGES.length; for (const id of LAND_KEYS) S.partners[id] = { mode: 'dir', lvl: 1 }; S.flow = E.compute(S);
  const finish = (id, way) => { if (id === 'd_coeur') S.decom.prep = { robots: 0, equipes: 0, depots: 0 }; assert.ok(C.startProject(S, id, way).ok, id); const p = E.stageOf(S); for (const [r, q] of Object.entries(p.need)) S.site[r] = q; S.hold = p.hold; const ev = E.step(S, 1); assert.ok(ev.some((e) => e.type === 'projet' && e.id === id)); };
  assert.equal(C.startProject(S, 'continuite').error, 'type', 'les essais sont des tirs'); assert.equal(C.chapterLock(S, 'demontage').why, 'derniere'); openIter(S); S.done.push('continuite', 'matiere', 'coordination', 'derniere');
  assert.equal(C.chapterLock(S, 'projets').n, 6); for (const id of DECOM_KEYS) finish(id, 'a');
  assert.equal(C.projectState(S, 'solaris'), 'ferme'); assert.equal(C.startProject(S, 'maree', 'b').error, 'type', 'les anciens projets des pays laissent la place aux centrales'); S.nat = { ...newNat(), done: ['chine', 'inde', 'japon'] }; for (const id of ['solaris', 'ferrum', 'verde', 'releve']) finish(id);
  const p = E.perksOf(S); assert.ok(p.usines > 0.2 && p.foyers > 0.1, JSON.stringify(p)); assert.equal(S.project, null);
});
test('Projet : la condition se tient, attend si elle manque, et changer de projet ne perd rien', () => {
  const own = PROJECTS.ferrum.cond; PROJECTS.ferrum.cond = PROJECTS.helice.cond; const S = rich(); S.partners.allemagne = { mode: 'dir', lvl: 1 }; S.stage = 12; S.done.push('derniere', 'd_terrain'); S.nat = { ...newNat(), done: ['chine', 'inde', 'japon'] }; S.flow = E.compute(S); C.startProject(S, 'ferrum'); S.sat.eau = 1; for (let i = 0; i < 60; i += 1) E.step(S); const h = S.hold; assert.ok(h > 0, 'la mairie suffit au début'); for (let i = 0; i < 4; i += 1) add(S, 'mine_fer'); add(S, 'scierie'); E.step(S); const ok = E.meets(S, PROJECTS.ferrum).every((c) => c.ok); const h2 = S.hold; for (let i = 0; i < 30; i += 1) E.step(S); assert.ok(ok ? S.hold > h2 : S.hold === h2, `${ok} ${h2} ${S.hold}`);
  const r0 = Object.keys(PROJECTS.ferrum.need)[0]; S.site[r0] = 3; const keep = S.hold; C.startProject(S, 'verde'); assert.equal(S.hold, 0); C.startProject(S, 'ferrum'); assert.equal(S.hold, keep); assert.equal(S.site[r0], 3); PROJECTS.ferrum.cond = own;
});
test('Recettes : chaque variante reste jouable, s’ouvre par la recherche et change vraiment les besoins', () => {
  for (const [k, a] of Object.entries(ALTS)) { assert.ok(BUILDINGS[k].out || BUILDINGS[k].serv?.courant, k); assert.ok(Object.keys(a).length >= (BUILDINGS[k].out ? 2 : 1), k); }
  const S = rich(); S.stage = 4; const b = add(S, 'cuisine'); assert.equal(C.setAlt(S, b.id, true).error, 'recherche'); S.techs.push('env1'); const before = E.def(b).in.ble; assert.ok(C.setAlt(S, b.id, true).ok); assert.ok(E.def(b).in.ble < before); assert.ok(C.setAlt(S, b.id, false).ok); assert.equal(E.def(b), BUILDINGS.cuisine);
});
test('Placement : un fournisseur tout près donne un bonus, qui disparaît avec lui', () => {
  const S = rich(); const f = add(S, 'ferme'); const b = add(S, 'cuisine'); if (!b.near) { const p = suggest(S, 'cuisine', f.c, f.r); C.move(S, b.id, p.c, p.r); C.pave(S, b); } assert.ok(b.near >= 1, JSON.stringify([f, b])); const cap = E.capOf(S, b); C.demolish(S, f.id); assert.ok(!b.near); assert.ok(E.capOf(S, b) < cap);
});
test('Responsables : un seul bâtiment chacun, de leur spécialité, avec un vrai gain', () => {
  const S = rich(); S.stage = 12; const a = add(S, 'mine_fer'); const c = add(S, 'mine_fer'); assert.ok(C.hire(S, 'lucie').ok); assert.equal(C.hire(S, 'lucie').error, 'type'); const cap = E.capOf(S, a); assert.ok(C.assign(S, 'lucie', a.id).ok); assert.ok(E.capOf(S, a) > cap * 1.2); C.assign(S, 'lucie', c.id); assert.ok(!a.who && c.who === 'lucie');
  const home = S.buildings.find((x) => x.type === 'residence'); assert.equal(C.assign(S, 'lucie', home.id).error, 'type'); const l = E.capOf(S, c); C.train(S, 'lucie'); assert.ok(E.capOf(S, c) > l); for (const k of CREW_KEYS) assert.ok(CREW[k].cat.length);
});
test('Monuments : un par pays partenaire, une seule fois, avec un avantage durable', () => {
  const S = rich(); S.stage = 12; assert.ok(!C.available(S, 'm_japon')); S.partners.japon = { mode: 'dir', lvl: 1 }; assert.ok(C.available(S, 'm_japon')); S.stock.outils = 100; add(S, 'm_japon'); E.step(S); assert.ok(S.perk.equipe > 0); assert.equal(C.build(S, 'm_japon', 1, 1).error, 'unique'); assert.equal(Object.keys(MONUMENTS).length, LAND_KEYS.length + 1);
});
test('Une partie 6.2 s’ouvre, se rejoue et s’enregistre avec les nouveautés', () => {
  const old = JSON.parse(JSON.stringify(C.newGame({ village: true, seed: 5 }))); for (const k of ['done', 'sites', 'ways', 'crew', 'project', 'hold', 'perk']) delete old[k]; delete old.stock.module; old.stage = 12; const S = migrate(old); C.relink(S); S.flow = E.compute(S); for (let i = 0; i < 50; i += 1) E.step(S); assert.ok(S.iter); S.done.push('derniere'); S.credits = 1e5; assert.ok(C.startProject(S, 'd_vider').ok); const T = open(pack(S, 'a')); assert.equal(T.project, 'd_vider'); assert.ok(T.iter && T.decom); for (const r of RES_KEYS) assert.ok(T.stock[r] >= 0);
});
test('Bac à sable et ville de test : tout est ouvert, et les outils refusent la campagne', () => {
  const S = SANDBOX(); for (let i = 0; i < 30; i += 1) E.step(S); for (const k of Object.keys(BUILDINGS)) if (!BUILDINGS[k].land && !BUILDINGS[k].partner && !BUILDINGS[k].sea) assert.ok(C.available(S, k), k); assert.ok(cheat(C.newGame({ village: true, seed: 7 }), 'cash').error);
  const L = ready(JSON.parse(JSON.stringify(C.newGame({ village: true, seed: 7 })))); L.flow = E.compute(L); const n = L.stage; assert.ok(cheat(L, 'stage').ok); E.step(L); assert.equal(L.stage, n + 1); cheat(L, 'season'); assert.ok(L.time > 1800);
});
test('Textes de la suite et carnet : tout est écrit', () => {
  const need = [...PROJECT_KEYS.flatMap((k) => [`x_${k}`, `xd_${k}`, ...Object.keys(PROJECTS[k].ways || {}).map((w) => `way_${k}_${w}`)]), ...SITE_KEYS.flatMap((k) => [`st_${k}`, ...Object.keys(SITES[k]).map((u) => `use_${u}`)]), ...Object.keys(ALTS).map((k) => `alt_${k}`), ...CREW_KEYS, ...[...PROJECT_KEYS.flatMap((k) => (PROJECTS[k].ways ? Object.values(PROJECTS[k].ways) : [PROJECTS[k]])), ...SITE_KEYS.flatMap((k) => Object.values(SITES[k]).map((perk) => ({ perk })))].flatMap((o) => Object.keys(o.perk).map((k) => `k_${k}`))]; for (const k of need) assert.ok(TEXTS[k], k);
  const ids = BOOK.flatMap((g) => g.q.map(([k]) => `${g.id}.${k}`)); assert.equal(new Set(ids).size, ids.length); const A = Object.fromEntries(ids.map((k) => [k, 0])); A['bilan.note'] = '<b>'; assert.ok(bookText(A, 'x').split('\n').length > ids.length); for (const g of [...BOOK.map((x) => x.id), 'envoi']) assert.ok(!bookPanel(A, { book: g }).body.includes('<b>\n') && !/undefined/.test(bookPanel(A, { book: g }).body)); console.log(ids.length, 'questions');
});
test('Villes du mode test : toutes s’ouvrent au bon moment et tournent', async () => {
  const { readFile } = await import('node:fs/promises'); const { TOWNS } = await import('../src/ui/after.js'); const at = { debut: 4, pays: 6, anneau: 8, plasma: 11, apres: 12, reconversion: 12, villes: 12, nations: 12, releve: 12 };
  for (const id of TOWNS) { const S = ready(JSON.parse(await readFile(new URL(`../assets/tests/${id}.json`, import.meta.url)))); S.flow = E.compute(S); assert.equal(S.stage, at[id], id); for (let i = 0; i < 600 || (S.flow.net <= 0 && i < 3600); i += 1) E.step(S); assert.ok(S.credits > 1000 && S.flow.net > 0 && S.flow.pop > 100, `${id} ${S.flow.net}`); }
  const open1 = async (id) => ready(JSON.parse(await readFile(new URL(`../assets/tests/${id}.json`, import.meta.url)))); assert.equal(C.chapterLock(await open1('reconversion'), 'demontage'), null); assert.equal(nationState(await open1('villes'), 'japon'), 'pret'); assert.equal(nationState(await open1('nations'), 'japon'), 'cours'); assert.equal(C.chapterLock(await open1('releve'), 'releve'), null);
});
