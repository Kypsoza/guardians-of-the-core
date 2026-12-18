// Simulation et actions du joueur : production d'Énergie, Instabilité, constructions,
// Ruines, événements, collapse et passage de génération. Aucune dépendance au DOM :
// l'interface écoute `bus` (toasts, sons, mascotte, collapse).

import {
  BUILDINGS, BUILD_ORDER, DIFFICULTIES, MODIFIERS, PLANS, UPGRADES, EVENTS, MASCOT_LINES,
} from './data.js';
import { SLOTS, RING2_COST, ringOf, newGenerationFields, createNewGameState } from './state.js';

export const bus = new EventTarget();
const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));

const OFFLINE_RATE_RATIO = 0.5; // Avantage de Connexion : hors-ligne = 50 % du taux actif
const MAX_OFFLINE_SECONDS = 8 * 3600;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// --- Lecture de l'état -------------------------------------------------------------

const done = (b) => b.progress >= 1 && !b.ruin;
export const buildingAt = (s, c, r) =>
  s.buildings.find((b) => (b.type === 'noyau' ? c >= 0 && c <= 1 && r >= 0 && r <= 1 : b.c === c && b.r === r));
const adjacent = (a, b) => Math.max(Math.abs(a.c - b.c), Math.abs(a.r - b.r)) === 1;
const touchesCore = (b) => ringOf(b.c, b.r) === 1;

function mods(s) {
  const list = s.gen.modifiers.map((id) => MODIFIERS.find((m) => m.id === id)).filter(Boolean);
  const plan = PLANS.find((p) => p.id === s.gen.plan);
  if (plan) list.push(plan);
  const prod = (k) => list.reduce((acc, m) => acc * (m[k] ?? 1), 1);
  return {
    energy: prod('energy'), instab: prod('instab'), cost: prod('cost') * s.gen.costMult,
    habitat: prod('habitat'), buildSpeed: prod('buildSpeed'), rings: prod('rings'),
    savoir: prod('savoir'), ringCost: prod('ringCost'), ruinFree: list.some((m) => m.ruinFree),
  };
}

export function helpers(s) {
  const m = mods(s);
  const effSum = (type, pred = () => true) =>
    s.buildings.filter((b) => b.type === type && done(b) && pred(b)).reduce((a, b) => a + b.eff, 0);
  const count = (type) => effSum(type);
  return { m, effSum, count, rate: () => rates(s).energy };
}

/** Taux instantanés : Énergie/s, Instabilité (%/s), Savoir/s, et le détail pour l'UI. */
export function rates(s) {
  const { m, effSum } = helpers(s);
  const diff = DIFFICULTIES[s.difficulty];
  const g = s.gen;
  const habitats = effSum('habitat') * m.habitat;
  const coolAdj = effSum('refroidissement', touchesCore);
  const siloAdj = effSum('silo', touchesCore) > 0;

  let energy = 5 * (1 + 0.25 * coolAdj) * (siloAdj ? 1.1 : 1) * (1 + 0.08 * habitats);
  energy *= (1 + 0.25 * s.upgrades.rendement) * m.energy;
  if (g.overclock) energy *= 2.5;
  if (g.alignment > 0) energy *= 2;

  const clock = 1 + 0.06 * (s.generation - 1); // Horloge de fusion croissante
  let drift = (0.25 + 0.008 * g.t) * clock * diff.instab * m.instab;
  drift *= 1 - 0.08 * s.upgrades.confinement;
  if (siloAdj) drift *= 0.8;
  if (g.overclock) drift *= 3;
  if (g.poisoned > 0 && g.poisoned < 15) drift += 0.6; // le cadeau empoisonné du convoi

  const rings = s.buildings.filter((b) => b.type === 'anneaux' && done(b));
  const ringPower = rings.reduce((a, b) => a + b.eff * (touchesCore(b) ? 1.5 : 1), 0) * 0.09 * m.rings;
  const cools = s.buildings.filter((b) => b.type === 'refroidissement' && done(b));
  const coolPower = cools.reduce((a, b) => a + b.eff, 0) * 0.05;
  const stablePairs = cools.reduce((a, c) => a + rings.filter((r) => adjacent(r, c)).length, 0);
  const stable = stablePairs * 0.04;

  let serre = 0;
  if (s.resources.instabilite > 50) serre = effSum('serre') * 0.15;
  energy += serre * 25;

  const labs = effSum('labo');
  const labEff = labs > 0 ? Math.min(1, (habitats * 2) / labs) : 0;
  const savoir = labs * 0.05 * labEff * m.savoir;

  return {
    energy, savoir, drift,
    instab: drift - ringPower - coolPower - stable - serre,
    reduction: ringPower + coolPower + stable + serre,
    stablePairs, labEff,
  };
}

