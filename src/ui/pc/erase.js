// Interface PC, outil Démolir et ses voisins : ce qui est visé s'éclaire ; les routes s'effacent d'un clic ou d'un glissé.
import { N } from '../../core/data.js';
import { key } from '../../core/world.js';

const T = 2; const HALF = (N * T) / 2;
/** Tracé en L : d'abord l'horizontale, puis la verticale. */
export function path([c0, r0], [c1, r1]) { const out = [[c0, r0]]; let c = c0; let r = r0; while (c !== c1) { c += Math.sign(c1 - c); out.push([c, r]); } while (r !== r1) { r += Math.sign(r1 - r); out.push([c, r]); } return out; }

/** `g` : le jeu. `tool()` : l'outil tenu ('demolish', 'move', 'upgrade' ou rien). `raze(cases)` : efface des cases de route. */
export function createErase(g, root, { tool, raze }) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'pcraze'; root.append(svg);
  const stage = document.getElementById('stage');
  let a = null; let cells = []; let frame = 0; let lit = 0;
  const cellAt = (e) => { const [x, z] = g.view().ground(e.clientX, e.clientY); return [Math.max(0, Math.min(N - 1, Math.floor((x + HALF) / T))), Math.max(0, Math.min(N - 1, Math.floor((z + HALF) / T)))]; };
  const roads = (list) => { const set = new Set(g.S().roads); return list.filter(([c, r]) => set.has(key(c, r))); };
  const draw = () => {
    frame = 0; svg.innerHTML = cells.map(([c, r]) => `<polygon points="${[[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]].map(([x, y]) => g.view().screenOf(x, y).join(',')).join(' ')}"/>`).join('');
    if (cells.length) frame = requestAnimationFrame(draw);
  };
  const show = (list) => { cells = list; if (!frame) draw(); };
  const light = (id) => { if (id === lit) return; lit = id; g.view().select(id); };
  const clear = () => { a = null; show([]); if (lit) light(0); };

  stage.addEventListener('pointerdown', (e) => {
    if (tool() !== 'demolish' || e.button !== 0 || e.pointerType !== 'mouse') return;
    if (g.view().pick(e.clientX, e.clientY).id) return; // un bâtiment : le clic ordinaire s'en charge
    const c = cellAt(e); if (!roads([c]).length) return; e.stopPropagation(); e.preventDefault(); a = c; show([c]);
  }, true);
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !tool()) return;
    if (a) { e.stopPropagation(); show(roads(path(a, cellAt(e)))); return; }
    if (e.buttons) return;
    const id = g.view().pick(e.clientX, e.clientY).id || 0; light(id); show(tool() === 'demolish' && !id ? roads([cellAt(e)]) : []);
  }, true);
  stage.addEventListener('pointerup', (e) => { if (!a || e.button !== 0) return; e.stopPropagation(); const list = roads(path(a, cellAt(e))); clear(); if (list.length) raze(list); }, true);
  stage.addEventListener('pointerleave', () => { if (!a) clear(); });
  return { get busy() { return !!a; }, clear };
}
