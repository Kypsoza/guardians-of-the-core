// Rendu PixiJS (WebGL) de la carte isométrique : sol, gisements, bâtiments, convoyeurs,
// véhicules et objets en transit. Les sprites viennent de assets/v2 (préparés à partir
// des images ChatGPT), avec un ancrage calculé sur le losange de chaque image.

import { MAP_N, BUILDINGS, DEPOSITS, STAGES, VEHICLES, RES } from './data.js';
import * as G from './sim.js';

const PIXI = window.PIXI;
export const TW = 128;
export const TH = 68;
const N = MAP_N;
const iso = (c, r) => ({ x: (c - r) * (TW / 2), y: (c + r) * (TH / 2) });

const FILES = ['t_herbe', 't_beton', 't_route_droite', 't_route_croisement', 't_eau', 't_foret', 't_verrou',
  'g_fer', 'g_cuivre', 'g_niobium', 'g_tungstene', 'g_sable', 'g_lithium',
  'c_mine', 'c_carriere', 'c_pompe', 'c_lithium', 'c_solaire',
  'u_acierie', 'u_fonderie', 'u_trefilerie', 'u_bobinage', 'u_beton', 'u_tungstene', 'u_deuterium', 'u_tritium', 'u_entrepot', 'u_bureau',
  'k_1_fosse', 'k_2_cryostat', 'k_3_bobines', 'k_4_complet',
  'v_chariot_face', 'v_chariot_dos', 'v_camionnette_face', 'v_camionnette_dos', 'v_camion_face', 'v_camion_dos',
  'b1', 'b2', 'b3',
  ...['fer', 'cuivre', 'niobium', 'tungstene', 'sable', 'eau', 'lithium', 'acier', 'lingot', 'fil', 'beton', 'deuterium', 'tritium', 'bobine', 'credits', 'energie'].map((n) => `i_${n}`)];

export async function loadAssets(onProgress) {
  const manifest = await fetch('assets/v2/manifest.json').then((r) => r.json());
  const urls = Object.fromEntries(FILES.map((f) => [f, `assets/v2/${f}.webp`]));
  const tex = await PIXI.Assets.load(Object.values(urls), onProgress);
  const textures = Object.fromEntries(FILES.map((f) => [f, tex[urls[f]]]));
  return { manifest, textures };
}