export function buildCost(s, type) {
  const def = BUILDINGS[type];
  const { m } = helpers(s);
  const n = s.buildings.filter((b) => b.type === type && !b.ruin).length;
  let cost = def.cost * 1.3 ** n * m.cost;
  if (type === 'anneaux') cost *= m.ringCost;
  return Math.round(cost);
}

export function ruinCost(s, b) {
  const { m } = helpers(s);
  if (m.ruinFree) return 0;
  const atelier = s.buildings.some((x) => x.type === 'atelier' && done(x));
  return Math.round(BUILDINGS[b.type].cost * (atelier ? 0.15 : 0.3) * m.cost);
}

export const demolishCost = (s, b) => Math.round(BUILDINGS[b.type].cost * 0.2);

export function availableBuildings(s) {
  return BUILD_ORDER.map((type) => {
    const def = BUILDINGS[type];
    const unlocked = def.unlock(s);
    const blockedUnique = def.unique && s.buildings.some((b) => b.type === type && !b.ruin);
    return { type, def, unlocked, blockedUnique, cost: buildCost(s, type) };
  });
}

export const slotUnlocked = (s, c, r) => ringOf(c, r) === 1 || (ringOf(c, r) === 2 && s.ring2);
export const isSlot = (c, r) => SLOTS.some((x) => x.c === c && x.r === r);

// --- Actions -------------------------------------------------------------------------

function pay(s, amount) {
  if (s.resources.energie < amount) { emit('sfx', 'error'); emit('toast', "Pas assez d'Énergie."); return false; }
  s.resources.energie -= amount;
  return true;
}

export function build(s, type, c, r) {
  if (!isSlot(c, r) || !slotUnlocked(s, c, r) || buildingAt(s, c, r)) return false;
  const free = s.gen.freeBuild;
  if (!free && !pay(s, buildCost(s, type))) return false;
  s.gen.freeBuild = false;
  s.buildings.push({ type, c, r, progress: 0, eff: 1 });
  emit('sfx', 'build');
  return true;
}

export function recoverRuin(s, b) {
  if (!b.ruin || !pay(s, ruinCost(s, b))) return false;
  const atelier = s.buildings.some((x) => x.type === 'atelier' && done(x));
  b.ruin = false; b.progress = 1; b.eff = atelier ? 0.75 : 0.5;
  emit('sfx', 'build');
  emit('toast', `${BUILDINGS[b.type].name} récupéré à ${Math.round(b.eff * 100)} %, réparation en cours.`);
  return true;
}

export function demolish(s, b) {
  if (b.type === 'noyau' || !pay(s, demolishCost(s, b))) return false;
  s.buildings.splice(s.buildings.indexOf(b), 1);
  emit('sfx', 'demolish');
  return true;
}

export function buyRing2(s) {
  if (s.ring2 || !pay(s, RING2_COST)) return false;
  s.ring2 = true;
  emit('sfx', 'confirm');
  emit('toast', "L'anneau 2 est ouvert : 20 emplacements de plus.");
  return true;
}

export function toggleOverclock(s) {
  s.gen.overclock = !s.gen.overclock;
  emit('sfx', s.gen.overclock ? 'overclock' : 'click');
  if (s.gen.overclock) emit('mascot', { mood: 'worried', text: 'Surcharge ! Énergie ×2,5, Instabilité ×3.' });
}

export const LAST_RESORT_COST = 5;
export function lastResort(s) {
  if (s.gen.lastResortUsed) return false;
  if (s.resources.savoirResiduel < LAST_RESORT_COST) { emit('sfx', 'error'); emit('toast', `Il faut ${LAST_RESORT_COST} Savoir Résiduel.`); return false; }
  s.resources.savoirResiduel -= LAST_RESORT_COST;
  s.gen.lastResortUsed = true;
  s.gen.overclock = false;
  s.resources.instabilite = 20;
  emit('sfx', 'shield');
  emit('mascot', { mood: 'calm', text: 'Stabilisation d’urgence réussie. Ouf.' });
  return true;
}

export function chooseDifficulty(s, difficulty) {
  Object.assign(s, createNewGameState(difficulty));
  startGeneration(s);
}

