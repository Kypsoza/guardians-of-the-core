// Chargement / sauvegarde de la partie.
// - Joueur connecté : table public.saves via le Neon Data API (REST compatible
//   PostgREST), protégée par Row-Level Security (voir db/schema.sql).
// - Joueur non connecté : repli local (localStorage), pour pouvoir jouer sans compte.

import { CONFIG } from './config.js';
import { getFreshAccessToken, getUserId } from './auth.js';

function localLoad() {
  try {
    const raw = localStorage.getItem(CONFIG.LOCAL_SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function localSave(gameState) {
  const payload = { game_state: gameState, updated_at: new Date().toISOString() };
  localStorage.setItem(CONFIG.LOCAL_SAVE_KEY, JSON.stringify(payload));
  return payload;
}

async function cloudRequest(path, options = {}) {
  const token = await getFreshAccessToken();
  // keepalive : la requête de sauvegarde doit survivre même si la page est mise en
  // arrière-plan ou fermée juste après l'appel (mobile/PWA). Les navigateurs limitent
  // ces requêtes à ~64 Ko : on ne l'active que si le corps tient dans cette limite.
  const keepalive = typeof options.body === 'string' && options.body.length < 60000;
  const response = await fetch(`${CONFIG.NEON_DATA_API_URL}${path}`, {
    ...options,
    keepalive,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Neon Data API ${response.status}: ${text}`);
  }
  return response.status === 204 ? null : response.json();
}

/**
 * Charge la sauvegarde du joueur courant.
 * Retourne { game_state, updated_at } ou null si aucune sauvegarde n'existe encore.
 */
export async function loadGame() {
  const userId = getUserId();
  if (!userId) return localLoad();

  const rows = await cloudRequest(
    `/saves?user_id=eq.${encodeURIComponent(userId)}&select=game_state,updated_at`
  );
  if (rows && rows.length > 0) return rows[0];

  // Pas encore de ligne cloud : on part d'une éventuelle sauvegarde locale (joué avant
  // de se connecter), qui sera poussée au prochain saveGame().
  return localLoad();
}

/** Sauvegarde l'état de jeu courant (cloud si connecté, sinon local). */
export async function saveGame(gameState) {
  const userId = getUserId();
  if (!userId) return localSave(gameState);

  const updated_at = new Date().toISOString();
  await cloudRequest('/saves', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify([{ user_id: userId, game_state: gameState, updated_at }]),
  });
  return { game_state: gameState, updated_at };
}
