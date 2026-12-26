// Mise à jour à la demande : compare la version en ligne, puis recharge le jeu sans aucune copie locale.
// La partie vit dans IndexedDB : elle n'est jamais touchée ici.
import { VERSION } from './core/data.js';

const CACHES = location.pathname.includes('/dev/') ? 'gotc-v5-dev-' : 'gotc-jeu-'; // les mêmes noms que dans sw.js : le jeu, sa version dev et l'ancien jeu partagent la même adresse

/** Version publiée. Lève une erreur sans connexion. */
export async function latest() {
  const r = await fetch(`src/core/data.js?v=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error(`version ${r.status}`);
  const v = /VERSION = '([^']+)'/.exec(await r.text())?.[1]; if (!v) throw new Error('version'); return v;
}
export const isNew = (v) => v !== VERSION;

/** Reprend chaque fichier en ligne, efface les copies de secours, puis relance la page. */
export async function refresh() {
  const here = new URL('./', location.href).href; const page = location.href.split(/[?#]/)[0];
  const files = new Set([page, ...performance.getEntriesByType('resource').map((e) => e.name.split(/[?#]/)[0]).filter((u) => u.startsWith(here))]);
  await fetch(page, { cache: 'reload' }); // sans réseau, on s'arrête ici et rien n'est effacé
  await Promise.all([...files].map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
  if ('serviceWorker' in navigator) for (const r of await navigator.serviceWorker.getRegistrations().catch(() => [])) if (r.scope === here) await r.unregister();
  if ('caches' in globalThis) for (const k of await caches.keys().catch(() => [])) if (k.startsWith(CACHES)) await caches.delete(k);
  const u = new URL(page); if (location.search.includes('debug')) u.searchParams.set('debug', ''); u.searchParams.set('maj', Date.now()); location.replace(u);
}
