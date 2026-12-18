// Point d'entrée : relie la simulation (loop.js), le rendu (render.js), l'interface DOM
// (HUD, feuille d'actions, écrans de génération), le son et la sauvegarde.

import { onAuthChange, signIn, signUp, signOut } from './auth.js';
import { loadGame, saveGame } from './save.js';
import { createNewGameState, hydrateGameState, ringOf, RING2_COST } from './state.js';
import * as G from './loop.js';
import { createRenderer, loadImages } from './render.js';
import * as sfx from './audio.js';
import { createTutorial, tutorialDone, tipOnce } from './tutorial.js';

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const S = createNewGameState();
const ui = { selected: null, placing: false, flash: 0, holdModalUntil: 0, sheet: null, confirmRestart: false };
let renderer;
let tutorial;
let connected = false;

// --- Formatage ----------------------------------------------------------------------

function fmt(n) {
  const a = Math.abs(n);
  const d = (v, k) => v.toLocaleString('fr-FR', { maximumFractionDigits: k });
  if (a >= 1e9) return `${d(n / 1e9, 2)} Md`;
  if (a >= 1e6) return `${d(n / 1e6, 2)} M`;
  if (a >= 1e4) return `${d(n / 1e3, 1)} K`;
  return Math.floor(n).toLocaleString('fr-FR');
}
const fmt1 = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

// --- Toasts & mascotte ----------------------------------------------------------------

function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  $('toasts').prepend(el);
  while ($('toasts').children.length > 3) $('toasts').lastChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3200);
}

let mascotTimer;
function mascot(mood, text) {
  $('mascot-img').src = `assets/sprites/mascotte-${{ calm: 0, worried: 1, panic: 2 }[mood] ?? 0}.png`;
  $('mascot-text').textContent = text;
  $('mascot').classList.remove('quiet');
  clearTimeout(mascotTimer);
  mascotTimer = setTimeout(() => $('mascot').classList.add('quiet'), 6000);
}

G.bus.addEventListener('toast', (e) => toast(e.detail));
G.bus.addEventListener('sfx', (e) => sfx.play(e.detail));
G.bus.addEventListener('mascot', (e) => mascot(e.detail.mood, e.detail.text));
G.bus.addEventListener('collapse', () => {
  ui.flash = 1; ui.holdModalUntil = performance.now() + 1800;
  closeSheet(); ui.placing = false;
  sfx.play('collapse', 0.8);
  mascot('panic', 'Collapse ! Le plasma s’échappe… en douceur.');
  persist();
});
G.bus.addEventListener('victory', () => { ui.flash = 0.8; ui.holdModalUntil = performance.now() + 1200; sfx.play('done', 0.8); persist(); });

// --- HUD ---------------------------------------------------------------------------

function setText(id, text) { const el = $(id); if (el.textContent !== text) el.textContent = text; }

function mainAction() {
  if (S.phase !== 'play') return null;
  if (S.pendingEvent) return { label: 'Événement !', pulse: true, run: () => openSheet({ kind: 'event' }) };
  const ruin = S.buildings.find((b) => b.ruin);
  if (ruin && S.resources.energie >= G.ruinCost(S, ruin)) {
    return { label: 'Récupérer une Ruine', run: () => select(ruin.c, ruin.r) };
  }
  if (ui.placing) return { label: 'Annuler', run: () => { ui.placing = false; } };
  return {
    label: 'Construire',
    run: () => {
      ui.placing = true; closeSheet();
      toast('Touche un emplacement libre autour du Noyau.');
    },
  };
}

