// Effets sonores Kenney (CC0) et bourdonnement d'ambiance du réacteur. Le navigateur
// n'autorise le son qu'après une première interaction : unlock() est appelé au premier tap.

const FILES = {
  click: 'interface/click_002.ogg',
  confirm: 'interface/confirmation_002.ogg',
  error: 'interface/error_004.ogg',
  done: 'interface/maximize_004.ogg',
  event: 'interface/question_001.ogg',
  alert: 'interface/glitch_001.ogg',
  build: 'scifi/impactMetal_001.ogg',
  demolish: 'scifi/explosionCrunch_000.ogg',
  overclock: 'scifi/thrusterFire_000.ogg',
  shield: 'scifi/forceField_000.ogg',
  collapse: 'scifi/lowFrequency_explosion_000.ogg',
};

const cache = {};
let muted = false;
let ambient = null;
try { muted = localStorage.getItem('gotc_muted') === '1'; } catch { /* stockage indisponible */ }

export function play(name, volume = 0.5) {
  if (muted || !FILES[name]) return;
  const base = cache[name] ||= new Audio(`assets/sfx/${FILES[name]}`);
  const a = base.cloneNode();
  a.volume = volume;
  a.play().catch(() => {});
}

export function unlock() {
  if (ambient) return;
  ambient = new Audio('assets/sfx/scifi/spaceEngineLow_000.ogg');
  ambient.loop = true;
  ambient.volume = 0.12;
  if (!muted) ambient.play().catch(() => {});
}

export function setInstabilityTone(ratio) {
  if (ambient) ambient.playbackRate = 0.9 + ratio * 0.5;
}

export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('gotc_muted', muted ? '1' : '0'); } catch { /* ignore */ }
  if (ambient) (muted ? ambient.pause() : ambient.play().catch(() => {}));
  return muted;
}
