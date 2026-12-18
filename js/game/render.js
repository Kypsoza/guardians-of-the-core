// Rendu PixiJS (WebGL) de la carte isométrique. Le sol est une île plate et continue
// dessinée en vectoriel (herbe, rivière, routes, parcelles) ; les gisements, forêts,
// bâtiments, véhicules et convoyeurs sont des sprites (assets/v2) triés en profondeur.

import { MAP_N, BUILDINGS, DEPOSITS, STAGES, VEHICLES, RES } from './data.js';
import * as G from './sim.js';

const PIXI = window.PIXI;
export const TW = 128;
export const TH = 68;
const N = MAP_N;
/** Centre de la case (c, r) en coordonnées monde. */
const iso = (c, r) => ({ x: (c - r) * (TW / 2), y: (c + r) * (TH / 2) });

const FILES = ['t_foret', 't_verrou',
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

const COL = {
  grass: 0x7fc957, grass2: 0x79c252, earth: 0x9a6a3c, earth2: 0x7c5230,
  water: 0x4fb7e0, water2: 0x7fd0ee, road: 0x5b6472, roadEdge: 0x8b93a1, dash: 0xffd24a,
  lot: 0xdfe3e8, lotEdge: 0xf4c430, plot: 0xd9c9a3, fog: 0xe8eef6,
};

export async function createRenderer(host, assets) {
  const app = new PIXI.Application();
  await app.init({ resizeTo: host, backgroundAlpha: 0, antialias: true, autoDensity: true, resolution: Math.min(2, window.devicePixelRatio || 1) });
  host.appendChild(app.canvas);
  const { textures: T, manifest: M } = assets;

  const world = new PIXI.Container();
  const ground = new PIXI.Graphics();
  const lotsG = new PIXI.Graphics();
  const marks = new PIXI.Graphics();
  const objects = new PIXI.Container(); objects.sortableChildren = true;
  const fx = new PIXI.Graphics();
  const bubbles = new PIXI.Container();
  world.addChild(ground, lotsG, marks, objects, fx, bubbles);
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

  // Losange couvrant w×h cases à partir de (c, r), avec un retrait optionnel.
  function quad(g, c, r, w = 1, h = 1, inset = 0) {
    const a = iso(c - 0.5 + inset, r - 0.5 + inset); const b = iso(c + w - 0.5 - inset, r - 0.5 + inset);
    const d = iso(c + w - 0.5 - inset, r + h - 0.5 - inset); const e = iso(c - 0.5 + inset, r + h - 0.5 - inset);
    return g.poly([a.x, a.y, b.x, b.y, d.x, d.y, e.x, e.y]);
  }

  // --- Sol ---------------------------------------------------------------------------------
  let groundKey = '';
  function buildGround(S) {
    const key = S.tiles.map((t) => t.t[0]).join('') + S.zones.join('');
    if (key === groundKey) return;
    groundKey = key;
    const g = ground; g.clear();
    // Tranche de terre de l'île
    const A1 = iso(N - 0.5, -0.5); const A2 = iso(N - 0.5, N - 0.5); const A3 = iso(-0.5, N - 0.5);
    const depth = 40;
    g.poly([A3.x, A3.y, A2.x, A2.y, A2.x, A2.y + depth, A3.x, A3.y + depth]).fill(COL.earth);
    g.poly([A2.x, A2.y, A1.x, A1.y, A1.x, A1.y + depth, A2.x, A2.y + depth]).fill(COL.earth2);
    quad(g, 0, 0, N, N).fill(COL.grass);
    for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) if ((c + r) % 2) quad(g, c, r).fill(COL.grass2);
    for (let r = 0; r < N; r += 1) {
      for (let c = 0; c < N; c += 1) {
        const t = S.tiles[r * N + c];
        if (t.t === 'eau') { quad(g, c, r).fill(COL.water); quad(g, c, r, 1, 1, 0.3).fill({ color: COL.water2, alpha: 0.35 }); }
        if (t.t === 'route') quad(g, c, r).fill(COL.road);
      }
    }
    // Marquage des routes : axe en pointillés vers chaque voisin relié
    const road = (c, r) => S.tiles[r * N + c]?.t === 'route' && c >= 0 && r >= 0 && c < N && r < N;
    for (let r = 0; r < N; r += 1) {
      for (let c = 0; c < N; c += 1) {
        if (!road(c, r)) continue;
        const p = iso(c, r);
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (!road(c + dc, r + dr)) {
            // bordure de trottoir
            const a = iso(c + dc * 0.5 + (dr ? -0.5 : 0), r + dr * 0.5 + (dc ? -0.5 : 0));
            const b = iso(c + dc * 0.5 + (dr ? 0.5 : 0), r + dr * 0.5 + (dc ? 0.5 : 0));
            g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 4, color: COL.roadEdge });
            continue;
          }
          const q = iso(c + dc * 0.5, r + dr * 0.5);
          g.moveTo(p.x + (q.x - p.x) * 0.25, p.y + (q.y - p.y) * 0.25).lineTo(p.x + (q.x - p.x) * 0.75, p.y + (q.y - p.y) * 0.75).stroke({ width: 3, color: COL.dash });
        }
      }
    }
    // Brume sur les zones fermées
    for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) if (!S.zones[S.tiles[r * N + c].zone]) quad(g, c, r).fill({ color: COL.fog, alpha: 0.5 });
  }

  // --- Objets ------------------------------------------------------------------------------
  const pool = new Map();
  const used = new Set();
  function get(key, make, layer = objects) {
    used.add(key);
    let o = pool.get(key);
    if (!o) { o = make(); pool.set(key, o); layer.addChild(o); }
    return o;
  }
  function sweep() {
    for (const [k, o] of pool) if (!used.has(k)) { o.destroy({ children: true }); pool.delete(k); }
    used.clear();
  }

  const label = (text, size = 22) => new PIXI.Text({ text, style: { fontFamily: 'Baloo 2, sans-serif', fontWeight: '800', fontSize: size, fill: 0xffffff, stroke: { color: 0x10203d, width: 5 } } });

  function tileObjects(S) {
    for (let i = 0; i < S.tiles.length; i += 1) {
      const t = S.tiles[i];
      const c = i % N; const r = Math.floor(i / N);
      let name = null;
      if (t.t === 'foret') name = 't_foret';
      else if (t.dep && t.dep !== 'eau' && !G.buildingAt(S, c, r)) name = DEPOSITS[t.dep].sprite;
      if (!name) continue;
      const s = get(`t${i}:${name}`, () => isoSprite(name, c, r));
      s.zIndex = c + r - 0.1;
      s.tint = S.zones[t.zone] ? 0xffffff : 0xb8c2d6;
    }
    // Un panneau « à acheter » par zone fermée
    for (let z = 1; z <= 4; z += 1) {
      if (S.zones[z]) continue;
      const pos = [[9, 1], [18, 9], [10, 18], [1, 10]][z - 1];
      const s = get(`lock${z}`, () => isoSprite('t_verrou', pos[0], pos[1]));
      s.zIndex = pos[0] + pos[1] + 0.2;
    }
  }

  function buildingSprite(S, b) {
    const d = BUILDINGS[b.type];
    const key = `b${b.id}`;
    if (b.type === 'tokamak' && S.stage === 0) {
      // Terrain vide : le tokamak se construit à partir de zéro.
      const o = get(`${key}:plot`, () => {
        const c = new PIXI.Container();
        const g = new PIXI.Graphics();
        quad(g, b.c, b.r, 3, 3, 0.05).fill(COL.plot); quad(g, b.c, b.r, 3, 3, 0.2).stroke({ width: 5, color: 0xffffff, alpha: 0.9 });
        c.addChild(g);
        const t = label('Terrain du tokamak', 44); t.anchor.set(0.5); t.scale.set(0.5);
        const p = iso(b.c + 1, b.r + 1); t.position.set(p.x, p.y); c.addChild(t);
        return c;
      });
      o.zIndex = -1;
      return;
    }
    let name = d.sprite;
    if (b.type === 'tokamak') name = STAGES[Math.min(S.stage, 4) - 1].sprite;
    const o = get(key, () => {
      const c = new PIXI.Container();
      c.addChild(isoSprite(name, b.c, b.r, d.size));
      const lv = label(''); lv.anchor.set(0.5); lv.scale.set(0.5); c.addChild(lv);
      const warn = new PIXI.Sprite(); warn.anchor.set(0.5); warn.scale.set(0.3); c.addChild(warn);
      const noroad = label('Pas de route', 20); noroad.anchor.set(0.5); noroad.scale.set(0.5); noroad.style.fill = 0xffd24a; c.addChild(noroad);
      const work = new PIXI.Container(); const wbg = new PIXI.Graphics(); const wfill = new PIXI.Graphics(); const wtxt = label('', 22);
      wtxt.anchor.set(0.5); wtxt.scale.set(0.5); wtxt.position.set(0, -14); work.addChild(wbg, wfill, wtxt); c.addChild(work);
      return c;
    });
    const [spr, lv, warn, noroad, work] = o.children;
    if (spr.texture !== T[name]) spr.texture = T[name];
    o.zIndex = b.c + b.r + d.size - 1;
    const top = iso(b.c + (d.size - 1) / 2, b.r + (d.size - 1) / 2);
    const head = top.y - spr.height * (M[name]?.ay ?? 0.6);
    const showLvl = d.kind === 'collector' || d.kind === 'factory' || d.kind === 'power';
    lv.text = showLvl ? `Nv ${b.lvl}` : '';
    lv.position.set(top.x, top.y + TH * 0.2 * d.size);
    // Chantier en cours : barre de progression et compte à rebours au-dessus du bâtiment
    spr.alpha = b.busy?.kind === 'build' ? 0.5 : 1;
    work.visible = !!b.busy;
    if (b.busy) {
      const [wbg, wfill, wtxt] = work.children;
      const w = 64 * Math.max(1, d.size * 0.8); const k = Math.max(0, Math.min(1, 1 - b.busy.left / b.busy.total));
      wbg.clear().roundRect(-w / 2 - 3, -3, w + 6, 14, 7).fill(0x12264a);
      wfill.clear().roundRect(-w / 2, 0, w * k, 8, 4).fill(b.busy.kind === 'build' ? 0xffb63b : 0x3fbf5a);
      wtxt.text = `${b.busy.kind === 'build' ? 'Chantier' : `Nv ${b.lvl + 1}`} · ${Math.ceil(b.busy.left)} s`;
      work.position.set(top.x, head - 8);
    }
    const isolated = (d.kind === 'collector' || d.kind === 'factory') && !G.hasAccess(S, b);
    noroad.visible = isolated && !b.busy;
    noroad.position.set(top.x, head + 4);
    let missing = null;
    if (!isolated && d.kind === 'factory' && b.prog === 0) missing = Object.keys(d.recipe.in).find((k) => (b.inb[k] || 0) < d.recipe.in[k]);
    warn.visible = !!missing;
    if (missing) {
      warn.texture = T[`i_${RES[missing].icon}`];
      warn.position.set(top.x, head + 6 + Math.sin(performance.now() / 300) * 4);
      warn.alpha = 0.85;
    }
  }

  function beltDirs(path, i, a, b) {
    const cur = path[i];
    const toward = (p) => {
      const dc = Math.sign(p[0] - cur[0]); const dr = Math.sign(p[1] - cur[1]);
      return dc ? (dc > 0 ? 'c+' : 'c-') : (dr > 0 ? 'r+' : 'r-');
    };
    const nearest = (bld) => [Math.max(bld.c, Math.min(cur[0], bld.c + G.sizeOf(bld) - 1)), Math.max(bld.r, Math.min(cur[1], bld.r + G.sizeOf(bld) - 1))];
    return [toward(i > 0 ? path[i - 1] : nearest(a)), toward(i < path.length - 1 ? path[i + 1] : nearest(b))];
  }

  function beltSprites(S, rt) {
    const a = G.byId(S, rt.from); const b = G.byId(S, rt.to);
    const tex = `b${rt.tier}`;
    rt.path.forEach(([c, r], i) => {
      const o = get(`belt${rt.id}:${i}:${rt.tier}`, () => {
        const cont = new PIXI.Container();
        const p = iso(c, r);
        const [d1, d2] = beltDirs(rt.path, i, a, b);
        const ay = M[tex].ay;
        const add = (texture, ax, flip) => {
          const s = new PIXI.Sprite(texture); s.anchor.set(ax, ay); s.scale.set(flip ? -0.5 : 0.5, 0.5); s.position.set(p.x, p.y); cont.addChild(s);
        };
        if (d1[0] === d2[0]) add(T[tex], 0.5, d1[0] === 'r');
        else {
          for (const d of [d1, d2]) {
            if (d === 'c-') add(halves[tex].left, 1, false);
            if (d === 'c+') add(halves[tex].right, 0, false);
            if (d === 'r-') add(halves[tex].left, 1, true);
            if (d === 'r+') add(halves[tex].right, 0, true);
          }
        }
        return cont;
      });
      o.zIndex = c + r - 0.4;
    });
    const pts = [G.center(a), ...rt.path.map(([c, r]) => ({ c, r })), G.center(b)];
    rt.items.forEach((pos, k) => {
      const s = get(`item${rt.id}:${k}`, () => { const sp = new PIXI.Sprite(T[`i_${RES[rt.res].icon}`]); sp.anchor.set(0.5, 0.8); sp.scale.set(0.22); return sp; });
      const f = Math.max(0, Math.min(pts.length - 1.001, pos));
      const i0 = Math.floor(f); const t = f - i0;
      const c = pts[i0].c + (pts[i0 + 1].c - pts[i0].c) * t; const r = pts[i0].r + (pts[i0 + 1].r - pts[i0].r) * t;
      const p = iso(c, r); s.position.set(p.x, p.y - 10); s.zIndex = c + r + 0.2;
    });
  }

  function vehicleSprites(S, rt) {
    const a = G.byId(S, rt.from); const b = G.byId(S, rt.to);
    if (!rt.path) return;
    const v = VEHICLES[rt.tier - 1];
    const d = G.routeDistance(S, rt);
    const travel = d / (v.speed * (S.incident?.vehicleSpeed ?? 1));
    // Trajet : de la case de route devant la source, le long des routes, jusqu'à la destination.
    const pts = rt.path.map(([c, r]) => ({ c, r }));
    const segs = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i += 1) { segs.push(total); total += 1; }
    rt.vehicles.forEach((veh, i) => {
      const s = get(`veh${rt.id}:${i}:${rt.tier}`, () => { const sp = new PIXI.Sprite(T[`v_${v.sprite}_face`]); sp.anchor.set(0.5, 0.78); return sp; });
      let f = 0; let forward = true;
      if (veh.phase === 'go') f = Math.min(1, veh.t / travel);
      else if (veh.phase === 'unload') f = 1;
      else if (veh.phase === 'back') { f = 1 - Math.min(1, veh.t / travel); forward = false; }
      s.visible = veh.phase !== 'load' || i === 0;
      let c = pts[0].c; let r = pts[0].r; let dir = 'c+';
      if (total > 0) {
        const k = Math.min(total - 1e-6, f * total);
        const j = Math.floor(k); const t = k - j;
        const p0 = pts[j]; const p1 = pts[j + 1];
        const dc = p1.c - p0.c; const dr = p1.r - p0.r;
        const sgn = forward ? 1 : -1;
        // voie de droite : décalage perpendiculaire au sens de marche
        const lane = 0.17;
        c = p0.c + dc * t + (dr * sgn) * -lane; r = p0.r + dr * t + (dc * sgn) * lane;
        const mc = dc * sgn; const mr = dr * sgn;
        dir = mc > 0 ? 'c+' : mc < 0 ? 'c-' : mr > 0 ? 'r+' : 'r-';
      }
      const face = dir === 'c+' || dir === 'r+';
      s.texture = T[`v_${v.sprite}_${face ? 'face' : 'dos'}`];
      const flip = dir === 'r+' || dir === 'c-';
      s.scale.set(flip ? -0.3 : 0.3, 0.3);
      const p = iso(c, r); s.position.set(p.x, p.y);
      s.zIndex = c + r + 0.5;
    });
  }

  // --- Parcelles et bulles « + Parcelle » ------------------------------------------------------------
  let lotsKey = '';
  function drawLots(S, ui) {
    const list = G.lots(S);
    const key = list.map((l) => `${l.c},${l.r}`).join(';');
    if (key !== lotsKey) {
      lotsKey = key;
      lotsG.clear();
      for (const l of list) { quad(lotsG, l.c, l.r, 2, 2, 0.06).fill(COL.lot); quad(lotsG, l.c, l.r, 2, 2, 0.06).stroke({ width: 4, color: COL.lotEdge }); }
    }
    const show = !ui.mode;
    list.forEach((l, i) => {
      const o = get(`lot${l.c},${l.r}`, () => {
        const c = new PIXI.Container();
        const bg = new PIXI.Graphics(); bg.roundRect(-58, -40, 116, 34, 17).fill(0xffffff); bg.roundRect(-58, -36, 116, 34, 17).fill({ color: 0x17284a, alpha: 0.18 });
        bg.roundRect(-58, -40, 116, 34, 17).fill(0xffffff);
        const t = new PIXI.Text({ text: '+ Parcelle', style: { fontFamily: 'Baloo 2, sans-serif', fontWeight: '800', fontSize: 20, fill: 0x17284a } });
        t.anchor.set(0.5); t.position.set(0, -23);
        c.addChild(bg, t);
        return c;
      }, bubbles);
      const p = iso(l.c + 0.5, l.r + 0.5);
      o.position.set(p.x, p.y);
      o.scale.set(Math.max(0.7, Math.min(1.4, 0.6 / cam.zoom)));
      o.visible = show;
    });
  }

  // --- Marqueurs ---------------------------------------------------------------------------------
  function diamond(g, c, r, size, color, alpha, line) {
    quad(g, c, r, size, size);
    if (line) g.stroke({ width: 4, color, alpha }); else g.fill({ color, alpha });
  }

  function drawMarks(S, ui) {
    marks.clear(); fx.clear();
    if (ui.mode === 'road') {
      // Indique discrètement où une route peut prolonger le réseau
      for (let r = 0; r < N; r += 1) {
        for (let c = 0; c < N; c += 1) {
          if (ui.roadErase) { if (G.isRoad(S, c, r)) quad(marks, c, r, 1, 1, 0.2).stroke({ width: 3, color: 0xef5a3c, alpha: 0.9 }); continue; }
          if (G.roadError(S, c, r)) continue;
          if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => G.isRoad(S, c + dc, r + dr))) continue;
          const p = iso(c, r); marks.circle(p.x, p.y, 7).fill({ color: 0xffffff, alpha: 0.9 });
        }
      }
    }
    if (ui.mode === 'route') {
      for (const b of S.buildings) if (b.id !== ui.routeFrom && G.acceptsRes(S, b, ui.routeRes)) diamond(fx, b.c, b.r, G.sizeOf(b), 0x3ec6e0, 0.9, true);
    }
    if (ui.selected) {
      const b = G.byId(S, ui.selected);
      if (b) diamond(fx, b.c, b.r, G.sizeOf(b), 0xffb347, 0.95, true);
    }
    if (ui.lot) diamond(fx, ui.lot.c, ui.lot.r, 2, 0xffb347, 0.95, true);
    else if (ui.tile) diamond(fx, ui.tile.c, ui.tile.r, 1, 0xffb347, 0.95, true);
  }

  // --- Caméra ----------------------------------------------------------------------------------
  const cam = { x: 0, y: 0, zoom: 1 };
  function fit() {
    const w = app.screen.width; const h = app.screen.height;
    cam.zoom = w < 600 ? Math.max(0.45, Math.min(0.75, w / (TW * 5.5)))
      : Math.max(0.4, Math.min(1.1, Math.min(w / (TW * 10), (h - 160) / (TH * 10))));
    const p = iso(10, 10);
    cam.x = w / 2 - p.x * cam.zoom; cam.y = h * 0.5 - p.y * cam.zoom;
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

  function sync(S, ui) {
    buildGround(S);
    tileObjects(S);
    for (const b of S.buildings) buildingSprite(S, b);
    for (const rt of S.routes) {
      if (!G.byId(S, rt.from) || !G.byId(S, rt.to)) continue;
      if (rt.mode === 'belt') beltSprites(S, rt); else vehicleSprites(S, rt);
    }
    drawLots(S, ui);
    sweep();
    drawMarks(S, ui);
    world.position.set(cam.x, cam.y); world.scale.set(cam.zoom);
  }

  return { app, sync, fit, pan, zoomAt, screenToTile, tileToScreen, centerOn, resetGround: () => { groundKey = ''; lotsKey = ''; } };
}
