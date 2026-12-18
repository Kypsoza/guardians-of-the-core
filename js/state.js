// Modèle d'état de jeu — volontairement minimal pour ce squelette (Confinement I,
// génération 1 : Noyau Toroïdal seul). Chaque mécanique du GDD s'y greffera par la
// suite (ruines, modificateurs de site, synergies, etc.) sans changer la forme de base.

export const SCHEMA_VERSION = 1;

export function createNewGameState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    confinement: 1,
    generation: 1,
    generationsTotal: 12, // Compteur de Générations du Confinement I
    difficulty: 'difficile', // facile | difficile | tres-difficile (impossible: post-lancement)
    resources: {
      energie: 0,
      instabilite: 0,
      savoirResiduel: 0,
      eclatsDeFusion: 0,
    },
    shift: {
      index: 1,
      elapsedSeconds: 0,
      durationSeconds: 90, // durée d'un shift, raccourcie par l'Horloge de fusion croissante
    },
    buildings: [
      // Le Noyau Toroïdal est toujours présent dès la génération 1 (voir GDD).
      { id: 'noyau-toroidal', slot: 0 },
    ],
    streak: {
      currentDays: 0,
      lastPlayedDate: null, // 'YYYY-MM-DD'
    },
    objectifsDuSite: {
      // Les 4 sources du système unifié "Objectifs du Site" (voir GDD, Mécaniques).
      defiQuotidien: null,
      queteDeGeneration: null,
      objectifSecret: null,
      contratTemporaire: null,
    },
  };
}

/** Fusionne une sauvegarde chargée avec les valeurs par défaut (tolère un schéma plus ancien). */
export function hydrateGameState(saved) {
  const base = createNewGameState();
  if (!saved) return base;
  return {
    ...base,
    ...saved,
    resources: { ...base.resources, ...(saved.resources ?? {}) },
    shift: { ...base.shift, ...(saved.shift ?? {}) },
    streak: { ...base.streak, ...(saved.streak ?? {}) },
    objectifsDuSite: { ...base.objectifsDuSite, ...(saved.objectifsDuSite ?? {}) },
    buildings: saved.buildings?.length ? saved.buildings : base.buildings,
  };
}
