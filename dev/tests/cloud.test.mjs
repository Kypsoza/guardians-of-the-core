// Copie en ligne : un faux Google Drive et un faux serveur, aucun accès au réseau.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import * as Save from '../src/core/save.js';
import { createCloud, decide } from '../src/cloud.js';
import worker from '../server/sauvegarde.js';

const drive = () => {
  const files = new Map(); let n = 0; const D = { files, off: false, bad: false, calls: 0 }; const md5 = (s) => createHash('md5').update(s).digest('hex'); const say = (b, status = 200) => new Response(JSON.stringify(b), { status });
  D.net = async (url, o = {}) => {
    D.calls += 1; if (D.off) throw new Error('hors ligne'); if (url.endsWith('/renew')) return D.bad ? say({}, 401) : say({ access: 'neuf', expires: 3600 }); if (D.bad || (o.headers?.Authorization !== 'Bearer neuf' && o.headers?.Authorization !== 'Bearer ok')) return say({}, 401);
    const id = /files\/([^?]+)/.exec(url)?.[1];
    if (o.method === 'PATCH') { files.get(id).body = o.body; return say({ id, md5Checksum: md5(o.body) }); }
    if (o.method === 'POST') { const part = o.body.split('\r\n\r\n'); const name = JSON.parse(part[1].split('\r\n--')[0]).name; const body = part[2].split('\r\n--')[0]; const k = `f${n += 1}`; files.set(k, { name, body }); return say({ id: k, md5Checksum: md5(body) }); }
    if (id) return new Response(files.get(id).body); return say({ files: [...files].map(([k, f]) => ({ id: k, name: f.name, md5Checksum: md5(f.body) })) });
  }; return D;
};
/** Un appareil : ses sauvegardes, sa mémoire de connexion et son jeu. */
const phone = (D, name, { box = 'b', token = 'ok' } = {}) => {
  const saves = {}; const mem = { cloud: { on: true, token, until: token ? Infinity : 0, box, last: {} } }; let seen = {}; const store = { read: async (k) => saves[k] || null, write: async (k, e) => { saves[`${k}:avant`] = saves[k]; saves[k] = structuredClone(e); return { ok: true }; }, open: Save.open };
  const cloud = createCloud({ store, get: (k) => mem[k], set: (k, v) => { mem[k] = v; }, net: D.net }); const P = { saves, cloud, mem, S: null };
  P.play = (s) => { for (let i = 0; i < s; i += 1) E.step(P.S); const env = Save.pack(P.S, name, seen); seen = env.seen; saves.campagne = env; }; P.load = () => { P.S = Save.open(saves.campagne); seen = saves.campagne.seen; }; P.sync = () => cloud.sync(['campagne']); return P;
};
const start = (P, seed) => { P.S = C.newGame({ seed }); return P; };

