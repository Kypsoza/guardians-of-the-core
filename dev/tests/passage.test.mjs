// Le passage d'une partie existante à la nouvelle région : rien ne se perd, même coupé à n'importe quel instant.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as Sv from '../src/core/save.js';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { renew } from '../src/core/renew.js';
import { evolveAll, oldLand, keepsake, ledger, judge, WORKS } from '../src/core/region.js';
import * as P from '../src/core/passage.js';

const FILES = ['debut', 'pays', 'villes', 'plasma', 'reconversion', 'anneau', 'nations', 'releve', 'apres'];
const load = (f) => { const S = Sv.migrate(JSON.parse(fs.readFileSync(new URL(`../assets/tests/${f}.json`, import.meta.url), 'utf8'))); S.slot = 'campagne'; renew(S); C.relink(S); S.flow = E.compute(S); return S; };
const copy = (x) => (x == null ? null : JSON.parse(JSON.stringify(x)));
/** Un magasin en mémoire. `hook(op, clé, enveloppe)` peut lever une erreur (coupure), rendre un échec, ou remplacer ce qui est lu. */
function shelf(hook = () => undefined) {
  const m = new Map(); const prefs = {}; const s = { m, hook, open: Sv.open, pack: Sv.pack, prefs: { get: (k) => copy(prefs[k]), set: (k, v) => { prefs[k] = copy(v); return true; } },
    read: async (k) => { const h = s.hook('read', k, m.get(k)); return h === undefined ? copy(m.get(k)) : h; }, put: async (k, e) => { const h = s.hook('put', k, e); if (h) return h; m.set(k, copy(e)); return { ok: true }; }, drop: async (k) => { m.delete(k); },
    write: async (k, e, x = null) => { const h = s.hook('write', k, e); if (h) return h; const o = m.get(k); if (Sv.newer(o)) return { newer: true }; if (o && x && o.sum !== x) return { conflict: true }; if (o) m.set(`${k}:avant`, copy(o)); m.set(k, copy(e)); return { ok: true }; } }; return s;
}
const SLOT = 'campagne'; const base = load('pays'); const ENV = Sv.pack(base, 'essai'); const go = (store, env = ENV, more = {}) => P.passage({ slot: SLOT, env, store, device: 'essai', ...more });

