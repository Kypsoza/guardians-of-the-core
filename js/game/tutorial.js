// Tutoriel guidé façon tycoon mobile : une bulle compacte avec le personnage qui parle,
// une main animée sur ce qu'il faut toucher, et seul l'élément montré réagit.
// Règles : la bulle ne recouvre jamais la cible, aucune fenêtre ne cache le terrain
// quand l'action se fait sur la carte, et on ne touche jamais à l'aveugle.

import { CAST, avatarHtml } from './story.js';

const DONE_KEY = 'gotc_tuto_done_v3';

export function tutorialDone() {
  try { return localStorage.getItem(DONE_KEY) === '1'; } catch { return false; }
}
function markDone() { try { localStorage.setItem(DONE_KEY, '1'); } catch { /* ignore */ } }

export function createTutorial({ getS, G, ui, onTap, closeSheet, openSheet, renderer, sfx }) {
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

  const firstMine = () => S.buildings.find((b) => b.type === 'mine');
  const acierie = () => S.buildings.find((b) => b.type === 'acierie');
  const tokamak = () => S.buildings.find((b) => b.type === 'tokamak');
  const tile = (b) => (b ? { tile: [b.c, b.r], size: G.sizeOf(b) } : null);
  const ensure = (n) => { if (S.credits < n) S.credits = n; };
  const sheetOf = (b) => ui.sheet?.kind === 'building' && ui.sheet.id === b?.id;
  const lotOf = () => (ui.sheet?.kind === 'lot' ? ui.sheet : null);
  const firstLot = () => { const l = G.lots(S)[0]; return l ? { tile: [l.c, l.r], size: 2 } : null; };
  // Avant une action sur la carte : on ferme les fenêtres et on centre la cible.
  const onMap = (get) => () => { closeSheet(); const t = get(); if (t) renderer.centerOn(t.tile[0] + (t.size - 1) / 2, t.tile[1] + (t.size - 1) / 2, 0.5); };

  const STEPS = [
    { who: 'camille', text: 'Bienvenue à Cadarache ! Je suis Camille, ingénieure en chef. On va construire ITER, le plus grand réacteur de fusion du monde, en partant d’un terrain vide.', button: 'Suivant' },
    { who: 'marcel', text: 'Marcel, chef de chantier. Tu vois la mine en bas ? Elle sort du minerai de fer, et un chariot l’emporte au Siège par la route.', button: 'Suivant', enter: onMap(() => tile(firstMine())) },
    { who: 'marcel', target: () => tile(firstMine()), enter: onMap(() => tile(firstMine())), text: 'Touche la mine pour ouvrir sa fiche.', until: () => sheetOf(firstMine()) },
    { who: 'marcel', target: () => q('#sheet [data-act=level]'), enter: () => ensure(G.levelCost(firstMine())), text: 'Chaque niveau donne +50 % de production. Touche « Améliorer ».', until: () => firstMine()?.lvl >= 2 || !!firstMine()?.busy },
    { who: 'marcel', target: () => tile(firstMine()), enter: onMap(() => tile(firstMine())), text: 'Le chantier prend quelques secondes : le compte à rebours s’affiche au-dessus de la mine. Pendant ce temps, on continue.', button: 'Suivant' },
    { who: 'camille', target: firstLot, enter: onMap(firstLot), text: 'Les parcelles le long des routes sont prêtes à construire. Touche le bouton vert « + ».', until: () => !!lotOf() },
    { who: 'camille', target: () => q('#sheet [data-type=acierie]'), enter: () => ensure(G.buildCost(S, 'acierie')), text: 'Choisis l’aciérie : 2 minerais de fer donnent 1 acier.', until: () => !!acierie() },
    { who: 'camille', target: () => tile(firstMine()), enter: onMap(() => tile(firstMine())), text: 'L’aciérie a besoin de fer. Touche de nouveau la mine.', until: () => sheetOf(firstMine()) },
    { who: 'camille', target: () => q('#sheet [data-act=route-start][data-res=fer]'), text: 'Touche « Envoyer minerai de fer ». Le chariot élévateur est gratuit.', until: () => ui.mode === 'route' },
    { who: 'camille', target: () => q(`.l3.ici[data-bid="${acierie()?.id}"]`), text: 'Touche la bulle bleue « Ici » au-dessus de l’aciérie.', until: () => S.routes.some((rt) => rt.from === firstMine()?.id && rt.to === acierie()?.id) },
    { who: 'marcel', target: () => q('#btn-build'), enter: () => closeSheet(), text: 'Les véhicules ne roulent que sur les routes. Pour relier une nouvelle mine, touche « Routes » puis glisse le doigt sur l’herbe.', button: 'Compris' },
    { who: 'ines', target: () => q('#resbar .res'), enter: () => closeSheet(), text: 'Inès, physicienne. En haut, ce que demande le tokamak. En rouge, ce qui manque : touche une ressource pour voir comment l’obtenir.', button: 'Suivant' },
    { who: 'ines', target: () => tile(tokamak()), enter: onMap(() => tile(tokamak())), text: 'Voici le terrain du tokamak. Touche-le pour voir ce qu’il faut livrer pour les fondations.', until: () => ui.sheet?.kind === 'tokamak' },
    { who: 'camille', target: () => q('#q-obj'), enter: () => closeSheet(), text: 'À toi de jouer ! La quête en cours est ici, à gauche. Touche-la si tu ne sais plus quoi faire. Chaque quête rapporte des crédits.', button: "C'est parti !" },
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
    if (S.tutorial == null || S.phase === 'won') { root.hidden = true; return; }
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
    else if (current.el?.dataset.bid) { const b = G.byId(S, Number(current.el.dataset.bid)); if (b) onTap(b.c, b.r); }
    else if (current.el) current.el.click();
  });
  next.addEventListener('click', () => {
    sfx.unlock();
    if (S.tutorial === STEPS.length - 1) finish(); else S.tutorial += 1;
  });
  document.getElementById('tuto-skip').addEventListener('click', finish);

  return { start, update, setState, finish, openSheet, active };
}
