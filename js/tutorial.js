// Didacticiel guidé façon tycoon mobile : la mascotte explique, un projecteur et une
// flèche montrent quoi toucher, et seul l'élément montré réagit. Pendant le didacticiel,
// l'Instabilité et les événements sont gelés (voir tick() dans loop.js).

const DONE_KEY = 'gotc_tuto_done_v1';
const TIPS_KEY = 'gotc_tips_v1';

export function tutorialDone() {
  try { return localStorage.getItem(DONE_KEY) === '1'; } catch { return false; }
}
function markDone() { try { localStorage.setItem(DONE_KEY, '1'); } catch { /* ignore */ } }

/** Astuces affichées une seule fois (premier événement, première ruine…). */
export function tipOnce(id, show) {
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem(TIPS_KEY) || '[]'); } catch { /* ignore */ }
  if (seen.includes(id)) return;
  seen.push(id);
  try { localStorage.setItem(TIPS_KEY, JSON.stringify(seen)); } catch { /* ignore */ }
  show();
}

export function createTutorial({ S, G, ui, select, closeSheet, renderer, sfx }) {
  const root = document.getElementById('tuto');
  const hole = document.getElementById('tuto-hole');
  const arrow = document.getElementById('tuto-arrow');
  const panel = document.getElementById('tuto-panel');
  const text = document.getElementById('tuto-text');
  const img = document.getElementById('tuto-img');
  const next = document.getElementById('tuto-next');
  const q = (sel) => document.querySelector(sel);
  const free = (exclude) => [[-1, 0], [0, -1], [2, 0], [0, 2], [-1, 1], [1, -1], [2, 1], [1, 2], [-1, -1], [2, -1], [-1, 2], [2, 2]]
    .find(([c, r]) => !G.buildingAt(S, c, r) && `${c},${r}` !== exclude);
  let slotA = null; let slotB = null;
  const sheetIs = (kind, slot) => ui.sheet?.kind === kind && (!slot || (ui.sheet.c === slot[0] && ui.sheet.r === slot[1]));
  const ensureEnergy = (type) => { const c = G.buildCost(S, type); if (S.resources.energie < c) S.resources.energie = c; };

  const STEPS = [
    { mood: 0, text: "Salut, Gardien ! Je suis ton ingénieur en chef. Je vais te montrer comment faire tourner ce réacteur. C'est rapide, promis.", button: 'Suivant' },
    { mood: 0, target: () => q('#st-energie'), text: "Voici ton Énergie. Le Noyau en produit en continu : elle sert à construire, et toute l'Énergie produite compte pour ton objectif.", button: 'Suivant' },
    { mood: 0, target: () => q('#chip-demand'), text: "Ton objectif : remplir cette jauge de Demande Mondiale avant d'avoir épuisé tes 12 générations d'ingénieurs.", button: 'Suivant' },
    { mood: 1, target: () => q('#st-instab'), text: "Et voici le danger : l'Instabilité. Elle monte toute seule. À 100 %, c'est le collapse et la génération s'arrête. (Pendant ce tutoriel, elle est gelée.)", button: 'Suivant' },
    { mood: 0, target: () => q('#main-action'), text: 'Construisons quelque chose ! Touche le bouton « Construire ».', enter: () => { ui.placing = false; closeSheet(); }, until: () => ui.placing },
    { mood: 0, target: () => ({ tile: slotA }), enter: () => { slotA = free(); }, text: 'Les cases lumineuses sont les emplacements libres. Touche celle-ci, collée au Noyau.', until: () => sheetIs('slot', slotA) },
    { mood: 0, target: () => q('#sheet [data-type=habitat]'), enter: () => ensureEnergy('habitat'), text: "Choisis le Module d'Habitat : il loge les ingénieurs et augmente toute ta production de 8 %.", until: () => S.buildings.some((b) => b.type === 'habitat') },
    { mood: 0, text: 'La construction prend quelques secondes. Regarde la barre orange au-dessus du chantier…', until: () => S.buildings.some((b) => b.type === 'habitat' && b.progress >= 1) },
    { mood: 1, target: () => q('#main-action'), enter: () => { S.flags.firstSpike = true; closeSheet(); }, text: "Bravo ! Maintenant, protégeons-nous de l'Instabilité. Touche encore « Construire ».", until: () => ui.placing },
    { mood: 0, target: () => ({ tile: slotB }), enter: () => { slotB = free(`${slotA}`); }, text: 'Les bâtiments collés au Noyau sont plus efficaces. Touche cet emplacement.', until: () => sheetIs('slot', slotB) },
    { mood: 0, target: () => q('#sheet [data-type=anneaux]'), enter: () => ensureEnergy('anneaux'), text: "Construis des Anneaux Magnétiques : ils font baisser l'Instabilité en permanence.", until: () => S.buildings.some((b) => b.type === 'anneaux') },
    { mood: 0, target: () => ({ tile: [0, 0], size: 2 }), enter: () => closeSheet(), text: 'Parfait. Touche maintenant le Noyau pour voir ses réglages.', until: () => sheetIs('core') },
    { mood: 2, target: () => q('#sheet [data-act=overclock]'), text: "La Surcharge : ×2,5 d'Énergie, mais l'Instabilité grimpe 3 fois plus vite. Le Dernier Recours, à côté, la fait redescendre une fois par génération.", button: 'Compris' },
    { mood: 0, enter: () => closeSheet(), text: "Voilà le principe : construis, surcharge pour produire un max, et quand le collapse arrive, ton Savoir rend la génération suivante plus forte. Le bouton en bas à gauche ouvre le menu. À toi de jouer !", button: "C'est parti !" },
  ];

  let entered = -1;

  function start() { S.tutorial = 0; entered = -1; }
  function finish() { S.tutorial = null; markDone(); root.hidden = true; sfx.play('confirm'); }

  function holeRect(target) {
    if (!target) return null;
    if (target.tile) {
      const [c, r] = target.tile; const size = target.size || 1;
      const p = renderer.tileScreen(c + (size - 1) / 2, r + (size - 1) / 2);
      const z = renderer.zoom();
      const w = 128 * size * z * 1.05; const h = 64 * size * z * 1.9;
      const rect = document.getElementById('scene').getBoundingClientRect();
      return { left: rect.left + p.x - w / 2, top: rect.top + p.y - h * 0.62, width: w, height: h, tile: target.tile };
    }
    if (target instanceof Element) {
      const r = target.getBoundingClientRect();
      if (!r.width) return null;
      return { left: r.left - 6, top: r.top - 6, width: r.width + 12, height: r.height + 12, el: target };
    }
    return null;
  }

  let current = null;
  function update() {
    if (S.tutorial == null || S.phase !== 'play') { root.hidden = true; return; }
    const step = STEPS[S.tutorial];
    if (!step) { finish(); return; }
    if (entered !== S.tutorial) {
      entered = S.tutorial;
      step.enter?.();
      text.textContent = step.text;
      img.src = `assets/sprites/mascotte-${step.mood}.png`;
      next.hidden = !step.button;
      next.textContent = step.button || '';
    }
    if (step.until?.()) { S.tutorial += 1; sfx.play('done', 0.4); return; }
    root.hidden = false;
    current = holeRect(step.target?.());
    const H = window.innerHeight;
    if (current) {
      Object.assign(hole.style, { display: 'block', left: `${current.left}px`, top: `${current.top}px`, width: `${current.width}px`, height: `${current.height}px` });
      arrow.style.display = 'block';
      const below = current.top < 140;
      arrow.classList.toggle('up', below);
      arrow.style.left = `${current.left + current.width / 2 - 20}px`;
      arrow.style.top = below ? `${current.top + current.height + 4}px` : `${current.top - 46}px`;
      const cy = current.top + current.height / 2;
      panel.className = cy > H * 0.5 ? 'top' : 'bottom';
    } else {
      hole.style.display = 'none'; arrow.style.display = 'none';
      panel.className = 'middle';
    }
  }

  // Seul l'élément montré réagit : le voile capte tout et ne relaie que le tap dans le trou.
  document.getElementById('tuto-veil').addEventListener('click', (e) => {
    if (!current) return;
    const { left, top, width, height } = current;
    if (e.clientX < left || e.clientX > left + width || e.clientY < top || e.clientY > top + height) return;
    if (current.tile) select(current.tile[0], current.tile[1]);
    else if (current.el && !STEPS[S.tutorial]?.button) current.el.click();
  });
  next.addEventListener('click', () => {
    sfx.unlock();
    if (S.tutorial === STEPS.length - 1) finish(); else S.tutorial += 1;
  });
  document.getElementById('tuto-skip').addEventListener('click', () => { closeSheet(); finish(); });

  return { start, update, active: () => S.tutorial != null };
}
