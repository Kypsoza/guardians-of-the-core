// Authentification joueur via l'API REST de Stack Auth (fournisseur Neon Auth).
// Pas de SDK : quelques appels fetch, cohérent avec le choix "vanilla sans bundler".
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
export function signOut() {
  currentSession = null;
  saveSession(null);
  notify();
}
