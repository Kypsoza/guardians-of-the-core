// Rendu 3D (Three.js) v4 : carte de 30 × 30 cases vue de 3/4 (caméra fixe, zoom limité). Terrains
// (forêts, collines, sable, Durance, gisements), décor instancié, zones à acheter dans le brouillard,
// routes posées par le joueur, bâtiments bas poly (Kenney City Kit Industrial + KayKit, CC0) qui
// changent d'apparence avec le niveau, calques de placement et de courant, camions décoratifs.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MAP_N, BUILDINGS, RES, SITES, TERRAIN, ZONES, ERAS, BONUSES } from './data.js';
import { TOWNS, ZONE_CENTER } from './world.js';
import * as G from './sim.js';

const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
export const TW = 128;
const N = MAP_N;
const T = 2;
const cell = (c, r) => [(c - N / 2 + 0.5) * T, (r - N / 2 + 0.5) * T];

const CITY = ['assets/models/city/', '.gltf'];
const SPACE = ['assets/models/space/', '.gltf'];
const IND = ['assets/models/ind/', '.glb'];
const MODELS = {
  road_straight: CITY, road_corner: CITY, road_tsplit: CITY, road_junction: CITY,
  building_A: CITY, building_B: CITY, building_C: CITY, building_D: CITY, building_H: CITY, streetlight: CITY, bush: CITY,
  drill_structure: SPACE, rocks_A: SPACE, rocks_B: SPACE, structure_low: SPACE, cargodepot_B: SPACE,
  containers_A: SPACE, cargo_A_stacked: SPACE,
};
for (const n of ['building-b', 'building-c', 'building-d', 'building-e', 'building-f', 'building-g', 'building-h', 'building-i',
  'building-j', 'building-k', 'building-l', 'building-m', 'building-n', 'building-o', 'building-q', 'building-r', 'building-s',
  'building-t', 'chimney-small', 'chimney-medium', 'chimney-large', 'detail-tank', 'detail-tank-large', 'windmill', 'windmill-low',
  'shipping-container-a', 'shipping-container-b', 'water-tower']) MODELS[n] = IND;
export const MODEL_FILES = MODELS;