export async function createRenderer(host, assets) {
  const app = new PIXI.Application();
  await app.init({ resizeTo: host, backgroundAlpha: 0, antialias: true, autoDensity: true, resolution: Math.min(2, window.devicePixelRatio || 1) });
  host.appendChild(app.canvas);
  const { textures: T, manifest: M } = assets;

  const world = new PIXI.Container();
  const ground = new PIXI.Container();
  const marks = new PIXI.Graphics();
  const objects = new PIXI.Container(); objects.sortableChildren = true;
  const fx = new PIXI.Graphics();
  world.addChild(ground, marks, objects, fx);
  app.stage.addChild(world);

  // Demi-textures de convoyeur pour les virages
  const halves = {};
  for (const b of ['b1', 'b2', 'b3']) {
    const t = T[b]; const w = t.frame.width; const h = t.frame.height;
    halves[b] = {
      left: new PIXI.Texture({ source: t.source, frame: new PIXI.Rectangle(t.frame.x, t.frame.y, w / 2, h) }),
      right: new PIXI.Texture({ source: t.source, frame: new PIXI.Rectangle(t.frame.x + w / 2, t.frame.y, w / 2, h) }),
    };
  }

  function isoSprite(name, c, r, tiles = 1) {
    const s = new PIXI.Sprite(T[name]);
    const m = M[name] || { ax: 0.5, ay: 0.6 };
    s.anchor.set(m.ax, m.ay);
    s.scale.set(0.5);
    const p = iso(c + (tiles - 1) / 2, r + (tiles - 1) / 2);
    s.position.set(p.x, p.y);
    return s;
  }

  // --- Sol -------------------------------------------------------------------------------
  let groundKey = '';
  function buildGround(S) {
    const key = S.tiles.map((t) => t.t[0] + (t.dep || '')).join('') + S.zones.join('');
    if (key === groundKey) return;
    groundKey = key;
    ground.removeChildren().forEach((c) => c.destroy());
    const zoneCenter = {};
    for (let r = 0; r < N; r += 1) {
      for (let c = 0; c < N; c += 1) {
        const t = S.tiles[r * N + c];
        let name = 't_herbe';
        if (t.t === 'eau') name = 't_eau';
        else if (t.t === 'foret') name = 't_foret';
        else if (t.t === 'route_c' || t.t === 'route_r') name = 't_route_droite';
        else if (t.t === 'route_x') name = 't_route_croisement';
        else if (t.dep && DEPOSITS[t.dep]) name = DEPOSITS[t.dep].sprite;
        const s = isoSprite(name, c, r);
        if (t.t === 'route_r') s.scale.x = -0.5;
        if (!S.zones[t.zone]) { s.tint = 0x8a93a8; (zoneCenter[t.zone] ||= []).push([c, r]); }
        s.zIndex = c + r;
        ground.addChild(s);
      }
    }
    ground.sortableChildren = true;
    // Un panneau de chantier par zone fermée
    for (const [z, cells] of Object.entries(zoneCenter)) {
      const mid = cells[Math.floor(cells.length / 2)];
      const s = isoSprite('t_verrou', mid[0], mid[1]);
      s.zIndex = mid[0] + mid[1] + 0.1; s.label = `lock${z}`;
      ground.addChild(s);
    }
  }

  // --- Objets ------------------------------------------------------------------------------
  const pool = new Map(); // clé -> display object
  const used = new Set();
  function get(key, make) {
    used.add(key);
    let o = pool.get(key);
    if (!o) { o = make(); pool.set(key, o); objects.addChild(o); }
    return o;
  }
  function sweep() {
    for (const [k, o] of pool) if (!used.has(k)) { o.destroy({ children: true }); pool.delete(k); }
    used.clear();
  }

  const label = (text) => new PIXI.Text({ text, style: { fontFamily: 'Baloo 2, sans-serif', fontWeight: '800', fontSize: 22, fill: 0xffffff, stroke: { color: 0x10203d, width: 5 } } });

  function buildingSprite(S, b) {
    const d = BUILDINGS[b.type];
    let name = d.sprite;
    if (b.type === 'tokamak') name = STAGES[Math.min(S.stage, 3)].sprite;
    const key = `b${b.id}`;
    const o = get(key, () => {
      const c = new PIXI.Container();
      c.addChild(isoSprite(name, b.c, b.r, d.size));
      const lv = label(''); lv.anchor.set(0.5); lv.scale.set(0.5); c.addChild(lv);
      const warn = new PIXI.Sprite(); warn.anchor.set(0.5); warn.scale.set(0.3); c.addChild(warn);
      return c;
    });
    const [spr, lv, warn] = o.children;
    if (spr.texture !== T[name]) spr.texture = T[name];
    o.zIndex = b.c + b.r + d.size - 1;
    const top = iso(b.c + (d.size - 1) / 2, b.r + (d.size - 1) / 2);
    const head = top.y - spr.height * (M[name]?.ay ?? 0.6);
    const showLvl = d.kind === 'collector' || d.kind === 'factory' || d.kind === 'power';
    lv.text = showLvl ? `Nv ${b.lvl}` : '';
    lv.position.set(top.x, top.y + TH * 0.2 * d.size);
    // Alerte : ressource manquante pour une usine, ou stock de sortie plein
    let missing = null;
    if (d.kind === 'factory' && b.prog === 0) missing = Object.keys(d.recipe.in).find((k) => (b.inb[k] || 0) < d.recipe.in[k]);
    warn.visible = !!missing;
    if (missing) {
      warn.texture = T[`i_${RES[missing].icon}`];
      warn.position.set(top.x, head + 6 + Math.sin(performance.now() / 300) * 4);
      warn.alpha = 0.85;
    }
    if (b.type === 'tokamak' && S.stage >= 4) spr.tint = 0xffffff;
  }

  function beltDirs(path, i, a, b) {
    const cur = path[i];
    const dirs = [];
    const toward = (p) => {
      if (!p) return null;
      const dc = Math.sign(p[0] - cur[0]); const dr = Math.sign(p[1] - cur[1]);
      return dc ? (dc > 0 ? 'c+' : 'c-') : (dr > 0 ? 'r+' : 'r-');
    };
    const nearest = (bld) => {
      const cc = Math.max(bld.c, Math.min(cur[0], bld.c + G.sizeOf(bld) - 1));
      const rr = Math.max(bld.r, Math.min(cur[1], bld.r + G.sizeOf(bld) - 1));
      return [cc, rr];
    };
    dirs.push(toward(i > 0 ? path[i - 1] : nearest(a)));
    dirs.push(toward(i < path.length - 1 ? path[i + 1] : nearest(b)));
    return dirs;
  }

  function beltSprites(S, rt) {
    const a = G.byId(S, rt.from); const b = G.byId(S, rt.to);
    const tex = `b${rt.tier}`;
    rt.path.forEach(([c, r], i) => {
      const key = `belt${rt.id}:${i}:${rt.tier}`;
      const o = get(key, () => {
        const cont = new PIXI.Container();
        const p = iso(c, r);
        const [d1, d2] = beltDirs(rt.path, i, a, b);
        const axis = (d) => d[0];
        const ay = M[tex].ay;
        const add = (texture, ax, flip) => {
          const s = new PIXI.Sprite(texture); s.anchor.set(ax, ay); s.scale.set(flip ? -0.5 : 0.5, 0.5); s.position.set(p.x, p.y); cont.addChild(s);
        };
        if (axis(d1) === axis(d2)) add(T[tex], 0.5, axis(d1) === 'r');
        else {
          for (const d of [d1, d2]) {
            if (d === 'c-') add(halves[tex].left, 1, false);
            if (d === 'c+') add(halves[tex].right, 0, false);
            if (d === 'r-') add(halves[tex].left, 1, true);
            if (d === 'r+') add(halves[tex].right, 0, true);
          }
        }
        cont.zIndex = c + r - 0.4;
        return cont;
      });
      return o;
    });
    // Objets en transit
    const pts = [G.center(a), ...rt.path.map(([c, r]) => ({ c, r })), G.center(b)];
    rt.items.forEach((pos, k) => {
      const key = `item${rt.id}:${k}`;
      const s = get(key, () => { const sp = new PIXI.Sprite(T[`i_${RES[rt.res].icon}`]); sp.anchor.set(0.5, 0.8); sp.scale.set(0.22); return sp; });
      const f = Math.max(0, Math.min(pts.length - 1.001, pos));
      const i0 = Math.floor(f); const t = f - i0;
      const c = pts[i0].c + (pts[i0 + 1].c - pts[i0].c) * t; const r = pts[i0].r + (pts[i0 + 1].r - pts[i0].r) * t;
      const p = iso(c, r); s.position.set(p.x, p.y - 10); s.zIndex = c + r + 0.2;
    });
  }

  function vehicleSprites(S, rt) {
    const a = G.byId(S, rt.from); const b = G.byId(S, rt.to);
    const v = VEHICLES[rt.tier - 1];
    const ca = G.center(a); const cb = G.center(b);
    const d = G.routeDistance(S, rt);
    const travel = d / (v.speed * (S.incident?.vehicleSpeed ?? 1));
    rt.vehicles.forEach((veh, i) => {
      const key = `veh${rt.id}:${i}:${rt.tier}`;
      const s = get(key, () => { const sp = new PIXI.Sprite(T[`v_${v.sprite}_face`]); sp.anchor.set(0.5, 0.78); return sp; });
      let f = 0; let forward = true;
      if (veh.phase === 'go') f = Math.min(1, veh.t / travel);
      else if (veh.phase === 'unload') f = 1;
      else if (veh.phase === 'back') { f = 1 - Math.min(1, veh.t / travel); forward = false; }
      // Trajet en L : d'abord le long de c, puis le long de r (décalé de 0,15 pour ne pas rouler au centre)
      const dc = cb.c - ca.c; const dr = cb.r - ca.r; const total = Math.abs(dc) + Math.abs(dr) || 1;
      const k = f * total; let c; let r; let dir;
      const lane = forward ? 0.18 : -0.18;
      if (k <= Math.abs(dc)) { c = ca.c + Math.sign(dc) * k; r = ca.r + lane; dir = (forward ? 1 : -1) * Math.sign(dc || 1) > 0 ? 'c+' : 'c-'; }
      else { c = cb.c + lane; r = ca.r + Math.sign(dr) * (k - Math.abs(dc)); dir = (forward ? 1 : -1) * Math.sign(dr || 1) > 0 ? 'r+' : 'r-'; }
      if (veh.phase === 'load') dir = 'c+';
      const face = dir === 'c+' || dir === 'r+';
      s.texture = T[`v_${v.sprite}_${face ? 'face' : 'dos'}`];
      const flip = dir === 'r+' || dir === 'c-';
      s.scale.set(flip ? -0.3 : 0.3, 0.3);
      const p = iso(c, r); s.position.set(p.x, p.y);
      s.zIndex = c + r + 0.5;
      s.visible = veh.phase !== 'load' || i === 0;
    });
  }

  // --- Marqueurs (placement, sélection) ---------------------------------------------------------
  function diamond(g, c, r, size, color, alpha, line) {
    const p = iso(c + (size - 1) / 2, r + (size - 1) / 2);
    const hw = (TW * size) / 2; const hh = (TH * size) / 2;
    g.poly([p.x, p.y - hh, p.x + hw, p.y, p.x, p.y + hh, p.x - hw, p.y]);
    if (line) g.stroke({ width: 4, color, alpha }); else g.fill({ color, alpha });
  }

  function drawMarks(S, ui, now) {
    marks.clear(); fx.clear();
    const pulse = 0.35 + 0.2 * Math.sin(now / 250);
    if (ui.mode === 'place') {
      const size = BUILDINGS[ui.placeType].size;
      for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) {
        if (!G.placeError(S, ui.placeType, c, r)) diamond(marks, c, r, size, 0x4ee06a, 0.25 + pulse * 0.6);
      }
    }
    if (ui.mode === 'route') {
      for (const b of S.buildings) if (b.id !== ui.routeFrom && G.acceptsRes(S, b, ui.routeRes)) diamond(fx, b.c, b.r, G.sizeOf(b), 0x3ec6e0, 0.9, true);
    }
    if (ui.selected) {
      const b = G.byId(S, ui.selected);
      if (b) diamond(fx, b.c, b.r, G.sizeOf(b), 0xffb347, 0.95, true);
    }
    if (ui.tile) diamond(fx, ui.tile.c, ui.tile.r, 1, 0xffb347, 0.95, true);
  }

  // --- Caméra ----------------------------------------------------------------------------------
  const cam = { x: 0, y: 0, zoom: 1 };
  function fit() {
    const w = app.screen.width; const h = app.screen.height;
    // Sur téléphone, on zoome sur le centre du site plutôt que de montrer toute la carte.
    cam.zoom = w < 600 ? Math.max(0.4, Math.min(0.7, w / (TW * 6.5)))
      : Math.max(0.35, Math.min(1.1, Math.min(w / (TW * 11), (h - 160) / (TH * 11))));
    const p = iso(10, 9.5);
    cam.x = w / 2 - p.x * cam.zoom; cam.y = h / 2 - p.y * cam.zoom + 20;
  }
  fit();
  function pan(dx, dy) { cam.x += dx; cam.y += dy; }
  function zoomAt(f, sx, sy) {
    const z = Math.max(0.3, Math.min(2.2, cam.zoom * f)); const k = z / cam.zoom;
    cam.x = sx - (sx - cam.x) * k; cam.y = sy - (sy - cam.y) * k; cam.zoom = z;
  }
  function screenToTile(sx, sy) {
    const x = (sx - cam.x) / cam.zoom; const y = (sy - cam.y) / cam.zoom;
    const c = (x / (TW / 2) + y / (TH / 2)) / 2; const r = (y / (TH / 2) - x / (TW / 2)) / 2;
    return { c: Math.round(c), r: Math.round(r) };
  }
  function centerOn(c, r) {
    const p = iso(c, r);
    cam.x = app.screen.width / 2 - p.x * cam.zoom; cam.y = app.screen.height * 0.42 - p.y * cam.zoom;
  }
  function tileToScreen(c, r) { const p = iso(c, r); return { x: cam.x + p.x * cam.zoom, y: cam.y + p.y * cam.zoom, zoom: cam.zoom }; }

  function sync(S, ui, now) {
    buildGround(S);
    for (const b of S.buildings) buildingSprite(S, b);
    for (const rt of S.routes) {
      if (!G.byId(S, rt.from) || !G.byId(S, rt.to)) continue;
      if (rt.mode === 'belt') beltSprites(S, rt); else vehicleSprites(S, rt);
    }
    sweep();
    drawMarks(S, ui, now);
    world.position.set(cam.x, cam.y); world.scale.set(cam.zoom);
  }

  return { app, sync, fit, pan, zoomAt, screenToTile, tileToScreen, centerOn, resetGround: () => { groundKey = ''; } };
}
