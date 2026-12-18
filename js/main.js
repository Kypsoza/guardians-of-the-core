import { CONFIG } from './config.js';
import { onAuthChange, signIn, signUp, signOut, getUserId } from './auth.js';
import { loadGame, saveGame } from './save.js';
import { createNewGameState, hydrateGameState } from './state.js';
import { tickActive, applyOfflineCatchUp, updateStreak } from './loop.js';
import { renderScene } from './render.js';

const canvas = document.getElementById('scene');
const energieEl = document.getElementById('stat-energie');
const instabiliteEl = document.getElementById('stat-instabilite');
const contextuelLabelEl = document.getElementById('stat-contextuel-label');
const contextuelValueEl = document.getElementById('stat-contextuel-value');
const authForm = document.getElementById('auth-form');
const authStatusEl = document.getElementById('auth-status');
const authModal = document.getElementById('auth-modal');
const openAuthBtn = document.getElementById('open-auth');
const signOutBtn = document.getElementById('sign-out');
const buildBtn = document.getElementById('build-action');

let state = createNewGameState();
let lastSaveAt = null;
let saveTimer = null;

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}

function formatNumber(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return Math.floor(n).toString();
}

function renderHud() {
  energieEl.textContent = formatNumber(state.resources.energie);
  instabiliteEl.textContent = `${Math.floor(state.resources.instabilite)}%`;
  // Jauge contextuelle : Savoir Résiduel en génération, Éclats de Fusion en écran de
  // Confinement (voir GDD, Principes d'Interface). Ce squelette reste en génération.
  contextuelLabelEl.textContent = 'Savoir Résiduel';
  contextuelValueEl.textContent = formatNumber(state.resources.savoirResiduel);
}

async function persist() {
  try {
    const saved = await saveGame(state);
    lastSaveAt = saved.updated_at;
  } catch (err) {
    console.error('Sauvegarde impossible pour le moment :', err);
  }
}

function schedulePersist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persist, 2000);
}

async function boot() {
  const saved = await loadGame().catch(() => null);
  state = hydrateGameState(saved?.game_state);
  if (saved?.updated_at) {
    applyOfflineCatchUp(state, saved.updated_at);
  }
  updateStreak(state);
  renderHud();
}

function gameTick(deltaSeconds) {
  tickActive(state, deltaSeconds);
  renderHud();
  schedulePersist();
}

let lastFrameTime = performance.now();
function frame(now) {
  const deltaSeconds = Math.min(0.25, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  gameTick(deltaSeconds);
  renderScene(canvas, state);
  requestAnimationFrame(frame);
}

// --- Compte joueur -----------------------------------------------------------------

onAuthChange((session) => {
  const connected = Boolean(session?.user_id);
  authStatusEl.textContent = connected ? 'Connecté — sauvegarde cloud active' : 'Non connecté — sauvegarde locale uniquement';
  openAuthBtn.hidden = connected;
  signOutBtn.hidden = !connected;
});

openAuthBtn.addEventListener('click', () => authModal.showModal());

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = authForm.email.value.trim();
  const password = authForm.password.value;
  const mode = event.submitter?.value === 'signup' ? signUp : signIn;
  try {
    await mode(email, password);
    authModal.close();
    await boot(); // recharge la sauvegarde cloud du compte qui vient de se connecter
  } catch (err) {
    authStatusEl.textContent = err.message;
  }
});

signOutBtn.addEventListener('click', () => {
  signOut();
  state = createNewGameState();
  renderHud();
});

// --- Action principale (bouton flottant unique, voir Principes d'Interface) --------

buildBtn.addEventListener('click', () => {
  // Stub volontaire : la pioche de plans à choix (voir GDD) remplacera ce comportement.
  buildBtn.textContent = 'Bâtiments à venir…';
  setTimeout(() => {
    buildBtn.textContent = 'Construire';
  }, 1200);
});

// --- Démarrage ----------------------------------------------------------------------

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
boot().then(() => requestAnimationFrame(frame));

if (!CONFIG.GEMINI_PROXY_URL) {
  console.info(
    "Worker Cloudflare non encore déployé : fonctionnalités IA (musique/contenu généré) désactivées. Voir worker/README.md."
  );
}