/** Prépare une génération : modificateurs de site + pioche de 3 plans. */
export function startGeneration(s) {
  const diff = DIFFICULTIES[s.difficulty];
  s.gen = newGenerationFields();
  const pool = [...MODIFIERS].sort(() => Math.random() - 0.5);
  const n = s.generation === 1 ? 0 : Math.min(2, diff.modifiers + (Math.random() < 0.3 ? 1 : 0));
  s.gen.modifiers = pool.slice(0, n).map((m) => m.id);
  const hasRuins = s.buildings.some((b) => b.ruin);
  s.planChoices = [...PLANS].filter((p) => !p.needsRuins || hasRuins)
    .sort(() => Math.random() - 0.5).slice(0, 3).map((p) => p.id);
  s.resources.instabilite = 0;
  s.resources.energie = 100 + 150 * s.upgrades.heritage;
  s.ring2 = false;
  s.pendingEvent = null;
  s.phase = 'plan';
}

export function choosePlan(s, id) {
  const plan = PLANS.find((p) => p.id === id);
  s.gen.plan = id;
  if (plan?.startEnergy) s.resources.energie += plan.startEnergy;
  s.phase = 'play';
  emit('sfx', 'confirm');
  emit('mascot', { mood: 'calm', text: s.generation === 1 ? 'Bienvenue, Gardien ! Construis autour du Noyau.' : `Génération ${s.generation}. On reprend le flambeau !` });
}

export function resolveEvent(s, choice) {
  const ev = EVENTS.find((e) => e.id === s.pendingEvent);
  s.pendingEvent = null;
  if (!ev) return;
  const result = ev.apply(s, choice, helpers(s));
  emit('sfx', 'confirm');
  emit('toast', result);
}

export function buyUpgrade(s, id) {
  const up = UPGRADES.find((u) => u.id === id);
  const lvl = s.upgrades[id];
  const cost = upgradeCost(up, lvl);
  if (lvl >= up.max || s.resources.savoirResiduel < cost) { emit('sfx', 'error'); return false; }
  s.resources.savoirResiduel -= cost;
  s.upgrades[id] += 1;
  emit('sfx', 'confirm');
  return true;
}
export const upgradeCost = (up, lvl) => Math.round(up.base * up.growth ** lvl);

export function nextGeneration(s) {
  s.generation += 1;
  s.testament = null;
  startGeneration(s);
}

export function demandOf(s) { return DIFFICULTIES[s.difficulty].demand; }

// --- Collapse et fin de génération -----------------------------------------------------

function collapse(s) {
  const diff = DIFFICULTIES[s.difficulty];
  const memorial = s.buildings.some((b) => b.type === 'memorial' && done(b));
  const base = Math.floor(Math.sqrt(s.gen.energyProduced / 40));
  const gain = Math.round(base * (memorial ? 1.25 : 1));
  s.resources.savoirResiduel += gain;
  const built = s.buildings.filter((b) => b.type !== 'noyau' && b.type !== 'memorial' && b.progress >= 1);
  const share = Math.min(0.95, diff.ruinShare + 0.1 * s.upgrades.recyclage);
  const keep = new Set([...built].sort(() => Math.random() - 0.5).slice(0, Math.round(built.length * share)));
  s.buildings = s.buildings.filter((b) => b.type === 'noyau' || b.type === 'memorial' || keep.has(b));
  for (const b of s.buildings) if (keep.has(b)) { b.ruin = true; b.eff = 1; }
  s.collapses += 1;
  s.history.push({ generation: s.generation, energy: Math.round(s.gen.energyProduced), savoir: gain, seconds: Math.round(s.gen.t) });
  const lines = [
    `La génération ${s.generation} a tenu ${formatDuration(s.gen.t)} et livré ${Math.round(s.gen.energyProduced)} unités d'Énergie à la Demande Mondiale.`,
    keep.size ? `${keep.size} bâtiment(s) survivent en Ruines pour la génération suivante.` : 'Rien ne subsiste du site, sinon le Noyau.',
    s.gen.overclock ? 'Le Noyau était en surcharge au moment du collapse.' : 'Le collapse est arrivé malgré les efforts de stabilisation.',
  ];
  if (s.collapses === 1) lines.push('Le Mémorial des Fondateurs peut désormais être érigé.');
  if (s.collapses === 2) lines.push("L'Atelier de Recyclage est désormais disponible.");
  s.testament = { generation: s.generation, gain, lines, memorial };
  s.gen.overclock = false;
  s.phase = s.generation >= s.generationsTotal ? 'end' : 'testament';
  if (s.phase === 'end') finishConfinement(s, false);
  emit('collapse');
}

function finishConfinement(s, victory) {
  s.phase = 'end';
  const shards = Math.max(1, Math.floor(s.resources.savoirResiduel / 10) + (victory ? 5 : 0));
  s.resources.eclatsDeFusion += shards;
  s.ending = { victory, shards, generations: s.generation };
}

