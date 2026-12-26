// Effets sonores Kenney (CC0) et ambiance de chantier. Le navigateur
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
  coin: 'interface/drop_002.ogg',
  upgrade: 'interface/confirmation_002.ogg',
};

const cache = {};
let muted = false;
let ambient = null;
let sfxVol = 0.8; let musicVol = 0.5;
const num = (k, d) => { const v = parseFloat(localStorage.getItem(k)); return Number.isFinite(v) ? v : d; };
try { muted = localStorage.getItem('gotc_muted') === '1'; sfxVol = num('gotc_vol_sfx', 0.8); musicVol = num('gotc_vol_music', 0.5); } catch { /* stockage indisponible */ }

export function play(name, volume = 0.5) {
  if (muted || !FILES[name] || sfxVol <= 0) return;
  const base = cache[name] ||= new Audio(`assets/sfx/${FILES[name]}`);
  const a = base.cloneNode();
  a.volume = Math.min(1, volume * sfxVol);
  a.play().catch(() => {});
}

export function unlock() {
  if (ambient) return;
  ambient = new Audio('assets/sfx/scifi/engineCircular_000.ogg');
  ambient.loop = true;
  ambient.volume = 0.06 * sfxVol;
  if (!muted && sfxVol > 0) ambient.play().catch(() => {});
  music.start();
}

export function setInstabilityTone(ratio) {
  if (ambient) ambient.playbackRate = 0.9 + ratio * 0.5;
}

export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('gotc_muted', muted ? '1' : '0'); } catch { /* ignore */ }
  if (ambient) (muted ? ambient.pause() : ambient.play().catch(() => {}));
  music.apply();
  return muted;
}

// --- Réglages séparés musique / bruitages ---------------------------------------------------------
export const volumes = () => ({ music: musicVol, sfx: sfxVol, muted });
export function setVolume(kind, v) {
  v = Math.max(0, Math.min(1, v));
  if (kind === 'music') musicVol = v; else sfxVol = v;
  try { localStorage.setItem(kind === 'music' ? 'gotc_vol_music' : 'gotc_vol_sfx', String(v)); } catch { /* ignore */ }
  if (ambient) { ambient.volume = 0.06 * sfxVol; if (!muted && sfxVol > 0) ambient.play().catch(() => {}); else ambient.pause(); }
  music.apply();
}

// --- Musique douce générée (composition originale, jouée en direct par WebAudio) ------------------
// Progression lente façon « lo-fi » : nappes, arpèges en gamme pentatonique et basse ronde.
const music = (() => {
  let ctx = null; let out = null; let timer = null; let next = 0; let step = 0;
  // Une ambiance par ère : tempo, accords et timbre de la mélodie changent.
  const STYLES = [
    { bpm: 78, lead: 'triangle', chords: [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 53, 59]] }, // Cmaj7 Am7 Fmaj7 G7 (village)
    { bpm: 92, lead: 'square', chords: [[45, 52, 57, 60], [43, 50, 55, 59], [41, 48, 53, 57], [40, 47, 52, 56]] }, // Am G F E (industrie)
    { bpm: 84, lead: 'sine', chords: [[50, 57, 60, 65], [46, 53, 58, 62], [43, 50, 55, 58], [45, 52, 57, 61]] }, // Dm Bb Gm A (atome)
    { bpm: 72, lead: 'triangle', chords: [[52, 59, 62, 66], [48, 55, 59, 64], [50, 57, 60, 64], [47, 54, 57, 62]] }, // Em C D Bm (recherche)
    { bpm: 88, lead: 'sawtooth', chords: [[48, 55, 60, 64], [52, 59, 64, 67], [45, 52, 57, 60], [41, 48, 53, 57]] }, // C Em Am F (ITER)
  ];
  let style = STYLES[0];
  let SPB = 60 / style.bpm / 2; let CHORDS = style.chords;
  const PENTA = [0, 2, 4, 7, 9];
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  let rnd = 1;
  const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
  function note(m, t, dur, { type = 'sine', vol = 0.1, attack = 0.02, release = 0.4, cutoff = 2200 } = {}) {
    const o = ctx.createOscillator(); const g = ctx.createGain(); const f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = cutoff;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release);
    o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + release + 0.05);
  }
  function schedule() {
    while (next < ctx.currentTime + 0.4) {
      const bar = Math.floor(step / 8) % 16; const chord = CHORDS[Math.floor(bar / 2) % 4]; const beat = step % 8;
      if (step % 16 === 0) chord.forEach((m, i) => note(m + 12, next, SPB * 14, { type: 'triangle', vol: 0.028, attack: 0.9, release: 1.2, cutoff: 900 + i * 120 }));
      if (beat === 0 || beat === 5) note(chord[0] - 12, next, SPB * 2.5, { type: 'sine', vol: 0.12, attack: 0.01, release: 0.3 });
      if (bar >= 4 && rand() < (beat % 2 ? 0.35 : 0.6)) {
        const root = chord[0] % 12; const deg = PENTA[Math.floor(rand() * PENTA.length)];
        note(72 + ((root + deg) % 12), next, SPB * 0.6, { type: style.lead, vol: 0.045, attack: 0.005, release: 0.5, cutoff: 3200 });
      }
      if (beat === 4) note(96, next, 0.01, { type: 'square', vol: 0.006, attack: 0.001, release: 0.04, cutoff: 6000 }); // petit « tic » doux
      next += SPB; step += 1;
    }
  }
  function apply() {
    if (!ctx) return;
    const v = muted ? 0 : musicVol;
    out.gain.setTargetAtTime(v * 0.9, ctx.currentTime, 0.3);
    if (v > 0 && !timer) { if (ctx.state === 'suspended') ctx.resume(); next = ctx.currentTime + 0.1; timer = setInterval(schedule, 120); }
    if (v === 0 && timer) { clearInterval(timer); timer = null; }
  }
  function start() {
    if (ctx) return apply();
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
    apply();
  }
  function setEra(e) { style = STYLES[Math.max(0, Math.min(STYLES.length - 1, e))]; SPB = 60 / style.bpm / 2; CHORDS = style.chords; }
  return { start, apply, setEra };
})();
export const setMusicEra = (e) => music.setEra(e);
