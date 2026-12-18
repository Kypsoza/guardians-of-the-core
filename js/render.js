// Rendu Canvas isométrique 2.5D : fond spatial, dalles, emplacements, bâtiments (sprites
// générés avec Gemini, détourés dans assets/sprites/), lueur du Noyau selon l'Instabilité,
// particules « aurore » et flash de collapse en « supernova douce ».

import { SLOTS, ringOf } from './state.js';
import { BUILDINGS } from './data.js';

export const TW = 128; // largeur d'une case isométrique (px monde)
export const TH = 64;
const SLAB = 0.1; // épaisseur du socle des sprites, en fraction de leur largeur
const FLOOR_RANGE = 4; // dalles décoratives jusqu'à l'anneau 4

const SPRITES = ['noyau', 'anneaux', 'refroidissement', 'labo', 'silo', 'habitat', 'serre',
  'memorial', 'atelier', 'ruine', 'sol', 'emplacement'];

export function loadImages(onProgress) {
  const names = [...SPRITES, 'fond'];
  let loaded = 0;
  const images = {};
  return Promise.all(names.map((n) => new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = () => { loaded += 1; onProgress?.(loaded / names.length); resolve(); };
    img.src = n === 'fond' ? 'assets/sprites/fond.jpg' : `assets/sprites/${n}.png`;
    images[n] = img;
  }))).then(() => images);
}

const iso = (c, r) => ({ x: (c - r) * (TW / 2), y: (c + r) * (TH / 2) });

