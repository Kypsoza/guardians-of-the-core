// La version DEV et le jeu officiel partagent un navigateur, jamais leurs parties.
import test from 'node:test'; import assert from 'node:assert/strict';
import { isDev, adoptPrefs, HOME, MAIN } from '../src/core/base.js'; import { createCloud } from '../src/cloud.js';

const box = (o) => { const m = new Map(Object.entries(o)); return { m, get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
test('seule l’adresse /dev/ change de rangement ; hors navigateur, rien ne bouge', () => { assert.ok(isDev('/guardians-of-the-core/dev/index.html')); assert.ok(!isDev('/guardians-of-the-core/')); assert.deepEqual(HOME, MAIN); });
test('DEV copie les réglages une seule fois, sans l’appareil, et ne touche pas aux originaux', () => {
  const b = box({ gotc5_lang: '"fr"', gotc5_device: '"abc"', gotc5_cloud: '{"on":true,"last":{"campagne":1},"at":5}', autre: '1' }); const before = [...b.m];
  assert.equal(adoptPrefs(b, 'gotc5_', 'gotc5dev_'), 2); for (const [k, v] of before) assert.equal(b.m.get(k), v); assert.equal(b.m.get('gotc5dev_lang'), '"fr"'); assert.equal(b.m.get('gotc5dev_device'), undefined); assert.deepEqual(JSON.parse(b.m.get('gotc5dev_cloud')), { on: true, last: {}, at: 0 });
  b.m.set('gotc5_lang', '"en"'); assert.equal(adoptPrefs(b, 'gotc5_', 'gotc5dev_'), 0); assert.equal(b.m.get('gotc5dev_lang'), '"fr"');
});
test('la copie en ligne de DEV porte un autre nom : celle du jeu officiel n’est ni lue ni écrite', async () => {
  const calls = []; const env = { sum: 's', gameId: 'g', seen: {}, summary: { time: 500 } }; const reply = (o) => ({ ok: true, status: 200, json: async () => o });
  const net = async (url, opt = {}) => { calls.push([opt.method || 'GET', url, opt.body || '']); return url.includes('spaces=') ? reply({ files: [{ id: 'PROD', name: 'campagne.json', md5Checksum: 'x' }] }) : reply({ id: 'n', md5Checksum: 'y' }); };
  const c = createCloud({ tag: 'dev-', net, get: () => ({ on: true, token: 'a', until: Infinity }), set() {}, store: { read: async () => env, write: async () => ({ ok: true }), open() {}, compare: () => 'left' } }); const out = await c.sync(['campagne']);
  assert.equal(out[0].did, 'push'); assert.ok(calls.every(([, u]) => !u.includes('PROD'))); assert.ok(calls.some(([m, , b]) => m === 'POST' && b.includes('"dev-campagne.json"')));
});
