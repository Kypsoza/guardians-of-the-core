// Travaux qui avancent tout seuls (0.7) : chantiers des monuments d'exposition. Appelé seulement quand le joueur est là.
import { BUILDINGS } from './data.js';
import { note } from './shots.js';
export function works(S, dt, ev) {
  for (const b of S.buildings) if (b.raw && b.work && S.time >= b.work) { delete b.work; if (b.raw < BUILDINGS[b.type].parts.length) { b.raw += 1; ev.push({ type: 'monument_etape', id: b.id, building: b.type, n: b.raw }); } else { delete b.raw; note(S, 'expo', b.type); ev.push({ type: 'monument_fini', id: b.id, building: b.type }); } }
}