function renderHud() {
  const r = G.rates(S);
  setText('v-energie', fmt(S.resources.energie));
  setText('v-rate', `+${fmt1(r.energy)}/s`);
  const inst = S.resources.instabilite;
  setText('v-instab', `${Math.floor(inst)} %`);
  $('v-instab-bar').style.width = `${Math.min(100, inst)}%`;
  $('st-instab').classList.toggle('danger', inst > 75 && S.phase === 'play');
  setText('v-savoir', fmt(S.resources.savoirResiduel));
  setText('v-gen', `Génération ${S.generation} / ${S.generationsTotal}`);
  const pct = Math.min(100, (S.totalEnergy / G.demandOf(S)) * 100);
  setText('v-demand', `Demande mondiale ${pct.toFixed(pct < 10 ? 1 : 0)} %`);
  $('v-demand-bar').style.width = `${pct}%`;
  const act = mainAction();
  const btn = $('main-action');
  btn.hidden = !act;
  if (act) { setText('main-action', act.label); btn.classList.toggle('pulse', !!act.pulse); }
  $('menu-badge').hidden = !(S.resources.savoirResiduel >= 5 && !S.gen.lastResortUsed && inst > 80);
  sfx.setInstabilityTone(inst / 100);
}

// --- Feuille d'actions contextuelle -----------------------------------------------------

function select(c, r) {
  ui.selected = { c, r };
  const b = G.buildingAt(S, c, r);
  if (b?.type === 'noyau') return openSheet({ kind: 'core' });
  if (b?.ruin) return openSheet({ kind: 'ruin', c, r });
  if (b) return openSheet({ kind: 'building', c, r });
  if (!G.isSlot(c, r)) { closeSheet(); return; }
  if (!G.slotUnlocked(S, c, r)) return openSheet({ kind: 'locked' });
  return openSheet({ kind: 'slot', c, r });
}

function openSheet(sheet) { ui.sheet = sheet; sfx.play('click', 0.3); renderSheet(true); }
function closeSheet() { ui.sheet = null; ui.selected = null; $('sheet').hidden = true; }

