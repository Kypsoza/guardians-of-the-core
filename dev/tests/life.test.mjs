// Vie de la ville : bonheur, lois, décisions, recherche à étudier, et reprise des anciennes parties.
import { FAMILIES } from '../src/core/family.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import * as Mood from '../src/core/mood.js';
import * as Laws from '../src/core/laws.js';
import * as R from '../src/core/research.js';
import { ASKS, PACE, answer, moments, canPick } from '../src/core/choices.js';
import { TECHS, BRANCHES, BUILDINGS } from '../src/core/data.js';
import { tiers } from '../src/ui/tree.js';
import { migrate } from '../src/core/save.js';

const town = () => { const S = migrate(JSON.parse(fs.readFileSync(new URL('../assets/tests/villes.json', import.meta.url)))); S.credits = 1e5; S.flow = E.compute(S); return S; }; const never = () => 0.999;
test('Arbres : chaque découverte a sa case, ses parents existent et sont dans le même arbre', () => {
  for (const [k, T] of Object.entries(TECHS)) { assert.ok(BRANCHES.includes(T.branch) || FAMILIES.some((f) => f.branch === T.branch && f.id === T.fam), k); for (const a of [T.after].flat().filter(Boolean)) assert.equal(TECHS[a]?.branch, T.branch, `${k} après ${a}`); if (T.x) assert.equal(TECHS[T.x].x, k); }
  for (const b of [...BRANCHES, ...FAMILIES.map((f) => f.branch)]) { const cols = tiers(b); const all = cols.flat(); assert.deepEqual([...all].sort(), Object.keys(TECHS).filter((k) => TECHS[k].branch === b).sort(), b); assert.ok(cols.length <= 3, `${b} : trois paliers au plus`); cols.forEach((c, i) => { for (const k of c) for (const a of [TECHS[k].after].flat().filter(Boolean)) assert.ok(cols.slice(0, i).some((x) => x.includes(a)), `${k} après ${a}`); }); }
});
test('Recherche : payée, étudiée, une seule à la fois, et un échec aide l’essai suivant', () => {
  const S = town(); S.techs = ['ind1', 'ind2']; S.stage = 8; S.pr = 5000; S.study = null; S.know = {}; const k = 'alliages'; assert.ok(TECHS[k].risk); const p0 = S.pr; assert.ok(C.research(S, k).ok); assert.equal(S.pr, p0 - TECHS[k].pr); assert.equal(C.techState(S, k), 'cours'); assert.equal(C.techState(S, 'en1'), 'occupe'); assert.ok(!S.techs.includes(k));
  const before = R.chanceOf(S, k); const ev = []; for (let i = 0; i < TECHS[k].min * 60 + 5 && S.study; i += 1) R.study(S, 1, never, ev); assert.equal(ev.at(-1).type, 'essai_rate'); assert.ok(R.chanceOf(S, k) > before); assert.ok(!S.techs.includes(k));
  S.pr = 5000; assert.ok(C.research(S, k).ok); for (let i = 0; i < 2000 && S.study; i += 1) R.study(S, 1, () => 0, ev); assert.ok(S.techs.includes(k));
});
test('Deux voies qui s’excluent : la seconde se rouvre en payant quatre fois', () => {
  const S = town(); S.techs = ['ind1', 'aut1', 'aut2', 'robots']; S.stage = 8; S.pr = 5000; S.study = null; assert.equal(C.techState(S, 'compagnons'), 'fermee'); assert.ok(C.research(S, 'compagnons').error); assert.ok(C.switchTech(S, 'compagnons').ok); assert.ok(!S.techs.includes('robots')); assert.ok(5000 - S.pr >= TECHS.compagnons.pr * R.REOPEN - 1);
});
test('Bonheur : le loisir et la sécurité comptent, une ville triste finit par faire grève', () => {
  const S = town(); const a = Mood.causesOf(S); const lab = S.buildings.find((b) => b.type === 'labo'); for (const type of ['musee', 'musee', 'caserne', 'caserne']) S.buildings.push({ ...lab, id: S.nextId++, type, w: BUILDINGS[type].size }); S.flow = E.compute(S); const b = Mood.causesOf(S); assert.ok(b.loisirs > a.loisirs); assert.ok(b.securite > a.securite);
  assert.ok(Mood.joyWait({ ...S, joy: 80 }) < 1 && Mood.joyWait({ ...S, joy: 25 }) > 1); const T = town(); T.joy = 5; T.sat.repas = 0; const ev = []; for (let i = 0; i < 2400 && !ev.length; i += 1) { T.joy = Math.min(T.joy, 15); Mood.mood(T, T.flow, 1, ev); } assert.equal(ev[0]?.type, 'greve'); for (let i = 0; i < 200 && ev.length < 2; i += 1) Mood.mood(T, T.flow, 1, ev); assert.equal(ev[1]?.type, 'reprise');
});
test('Fête : elle coûte des repas et des crédits, puis la ville se repose', () => {
  const S = town(); S.joy = 80; S.fest = 0; S.stock.repas = 1e5; const c = S.credits; assert.ok(C.feast(S).ok); assert.ok(S.credits < c && S.stock.repas < 1e5); assert.equal(Mood.festState(S).why, 'repos');
});
test('Conseil : cinq votes, une loi contraire est refusée, passer en force fâche la ville', () => {
  const S = town(); S.laws = []; S.voices = {}; S.nextVote = 0; assert.equal(Laws.votes(S, 'repas_ecole').length, 5); const k = Laws.LAW_KEYS.find((x) => Laws.LAWS[x].not && !Laws.LAWS[x].from); S.joy = 60; assert.ok(C.pass(S, k, true).ok); assert.ok(S.laws.includes(k)); assert.equal(Laws.lawState(S, Laws.LAWS[k].not), 'contraire'); const o = Laws.LAW_KEYS.find((x) => x !== k && x !== Laws.LAWS[k].not); assert.ok(C.pass(S, o, true).error); S.time += 1000; assert.ok(C.unpass(S, k).ok); assert.ok(!S.laws.includes(k));
  for (const x of Laws.LAW_KEYS) { const T = town(); T.laws = []; T.stage = 12; T.nextVote = 0; const f = E.compute(T); assert.ok(C.pass(T, x, true).ok, x); const g = T.flow; assert.ok(Number.isFinite(g.net) && Number.isFinite(f.net), x); }
});
test('Décisions : toujours une réponse possible sans rien avoir, et jamais de caisse vide', () => {
  for (const [id, A] of Object.entries(ASKS)) { const S = town(); S.credits = 0; for (const r of Object.keys(S.stock)) S.stock[r] = 0; assert.ok(A.opts.some((o) => !canPick(S, o).error), `${id} sans issue`); A.opts.forEach((o, n) => { for (const luck of [0, 0.999]) { const T = town(); T.ask = { id, at: T.time }; const r = answer(T, n, () => luck); if (r.error) continue; assert.equal(T.ask, null); assert.ok(T.credits >= 0 && Object.values(T.stock).every((q) => q >= 0), `${id} ${n}`); T.flow = E.compute(T); assert.ok(Number.isFinite(T.flow.net), id); } }); }
});
test('Une décision oubliée est rappelée, puis réglée par le choix prudent', () => {
  const S = town(); S.prep = undefined; S.stage = 4; S.event = null; S.play = null; S.moments = ['plan']; S.ask = { id: 'foret', at: S.time }; const ev = []; for (let i = 0; i <= PACE.wait + 1 && S.ask; i += 1) { S.time += 1; moments(S, {}, never, ev); } assert.deepEqual(ev.map((e) => e.type), ['rappel', 'prudent']); assert.equal(S.ask, null);
});
test('Les anciennes parties gardent leur ville et leurs recherches, et reçoivent les nouveautés', () => {
  const raw = JSON.parse(fs.readFileSync(new URL('../assets/tests/villes.json', import.meta.url))); const n = raw.buildings.length; const techs = [...raw.techs]; delete raw.life; raw.time = 5000; const S = migrate(raw); assert.equal(S.life, 1); assert.ok(S.flags.news); for (const k of techs) assert.ok(S.techs.includes(k)); assert.ok(S.buildings.length >= n - 1); for (let i = 0; i < 1200; i += 1) E.step(S, 1); assert.ok(S.joy > 20 && S.joy <= 100, `bonheur ${S.joy}`); assert.ok(Number.isFinite(S.credits));
});
