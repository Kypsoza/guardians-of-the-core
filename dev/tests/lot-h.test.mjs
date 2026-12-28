// Lot H du GDD R3 : livraison, copie hors ligne, version, textes.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)); const read = (f) => fs.readFileSync(ROOT + f, 'utf8');
/** Liste des fichiers gardés pour jouer sans réseau, telle que sw.js la calcule. */
const kept = () => { const s = read('sw.js'); const a = s.indexOf('const FILES = ') + 14; return Function(`return ${s.slice(a, s.indexOf('];', a) + 1)}`)(); };

test('H03 sans réseau : chaque module chargé par le jeu est dans la copie locale, et chaque fichier gardé existe', () => {
  const files = kept(); const seen = new Set(); const walk = (f) => { if (seen.has(f)) return; seen.add(f); for (const m of read(f).matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+\.js)['"]/g)) walk(path.posix.join(path.posix.dirname(f), m[1])); };
  for (const m of read('index.html').matchAll(/src="([^"]+\.js)"/g)) if (!/^https?:/.test(m[1])) walk(m[1].replace(/^\.\//, '')); assert.ok(seen.size > 60, String(seen.size));
  assert.deepEqual([...seen].filter((f) => f.startsWith('src/') && !files.includes(f)), []); assert.deepEqual(files.filter((f) => f !== './' && !fs.existsSync(ROOT + f)), []); assert.equal(new Set(files).size, files.length);
});

test('H02 une longue absence se calcule par morceaux, avec le même résultat que d’un seul coup', async () => {
  const Store = await import('../src/core/save.js'); const E = await import('../src/core/economy.js'); const open = () => { const S = Store.open(JSON.parse(read('tests/parties/088-directeur.json'))); S.flow = E.compute(S); return S; };
  const seeded = (f) => { const old = Math.random; let s = 99; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; try { return f(); } finally { Math.random = old; } };
  const a = open(); const x = seeded(() => E.catchUp(a, 3600)); const b = open(); const parts = []; const y = seeded(() => { const run = E.catching(b, 3600); for (;;) { const p = run.next(); if (p.done) return p.value; parts.push(p.value); } });
  assert.ok(parts.length > 100); assert.equal(parts.at(-1), 1); assert.ok(parts.every((v, i) => !i || v >= parts[i - 1])); assert.deepEqual(x, y); assert.equal(a.credits, b.credits); assert.deepEqual(a.stock, b.stock);
});

test('H01 aucun texte du jeu n’annonce une version 1.0, et chaque texte existe en français et en anglais', async () => {
  assert.match(read('src/core/data.js'), /VERSION = '0\.\d+\.\d+'/); const n = new Set();
  for (const f of fs.readdirSync(ROOT + 'src/core').filter((x) => /^(texts\d+|i18n)\.js$/.test(x))) for (const m of read(`src/core/${f}`).matchAll(/([a-zA-Z_]\w*): \['((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)'\]/g)) { n.add(m[1]); assert.ok(m[2].trim() || !m[3].trim(), m[1]); assert.ok(m[3].trim() || !m[2].trim(), m[1]); assert.doesNotMatch(m[2] + m[3], /\b1\.0\b/, m[1]); }
  assert.ok(n.size > 2000, String(n.size));
});