export async function loadAssets(onProgress) {
  const loader = new GLTFLoader();
  const names = Object.keys(MODELS);
  const models = {};
  let done = 0;
  await Promise.all(names.map(async (n) => {
    const [dir, ext] = MODELS[n];
    models[n] = (await loader.loadAsync(`${dir}${n}${ext}`)).scene;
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

export async function createRenderer(host, assets) {
  const { models } = assets;
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  gl.setClearColor(0x6cc6f2, 1);
  gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
  gl.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(gl.domElement);
  const labels = document.createElement('div'); labels.className = 'labels3d';
  host.appendChild(labels);

  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xdff4ff, 0x6a9a4a, 1.6); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  const fitCache = new Map();
  function model(name, foot, { tint = null, rotY = 0 } = {}) {
    const key = `${name}|${foot}|${tint}|${rotY}`;
    if (!fitCache.has(key)) {
      const src = models[name].clone(true);
      src.rotation.y = rotY;
      const wrap = new THREE.Group(); wrap.add(src);
      const box = new THREE.Box3().setFromObject(wrap);
      const s = foot / Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
      src.scale.setScalar(s); src.position.set(-(box.max.x + box.min.x) / 2 * s, -box.min.y * s, -(box.max.z + box.min.z) / 2 * s);
      if (tint != null) src.traverse((k) => { if (k.isMesh) { k.material = k.material.clone(); k.material.color = new THREE.Color(tint); } });
      fitCache.set(key, wrap);
    }
    return shadows(fitCache.get(key).clone(true));
  }

  // --- Décor et pièces en code ---------------------------------------------------------------
  function tree(s, col = 0x3fae3a) {
    const g = new THREE.Group();
    g.add(mesh(geo('trunk', () => new THREE.CylinderGeometry(0.12, 0.16, 0.7, 8)), mat(0x8a5a32), 0, 0.35, 0));
    const top = mesh(geo('crown', () => new THREE.SphereGeometry(0.6, 14, 10)), mat(col), 0, 1.05, 0); top.scale.y = 1.15; g.add(top);
    g.scale.setScalar(s);
    return g;
  }
  function cypress(s) {
    const g = new THREE.Group();
    g.add(mesh(geo('cyTrunk', () => new THREE.CylinderGeometry(0.08, 0.1, 0.4, 6)), mat(0x8a5a32), 0, 0.2, 0));
    g.add(mesh(geo('cyTop', () => new THREE.ConeGeometry(0.32, 2, 10)), mat(0x2f8a3a), 0, 1.3, 0));
    g.scale.setScalar(s); return g;
  }
  function lavender() {
    const g = new THREE.Group();
    for (let k = -1; k <= 1; k += 1) {
      const row = mesh(geo('lav', () => new RoundedBoxGeometry(1.6, 0.35, 0.36, 2, 0.15)), mat(0x9b6ad8), 0, 0.18, k * 0.55);
      g.add(row);
    }
    return g;
  }
  function smoke(dark = false, y = 3) {
    const g = new THREE.Group(); const puffs = [];
    for (let k = 0; k < 3; k += 1) { const p = mesh(geo('puff', () => new THREE.SphereGeometry(0.34, 12, 9)), mat(dark ? 0x8d9199 : 0xf2f4f7)); p.castShadow = false; puffs.push(p); g.add(p); }
    g.userData.tick = (t) => puffs.forEach((p, k) => { const f = ((t / 2600) + k / 3) % 1; p.position.set(f * 0.6, y + f * 1.6, -f * 0.3); p.scale.setScalar(0.5 + f * 1.1); });
    return g;
  }
  function silo(color) {
    const g = new THREE.Group();
    g.add(mesh(geo('silo', () => new THREE.CylinderGeometry(0.42, 0.42, 1.6, 18)), mat(color), 0, 1, 0));
    g.add(mesh(geo('siloTop', () => new THREE.ConeGeometry(0.44, 0.4, 18)), mat(0xe8443a), 0, 2, 0));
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
  function wheel() {
    const g = new THREE.Group();
    const rim = mesh(geo('wheelRim', () => new THREE.TorusGeometry(0.8, 0.08, 8, 24)), mat(0x8a5a32)); g.add(rim);
    for (let k = 0; k < 8; k += 1) { const p = mesh(geo('paddle', () => new THREE.BoxGeometry(0.12, 0.5, 0.5)), mat(0xb07a42)); const a = (k / 8) * Math.PI * 2; p.position.set(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0); p.rotation.z = a; g.add(p); }
    g.userData.tick = (t) => { g.rotation.z = -t / 900; };
    return g;
  }
  function watermill(tier) {
    const g = new THREE.Group();
    g.add(mesh(geo('millBase', () => new RoundedBoxGeometry(3.2, 0.3, 3.2, 3, 0.1)), mat(0xb88a5a), 0, 0.15, 0));
    g.add(mesh(geo('millHouse', () => new RoundedBoxGeometry(1.6, 1.3, 1.5, 3, 0.1)), mat(0xf3e6cf), -0.4, 0.95, 0.2));
    const roof = mesh(geo('millRoof', () => new THREE.ConeGeometry(1.25, 0.9, 4)), mat(0xd8603a), -0.4, 2.05, 0.2); roof.rotation.y = Math.PI / 4; g.add(roof);
    const w = wheel(); w.position.set(0.85, 0.9, 0.2); w.rotation.y = Math.PI / 2; const holder = new THREE.Group(); holder.add(w); g.add(holder);
    if (tier >= 1) g.add(at(model(tier >= 2 ? 'windmill' : 'windmill-low', 1.2), -0.9, 0.3, -1));
    return g;
  }
  function dam(tier) {
    const g = new THREE.Group();
    g.add(mesh(geo('damWall', () => new RoundedBoxGeometry(3.8, 1.6, 0.9, 3, 0.12)), mat(0xd9dde3), 0, 0.8, 0.6));
    g.add(mesh(geo('damTop', () => new THREE.BoxGeometry(3.8, 0.12, 1.1)), mat(0x9aa3ad), 0, 1.66, 0.6));
    g.add(mesh(geo('damHouse', () => new RoundedBoxGeometry(1.2, 0.8, 0.9, 3, 0.1)), mat(0xffc93c), 1.1, 2.1, 0.6));
    for (let k = 0; k < 3; k += 1) { const f = mesh(geo('fall', () => new THREE.BoxGeometry(0.5, 1.2, 0.1)), mat(0xbfe9ff, { roughness: 0.1 }), -1.2 + k * 0.9, 0.7, 1.12); f.castShadow = false; g.add(f); }
    if (tier >= 2) g.add(at(model('chimney-small', 0.6), -1.3, 1.7, 0.4));
    return g;
  }
  function coolingTower() { return model('chimney-large', 1.4); }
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

  // Tokamak (ITER, DEMO) selon l'avancement : 0 fosse, 1 cryostat, 2 aimants, 3 allumé.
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

  function depositRocks(res, i) { return model(i % 2 ? 'rocks_A' : 'rocks_B', 1.7, { tint: RES[res]?.color ?? 0x999999 }); }
  function box(w, h, d, color, x = 0, y = 0, z = 0, r = 0.08) { return mesh(geo(`bx${w}|${h}|${d}|${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r)), mat(color), x, y + h / 2, z); }
  function roofed(w, h, d, wall, roof) {
    const g = new THREE.Group(); g.add(box(w, h, d, wall));
    const rf = mesh(geo(`roof${w}|${d}`, () => new THREE.ConeGeometry(Math.max(w, d) * 0.74, 0.8, 4)), mat(roof), 0, h + 0.4, 0); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); g.add(rf);
    return g;
  }
  function logs() { const g = new THREE.Group(); for (let k = 0; k < 3; k += 1) { const l = mesh(geo('log', () => new THREE.CylinderGeometry(0.22, 0.22, 1.5, 10)), mat(0xb9773e)); l.rotation.z = Math.PI / 2; l.position.set(0, 0.22 + (k === 2 ? 0.38 : 0), (k === 2 ? 0 : k - 0.5) * 0.46); g.add(l); } return g; }
  function planks() { const g = new THREE.Group(); for (let k = 0; k < 4; k += 1) g.add(box(1.3, 0.12, 0.5, 0xe7b46a, 0, k * 0.13, 0, 0.02)); return g; }
  function field() { const g = new THREE.Group(); g.add(box(3.2, 0.08, 2, 0x9a6a3a, 0, 0, 0, 0.02)); for (let k = -1; k <= 1; k += 1) g.add(box(3, 0.35, 0.42, 0xf2c14e, 0, 0.05, k * 0.6, 0.15)); return g; }
  function pile(color, s = 1) { const p = mesh(geo('pile', () => new THREE.ConeGeometry(0.9, 0.9, 10)), mat(color), 0, 0.45, 0); p.scale.setScalar(s); return p; }
  function fusionMini() { const t = tokamak(3); t.scale.setScalar(0.62); return t; }

  // Bâtiments à l'échelle d'un emplacement 2 × 2 (réduits ensuite à une case).
  function buildingModel(S, b) {
    const tier = G.tierOf(b);
    const g = new THREE.Group();
    const add = (o, x = 0, z = 0, y = 0) => { o.position.set(x, y, z); g.add(o); return o; };
    const props = (n) => { const spots = [[1.4, 1.4], [-1.4, 1.4], [1.4, -1.4]]; for (let k = 0; k < Math.min(n, 3); k += 1) add(model(k % 2 ? 'shipping-container-a' : 'detail-tank', 0.8), ...spots[k]); };
    const T4 = (list) => list[Math.min(list.length - 1, tier)];
    switch (b.type) {
      case 'entrepot': add(model('cargodepot_B', 3.2)); add(model('containers_A', 1.3), 1.2, 1.2); break;
      case 'scierie': add(roofed(1.8, 1.1, 1.4, 0xd59b5b, 0xc0492f), -0.5, -0.4); add(logs(), 0.8, 0.8); add(tree(0.9), 1.2, -1.1); if (tier >= 1) add(logs(), -0.9, 1.1); break;
      case 'carriere': add(depositRocks('pierre', 1)); add(model('structure_low', 1.3 + tier * 0.2), 0.4, 0.3, 0.1); props(tier); break;
      case 'menuiserie': add(roofed(2.2, 1.3, 1.6, 0xf3e6cf, 0x8a5a32), -0.3, -0.3); add(planks(), 1, 1.1); if (tier >= 1) add(model('chimney-small', 0.5), -1.1, -1); break;
      case 'moulin': add(watermill(tier)); break;
      case 'pylone': { const p = pylon(4.4); p.scale.set(1.6, 1, 1.6); add(p); break; }
      case 'ferme': add(field(), 0, 0.7); add(roofed(1.4, 1, 1.2, 0xe8443a, 0xf3e6cf), -0.9, -1); add(silo(0xf3e6cf), 1.1, -1.1); break;
      case 'boulangerie': add(roofed(2, 1.3, 1.6, 0xffe0b0, 0xd8603a)); add(model('chimney-small', 0.5), 0.8, -0.8, 1.3); add(smoke(false, 2.6), 0.8, -0.8); break;
      case 'sabliere': add(pile(0xf1c75b, 1.2), -0.5, 0.3); add(model('structure_low', 1.4), 0.8, -0.6); break;
      case 'cimenterie': add(model(T4(['building-j', 'building-c', 'building-l', 'building-n']), 2.6 + tier * 0.2), -0.3, 0.3); add(silo(0xd8d4cc), 1.3, -1.2); if (tier >= 1) add(silo(0xd8d4cc), 1.3, 0.1); break;
      case 'mine_fer': case 'mine_charbon': case 'mine_cuivre': case 'mine_uranium': case 'mine_niobium': case 'mine_lithium':
        add(depositRocks(G.outRes(b), 0)); add(model('drill_structure', 1.5 + tier * 0.2), 0.1, 0.1, 0.1); props(tier);
        if (tier >= 2) add(model('chimney-small', 0.6), -1.2, -1.2);
        break;
      case 'acierie': add(model(T4(['building-e', 'building-b', 'building-f', 'building-r']), 3 + tier * 0.15)); add(smoke(false, 2.6), 0.8, -0.8); break;
      case 'centrale_charbon': add(model('building-m', 2.8)); add(model('chimney-medium', 0.9), 1.4, -1.3); add(smoke(true, 3.4), 1.4, -1.3);
        if (tier >= 1) { add(model('chimney-medium', 0.9), -1.4, -1.3); add(smoke(true, 3.4), -1.4, -1.3); } break;
      case 'atelier': add(model(T4(['building-h', 'building-d', 'building-k', 'building-t']), 2.8)); add(model('shipping-container-b', 0.9), 1.4, 1.4); break;
      case 'barrage': add(dam(tier)); break;
      case 'trefilerie': add(model(T4(['building-i', 'building-h', 'building-k', 'building-t']), 3 + tier * 0.15)); add(coil(0xffd23a, 0.4, 0.15), 1.4, -1.3, 0.55).rotation.y = Math.PI / 4; break;
      case 'usine_combustible': add(model('building-q', 2.6), -0.3, 0.3); add(model('detail-tank', 1), 1.2, -1.1); add(coil(0x7ad13b, 0.3, 0.12), -1.3, -1.3, 0.4); break;
      case 'centrale_fission': add(coolingTower(), -0.8, -0.8); add(model(T4(['building-g', 'building-g', 'building-o', 'building-d']), 1.8), 0.9, 0.9);
        if (tier >= 1) add(coolingTower(), 0.9, -1); add(smoke(false, 2.6), -0.8, -0.8); break;
      case 'verrerie': add(model('building-k', 2.8)); add(model('chimney-small', 0.6), 1.3, -1.3); add(smoke(false, 2.4), 1.3, -1.3); break;
      case 'electronique': add(model(T4(['building-t', 'building-o', 'building-g', 'building-d']), 3)); break;
      case 'usine_supra': add(model('building-s', 2.8)); add(coil(0x5ab0ff, 0.5, 0.18), 1.3, -1.2, 0.7).rotation.y = Math.PI / 4; break;
      case 'bobinage': add(model(T4(['building-s', 'building-k', 'building-h', 'building-d']), 3 + tier * 0.1)); add(coil(0xff7a2f, 0.55, 0.2), 1.3, -1.2, 0.75).rotation.y = Math.PI / 4; break;
      case 'usine_deuterium': add(model('building-q', 2.4), -0.5, 0.4); add(model('detail-tank-large', 1.2), 1.1, -1); break;
      case 'usine_tritium': add(model('building-l', 2.6), -0.4, 0.4); add(model('detail-tank-large', 1.2, { tint: 0xff6ad5 }), 1.1, -1); break;
      case 'centrale_fusion': add(fusionMini()); break;
      case 'chantier': add(chantierModel(S)); break;
      default: add(box(3, 1, 3, 0xcccccc));
    }
    const bx = new THREE.Box3().setFromObject(g);
    g.userData.h = Math.min(6, bx.max.y);
    return g;
  }
  function chantierModel(S) {
    const st = G.curStage(S) || G.stages(S)[G.stages(S).length - 1];
    const done = !G.curStage(S);
    const key = st.model;
    const g = new THREE.Group();
    g.add(mesh(geo('chPad', () => new RoundedBoxGeometry(7.6, 0.2, 7.6, 4, 0.08)), mat(0xe3cf9f), 0, 0.1, 0));
    const add = (o, x = 0, z = 0, y = 0.2) => { o.position.set(x, y, z); g.add(o); return o; };
    if (key === 'poste') {
      add(transformer(), -1.2, -0.6); add(transformer(), 0.2, -0.6); add(transformer(), -1.2, 0.8);
      add(pylon(3.4), 2.2, -2.2); add(pylon(3.4), 2.2, 2.2); add(model('building-j', 2.2), 1.2, 1.2);
    } else if (key === 'usine') {
      add(model('building-f', 4.4)); add(model('chimney-medium', 1), 2.4, -2.2); add(smoke(true, 3.6), 2.4, -2.2);
    } else if (key === 'rapsodie') {
      add(dome(), -0.6, 0); add(model('building-g', 2.2), 2.2, 1.8); add(coolingTower(), 2.3, -2.2);
    } else if (key === 'toresupra') {
      const tk = tokamak(S.stage % 2 === 1 || done ? 3 : 2); tk.scale.setScalar(0.85); add(tk); add(model('building-o', 2), 2.6, 2.6);
    } else {
      const demo = key.startsWith('demo');
      const step = Number(key.slice(-1)) + (done ? 1 : 0);
      const tk = tokamak(demo ? 2 + Math.min(1, step) : Math.min(3, step), demo); tk.scale.setScalar(demo ? 1.35 : 1.25); add(tk);
    }
    if (!done) add(crane(), -3, -3);
    return g;
  }

  // --- Véhicules en code : chargement visible -------------------------------------------------------
  const VEH_STYLE = {
    chariot: { len: 0.9, w: 0.55, col: 0xffc21a, cab: 0x3a3f4a },
    camionnette: { len: 1.2, w: 0.62, col: 0xffffff, cab: 0x2bb0f2 },
    camion: { len: 1.6, w: 0.72, col: 0xff7a2f, cab: 0xe8443a },
    semi: { len: 2.1, w: 0.78, col: 0xd9dde3, cab: 0x4a8cff },
  };
  function vehicleModel(id) {
    const st = VEH_STYLE[id]; const g = new THREE.Group();
    const L = st.len; const W = st.w;
    g.add(mesh(geo(`vbed${id}`, () => new RoundedBoxGeometry(W, 0.22, L, 2, 0.06)), mat(0x3a3f4a), 0, 0.22, 0));
    g.add(mesh(geo(`vcab${id}`, () => new RoundedBoxGeometry(W * 0.95, 0.42, L * 0.32, 3, 0.1)), mat(st.cab), 0, 0.5, L * 0.32));
    g.add(mesh(geo(`vwin${id}`, () => new THREE.BoxGeometry(W * 0.8, 0.16, 0.04)), mat(0xbfe9ff, { roughness: 0.2 }), 0, 0.58, L * 0.48));
    for (const s of [-1, 1]) for (const z of [-L * 0.3, L * 0.3]) {
      const wh = mesh(geo('vwheel', () => new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12)), mat(0x1f2329), s * W * 0.5, 0.12, z); wh.rotation.z = Math.PI / 2; g.add(wh);
    }
    const cargo = new THREE.Group(); cargo.position.set(0, 0.33, -L * 0.15); g.add(cargo); g.userData.cargo = cargo;
    g.userData.L = L;
    return g;
  }
  function setCargo(o, v) {
    const cargo = o.userData.cargo;
    const n = v.load > 0 ? Math.max(1, Math.min(3, Math.ceil((3 * v.load) / v.cap))) : 0;
    const key = `${v.job?.res}:${n}`;
    if (cargo.userData.key === key) return;
    cargo.userData.key = key; cargo.clear();
    if (!n) return;
    const col = RES[v.job.res]?.color ?? 0xffffff;
    const L = o.userData.L;
    for (let k = 0; k < n; k += 1) {
      const box = mesh(geo('crate', () => new RoundedBoxGeometry(0.34, 0.3, 0.34, 2, 0.06)), mat(col));
      box.position.set(0, 0.15, (k - (n - 1) / 2) * Math.min(0.38, (L * 0.55) / n)); cargo.add(box);
    }
  }

  // --- Sol : terrains, décor instancié, zones à acheter -----------------------------------------------
  const groundG = new THREE.Group(); scene.add(groundG);
  const island = mesh(new RoundedBoxGeometry(N * T + 1.2, 3, N * T + 1.2, 6, 0.9), mat(0x8a5a32), 0, -1.6, 0); island.castShadow = false;
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x58cc32, roughness: 0.8 });
  const grassTop = mesh(new RoundedBoxGeometry(N * T + 0.8, 0.5, N * T + 0.8, 6, 0.3), grassMat, 0, -0.25, 0); grassTop.castShadow = false;
  scene.add(island, grassTop);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat(0x3fb4f0, { roughness: 0.3 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -2.4; sea.receiveShadow = true; scene.add(sea);

  const roadPiece = { straight: ['road_straight', ['N', 'S']], corner: ['road_corner', ['E', 'S']], tsplit: ['road_tsplit', ['N', 'S', 'E']], junction: ['road_junction', ['N', 'S', 'E', 'W']] };
  const ORDER = ['E', 'N', 'W', 'S'];
  function roadFor(set) {
    const n = set.size;
    const pieces = n >= 4 ? ['junction'] : n === 3 ? ['tsplit'] : n === 2 ? ['straight', 'corner'] : ['straight'];
    for (const p of pieces) {
      for (let k = 0; k < 4; k += 1) {
        const dirs = roadPiece[p][1].map((d) => ORDER[(ORDER.indexOf(d) + k) % 4]);
        const want = n <= 1 ? (set.has('E') || set.has('W') ? ['E', 'W'] : ['N', 'S']) : [...set];
        if (dirs.length === want.length && want.every((d) => dirs.includes(d))) return [roadPiece[p][0], k];
      }
    }
    return ['road_junction', 0];
  }
  const TILE_COL = { foret: 0x3f9e3a, colline: 0xa9b86a, sable: 0xe8cf8f, eau: 0x2bb0f2, ville: 0xd9d2c4, ore: 0xb9b2a4 };
  const rockGeo = geo('rock', () => new THREE.DodecahedronGeometry(0.5, 0));
  let groundKey = '';
  function buildGround(S) {
    const occ = G.net(S).occ;
    const key = `${S.site}|${S.zones.join(',')}|${S.tiles.reduce((n, t) => n + (t.obs ? 1 : 0), 0)}|${[...occ.keys()].length}|${S.buildings.length}|${S.rev}`;
    if (key === groundKey) return;
    groundKey = key;
    groundG.clear();
    const site = SITES[S.site] || SITES.cadarache;
    grassMat.color.setHex(site.ground);
    const tiles = { checker: [], fog: [] }; const trees = []; const rocks = []; const ores = {}; const bushes = []; const stumps = [];
    for (let r = 0; r < N; r += 1) {
      for (let c = 0; c < N; c += 1) {
        const t = S.tiles[r * N + c]; const [x, z] = cell(c, r); const h = hash(c, r);
        const kind = TERRAIN[t.t]?.ore ? 'ore' : t.t;
        if (kind === 'herbe') { if ((c + r) % 2) tiles.checker.push([x, z]); } else (tiles[kind] ||= []).push([x, z]);
        const busy = occ.has(r * N + c);
        if (busy || t.road) continue;
        if (t.t === 'foret') for (let k = 0; k < 3; k += 1) trees.push([x + (hash(c + k, r) - 0.5) * 1.2, z + (hash(c, r + k * 3) - 0.5) * 1.2, 0.55 + hash(c + k, r + 1) * 0.45, h < 0.3 ? 0x2f8a3a : 0x3fae3a]);
        else if (t.t === 'colline') for (let k = 0; k < 2; k += 1) rocks.push([x + (hash(c + k, r + 2) - 0.5) * 1, z + (hash(c + 5, r + k) - 0.5) * 1, 0.8 + hash(c, r + k) * 0.7, 0x9a9488]);
        else if (TERRAIN[t.t]?.ore) { const res = TERRAIN[t.t].ore; for (let k = 0; k < 3; k += 1) (ores[res] ||= []).push([x + (hash(c + k, r + 4) - 0.5) * 1.2, z + (hash(c + 3, r + k) - 0.5) * 1.2, 0.45 + hash(c + k, r) * 0.4]); }
        if (t.obs === 'rocher') rocks.push([x, z, 1.5, 0x8d8a84]);
        else if (t.obs === 'buisson') bushes.push([x, z]);
        else if (t.obs === 'souche') stumps.push([x, z]);
      }
    }
    const inst = (list, g, m, y, recv = true, cast = false) => {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(g, m, list.length); im.receiveShadow = recv; im.castShadow = cast;
      const mx = new THREE.Matrix4();
      list.forEach(([x, z], i) => { mx.makeTranslation(x, y, z); im.setMatrixAt(i, mx); });
      groundG.add(im); return im;
    };
    const shade = new THREE.Color(site.ground).multiplyScalar(0.93).getHex();
    const tileG = geo('tileB', () => new THREE.BoxGeometry(T, 0.04, T));
    inst(tiles.checker, tileG, mat(shade), 0.0);
    for (const k of ['foret', 'colline', 'sable', 'ville', 'ore']) inst(tiles[k] || [], tileG, mat(TILE_COL[k]), 0.005);
    inst(tiles.eau || [], geo('waterTile', () => new THREE.BoxGeometry(T, 0.06, T)), mat(0x2bb0f2, { roughness: 0.2 }), 0.01);
    // Brouillard léger sur les zones à acheter (un bloc par zone)
    const fogMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, transparent: true, opacity: 0.5, roughness: 1, depthWrite: false });
    for (let zn = 0; zn < 9; zn += 1) {
      if (G.zoneOwned(S, zn)) continue;
      const [cc, rr] = ZONE_CENTER(zn); const [x, z] = cell(cc, rr);
      const f = new THREE.Mesh(geo('fogZone', () => new RoundedBoxGeometry(10 * T - 0.1, 0.5, 10 * T - 0.1, 2, 0.12)), fogMat); f.position.set(x, 0.25, z); f.renderOrder = 2; groundG.add(f);
    }
    // Décor instancié (rapide à refaire quand on construit)
    const mx = new THREE.Matrix4(); const q = new THREE.Quaternion(); const sc = new THREE.Vector3(); const p = new THREE.Vector3(); const col = new THREE.Color();
    const scatter = (list, g, m, yOf, sOf, colOf) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(g, m, list.length); im.castShadow = true; im.receiveShadow = true;
      list.forEach((it, i) => { const s = sOf(it); sc.set(s, s * (it.sy || 1), s); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (it[0] * 7.3) % 6.28); p.set(it[0], yOf(it, s), it[1]); mx.compose(p, q, sc); im.setMatrixAt(i, mx); if (colOf) im.setColorAt(i, col.setHex(colOf(it))); });
      groundG.add(im);
    };
    scatter(trees, geo('trunk', () => new THREE.CylinderGeometry(0.12, 0.16, 0.7, 8)), mat(0x8a5a32), (it, s) => 0.35 * s, (it) => it[2]);
    scatter(trees, geo('crownT', () => new THREE.SphereGeometry(0.6, 12, 9)), mat(0xffffff), (it, s) => 1.05 * s, (it) => it[2], (it) => it[3]);
    scatter(rocks, rockGeo, mat(0xffffff, { flatShading: true }), (it, s) => 0.2 * s, (it) => it[2], (it) => it[3]);
    for (const [res, list] of Object.entries(ores)) scatter(list, rockGeo, mat(RES[res].color, { flatShading: true, roughness: 0.5 }), (it, s) => 0.25 * s, (it) => it[2]);
    scatter(bushes.flatMap(([x, z]) => [[x - 0.3, z], [x + 0.3, z + 0.2], [x, z - 0.3]]), geo('bushS', () => new THREE.SphereGeometry(0.42, 10, 8)), mat(0x5fbf3a), (it, s) => 0.3 * s, () => 1);
    scatter(stumps, geo('stump', () => new THREE.CylinderGeometry(0.35, 0.42, 0.45, 10)), mat(0x9a6a3a), () => 0.22, () => 1);
    // Villages : quelques maisons
    for (const tw of TOWNS) {
      const houses = ['building_A', 'building_C', 'building_D', 'building_H', 'building_B'];
      for (let k = 0; k < 5; k += 1) {
        const [x, z] = cell(tw.c + [0.2, 1.8, 0.4, 1.9, 1][k], tw.r + [0.3, 0.2, 1.8, 1.7, 1][k]);
        const m = model(houses[k], 1.5, { rotY: (k % 4) * Math.PI / 2 }); m.position.set(x, 0, z); groundG.add(m);
      }
    }
  }
  // Routes : un modèle par case, gardé tant que la forme ne change pas.
  function drawRoads(S) {
    const nt = G.net(S);
    for (let i = 0; i < S.tiles.length; i += 1) {
      const t = S.tiles[i]; if (!t.road) continue;
      const c = i % N; const r = Math.floor(i / N); const set = new Set();
      const isR = (cc, rr) => { const x = G.tileAt(S, cc, rr); if (!x) return false; if (x.road) return true; const bid = nt.occ.get(rr * N + cc); return bid != null && BUILDINGS[G.byId(S, bid)?.type]?.kind === 'warehouse'; };
      if (isR(c + 1, r)) set.add('E'); if (isR(c - 1, r)) set.add('W'); if (isR(c, r + 1)) set.add('S'); if (isR(c, r - 1)) set.add('N');
      const [name, k] = roadFor(set); const ok = nt.roadOk.has(i);
      get(`road${i}:${name}:${k}:${ok}`, () => {
        const m = models[name].clone(true); m.rotation.y = (k * Math.PI) / 2; const [x, z] = cell(c, r); m.position.set(x, 0.02, z);
        m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; if (!ok) { o.material = o.material.clone(); o.material.color = new THREE.Color(0xd9a0a0); } } });
        return m;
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
  function project(x, y, z) { v3.set(x, y, z).project(camera); return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H }; }
  function place(el, x, y, z) {
    const p = project(x, y, z);
    const off = p.x < -80 || p.y < -80 || p.x > W + 80 || p.y > H + 80;
    el.style.display = off ? 'none' : '';
    if (!off) el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
  }
  const img = (res) => `<img src="${RES[res].img}" alt="" />`;

  // --- Carte vivante : ouvriers sur les routes et au travail, nuages, gains ----------------------------------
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

  // --- Bâtiments ---------------------------------------------------------------------------------------
  const SCALE1 = 0.6;
  function buildingSprite(S, b, ui) {
    const d = BUILDINGS[b.type];
    const tier = b.type === 'chantier' ? `${G.curStage(S)?.model ?? 'end'}:${S.stage}:${!!S.stageBusy}` : G.tierOf(b);
    const key = `b${b.id}:${b.type}:${tier}`;
    const ctr = G.center(b); const [x, z] = cell(ctr.c, ctr.r);
    const sc = b.type === 'chantier' ? 0.78 : SCALE1;
    const o = get(key, () => { const g = new THREE.Group(); const m = buildingModel(S, b); m.scale.setScalar(sc); g.add(m); g.userData.h = (m.userData.h || 2) * sc; g.position.set(x, 0, z); g.userData.bid = b.id; return g; });
    o.userData.c = b.c; o.userData.r = b.r;
    const k = b.busy && !b.busy.kind ? Math.max(0.15, 1 - b.busy.left / b.busy.total) : 1;
    o.scale.set(1, k, 1);
    const h = (o.userData.h || 1.5) * k;
    const sel = ui.selected === b.id;
    if (b.busy) {
      const pct = Math.round(Math.max(0, Math.min(1, 1 - b.busy.left / b.busy.total)) * 100);
      const el = label(`${key}:work`, 'work', `<b>${b.busy.kind ? '⬆' : '🔨'} ${Math.ceil(b.busy.left)} s</b><i><i style="width:${pct}%"></i></i>`); el.dataset.bid = b.id;
      place(el, x, h + 0.5, z);
      if (!b.busy.kind) { for (let k2 = 0; k2 < 2; k2 += 1) { const w = get(`bw${b.id}:${k2}`, () => workerModel(b.id + k2)); w.position.set(x + (k2 ? 0.8 : -0.8), Math.max(0, Math.sin(performance.now() / 150 + k2 * 2)) * 0.1, z + 0.8); w.rotation.y = Math.PI; } }
      return;
    }
    if (b.type === 'chantier') {
      const st = G.curStage(S);
      if (S.stageBusy) { const pct = Math.round((1 - S.stageBusy.left / S.stageBusy.total) * 100); const el = label('chantier', 'chantier', `<b>🏗️ ${esc(st.name)}</b><i><i style="width:${pct}%"></i></i>`); el.dataset.bid = b.id; place(el, x, 0.6, z + 3.4); }
      else if (st) { const ready = G.stageReady(S); const el = label('chantier', `chantier${ready ? ' ready' : ''}`, `<b>${ready ? '✅ Prêt : touche pour payer' : esc(st.name)}</b>`); el.dataset.bid = b.id; place(el, x, 0.6, z + 3.4); }
      return;
    }
    const alert = alertOf(S, b, d);
    const bob = Math.sin(performance.now() / 300 + b.id) * 0.1;
    if (alert) { const el = label(`${key}:st`, `st ${alert[0]}`, alert[1]); el.dataset.bid = b.id; place(el, x, h + 0.5 + bob, z); }
    else if (lod !== 'far' && G.canAfford(S, G.upgradeCost(S, b)) && d.kind !== 'pylon' && d.kind !== 'warehouse') { const el = label(`${key}:up`, 'up', '⬆'); el.dataset.bid = b.id; place(el, x + 0.6, h + 0.2 + bob, z - 0.6); }
    if (lod === 'close' || sel) place(label(`${key}:lv`, 'lvl', `Nv ${b.lvl}`), x, 0.1, z + 1.1);
  }
  function alertOf(S, b, d) {
    const x = G.status(S, b);
    if (!x) return null;
    if (!x.conn) return ['bad', '🛣️'];
    if (!x.cov) return ['bad', '🔌'];
    if (x.miss && x.eIn < 0.95) return ['bad', `${img(x.miss)}!`];
    if (d.kw && x.pr < 0.95) return ['warn', '⚡'];
    return null;
  }

  // --- Calques : cases valides, couverture électrique, cercle sélectionné ----------------------------------
  const okMat = new THREE.MeshBasicMaterial({ color: 0x5fe34a, transparent: true, opacity: 0.55, depthWrite: false });
  const powMat = new THREE.MeshBasicMaterial({ color: 0xffc800, transparent: true, opacity: 0.42, depthWrite: false });
  const gridMat = new THREE.LineBasicMaterial({ color: 0x2a1f14, transparent: true, opacity: 0.18 });
  let overlayKey = ''; const overlayG = new THREE.Group(); scene.add(overlayG);
  function overlays(S, ui, now) {
    const plc = ui.place || null;
    const showPow = plc && (BUILDINGS[plc].kw || ['power', 'pylon'].includes(BUILDINGS[plc].kind));
    const selB = ui.selected ? G.byId(S, ui.selected) : null;
    const selPow = selB && ['power', 'pylon'].includes(BUILDINGS[selB.type].kind);
    const key = `${plc}|${S.rev}|${showPow}|${selPow ? selB.id : ''}|${S.zones.length}`;
    okMat.opacity = 0.35 + Math.sin(now / 250) * 0.15;
    if (key === overlayKey) return;
    overlayKey = key; overlayG.clear();
    const quad = geo('ovq', () => new THREE.BoxGeometry(T * 0.92, 0.03, T * 0.92));
    const put = (list, m, y) => { if (!list.length) return; const im = new THREE.InstancedMesh(quad, m, list.length); const mx = new THREE.Matrix4(); list.forEach(([c, r], i) => { const [x, z] = cell(c, r); mx.makeTranslation(x, y, z); im.setMatrixAt(i, mx); }); overlayG.add(im); };
    if (plc) {
      put(G.validTiles(S, plc), okMat, 0.07);
      // Grille visible en mode construire, sur les zones possédées
      const pts = [];
      for (const z of S.zones) {
        const c0 = (z % 3) * 10; const r0 = Math.floor(z / 3) * 10; const [x0, z0] = cell(c0 - 0.5, r0 - 0.5);
        for (let k = 0; k <= 10; k += 1) { pts.push(x0 + k * T, 0.06, z0, x0 + k * T, 0.06, z0 + 10 * T); pts.push(x0, 0.06, z0 + k * T, x0 + 10 * T, 0.06, z0 + k * T); }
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

  // --- Camions décoratifs et ouvriers sur les routes -----------------------------------------------------
  const walkers = [];
  let roadList = []; let roadKey = '';
  const isRoadT = (S, c, r) => c >= 0 && r >= 0 && c < N && r < N && S.tiles[r * N + c].road;
  function updateWalkers(S, dt, now) {
    const k = `${S.site}|${S.rev}`;
    if (k !== roadKey) { roadKey = k; roadList = []; for (let i = 0; i < S.tiles.length; i += 1) if (S.tiles[i].road) roadList.push([i % N, Math.floor(i / N)]); for (let i = walkers.length - 1; i >= 0; i -= 1) if (!isRoadT(S, walkers[i].nc, walkers[i].nr)) walkers.splice(i, 1); }
    const want = Math.min(12, Math.floor(roadList.length / 4));
    while (walkers.length < want && roadList.length) {
      const [c, r] = roadList[Math.floor(Math.random() * roadList.length)];
      const truck = walkers.length % 2 === 0;
      walkers.push({ c, r, pc: c, pr: r, nc: c, nr: r, t: 1, speed: truck ? 0.9 + Math.random() * 0.4 : 0.5 + Math.random() * 0.3, side: truck ? 1 : (Math.random() < 0.5 ? 1 : -1), ph: Math.random() * 6, i: walkers.length + Math.floor(Math.random() * 1000), truck, model: ['chariot', 'camionnette', 'camion'][Math.min(2, Math.floor(G.era(S) / 2))] });
    }
    while (walkers.length > want) walkers.pop();
    for (const w of walkers) {
      const o = w.truck ? get(`truck${w.i}:${w.model}`, () => { const v = vehicleModel(w.model); setCargo(v, { load: 1, cap: 1, job: { res: G.knownRes(S).slice(-1)[0] || 'bois' } }); return v; }) : get(`walker${w.i}`, () => workerModel(w.i));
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
      const c = w.pc + dc * w.t - dr * w.side * (w.truck ? 0.2 : 0.38); const r = w.pr + dr * w.t + dc * w.side * (w.truck ? 0.2 : 0.38);
      const [x, z] = cell(c, r);
      w.ph += dt * 10;
      o.position.set(x, w.truck ? 0.06 : Math.abs(Math.sin(w.ph)) * 0.05, z);
      if (dc || dr) o.rotation.y = Math.atan2(dc, dr);
      if (!w.truck) o.userData.body.rotation.z = Math.sin(w.ph) * 0.08;
      o.scale.setScalar(w.truck ? 0.8 : 0.9);
    }
    // Ouvriers autour du grand chantier
    const ch = G.find(S, 'chantier');
    if (ch && G.curStage(S)) {
      const ctr = G.center(ch); const [x, z] = cell(ctr.c, ctr.r);
      for (let k = 0; k < (S.stageBusy ? 5 : 2); k += 1) {
        const o = get(`work${ch.id}:${k}`, () => workerModel(ch.id + k));
        const a = (k / 5) * Math.PI - Math.PI / 4 + 0.4;
        o.position.set(x + Math.cos(a) * 2.9, Math.max(0, Math.sin(now / 180 + k * 2)) * 0.08, z + Math.sin(a) * 2.9);
        o.rotation.y = Math.atan2(x - o.position.x, z - o.position.z);
        o.userData.body.rotation.x = Math.sin(now / 160 + k) * 0.25;
      }
    }
  }

  // --- Gains qui sautent ---------------------------------------------------------------------------------
  const pops = []; let popSeq = 0; const lastMade = new Map();
  function popAt(c, r, html) { const [x, z] = cell(c, r); pops.push({ key: `pop${popSeq++}`, x, z, y: 1.4, t0: performance.now(), html }); }
  function popGains(S, now) {
    for (const b of S.buildings) {
      const res = G.outRes(b);
      if (!res) continue;
      const prev = lastMade.get(b.id);
      if (prev == null || b.made < prev.v) { lastMade.set(b.id, { v: b.made, acc: 0, at: now }); continue; }
      prev.acc += b.made - prev.v; prev.v = b.made;
      if (now - prev.at > 3000) {
        if (prev.acc >= 1 && lod !== 'far') { const ctr = G.center(b); const [x, z] = cell(ctr.c, ctr.r); pops.push({ key: `pop${popSeq++}`, x, z, y: 1.8, t0: now, html: `+${fmtN(prev.acc)}${img(res)}` }); }
        prev.acc = 0; prev.at = now;
      }
    }
    for (let i = pops.length - 1; i >= 0; i -= 1) {
      const p = pops[i]; const k = (now - p.t0) / 1400;
      if (k >= 1) { pops.splice(i, 1); continue; }
      const el = label(p.key, 'pop', p.html);
      place(el, p.x, p.y + k * 1.4, p.z);
      el.style.opacity = String(k < 0.15 ? k / 0.15 : 1 - Math.max(0, (k - 0.6) / 0.4));
    }
  }
  const fmtN = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : String(Math.floor(n)));

  // --- Zones, villages, bonus ----------------------------------------------------------------------------
  function drawLabels(S, ui) {
    for (let z = 0; z < 9; z += 1) {
      if (G.zoneOwned(S, z)) continue;
      const [cc, rr] = ZONE_CENTER(z); const [x, zz] = cell(cc, rr);
      const buy = G.zoneBuyable(S, z);
      if (lod === 'close' && !buy) continue;
      const el = label(`zone${z}`, `zone${buy ? ' buy' : ''}`, buy ? `🛒 ${esc(ZONES[z].name)}` : `🔒 ${esc(ZONES[z].name)}<small>${esc(ERAS[ZONES[z].era].name)}</small>`);
      el.dataset.zone = z; place(el, x, 1.4, zz);
    }
    if (lod !== 'far') for (const tw of TOWNS) { if (!G.zoneOwned(S, G.zoneOf(tw.c, tw.r))) continue; const [x, z] = cell(tw.c + 1, tw.r + 1); place(label(`town${tw.id}`, 'name town', `🏘️ ${esc(tw.name)}`), x, 2.2, z); }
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
      for (const [px, pz, ry] of [[0, -L / 2, 0], [0, L / 2, 0], [-L / 2, 0, Math.PI / 2], [L / 2, 0, Math.PI / 2]]) { const b = new THREE.Mesh(bar, m); b.position.set(px, 0.2, pz); b.rotation.y = ry; g.add(b); }
      return g;
    });
    const [x, z] = cell(c + (size - 1) / 2, r + (size - 1) / 2);
    o.position.set(x, 0, z);
  }
  // Nuages décoratifs qui passent (et leur ombre)
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 3; i += 1) {
    const g = new THREE.Group(); g.scale.setScalar(0.7);
    for (let k = 0; k < 4; k += 1) { const p = mesh(geo('cloud', () => new THREE.SphereGeometry(1, 14, 10)), cloudMat); p.position.set(k * 1.1 - 1.6, Math.sin(k) * 0.3, (k % 2) * 0.6); p.scale.setScalar(0.9 + (k % 3) * 0.35); p.receiveShadow = false; g.add(p); }
    g.position.set(-30 + i * 22, 16 + (i % 2) * 2, -18 + i * 13); scene.add(g); clouds.push(g);
  }
  function moveClouds(dt) { for (const c of clouds) { c.position.x += dt * 0.7; c.position.z += dt * 0.35; if (c.position.x > 40) { c.position.x = -40; c.position.z = -30 + Math.random() * 30; } } }

  // --- Caméra fixe, zoom limité -----------------------------------------------------------------------------
  let W = 1; let H = 1;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 500);
  const cam = { tx: 0, tz: 0, half: 10, angle: Math.PI / 4, min: 5, max: 20, base: 10 };
  const DIST = 60; const ELEV = 40;
  let lod = 'mid';
  function applyCamera() {
    const asp = W / H;
    camera.left = -cam.half * asp; camera.right = cam.half * asp; camera.top = cam.half; camera.bottom = -cam.half;
    camera.position.set(cam.tx + Math.sin(cam.angle) * DIST, ELEV, cam.tz + Math.cos(cam.angle) * DIST);
    camera.lookAt(cam.tx, 0, cam.tz);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const ext = cam.half * Math.max(asp, 1) * 1.6 + 4;
    Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 160 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.position.set(cam.tx - 22, 45, cam.tz + 14); sun.target.position.set(cam.tx, 0, cam.tz);
    lod = cam.half > cam.base * 1.3 ? 'far' : cam.half < cam.base * 0.78 ? 'close' : 'mid';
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
  function fit() {
    resize();
    // Portrait : environ 9 cases en largeur ; paysage : environ 16.
    const across = W / H < 1 ? 7 : 13;
    cam.base = Math.max(5, (across * T * Math.SQRT2) / 2 / (W / H));
    cam.min = cam.base * 0.5; cam.max = Math.min(cam.base * 2.8, (N * T * Math.SQRT2 * 0.62) / Math.min(1, W / H));
    cam.half = cam.base;
    applyCamera();
  }
  function pan(dx, dy) {
    const a = groundAt(W / 2, H / 2); const b = groundAt(W / 2 + dx, H / 2 + dy);
    cam.tx -= b.x - a.x; cam.tz -= b.z - a.z; clampT(); applyCamera();
  }
  function zoomAt(f, sx, sy) {
    const a = groundAt(sx, sy);
    cam.half = Math.max(cam.min, Math.min(cam.max, cam.half / f)); applyCamera();
    const b = groundAt(sx, sy);
    cam.tx += a.x - b.x; cam.tz += a.z - b.z; clampT(); applyCamera();
  }
  function centerOn(c, r, fy = 0.45) {
    const [x, z] = cell(c, r); cam.tx = x; cam.tz = z; applyCamera();
    pan(0, -H * (0.5 - fy));
  }
  const pickables = () => objG.children.filter((o) => o.userData.bid != null);
  function screenToTile(sx, sy) {
    ndc.set((sx / W) * 2 - 1, -(sy / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickables(), true);
    if (hits.length) {
      let o = hits[0].object; while (o && o.userData.bid == null) o = o.parent;
      if (o && o.userData.c != null) return { c: o.userData.c, r: o.userData.r, bid: o.userData.bid };
    }
    const p = groundAt(sx, sy);
    return { c: Math.round(p.x / T + N / 2 - 0.5), r: Math.round(p.z / T + N / 2 - 0.5) };
  }
  function tileToScreen(c, r) {
    const [x, z] = cell(c, r); const p = project(x, 0, z);
    const ppu = H / (2 * cam.half);
    return { x: p.x, y: p.y, zoom: (ppu * T * Math.SQRT2) / TW };
  }

  resize(); fit();

  let last = 0;
  function sync(S, ui, now = performance.now()) {
    if (resize()) fit();
    buildGround(S);
    drawRoads(S);
    for (const b of S.buildings) buildingSprite(S, b, ui);
    overlays(S, ui, now);
    if (ui.selected) { const b = G.byId(S, ui.selected); if (b) frame('sel', b.c, b.r, G.sizeOf(b), 0xffb347); }
    if (ui.tile) frame('sel', ui.tile[0], ui.tile[1], 1, 0xffb347);
    if (ui.hint && now < ui.hint.until) {
      const h = ui.hint; const [x, z] = cell(h.c + (h.size - 1) / 2, h.r + (h.size - 1) / 2);
      place(label('hint', 'hint', '👇'), x, 2.6 + Math.sin(now / 180) * 0.3, z);
      frame('hint', h.c, h.r, h.size, 0x3fb52a);
    }
    drawLabels(S, ui);
    const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    updateWalkers(S, dt, now);
    moveClouds(dt);
    popGains(S, now);
    sweep();
    for (const o of anims) o.userData.tick(now);
    gl.render(scene, camera);
  }

  return {
    canvas: gl.domElement, sync, fit, pan, zoomAt, screenToTile, tileToScreen, centerOn, popAt,
    resetGround: () => { groundKey = ''; overlayKey = ''; for (const [k, o] of pool) { objG.remove(o); pool.delete(k); } },
    get lod() { return lod; },
  };
}
