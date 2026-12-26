// Mesures de fluidité : calculs purs, sans page ni appareil.
export const near1 = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
/** Résumé d'une suite de durées d'images, en millisecondes. */
export function sumUp(list) {
  if (!list.length) return null; const s = [...list].sort((a, b) => a - b); const all = s.reduce((a, b) => a + b, 0); const q = (p) => near1(s[Math.min(s.length - 1, Math.floor(s.length * p))]);
  return { images: s.length, ips: near1((s.length * 1000) / all), median: q(0.5), p95: q(0.95), p99: q(0.99), pire: near1(s.at(-1)), lentes: s.filter((x) => x > 50).length };
}
/** 'fluide', 'correct' ou 'lent' : le même jugement pour tous les appareils. */
export const verdictOf = (r) => (!r || r.ips < 27 || r.p95 > 70 ? 'lent' : r.ips < 48 || r.p95 > 40 ? 'correct' : 'fluide');
