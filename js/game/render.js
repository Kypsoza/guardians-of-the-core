// Rendu 3D (Three.js) v4.1, façon Roadside Empire : caméra en perspective douce, chaque bâtiment
// sur sa parcelle 2 × 2 (dalle béton + bordure blanche), contour blanc et rebond à la sélection,
// éléments ajoutés sur la parcelle aux paliers de niveau, étoiles et échafaudage aux améliorations,
// gains « +3 » qui montent. Modèles : Kenney City Kits, Factory, Car, Fantasy Town, KayKit (CC0),
// recolorés en couleurs vives par bâtiment.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP_N, ZONE, BUILDINGS, RES, SITES, TERRAIN, ZONES, ERAS, BONUSES } from './data.js';
import { TOWNS, TOWN_SIZE, ZONE_CENTER } from './world.js';
import * as G from './sim.js';

const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
export const TW = 128;
const N = MAP_N;
const T = 2;
const cell = (c, r) => [(c - N / 2 + 0.5) * T, (r - N / 2 + 0.5) * T];

// --- Modèles -----------------------------------------------------------------------------------------
const KITS = {
  ind: ['city-kit-industrial', '.glb'], com: ['city-kit-commercial', '.glb'], sub: ['city-kit-suburban', '.glb'],
  road: ['city-kit-roads', '.glb'], car: ['car-kit', '.glb'], fac: ['factory-kit', '.glb'], fan: ['fantasy-town-kit', '.glb'],
  res: ['kaykit-resource-bits', '.gltf'], nat: ['kaykit-forest-nature-pack', '.gltf'],
};
const USED = {
  ind: ['building-a', 'building-b', 'building-c', 'building-e', 'building-f', 'building-g', 'building-h', 'building-i', 'building-l',
    'building-m', 'building-n', 'building-p', 'building-q', 'building-r', 'building-s', 'building-t', 'chimney-large', 'chimney-medium',
    'chimney-small', 'detail-tank', 'detail-tank-large', 'shipping-container-a', 'shipping-container-b', 'shipping-container-c', 'water-tower',
    'windmill', 'solar-panel-landscape-group'],
  com: ['building-a', 'building-c', 'building-e', 'building-h', 'building-k', 'building-l', 'detail-parasol-a', 'detail-awning-wide'],
  sub: ['building-type-a', 'building-type-c', 'building-type-e', 'building-type-g', 'building-type-h', 'building-type-j', 'building-type-o', 'building-type-t',
    'fence-2x2', 'planter', 'tree-large', 'tree-small'],
  road: ['road-straight', 'road-bend', 'road-intersection', 'road-crossroad', 'road-end-round', 'construction-cone', 'construction-barrier', 'light-square', 'electricity-pole', 'road-crossing', 'road-driveway-single', 'road-sign-stop', 'light-curved', 'traffic-light'],
  car: ['tractor', 'tractor-shovel', 'truck', 'truck-flat', 'delivery', 'van', 'garbage-truck', 'sedan'],
  fac: ['box-large', 'box-long', 'hopper-high-round', 'hopper-high-square', 'machine', 'robot-arm-a', 'crane', 'pipe-large-long'],
  fan: ['stall-red', 'stall-green', 'cart-high', 'fountain-round', 'lantern', 'watermill', 'windmill', 'banner-red'],
  res: ['Wood_Log_Stack', 'Wood_Planks_Stack_Large', 'Stone_Bricks_Stack_Large', 'Stone_Chunks_Large', 'Iron_Bars_Stack_Large', 'Copper_Bars_Stack_Large',
    'Silver_Bars_Stack_Large', 'Iron_Nuggets', 'Copper_Nuggets', 'Gold_Nuggets', 'Silver_Nuggets', 'Fuel_A_Barrels', 'Fuel_B_Barrels', 'Fuel_C_Barrels',
    'Pallet_Wood_Covered_A', 'Parts_Pile_Large', 'Textiles_Stack_Large'],
  nat: ['Tree_1_A_Color1', 'Tree_3_A_Color1', 'Tree_4_A_Color1', 'Tree_4_B_Color1', 'Tree_Bare_1_A_Color1', 'Bush_1_A_Color1', 'Bush_3_A_Color1',
    'Rock_1_A_Color1', 'Rock_3_K_Color1', 'Rock_1_J_Color1', 'Rock_3_A_Color1'],
};
const MODELS = {};
for (const [kit, list] of Object.entries(USED)) for (const n of list) MODELS[`${kit}/${n}`] = [`assets/kenney/${KITS[kit][0]}/`, n, KITS[kit][1]];
export const MODEL_FILES = MODELS;

export async function loadAssets(onProgress) {
  const loader = new GLTFLoader();
  const names = Object.keys(MODELS);
  const models = {};
  let done = 0;
  await Promise.all(names.map(async (k) => {
    const [dir, n, ext] = MODELS[k];
    try { models[k] = (await loader.loadAsync(`${dir}${n}${ext}`)).scene; } catch (e) { console.warn('modèle manquant', k, e); models[k] = new THREE.Group(); }
    done += 1; onProgress?.(done / names.length);
  }));
  return { models };
}

const matCache = new Map();
function mat(color, opts = {}) {
  const key = `${color}|${JSON.stringify(opts)}`;
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...opts }));
  return matCache.get(key);
}
const geoCache = new Map();
function geo(key, make) { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); }
function mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
function at(o, x, y, z) { o.position.set(x, y, z); return o; }
function shadows(o) { o.traverse((k) => { if (k.isMesh) { k.castShadow = true; k.receiveShadow = true; } }); return o; }
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) / 4294967296; };
const ease = (t) => 1 - (1 - t) ** 3;

