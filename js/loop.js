// Boucle de jeu : production du Noyau, montée d'Instabilité, shifts, et l'Avantage de
// Connexion (voir GDD, Mécaniques de Jeu) — en session active la production tourne à
// vitesse normale/boostée ; hors-ligne elle continue mais à un rythme réduit, jamais à
// zéro, pour qu'un joueur connecté n'attende jamais un minuteur interminable.

const ACTIVE_ENERGY_PER_SECOND = 1; // production de base du Noyau Toroïdal, en session active
const ACTIVE_SPEED_MULTIPLIER = 1.5; // "boost" de l'Avantage de Connexion en session active
const OFFLINE_RATE_RATIO = 0.5; // 40-60% du taux actif ; 50% ici
const INSTABILITY_PER_SECOND = 0.08;
const MAX_OFFLINE_CATCHUP_SECONDS = 12 * 3600; // on ne rattrape jamais plus de 12h d'affilée

function applyProduction(state, seconds, speedMultiplier) {
  const effectiveSeconds = seconds * speedMultiplier;
  state.resources.energie += ACTIVE_ENERGY_PER_SECOND * effectiveSeconds;
  state.resources.instabilite = Math.min(
    100,
    state.resources.instabilite + INSTABILITY_PER_SECOND * effectiveSeconds
  );
  state.shift.elapsedSeconds += effectiveSeconds;
  while (state.shift.elapsedSeconds >= state.shift.durationSeconds) {
    state.shift.elapsedSeconds -= state.shift.durationSeconds;
    state.shift.index += 1;
  }
  return state;
}

/** Avance l'état de jeu de `seconds` en session active (vitesse normale/boostée). */
export function tickActive(state, seconds) {
  return applyProduction(state, seconds, ACTIVE_SPEED_MULTIPLIER);
}

/**
 * Rattrape la production hors-ligne depuis `lastSavedAt` (ISO string) jusqu'à maintenant,
 * à un rythme réduit mais jamais nul — c'est l'Avantage de Connexion en négatif : rester
 * connecté reste toujours meilleur, mais être parti ne pénalise jamais à zéro.
 */
export function applyOfflineCatchUp(state, lastSavedAtIso) {
  if (!lastSavedAtIso) return state;
  const elapsedMs = Date.now() - new Date(lastSavedAtIso).getTime();
  if (elapsedMs <= 0) return state;
  const elapsedSeconds = Math.min(elapsedMs / 1000, MAX_OFFLINE_CATCHUP_SECONDS);
  return applyProduction(state, elapsedSeconds, OFFLINE_RATE_RATIO);
}

/** Met à jour la série de connexion (streak) pour la date du jour, en heure locale du joueur. */
export function updateStreak(state) {
  const today = new Date().toISOString().slice(0, 10);
  if (state.streak.lastPlayedDate === today) return state;

  const yesterday = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);
  state.streak.currentDays =
    state.streak.lastPlayedDate === yesterday ? state.streak.currentDays + 1 : 1;
  state.streak.lastPlayedDate = today;
  return state;
}
