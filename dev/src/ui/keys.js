// Clavier et souris : un raccourci pour chaque geste courant. Au doigt, rien de tout cela n'apparaît.
import { t } from '../core/i18n.js';

/** Un vrai clavier et une vraie souris : c'est le pointeur principal qui décide, pas la taille de l'écran. */
export const desk = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const TABS = ['build', 'manage', 'research', 'site'];
/** Touches affichées dans les Paramètres : [touches, texte]. */
export const KEYS = [['1 2 3 4', 'k_tabs'], ['R', 'k_road'], ['M', 'k_world'], ['C', 'k_layers'], ['F', 'k_find'], ['+ −', 'k_zoom'], ['← ↑ → ↓', 'k_pan'], ['Q E', 'k_turn'], ['Espace', 'k_pause'], ['Maj ← ↑ → ↓', 'k_nudge'], ['+', 'k_plus'], ['Entrée', 'k_ok'], ['T', 'k_flip'], ['Ctrl Z', 'k_undo'], ['Échap', 'k_esc']];
export const keyList = () => `<h3>${t('k_t')}</h3><ul class="rows keys">${KEYS.map(([k, x]) => `<li><span>${t(x)}</span><b>${k.split(' ').map((q) => `<kbd>${{ Maj: t('k_shift'), Espace: t('k_space'), Entrée: t('k_enter'), Échap: t('k_escape') }[q] || q}</kbd>`).join(' ')}</b></li>`).join('')}</ul>`;

/** `g` : état lu à chaque touche. { S, ui, view, act, modal(), playing(), back() } */
export function listenKeys(g) {
  document.addEventListener('keydown', (e) => {
    if (/TEXTAREA|INPUT|SELECT/.test(e.target.tagName) || !g.S() || g.playing()) return; const { ui, act } = g; const view = g.view(); const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'Escape') { (g.escape || g.back)(); return; } if (g.modal()) return; if (g.custom?.(e)) return; const go = (...a) => { e.preventDefault(); act(...a); };
    if ((e.ctrlKey || e.metaKey) && k === 'z') { go('undo'); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'Enter') { if (e.target.matches('tr[data-a]')) go(e.target.dataset.a, e.target.dataset.v); else if (ui.siting && !e.target.closest('button')) go('siteok'); else if (ui.place && !e.target.closest('button')) go('place'); else if (ui.road && !e.target.closest('button')) go(ui.road.pick ? 'roadok' : 'endroad'); return; }
    if (e.code === 'Space') { if (e.target === document.body) go('speed', g.speed() ? 0 : 1); return; }
    const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (n) { if (!ui.place && !ui.road) go('tab', TABS[n[1] - 1]); return; }
    const pan = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (pan) { e.preventDefault(); if (ui.siting) { act('sitemove', pan[0], pan[1]); return; } if (ui.place && e.shiftKey) { act('ghostmove', pan[0], pan[1]); return; } view?.slide(pan[0], pan[1]); return; }
    if (k === 'r') { if (ui.road) go('endroad'); else if (!ui.place) go('roads'); } else if (k === 'm') { if (!ui.place && !ui.road) go('world'); } else if (k === 'c') { if (!ui.place && !ui.road) go('layers'); } else if (k === 'f' || k === '/') { if (!ui.place && !ui.road) go('find'); } else if (k === 't') { if (ui.place) go('turnplace'); } else if (k === '+' || k === '=') { if (k === '+' && ui.place && view?.plus.length) go('nextspot'); else view?.zoom(0.85); } else if (k === '-') view?.zoom(1.18); else if (k === 'q' || k === 'a') view?.turn(-1); else if (k === 'e') view?.turn(1);
  });
  // Le clic droit annule la pose ou le tracé, ou ferme le panneau, comme Échap.
  // Un clic droit bref seulement : en glissant, le bouton droit déplace la vue.
  let right = null;
  document.addEventListener('contextmenu', (e) => { if (desk() && e.target.closest('#stage, #pcsel')) e.preventDefault(); });
  document.addEventListener('pointerdown', (e) => { right = desk() && e.button === 2 && e.target.closest('#stage') ? [e.clientX, e.clientY] : null; }, true);
  document.addEventListener('pointerup', (e) => { if (e.button !== 2 || !right) return; const moved = Math.hypot(e.clientX - right[0], e.clientY - right[1]); right = null; if (moved < 8 && !g.playing() && !g.modal() && !g.backOne?.()) g.back(); }, true);
}
