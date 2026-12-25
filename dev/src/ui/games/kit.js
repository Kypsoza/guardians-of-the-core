// Outils de dessin partagés par les mini-jeux. Chaque jeu dessine dans un repère de `W` sur `H`.
import { ic } from '../icons.js';

export const C = { navy: '#12284a', navy2: '#1c3a66', paper: '#f1f6fa', amber: '#ffb61b', teal: '#2aa58c', red: '#e8543f', blue: '#3b8fe0', green: '#6cc24a', grey: '#b7c4d4', steel: '#8fa3bd', sand: '#f3dba6', grass: '#a9d98b', sky: '#bfe6f5', violet: '#9b6fd4' };
export const TEAMS = [C.red, C.blue, C.amber, C.green]; // chaque couleur a aussi son dessin, pour qui les distingue mal
const MARKS = ['round', 'square', 'tri', 'star'];
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)); export const lerp = (a, b, k) => a + (b - a) * k; export const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
export function box(g, x, y, w, h, r, fill, line = '', lw = 3) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } }
export function disc(g, x, y, r, fill, line = '', lw = 3) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } }
export function shape(g, pts, fill, line = '', lw = 3) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); } }
export function text(g, s, x, y, size = 18, fill = C.navy, align = 'center') { g.font = `900 ${size}px Nunito, system-ui, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(s, x, y); }
/** Signe d'une équipe : rond, carré, triangle ou étoile. */
export function mark(g, i, x, y, r, fill = '#fff') {
  const k = MARKS[i]; if (k === 'round') return disc(g, x, y, r * 0.85, fill); if (k === 'square') return box(g, x - r * 0.75, y - r * 0.75, r * 1.5, r * 1.5, r * 0.2, fill); if (k === 'tri') return shape(g, [[x, y - r], [x + r, y + r * 0.75], [x - r, y + r * 0.75]], fill);
  return shape(g, Array.from({ length: 10 }, (_, n) => { const a = -Math.PI / 2 + (n * Math.PI) / 5; const q = n % 2 ? r * 0.48 : r * 1.05; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), fill);
}
const pics = {};
/** Icône du jeu, dessinée au centre du point donné. */
export function pic(g, k, x, y, s) { const p = (pics[k] ||= Object.assign(new Image(), { src: `data:image/svg+xml,${encodeURIComponent(ic(k).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" color="#12284a"'))}` })); if (p.complete && p.naturalWidth) g.drawImage(p, x - s / 2, y - s / 2, s, s); }
export function shuffle(l, rand) { const a = [...l]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** Étincelles : une réussite se voit tout de suite. */
export function sparks() {
  const l = []; return {
    burst(x, y, fill, n = 10) { for (let i = 0; i < n; i += 1) { const a = Math.random() * 7; const v = 40 + Math.random() * 130; l.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0.5 + Math.random() * 0.3, fill }); } if (l.length > 90) l.splice(0, l.length - 90); },
    tick(dt) { for (let i = l.length - 1; i >= 0; i -= 1) { const p = l[i]; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 240 * dt; if (p.t <= 0) l.splice(i, 1); } },
    draw(g) { for (const p of l) disc(g, p.x, p.y, 2 + p.t * 5, p.fill); },
  };
}
