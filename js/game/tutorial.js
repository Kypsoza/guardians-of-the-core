// Tutoriel guidé façon tycoon mobile : une bulle compacte avec le personnage qui parle,
// une main animée sur ce qu'il faut toucher, et seul l'élément montré réagit.
// Règles : la bulle ne recouvre jamais la cible, aucune fenêtre ne cache le terrain
// quand l'action se fait sur la carte, et on ne touche jamais à l'aveugle.

import { CAST, avatarHtml } from './story.js';

const DONE_KEY = 'gotc_tuto_done_v4';

export function tutorialDone() {
  try { return localStorage.getItem(DONE_KEY) === '1'; } catch { return false; }
}
function markDone() { try { localStorage.setItem(DONE_KEY, '1'); } catch { /* ignore */ } }

export function createTutorial({ getS, G, ui, onTap, openPanel, closePanel, openTab, renderer, sfx }) {
  const root = document.getElementById('tuto');
  const veil = document.getElementById('tuto-veil');
  const hole = document.getElementById('tuto-hole');
  const hand = document.getElementById('tuto-hand');
  const panel = document.getElementById('tuto-panel');
  const text = document.getElementById('tuto-text');
  const avatar = document.getElementById('tuto-avatar');
  const nameEl = document.getElementById('tuto-name');
  const roleEl = document.getElementById('tuto-role');
  const next = document.getElementById('tuto-next');
  const q = (sel) => document.querySelector(sel);
  let S = getS();

  const has = (t) => S.buildings.find((b) => b.type === t);
  const ensure = (n) => { if (S.credits < n) S.credits = n; };
  const slotOf = (kind) => S.slots.find((s) => !s.b && s.kind === kind && G.zoneOpen(S, s.zone));
  const plus = (kind) => () => { const s = slotOf(kind); return s ? q(`.l3.plus[data-slot="${s.id}"]`) : null; };
  const focusSlot = (kind) => () => { const s = slotOf(kind); if (s) renderer.centerOn(s.c + 0.5, s.r + 0.5, 0.42); };
  const tile = (b) => (b ? { tile: [b.c, b.r], size: G.sizeOf(b) } : null);
  const onMap = (get) => () => { closePanel(); const t = get(); if (t) renderer.centerOn(t.tile[0] + (t.size - 1) / 2, t.tile[1] + (t.size - 1) / 2, 0.42); };
  const buildStep = (kind, type, who, say) => [
    { who, target: plus(kind), enter: () => { ui.mode = 'build'; focusSlot(kind)(); ensure(G.buildCost(S, type)); }, text: say, until: () => ui.panel?.kind === 'slot' || !!has(type) },
    { who, target: () => q(`#panel [data-type=${type}]`), enter: () => ensure(G.buildCost(S, type)), text: `Choisis : ${G.defOf({ type }).name}.`, until: () => !!has(type) },
  ];

  const STEPS = [
    { who: 'marcel', target: () => q('#btn-build'), enter: () => { closePanel(); ui.mode = null; }, text: 'Pour construire, touche le marteau.', until: () => ui.mode === 'build' },
    ...buildStep('river', 'moulin', 'marcel', 'Les + montrent les emplacements libres. Celui-ci est sur la Durance : parfait pour un moulin.'),
    ...buildStep('sable', 'carriere', 'camille', 'Il faut du sable pour le béton. Touche le + sur le gisement de sable.'),
    ...buildStep('fer', 'mine_fer', 'camille', 'Et du fer pour la ligne électrique. Touche le + sur le gisement de fer.'),
    { who: 'marcel', target: () => q('#tabs [data-tab=transport]'), enter: () => { ui.mode = null; closePanel(); }, text: 'Pas besoin de tracer des liaisons : les véhicules partent du dépôt et livrent tout seuls. Ouvre l’onglet Transport.', until: () => ui.tab === 'transport' },
    { who: 'marcel', target: () => q('#page [data-act=buy-veh][data-id=chariot]'), enter: () => ensure(G.vehicleCost(S, 'chariot')), text: 'Un seul chariot, c’est peu. Achètes-en un deuxième.', until: () => S.fleet.chariot.n >= 2 },
    { who: 'camille', target: () => q('#tabs [data-tab=map]'), text: 'Retour à la carte.', until: () => ui.tab === 'map' },
    { who: 'camille', target: () => tile(has('carriere')), enter: onMap(() => tile(has('carriere'))), text: 'Touche la carrière pour ouvrir sa fiche.', until: () => ui.panel?.kind === 'building' && ui.selected === has('carriere')?.id },
    { who: 'camille', target: () => q('#panel [data-act=level]'), enter: () => ensure(G.upgradeCost(S, has('carriere'), 1)), text: 'Améliore-la : à chaque palier (niveaux 10, 25, 50…), la production double !', until: () => has('carriere')?.lvl >= 2 },
    { who: 'ines', target: () => q('#questbar'), enter: () => closePanel(), text: 'La quête du moment est toujours ici. Touche « Aller » si tu ne sais plus quoi faire. Bonne construction !', button: "C'est parti !" },
  ];
  let entered = -1;
  let current = null;

  function start(step = 0) { S = getS(); S.tutorial = step; entered = -1; }
  function finish() { S.tutorial = null; markDone(); root.hidden = true; sfx.play('confirm'); }
  function setState(s) { S = s; root.hidden = true; }
  const active = () => S.tutorial != null && !root.hidden;

  function holeRect(target) {
    if (!target) return null;
    if (target.tile) {
      const [c, r] = target.tile; const size = target.size || 1;
      const p = renderer.tileToScreen(c + (size - 1) / 2, r + (size - 1) / 2);
      const w = 128 * size * p.zoom * 1.1; const h = 68 * size * p.zoom * 1.8;
      const rect = document.getElementById('stage').getBoundingClientRect();
      return { left: rect.left + p.x - w / 2, top: rect.top + p.y - h * 0.65, width: w, height: h, tile: target.tile };
    }
    if (target instanceof Element) {
      const r = target.getBoundingClientRect();
      if (!r.width) return null;
      return { left: r.left - 6, top: r.top - 6, width: r.width + 12, height: r.height + 12, el: target };
    }
    return null;
  }

  // Place la bulle du côté opposé à la cible, sans la recouvrir.
  function placePanel(rect) {
    const H = window.innerHeight;
    if (!rect) { panel.className = 'middle'; return; }
    const cy = rect.top + rect.height / 2;
    panel.className = cy > H * 0.5 ? 'top' : 'bottom';
    const pr = panel.getBoundingClientRect();
    const overlap = !(pr.bottom < rect.top || pr.top > rect.top + rect.height);
    if (overlap) panel.className = panel.className === 'top' ? 'bottom' : 'top';
  }

  function update() {
    S = getS();
    if (S.tutorial == null || !document.getElementById('story').hidden || !document.getElementById('modal').hidden) { root.hidden = true; return; }
    const step = STEPS[S.tutorial];
    if (!step) { finish(); return; }
    if (entered !== S.tutorial) {
      entered = S.tutorial;
      step.enter?.();
      const who = CAST[step.who] || CAST.camille;
      avatar.innerHTML = avatarHtml(step.who || 'camille');
      nameEl.textContent = who.name; roleEl.textContent = who.role;
      text.textContent = step.text;
      next.hidden = !step.button;
      next.textContent = step.button || '';
      panel.classList.remove('pop'); void panel.offsetWidth; panel.classList.add('pop');
    }
    if (step.until?.()) { S.tutorial += 1; sfx.play('done', 0.4); return; }
    root.hidden = false;
    const tgt = step.target?.();
    if (tgt instanceof Element) tgt.scrollIntoView({ block: 'nearest' });
    current = holeRect(tgt);
    // Étape sans action : le voile ne bloque rien d'autre que la carte ; étape avec cible : seul le trou réagit.
    veil.style.display = '';
    if (current) {
      Object.assign(hole.style, { display: 'block', left: `${current.left}px`, top: `${current.top}px`, width: `${current.width}px`, height: `${current.height}px` });
      hand.style.display = step.button ? 'none' : 'block';
      const below = current.top + current.height + 70 < window.innerHeight - 100;
      hand.classList.toggle('down', !below);
      hand.style.left = `${current.left + current.width / 2 - 18}px`;
      hand.style.top = below ? `${current.top + current.height - 6}px` : `${current.top - 52}px`;
    } else {
      hole.style.display = 'none'; hand.style.display = 'none';
    }
    placePanel(current);
  }

  // Seul l'élément montré réagit : le voile capte tout et ne relaie que le tap dans le trou.
  veil.addEventListener('click', (e) => {
    if (!current) return;
    const step = STEPS[S.tutorial];
    if (step?.button) return;
    const { left, top, width, height } = current;
    if (e.clientX < left || e.clientX > left + width || e.clientY < top || e.clientY > top + height) return;
    sfx.unlock();
    if (current.tile) onTap(current.tile[0], current.tile[1]);
    else if (current.el?.dataset.act || current.el?.tagName === 'BUTTON') current.el.click();
    else if (current.el?.dataset.slot) openPanel({ kind: 'slot', id: Number(current.el.dataset.slot) });
    else if (current.el?.dataset.bid) { const b = G.byId(S, Number(current.el.dataset.bid)); if (b) onTap(b.c, b.r); }
    else if (current.el) current.el.click();
  });
  next.addEventListener('click', () => {
    sfx.unlock();
    if (S.tutorial === STEPS.length - 1) finish(); else S.tutorial += 1;
  });
  document.getElementById('tuto-skip').addEventListener('click', finish);

  return { start, update, setState, finish, active };
}
