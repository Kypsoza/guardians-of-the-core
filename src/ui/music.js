// Musique originale jouée en direct (WebAudio), reprise du jeu précédent. L'ambiance suit l'avancée du chantier.
const STYLES = [
  { bpm: 78, lead: 'triangle', chords: [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 53, 59]] },
  { bpm: 84, lead: 'sine', chords: [[50, 57, 60, 65], [46, 53, 58, 62], [43, 50, 55, 58], [45, 52, 57, 61]] },
  { bpm: 72, lead: 'triangle', chords: [[52, 59, 62, 66], [48, 55, 59, 64], [50, 57, 60, 64], [47, 54, 57, 62]] },
  { bpm: 88, lead: 'triangle', chords: [[48, 55, 60, 64], [52, 59, 64, 67], [45, 52, 57, 60], [41, 48, 53, 57]] },
];
const PENTA = [0, 2, 4, 7, 9]; let ctx = null; let out = null; let timer = 0; let next = 0; let step = 0; let style = STYLES[0]; let on = false; let level = 0.4;
function note(m, t, dur, type, vol, attack, release, cutoff) {
  const o = ctx.createOscillator(); const g = ctx.createGain(); const f = ctx.createBiquadFilter(); o.type = type; o.frequency.value = 440 * 2 ** ((m - 69) / 12); f.type = 'lowpass'; f.frequency.value = cutoff;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + release + 0.05);
}
function schedule() {
  if (next < ctx.currentTime) next = ctx.currentTime + 0.05; const spb = 30 / style.bpm;
  while (next < ctx.currentTime + 0.5) {
    const bar = Math.floor(step / 8) % 16; const chord = style.chords[Math.floor(bar / 2) % 4]; const beat = step % 8;
    if (step % 16 === 0) chord.forEach((m, i) => note(m + 12, next, spb * 14, 'triangle', 0.028, 0.9, 1.2, 900 + i * 120));
    if (beat === 0 || beat === 5) note(chord[0] - 12, next, spb * 2.5, 'sine', 0.12, 0.01, 0.3, 2200);
    if (bar >= 4 && Math.random() < (beat % 2 ? 0.35 : 0.6)) note(72 + (((chord[0] % 12) + PENTA[Math.floor(Math.random() * 5)]) % 12), next, spb * 0.6, style.lead, 0.045, 0.005, 0.5, 3200);
    next += spb; step += 1;
  }
}
function apply() {
  if (!ctx) return; const go = on && !document.hidden; clearInterval(timer); timer = 0;
  if (go) { ctx.resume(); timer = setInterval(schedule, 120); } else ctx.suspend();
}
export const music = {
  /** À appeler depuis un geste du joueur : le navigateur interdit le son avant. */
  start(enabled) { on = enabled; if (!ctx && on) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { ctx = new AC(); } catch { return; } out = ctx.createGain(); out.gain.value = level; const c = ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination); } apply(); },
  /** Volume de 0 à 100 ; à zéro, plus rien n'est calculé. */
  volume(v) { level = (v / 70) * 0.4; if (out) out.gain.setTargetAtTime(level, ctx.currentTime, 0.05); this.start(v > 0); },
  era(i) { style = STYLES[Math.max(0, Math.min(STYLES.length - 1, i))]; },
};
document.addEventListener('visibilitychange', apply);
