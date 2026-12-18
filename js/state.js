// Modèle d'état de jeu (Confinement I). L'état est un objet JSON simple, sauvegardé tel
// quel (localStorage ou cloud, voir js/save.js).

import { GENERATIONS_TOTAL } from './data.js';

export const SCHEMA_VERSION = 2;

// Grille : le Noyau occupe le bloc 2×2 (0,0)-(1,1). L'anneau 1 l'entoure directement
// (12 emplacements), l'anneau 2 (20 emplacements) s'achète pendant la génération.
export function ringOf(c, r) {
  const d = Math.max(Math.max(-c, c - 1, 0), Math.max(-r, r - 1, 0));
  return d;
}

export const SLOTS = (() => {
  const out = [];
  for (let c = -2; c <= 3; c += 1) {
    for (let r = -2; r <= 3; r += 1) {
      const ring = ringOf(c, r);
      if (ring === 1 || ring === 2) out.push({ c, r, ring });
    }
  }
  return out;
})();

export const RING2_COST = 600;

export function newGenerationFields() {
  return {
    t: 0,
    energyProduced: 0,
    savoirEarned: 0,
    modifiers: [],
    plan: null,
    lastResortUsed: false,
    overclock: false,
    freeBuild: false,
    poisoned: 0,
    alignment: 0,
    costMult: 1,
    nextEventAt: 40,
    nextShiftAt: 60,
    shiftIndex: 1,
    shiftEnergy: 0,
    peakInstab: 0,
  };
}

export function createNewGameState(difficulty = 'difficile') {
  return {
    schemaVersion: SCHEMA_VERSION,
    confinement: 1,
    difficulty,
    generation: 1,
    generationsTotal: GENERATIONS_TOTAL,
    collapses: 0,
    totalEnergy: 0, // énergie cumulée livrée à la Demande Mondiale
    phase: 'difficulty', // difficulty | plan | play | testament | end
    resources: { energie: 0, instabilite: 0, savoirResiduel: 0, eclatsDeFusion: 0 },
    upgrades: { rendement: 0, confinement: 0, heritage: 0, recyclage: 0 },
    buildings: [{ type: 'noyau', c: 0, r: 0, progress: 1, eff: 1 }],
    ring2: false,
    flags: { firstSpike: false },
    gen: newGenerationFields(),
    planChoices: [],
    pendingEvent: null,
    testament: null,
    history: [],
    streak: { currentDays: 0, lastPlayedDate: null },
    tutorial: null, // étape du didacticiel en cours, ou null
    savedAt: null,
  };
}

/** Recharge une sauvegarde. Une sauvegarde du squelette (schéma 1) repart d'une partie neuve. */
export function hydrateGameState(saved) {
  if (!saved || saved.schemaVersion !== SCHEMA_VERSION) return createNewGameState();
  const base = createNewGameState(saved.difficulty);
  return {
    ...base,
    ...saved,
    resources: { ...base.resources, ...saved.resources },
    upgrades: { ...base.upgrades, ...saved.upgrades },
    flags: { ...base.flags, ...saved.flags },
    gen: { ...base.gen, ...saved.gen },
    streak: { ...base.streak, ...saved.streak },
  };
}
