// La carte d'une partie qui n'existe pas encore, dessinée d'après sa graine : ce qu'on voit ici est ce qu'on aura.
import { N, RES } from '../core/data.js';
import { terrain, levels, siteOf } from '../core/world.js';
import { ORES as INK } from '../core/layers.js';
import { mapOf } from '../core/maps.js';

const GROUND = { herbe: '#a9d160', champ: '#b9d766', foret: '#6fa94a', eau: '#46b4e0', roc: '#98a1ad', sable: '#ecd9a0' }; const DRY = { herbe: '#eccb87', champ: '#dcc878', foret: '#a8a457' };
const made = new Map(); const PX = 5;
/** Image de la carte pour cette graine complète (celle qu'aura la partie). */
export function mapArt(seed) {
  if (made.has(seed)) return made.get(seed); const t = terrain(seed); const l = levels(seed); const dry = mapOf(seed) === 'desert'; const box = document.createElement('canvas'); box.width = box.height = N * PX; const x = box.getContext('2d'); const at = (c, r) => l[r * N + c] || 0;
  const base = (k) => (dry && DRY[k]) || GROUND[k] || (dry ? DRY.herbe : GROUND.herbe);
  for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { const k = t[r * N + c]; x.fillStyle = base(k); x.fillRect(c * PX, r * PX, PX, PX); const v = at(c, r); if (v && k !== 'eau') { x.fillStyle = `rgba(110,96,78,${0.2 + 0.16 * v})`; x.fillRect(c * PX, r * PX, PX, PX); } }
  // Une ombre au pied de chaque marche, une lumière sur son bord : les massifs se lisent sans légende.
  for (let r = 1; r < N; r += 1) for (let c = 1; c < N; c += 1) { const v = at(c, r); const up = at(c, r - 1) - v; const left = at(c - 1, r) - v; if (up > 0 || left > 0) { x.fillStyle = 'rgba(18,40,74,.32)'; if (up > 0) x.fillRect(c * PX, r * PX, PX, 2); if (left > 0) x.fillRect(c * PX, r * PX, 2, PX); } else if (up < 0 || left < 0) { x.fillStyle = 'rgba(255,255,255,.4)'; if (up < 0) x.fillRect(c * PX, r * PX, PX, 1.5); if (left < 0) x.fillRect(c * PX, r * PX, 1.5, PX); } }
  // Un point par gisement, au milieu de ses cases.
  const seen = new Set(); for (let k = 0; k < t.length; k += 1) { const m = t[k]; if (seen.has(k) || GROUND[m] && m !== 'sable' || !RES[m]) continue; const todo = [k]; seen.add(k); let sx = 0; let sy = 0; let n = 0; while (todo.length) { const i = todo.pop(); const c = i % N; const r = (i - c) / N; sx += c; sy += r; n += 1; for (const [a, b] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) { const j = b * N + a; if (a >= 0 && b >= 0 && a < N && b < N && !seen.has(j) && t[j] === m) { seen.add(j); todo.push(j); } } } if (n < 9) continue; x.beginPath(); x.arc((sx / n + 0.5) * PX, (sy / n + 0.5) * PX, Math.min(11, 4 + Math.sqrt(n)), 0, 7); x.fillStyle = `#${(INK[m] || 0x5d6b80).toString(16).padStart(6, '0')}`; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#fff'; x.stroke(); }
  const s = siteOf({ seed }); x.strokeStyle = '#12284a'; x.lineWidth = 2.5; x.setLineDash([6, 4]); x.strokeRect(s.c * PX, s.r * PX, s.size * PX, s.size * PX); const url = box.toDataURL('image/png'); if (made.size > 12) made.clear(); made.set(seed, url); return url;
}
