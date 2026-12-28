// Où vivent les données : la version DEV et le jeu officiel partagent la même adresse, donc le même navigateur.
// Chacune a ses propres parties, ses réglages et sa copie en ligne. DEV peut lire le jeu officiel, jamais l'écrire.
export const isDev = (path) => /\/dev\//.test(path || '');
export const ON_DEV = isDev(globalThis.location?.pathname);
export const MAIN = { db: 'gotc-v5', ls: 'gotc5_', cloud: '' };
export const HOME = ON_DEV ? { db: 'gotc-v5-dev', ls: 'gotc5dev_', cloud: 'dev-' } : MAIN;

/** Première visite de DEV : une copie des réglages officiels, sans l'identité de l'appareil ni le suivi de la copie en ligne. */
export function adoptPrefs(box, from = MAIN.ls, to = HOME.ls) {
  if (from === to || box.getItem(`${to}ne`)) return 0; let n = 0; const keys = Array.from({ length: box.length }, (_, i) => box.key(i)).filter((k) => k?.startsWith(from));
  for (const k of keys) { const name = k.slice(from.length); if (name === 'device') continue; let v = box.getItem(k); if (name === 'cloud') try { v = JSON.stringify({ ...JSON.parse(v), last: {}, at: 0 }); } catch { continue; } box.setItem(to + name, v); n += 1; }
  box.setItem(`${to}ne`, '1'); return n;
}
/** Toutes les parties d'une base, ou rien si elle n'existe pas. Ne crée jamais la base lue. */
export function readAll(name, idb = globalThis.indexedDB) {
  return new Promise((ok) => {
    let q; try { q = idb.open(name); } catch { ok([]); return; } let born = false;
    q.onupgradeneeded = () => { born = true; q.transaction.abort(); }; q.onerror = (e) => { e.preventDefault?.(); ok([]); }; q.onblocked = () => ok([]);
    q.onsuccess = () => { const d = q.result; if (born || !d.objectStoreNames.contains('saves')) { d.close(); ok([]); return; } const out = []; const tx = d.transaction('saves', 'readonly'); const c = tx.objectStore('saves').openCursor(); c.onsuccess = () => { const x = c.result; if (x) { out.push([x.key, x.value]); x.continue(); } }; tx.oncomplete = () => { d.close(); ok(out); }; tx.onerror = () => { d.close(); ok([]); }; };
  });
}