function sheetHtml() {
  const sh = ui.sheet;
  const r = G.rates(S);
  const E = S.resources.energie;
  if (sh.kind === 'core') {
    const g = S.gen;
    const mods = g.modifiers.map((id) => G.MODIFIERS.find((m) => m.id === id));
    const plan = G.PLANS.find((p) => p.id === g.plan);
    return `<div class="info"><img src="assets/sprites/noyau.png" alt=""><div><h3>Noyau Toroïdal</h3>
      <p class="muted">Source de toute l'Énergie. Surcharge-le pour produire plus, au prix d'une Instabilité qui grimpe bien plus vite.</p></div></div>
      <div class="kv"><span>Production</span><span>${fmt1(r.energy)} Énergie/s</span>
      <span>Instabilité générée</span><span>+${fmt1(r.drift)} %/s</span>
      <span>Stabilisation (anneaux, tours…)</span><span>−${fmt1(r.reduction)} %/s</span>
      <span>Synergies « Confinement Stable »</span><span>${r.stablePairs}</span>
      <span>Durée de la génération</span><span>${Math.floor(g.t / 60)} min ${String(Math.floor(g.t % 60)).padStart(2, '0')}</span>
      <span>Plan choisi</span><span>${plan ? esc(plan.name) : '—'}</span></div>
      ${mods.length ? `<div class="mods">${mods.map((m) => `<div class="mod"><b>${esc(m.name)}</b> : ${esc(m.desc)}</div>`).join('')}</div>` : ''}
      <div class="row">
        <button class="${g.overclock ? 'secondary' : 'primary'} small" data-act="overclock">${g.overclock ? 'Arrêter la surcharge' : 'Surcharger (×2,5 Énergie)'}</button>
        <button class="secondary small" data-act="last-resort" ${g.lastResortUsed || S.resources.savoirResiduel < G.LAST_RESORT_COST ? 'disabled' : ''}>
          Dernier Recours (${G.LAST_RESORT_COST} Savoir)${g.lastResortUsed ? ' : utilisé' : ''}</button>
      </div>`;
  }
  if (sh.kind === 'slot') {
    const list = G.availableBuildings(S);
    return `<h3>Construire ici</h3><p class="muted">${ringOf(sh.c, sh.r) === 1 ? 'Anneau 1 : adjacent au Noyau.' : 'Anneau 2.'}${S.gen.freeBuild ? ' Ta prochaine construction est gratuite !' : ''}</p>
      <div class="build-list">${list.map((a) => {
        const can = a.unlocked && !a.blockedUnique && (S.gen.freeBuild || E >= a.cost);
        const cost = !a.unlocked ? esc(a.def.unlockText) : a.blockedUnique ? 'Déjà construit' : S.gen.freeBuild ? 'Gratuit' : `${fmt(a.cost)} Énergie`;
        return `<button class="card ${a.unlocked ? '' : 'locked'}" data-act="build" data-type="${a.type}" ${can ? '' : 'disabled'}>
          <img src="assets/sprites/${a.def.sprite}.png" alt=""><b>${esc(a.def.name)}</b><small>${esc(a.def.desc)}</small><span class="cost">${cost}</span></button>`;
      }).join('')}</div>`;
  }
  if (sh.kind === 'building') {
    const b = G.buildingAt(S, sh.c, sh.r);
    if (!b) return null;
    const def = G.BUILDINGS[b.type];
    const status = b.progress < 1 ? `En construction : ${Math.floor(b.progress * 100)} %` : b.eff < 1 ? `En réparation : efficacité ${Math.floor(b.eff * 100)} %` : 'Opérationnel';
    return `<div class="info"><img src="assets/sprites/${def.sprite}.png" alt=""><div><h3>${esc(def.name)}</h3>
      <p class="muted">${esc(def.desc)}</p><p class="muted"><b>${status}</b></p></div></div>
      ${b.type === 'labo' ? `<p class="muted">Efficacité des Laboratoires : ${Math.round(r.labEff * 100)} % (1 Habitat pour 2 Laboratoires).</p>` : ''}
      <div class="row"><button class="ghost small" data-act="demolish" ${E >= G.demolishCost(S, b) ? '' : 'disabled'}>Démolir (${fmt(G.demolishCost(S, b))} Énergie)</button></div>`;
  }
  if (sh.kind === 'ruin') {
    const b = G.buildingAt(S, sh.c, sh.r);
    if (!b) return null;
    const cost = G.ruinCost(S, b);
    return `<div class="info"><img src="assets/sprites/ruine.png" alt=""><div><h3>Ruine : ${esc(G.BUILDINGS[b.type].name)}</h3>
      <p class="muted">Vestige de la génération précédente. Récupère-la pour une fraction du prix : elle repart avec une efficacité partielle et se répare toute seule.</p></div></div>
      <div class="row"><button class="primary small" data-act="recover" ${E >= cost ? '' : 'disabled'}>Récupérer (${cost ? `${fmt(cost)} Énergie` : 'gratuit'})</button>
      <button class="ghost small" data-act="demolish" ${E >= G.demolishCost(S, b) ? '' : 'disabled'}>Déblayer (${fmt(G.demolishCost(S, b))})</button></div>`;
  }
  if (sh.kind === 'locked') {
    return `<h3>Anneau 2 fermé</h3><p class="muted">Ouvre 20 emplacements supplémentaires pour cette génération. Les bâtiments de l'anneau 2 ne touchent pas le Noyau.</p>
      <button class="primary small" data-act="ring2" ${E >= RING2_COST ? '' : 'disabled'}>Ouvrir l'anneau 2 (${fmt(RING2_COST)} Énergie)</button>`;
  }
  if (sh.kind === 'event') {
    const ev = G.EVENTS.find((e) => e.id === S.pendingEvent);
    if (!ev) return null;
    return `<h3>${esc(ev.title)}</h3><p class="muted">${esc(ev.text)}</p>
      <div class="row">${ev.choices.map((c, i) => `<button class="${i ? 'ghost' : 'primary'} small" data-act="choice" data-i="${i}">${esc(c)}</button>`).join('')}</div>`;
  }
  if (sh.kind === 'menu') {
    const diff = G.DIFFICULTIES[S.difficulty];
    return `<h3>Comment jouer</h3><div class="howto"><ol>
        <li><b>Construis</b> autour du Noyau avec l'Énergie qu'il produit.</li>
        <li>Garde l'<b>Instabilité</b> sous 100 % avec des Anneaux et des Tours de Refroidissement.</li>
        <li><b>Surcharge</b> le Noyau pour produire plus, au risque d'accélérer le collapse.</li>
        <li>Au <b>collapse</b>, ton Savoir achète des améliorations pour la génération suivante.</li>
        <li>Gagne en livrant la <b>Demande Mondiale</b> avant la fin des 12 générations.</li></ol></div>
      <h3>Confinement I</h3><p class="muted">Difficulté : ${diff.label}. Livre ${fmt(G.demandOf(S))} Énergie à la Demande Mondiale avant la fin des ${S.generationsTotal} générations.</p>
      <div class="kv"><span>Énergie livrée</span><span>${fmt(S.totalEnergy)} / ${fmt(G.demandOf(S))}</span>
      <span>Générations restantes</span><span>${S.generationsTotal - S.generation + 1}</span>
      <span>Collapses</span><span>${S.collapses}</span>
      <span>Éclats de Fusion</span><span>${fmt(S.resources.eclatsDeFusion)}</span>
      <span>Série de connexion</span><span>${S.streak.currentDays} jour(s)</span></div>
      <h3>Savoir Résiduel</h3><p class="muted">Les améliorations s'achètent sur l'écran de Testament, entre deux générations.</p>
      <div class="upgrades">${G.UPGRADES.map((u) => `<div class="upgrade"><div><b>${esc(u.name)}</b><small>${esc(u.desc)}</small>
        <div class="pips">${Array.from({ length: u.max }, (_, i) => `<i class="${i < S.upgrades[u.id] ? 'on' : ''}"></i>`).join('')}</div></div></div>`).join('')}</div>
      <div class="row">
        <button class="ghost small" data-act="tuto">Revoir le didacticiel</button>
        <button class="ghost small" data-act="mute">${sfx.isMuted() ? 'Activer le son' : 'Couper le son'}</button>
        <button class="ghost small" data-act="${connected ? 'signout' : 'auth'}">${connected ? 'Se déconnecter' : 'Compte et sauvegarde cloud'}</button>
        <button class="ghost small" data-act="restart">${ui.confirmRestart ? 'Confirmer : tout recommencer' : 'Recommencer le Confinement'}</button>
      </div>`;
  }
  return null;
}

