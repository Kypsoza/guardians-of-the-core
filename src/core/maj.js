// Mises à jour, partie sans écran : comparer deux numéros, lire le manifeste de version, et décider quand regarder s'il y a du neuf.
export const EVERY = 15 * 60000; export const GAP = 60000; // une vérification tous les quarts d'heure, jamais deux en moins d'une minute sans que le joueur le demande
const parts = (v) => (typeof v === 'string' && /^\d{1,6}(\.\d{1,6}){1,3}$/.test(v) ? v.split('.').map(Number) : null);
/** Compare deux numéros morceau par morceau : 0.10.9 vient avant 0.10.10. Rend -1, 0, 1, ou null si l'un des deux n'est pas un numéro. */
export function order(a, b) { const x = parts(a); const y = parts(b); if (!x || !y) return null; for (let i = 0; i < Math.max(x.length, y.length); i += 1) { const d = (x[i] || 0) - (y[i] || 0); if (d) return Math.sign(d); } return 0; }
export const newer = (found, mine) => order(found, mine) === 1;
/** Un manifeste valable pour ce jeu, ou null : autre canal, numéro illisible ou forme inattendue. Seuls des textes en sortent. */
export function manifest(x, channel) {
  if (!x || typeof x !== 'object' || x.channel !== channel || !parts(x.version)) return null; const pair = (p) => Array.isArray(p) && p.length === 2 && p.every((s) => typeof s === 'string' && s.length && s.length < 600);
  return { version: x.version, channel, news: (Array.isArray(x.news) ? x.news : []).filter((n) => n && pair(n.t) && pair(n.d)).slice(0, 6).map((n) => ({ t: n.t, d: n.d })) };
}
/**
 * Surveille le numéro en ligne. `load` : lit et valide le manifeste, ou lève une erreur. `sure(m)` : tous les fichiers de cette version sont-ils en ligne ?
 * Une seule demande à la fois ; les vérifications automatiques demandent un jeu visible et connecté.
 */
export function createWatch({ mine, load, sure = async () => true, now = () => Date.now(), visible = () => true, online = () => true, onFind = () => {} }) {
  let last = -Infinity; let flying = null; let told = '';
  const look = async () => {
    try { const m = await load(); if (!m) return { state: 'same' }; if (!newer(m.version, mine)) return { state: 'same', found: m }; if (!(await sure(m))) return { state: 'soon', found: m }; if (told !== m.version) { told = m.version; onFind(m); } return { state: 'new', found: m }; } catch { return { state: 'offline' }; }
  };
  return {
    /** `asked` : le joueur l'a demandé, on regarde tout de suite. Rend null quand il n'y a pas lieu de regarder. */
    check(asked = false) { if (flying) return flying; if (!asked && (now() - last < GAP || !visible() || !online())) return Promise.resolve(null); last = now(); flying = look().finally(() => { flying = null; }); return flying; },
    due: () => now() - last >= EVERY,
  };
}
/** Empreinte courte d'un texte, la même ici et dans tools/version.mjs. */
export function mark(text) { let a = 2166136261; let b = 5381; for (let i = 0; i < text.length; i += 1) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
/** Que dire après une relance demandée ? 'fait' si la version attendue tourne vraiment, 'encore' sinon. Une relance ne se demande jamais seule. */
export const landed = (want, mine) => (!want?.to ? '' : (order(mine, want.to) ?? -1) >= 0 ? 'fait' : 'encore');