export function createRenderer(canvas, images) {
  const ctx = canvas.getContext('2d');
  const cam = { zoom: 1, x: 0, y: 0 }; // x,y : décalage écran (px CSS)
  let W = 0; let H = 0; let dpr = 1;
  const particles = Array.from({ length: 46 }, () => newParticle());

  function newParticle() {
    return { a: Math.random() * Math.PI * 2, rad: 30 + Math.random() * 90, h: Math.random() * 120,
      v: 0.2 + Math.random() * 0.6, life: Math.random(), hue: Math.random() < 0.6 ? 190 : 35 };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    fit();
  }

  function fit() {
    const span = 4.8 * TW; // anneaux 1 et 2, bords de l'anneau 2 tolérés
    cam.zoom = Math.max(0.35, Math.min(1.4, Math.min(W / span, (H - 230) / (span / 2 + 100))));
    cam.x = 0; cam.y = 20;
  }

  const origin = () => ({ x: W / 2 + cam.x, y: H / 2 + cam.y - TH * 0.5 * cam.zoom });
  const toScreen = (c, r) => { const p = iso(c, r); const o = origin(); return { x: o.x + p.x * cam.zoom, y: o.y + p.y * cam.zoom }; };

  function screenToTile(sx, sy) {
    const o = origin();
    const x = (sx - o.x) / cam.zoom; const y = (sy - o.y) / cam.zoom;
    const c = (x / (TW / 2) + y / (TH / 2)) / 2;
    const r = (y / (TH / 2) - x / (TW / 2)) / 2;
    return { c: Math.round(c), r: Math.round(r) };
  }

  function sprite(name, cx, cy, tiles = 1, alpha = 1) {
    const img = images[name];
    if (!img?.width) return;
    const w = TW * tiles * 1.02 * cam.zoom;
    const h = (img.height / img.width) * w;
    const bottom = cy + (TH * tiles * cam.zoom) / 2 + w * SLAB;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, cx - w / 2, bottom - h, w, h);
    ctx.globalAlpha = 1;
  }

  function diamond(cx, cy, tiles, stroke, fill) {
    const hw = (TW * tiles * cam.zoom) / 2; const hh = (TH * tiles * cam.zoom) / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - hh); ctx.lineTo(cx + hw, cy); ctx.lineTo(cx, cy + hh); ctx.lineTo(cx - hw, cy);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
  }

  function bar(cx, cy, ratio, color) {
    const w = 54 * cam.zoom; const h = 7;
    ctx.fillStyle = 'rgba(5,12,30,.85)'; ctx.fillRect(cx - w / 2 - 2, cy - 2, w + 4, h + 4);
    ctx.fillStyle = color; ctx.fillRect(cx - w / 2, cy, w * ratio, h);
  }

  function draw(s, ui, now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const instab = s.resources.instabilite / 100;
    const shake = instab > 0.85 && s.phase === 'play' ? (instab - 0.85) * 18 : 0;
    ctx.save();
    if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    // Fond spatial (cover + léger parallaxe)
    const bg = images.fond;
    if (bg?.width) {
      const k = Math.max(W / bg.width, H / bg.height) * 1.08;
      ctx.drawImage(bg, (W - bg.width * k) / 2 + cam.x * 0.05, (H - bg.height * k) / 2 + cam.y * 0.05, bg.width * k, bg.height * k);
    } else { ctx.fillStyle = '#0a1430'; ctx.fillRect(0, 0, W, H); }

    // Dalles, emplacements et bâtiments, triés par profondeur
    const items = [];
    for (let c = -FLOOR_RANGE; c <= FLOOR_RANGE + 1; c += 1) {
      for (let r = -FLOOR_RANGE; r <= FLOOR_RANGE + 1; r += 1) {
        const ring = ringOf(c, r);
        if (ring === 0 || ring > FLOOR_RANGE) continue;
        if (Math.abs(c - 0.5) + Math.abs(r - 0.5) > FLOOR_RANGE + 2.5) continue;
        items.push({ depth: c + r - 0.5, floor: true, c, r, ring });
      }
    }
    for (const b of s.buildings) {
      items.push({ depth: b.type === 'noyau' ? 1 : b.c + b.r, b });
    }
    items.sort((a, b) => a.depth - b.depth || (a.floor ? -1 : 1));

    for (const it of items) {
      if (it.floor) {
        const { x, y } = toScreen(it.c, it.r);
        const isSlotTile = SLOTS.some((sl) => sl.c === it.c && sl.r === it.r);
        const open = isSlotTile && (it.ring === 1 || (it.ring === 2 && s.ring2));
        const fade = it.ring >= 3 ? 0.55 - (it.ring - 3) * 0.2 : it.ring === 2 && !s.ring2 ? 0.6 : 1;
        sprite(open ? 'emplacement' : 'sol', x, y, 1, fade);
        if (open && ui.placing && !s.buildings.some((b) => b.c === it.c && b.r === it.r)) {
          diamond(x, y, 1, `rgba(62,198,224,${0.5 + 0.4 * Math.sin(now / 250)})`);
        }
        continue;
      }
      const b = it.b;
      if (b.type === 'noyau') { drawCore(s, now, instab); continue; }
      const { x, y } = toScreen(b.c, b.r);
      if (b.ruin) { sprite('ruine', x, y, 1, 0.95); continue; }
      const building = b.progress < 1;
      sprite(BUILDINGS[b.type].sprite, x, y, 1, building ? 0.45 + 0.3 * b.progress : 1);
      if (building) bar(x, y - TH * 1.3 * cam.zoom, b.progress, '#ffb347');
      else if (b.eff < 1) bar(x, y - TH * 1.3 * cam.zoom, b.eff, '#3ec6e0');
    }

    if (ui.selected) {
      const sel = ui.selected;
      const isCore = sel.c >= 0 && sel.c <= 1 && sel.r >= 0 && sel.r <= 1;
      const p = isCore ? toScreen(0.5, 0.5) : toScreen(sel.c, sel.r);
      diamond(p.x, p.y, isCore ? 2 : 1, '#ffb347');
    }

    ctx.restore();

    // Vignette d'alerte quand l'Instabilité dépasse 60 %
    if (instab > 0.6 && s.phase === 'play') {
      const a = (instab - 0.6) * 1.2 * (0.7 + 0.3 * Math.sin(now / 200));
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, 'rgba(255,90,40,0)'); g.addColorStop(1, `rgba(255,90,40,${a})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }

    // Collapse en supernova douce : flash blanc/doré qui s'estompe
    if (ui.flash > 0) {
      const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H));
      g.addColorStop(0, `rgba(255,255,255,${ui.flash})`);
      g.addColorStop(0.5, `rgba(255,214,130,${ui.flash * 0.9})`);
      g.addColorStop(1, `rgba(255,170,60,${ui.flash * 0.6})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }

  function drawCore(s, now, instab) {
    const { x, y } = toScreen(0.5, 0.5);
    sprite('noyau', x, y, 2);
    const cy = y - TH * 0.45 * cam.zoom;
    const pulseSpeed = 500 - instab * 380;
    const pulse = 0.5 + 0.5 * Math.sin(now / pulseSpeed);
    const rad = (34 + pulse * 10 + instab * 20) * cam.zoom;
    const hot = s.gen.overclock || instab > 0.7;
    const g = ctx.createRadialGradient(x, cy, 0, x, cy, rad * 2.2);
    g.addColorStop(0, hot ? 'rgba(255,240,200,.9)' : 'rgba(255,220,150,.75)');
    g.addColorStop(0.35, `rgba(255,${Math.round(180 - instab * 110)},70,${0.35 + instab * 0.3})`);
    g.addColorStop(1, 'rgba(62,198,224,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, cy, rad * 2.2, rad * 1.3, 0, 0, Math.PI * 2); ctx.fill();
    // Particules « aurore boréale »
    const speed = 1 + instab * 2 + (s.gen.overclock ? 1.5 : 0);
    for (const p of particles) {
      p.life += 0.004 * p.v * speed; p.a += 0.01 * p.v * speed; p.h += 0.5 * p.v * speed;
      if (p.life > 1 || p.h > 160) Object.assign(p, newParticle(), { life: 0, h: 0 });
      const px = x + Math.cos(p.a) * p.rad * cam.zoom;
      const py = cy + Math.sin(p.a) * p.rad * 0.5 * cam.zoom - p.h * cam.zoom * 0.6;
      const alpha = Math.sin(p.life * Math.PI) * 0.7;
      const hue = instab > 0.6 ? 25 : p.hue;
      ctx.fillStyle = `hsla(${hue},100%,65%,${alpha})`;
      ctx.beginPath(); ctx.arc(px, py, (2 + p.v * 3) * cam.zoom, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function pan(dx, dy) { cam.x += dx; cam.y += dy; }
  function zoomAt(factor, sx, sy) {
    const z = Math.max(0.3, Math.min(2.2, cam.zoom * factor));
    const k = z / cam.zoom;
    const o = { x: W / 2 + cam.x, y: H / 2 + cam.y };
    cam.x += (sx - o.x) * (1 - k); cam.y += (sy - o.y) * (1 - k);
    cam.zoom = z;
  }
  const tileScreen = (c, r) => toScreen(c, r);

  return { resize, draw, screenToTile, pan, zoomAt, fit, tileScreen, zoom: () => cam.zoom };
}
