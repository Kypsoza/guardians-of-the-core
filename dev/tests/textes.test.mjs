// Deux fichiers de textes ne doivent jamais définir la même clé : la seconde effacerait la première sans rien dire.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const dir = new URL('../src/', import.meta.url); const files = fs.readdirSync(new URL('core/', dir)).filter((f) => /^texts\d+\.js$|^i18n\.js$/.test(f)); const keysIn = (s) => [...s.matchAll(/(?:^|[{,\s])([a-zA-Z_]\w*): \[['"`]/gm)].map((m) => m[1]);
test('textes 1.0 : aucune clé déjà prise, français et anglais toujours présents', async () => {
  const mine = keysIn(fs.readFileSync(new URL('core/texts22.js', dir), 'utf8')); const other = new Set(files.filter((f) => f !== 'texts22.js').flatMap((f) => keysIn(fs.readFileSync(new URL(`core/${f}`, dir), 'utf8')))); assert.deepEqual(mine.filter((k) => other.has(k)), []); assert.equal(new Set(mine).size, mine.length);
  const { MORE22 } = await import('../src/core/texts22.js'); for (const [k, v] of Object.entries(MORE22)) { assert.equal(v.length, 2, k); assert.ok(v[0] && v[1], k); const args = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(); assert.equal(args(v[0]), args(v[1]), k); }
});
test('textes 1.0 : chaque clé appelée par les nouveaux écrans existe', async () => {
  const { t } = await import('../src/core/i18n.js'); const none = []; for (const f of fs.readdirSync(new URL('ui/', dir)).filter((x) => /\.js$/.test(x)).map((x) => `ui/${x}`).concat('main.js')) for (const m of fs.readFileSync(new URL(f, dir), 'utf8').matchAll(/\bt\('(\w+)'/g)) if (m[1].length > 2 && t(m[1]) === m[1]) none.push(`${f} : ${m[1]}`); assert.deepEqual(none, []);
});
test('un texte récent n’en remplace pas un autre par accident', () => {
  const dir = new URL('../src/core/', import.meta.url); const seen = new Map(); const wanted = new Set(['manage', 'marche', 'd_marche', 'set_credits', 'world_t', 'pays_d', 'bp_daily', 'tu_marche_pick', 'tu_quartier_pick', 'tu_route_pick', 'tu_ferme_pick', 'lt_carte', 'le_carte']); // nouveaux mots voulus
  const files = ['i18n.js', ...fs.readdirSync(dir).filter((f) => /^texts\d+\.js$/.test(f)).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0])]; const bad = [];
  for (const f of files) for (const [, k] of fs.readFileSync(new URL(f, dir), 'utf8').matchAll(/(?:^|[,{]\s*)([a-z]\w*): \[/gm)) { const n = Number(f.match(/\d+/g)?.at(-1) || 0); if (f !== 'i18n.js' && n >= 28 && seen.has(k) && !wanted.has(k)) bad.push(`${k} : ${seen.get(k)} et ${f}`); seen.set(k, f); }
  assert.deepEqual(bad, []);
});
