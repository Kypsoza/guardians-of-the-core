// Tutoriel façon Production Chain Tycoon : 3 étapes guidées par une main animée, racontées par
// l'ingénieure en une phrase. Seule la cible réagit. Ensuite, une bulle explique chaque nouveauté
// la première fois (dans main.js).

import { CAST, avatarHtml } from './story.js';
import { ENTREPOT_AT } from './world.js';

const DONE_KEY = 'gotc_tuto_done_v6';

export function tutorialDone() {
  try { return localStorage.getItem(DONE_KEY) === '1'; } catch { return false; }
}
function markDone() { try { localStorage.setItem(DONE_KEY, '1'); } catch { /* ignore */ } }

export function createTutorial({ getS, G, ui, onTap, openTab, closePanel, renderer, sfx }) {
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
  const forest = () => { const w = has('entrepot') || ENTREPOT_AT; const c = w.c - 2; const r = w.r; return { tile: [c, r], size: 2 }; };
  const STEPS = [
    { target: () => q('#tabs [data-tab=build]'), enter: () => { closePanel(); ui.place = null; }, text: 'Bienvenue à Cadarache ! Ici, tes ressources sont ta monnaie. Touche « Construire ».',
      until: () => ui.tab === 'build' || ui.place === 'scierie' || !!has('scierie') },
    { target: () => q('#panel .bcard[data-type=scierie]'), enter: () => { ui.cat = 'gather'; if (ui.tab !== 'build') openTab('build'); }, text: 'La scierie coupe du bois dans la forêt. Touche-la.',
      until: () => ui.place === 'scierie' || !!has('scierie'), back: () => (ui.tab !== 'build' && !ui.place ? 0 : null) },
    { target: forest, enter: () => { const f = forest(); renderer.centerOn(f.tile[0] + 0.5, f.tile[1] + 0.5, 0.45); }, text: 'Pose-la sur la forêt, collée à l’entrepôt : tout ce qu’elle coupe ira dans ton stock.',
      until: () => !!has('scierie'), back: () => (ui.place !== 'scierie' && !has('scierie') ? 0 : null) },
    { enter: () => closePanel(), text: 'Bravo ! Regarde ton bois monter en haut de l’écran. Construis vite un laboratoire de recherche : chaque nouveau bâtiment doit d’abord y être découvert. Suis les quêtes en haut à droite, je t’expliquerai chaque nouveauté.', button: 'À toi de jouer !' },
  ];
  let entered = -1;
  let current = null;

  function start(step = 0) { S = getS(); S.tutorial = step; entered = -1; }
  function finish() { S = getS(); S.tutorial = null; markDone(); root.hidden = true; sfx.play('confirm'); }
  const active = () => S.tutorial != null && !root.hidden;

  function holeRect(target) {
    if (!target) return null;
    if (target.tile) {
      const [c, r] = target.tile; const size = target.size || 1;
      const p = renderer.tileToScreen(c + (size - 1) / 2, r + (size - 1) / 2);
      const w = 128 * size * p.zoom * 1.05; const h = w * 0.62;
      const rect = document.getElementById('stage').getBoundingClientRect();
      return { left: rect.left + p.x - w / 2, top: rect.top + p.y - h / 2, width: w, height: h, tile: target.tile };
    }
    if (target instanceof Element) {
      const r = target.getBoundingClientRect();
      if (!r.width) return null;
      return { left: r.left - 6, top: r.top - 6, width: r.width + 12, height: r.height + 12, el: target };
    }
    return null;
  }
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
    const back = step.back?.();
    if (back != null && entered === S.tutorial) { S.tutorial = back; entered = -1; return; }
    if (entered !== S.tutorial) {
      entered = S.tutorial;
      step.enter?.();
      const who = CAST.camille;
      avatar.innerHTML = avatarHtml('camille');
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
    veil.style.display = step.button ? 'none' : '';
    if (current) {
      Object.assign(hole.style, { display: 'block', left: `${current.left}px`, top: `${current.top}px`, width: `${current.width}px`, height: `${current.height}px` });
      hand.style.display = 'block';
      const below = current.top + current.height + 70 < window.innerHeight - 100;
      hand.classList.toggle('down', !below);
      hand.style.left = `${current.left + current.width / 2 - 18}px`;
      hand.style.top = below ? `${current.top + current.height - 6}px` : `${current.top - 52}px`;
    } else { hole.style.display = 'none'; hand.style.display = 'none'; }
    placePanel(current);
  }

  // Seul l'élément montré réagit : le voile capte tout et ne relaie que le tap dans le trou.
  veil.addEventListener('click', (e) => {
    if (!current) return;
    const { left, top, width, height } = current;
    if (e.clientX < left || e.clientX > left + width || e.clientY < top || e.clientY > top + height) return;
    sfx.unlock();
    if (current.tile) onTap(current.tile[0], current.tile[1]);
    else if (current.el) current.el.click();
  });
  next.addEventListener('click', () => { sfx.unlock(); if (S.tutorial === STEPS.length - 1) finish(); else S.tutorial += 1; });
  document.getElementById('tuto-skip').addEventListener('click', finish);

  return { start, update, finish, active };
}
