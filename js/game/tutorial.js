// Tutoriel guidé façon tycoon mobile : la mascotte explique, un projecteur et une flèche
// montrent quoi toucher, et seul l'élément montré réagit (sauf aux étapes « libres » où
// il faut toucher la carte).

const DONE_KEY = 'gotc_tuto_done_v2';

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

  const STEPS = [
    { mood: 0, text: "Bienvenue à Cadarache ! Je suis ton ingénieure en chef. Notre mission : produire tout ce qu'il faut pour assembler le tokamak d'ITER. Je te montre comment ça marche.", button: 'Suivant' },
    { mood: 0, target: () => q('#pill-credits'), text: 'Tes crédits. Les membres d’ITER versent un budget en continu, et tu en gagnes en vendant ta production.', button: 'Suivant' },
    { mood: 0, target: () => tile(firstMine()), enter: () => closeSheet(), text: 'Une première mine extrait déjà du minerai de fer. Touche-la.', until: () => sheetOf(firstMine()) },
    { mood: 0, target: () => q('#sheet [data-act=level]'), enter: () => ensure(G.levelCost(firstMine())), text: 'Les collecteurs s’améliorent par niveaux : chaque niveau fait +50 % de production. Améliore ta mine.', until: () => firstMine()?.lvl >= 2 },
    { mood: 0, target: () => q('#sheet .item'), text: 'Un chariot élévateur emporte le fer au Siège, qui le stocke et le vend. Plus tard, tu passeras aux camionnettes, aux camions puis aux convoyeurs.', button: 'Suivant' },
    { mood: 0, target: () => q('#btn-build'), enter: () => closeSheet(), text: 'Transformons ce fer en acier. Touche « Construire ».', until: () => ui.sheet?.kind === 'build' },
    { mood: 0, target: () => q('#sheet [data-type=acierie]'), enter: () => ensure(G.buildCost(S, 'acierie')), text: 'Choisis l’Aciérie : 2 minerais de fer donnent 1 acier.', until: () => ui.mode === 'place' && ui.placeType === 'acierie' },
    { mood: 0, free: true, text: 'Les cases vertes sont libres. Touche-en une pour poser l’aciérie.', until: () => !!acierie() },
    { mood: 0, target: () => tile(firstMine()), enter: () => closeSheet(), text: 'Il faut maintenant lui apporter du fer. Touche de nouveau la mine.', until: () => sheetOf(firstMine()) },
    { mood: 0, target: () => q('#sheet [data-act=route-start][data-res=fer]'), text: 'Crée une nouvelle route avec un chariot élévateur (gratuit).', until: () => ui.mode === 'route' },
    { mood: 0, free: true, text: 'Touche l’aciérie : les destinations possibles ont un contour bleu.', until: () => S.routes.some((rt) => rt.from === firstMine()?.id && rt.to === acierie()?.id) },
    { mood: 0, text: 'Bravo ! L’aciérie a déjà sa propre route vers le Siège : l’acier y sera stocké.', button: 'Suivant' },
    { mood: 0, target: () => tile(S.buildings.find((b) => b.type === 'tokamak')), enter: () => closeSheet(), text: 'Le cœur du projet : le tokamak. Touche-le pour voir ce qu’il attend.', until: () => ui.sheet?.kind === 'tokamak' },
    { mood: 0, target: () => q('#sheet .list'), text: 'La première étape demande du béton et de l’acier. Pour le béton : une carrière sur le sable, une pompe sur la Durance et une centrale à béton. Livre ensuite depuis le stock du Siège.', button: 'Suivant' },
    { mood: 0, enter: () => closeSheet(), text: 'Chaque étape du tokamak débloque de nouveaux bâtiments et transports. Achète les zones grises pour trouver niobium, tungstène et lithium. Et à chaque cycle, la carte change. À toi de jouer !', button: "C'est parti !" },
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