let lastSheetHtml = '';
function renderSheet(force) {
  if (!ui.sheet) return;
  const html = sheetHtml();
  if (html === null) { closeSheet(); return; }
  if (force || html !== lastSheetHtml) { $('sheet-body').innerHTML = html; lastSheetHtml = html; }
  $('sheet').hidden = false;
}

$('sheet').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn || btn.disabled) return;
  const sh = ui.sheet;
  const act = btn.dataset.act;
  const b = sh && sh.c !== undefined ? G.buildingAt(S, sh.c, sh.r) : null;
  if (act === 'close') return closeSheet();
  if (act === 'build' && G.build(S, btn.dataset.type, sh.c, sh.r)) { ui.placing = false; closeSheet(); }
  if (act === 'recover' && b && G.recoverRuin(S, b)) closeSheet();
  if (act === 'demolish' && b && G.demolish(S, b)) closeSheet();
  if (act === 'ring2' && G.buyRing2(S)) closeSheet();
  if (act === 'overclock') G.toggleOverclock(S);
  if (act === 'last-resort') G.lastResort(S);
  if (act === 'choice') { G.resolveEvent(S, Number(btn.dataset.i)); closeSheet(); }
  if (act === 'mute') sfx.toggleMute();
  if (act === 'tuto') { closeSheet(); tutorial.start(); return; }
  if (act === 'auth') $('auth-modal').showModal();
  if (act === 'signout') { signOut(); toast('Déconnecté : sauvegarde locale.'); }
  if (act === 'restart') {
    if (!ui.confirmRestart) { ui.confirmRestart = true; } else {
      ui.confirmRestart = false;
      const shards = S.resources.eclatsDeFusion;
      Object.assign(S, createNewGameState());
      S.resources.eclatsDeFusion = shards;
      closeSheet();
    }
  }
  renderSheet(true);
  schedulePersist();
});

// --- Écrans de génération (modale) ---------------------------------------------------

