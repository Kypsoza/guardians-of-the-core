// Écrit version.json (numéro et nouveautés) et fichiers.json (empreintes), d'après le jeu lui-même. À lancer après chaque changement : node tools/version.mjs
// Avec un dossier en plus, écrit ceux de ce dossier : tools/publier.sh s'en sert pour l'adresse principale.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

export async function build(dir, channel) {
  const load = (f) => import(pathToFileURL(path.join(dir, f)).href); const { VERSION } = await load('src/core/data.js'); const { NOVEL, copyOf } = await load('src/core/novel.js'); const { t, setLang } = await load('src/core/i18n.js'); const { mark } = await load('src/core/maj.js');
  const both = (k) => ['fr', 'en'].map((l) => { setLang(l); return t(k).replace(/<[^>]+>/g, ''); }); const news = NOVEL.filter((n) => n.release === VERSION && n.kind !== 'corrige').map((n) => ({ t: both(copyOf(n)), d: both(`${copyOf(n)}_d`) })); setLang('fr');
  const sw = readFileSync(path.join(dir, 'sw.js'), 'utf8'); const FILES = new Function(`${/const FILES = \[[\s\S]*?\n?\];/.exec(sw)[0]} return FILES;`)(); const names = ['sw.js', ...FILES.filter((f) => f !== './' && /\.(js|css|html|webmanifest)$/.test(f))].sort(); const files = Object.fromEntries(names.map((f) => [f, mark(readFileSync(path.join(dir, f), 'utf8'))]));
  return { 'version.json': `${JSON.stringify({ channel, version: VERSION, news })}\n`, 'fichiers.json': `${JSON.stringify({ version: VERSION, files })}\n` };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const home = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const dir = process.argv[2] ? path.resolve(process.argv[2]) : home; const out = await build(dir, dir === home ? 'dev' : 'jeu'); for (const [f, text] of Object.entries(out)) writeFileSync(path.join(dir, f), text); console.log(`${dir === home ? 'dev' : 'jeu'} : ${JSON.parse(out['version.json']).version}`);
}
