// Tutoriel guidé façon tycoon mobile : la mascotte explique, un projecteur et une flèche
// montrent quoi toucher, et seul l'élément montré réagit (sauf aux étapes « libres » où
// il faut toucher la carte).

const DONE_KEY = 'gotc_tuto_done_v3';

export function tutorialDone() {
  try { return localStorage.getItem(DONE_KEY) === '1'; } catch { return false; }
}
function markDone() { try { localStorage.setItem(DONE_KEY, '1'); } catch { /* ignore */ } }

export function createTutorial({ getS, G, ui, onTap, closeSheet, openSheet, renderer, sfx }) {
  const root = document.getElementById('tuto');
  const veil = document.getElementById('tuto-veil');
  const hole = document.getElementById('tuto-hole');
  const arrow = document.getElementById('tuto-arrow');
  const panel = document.getElementById('tuto-panel');
  const text = document.getElementById('tuto-text');
  const img = document.getElementById('tuto-img');
  const next = document.getElementById('tuto-next');
  const q = (sel) => document.querySelector(sel);
  let S = getS();

  const firstMine = () => S.buildings.find((b) => b.type === 'mine');
  const acierie = () => S.buildings.find((b) => b.type === 'acierie');
  const tile = (b) => (b ? { tile: [b.c, b.r], size: G.sizeOf(b) } : null);
  const ensure = (n) => { if (S.credits < n) S.credits = n; };
  const sheetOf = (b) => ui.sheet?.kind === 'building' && ui.sheet.id === b?.id;

  const lotOf = () => (ui.sheet?.kind === 'lot' ? ui.sheet : null);
  const firstLot = () => { const l = G.lots(S)[0]; return l ? { tile: [l.c, l.r], size: 2 } : null; };
  const STEPS = [
    { mood: 0, text: "Bienvenue à Cadarache ! Je suis ton ingénieure en chef. Ici, on va construire ITER, le plus grand réacteur de fusion du monde, en partant d'un terrain vide.", button: 'Suivant' },
    { mood: 0, target: () => q('#objective'), text: 'Voici ta quête en cours. Touche-la pour aller directement au bon endroit. Chaque quête terminée rapporte des crédits et débloque de nouveaux bâtiments.', button: 'Suivant' },
    { mood: 0, target: () => tile(firstMine()), enter: () => closeSheet(), text: 'Ta première mine extrait du fer, et un chariot l’emporte au Siège par la route. Touche la mine.', until: () => sheetOf(firstMine()) },
    { mood: 0, target: () => q('#sheet [data-act=level]'), enter: () => ensure(G.levelCost(firstMine())), text: 'Chaque niveau donne +50 % de production. Améliore ta mine.', until: () => firstMine()?.lvl >= 2 || !!firstMine()?.busy },
    { mood: 0, target: () => tile(firstMine()), text: 'L’amélioration prend quelques secondes : le compte à rebours s’affiche au-dessus de la mine. Pendant ce temps, tu peux t’occuper d’autre chose.', button: 'Suivant' },
    { mood: 0, target: firstLot, enter: () => { closeSheet(); const l = firstLot(); if (l) renderer.centerOn(l.tile[0] + 0.5, l.tile[1] + 0.5); }, text: 'Les parcelles grises le long des routes sont prêtes à construire. Touche le bouton vert « + ».', until: () => !!lotOf() },
    { mood: 0, target: () => q('#sheet [data-type=acierie]'), enter: () => ensure(G.buildCost(S, 'acierie')), text: 'Choisis l’Aciérie : 2 minerais de fer donnent 1 acier.', until: () => !!acierie() },
    { mood: 0, target: () => tile(firstMine()), enter: () => { closeSheet(); renderer.centerOn(firstMine().c, firstMine().r); }, text: 'Il faut lui apporter du fer. Touche de nouveau la mine.', until: () => sheetOf(firstMine()) },
    { mood: 0, target: () => q('#sheet [data-act=route-start][data-res=fer]'), text: 'Touche « Envoyer minerai de fer ». Un chariot élévateur (gratuit) fera la livraison.', until: () => ui.mode === 'route' },
    { mood: 0, free: true, text: 'Touche la bulle bleue « Ici » au-dessus de l’aciérie. Le chariot prendra la route.', until: () => S.routes.some((rt) => rt.from === firstMine()?.id && rt.to === acierie()?.id) },
    { mood: 0, target: () => q('#btn-build'), text: 'Les véhicules ne roulent que sur les routes. Pour relier une nouvelle mine ou une pompe, utilise le bouton « Routes » et glisse le doigt sur l’herbe.', button: 'Suivant' },
    { mood: 0, target: () => tile(S.buildings.find((b) => b.type === 'tokamak')), enter: () => { closeSheet(); renderer.centerOn(9, 9); }, text: 'Voici le terrain du tokamak. Touche-le pour voir ce qu’il faut livrer pour les fondations.', until: () => ui.sheet?.kind === 'tokamak' },
    { mood: 0, enter: () => closeSheet(), text: 'À toi de jouer ! Suis les quêtes. En haut, les ressources que demande le tokamak : touche-en une pour voir ce qu’il faut construire pour l’obtenir.', button: "C'est parti !" },
  ];

  let entered = -1;
  let scrolled = -1;
  let current = null;

  function start(step = 0) { S = getS(); S.tutorial = step; entered = -1; }
  function finish() { S.tutorial = null; markDone(); root.hidden = true; sfx.play('confirm'); }
  function setState(s) { S = s; root.hidden = true; }

  function holeRect(target) {
    if (!target) return null;
    if (target.tile) {
      const [c, r] = target.tile; const size = target.size || 1;
      const p = renderer.tileToScreen(c + (size - 1) / 2, r + (size - 1) / 2);
      const w = 128 * size * p.zoom * 1.05; const h = 68 * size * p.zoom * 1.6;
      const rect = document.getElementById('stage').getBoundingClientRect();
      return { left: rect.left + p.x - w / 2, top: rect.top + p.y - h * 0.6, width: w, height: h, tile: target.tile };
    }
    if (target instanceof Element) {
      const r = target.getBoundingClientRect();
      if (!r.width) return null;
      return { left: r.left - 6, top: r.top - 6, width: r.width + 12, height: r.height + 12, el: target };
    }
    return null;
  }

  function update() {
    S = getS();
    if (S.tutorial == null || S.phase === 'won') { root.hidden = true; return; }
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
    // Étape libre : la carte reste jouable, seul le panneau capte les touches.
    root.style.pointerEvents = step.free ? 'none' : '';
    veil.style.display = step.free ? 'none' : '';
    panel.style.pointerEvents = 'auto';
    const tgt = step.free ? null : step.target?.();
    if (tgt && scrolled !== S.tutorial) {
      // Rendre la cible visible une fois par étape : défilement de la feuille ou recentrage de la carte.
      scrolled = S.tutorial;
      if (tgt instanceof Element) tgt.scrollIntoView({ block: 'nearest' });
      else if (tgt.tile) {
        const p = renderer.tileToScreen(tgt.tile[0], tgt.tile[1]);
        if (p.x < 40 || p.x > window.innerWidth - 40 || p.y < 200 || p.y > window.innerHeight - 140) renderer.centerOn(tgt.tile[0], tgt.tile[1]);
      }
    }
    current = holeRect(tgt);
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
      panel.className = step.free ? 'top' : 'middle';
    }
  }

  // Seul l'élément montré réagit : le voile capte tout et ne relaie que le tap dans le trou.
  veil.addEventListener('click', (e) => {
    if (!current) return;
    const { left, top, width, height } = current;
    if (e.clientX < left || e.clientX > left + width || e.clientY < top || e.clientY > top + height) return;
    sfx.unlock();
    if (current.tile) onTap(current.tile[0], current.tile[1]);
    else if (current.el && !STEPS[S.tutorial]?.button) current.el.click();
  });
  next.addEventListener('click', () => {
    sfx.unlock();
    if (S.tutorial === STEPS.length - 1) finish(); else S.tutorial += 1;
  });
  document.getElementById('tuto-skip').addEventListener('click', finish);

  return { start, update, setState, finish, openSheet };
}
