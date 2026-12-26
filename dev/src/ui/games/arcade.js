// Salle de jeux : ouvre un mini-jeu par-dessus la ville, tient le temps et rend un score de 0 à 100.
import { t } from '../../core/i18n.js';
import { ic } from '../icons.js';
import * as Hands from './hands.js';
import * as Heads from './heads.js';
import * as More from './more.js';
import { plasma } from './plasma.js';

const PLAY = { ...Hands, ...Heads, ...More, plasma }; const START = 3; // un court décompte, pour lire la consigne
export const starsOf = (n) => (n >= 0.88 ? 3 : n >= 0.65 ? 2 : n >= 0.35 ? 1 : 0);
/** `more` : réglages propres au jeu. `done(étoiles, score)` à la fin ; `quit()` si le joueur sort avant. */
export function openGame(id, { box, sound, done, quit, rand = Math.random, more = {} }) {
  const side = innerWidth > innerHeight * 1.15; const fit = (v, a, b) => Math.round(Math.max(a, Math.min(b, v))); const W = side ? fit((360 * innerWidth) / Math.max(1, innerHeight - 90), 540, 760) : 400; const H = side ? 360 : fit((400 * (innerHeight - 130)) / innerWidth, 480, 680); let over = false; let wait = START; let left; let raf = 0; let prev = performance.now();
  box.innerHTML = `<div class="ghead"><div><b>${t(`g_t_${id}`)}</b><p>${t(`g_h_${id}`)}</p></div><button type="button" class="round" aria-label="${t('gm_quit')}">${ic('close')}</button></div><div class="gtime"><u></u></div><canvas></canvas>`; box.hidden = false; const cv = box.querySelector('canvas'); const bar = box.querySelector('.gtime u'); const g = cv.getContext('2d'); let k = 1;
  const beep = (ok) => sound(ok === null ? 'click' : ok ? 'ok' : 'error'); const end = (n) => { if (over) return; over = true; const v = Math.max(0, Math.min(1, n)); setTimeout(() => { close(); done(starsOf(v), Math.round(v * 100)); }, 700); };
  const G = PLAY[id]({ W, H, rand, end, beep, ...more }); left = G.time;
  function size() { const head = box.querySelector('.ghead').offsetHeight + 34; const s = Math.min((innerWidth - 20) / W, (innerHeight - head - 16) / H, 1.7); cv.style.width = `${W * s}px`; cv.style.height = `${H * s}px`; k = Math.min(2, devicePixelRatio || 1) * s; cv.width = Math.round(W * k); cv.height = Math.round(H * k); } size(); addEventListener('resize', size);
  const at = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; }; const on = () => !over && wait <= 0;
  cv.onpointerdown = (e) => { e.preventDefault(); cv.setPointerCapture?.(e.pointerId); if (on()) G.down?.(...at(e)); }; cv.onpointermove = (e) => { if (on() && (e.buttons || e.pointerType === 'touch')) for (const q of e.getCoalescedEvents?.() || [e]) if (on()) G.move?.(...at(q)); }; cv.onpointerup = cv.onpointercancel = () => G.up?.();
  function close() { cancelAnimationFrame(raf); removeEventListener('resize', size); box.hidden = true; box.innerHTML = ''; } box.querySelector('button').onclick = () => { if (over) return; over = true; close(); quit(); };
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.max(0, Math.min(0.05, (now - prev) / 1000 || 0)); prev = now; if (wait > 0) wait -= dt; else if (!over) { G.tick(dt); left -= dt; if (left <= 0) end(G.late()); } bar.style.width = `${Math.max(0, (left / G.time) * 100)}%`; bar.classList.toggle('low', left < 8);
    g.setTransform(k, 0, 0, k, 0, 0); g.save(); g.globalAlpha = 1; G.draw(g); g.restore(); if (wait > 0) { g.fillStyle = '#12284a90'; g.fillRect(0, 0, W, H); g.font = '900 110px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(String(Math.ceil(wait)), W / 2, H / 2); }
  }
  raf = requestAnimationFrame(frame); return { game: G, close, W, H, skip() { wait = 0; } };
}