test('les parties types : habitants, argent, stocks, ITER et services gardés, puis la même vie pendant dix minutes', () => {
  let done = 0; for (const f of FILES) {
    const S = load(f); if (!oldLand(S)) continue; done += 1; const before = ledger(S); const kept = keepsake(S); const ids = S.buildings.map((b) => b.id).join(); const out = evolveAll(S); assert.ok(out.ok, `${f} ${out.why}`); assert.deepEqual(judge(before, ledger(S), S), [], f); assert.equal(keepsake(S), kept, f); assert.equal(S.buildings.map((b) => b.id).join(), ids, f); assert.equal(oldLand(S), false, f);
    const A = load(f); for (const X of [A, S]) { delete X.grace; delete X.lend; C.relink(X); X.flow = E.compute(X); } for (let i = 0; i < 300; i += 1) { E.step(A, 2); E.step(S, 2); }
    assert.ok(S.flow.pop >= A.flow.pop * 0.99 - 1, `${f} habitants ${S.flow.pop} ${A.flow.pop}`); assert.ok(S.credits - before.credits >= (A.credits - before.credits) - Math.abs(A.credits - before.credits) * 0.02 - 25, `${f} crédits ${S.credits} ${A.credits}`); assert.ok(Math.min(...Object.values(S.sat)) >= Math.min(...Object.values(A.sat)) - 0.02, f); assert.equal(S.stage, A.stage, f);
  }
  assert.equal(done, FILES.length, 'toutes les parties types sont passées');
});
test('le passage complet : copie gardée, une seule conversion, relecture identique', async () => {
  const store = shelf(); await store.write(SLOT, ENV); const seq = []; const r = await go(store, ENV, { tell: (k) => seq.push(k) }); assert.ok(r.did, r.why); assert.deepEqual(seq, WORKS); assert.equal(store.m.get(P.BACKUP(SLOT)).sum, ENV.sum); assert.ok(!store.m.has(P.TRIAL(SLOT))); assert.equal(store.m.get(SLOT).sum, r.env.sum);
  const Z = store.open(await store.read(SLOT)); const id = JSON.stringify(Z.region.moved); renew(Z); assert.equal(oldLand(Z), false); assert.equal(JSON.stringify(Z.region.moved), id); const again = await go(store, r.env); assert.deepEqual([again.did, again.why], [false, 'rien']); assert.equal(store.m.get(SLOT).savedAt, ENV.savedAt, 'l’absence se compte depuis la vraie date');
});
test('coupé à chaque écriture et à chaque lecture : la partie d’origine reste entière, ou la nouvelle est complète', async () => {
  let ops = 0; { const s = shelf(() => { ops += 1; }); await s.write(SLOT, ENV); ops = 0; await go(s); } assert.ok(ops >= 8);
  for (let cut = 1; cut <= ops; cut += 1) {
    const s = shelf(); await s.write(SLOT, ENV); let n = 0; s.hook = () => { n += 1; if (n >= cut) throw new Error('coupure'); }; const r = await go(s); s.hook = () => undefined;
    const now = s.m.get(SLOT); const st = Sv.open(now); if (now.sum === ENV.sum) assert.equal(r.did, false, `coupure ${cut}`); else { assert.equal(oldLand((renew(st), st)), false, `coupure ${cut}`); assert.equal(s.m.get(P.BACKUP(SLOT)).sum, ENV.sum); } assert.ok(P.recordOf(s, ENV.gameId).n <= 1);
    const next = await go(s, copy(now)); assert.ok(next.did || next.why === 'rien', `reprise après coupure ${cut} : ${next.why}`); assert.equal(s.m.get(P.BACKUP(SLOT)).sum, ENV.sum, 'la copie d’origine n’est jamais remplacée par la nouvelle');
  }
});
test('page fermée au milieu : un essai compté, pas de boucle, puis le joueur peut relancer', async () => {
  const s = shelf(); await s.write(SLOT, ENV); for (let i = 0; i < P.TRIES; i += 1) { let stop; const gone = new Promise((ok) => { stop = ok; }); go(s, ENV, { tell: (k) => { if (k === 'gisements') stop(); }, rest: async () => { if (s.gone) await new Promise(() => {}); }, }); s.gone = true; await Promise.race([gone, new Promise((ok) => { setTimeout(ok, 30); })]); }
  assert.equal(P.recordOf(s, ENV.gameId).n, P.TRIES); s.gone = false; assert.equal((await go(s)).why, 'essais'); assert.equal(s.m.get(SLOT).sum, ENV.sum); assert.ok((await go(s, ENV, { force: true })).did);
});
test('place pleine, copie abîmée, autre onglet : l’échec se dit et rien ne change', async () => {
  const cases = { place: (op) => (op === 'put' ? { error: true } : undefined), copie: (op, k, e) => (op === 'read' && k === P.BACKUP(SLOT) && e ? { ...e, sum: 'faux' } : undefined), relecture: (op, k, e) => (op === 'read' && k === P.TRIAL(SLOT) && e ? { ...e, sum: 'faux' } : undefined), conflit: (op) => (op === 'write' ? { conflict: true } : undefined) };
  for (const [why, hook] of Object.entries(cases)) { const s = shelf(); await s.write(SLOT, ENV); s.hook = hook; const r = await go(s); assert.deepEqual([r.did, r.why], [false, why]); assert.equal(s.m.get(SLOT).sum, ENV.sum, why); assert.ok(!s.m.has(P.TRIAL(SLOT)), why); }
  const s = shelf(); const ahead = Sv.pack({ ...base, time: base.time + 60 }, 'autre'); await s.write(SLOT, ahead); assert.equal((await go(s)).why, 'conflit'); assert.equal(s.m.get(SLOT).sum, ahead.sum);
});
test('retour en arrière puis reprise : les deux parties restent, et la conversion ne repart pas seule', async () => {
  const s = shelf(); await s.write(SLOT, ENV); const r = await go(s); const b = await P.goBack({ slot: SLOT, now: r.env, store: s }); assert.ok(b.ok); assert.equal(b.st.seed, base.seed); assert.equal(keepsake(b.st), keepsake(Sv.open(ENV))); assert.equal((await go(s, b.env)).why, 'refus'); assert.equal(s.m.get(P.AFTER(SLOT)).sum, r.env.sum);
  const f = await P.goForth({ slot: SLOT, now: b.env, store: s }); assert.ok(f.ok); assert.ok(f.st.region.v); assert.equal(oldLand(f.st), false); const lost = shelf(); assert.equal((await P.goBack({ slot: SLOT, now: null, store: lost })).error, 'vide');
});
test('Île, Montagne et Désert ne passent pas ; une partie de Provence toute neuve non plus', async () => {
  for (const map of ['ile', 'montagne', 'desert', 'provence']) { const S = C.newGame({ map, open: true }); renew(S); assert.equal(oldLand(S), false, map); const env = Sv.pack(S, 'essai'); const s = shelf(); await s.write(SLOT, env); assert.equal((await go(s, env)).why, 'rien', map); assert.equal(s.m.get(SLOT).sum, env.sum); }
});