const formatDuration = (sec) => `${Math.floor(sec / 60)} min ${String(Math.floor(sec % 60)).padStart(2, '0')} s`;

// --- Tick --------------------------------------------------------------------------

export function tick(s, dt) {
  if (s.phase !== 'play') return;
  const g = s.gen;
  const { m } = helpers(s);
  g.t += dt;

  for (const b of s.buildings) {
    if (b.ruin) continue;
    if (b.progress < 1) {
      b.progress = Math.min(1, b.progress + (dt * m.buildSpeed) / BUILDINGS[b.type].time);
      if (b.progress >= 1) { emit('sfx', 'done'); emit('toast', `${BUILDINGS[b.type].name} opérationnel.`); }
    } else if (b.eff < 1) {
      const lignee = s.buildings.some((x) => x.type === 'memorial' && done(x) && adjacent(x, b));
      b.eff = Math.min(1, b.eff + (dt / 60) * (lignee ? 2 : 1));
    }
  }

  const r = rates(s);
  const frozen = s.tutorial != null; // didacticiel : Instabilité et événements gelés
  const e = r.energy * dt;
  s.resources.energie += e;
  s.totalEnergy += e;
  g.energyProduced += e;
  g.shiftEnergy += e;
  s.resources.savoirResiduel += r.savoir * dt;
  if (!frozen) s.resources.instabilite = Math.max(0, s.resources.instabilite + r.instab * dt);
  g.peakInstab = Math.max(g.peakInstab, s.resources.instabilite);
  if (g.alignment > 0) g.alignment = Math.max(0, g.alignment - dt);
  if (g.poisoned > 0) g.poisoned = Math.max(0, g.poisoned - dt);

  if (!s.flags.firstSpike && s.resources.instabilite >= 25) {
    s.flags.firstSpike = true;
    emit('mascot', { mood: 'worried', text: "Première poussée d'Instabilité ! Les Anneaux Magnétiques sont débloqués." });
    emit('sfx', 'alert');
  }

  if (g.t >= g.nextShiftAt) {
    emit('toast', `Fin du shift ${g.shiftIndex} : +${Math.round(g.shiftEnergy)} Énergie.`);
    g.shiftIndex += 1; g.shiftEnergy = 0; g.nextShiftAt += 60;
  }

  if (frozen) g.nextEventAt = Math.max(g.nextEventAt, g.t + 30);
  if (!s.pendingEvent && !frozen && g.t >= g.nextEventAt) {
    const h = helpers(s);
    const pool = EVENTS.filter((ev) => !ev.available || ev.available(s, h));
    s.pendingEvent = pick(pool).id;
    g.nextEventAt = g.t + 55 + Math.random() * 35;
    emit('sfx', 'event');
  }

  if (s.totalEnergy >= demandOf(s)) { finishConfinement(s, true); emit('victory'); return; }
  if (s.resources.instabilite >= 100) { s.resources.instabilite = 100; collapse(s); }
}

export function mascotLine(s) {
  const i = s.resources.instabilite;
  const mood = i > 80 ? 'panic' : i > 50 ? 'worried' : 'calm';
  return { mood, text: pick(MASCOT_LINES[mood]) };
}

/** Production hors-ligne : seulement l'Énergie, à 50 %, Instabilité gelée. */
export function applyOfflineCatchUp(s, savedAtIso) {
  if (!savedAtIso || s.phase !== 'play') return 0;
  const sec = Math.min(MAX_OFFLINE_SECONDS, (Date.now() - new Date(savedAtIso).getTime()) / 1000);
  if (sec < 30) return 0;
  const overclock = s.gen.overclock;
  s.gen.overclock = false;
  const gain = rates(s).energy * sec * OFFLINE_RATE_RATIO;
  s.gen.overclock = overclock;
  s.resources.energie += gain;
  s.totalEnergy += gain;
  s.gen.energyProduced += gain;
  return gain;
}

/** Série de connexion, en date locale du joueur. */
export function updateStreak(s) {
  const day = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const today = day(new Date());
  if (s.streak.lastPlayedDate === today) return;
  const yesterday = day(new Date(Date.now() - 86400_000));
  s.streak.currentDays = s.streak.lastPlayedDate === yesterday ? s.streak.currentDays + 1 : 1;
  s.streak.lastPlayedDate = today;
}

export { UPGRADES, PLANS, MODIFIERS, EVENTS, BUILDINGS, DIFFICULTIES };
