// Interface PC : la mini-carte, en bas à gauche, orientée comme la vue, avec son cadrage, ITER et le choix de la destination.
import { N } from '../../core/data.js';
import { terrain, siteOf, footprint, wideOf, tallOf, key } from '../../core/world.js';
import { shelf } from '../../core/nav.js';

const T = 2; const HALF = (N * T) / 2; const PX = 4; // T : côté d'une case dans la scène ; PX : pixels de la case dans l'image de fond
const GROUND = { herbe: '#8fb94a', eau: '#3fb4cf', foret: '#3f8f45', champ: '#d8b23c', roc: '#a9a295', pierre: '#d9d2bf', fer: '#b9633f', sable: '#e8cf7a', cuivre: '#4aa890', charbon: '#454a55' };
const KIND = { rues: '#e0814f', production: '#f2cf52', reseaux: '#5fb4ef', services: '#b98ad8', logistique: '#c9a074', sciences: '#8fa0ef', culture: '#f08fb0', pays: '#f2cf52' };

export function createMap(canvas, g) {
  const base = document.createElement('canvas'); base.width = base.height = N * PX; const bx = base.getContext('2d');
  let drawn = ''; let M = null; // M : des coordonnées du monde vers la mini-carte
  function paint(S) {
    const sig = `${S.seed}|${S.roads.length}|${S.buildings.length}|${S.land || ''}|${siteOf(S).c},${siteOf(S).r}|${S.buildings.reduce((n, b) => n + b.c * 7 + b.r, 0)}`;
    if (sig === drawn) return; drawn = sig;
    const t = terrain(S.seed);
    for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { bx.fillStyle = GROUND[t[key(c, r)]] || GROUND.herbe; bx.fillRect(c * PX, r * PX, PX, PX); }
    bx.fillStyle = '#4c5a72'; for (const k of S.roads) bx.fillRect((k % N) * PX, Math.floor(k / N) * PX, PX, PX);
    for (const b of S.buildings) { bx.fillStyle = KIND[shelf(b.type)?.cat] || '#d8d8d8'; for (const [c, r] of footprint(b.c, b.r, wideOf(b), tallOf(b))) bx.fillRect(c * PX, r * PX, PX, PX); }
  }
  /** Ce qu'il faut montrer : la ville et son chantier, avec un peu d'air autour. */
  function frame(S, view, w, h) {
    const box = view.gl.domElement.getBoundingClientRect(); const cx = box.left + box.width / 2; const cy = box.top + box.height / 2;
    const at = (x, y) => view.ground(x, y); const o = at(cx, cy);
    const unit = (p) => { const d = [p[0] - o[0], p[1] - o[1]]; const n = Math.hypot(...d) || 1; return [d[0] / n, d[1] / n]; };
    const right = unit(at(cx + 80, cy)); const down = unit(at(cx, cy + 80));
    // La profondeur est écrasée par la perspective : on prend la perpendiculaire à la droite de l'écran, du côté du bas.
    const perp = [-right[1], right[0]]; const sign = perp[0] * down[0] + perp[1] * down[1] < 0 ? -1 : 1; const dn = [perp[0] * sign, perp[1] * sign];
    const s = siteOf(S); const pts = [[(s.c + 4) * T - HALF, (s.r + 4) * T - HALF]];
    for (const b of S.buildings) pts.push([b.c * T - HALF, b.r * T - HALF]);
    const u = pts.map((p) => p[0] * right[0] + p[1] * right[1]); const v = pts.map((p) => p[0] * dn[0] + p[1] * dn[1]);
    const lo = [Math.min(...u), Math.min(...v)]; const hi = [Math.max(...u), Math.max(...v)];
    const k = Math.min(w / Math.max(60, hi[0] - lo[0] + 24), h / Math.max(40, hi[1] - lo[1] + 24));
    const mu = (lo[0] + hi[0]) / 2; const mv = (lo[1] + hi[1]) / 2;
    return { right, dn, k, mu, mv, w, h, box };
  }
  const to = ([x, z]) => [M.w / 2 + (x * M.right[0] + z * M.right[1] - M.mu) * M.k, M.h / 2 + (x * M.dn[0] + z * M.dn[1] - M.mv) * M.k];
  const from = (px, py) => { const u = (px - M.w / 2) / M.k + M.mu; const v = (py - M.h / 2) / M.k + M.mv; return [u * M.right[0] + v * M.dn[0], u * M.right[1] + v * M.dn[1]]; };

  function draw() {
    const S = g.S(); const view = g.view(); if (!S || !view?.ground || !canvas.offsetWidth) return;
    const w = canvas.clientWidth; const h = canvas.clientHeight; const dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    paint(S); M = frame(S, view, w, h); const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#6f9a3e'; c.fillRect(0, 0, w, h);
    // L'image de fond est en cases : on la pose dans le plan de la carte.
    const o = to([-HALF, -HALF]); const ex = to([-HALF + T / PX, -HALF]); const ez = to([-HALF, -HALF + T / PX]);
    c.save(); c.transform(ex[0] - o[0], ex[1] - o[1], ez[0] - o[0], ez[1] - o[1], o[0], o[1]); c.imageSmoothingEnabled = false; c.drawImage(base, 0, 0); c.restore();
    const b = M.box; const corners = [[b.left, b.top], [b.right, b.top], [b.right, b.bottom], [b.left, b.bottom]].map(([x, y]) => to(view.ground(x, y)));
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); corners.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke();
    if (!S.land) { const s = siteOf(S); const [x, y] = to([(s.c + 4) * T - HALF, (s.r + 4) * T - HALF]); c.fillStyle = '#ffb61b'; c.strokeStyle = '#2c1c00'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#2c1c00'; c.font = '900 9px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('I', x, y + 0.5); }
  }
  // Un clic ou un glissé y mène la caméra, sans rien construire.
  const go = (e) => { if (!M) return; const r = canvas.getBoundingClientRect(); const z = r.width / canvas.clientWidth || 1; const [x, y] = from((e.clientX - r.left) / z, (e.clientY - r.top) / z); const view = g.view(); view.look(x, y, view.cam.td); };
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); canvas.setPointerCapture(e.pointerId); go(e); });
  canvas.addEventListener('pointermove', (e) => { if (e.buttons & 1 && canvas.hasPointerCapture(e.pointerId)) go(e); });
  setInterval(() => { if (!document.hidden) draw(); }, 200);
  return { draw };
}