test('En ligne : une partie passe du téléphone à l’ordinateur, puis revient', async () => {
  const D = drive(); const a = start(phone(D, 'tel'), 4); a.play(300); assert.equal((await a.sync())[0].did, 'push'); assert.equal((await a.sync())[0].did, 'none');
  const b = phone(D, 'pc'); assert.equal((await b.sync())[0].did, 'pull'); b.load(); assert.equal(b.S.time, 300); b.play(200); assert.equal((await b.sync())[0].did, 'push');
  assert.equal((await a.sync())[0].did, 'pull'); a.load(); assert.equal(a.S.time, 500); assert.equal(D.files.size, 1);
});
test('En ligne : deux appareils ont avancé, le joueur choisit et rien ne se perd', async () => {
  for (const side of ['local', 'remote']) {
    const D = drive(); const a = start(phone(D, 'tel'), 4); a.play(300); await a.sync(); const b = phone(D, 'pc'); await b.sync(); b.load(); a.play(200); b.play(400); await a.sync(); const [ask] = await b.sync(); assert.equal(ask.did, 'ask'); assert.equal(b.saves.campagne.summary.time, 700);
    assert.ok(await b.cloud.resolve(ask, side)); assert.equal(b.saves.campagne.summary.time, side === 'local' ? 700 : 500); if (side === 'remote') assert.equal(b.saves['campagne:avant'].summary.time, 700); assert.equal((await b.sync())[0].did, 'none'); assert.equal((await a.sync())[0].did, side === 'local' ? 'pull' : 'none');
  }
});
test('En ligne : une partie à peine commencée laisse la place, une nouvelle partie voulue remplace l’ancienne', async () => {
  const D = drive(); const a = start(phone(D, 'tel'), 4); a.play(300); await a.sync(); const b = start(phone(D, 'pc'), 9); b.play(20); assert.equal((await b.sync())[0].did, 'pull'); b.load(); assert.equal(b.S.seed, 4);
  start(a, 12); a.play(10); assert.equal((await a.sync())[0].did, 'push'); assert.equal((await b.sync())[0].did, 'pull'); b.load(); assert.equal(b.S.seed, 12);
});
test('En ligne : panne, connexion expirée et copie abîmée ne touchent jamais la partie locale', async () => {
  const D = drive(); const a = start(phone(D, 'tel'), 4); a.play(300); await a.sync(); const before = JSON.stringify(a.saves.campagne); D.off = true; assert.deepEqual(await a.sync(), []); assert.equal(a.cloud.state.err, 'reseau'); D.off = false; D.bad = true; await a.sync(); assert.equal(a.cloud.state.paused, true); D.bad = false;
  await a.sync(); assert.equal(a.cloud.state.paused, false); const f = [...D.files.values()][0]; f.body = f.body.replace('campagne', 'campagnx'); f.body = JSON.stringify({ ...JSON.parse(f.body), sum: 'x' }); await a.sync(); assert.equal(a.cloud.state.err, 'abime'); assert.equal(JSON.stringify(a.saves.campagne), before);
  const c = phone(D, 'x', { token: '', box: '' }); await c.sync(); assert.equal(c.cloud.state.paused, true); const d = phone(drive(), 'y', { token: '' }); start(d, 3).play(5); assert.equal((await d.sync())[0].did, 'push');
});
test('En ligne : règle de décision', () => {
  assert.equal(decide(null, null), 'none'); const e = (sum, seen, time) => ({ gameId: 'g', sum, seen, summary: { time } }); assert.equal(decide(e('a', { x: 2 }, 900), e('b', { x: 1 }, 800), 'm'), 'push'); assert.equal(decide(e('a', { x: 1 }, 900), e('b', { x: 1, y: 1 }, 900), 'm'), 'pull'); assert.equal(decide(e('a', { x: 2 }, 900), e('b', { x: 1, y: 1 }, 900), 'm'), 'ask');
});
test('Petit serveur : il chiffre la clé, refuse les autres sites et ne la montre jamais', async () => {
  const real = globalThis.fetch; const seen = []; globalThis.fetch = async (u, o) => { const p = Object.fromEntries(o.body); seen.push(p); return new Response(JSON.stringify({ access_token: 'acces', expires_in: 3599, ...(p.code ? { refresh_token: 'CLE-DURABLE' } : {}) }), { status: p.code === 'faux' ? 400 : 200 }); };
  try {
    const env = { GOOGLE_SECRET: 'secret' }; const ask = (path, body, origin = 'https://kypsoza.github.io') => worker.fetch(new Request(`https://s.dev${path}`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), env);
    assert.equal((await ask('/code', { code: 'c' }, 'https://autre.site')).status, 403); const r = await (await ask('/code', { code: 'c' })).json(); assert.equal(r.access, 'acces'); assert.ok(r.box && !JSON.stringify(r).includes('CLE-DURABLE') && !JSON.stringify(r).includes('secret')); assert.equal(seen[0].redirect_uri, 'https://kypsoza.github.io');
    assert.equal((await (await ask('/renew', { box: r.box })).json()).access, 'acces'); assert.equal(seen[1].refresh_token, 'CLE-DURABLE'); assert.equal((await ask('/renew', { box: 'aaaa.bbbb' })).status, 401); assert.equal((await ask('/code', { code: 'faux' })).status, 401);
    assert.equal((await worker.fetch(new Request('https://s.dev/'), {})).status, 503); assert.equal((await worker.fetch(new Request('https://s.dev/'), env)).status, 200);
  } finally { globalThis.fetch = real; }
});

test('Se déconnecter tient, même pendant une synchronisation, et tout geste à confirmer garde sa demande', async () => {
  const D = drive(); const a = start(phone(D, 'tel', { token: '' }), 4); a.play(200); const run = a.sync(); a.cloud.disconnect(); await run; assert.equal(a.cloud.state.on, false); assert.equal(a.mem.cloud.on, false); assert.equal(a.mem.cloud.token, ''); assert.deepEqual(a.mem.cloud.last, {}); assert.ok(a.saves.campagne, 'la partie reste sur l’appareil');
  const src = (await import('node:fs')).readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); const list = /const CONFIRM = \[(.*?)\]/.exec(src)[1]; const asks = [...src.matchAll(/case '([\w-]+)':(?:(?!case ')[^])*?ui\.sure !==/g)].map((m) => m[1]); assert.ok(asks.length > 8); for (const k of asks) assert.ok(list.includes(`'${k}'`), k);
});
test('En ligne : une demande sans réponse est abandonnée et ne bloque pas les suivantes', async () => {
  const D = drive(); const a = start(phone(D, 'tel'), 4); a.play(300); let dead = true;
  const net = (url, o = {}) => (dead ? new Promise((_, no) => { o.signal?.addEventListener('abort', () => no(new Error('coupé'))); }) : D.net(url, o));
  const cloud = createCloud({ store: { read: async (k) => a.saves[k] || null, write: async () => ({ ok: true }), open: Save.open }, get: () => a.mem.cloud, set: () => {}, net, limit: 60 });
  assert.deepEqual(await cloud.sync(['campagne']), []); assert.equal(cloud.state.busy, false); assert.equal(cloud.state.err, 'reseau'); dead = false; assert.equal((await cloud.sync(['campagne']))[0].did, 'push');
});