let lastModalKey = '';
function renderModal(now) {
  const show = S.phase !== 'play' && now >= ui.holdModalUntil;
  $('modal').hidden = !show;
  if (!show) { lastModalKey = ''; return; }
  const key = `${S.phase}|${S.generation}|${Math.floor(S.resources.savoirResiduel)}|${JSON.stringify(S.upgrades)}`;
  if (key === lastModalKey) return;
  lastModalKey = key;
  $('modal-body').innerHTML = modalHtml();
}

function modalHtml() {
  if (S.phase === 'difficulty') {
    return `<img class="hero" src="assets/sprites/logo.png" alt=""><h2 style="text-align:center">Guardians of the Core</h2>
      <p class="muted" style="text-align:center">Le monde n'a plus que 12 générations d'ingénieurs pour faire fonctionner la fusion. Chaque génération construit autour du Noyau, pousse le plasma… jusqu'au collapse. La suivante hérite des ruines et du savoir.</p>
      ${S.resources.eclatsDeFusion ? `<p class="muted" style="text-align:center">Éclats de Fusion conservés : <b>${fmt(S.resources.eclatsDeFusion)}</b></p>` : ''}
      <p class="hint" style="text-align:center">Première partie ? Choisis Facile : un tutoriel te guidera.</p>
      <div class="diffs">${Object.entries(G.DIFFICULTIES).map(([id, d]) => `<button class="card" data-modal="difficulty" data-id="${id}">
        <b>${d.label}</b><small>Demande mondiale : ${fmt(d.demand)} Énergie · Instabilité ×${String(d.instab).replace('.', ',')} · ${Math.round(d.ruinShare * 100)} % de Ruines conservées</small></button>`).join('')}</div>`;
  }
  if (S.phase === 'plan') {
    const mods = S.gen.modifiers.map((id) => G.MODIFIERS.find((m) => m.id === id));
    const intro = S.generation === 1
      ? `<p class="muted"><b>Révision du Conseil Mondial.</b> Pour ce Confinement, il faut livrer ${fmt(G.demandOf(S))} unités d'Énergie en ${S.generationsTotal} générations au plus.</p>`
      : `<p class="muted"><b>Compte à rebours mondial :</b> il reste ${S.generationsTotal - S.generation + 1} générations. Demande livrée : ${Math.floor((S.totalEnergy / G.demandOf(S)) * 100)} %.</p>`;
    return `<h2>Génération ${S.generation} / ${S.generationsTotal}</h2>${intro}
      ${mods.length ? `<h3>Modificateurs de site</h3><div class="mods">${mods.map((m) => `<div class="mod"><b>${esc(m.name)}</b> : ${esc(m.desc)}</div>`).join('')}</div>` : ''}
      <h3>Choisis un plan pour cette génération</h3>
      <p class="muted">Un plan est un bonus qui dure toute la génération. Il n'y a pas de mauvais choix.</p>
      <div class="plans">${S.planChoices.map((id) => { const p = G.PLANS.find((x) => x.id === id); return `<button class="card" data-modal="plan" data-id="${id}"><b>${esc(p.name)}</b><small>${esc(p.desc)}</small></button>`; }).join('')}</div>`;
  }
  if (S.phase === 'testament') {
    const t = S.testament;
    return `<h2>Testament scientifique</h2><p class="muted">Génération ${t.generation} · il reste ${S.generationsTotal - S.generation} génération(s).</p>
      <div class="testament">${t.lines.map((l) => `<p>${esc(l)}</p>`).join('')}<p><b>+${t.gain} Savoir Résiduel</b>${t.memorial ? ' (bonus du Mémorial inclus)' : ''}</p></div>
      ${S.collapses === 1 ? `<div class="howto"><b>Ton premier collapse !</b> C'est normal : chaque génération finit ainsi. Dépense ton Savoir ci-dessous pour rendre la suivante plus forte, puis récupère les Ruines laissées sur le site.</div>` : ''}
      <h3>Arbre de Savoir Résiduel</h3><p class="muted">Tu as <b>${fmt(S.resources.savoirResiduel)}</b> Savoir. Ces améliorations durent tout le Confinement.</p>
      <div class="upgrades">${G.UPGRADES.map((u) => {
        const lvl = S.upgrades[u.id]; const cost = G.upgradeCost(u, lvl); const maxed = lvl >= u.max;
        return `<div class="upgrade"><div><b>${esc(u.name)}</b><small>${esc(u.desc)}</small>
          <div class="pips">${Array.from({ length: u.max }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('')}</div></div>
          <button class="secondary small" data-modal="upgrade" data-id="${u.id}" ${maxed || S.resources.savoirResiduel < cost ? 'disabled' : ''}>${maxed ? 'Max' : `${cost} Savoir`}</button></div>`;
      }).join('')}</div>
      <button class="primary" data-modal="next">Lancer la génération ${S.generation + 1}</button>`;
  }
  if (S.phase === 'end') {
    const e = S.ending || { victory: false, shards: 0 };
    const max = Math.max(1, ...S.history.map((h) => h.energy));
    return `<h2>${e.victory ? 'Confinement I réussi !' : 'Bilan de lignée'}</h2>
      <p class="muted">${e.victory ? `La Demande Mondiale est atteinte en ${S.generation} génération(s). La fusion tient bon.` : `Les ${S.generationsTotal} générations sont épuisées. ${Math.floor((S.totalEnergy / G.demandOf(S)) * 100)} % de la Demande Mondiale a été livrée.`}</p>
      ${S.testament && !e.victory ? `<div class="testament">${S.testament.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>` : ''}
      <div class="history">${S.history.map((h) => `<div><span>Gén. ${h.generation}</span><span class="bar" style="width:${Math.max(3, (h.energy / max) * 100)}%"></span><span>${fmt(h.energy)}</span></div>`).join('')}</div>
      <p class="muted">Savoir Résiduel converti :</p><p class="big">+${e.shards} Éclats de Fusion</p>
      <p class="muted">Le Confinement II et l'arbre d'Éclats arrivent dans une prochaine version. Tes Éclats sont conservés.</p>
      <button class="primary" data-modal="restart">Nouveau Confinement I</button>`;
  }
  return '';
}

$('modal').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-modal]');
  if (!btn || btn.disabled) return;
  sfx.unlock();
  const { modal, id } = btn.dataset;
  if (modal === 'difficulty') { const shards = S.resources.eclatsDeFusion; G.chooseDifficulty(S, id); S.resources.eclatsDeFusion = shards; }
  if (modal === 'plan') {
    G.choosePlan(S, id);
    if (S.generation === 1 && !tutorialDone()) tutorial.start();
  }
  if (modal === 'upgrade') G.buyUpgrade(S, id);
  if (modal === 'next') G.nextGeneration(S);
  if (modal === 'restart') { const shards = S.resources.eclatsDeFusion; Object.assign(S, createNewGameState()); S.resources.eclatsDeFusion = shards; }
  lastModalKey = '';
  schedulePersist();
});

// --- Entrées : tap, glisser, pincer, molette -------------------------------------------

const pointers = new Map();
let dragMoved = 0; let pinchDist = 0;
const canvas = $('scene');
canvas.addEventListener('pointerdown', (e) => {
  sfx.unlock();
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  dragMoved = 0;
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinchDist = Math.hypot(a.x - b.x, a.y - b.y); }
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  if (pointers.size === 2) {
    p.x = e.clientX; p.y = e.clientY;
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchDist) renderer.zoomAt(d / pinchDist, (a.x + b.x) / 2, (a.y + b.y) / 2);
    pinchDist = d; dragMoved = 99;
    return;
  }
  const dx = e.clientX - p.x; const dy = e.clientY - p.y;
  dragMoved += Math.abs(dx) + Math.abs(dy);
  if (dragMoved > 8) renderer.pan(dx, dy);
  p.x = e.clientX; p.y = e.clientY;
});
const endPointer = (e) => {
  const wasTap = pointers.size === 1 && dragMoved <= 8;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinchDist = 0;
  if (wasTap && e.type === 'pointerup' && S.phase === 'play') {
    const rect = canvas.getBoundingClientRect();
    const { c, r } = renderer.screenToTile(e.clientX - rect.left, e.clientY - rect.top);
    select(c, r);
  }
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  renderer.zoomAt(e.deltaY < 0 ? 1.1 : 0.9, e.clientX - rect.left, e.clientY - rect.top);
}, { passive: false });

$('main-action').addEventListener('click', () => { sfx.unlock(); mainAction()?.run(); });
$('menu-btn').addEventListener('click', () => { sfx.unlock(); ui.confirmRestart = false; ui.sheet?.kind === 'menu' ? closeSheet() : openSheet({ kind: 'menu' }); });
$('center-btn').addEventListener('click', () => renderer.fit());
window.addEventListener('resize', () => renderer?.resize());
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSheet(); ui.placing = false; } });

// --- Compte et sauvegarde ------------------------------------------------------------

let saveTimer;
async function persist() {
  S.savedAt = new Date().toISOString();
  try { await saveGame(JSON.parse(JSON.stringify(S))); } catch (err) { console.warn('Sauvegarde impossible :', err); }
}
function schedulePersist() { clearTimeout(saveTimer); saveTimer = setTimeout(persist, 800); }
setInterval(persist, 10_000);
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });

async function loadSave() {
  const saved = await loadGame().catch(() => null);
  Object.assign(S, hydrateGameState(saved?.game_state));
  const gain = G.applyOfflineCatchUp(S, saved?.game_state?.savedAt || saved?.updated_at);
  if (gain > 0) toast(`Pendant ton absence, le Noyau a produit ${fmt(gain)} Énergie (rythme réduit).`);
  G.updateStreak(S);
}

onAuthChange((session) => { connected = Boolean(session?.user_id); });
$('auth-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fn = e.submitter?.value === 'signup' ? signUp : signIn;
  try {
    await fn($('auth-email').value.trim(), $('auth-password').value);
    $('auth-modal').close();
    await loadSave();
    toast('Connecté : sauvegarde cloud active.');
  } catch (err) { $('auth-error').textContent = err.message; }
});
document.querySelector('[data-close-auth]').addEventListener('click', () => $('auth-modal').close());

// --- Boucle principale -------------------------------------------------------------

let last = performance.now();
let lastSlow = 0; let lastMascot = 0;
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  G.tick(S, dt);
  if (ui.flash > 0) ui.flash = Math.max(0, ui.flash - dt * 0.45);
  renderer.draw(S, ui, now);
  tutorial.update();
  if (now - lastSlow > 200) {
    lastSlow = now;
    renderHud();
    renderSheet(false);
    renderModal(now);
    if (S.phase === 'play' && S.tutorial == null) {
      if (S.pendingEvent) tipOnce('event', () => mascot('worried', 'Un événement ! Touche le bouton « Événement ! » en bas pour y répondre.'));
      if (S.buildings.some((b) => b.ruin)) tipOnce('ruins', () => mascot('calm', 'Des Ruines de la génération précédente ! Touche-les pour les récupérer à prix réduit.'));
      if (S.resources.instabilite > 70) tipOnce('instab70', () => mascot('panic', 'Plus de 70 % ! Arrête la surcharge, construis des Anneaux… ou utilise le Dernier Recours du Noyau.'));
    }
    if (S.phase === 'play' && S.tutorial == null && now - lastMascot > 25_000) {
      lastMascot = now;
      const l = G.mascotLine(S);
      mascot(l.mood, l.text);
    }
  }
  requestAnimationFrame(frame);
}

async function boot() {
  const [images] = await Promise.all([
    loadImages((p) => { $('load-pct').textContent = `${Math.round(p * 100)} %`; }),
    loadSave(),
  ]);
  renderer = createRenderer(canvas, images);
  renderer.resize();
  tutorial = createTutorial({ S, G, ui, select, closeSheet, renderer, sfx });
  if (S.phase === 'play' && S.tutorial == null && !tutorialDone()) tutorial.start();
  if (new URLSearchParams(location.search).has('debug')) window.__gotc = { S, G, renderer, ui };
  $('loading').classList.add('done');
  renderHud();
  requestAnimationFrame(frame);
}

boot();
