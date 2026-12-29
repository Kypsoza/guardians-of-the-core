// Mise à jour : lit le numéro en ligne, puis reprend et vérifie chaque fichier avant de relancer la page.
// Rien n'est jamais effacé ici : ni les parties (IndexedDB), ni les réglages, ni la copie hors ligne. Le nouveau sw.js remplace la sienne une fois complète.
import { VERSION } from './core/data.js';
import { manifest, mark } from './core/maj.js';

export const CHANNEL = location.pathname.includes('/dev/') ? 'dev' : 'jeu'; // chaque adresse a son propre manifeste, lu à côté d'elle
const get = async (u, cache = 'no-store') => { const stop = new AbortController(); const timer = setTimeout(() => stop.abort(), 20000); try { const r = await fetch(u, { cache, signal: stop.signal }); if (!r.ok) throw new Error(`${u} ${r.status}`); return await r.text(); } finally { clearTimeout(timer); } };
/** Le manifeste en ligne, ou null s'il ne concerne pas ce jeu. Lève une erreur sans connexion. */
export async function latest() { const text = await get(`version.json?v=${Date.now()}`); let x; try { x = JSON.parse(text); } catch { return null; } return manifest(x, CHANNEL); }
/** La version annoncée est-elle entièrement en ligne ? Le manifeste, la liste des fichiers et le code doivent dire le même numéro. */
export async function complete(m) {
  const q = `?v=${Date.now()}`; const [list, data] = await Promise.all([get(`fichiers.json${q}`), get(`src/core/data.js${q}`)]); let l; try { l = JSON.parse(list); } catch { return false; } return l.version === m.version && /VERSION = '([^']+)'/.exec(data)?.[1] === m.version;
}
/** Reprend chaque fichier et compare son empreinte. Rend 'pret', ou 'attente' si la mise en ligne n'est pas finie. Lève une erreur sans connexion. */
export async function fetchAll(version) {
  const l = JSON.parse(await get(`fichiers.json?v=${Date.now()}`)); if (l.version !== version) return 'attente'; const todo = Object.entries(l.files); let good = true;
  await Promise.all(Array.from({ length: 8 }, async () => { for (let x = todo.pop(); x && good; x = todo.pop()) { const text = await get(x[0], 'reload'); if (mark(text) !== x[1]) good = false; } })); return good ? 'pret' : 'attente';
}
/** Relance la page une seule fois. L'adresse garde ses options. */
export function relaunch() { const u = new URL(location.href); u.hash = ''; u.searchParams.set('maj', Date.now()); location.replace(u); }
export { VERSION };
