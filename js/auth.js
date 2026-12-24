// Authentification joueur via l'API REST de Stack Auth (fournisseur Neon Auth).
// Email/mot de passe : quelques appels fetch, cohérent avec le choix "vanilla sans bundler".
// Google : le protocole OAuth (PKCE, échange du code de retour) est délicat à refaire à la main
// sans risquer une faille ou un flux cassé ; on charge seulement pour ça le SDK officiel
// (@stackframe/js, via l'importmap de index.html -> CDN esm.sh, pas de build nécessaire).
// Référence : https://docs.stack-auth.com/rest-api/overview
//             https://docs.stack-auth.com/rest-api/client/password/sign-in-with-email-and-password

import { CONFIG } from './config.js';

function clientHeaders(extra = {}) {
  return {
    'Content-Type': 'application/json',
    'X-Stack-Access-Type': 'client',
    'X-Stack-Project-Id': CONFIG.STACK_PROJECT_ID,
    'X-Stack-Publishable-Client-Key': CONFIG.STACK_PUBLISHABLE_CLIENT_KEY,
    ...extra,
  };
}

function loadSession() {
  try {
    const raw = localStorage.getItem(CONFIG.AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(session) {
  if (session) {
    localStorage.setItem(CONFIG.AUTH_STORAGE_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(CONFIG.AUTH_STORAGE_KEY);
  }
}

let currentSession = loadSession();
const listeners = new Set();

function notify() {
  for (const fn of listeners) fn(currentSession);
}

/** S'abonne aux changements de session (connexion/déconnexion). Retourne une fonction de désabonnement. */
export function onAuthChange(fn) {
  listeners.add(fn);
  fn(currentSession);
  return () => listeners.delete(fn);
}

export function getSession() {
  return currentSession;
}

export function getAccessToken() {
  return currentSession?.access_token ?? null;
}

function tokenExpiresSoon(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return !payload.exp || payload.exp * 1000 < Date.now() + 60000;
  } catch {
    return true;
  }
}

/**
 * Jeton d'accès encore valide pour la sauvegarde cloud. Les jetons Stack Auth expirent vite
 * (quelques minutes) : sans renouvellement, la sauvegarde et la restauration échouaient en silence
 * dès que le jeton mémorisé à la connexion était périmé.
 */
export async function getFreshAccessToken() {
  if (!currentSession?.access_token) return null;
  if (!tokenExpiresSoon(currentSession.access_token)) return currentSession.access_token;
  try {
    let token = null;
    if (currentSession.provider === 'google') {
      const user = await (await loadStackApp()).getUser({ or: 'return-null' });
      token = user && (await user.getAccessToken());
    } else if (currentSession.refresh_token) {
      const response = await fetch(`${CONFIG.STACK_API_BASE}/auth/sessions/current/refresh`, {
        method: 'POST',
        headers: clientHeaders({ 'X-Stack-Refresh-Token': currentSession.refresh_token }),
        body: '{}',
      });
      token = (await parseOrThrow(response)).access_token;
    }
    if (token) {
      currentSession = { ...currentSession, access_token: token };
      saveSession(currentSession);
    }
  } catch (err) {
    console.warn('Renouvellement du jeton impossible :', err);
  }
  return currentSession.access_token;
}

export function getUserId() {
  return currentSession?.user_id ?? null;
}

async function parseOrThrow(response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body?.error_description || body?.message || `Erreur Stack Auth (${response.status})`;
    throw new Error(message);
  }
  return body;
}

/** Crée un compte joueur par email + mot de passe. */
export async function signUp(email, password) {
  const response = await fetch(`${CONFIG.STACK_API_BASE}/auth/password/sign-up`, {
    method: 'POST',
    headers: clientHeaders(),
    body: JSON.stringify({
      email,
      password,
      verification_callback_url: window.location.origin,
    }),
  });
  const body = await parseOrThrow(response);
  currentSession = body;
  saveSession(currentSession);
  notify();
  return body;
}

/** Connecte un joueur existant par email + mot de passe. */
export async function signIn(email, password) {
  const response = await fetch(`${CONFIG.STACK_API_BASE}/auth/password/sign-in`, {
    method: 'POST',
    headers: clientHeaders(),
    body: JSON.stringify({ email, password }),
  });
  const body = await parseOrThrow(response);
  currentSession = body;
  saveSession(currentSession);
  notify();
  return body;
}

/** Déconnecte le joueur courant (nettoyage local ; la session côté Stack Auth expire naturellement). */
export async function signOut() {
  if (currentSession?.provider === 'google') {
    const user = await loadStackApp().then((app) => app.getUser({ or: 'return-null' })).catch(() => null);
    await user?.signOut().catch(() => {});
  }
  currentSession = null;
  saveSession(null);
  notify();
}

// --- Google (OAuth via le SDK) ----------------------------------------------------------------
// Chargé à la demande (import() dynamique) plutôt qu'au chargement de la page : si le CDN du SDK
// est bloqué ou en panne, ça ne doit casser que le bouton Google, jamais le reste du jeu (le flux
// email/mot de passe ci-dessus ne dépend d'aucun SDK).

let stackAppPromise = null;
function loadStackApp() {
  if (!stackAppPromise) {
    stackAppPromise = import('@stackframe/js').then(({ StackClientApp }) => new StackClientApp({
      tokenStore: 'cookie',
      redirectMethod: 'window',
      projectId: CONFIG.STACK_PROJECT_ID,
      publishableClientKey: CONFIG.STACK_PUBLISHABLE_CLIENT_KEY,
      baseUrl: CONFIG.STACK_API_BASE.replace(/\/api\/v1$/, ''),
      // L'URL de retour OAuth doit être relative (le SDK refuse une URL absolue avec
      // "OAuth callback URLs must be relative", erreur réelle observée en production).
      urls: { oauthCallback: window.location.pathname },
    })).catch((err) => {
      stackAppPromise = null; // permet un nouvel essai au prochain clic plutôt que de rester cassé
      throw err;
    });
  }
  return stackAppPromise;
}

/**
 * Précharge le SDK Google en tâche de fond (ex. dès l'ouverture de la fenêtre de compte), pour que
 * le clic sur « Continuer avec Google » n'ait plus de chargement réseau entre le clic et la
 * redirection : certains navigateurs annulent silencieusement une redirection/fenêtre d'un site
 * tiers si elle n'est pas déclenchée immédiatement par le clic (aucune erreur visible, juste rien
 * qui se passe), d'où le besoin de charger le SDK à l'avance plutôt qu'au moment du clic lui-même.
 */
export function preloadGoogleSignIn() {
  loadStackApp().catch(() => {});
}

/** Démarre la connexion Google (redirige la page entière, puis revient ici une fois connecté). */
export async function signInWithGoogle() {
  const app = await loadStackApp();
  return app.signInWithOAuth('google');
}

/**
 * Au chargement de la page : si on revient tout juste du retour Google (query params ?code=...)
 * ou qu'un cookie de session Google existe déjà, on la reprend dans notre session locale, avec la
 * même forme que le flux email/mot de passe pour que le reste du jeu (save.js, getAccessToken...)
 * n'ait rien à distinguer. Ne tente de charger le SDK que s'il y a une chance qu'il serve (retour
 * Google détecté dans l'URL, ou une session Google déjà mémorisée localement) : pas de requête
 * CDN inutile pour un joueur qui ne s'est jamais connecté avec Google.
 */
async function syncGoogleSession() {
  const looksLikeOAuthReturn = /[?&](code|state)=/.test(window.location.search);
  if (!looksLikeOAuthReturn && currentSession?.provider !== 'google') return;
  try {
    const app = await loadStackApp();
    const user = await app.getUser({ or: 'return-null' });
    if (!user) return;
    const [access_token, refresh_token] = await Promise.all([user.getAccessToken(), user.getRefreshToken()]);
    currentSession = { access_token, refresh_token, user_id: user.id, provider: 'google' };
    saveSession(currentSession);
    notify();
  } catch {
    // CDN injoignable ou session expirée : on reste sur la session locale existante (ou aucune),
    // le jeu continue sans connexion cloud plutôt que de planter.
  }
}
const googleSyncPromise = syncGoogleSession();

/**
 * Promesse résolue une fois la tentative de reprise de session Google terminée (réussie ou non).
 * Sert à éviter une course au boot : sans ça, la toute première sauvegarde/restauration ou le premier
 * affichage des réglages pouvait encore voir "non connecté" alors que la session Google venait tout
 * juste d'être validée (retour tout juste après la redirection Google, avant la fin des appels réseau).
 */
export function authReady() {
  return googleSyncPromise;
}