// --- Couleurs vives : on repeint les cases grises de la palette Kenney ------------------------------------
// body : murs sombres et toits plats ; trim : toits en pente et bordures ; roof : toits verts des maisons.
const SRC = { body: ['4f5260', '474a58', '515566'], trim: ['868ba1', '6d738a', '73768b', '6a7087'], roof: ['61cb8b', '3da679', '3da77a'] };
const PAL = {
  rouge: { body: 0xe94f3d, trim: 0xd23b2c }, bleu: { body: 0x3d8bfd, trim: 0x2f6fe0 }, jaune: { body: 0xffbf2e, trim: 0xf29e12 },
  vert: { body: 0x41b85a, trim: 0x2f9a47 }, orange: { body: 0xff8a2b, trim: 0xf06a16 }, turquoise: { body: 0x1fb5a8, trim: 0x16968b },
  violet: { body: 0x8a63d2, trim: 0x7048bf }, brun: { body: 0xb2693a, trim: 0x8f4f27 }, rose: { body: 0xf06aa8, trim: 0xd94d8d },
  grange: { body: 0xd94a3a, trim: 0xc23b2e }, moulin: { body: 0xf3e6cf, trim: 0xd8603a },
  tuile: { roof: 0xd8603a }, tuile2: { roof: 0xc94f37 }, ardoise: { roof: 0x5c6b8a }, ciel: { roof: 0x3d8bfd }, rougeT: { roof: 0xe94f3d },
};
const palTex = new Map();
function hexOf(d, i) { return ((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).padStart(6, '0'); }
function near(a, b) { const x = parseInt(a, 16); const y = parseInt(b, 16); return Math.abs((x >> 16) - (y >> 16)) + Math.abs(((x >> 8) & 255) - ((y >> 8) & 255)) + Math.abs((x & 255) - (y & 255)) < 18; }
function paletteTexture(src, palName) {
  const key = `${src.uuid}|${palName}`;
  if (palTex.has(key)) return palTex.get(key);
  const img = src.image; const w = img.width; const h = img.height;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
  const data = cx.getImageData(0, 0, w, h); const d = data.data;
  const pal = PAL[palName]; const cw = w / 16; const ch = h / 4;
  for (let gy = 0; gy < 4; gy += 1) for (let gx = 0; gx < 16; gx += 1) {
    const ci = (((gy * ch + ch / 2) | 0) * w + ((gx * cw + cw / 2) | 0)) * 4;
    const hx = hexOf(d, ci);
    const slot = Object.keys(SRC).find((k) => pal[k] != null && SRC[k].some((s) => near(s, hx)));
    if (!slot) continue;
    const col = pal[slot]; const cr = (col >> 16) & 255; const cg = (col >> 8) & 255; const cb = col & 255;
    const ref = (d[ci] + d[ci + 1] + d[ci + 2]) / 3 || 1;
    for (let y = gy * ch; y < (gy + 1) * ch; y += 1) for (let x = gx * cw; x < (gx + 1) * cw; x += 1) {
      const i = (y * w + x) * 4; const f = Math.min(1.25, (d[i] + d[i + 1] + d[i + 2]) / 3 / ref);
      d[i] = Math.min(255, cr * f); d[i + 1] = Math.min(255, cg * f); d[i + 2] = Math.min(255, cb * f);
    }
  }
  cx.putImageData(data, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.flipY = src.flipY; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = src.magFilter; t.minFilter = src.minFilter;
  palTex.set(key, t);
  return t;
}

export async function createRenderer(host, assets) {
  const { models } = assets;
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  gl.setClearColor(0x7fd3f7, 1);
  gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.08;
  gl.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(gl.domElement);
  const labels = document.createElement('div'); labels.className = 'labels3d';
  host.appendChild(labels);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x7fd3f7, 90, 190);
  const hemi = new THREE.HemisphereLight(0xeaf6ff, 0x7aa05a, 1.55); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  // Modèle Kenney mis à l'échelle : foot = plus grand côté au sol, en unités du monde.
  const fitCache = new Map();
  function model(name, foot, { tint = null, pal = null, rotY = 0, h = null } = {}) {
    const key = `${name}|${foot}|${tint}|${pal}|${rotY}|${h}`;
    if (!fitCache.has(key)) {
      const base = models[name] || new THREE.Group();
      const src = base.clone(true);
      src.rotation.y = rotY;
      const wrap = new THREE.Group(); wrap.add(src);
      const box = new THREE.Box3().setFromObject(wrap);
      const span = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) || 1;
      const s = h != null ? h / Math.max(0.01, box.max.y - box.min.y) : foot / span;
      src.scale.setScalar(s); src.position.set(-(box.max.x + box.min.x) / 2 * s, -box.min.y * s, -(box.max.z + box.min.z) / 2 * s);
      src.traverse((k) => {
        if (!k.isMesh) return;
        if (pal && k.material.map) { k.material = k.material.clone(); k.material.map = paletteTexture(k.material.map, pal); }
        if (tint != null) { k.material = k.material.clone(); k.material.color = new THREE.Color(tint); }
      });
      fitCache.set(key, wrap);
    }
    return shadows(fitCache.get(key).clone(true));
  }

  // --- Pièces en code (tokamak, fumée, grue, champ, bobines) --------------------------------------
  function smoke(dark = false, y = 3) {
    const g = new THREE.Group(); const puffs = [];
    for (let k = 0; k < 3; k += 1) { const p = new THREE.Mesh(geo('puff', () => new THREE.SphereGeometry(0.3, 12, 9)), new THREE.MeshStandardMaterial({ color: dark ? 0xa3a7ae : 0xffffff, transparent: true, opacity: 0.85, roughness: 1, depthWrite: false })); puffs.push(p); g.add(p); }
    g.userData.tick = (t) => puffs.forEach((p, k) => { const f = ((t / 2600) + k / 3) % 1; p.position.set(f * 0.6, y + f * 1.6, -f * 0.3); p.scale.setScalar(0.4 + f * 1.1); p.material.opacity = 0.85 * (1 - f); });
    return g;
  }
  function silo(color, roof = 0xe8443a) {
    const g = new THREE.Group();
    g.add(mesh(geo('silo', () => new THREE.CylinderGeometry(0.42, 0.42, 1.6, 18)), mat(color), 0, 0.8, 0));
    g.add(mesh(geo('siloTop', () => new THREE.ConeGeometry(0.46, 0.45, 18)), mat(roof), 0, 1.82, 0));
    return g;
  }
  function crane() {
    const g = new THREE.Group(); const y = mat(0xffc12e);
    g.add(mesh(geo('craneMast', () => new THREE.BoxGeometry(0.3, 6, 0.3)), y, 0, 3, 0));
    const top = new THREE.Group(); top.position.y = 6; g.add(top);
    top.add(mesh(geo('craneJib', () => new THREE.BoxGeometry(4.4, 0.25, 0.25)), y, 1.4, 0, 0));
    top.add(mesh(geo('craneCab', () => new THREE.BoxGeometry(0.5, 0.45, 0.5)), mat(0xffffff), 0, -0.3, 0));
    top.add(mesh(geo('craneLine', () => new THREE.BoxGeometry(0.04, 1.6, 0.04)), mat(0x333333), 3.2, -0.9, 0));
    top.add(mesh(geo('craneHook', () => new THREE.BoxGeometry(0.4, 0.3, 0.4)), mat(0xff7a2f), 3.2, -1.8, 0));
    g.userData.tick = (t) => { top.rotation.y = Math.sin(t / 4000) * 0.9; };
    return g;
  }
  function coil(color, r = 0.6, t = 0.14) { return mesh(geo(`coil${r}${t}`, () => new THREE.TorusGeometry(r, t, 12, 26)), mat(color, { roughness: 0.5 })); }
  function spin(o, axis = 'x', speed = 900) { o.userData.tick = (t) => { o.rotation[axis] = -t / speed; }; return o; }
  // Pavillon de pays : un mât avec le drapeau du pays, planté dans chaque village sur une centrale à l'étranger.
  const flagMats = new Map();
  function flagMat(color) { if (!flagMats.has(color)) flagMats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide })); return flagMats.get(color); }
  function flagPole(color) {
    const g = new THREE.Group();
    g.add(mesh(geo('flagPole', () => new THREE.CylinderGeometry(0.03, 0.03, 1.8, 8)), mat(0xd8d8d8, { roughness: 0.4 }), 0, 0.9, 0));
    const banner = new THREE.Mesh(geo('flagBanner', () => new THREE.PlaneGeometry(0.55, 0.38)), flagMat(color));
    banner.position.set(0.3, 1.5, 0); banner.rotation.y = 0.15;
    g.add(banner);
    return g;
  }
  function transformer() {
    const g = new THREE.Group();
    g.add(mesh(geo('trBox', () => new RoundedBoxGeometry(1, 0.9, 0.7, 3, 0.08)), mat(0x7a8a99), 0, 0.45, 0));
    for (let k = -1; k <= 1; k += 1) g.add(mesh(geo('trIso', () => new THREE.CylinderGeometry(0.07, 0.1, 0.5, 8)), mat(0xd8603a), k * 0.3, 1.1, 0));
    return g;
  }
  function pylon(h = 3) {
    const g = new THREE.Group(); const m = mat(0x6b7280);
    g.add(mesh(geo(`py${h}`, () => new THREE.CylinderGeometry(0.06, 0.2, h, 4)), m, 0, h / 2, 0));
    g.add(mesh(geo('pyArm', () => new THREE.BoxGeometry(1.2, 0.08, 0.08)), m, 0, h - 0.3, 0));
    return g;
  }
  function dome() {
    const g = new THREE.Group();
    g.add(mesh(geo('domeBase', () => new THREE.CylinderGeometry(1.6, 1.7, 1.2, 32)), mat(0xe6e9ee), 0, 0.6, 0));
    g.add(mesh(geo('dome', () => new THREE.SphereGeometry(1.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)), mat(0xf4f5f7), 0, 1.2, 0));
    g.add(mesh(geo('domeBand', () => new THREE.CylinderGeometry(1.72, 1.72, 0.25, 32)), mat(0xff7a2f), 0, 1.05, 0));
    return g;
  }
  function tokamak(step, demo = false) {
    const g = new THREE.Group();
    g.add(mesh(geo('tokPad', () => new RoundedBoxGeometry(5.6, 0.4, 5.6, 4, 0.15)), mat(0xd9dde3), 0, 0.2, 0));
    g.add(mesh(geo('tokPit', () => new THREE.CylinderGeometry(2.5, 2.6, 0.6, 40)), mat(0xbfc5cc), 0, 0.6, 0));
    if (step >= 1) {
      g.add(mesh(geo('tokBase', () => new THREE.CylinderGeometry(2.3, 2.5, 1, 40)), mat(0xf4f5f7), 0, 1.1, 0));
      g.add(mesh(geo('tokBand', () => new THREE.CylinderGeometry(2.52, 2.52, 0.35, 40)), mat(demo ? 0x3fa6e0 : 0xffa21f), 0, 0.95, 0));
    }
    if (step >= 2) {
      const torus = mesh(geo('tokTorus', () => new THREE.TorusGeometry(1.45, 0.62, 24, 48)), mat(0xb8c2cf, { metalness: 0.3, roughness: 0.4 }), 0, 2.2, 0);
      torus.rotation.x = Math.PI / 2; g.add(torus);
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        const k = coil(demo ? 0x3fa6e0 : 0xff7a2f, 0.85, 0.16); k.position.set(Math.cos(a) * 1.45, 2.2, Math.sin(a) * 1.45); k.rotation.y = -a; g.add(k);
      }
      g.add(mesh(geo('tokSol', () => new THREE.CylinderGeometry(0.45, 0.45, 2.4, 24)), mat(0x4a8cff), 0, 2.4, 0));
    }
    if (step >= 3) {
      const glow = new THREE.Mesh(geo('tokGlow', () => new THREE.TorusGeometry(1.45, 0.25, 16, 48)), new THREE.MeshBasicMaterial({ color: 0xff6ad5 }));
      glow.rotation.x = Math.PI / 2; glow.position.y = 2.2; g.add(glow);
      g.userData.tick = (t) => { const s = 1 + Math.sin(t / 300) * 0.08; glow.scale.set(s, s, 1); };
    }
    return g;
  }
  function box(w, h, d, color, x = 0, y = 0, z = 0, r = 0.08) { return mesh(geo(`bx${w}|${h}|${d}|${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r)), mat(color), x, y + h / 2, z); }
  function field() {
    const g = new THREE.Group(); g.add(box(1.5, 0.08, 3.1, 0x9a6a3a, 0, 0, 0, 0.02));
    for (let k = -1; k <= 1; k += 1) g.add(box(0.36, 0.34, 2.9, 0xf2c14e, k * 0.45, 0.05, 0, 0.14));
    return g;
  }
  function pile(color, s = 1) { const p = mesh(geo('pile', () => new THREE.ConeGeometry(0.9, 0.8, 12)), mat(color), 0, 0.4, 0); p.scale.setScalar(s); return p; }
  function fusionMini() { const t = tokamak(3); t.scale.setScalar(0.55); return t; }

  // --- Parcelles : dalle béton + bordure blanche --------------------------------------------------------
  function plot(size = 2, color = 0xd5d9df) {
    const g = new THREE.Group(); const L = size * T;
    const curb = mesh(geo(`curb${L}`, () => new RoundedBoxGeometry(L - 0.12, 0.22, L - 0.12, 3, 0.1)), mat(0xffffff, { roughness: 0.6 }), 0, 0.11, 0);
    const slab = mesh(geo(`slab${L}`, () => new RoundedBoxGeometry(L - 0.5, 0.2, L - 0.5, 2, 0.06)), mat(color, { roughness: 0.9 }), 0, 0.14, 0);
    curb.castShadow = false; slab.castShadow = false;
    g.add(curb, slab);
    return g;
  }
  const Y0 = 0.24; // hauteur du dessus de la dalle

  // Stock posé sur la parcelle (ajouts de niveau) : la ressource produite.
  const STACK = {
    bois: ['res/Wood_Log_Stack'], planches: ['res/Wood_Planks_Stack_Large'], pierre: ['res/Stone_Bricks_Stack_Large'], ble: ['res/Textiles_Stack_Large'],
    pain: ['res/Pallet_Wood_Covered_A'], sable: ['res/Stone_Chunks_Large', 0xf1c75b], beton: ['res/Stone_Bricks_Stack_Large', 0xe4e0d8], fer: ['res/Iron_Nuggets', 0xc0582e],
    charbon: ['res/Iron_Nuggets', 0x4a4c55], acier: ['res/Iron_Bars_Stack_Large'], outils: ['res/Parts_Pile_Large'], cuivre: ['res/Copper_Nuggets'],
    fil: ['res/Copper_Bars_Stack_Large'], uranium: ['res/Fuel_C_Barrels', 0xb7d916], combustible: ['res/Fuel_C_Barrels'], verre: ['res/Silver_Bars_Stack_Large', 0xbfe9ff],
    electronique: ['fac/box-large', 0x2f9e5b], niobium: ['res/Silver_Nuggets', 0x8a7ad8], supra: ['fac/box-long', 0x5ab0ff], bobine: ['res/Fuel_B_Barrels', 0xff7a2f],
    deuterium: ['res/Fuel_B_Barrels'], lithium: ['res/Silver_Nuggets'], tritium: ['res/Fuel_A_Barrels', 0xff6ad5],
    regolithe: ['res/Stone_Chunks_Large', 0x9b96a0], helium3: ['res/Fuel_A_Barrels', 0xc389ff],
    glace: ['res/Silver_Nuggets', 0xbfe9ff], methane: ['res/Fuel_A_Barrels', 0xff8a4a],
  };
  function stack(res, s = 0.95) { const st = STACK[res] || ['fac/box-large']; return model(st[0], s, { tint: st[1] ?? null }); }

  // Bâtiment sur sa parcelle. Le bâtiment principal est au fond à gauche ; le devant et la droite
  // accueillent les ajouts des paliers (niv 5, 10, 20).
  function buildingModel(S, b) {
    const tier = G.tierOf(b); const d = BUILDINGS[b.type];
    const g = new THREE.Group();
    const add = (o, x = 0, z = 0, y = Y0) => { o.position.set(x, y, z); g.add(o); return o; };
    const main = (name, foot, pal, x = -0.35, z = -0.35, opts = {}) => add(model(name, foot, { pal, ...opts }), x, z);
    const res = G.outRes(b) || Object.keys(d.use || {})[0] || 'bois';
    if (d.kind !== 'pylon') g.add(plot(G.sizeOf(b)));
    switch (b.type) {
      case 'entrepot':
        main('ind/building-q', 3.0, 'rouge', -0.2, -0.3);
        add(model('res/Pallet_Wood_Covered_A', 0.8), 1.3, 1.25); add(model('ind/shipping-container-a', 0.9, { rotY: Math.PI / 2 }), -1.1, 1.3);
        if (tier >= 1) add(model('ind/shipping-container-b', 0.9, { rotY: Math.PI / 2 }), 0.1, 1.35);
        if (tier >= 2) add(model('ind/shipping-container-c', 0.9), 1.35, -0.2);
        break;
      case 'port':
        add(model('ind/shipping-container-a', 1.0, { pal: 'bleu' }), -1.3, -1.2);
        add(model('ind/shipping-container-b', 1.0, { pal: 'rouge', rotY: Math.PI / 2 }), 1.2, -1.1);
        add(model('ind/shipping-container-c', 1.0, { pal: 'jaune' }), -1.2, 1.2);
        add(model('fac/crane', 2.6, { h: 2.6, rotY: -0.5 }), 0.9, 0.9);
        break;
      case 'comptoir':
        main('com/building-k', 2.4, 'jaune');
        add(model('com/detail-awning-wide', 0.9), 1.2, 1.2);
        add(model('res/Gold_Nuggets', 0.6), -1.1, 1.3);
        if (tier >= 1) add(model('res/Silver_Nuggets', 0.6), -0.4, 1.3);
        if (tier >= 2) add(model('fan/cart-high', 1.0, { rotY: Math.PI / 2 }), 1.3, -0.9);
        break;
      case 'labo':
        main('com/building-h', 2.4, 'turquoise');
        add(model('fac/robot-arm-a', 0.9), 1.2, 1.2);
        if (tier >= 1) add(model('ind/detail-tank', 0.7, { pal: 'bleu' }), -1.2, 1.2);
        if (tier >= 2) add(model('fac/machine', 1.0), -1.2, -0.9);
        break;
      case 'dome': {
        const dome = mesh(geo('domeShell', () => new THREE.SphereGeometry(1.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 1.9)), mat(0xeaf4ff, { roughness: 0.15, transparent: true, opacity: 0.55 }), 0, 0.05, 0);
        add(dome, 0, 0);
        add(model('ind/detail-tank', 0.8, { pal: 'bleu' }), 0.9, 0.9, Y0);
        add(model('road/light-square', 0.6), -1.1, 1.2);
        break;
      }
      case 'silo': {
        const bunker = mesh(geo('siloShell', () => new THREE.SphereGeometry(1.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 1.9)), mat(0x7d8088, { roughness: 0.85 }), 0, 0.05, 0);
        add(bunker, 0, 0);
        add(model('ind/detail-tank', 0.8, { tint: 0xd9d94a }), 1.1, 1.0);
        add(model('road/light-square', 0.6), -1.1, 1.2);
        break;
      }
      case 'extracteur':
        main('ind/building-h', 2.2, null, -0.3, -0.3, { tint: 0xc7c2cc });
        add(model('fac/robot-arm-a', 0.6, { h: 1.3 }), 1.2, -0.3);
        add(model('res/Stone_Chunks_Large', 0.8, { tint: 0x9b96a0 }), 1.2, 1.2);
        if (tier >= 1) add(model('res/Stone_Chunks_Large', 0.7, { tint: 0x9b96a0, rotY: 1.1 }), -1.1, 1.25);
        if (tier >= 2) add(model('car/tractor-shovel', 1.1, { rotY: Math.PI / 2 }), -0.1, 1.3);
        break;
      case 'raffinerie_helium':
        main('ind/building-o', 2.4, null, -0.3, -0.3, { tint: 0xd8c7ff });
        add(model('fac/machine', 0.9, { tint: 0xc389ff }), 1.2, 1.2);
        if (tier >= 1) add(model('fac/pipe-large-long', 0.9, { rotY: Math.PI / 2 }), -1.1, 1.3);
        if (tier >= 2) add(model('ind/chimney-small', 0.45, { tint: 0xd8c7ff }), -1.4, -0.3);
        break;
      case 'reforestation':
        add(model('nat/Tree_3_A_Color1', 1.3), -0.9, -0.9);
        add(model('nat/Tree_1_A_Color1', 1.1), 1.1, -0.6);
        add(model('nat/Tree_4_A_Color1', 1.1), -0.3, 1.1);
        if (tier >= 1) add(model('nat/Tree_4_B_Color1', 1.0), 1.2, 1.2);
        if (tier >= 2) add(model('nat/Bush_3_A_Color1', 0.8), -1.2, 0.4);
        if (tier >= 3) add(model('nat/Tree_3_A_Color1', 1.2, { rotY: 1.4 }), 0.3, -1.3);
        break;
      case 'filtre_air':
        main('ind/building-h', 2.2, null, -0.3, -0.3, { tint: 0xeaf6ea });
        add(model('fac/hopper-high-round', 0.9, { tint: 0x41b85a }), 1.2, 1.2);
        if (tier >= 1) add(model('ind/detail-tank', 0.8, { tint: 0xeaf6ea }), -1.1, 1.25);
        if (tier >= 2) add(model('fac/pipe-large-long', 0.8, { rotY: Math.PI / 2 }), 0.1, 1.3);
        break;
      case 'filtre_avance':
        main('ind/building-n', 2.6, null, -0.3, -0.3, { tint: 0xd6ead6 });
        add(model('fac/hopper-high-round', 1.1, { tint: 0x2f9a47 }), 1.2, 1.2);
        add(model('fac/hopper-high-round', 0.9, { tint: 0x41b85a }), -1.1, 1.2);
        if (tier >= 1) add(model('ind/solar-panel-landscape-group', 1.0), -1.2, -0.5);
        if (tier >= 2) add(model('fac/pipe-large-long', 1.0, { rotY: Math.PI / 2 }), 0.1, -1.3);
        break;
      case 'extracteur_glace':
        main('ind/building-h', 2.2, null, -0.3, -0.3, { tint: 0xd97a4e });
        add(model('fac/robot-arm-a', 0.6, { h: 1.3 }), 1.2, -0.3);
        add(model('res/Silver_Nuggets', 0.8, { tint: 0xbfe9ff }), 1.2, 1.2);
        if (tier >= 1) add(model('res/Silver_Nuggets', 0.7, { tint: 0xbfe9ff, rotY: 1.1 }), -1.1, 1.25);
        if (tier >= 2) add(model('car/tractor-shovel', 1.1, { rotY: Math.PI / 2 }), -0.1, 1.3);
        break;
      case 'usine_methane':
        main('ind/building-o', 2.4, null, -0.3, -0.3, { tint: 0xe0a06a });
        add(model('ind/detail-tank-large', 0.9, { tint: 0xff8a4a }), 1.2, 1.2);
        if (tier >= 1) add(model('fac/pipe-large-long', 0.9, { rotY: Math.PI / 2 }), -1.1, 1.3);
        if (tier >= 2) add(model('ind/chimney-small', 0.45, { tint: 0xe0a06a }), -1.4, -0.3);
        break;
      case 'scierie':
        main('ind/building-i', 2.3, 'brun');
        add(model('nat/Tree_4_A_Color1', 1.1), 1.3, -1.2);
        add(model('res/Wood_Log_Stack', 0.9), 1.2, 1.2);
        if (tier >= 1) add(model('res/Wood_Log_Stack', 0.85, { rotY: 1.2 }), -1.1, 1.25);
        if (tier >= 2) add(model('car/truck-flat', 1.1, { rotY: Math.PI / 2 }), 1.25, 0.1);
        if (tier >= 3) add(model('fac/robot-arm-a', 0.5, { h: 1.2 }), 0.2, 1.3);
        break;
      case 'carriere':
        add(model('nat/Rock_1_J_Color1', 2.3), -0.4, -0.45);
        add(model('res/Stone_Bricks_Stack_Large', 0.9), 1.2, 1.2);
        add(model('ind/building-p', 1.3, { pal: 'jaune' }), 1.15, -1.0);
        if (tier >= 1) add(model('res/Stone_Chunks_Large', 0.85), -1.1, 1.2);
        if (tier >= 2) add(model('car/tractor-shovel', 1.1, { rotY: -0.8 }), 0.2, 1.2);
        if (tier >= 3) add(model('fac/hopper-high-square', 0.9), 1.25, 0.15);
        break;
      case 'menuiserie':
        main('ind/building-h', 2.5, 'orange');
        add(model('res/Wood_Planks_Stack_Large', 0.9), 1.2, 1.2);
        if (tier >= 1) add(model('res/Wood_Log_Stack', 0.85), -1.1, 1.25);
        if (tier >= 2) add(model('ind/chimney-small', 0.45), 1.3, -1.2);
        if (tier >= 3) add(model('car/delivery', 1.2, { rotY: Math.PI / 2 }), 1.25, 0.05);
        break;
      case 'moulin': {
        main('ind/building-i', 2.0, 'moulin', -0.4, -0.5);
        const w = model('fan/watermill', 1.6, { rotY: Math.PI / 2 }); const pivot = new THREE.Group(); pivot.add(w); w.position.y = -0.8; pivot.position.y = 0.85;
        const hold = new THREE.Group(); hold.add(spin(pivot, 'z', 900));
        add(hold, 1.05, 0.7, Y0);
        if (tier >= 1) add(model('ind/windmill', 0.6, { h: 2.2 }), -1.25, 1.2);
        if (tier >= 2) add(transformer(), 1.25, -1.2);
        if (tier >= 3) add(model('ind/windmill', 0.6, { h: 2.4 }), 0.1, 1.3);
        break;
      }
      case 'ferme':
        add(field(), -0.85, 0);
        add(model('ind/building-i', 1.5, { pal: 'grange' }), 0.95, -0.9);
        add(silo(0xf3e6cf), 1.35, 0.35);
        if (tier >= 1) add(model('res/Textiles_Stack_Large', 0.8), 1.2, 1.3);
        if (tier >= 2) add(model('car/tractor', 1.0, { rotY: -0.5 }), 0.45, 1.3);
        if (tier >= 3) add(silo(0xf3e6cf, 0x3d8bfd), 0.5, 0.35);
        break;
      case 'boulangerie':
        main('com/building-e', 2.4, 'jaune');
        add(model('fan/stall-red', 0.9), 1.2, 1.2);
        add(model('ind/chimney-small', 0.4), 1.3, -1.2); add(smoke(false, 1.6), 1.3, -1.2);
        if (tier >= 1) add(model('com/detail-parasol-a', 0.6), -1.1, 1.3);
        if (tier >= 2) add(model('car/van', 1.1, { rotY: Math.PI / 2 }), 0.2, 1.3);
        if (tier >= 3) add(model('fan/stall-green', 0.9), 1.25, 0.05);
        break;
      case 'sabliere':
        add(pile(0xf1c75b, 1.25), -0.6, -0.4);
        add(model('fac/hopper-high-square', 1.0), 1.1, -1.0);
        add(model('car/tractor-shovel', 1.1, { rotY: -0.7 }), 1.0, 1.0);
        if (tier >= 1) add(pile(0xf1c75b, 0.7), -1.1, 1.2);
        if (tier >= 2) add(model('car/truck', 1.1, { rotY: Math.PI / 2 }), 0.05, 1.3);
        if (tier >= 3) add(model('fac/hopper-high-round', 0.9), 1.25, 0.05);
        break;
      case 'cimenterie':
        main('ind/building-c', 2.6, 'bleu');
        add(silo(0xd8d4cc, 0x3d8bfd), 1.3, -1.2);
        add(stack('beton'), 1.2, 1.2);
        if (tier >= 1) add(silo(0xd8d4cc, 0x3d8bfd), 1.3, 0.05);
        if (tier >= 2) add(model('car/garbage-truck', 1.2, { rotY: Math.PI / 2 }), -0.6, 1.3);
        if (tier >= 3) add(model('fac/hopper-high-round', 0.9), -1.3, 1.25);
        break;
      case 'mine_fer': case 'mine_charbon': case 'mine_cuivre': case 'mine_uranium': case 'mine_niobium': case 'mine_lithium': {
        const col = RES[res]?.color ?? 0x999999;
        add(model('nat/Rock_3_K_Color1', 1.9, { tint: 0xb9b3a8 }), -0.6, -0.6);
        add(model('ind/water-tower', 1.0, { h: 2.4 }), 1.15, -1.0);
        add(model('fac/hopper-high-round', 0.9), -0.4, 1.0);
        add(stack(res, 0.85), 1.2, 1.2);
        if (tier >= 1) add(model('fac/crane', 1.0, { h: 1.6 }), 0.6, 0.1);
        if (tier >= 2) add(model('car/truck-flat', 1.1, { rotY: Math.PI / 2, tint: col }), -1.3, 1.25);
        if (tier >= 3) add(model('ind/chimney-small', 0.45), -1.4, -1.4);
        break;
      }
      case 'acierie':
        main('ind/building-e', 2.7, 'orange'); add(smoke(true, 2.8), -0.9, -0.9);
        add(stack('acier'), 1.2, 1.2);
        if (tier >= 1) add(model('ind/detail-tank', 0.9), 1.3, -0.4);
        if (tier >= 2) add(model('car/truck-flat', 1.1, { rotY: Math.PI / 2 }), -0.7, 1.3);
        if (tier >= 3) add(model('ind/chimney-medium', 0.5), 1.3, -1.4);
        break;
      case 'centrale_charbon':
        main('ind/building-m', 2.8, 'rouge'); add(smoke(true, 3.2), -0.4, -1.1); add(smoke(true, 3.2), 0.3, -0.7);
        add(stack('charbon'), 1.2, 1.2);
        if (tier >= 1) add(model('ind/chimney-medium', 0.5), 1.35, -1.3);
        if (tier >= 2) add(transformer(), -1.1, 1.25);
        if (tier >= 3) add(model('ind/detail-tank-large', 0.9), 1.3, 0.05);
        break;
      case 'atelier':
        main('ind/building-g', 2.6, 'violet');
        add(model('res/Parts_Pile_Large', 0.9), 1.2, 1.2);
        if (tier >= 1) add(model('fac/robot-arm-a', 0.5, { h: 1.3 }), 1.3, -0.4);
        if (tier >= 2) add(model('fac/box-large', 0.6), -1.1, 1.3);
        if (tier >= 3) add(model('car/delivery', 1.2, { rotY: Math.PI / 2 }), 0.1, 1.3);
        break;
      case 'barrage': {
        const w = new THREE.Group();
        w.add(mesh(geo('damWall', () => new RoundedBoxGeometry(3.5, 1.5, 0.9, 3, 0.12)), mat(0xd9dde3), 0, 0.75, -0.2));
        w.add(mesh(geo('damTop', () => new THREE.BoxGeometry(3.5, 0.12, 1.1)), mat(0x9aa3ad), 0, 1.56, -0.2));
        for (let k = 0; k < 3; k += 1) { const f = mesh(geo('fall', () => new THREE.BoxGeometry(0.5, 1.2, 0.1)), mat(0xbfe9ff, { roughness: 0.1 }), -1.1 + k * 1.1, 0.65, 0.3); f.castShadow = false; w.add(f); }
        add(w, 0, -0.6);
        add(model('ind/building-p', 1.3, { pal: 'jaune' }), 1.0, 1.0);
        if (tier >= 1) add(transformer(), -1.1, 1.2);
        if (tier >= 2) add(model('road/electricity-pole', 0.9, { h: 2.4 }), 0.0, 1.3);
        break;
      }
      case 'trefilerie':
        main('ind/building-l', 2.6, 'turquoise'); add(stack('fil'), 1.2, 1.2);
        if (tier >= 1) { const k = add(coil(0xffb03a, 0.35, 0.13), 1.3, -0.5, Y0 + 0.45); k.rotation.y = Math.PI / 4; }
        if (tier >= 2) add(model('ind/detail-tank', 0.9), -1.1, 1.3);
        if (tier >= 3) add(model('car/truck', 1.1, { rotY: Math.PI / 2 }), 0.1, 1.3);
        break;
      case 'usine_combustible':
        main('ind/building-b', 2.6, 'vert'); add(stack('combustible'), 1.2, 1.2);
        if (tier >= 1) add(model('ind/detail-tank-large', 0.9), 1.3, -0.6);
        if (tier >= 2) add(model('res/Fuel_C_Barrels', 0.8), -1.1, 1.25);
        if (tier >= 3) add(model('ind/chimney-small', 0.45), -1.4, 0.0);
        break;
      case 'centrale_fission':
        add(model('ind/chimney-large', 1.9), -0.75, -0.75); add(smoke(false, 2.5), -0.75, -0.75);
        add(model('ind/building-a', 1.6, { pal: 'bleu' }), 1.0, 0.9);
        if (tier >= 1) { add(model('ind/chimney-large', 1.4), 1.0, -1.0); }
        if (tier >= 2) add(transformer(), -1.1, 1.2);
        if (tier >= 3) add(model('ind/detail-tank-large', 0.8), 0.0, 1.35);
        break;
      case 'verrerie':
        main('ind/building-f', 2.6, 'turquoise'); add(smoke(false, 2.6), -0.8, -0.9);
        add(stack('verre'), 1.2, 1.2);
        if (tier >= 1) add(pile(0xf1c75b, 0.6), 1.3, -0.3);
        if (tier >= 2) add(model('fac/hopper-high-square', 0.8), -1.1, 1.3);
        if (tier >= 3) add(model('car/delivery', 1.2, { rotY: Math.PI / 2 }), 0.15, 1.3);
        break;
      case 'electronique':
        main('ind/building-t', 2.6, 'bleu'); add(stack('electronique', 0.7), 1.2, 1.2);
        if (tier >= 1) add(model('ind/solar-panel-landscape-group', 1.0), 1.25, -0.6);
        if (tier >= 2) add(model('fac/robot-arm-a', 0.5, { h: 1.2 }), -1.1, 1.25);
        if (tier >= 3) add(model('car/van', 1.1, { rotY: Math.PI / 2 }), 0.15, 1.3);
        break;
      case 'usine_supra':
        main('ind/building-s', 2.6, 'violet');
        { const k = add(coil(0x5ab0ff, 0.42, 0.16), 1.2, 1.2, Y0 + 0.55); k.rotation.y = Math.PI / 4; }
        if (tier >= 1) add(model('ind/detail-tank', 0.9), 1.3, -0.6);
        if (tier >= 2) add(stack('supra', 0.7), -1.1, 1.3);
        if (tier >= 3) add(model('fac/machine', 0.8), 0.15, 1.3);
        break;
      case 'bobinage':
        main('ind/building-r', 2.8, 'orange');
        { const k = add(coil(0xff7a2f, 0.45, 0.18), 1.2, 1.2, Y0 + 0.6); k.rotation.y = Math.PI / 4; }
        if (tier >= 1) add(model('fac/crane', 1.0, { h: 1.6 }), 1.3, -0.5);
        if (tier >= 2) { const k = add(coil(0xff7a2f, 0.38, 0.16), -1.1, 1.25, Y0 + 0.5); k.rotation.y = -Math.PI / 4; }
        if (tier >= 3) add(model('car/truck-flat', 1.1, { rotY: Math.PI / 2 }), 0.1, 1.3);
        break;
      case 'usine_deuterium':
        main('ind/building-q', 2.4, 'bleu', -0.5, -0.5); add(model('ind/detail-tank-large', 1.1), 1.15, -1.0);
        add(stack('deuterium', 0.8), 1.2, 1.2);
        if (tier >= 1) add(model('ind/detail-tank-large', 0.9), -1.1, 1.2);
        if (tier >= 2) add(model('fac/pipe-large-long', 1.0), 0.1, 1.35);
        break;
      case 'usine_tritium':
        main('ind/building-n', 2.4, 'rose', -0.5, -0.5); add(model('ind/detail-tank-large', 1.1, { tint: 0xffb3e0 }), 1.15, -1.0);
        add(stack('tritium', 0.8), 1.2, 1.2);
        if (tier >= 1) add(model('ind/detail-tank', 0.9), -1.1, 1.25);
        break;
      case 'centrale_fusion':
        add(fusionMini(), -0.25, -0.25);
        if (tier >= 1) add(transformer(), 1.25, 1.2);
        break;
      case 'chantier': add(chantierModel(S), 0, 0, 0.2); break;
      default: add(box(2.4, 1, 2.4, 0xcccccc));
    }
    const bx = new THREE.Box3().setFromObject(g);
    g.userData.h = Math.min(7, bx.max.y);
    return g;
  }
  function chantierModel(S) {
    const st = G.curStage(S) || G.stages(S)[G.stages(S).length - 1];
    const done = !G.curStage(S);
    const key = st.model;
    const g = new THREE.Group();
    const add = (o, x = 0, z = 0, y = 0.06) => { o.position.set(x, y, z); g.add(o); return o; };
    if (key === 'poste') {
      add(transformer(), -1.4, -0.8); add(transformer(), 0.1, -0.8); add(transformer(), -1.4, 0.8);
      add(pylon(3.4), 2.6, -2.6); add(pylon(3.4), 2.6, 2.6); add(model('ind/building-p', 2.2, { pal: 'jaune' }), 1.4, 1.4);
    } else if (key === 'usine') {
      add(model('ind/building-f', 5, { pal: 'rouge' })); add(smoke(true, 4), 1.0, -1.4);
    } else if (key === 'rapsodie') {
      add(dome(), -0.8, -0.4); add(model('ind/building-g', 2.4, { pal: 'bleu' }), 2.2, 2.0); add(model('ind/chimney-large', 1.6), 2.3, -2.2);
    } else if (key === 'toresupra') {
      const tk = tokamak(S.stage % 2 === 1 || done ? 3 : 2); tk.scale.setScalar(1.0); add(tk); add(model('ind/building-t', 2.0, { pal: 'bleu' }), 2.6, 2.6);
    } else if (key.startsWith('moon')) {
      const step = Number(key.slice(-1)) + (done ? 1 : 0);
      const dm = mesh(geo('chantierDome', () => new THREE.SphereGeometry(2.6, 22, 14, 0, Math.PI * 2, 0, Math.PI / 1.9)), mat(0xeaf4ff, { roughness: 0.15, transparent: true, opacity: 0.5 }), 0, 0.08, 0);
      add(dm);
      if (step >= 1) add(model('fac/robot-arm-a', 1.4, { h: 2.4 }), 2.6, -1.6);
      if (step >= 2) { add(model('fac/machine', 1.6, { tint: 0xc389ff }), -2.4, 2.0); add(model('fac/pipe-large-long', 1.4, { rotY: Math.PI / 2 }), -2.6, -1.6); }
    } else if (key.startsWith('mars')) {
      const step = Number(key.slice(-1)) + (done ? 1 : 0);
      const dm = mesh(geo('chantierDomeMars', () => new THREE.SphereGeometry(2.6, 22, 14, 0, Math.PI * 2, 0, Math.PI / 1.9)), mat(0xffd9c2, { roughness: 0.15, transparent: true, opacity: 0.5 }), 0, 0.08, 0);
      add(dm);
      if (step >= 1) add(model('res/Silver_Nuggets', 1.6, { tint: 0xbfe9ff }), 2.6, -1.6);
      if (step >= 2) { add(model('ind/detail-tank-large', 1.4, { tint: 0xff8a4a }), -2.4, 2.0); add(model('fac/pipe-large-long', 1.4, { rotY: Math.PI / 2 }), -2.6, -1.6); }
    } else {
      const demo = key.startsWith('demo');
      const step = Number(key.slice(-1)) + (done ? 1 : 0);
      const tk = tokamak(demo ? 2 + Math.min(1, step) : Math.min(3, step), demo); tk.scale.setScalar(demo ? 1.3 : 1.2); add(tk);
    }
    if (!done) add(crane(), -3.0, -3.0);
    return g;
  }

  // --- Véhicules Kenney (camions qui circulent sur les routes) -------------------------------------
  const CARS_BY_ERA = [['tractor', 'truck-flat', 'van'], ['truck-flat', 'truck', 'van'], ['truck', 'delivery', 'van'], ['delivery', 'truck', 'garbage-truck'], ['delivery', 'truck', 'van'], ['delivery', 'truck', 'van']];
  function vehicleModel(name) { return model(`car/${name}`, 1.3, { rotY: 0 }); }

  // --- Sol : terrains, décor instancié, zones à acheter, villages --------------------------------------------
  const groundG = new THREE.Group(); scene.add(groundG);
  const island = mesh(new RoundedBoxGeometry(N * T + 1.2, 3, N * T + 1.2, 6, 0.9), mat(0x8a5a32), 0, -1.6, 0); island.castShadow = false;
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x5fd136, roughness: 0.85 });
  const grassTop = mesh(new RoundedBoxGeometry(N * T + 0.8, 0.5, N * T + 0.8, 6, 0.3), grassMat, 0, -0.25, 0); grassTop.castShadow = false;
  scene.add(island, grassTop);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), mat(0x3fb4f0, { roughness: 0.3 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -2.4; sea.receiveShadow = true; scene.add(sea);

  // Instancie chaque maillage d'un modèle (arbres, rochers) : rapide même avec des centaines d'objets.
  function instModel(name, list, foot, colOf = null) {
    if (!list.length) return;
    const proto = model(name, foot); proto.updateMatrixWorld(true);
    const mx = new THREE.Matrix4(); const q = new THREE.Quaternion(); const sc = new THREE.Vector3(); const p = new THREE.Vector3(); const col = new THREE.Color(); const up = new THREE.Vector3(0, 1, 0);
    proto.traverse((m) => {
      if (!m.isMesh) return;
      const g2 = m.geometry.clone(); g2.applyMatrix4(m.matrixWorld);
      const material = colOf ? m.material.clone() : m.material;
      const im = new THREE.InstancedMesh(g2, material, list.length); im.castShadow = true; im.receiveShadow = true;
      list.forEach((it, i) => { q.setFromAxisAngle(up, it.rot ?? 0); sc.setScalar(it.s ?? 1); p.set(it.x, it.y ?? 0, it.z); mx.compose(p, q, sc); im.setMatrixAt(i, mx); if (colOf) im.setColorAt(i, col.setHex(colOf(it))); });
      groundG.add(im);
    });
  }

  const roadPiece = { straight: ['road/road-straight', ['E', 'W']], bend: ['road/road-bend', ['W', 'S']], tee: ['road/road-intersection', ['E', 'W', 'S']], cross: ['road/road-crossroad', ['N', 'S', 'E', 'W']], end: ['road/road-end-round', ['E']] };
  const ORDER = ['E', 'N', 'W', 'S'];
  function roadFor(set) {
    const n = set.size;
    const pieces = n >= 4 ? ['cross'] : n === 3 ? ['tee'] : n === 2 ? ['straight', 'bend'] : n === 1 ? ['end'] : ['straight'];
    const want = n === 0 ? ['E', 'W'] : [...set];
    for (const p of pieces) for (let k = 0; k < 4; k += 1) {
      const dirs = roadPiece[p][1].map((d) => ORDER[(ORDER.indexOf(d) + k) % 4]);
      if (dirs.length === want.length && want.every((d) => dirs.includes(d))) return [roadPiece[p][0], k];
    }
    return ['road/road-crossroad', 0];
  }
  const TILE_COL = { foret: 0x41a83a, colline: 0xb3bd72, sable: 0xf0d796, eau: 0x2bb0f2, ville: 0xe6e0d2, ore: 0xc4b9a6 };
  let groundKey = '';
  function buildGround(S) {
    const occ = G.net(S).occ;
    const key = `${S.site}|${S.zones.join(',')}|${S.tiles.reduce((n, t) => n + (t.obs ? 1 : 0), 0)}|${S.buildings.length}|${S.rev}|${G.era(S)}`;
    if (key === groundKey) return;
    groundKey = key;
    groundG.clear();
    const site = SITES[S.site] || SITES.cadarache;
    grassMat.color.setHex(site.ground);
    const tiles = { checker: [], fog: [] }; const trees = { a: [], b: [], c: [] }; const rocks = []; const ores = []; const bushes = []; const stumps = []; const bigRocks = [];
    for (let r = 0; r < N; r += 1) {
      for (let c = 0; c < N; c += 1) {
        const t = S.tiles[r * N + c]; const [x, z] = cell(c, r); const h = hash(c, r);
        const kind = TERRAIN[t.t]?.ore ? 'ore' : t.t;
        if (kind === 'herbe') { if ((c + r) % 2) tiles.checker.push([x, z]); } else (tiles[kind] ||= []).push([x, z]);
        if (occ.has(r * N + c) || t.road) continue;
        if (t.t === 'foret') {
          for (let k = 0; k < 2; k += 1) {
            const v = hash(c + k * 7, r + 3); const list = v < 0.45 ? trees.a : v < 0.75 ? trees.b : trees.c;
            list.push({ x: x + (hash(c + k, r) - 0.5) * 1.1, z: z + (hash(c, r + k * 3) - 0.5) * 1.1, s: 0.8 + hash(c + k, r + 1) * 0.45, rot: h * 6.28 });
          }
        } else if (t.t === 'colline') rocks.push({ x: x + (hash(c + 2, r) - 0.5) * 0.6, z: z + (hash(c, r + 2) - 0.5) * 0.6, s: 0.8 + hash(c, r + 5) * 0.5, rot: h * 6.28 });
        else if (TERRAIN[t.t]?.ore) { const res = TERRAIN[t.t].ore; for (let k = 0; k < 2; k += 1) ores.push({ x: x + (hash(c + k, r + 4) - 0.5) * 1.1, z: z + (hash(c + 3, r + k) - 0.5) * 1.1, s: 0.8 + hash(c + k, r) * 0.6, rot: h * 6, res }); }
        if (t.obs === 'rocher') bigRocks.push({ x, z, s: 1.1, rot: h * 6.28 });
        else if (t.obs === 'buisson') bushes.push({ x, z, s: 1, rot: h * 6.28 });
        else if (t.obs === 'souche') stumps.push({ x, z, s: 1, rot: h * 6.28 });
      }
    }
    const inst = (list, g, m, y) => {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(g, m, list.length); im.receiveShadow = true; im.castShadow = false;
      const mx = new THREE.Matrix4();
      list.forEach(([x, z], i) => { mx.makeTranslation(x, y, z); im.setMatrixAt(i, mx); });
      groundG.add(im); return im;
    };
    const shade = new THREE.Color(site.ground).multiplyScalar(0.95).getHex();
    const tileG = geo('tileB', () => new THREE.BoxGeometry(T, 0.04, T));
    inst(tiles.checker, tileG, mat(shade), 0.0);
    for (const k of ['foret', 'colline', 'sable', 'ville', 'ore']) inst(tiles[k] || [], tileG, mat(TILE_COL[k]), 0.005);
    inst(tiles.eau || [], geo('waterTile', () => new THREE.BoxGeometry(T, 0.06, T)), mat(0x2bb0f2, { roughness: 0.15 }), 0.01);
    // Brouillard sur les zones à acheter
    const fogMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, transparent: true, opacity: 0.55, roughness: 1, depthWrite: false });
    for (let zn = 0; zn < 9; zn += 1) {
      if (G.zoneOwned(S, zn)) continue;
      const [cc, rr] = ZONE_CENTER(zn); const [x, z] = cell(cc, rr);
      const f = new THREE.Mesh(geo('fogZone', () => new RoundedBoxGeometry(ZONE * T - 0.1, 0.6, ZONE * T - 0.1, 2, 0.12)), fogMat); f.position.set(x, 0.3, z); f.renderOrder = 2; groundG.add(f);
    }
    instModel('nat/Tree_1_A_Color1', trees.a, 1.25);
    instModel('nat/Tree_3_A_Color1', trees.b, 1.25);
    instModel('nat/Tree_4_A_Color1', trees.c, 0.9);
    instModel('nat/Rock_3_K_Color1', rocks, 1.2);
    instModel('res/Iron_Nuggets', ores, 0.9, (it) => RES[it.res]?.color ?? 0xaaaaaa);
    instModel('nat/Rock_1_A_Color1', bigRocks, 1.3);
    instModel('nat/Bush_3_A_Color1', bushes, 1.3);
    if (stumps.length) {
      const im = new THREE.InstancedMesh(geo('stump', () => new THREE.CylinderGeometry(0.32, 0.4, 0.4, 10)), mat(0x9a6a3a), stumps.length); im.castShadow = true; im.receiveShadow = true;
      const mx = new THREE.Matrix4(); stumps.forEach((it, i) => { mx.makeTranslation(it.x, 0.2, it.z); im.setMatrixAt(i, mx); }); groundG.add(im);
      instModel('nat/Bush_1_A_Color1', stumps.map((it) => ({ ...it, x: it.x + 0.45, z: it.z + 0.2, s: 0.6 })), 0.7);
    }
    // Villages : vieux village provençal au début, puis maisons modernes et immeubles.
    const modern = G.era(S) >= 2;
    for (const tw of TOWNS) {
      const old = ['sub/building-type-h', 'sub/building-type-a', 'sub/building-type-g', 'sub/building-type-o'];
      const neu = ['sub/building-type-e', 'com/building-c', 'sub/building-type-t', 'com/building-h'];
      const list = modern ? neu : old; const pals = ['tuile', 'tuile2', 'tuile', 'tuile2'];
      for (let k = 0; k < 4; k += 1) {
        const [x, z] = cell(tw.c + 0.5 + (k % 2) * 2, tw.r + 0.5 + Math.floor(k / 2) * 2);
        const isCom = list[k].startsWith('com/');
        const m = model(list[k], isCom ? 2.0 : 2.4, { pal: isCom ? (k % 2 ? 'bleu' : 'jaune') : (modern && k === 2 ? 'ciel' : pals[k]), rotY: (k % 4) * Math.PI / 2 });
        m.position.set(x, 0, z); groundG.add(m);
      }
      const [cx, cz] = cell(tw.c + TOWN_SIZE / 2 - 0.5, tw.r + TOWN_SIZE / 2 - 0.5);
      const f = model('fan/fountain-round', 1.0); f.position.set(cx, 0, cz); groundG.add(f);
      if (S.site !== 'cadarache') { const fp = flagPole(SITES[S.site].flagColor ?? 0xffffff); fp.position.set(cx + 1.3, 0, cz - 1.3); groundG.add(fp); }
    }
  }
  // Routes : un modèle Kenney (trottoirs) par case, gardé tant que la forme ne change pas.
  // Seules les routes comptent comme voisines (longer un bâtiment ne fait plus de faux carrefours) ;
  // chaque bâtiment a une seule entrée (bateau de trottoir), passages piétons près des carrefours,
  // stops, feux et lampadaires ; sur la Durance la route devient un pont.
  const DIRV = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };
  const kFor = (dir, base) => (ORDER.indexOf(dir) - ORDER.indexOf(base) + 4) % 4;
  function drawRoads(S) {
    const nt = G.net(S);
    const isR = (cc, rr) => !!G.tileAt(S, cc, rr)?.road;
    const shape = new Map();
    for (let i = 0; i < S.tiles.length; i += 1) {
      if (!S.tiles[i].road) continue;
      const c = i % N; const r = Math.floor(i / N); const set = new Set();
      for (const [d, [dc, dr]] of Object.entries(DIRV)) if (isR(c + dc, r + dr)) set.add(d);
      shape.set(i, set);
    }
    const straightAxis = (set) => (set.size === 2 && ((set.has('E') && set.has('W')) ? 'EW' : (set.has('N') && set.has('S')) ? 'NS' : null)) || (set.size === 1 ? ((set.has('E') || set.has('W')) ? 'EW' : 'NS') : null);
    // Entrée de chaque bâtiment : la première case de route droite qui le touche.
    const drive = new Map();
    for (const bd of S.buildings) {
      if (BUILDINGS[bd.type]?.fixed) continue;
      let done = false;
      for (const [bc, br] of G.tilesOf(bd)) {
        for (const [d, [dc, dr]] of Object.entries(DIRV)) {
          const j = (br + dr) * N + bc + dc; const set = shape.get(j);
          if (!set || done || drive.has(j) || set.size !== 2) continue;
          const ax = straightAxis(set); const toB = { E: 'W', W: 'E', N: 'S', S: 'N' }[d];
          if ((ax === 'EW' && (toB === 'N' || toB === 'S')) || (ax === 'NS' && (toB === 'E' || toB === 'W'))) { drive.set(j, toB); done = true; }
        }
        if (done) break;
      }
    }
    for (const [i, set] of shape) {
      const t = S.tiles[i]; const c = i % N; const r = Math.floor(i / N);
      const water = t.bridge || t.t === 'eau';
      let [name, k] = roadFor(set); const ok = nt.roadOk.has(i);
      const ax = straightAxis(set);
      let extra = '';
      if (water) {
        const axis = ax || ((set.has('N') || set.has('S')) ? 'NS' : 'EW'); name = 'road/road-straight'; k = axis === 'EW' ? 0 : 1; extra = 'bridge';
      } else if (drive.has(i)) { name = 'road/road-driveway-single'; k = kFor(drive.get(i), 'S'); extra = 'drive'; }
      else if (ax && set.size === 2) {
        const [d1, d2] = ax === 'EW' ? ['E', 'W'] : ['N', 'S'];
        const nearX = [d1, d2].some((d) => { const [dc, dr] = DIRV[d]; return (shape.get((r + dr) * N + c + dc)?.size || 0) >= 3; });
        if (nearX && !drive.has(i)) { name = 'road/road-crossing'; k = ax === 'EW' ? 0 : 1; extra = 'cross'; }
        else if ((c * 7 + r * 3) % 5 === 0) extra = 'lamp';
      } else if (set.size === 3) extra = 'stop';
      else if (set.size === 4) extra = 'light';
      get(`road${i}:${name}:${k}:${ok}:${extra}:${[...set].sort().join('')}`, () => {
        const g = new THREE.Group(); const [x, z] = cell(c, r);
        const m = model(name, T, { rotY: (k * Math.PI) / 2, tint: ok ? null : 0xf2a6a0 });
        m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
        g.add(m); g.position.set(x, 0.02, z);
        if (extra === 'bridge') {
          m.position.y = 0.14;
          const along = k === 0; const rail = mat(0xf4f1ea); const stone = mat(0xc9b89a);
          for (const sd of [-1, 1]) {
            const b = mesh(geo(`brRail${along}`, () => new THREE.BoxGeometry(along ? T : 0.12, 0.22, along ? 0.12 : T)), rail, along ? 0 : sd * T * 0.47, 0.3, along ? sd * T * 0.47 : 0); g.add(b);
          }
          for (const sd of [-1, 1]) g.add(mesh(geo('brPil', () => new THREE.BoxGeometry(0.34, 0.4, 0.34)), stone, along ? 0 : sd * T * 0.3, 0.02, along ? sd * T * 0.3 : 0));
        } else if (extra === 'lamp') {
          const side = (c + r) % 2 ? 1 : -1; const d = ax === 'EW' ? 'E' : 'S';
          const [dc, dr] = DIRV[d]; const lm = model('road/light-curved', 0.3, { h: 1.25, rotY: Math.atan2(dc, dr) + (side > 0 ? 0 : Math.PI) });
          lm.position.set(-dr * side * 0.86, 0, dc * side * 0.86); g.add(lm);
        } else if (extra === 'stop') {
          const miss = ['E', 'N', 'W', 'S'].find((d) => !set.has(d)); const stem = { E: 'W', W: 'E', N: 'S', S: 'N' }[miss];
          const [dc, dr] = DIRV[stem]; const sg = model('road/road-sign-stop', 0.3, { h: 0.85, rotY: Math.atan2(dc, dr) });
          sg.position.set(dc * 0.8 + dr * 0.8, 0, dr * 0.8 - dc * 0.8); g.add(sg);
        } else if (extra === 'light') {
          const tl = model('road/traffic-light', 0.3, { h: 1.2 }); tl.position.set(0.82, 0, 0.82); g.add(tl);
          const tl2 = model('road/traffic-light', 0.3, { h: 1.2, rotY: Math.PI }); tl2.position.set(-0.82, 0, -0.82); g.add(tl2);
        }
        return g;
      });
    }
  }
  // --- Objets dynamiques (clé → objet) ---------------------------------------------------------------
  const objG = new THREE.Group(); scene.add(objG);
  const pool = new Map(); const used = new Set(); const anims = new Set();
  function get(key, make) {
    used.add(key);
    let o = pool.get(key);
    if (!o) { o = make(); pool.set(key, o); objG.add(o); o.traverse((k) => { if (k.userData.tick) anims.add(k); }); }
    return o;
  }
  const lab = new Map(); const labUsed = new Set();
  function label(key, cls, html) {
    labUsed.add(key);
    let el = lab.get(key);
    if (!el) { el = document.createElement('div'); el.className = `l3 ${cls}`; labels.appendChild(el); lab.set(key, el); el._html = null; el._cls = cls; }
    if (el._cls !== cls) { el.className = `l3 ${cls}`; el._cls = cls; }
    if (el._html !== html) { el.innerHTML = html; el._html = html; }
    return el;
  }
  function sweep() {
    for (const [k, o] of pool) if (!used.has(k)) { objG.remove(o); o.traverse((c) => anims.delete(c)); pool.delete(k); }
    used.clear();
    for (const [k, el] of lab) if (!labUsed.has(k)) { el.remove(); lab.delete(k); }
    labUsed.clear();
  }
  const v3 = new THREE.Vector3();
  function project(x, y, z) { v3.set(x, y, z).project(camera); return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H, behind: v3.z > 1 }; }
  function place(el, x, y, z) {
    const p = project(x, y, z);
    const off = p.behind || p.x < -80 || p.y < -80 || p.x > W + 80 || p.y > H + 80;
    el.style.display = off ? 'none' : '';
    if (!off) el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
  }
  const img = (res) => `<img src="${RES[res].img}" alt="" />`;

  // --- Ouvriers -------------------------------------------------------------------------------------------
  const skin = [0xf2c9a0, 0xd9a273, 0x9c6b43, 0xf5d5b8];
  const vests = [0xff7a1a, 0xffc21a, 0x2bb0f2, 0x7ad13b];
  function workerModel(i, hatCol) {
    const g = new THREE.Group();
    const body = mesh(geo('wBody', () => new THREE.CapsuleGeometry(0.12, 0.2, 4, 10)), mat(vests[i % 4], { roughness: 0.7 }), 0, 0.3, 0);
    const legs = mesh(geo('wLegs', () => new THREE.CapsuleGeometry(0.1, 0.12, 4, 8)), mat(0x2f4a8a), 0, 0.14, 0);
    const head = mesh(geo('wHead', () => new THREE.SphereGeometry(0.11, 14, 10)), mat(skin[i % 4]), 0, 0.56, 0);
    const hat = mesh(geo('wHat', () => new THREE.SphereGeometry(0.125, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)), mat(hatCol ?? (i % 3 ? 0xffd21a : 0xffffff), { roughness: 0.4 }), 0, 0.6, 0);
    g.add(legs, body, head, hat); g.scale.setScalar(1.15); g.userData.body = body;
    return g;
  }

  // --- Contour blanc de sélection (coque élargie le long des normales lissées) ---------------------------------
  const hullCache = new WeakMap();
  function hullGeometry(g0) {
    if (hullCache.has(g0)) return hullCache.get(g0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', g0.getAttribute('position').clone()); if (g0.index) g.setIndex(g0.index.clone());
    const m = mergeVertices(g, 1e-3); m.computeVertexNormals();
    hullCache.set(g0, m); return m;
  }
  const outlineMats = new Map();
  function outlineMat(thick) {
    const k = thick.toFixed(4);
    if (!outlineMats.has(k)) {
      const m = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide });
      m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${k};`); };
      m.customProgramCacheKey = () => `ol${k}`;
      outlineMats.set(k, m);
    }
    return outlineMats.get(k);
  }
  function addOutline(root, world = 0.11) {
    const list = []; root.updateMatrixWorld(true);
    root.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && !m.userData.noOutline) list.push(m); });
    const ws = new THREE.Vector3(); const rootS = new THREE.Vector3(); root.getWorldScale(rootS);
    for (const m of list) {
      m.getWorldScale(ws); const s = Math.max(1e-4, (ws.x + ws.y + ws.z) / 3 / ((rootS.x + rootS.y + rootS.z) / 3));
      const o = new THREE.Mesh(hullGeometry(m.geometry), outlineMat(world / s)); o.userData.noOutline = true; o.userData.outline = true; o.castShadow = false; o.receiveShadow = false;
      m.add(o);
    }
  }
  function removeOutline(root) { const rm = []; root.traverse((m) => { if (m.userData.outline) rm.push(m); }); for (const m of rm) m.parent.remove(m); }

  // --- Effets : rebond, étoiles, échafaudage ---------------------------------------------------------------
  const bounces = new Map(); // id bâtiment → départ
  function bounceScale(t) { if (t >= 1) return [1, 1]; const y = 1 + Math.sin(t * Math.PI * 3) * 0.16 * (1 - t) ** 1.6; return [1 / Math.sqrt(y), y]; }
  const stars = [];
  const starGeo = (() => {
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i += 1) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const rr = i % 2 ? 0.11 : 0.26; const x = Math.cos(a) * rr; const y = Math.sin(a) * rr; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
    return new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false });
  })();
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  function burst(x, z, h) {
    for (let k = 0; k < 10; k += 1) {
      const m = new THREE.Mesh(starGeo, starMat); const a = (k / 10) * Math.PI * 2 + Math.random() * 0.4;
      m.position.set(x, h * 0.6 + 0.5, z); objG.add(m);
      stars.push({ m, vx: Math.cos(a) * (2 + Math.random() * 1.5), vz: Math.sin(a) * (2 + Math.random() * 1.5), vy: 4 + Math.random() * 2.5, t: 0, spin: (Math.random() - 0.5) * 12 });
    }
  }
  function updateStars(dt) {
    for (let i = stars.length - 1; i >= 0; i -= 1) {
      const s = stars[i]; s.t += dt;
      if (s.t > 1.1) { objG.remove(s.m); stars.splice(i, 1); continue; }
      s.vy -= 12 * dt; s.m.position.x += s.vx * dt; s.m.position.y = Math.max(0.3, s.m.position.y + s.vy * dt); s.m.position.z += s.vz * dt;
      s.m.rotation.y += s.spin * dt; s.m.lookAt(camera.position);
      s.m.scale.setScalar(s.t > 0.8 ? Math.max(0.01, (1.1 - s.t) / 0.3) : Math.min(1, s.t * 8));
    }
  }
  function scaffold(size = 2) {
    const g = new THREE.Group(); const L = size * T * 0.42; const hgt = 2.6;
    const pole = mat(0xd6a24a); const plank = mat(0xb9773e);
    for (const [px, pz] of [[-L, -L], [L, -L], [-L, L], [L, L], [0, L], [L, 0]]) g.add(mesh(geo('scPole', () => new THREE.CylinderGeometry(0.05, 0.05, hgt, 6)), pole, px, hgt / 2, pz));
    for (const y of [0.9, 1.8]) {
      g.add(mesh(geo(`scPl${L}`, () => new THREE.BoxGeometry(L * 2 + 0.2, 0.06, 0.3)), plank, 0, y, L));
      const s2 = mesh(geo(`scPl${L}`, () => new THREE.BoxGeometry(L * 2 + 0.2, 0.06, 0.3)), plank, L, y, 0); s2.rotation.y = Math.PI / 2; g.add(s2);
    }
    const net = new THREE.Mesh(geo(`scNet${L}`, () => new THREE.PlaneGeometry(L * 2, hgt * 0.9)), new THREE.MeshStandardMaterial({ color: 0x6fc0ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    net.position.set(0, hgt * 0.5, L + 0.02); g.add(net);
    const cone = model('road/construction-cone', 0.35); cone.position.set(L + 0.45, 0, L + 0.45); g.add(cone);
    const c2 = model('road/construction-cone', 0.35); c2.position.set(-L - 0.3, 0, L + 0.45); g.add(c2);
    return g;
  }

  // --- Bâtiments ---------------------------------------------------------------------------------------
  const lastLvl = new Map(); const lastBusy = new Map(); const tierUp = new Set();
  function buildingSprite(S, b, ui, now) {
    const d = BUILDINGS[b.type];
    const tier = b.type === 'chantier' ? `${G.curStage(S)?.model ?? 'end'}:${S.stage}:${!!S.stageBusy}` : G.tierOf(b);
    const key = `b${b.id}:${b.type}:${tier}`;
    const ctr = G.center(b); const [x, z] = cell(ctr.c, ctr.r);
    const o = get(key, () => {
      const g = new THREE.Group(); const inner = new THREE.Group(); const m = buildingModel(S, b); inner.add(m); g.add(inner);
      g.userData.inner = inner; g.userData.h = m.userData.h || 2; g.position.set(x, 0, z); g.userData.bid = b.id;
      if (lastLvl.has(b.id) && b.type !== 'chantier') bounces.set(b.id, now);
      return g;
    });
    o.userData.c = b.c; o.userData.r = b.r;
    // Améliorations : rebond + étoiles à la fin ; échafaudage pendant l'amélioration qui change de palier.
    const prevL = lastLvl.get(b.id); lastLvl.set(b.id, b.lvl);
    if (prevL != null && b.lvl > prevL && b.busy?.kind === 'up' && G.tierOf({ lvl: b.lvl }) > G.tierOf({ lvl: prevL })) tierUp.add(b.id);
    const wasBusy = lastBusy.get(b.id); lastBusy.set(b.id, !!b.busy);
    if (wasBusy && !b.busy) { bounces.set(b.id, now); burst(x, z, o.userData.h); tierUp.delete(b.id); }
    const sel = ui.selected === b.id;
    if (sel && !o.userData.sel) { addOutline(o.userData.inner); o.userData.sel = true; bounces.set(b.id, now); }
    else if (!sel && o.userData.sel) { removeOutline(o.userData.inner); o.userData.sel = false; }
    const bt = bounces.has(b.id) ? (now - bounces.get(b.id)) / 650 : 1;
    if (bt >= 1) bounces.delete(b.id);
    const [sx, sy] = bounceScale(bt);
    const building = !!(b.busy && !b.busy.kind);
    const k = building ? Math.max(0.15, 1 - b.busy.left / b.busy.total) : 1;
    o.userData.inner.scale.set(sx, sy * (building ? 0.25 + 0.75 * ease(k) : 1), sx);
    const h = (o.userData.h || 1.5) * sy;
    if ((building || tierUp.has(b.id)) && b.type !== 'chantier') { const sc = get(`scaf${b.id}`, () => scaffold(G.sizeOf(b))); sc.position.set(x, 0.2, z); }
    if (b.busy) {
      const pct = Math.round(Math.max(0, Math.min(1, 1 - b.busy.left / b.busy.total)) * 100);
      const el = label(`${key}:work`, 'work', `<b>${b.busy.kind ? `⬆ Nv ${b.lvl}` : '🔨'} · ${Math.ceil(b.busy.left)} s</b><i><i style="width:${pct}%"></i></i>`); el.dataset.bid = b.id;
      place(el, x, Math.max(h, 2.2) + 0.6, z);
      if (building) { for (let k2 = 0; k2 < 2; k2 += 1) { const w = get(`bw${b.id}:${k2}`, () => workerModel(b.id + k2)); w.position.set(x + (k2 ? 1.0 : -1.0), 0.24 + Math.max(0, Math.sin(now / 150 + k2 * 2)) * 0.1, z + 1.3); w.rotation.y = Math.PI; } }
      return;
    }
    if (b.type === 'chantier') {
      const st = G.curStage(S);
      if (S.stageBusy) { const pct = Math.round((1 - S.stageBusy.left / S.stageBusy.total) * 100); const el = label('chantier', 'chantier', `<b>🏗️ ${esc(st.name)}</b><i><i style="width:${pct}%"></i></i>`); el.dataset.bid = b.id; place(el, x, 0.6, z + 4.4); }
      else if (st) { const ready = G.stageReady(S); const el = label('chantier', `chantier${ready ? ' ready' : ''}`, `<b>${ready ? '✅ Prêt : touche pour payer' : esc(st.name)}</b>`); el.dataset.bid = b.id; place(el, x, 0.6, z + 4.4); }
      return;
    }
    const alert = alertOf(S, b, d);
    const bob = Math.sin(now / 300 + b.id) * 0.1;
    if (alert) { const el = label(`${key}:st`, `st ${alert[0]}`, alert[1]); el.dataset.bid = b.id; place(el, x, h + 0.7 + bob, z); }
    else if (lod !== 'far' && G.canAfford(S, G.upgradeCost(S, b)) && d.kind !== 'warehouse') { const el = label(`${key}:up`, 'up', '⬆'); el.dataset.bid = b.id; place(el, x + 1.2, h + 0.3 + bob, z - 1.2); }
    // Ce que fait le bâtiment, sans le toucher : entrées › produit (zoom proche), produit seul sinon.
    if (lod !== 'far' || sel) {
      const out = d.prod ? Object.keys(d.prod) : []; const ins = d.use ? Object.keys(d.use) : [];
      let html = '';
      if (d.kind === 'power') html = '<b>⚡</b>';
      else if (d.kind === 'warehouse') html = '<b>📦</b>';
      else if (out.length) html = (lod === 'close' || sel) && ins.length ? `${ins.map(img).join('')}<i>›</i>${out.map(img).join('')}` : out.map(img).join('');
      if (html) { const el = label(`${key}:what`, `what${alert ? ' dim' : ''}`, html); el.dataset.bid = b.id; place(el, x + 1.45, 0.55, z + 1.6); }
    }
    if (lod !== 'far' || sel) { const el = label(`${key}:lv`, `lvl${sel ? ' sel' : ''}`, `${b.lvl}`); el.dataset.bid = b.id; place(el, x - 1.55, 0.6, z + 1.55); }
  }
  function alertOf(S, b, d) {
    if (b.broken) return ['bad broken', '🔧'];
    const x = G.status(S, b);
    if (!x) return null;
    if (!x.conn) return ['bad', '🛣️'];
    if (!x.cov) return ['bad', '🔌'];
    if (x.miss && x.eIn < 0.95) return ['bad', `${img(x.miss)}!`];
    if (d.kw && x.pr < 0.95) return ['warn', '⚡'];
    return null;
  }

  // --- Calques : emplacements possibles, couverture électrique, grille ----------------------------------
  const okMat = new THREE.MeshBasicMaterial({ color: 0x5fe34a, transparent: true, opacity: 0.55, depthWrite: false });
  const powMat = new THREE.MeshBasicMaterial({ color: 0xffc800, transparent: true, opacity: 0.4, depthWrite: false });
  const gridMat = new THREE.LineBasicMaterial({ color: 0x2a1f14, transparent: true, opacity: 0.16 });
  let overlayKey = ''; const overlayG = new THREE.Group(); scene.add(overlayG);
  function overlays(S, ui, now) {
    const plc = ui.place || null;
    const showPow = plc && (BUILDINGS[plc].kw || BUILDINGS[plc].kind === 'power');
    const selB = ui.selected ? G.byId(S, ui.selected) : null;
    const selPow = selB && BUILDINGS[selB.type].kind === 'power';
    const key = `${plc}|${S.rev}|${showPow}|${selPow ? selB.id : ''}|${S.zones.length}|${ui.moving || ''}`;
    okMat.opacity = 0.32 + Math.sin(now / 250) * 0.14;
    if (key === overlayKey) return;
    overlayKey = key; overlayG.clear();
    const quad = geo('ovq', () => new THREE.BoxGeometry(T * 0.94, 0.03, T * 0.94));
    const put = (list, m, y) => { if (!list.length) return; const im = new THREE.InstancedMesh(quad, m, list.length); const mx = new THREE.Matrix4(); list.forEach(([c, r], i) => { const [x, z] = cell(c, r); mx.makeTranslation(x, y, z); im.setMatrixAt(i, mx); }); overlayG.add(im); };
    if (plc) {
      // Toutes les cases couvertes par au moins un emplacement valide
      const s = G.sizeOfType(plc); const cover = new Set();
      for (const [c, r] of G.validTiles(S, plc, ui.moving)) for (let dr = 0; dr < s; dr += 1) for (let dc = 0; dc < s; dc += 1) cover.add((r + dr) * N + c + dc);
      put([...cover].map((i) => [i % N, Math.floor(i / N)]), okMat, 0.07);
      const pts = [];
      for (const z of S.zones) {
        const c0 = (z % 3) * ZONE; const r0 = Math.floor(z / 3) * ZONE; const [x0, z0] = cell(c0 - 0.5, r0 - 0.5);
        for (let k = 0; k <= ZONE; k += 1) { pts.push(x0 + k * T, 0.06, z0, x0 + k * T, 0.06, z0 + ZONE * T); pts.push(x0, 0.06, z0 + k * T, x0 + ZONE * T, 0.06, z0 + k * T); }
      }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      overlayG.add(new THREE.LineSegments(gg, gridMat));
    }
    if (showPow || selPow) {
      const cov = G.net(S).covered; const list = [];
      for (const i of cov) list.push([i % N, Math.floor(i / N)]);
      put(list, powMat, 0.05);
    }
  }

  // --- Camions et ouvriers sur les routes -----------------------------------------------------------------
  const walkers = [];
  let roadList = []; let roadKey = '';
  const isRoadT = (S, c, r) => c >= 0 && r >= 0 && c < N && r < N && S.tiles[r * N + c].road;
  function updateWalkers(S, dt, now) {
    const k = `${S.site}|${S.rev}`;
    if (k !== roadKey) { roadKey = k; roadList = []; for (let i = 0; i < S.tiles.length; i += 1) if (S.tiles[i].road) roadList.push([i % N, Math.floor(i / N)]); for (let i = walkers.length - 1; i >= 0; i -= 1) if (!isRoadT(S, walkers[i].nc, walkers[i].nr)) walkers.splice(i, 1); }
    const want = Math.min(14, Math.floor(roadList.length / 3));
    const cars = CARS_BY_ERA[Math.min(CARS_BY_ERA.length - 1, G.era(S))];
    while (walkers.length < want && roadList.length) {
      const [c, r] = roadList[Math.floor(Math.random() * roadList.length)];
      const truck = walkers.length % 3 !== 2;
      walkers.push({ c, r, pc: c, pr: r, nc: c, nr: r, t: 1, speed: truck ? 0.9 + Math.random() * 0.4 : 0.5 + Math.random() * 0.3, side: truck ? 1 : (Math.random() < 0.5 ? 1 : -1), ph: Math.random() * 6, i: walkers.length + Math.floor(Math.random() * 1000), truck, model: cars[Math.floor(Math.random() * cars.length)] });
    }
    while (walkers.length > want) walkers.pop();
    for (const w of walkers) {
      const o = w.truck ? get(`truck${w.i}:${w.model}`, () => vehicleModel(w.model)) : get(`walker${w.i}`, () => workerModel(w.i));
      w.t += dt * w.speed;
      if (w.t >= 1) {
        w.t = 0; w.pc = w.nc; w.pr = w.nr;
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => [w.pc + dc, w.pr + dr]).filter(([x, y]) => isRoadT(S, x, y));
        const fwd = nb.filter(([x, y]) => x !== w.c || y !== w.r);
        const pick = fwd.length ? fwd : nb;
        w.c = w.pc; w.r = w.pr;
        if (pick.length) { const [x, y] = pick[Math.floor(Math.random() * pick.length)]; w.nc = x; w.nr = y; }
      }
      const dc = w.nc - w.pc; const dr = w.nr - w.pr;
      const off = w.truck ? 0.2 : 0.42;
      const c = w.pc + dc * w.t - dr * w.side * off; const r = w.pr + dr * w.t + dc * w.side * off;
      const [x, z] = cell(c, r);
      w.ph += dt * 10;
      o.position.set(x, w.truck ? 0.05 : 0.06 + Math.abs(Math.sin(w.ph)) * 0.05, z);
      if (dc || dr) o.rotation.y = Math.atan2(dc, dr);
      if (!w.truck) o.userData.body.rotation.z = Math.sin(w.ph) * 0.08;
      o.scale.setScalar(w.truck ? 0.75 : 0.9);
    }
    const ch = G.find(S, 'chantier');
    if (ch && G.curStage(S)) {
      const ctr = G.center(ch); const [x, z] = cell(ctr.c, ctr.r);
      for (let k = 0; k < (S.stageBusy ? 5 : 2); k += 1) {
        const o = get(`work${ch.id}:${k}`, () => workerModel(ch.id + k));
        const a = (k / 5) * Math.PI - Math.PI / 4 + 0.4;
        o.position.set(x + Math.cos(a) * 3.4, 0.24 + Math.max(0, Math.sin(now / 180 + k * 2)) * 0.08, z + Math.sin(a) * 3.4);
        o.rotation.y = Math.atan2(x - o.position.x, z - o.position.z);
        o.userData.body.rotation.x = Math.sin(now / 160 + k) * 0.25;
      }
    }
  }

  // --- Gains qui montent : « +3 [icône] » au-dessus des bâtiments ------------------------------------------------
  const pops = []; let popSeq = 0; const lastMade = new Map();
  function popAt(c, r, html) { const [x, z] = cell(c, r); pops.push({ key: `pop${popSeq++}`, x, z, y: 1.4, t0: performance.now(), html }); }
  function popGains(S, now) {
    for (const b of S.buildings) {
      const res = G.outRes(b);
      if (!res) continue;
      const prev = lastMade.get(b.id);
      if (prev == null || b.made < prev.v) { lastMade.set(b.id, { v: b.made, acc: 0, at: now + (b.id % 7) * 300 }); continue; }
      prev.acc += b.made - prev.v; prev.v = b.made;
      if (now - prev.at > 3000) {
        if (prev.acc >= 1 && lod !== 'far') {
          const ctr = G.center(b); const [x, z] = cell(ctr.c, ctr.r);
          const o = pool.get(`b${b.id}:${b.type}:${G.tierOf(b)}`); const h = o?.userData.h || 2;
          pops.push({ key: `pop${popSeq++}`, x, z, y: h + 0.4, t0: now, html: `${img(res)}<b>+${fmtN(prev.acc)}</b>` });
        }
        prev.acc = 0; prev.at = now;
      }
    }
    for (let i = pops.length - 1; i >= 0; i -= 1) {
      const p = pops[i]; const k = (now - p.t0) / 1600;
      if (k >= 1) { pops.splice(i, 1); continue; }
      const el = label(p.key, 'pop', p.html);
      place(el, p.x, p.y + ease(k) * 1.6, p.z);
      el.style.opacity = String(k < 0.12 ? k / 0.12 : 1 - Math.max(0, (k - 0.65) / 0.35));
    }
  }
  const fmtN = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : String(Math.floor(n)));

  // --- Zones, villages, bonus ----------------------------------------------------------------------------
  function drawLabels(S) {
    for (let z = 0; z < 9; z += 1) {
      if (G.zoneOwned(S, z)) continue;
      const [cc, rr] = ZONE_CENTER(z); const [x, zz] = cell(cc, rr);
      const buy = G.zoneBuyable(S, z);
      if (lod === 'close' && !buy) continue;
      const el = label(`zone${z}`, `zone${buy ? ' buy' : ''}`, buy ? `🛒 ${esc(ZONES[z].name)}` : `🔒 ${esc(ZONES[z].name)}<small>${esc(ERAS[ZONES[z].era].name)}</small>`);
      el.dataset.zone = z; place(el, x, 1.4, zz);
    }
    if (lod !== 'far') for (const tw of TOWNS) { if (!G.zoneOwned(S, G.zoneOf(tw.c, tw.r))) continue; const [x, z] = cell(tw.c + TOWN_SIZE / 2 - 0.5, tw.r + TOWN_SIZE / 2 - 0.5); place(label(`town${tw.id}`, 'name town', `🏘️ ${esc(tw.name)}`), x, 3.4, z); }
    const bo = S.bonus?.active;
    if (bo) {
      const def = BONUSES.find((b) => b.id === bo.id);
      const [x, z] = cell(bo.c, bo.r);
      if (bo.id === 'coffre') { const o = get('chest', () => { const g = new THREE.Group(); g.add(box(0.9, 0.55, 0.6, 0xb9773e)); g.add(box(0.95, 0.18, 0.65, 0xffc93c, 0, 0.55)); return g; }); o.position.set(x, 0.1 + Math.sin(performance.now() / 400) * 0.08, z); o.rotation.y = Math.sin(performance.now() / 900) * 0.4; }
      const el = label('bonus', 'bonus', def.icon); el.dataset.bonus = '1';
      place(el, x, 1.6 + Math.sin(performance.now() / 200) * 0.15, z);
    }
  }

  function frame(key, c, r, size, color) {
    const o = get(`${key}:${size}:${color}`, () => {
      const g = new THREE.Group(); const L = size * T - 0.15; const m = new THREE.MeshBasicMaterial({ color });
      const bar = geo(`fr${L}`, () => new THREE.BoxGeometry(L, 0.12, 0.16));
      for (const [px, pz, ry] of [[0, -L / 2, 0], [0, L / 2, 0], [-L / 2, 0, Math.PI / 2], [L / 2, 0, Math.PI / 2]]) { const b = new THREE.Mesh(bar, m); b.position.set(px, 0.3, pz); b.rotation.y = ry; g.add(b); }
      return g;
    });
    const [x, z] = cell(c + (size - 1) / 2, r + (size - 1) / 2);
    o.position.set(x, 0, z);
  }
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.6, depthWrite: false });
  for (let i = 0; i < 3; i += 1) {
    const g = new THREE.Group(); g.scale.setScalar(0.8);
    for (let k = 0; k < 4; k += 1) { const p = mesh(geo('cloud', () => new THREE.SphereGeometry(1, 14, 10)), cloudMat); p.position.set(k * 1.1 - 1.6, Math.sin(k) * 0.3, (k % 2) * 0.6); p.scale.setScalar(0.9 + (k % 3) * 0.35); p.receiveShadow = false; g.add(p); }
    g.position.set(-40 + i * 28, 18 + (i % 2) * 2, -22 + i * 16); scene.add(g); clouds.push(g);
  }
  function moveClouds(dt) { for (const c of clouds) { c.position.x += dt * 0.7; c.position.z += dt * 0.35; if (c.position.x > 50) { c.position.x = -50; c.position.z = -36 + Math.random() * 36; } } }

  // --- Caméra fixe en perspective douce, zoom limité ----------------------------------------------------------
  let W = 1; let H = 1;
  const FOV = 32; const ELEV = (52 * Math.PI) / 180; const TANH = Math.tan((FOV * Math.PI) / 360);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 400);
  const cam = { tx: 0, tz: 0, half: 10, angle: Math.PI / 4, min: 5, max: 20, base: 10 };
  let lod = 'mid';
  function applyCamera() {
    camera.aspect = W / H;
    const dist = cam.half / TANH;
    camera.position.set(cam.tx + Math.sin(cam.angle) * Math.cos(ELEV) * dist, Math.sin(ELEV) * dist, cam.tz + Math.cos(cam.angle) * Math.cos(ELEV) * dist);
    camera.lookAt(cam.tx, 0, cam.tz);
    camera.near = Math.max(0.5, dist * 0.2); camera.far = dist * 4 + 80;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    scene.fog.near = dist * 1.6; scene.fog.far = dist * 3.4 + 40;
    const ext = cam.half * Math.max(W / H, 1) * 1.9 + 6;
    Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 200 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.position.set(cam.tx - 26, 50, cam.tz + 12); sun.target.position.set(cam.tx, 0, cam.tz);
    lod = cam.half > cam.base * 1.35 ? 'far' : cam.half < cam.base * 0.8 ? 'close' : 'mid';
    labels.dataset.lod = lod;
  }
  function resize() {
    const w = host.clientWidth || window.innerWidth; const h = host.clientHeight || window.innerHeight;
    if (w === W && h === H) return false;
    W = w; H = h; gl.setSize(W, H); return true;
  }
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const hit = new THREE.Vector3();
  function groundAt(sx, sy) {
    ndc.set((sx / W) * 2 - 1, -(sy / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hit) ? hit.clone() : new THREE.Vector3(cam.tx, 0, cam.tz);
  }
  const clampT = () => { const m = (N / 2) * T; cam.tx = Math.max(-m, Math.min(m, cam.tx)); cam.tz = Math.max(-m, Math.min(m, cam.tz)); };
  let fitted = false;
  function fit() {
    resize();
    const ratio = fitted ? cam.half / cam.base : 1;
    // Portrait : environ 3 parcelles en largeur ; paysage : environ 6.
    const across = W / H < 1 ? 6.5 : 12;
    cam.base = Math.max(5, (across * T * 1.15) / 2 / (W / H));
    cam.min = cam.base * 0.55; cam.max = Math.min(cam.base * 2.6, (N * T * 0.62) / Math.min(1, W / H));
    // Au redimensionnement (barre du navigateur, rotation), on garde le zoom et la position.
    cam.half = Math.max(cam.min, Math.min(cam.max, cam.base * ratio)); fitted = true;
    applyCamera();
  }
  let glide = null;
  function pan(dx, dy) {
    glide = null;
    const a = groundAt(W / 2, H / 2); const b = groundAt(W / 2 + dx, H / 2 + dy);
    cam.tx -= b.x - a.x; cam.tz -= b.z - a.z; clampT(); applyCamera();
  }
  function zoomAt(f, sx, sy) {
    glide = null;
    const a = groundAt(sx, sy);
    cam.half = Math.max(cam.min, Math.min(cam.max, cam.half / f)); applyCamera();
    const b = groundAt(sx, sy);
    cam.tx += a.x - b.x; cam.tz += a.z - b.z; clampT(); applyCamera();
  }
  function centerOn(c, r, fy = 0.45) {
    const [x, z] = cell(c, r); cam.tx = x; cam.tz = z; applyCamera();
    pan(0, -H * (0.5 - fy));
  }
  /** Glisse en douceur la caméra pour mettre la case (c, r) à la hauteur fy de l'écran. */
  function glideTo(c, r, fy = 0.45) {
    const fx = cam.tx; const fz = cam.tz;
    centerOn(c, r, fy); const tx = cam.tx; const tz = cam.tz;
    cam.tx = fx; cam.tz = fz; applyCamera();
    glide = { fx, fz, tx, tz, t0: performance.now() };
  }
  function stepGlide(now) {
    if (!glide) return;
    const k = Math.min(1, (now - glide.t0) / 380); const e = ease(k);
    cam.tx = glide.fx + (glide.tx - glide.fx) * e; cam.tz = glide.fz + (glide.tz - glide.fz) * e; applyCamera();
    if (k >= 1) glide = null;
  }
  function screenToGround(sx, sy) { const p = groundAt(sx, sy); return { c: p.x / T + N / 2 - 0.5, r: p.z / T + N / 2 - 0.5 }; }
  const pickables = () => objG.children.filter((o) => o.userData.bid != null);
  function screenToTile(sx, sy) {
    ndc.set((sx / W) * 2 - 1, -(sy / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickables(), true).filter((h) => !h.object.userData.outline);
    if (hits.length) {
      let o = hits[0].object; while (o && o.userData.bid == null) o = o.parent;
      if (o && o.userData.c != null) return { c: o.userData.c, r: o.userData.r, bid: o.userData.bid };
    }
    const p = groundAt(sx, sy);
    return { c: Math.round(p.x / T + N / 2 - 0.5), r: Math.round(p.z / T + N / 2 - 0.5) };
  }
  function tileToScreen(c, r) {
    const [x, z] = cell(c, r); const p = project(x, 0, z); const q = project(x + T / 2, 0, z - T / 2); const q2 = project(x - T / 2, 0, z + T / 2);
    const wpx = Math.hypot(q.x - q2.x, q.y - q2.y);
    return { x: p.x, y: p.y, zoom: wpx / TW };
  }

  resize(); fit();

  let last = 0;
  // --- Aperçu du bâtiment à poser : modèle transparent sur sa parcelle, cases vertes ou rouges ----------
  const ghostOk = new THREE.MeshBasicMaterial({ color: 0x5fe34a, transparent: true, opacity: 0.6, depthWrite: false });
  const ghostBad = new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.6, depthWrite: false });
  function drawGhost(S, ui, now) {
    if (!ui.place || ui.place === 'route' || !ui.ghost) return;
    const type = ui.place; const s = G.sizeOfType(type); const [gc, gr] = ui.ghost;
    const ok = !G.placeError(S, type, gc, gr, ui.moving);
    const o = get(`ghost:${type}`, () => {
      const g = new THREE.Group();
      const m = buildingModel(S, { id: -1, type, c: gc, r: gr, lvl: 1, busy: null, made: 0 });
      m.traverse((k) => { if (k.isMesh) { k.material = k.material.clone(); k.material.transparent = true; k.material.opacity = 0.78; k.castShadow = false; } });
      g.add(m); g.userData.h = m.userData.h || 2; return g;
    });
    const [x, z] = cell(gc + (s - 1) / 2, gr + (s - 1) / 2);
    o.position.set(x, 0.12 + Math.abs(Math.sin(now / 260)) * 0.25, z);
    const f = get(`ghostTiles:${s}:${ok}`, () => {
      const g = new THREE.Group(); const q = geo('ghq', () => new THREE.BoxGeometry(T * 0.96, 0.05, T * 0.96));
      for (let dr = 0; dr < s; dr += 1) for (let dc = 0; dc < s; dc += 1) { const m = new THREE.Mesh(q, ok ? ghostOk : ghostBad); m.position.set((dc - (s - 1) / 2) * T, 0.09, (dr - (s - 1) / 2) * T); m.renderOrder = 3; g.add(m); }
      return g;
    });
    f.position.set(x, 0, z);
    (ok ? ghostOk : ghostBad).opacity = 0.45 + Math.sin(now / 220) * 0.15;
    place(label('ghostArrow', 'hint ghost', ok ? '✥' : '✖'), x, (o.userData.h || 2) + 1.0, z);
  }

  function sync(S, ui, now = performance.now()) {
    if (resize()) fit();
    stepGlide(now);
    buildGround(S);
    drawRoads(S);
    for (const b of S.buildings) if (b.id !== ui.moving) buildingSprite(S, b, ui, now);
    overlays(S, ui, now);
    drawGhost(S, ui, now);
    if (ui.tile) frame('sel', ui.tile[0], ui.tile[1], 1, 0xffffff);
    if (ui.hint && now < ui.hint.until) {
      const h = ui.hint; const [x, z] = cell(h.c + (h.size - 1) / 2, h.r + (h.size - 1) / 2);
      place(label('hint', 'hint', '👇'), x, 3 + Math.sin(now / 180) * 0.3, z);
      frame('hint', h.c, h.r, h.size, 0x3fb52a);
    }
    drawLabels(S);
    const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    updateWalkers(S, dt, now);
    moveClouds(dt);
    popGains(S, now);
    updateStars(dt);
    sweep();
    for (const o of anims) o.userData.tick(now);
    gl.render(scene, camera);
  }

  return {
    canvas: gl.domElement, sync, fit, pan, zoomAt, screenToTile, screenToGround, tileToScreen, centerOn, glideTo, popAt,
    resetGround: () => { groundKey = ''; overlayKey = ''; for (const [k, o] of pool) { objG.remove(o); pool.delete(k); } },
    get lod() { return lod; },
  };
}
