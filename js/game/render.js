// Rendu 3D (Three.js) de la carte : île arrondie, routes et bâtiments en vrais modèles 3D
// (packs gratuits CC0 KayKit City Builder Bits et Space Base Bits), tokamak modélisé en code.
// Caméra orthographique isométrique avec rotation par quarts de tour. Les étiquettes
// (niveaux, chantiers, « + Parcelle ») sont des éléments HTML posés au-dessus de la scène.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MAP_N, BUILDINGS, RES, VEHICLES } from './data.js';
import * as G from './sim.js';

export const TW = 128; // largeur de référence d'une case (pour le tutoriel)
export const TH = 68;
const N = MAP_N;
const T = 2; // taille d'une case en unités 3D
const cell = (c, r) => [(c - N / 2 + 0.5) * T, (r - N / 2 + 0.5) * T];

const CITY = 'assets/models/city/';
const SPACE = 'assets/models/space/';
const MODELS = {
  road_straight: CITY, road_corner: CITY, road_tsplit: CITY, road_junction: CITY,
  building_B: CITY, watertower: CITY, car_stationwagon: CITY, streetlight: CITY, bush: CITY,
  drill_structure: SPACE, rocks_A: SPACE, rocks_B: SPACE, rock_A: SPACE, basemodule_garage: SPACE,
  basemodule_A: SPACE, basemodule_B: SPACE, basemodule_C: SPACE, basemodule_D: SPACE, basemodule_E: SPACE,
  solarpanel: SPACE, cargodepot_B: SPACE, containers_A: SPACE, cargo_A_stacked: SPACE, lander_base: SPACE,
  structure_low: SPACE, spacetruck: SPACE, spacetruck_large: SPACE, roofmodule_solarpanels: SPACE,
};

export async function loadAssets(onProgress) {
  const loader = new GLTFLoader();
  const names = Object.keys(MODELS);
  const models = {};
  let done = 0;
  await Promise.all(names.map(async (n) => {
    models[n] = (await loader.loadAsync(`${MODELS[n]}${n}.gltf`)).scene;
    done += 1; onProgress?.(done / names.length);
  }));
  return { models };
}

export const RES_COLOR = {
  fer: 0xc0582e, cuivre: 0xe38b3c, niobium: 0x8d7fb8, tungstene: 0x5d6f8f, sable: 0xf1c75b, eau: 0x3fb4f0,
  lithium: 0xf0a6d8, acier: 0xa8b4c4, lingot: 0xe0743a, fil: 0xffd23a, beton: 0xc9c4bb, deuterium: 0x58a6ff,
  tritium: 0x7cf09a, bobine: 0xff7a2f, divertor: 0x5d6f8f,
};

// Matériaux partagés (mats.x) pour ne pas multiplier les objets WebGL.
const matCache = new Map();
function mat(color, opts = {}) {
  const key = `${color}|${JSON.stringify(opts)}`;
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...opts }));
  return matCache.get(key);
}
const geoCache = new Map();
function geo(key, make) { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); }
function mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
function shadows(o) { o.traverse((k) => { if (k.isMesh) { k.castShadow = true; k.receiveShadow = true; } }); return o; }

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
  // Voile de nuit (teinte bleue multipliée) : sous les étiquettes, au-dessus de la scène.
  const nightEl = document.createElement('div'); nightEl.className = 'night-veil';
  host.insertBefore(nightEl, labels);

  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xdff4ff, 0x6a9a4a, 1.6); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  // Modèle KayKit cloné, mis à l'échelle pour tenir dans « foot » unités et posé au sol, centré.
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

  // --- Décor en code : arbres cartoon, cheminées, silos, grue --------------------------------
  function tree(s) {
    const g = new THREE.Group();
    g.add(mesh(geo('trunk', () => new THREE.CylinderGeometry(0.12, 0.16, 0.7, 8)), mat(0x8a5a32), 0, 0.35, 0));
    const top = mesh(geo('crown', () => new THREE.SphereGeometry(0.6, 14, 10)), mat(0x3fae3a), 0, 1.05, 0); top.scale.y = 1.15; g.add(top);
    g.scale.setScalar(s);
    return g;
  }
  function chimney(colA, colB, smoke = true) {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k += 1) g.add(mesh(geo('chim', () => new THREE.CylinderGeometry(0.26, 0.3, 0.7, 14)), mat(k % 2 ? colB : colA), 0, 0.35 + k * 0.7, 0));
    if (smoke) {
      const puffs = [];
      for (let k = 0; k < 3; k += 1) { const p = mesh(geo('puff', () => new THREE.SphereGeometry(0.34, 12, 9)), mat(0xf2f4f7)); p.castShadow = false; puffs.push(p); g.add(p); }
      g.userData.tick = (t) => puffs.forEach((p, k) => {
        const f = ((t / 2600) + k / 3) % 1;
        p.position.set(f * 0.6, 3 + f * 1.6, -f * 0.3); p.scale.setScalar(0.6 + f * 1.1);
      });
    }
    return g;
  }
  function silo(color) {
    const g = new THREE.Group();
    g.add(mesh(geo('silo', () => new THREE.CylinderGeometry(0.5, 0.5, 1.8, 18)), mat(color), 0, 1.1, 0));
    g.add(mesh(geo('siloTop', () => new THREE.ConeGeometry(0.52, 0.45, 18)), mat(0xe8443a), 0, 2.2, 0));
    g.add(mesh(geo('siloLeg', () => new THREE.CylinderGeometry(0.3, 0.38, 0.3, 12)), mat(0x6b7280), 0, 0.15, 0));
    return g;
  }
  function crane() {
    const g = new THREE.Group(); const y = mat(0xffc12e);
    g.add(mesh(geo('craneMast', () => new THREE.BoxGeometry(0.3, 5, 0.3)), y, 0, 2.5, 0));
    g.add(mesh(geo('craneJib', () => new THREE.BoxGeometry(3.6, 0.25, 0.25)), y, 1.1, 5, 0));
    g.add(mesh(geo('craneCab', () => new THREE.BoxGeometry(0.5, 0.45, 0.5)), mat(0xffffff), 0, 4.7, 0));
    g.add(mesh(geo('craneLine', () => new THREE.BoxGeometry(0.04, 1.6, 0.04)), mat(0x333333), 2.6, 4.1, 0));
    g.add(mesh(geo('craneHook', () => new THREE.BoxGeometry(0.4, 0.3, 0.4)), mat(0xff7a2f), 2.6, 3.2, 0));
    return g;
  }
  function coil(color, r = 0.6, t = 0.14) { const m = mesh(geo(`coil${r}`, () => new THREE.TorusGeometry(r, t, 12, 26)), mat(color, { roughness: 0.5 })); return m; }

  // Tokamak selon l'étape d'assemblage atteinte (0 = terrain vide).
  function tokamak(stage) {
    const g = new THREE.Group();
    if (stage === 0) {
      g.add(mesh(geo('plot', () => new RoundedBoxGeometry(5.6, 0.16, 5.6, 4, 0.06)), mat(0xe3cf9f), 0, 0.08, 0));
      for (const [x, z] of [[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]]) {
        g.add(mesh(geo('stake', () => new THREE.CylinderGeometry(0.08, 0.08, 0.7, 8)), mat(0xff7a2f), x, 0.35, z));
      }
      return g;
    }
    g.add(mesh(geo('tokPad', () => new RoundedBoxGeometry(5.6, 0.4, 5.6, 4, 0.15)), mat(0xd9dde3), 0, 0.2, 0));
    g.add(mesh(geo('tokPit', () => new THREE.CylinderGeometry(2.5, 2.6, 0.6, 40)), mat(0xbfc5cc), 0, 0.6, 0));
    if (stage === 1) { const c = crane(); c.position.set(-2.2, 0, -2.2); g.add(c); return g; }
    g.add(mesh(geo('tokBase', () => new THREE.CylinderGeometry(2.3, 2.5, 1, 40)), mat(0xf4f5f7), 0, 1.1, 0));
    g.add(mesh(geo('tokBand', () => new THREE.CylinderGeometry(2.52, 2.52, 0.35, 40)), mat(0xffa21f), 0, 0.95, 0));
    if (stage === 2) { const c = crane(); c.position.set(-2.2, 0, -2.2); g.add(c); return g; }
    const torus = mesh(geo('tokTorus', () => new THREE.TorusGeometry(1.45, 0.62, 24, 48)), mat(0xb8c2cf, { metalness: 0.3, roughness: 0.4 }), 0, 2.2, 0);
    torus.rotation.x = Math.PI / 2; g.add(torus);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const k = coil(0xff7a2f, 0.85, 0.16); k.position.set(Math.cos(a) * 1.45, 2.2, Math.sin(a) * 1.45); k.rotation.y = -a; g.add(k);
    }
    g.add(mesh(geo('tokSol', () => new THREE.CylinderGeometry(0.45, 0.45, 2.4, 24)), mat(0x4a8cff), 0, 2.4, 0));
    if (stage === 3) { const c = crane(); c.position.set(-2.2, 0, -2.2); g.add(c); return g; }
    const glow = new THREE.Mesh(geo('tokGlow', () => new THREE.TorusGeometry(1.45, 0.25, 16, 48)), new THREE.MeshBasicMaterial({ color: 0xff6ad5 }));
    glow.rotation.x = Math.PI / 2; glow.position.y = 2.2; g.add(glow);
    g.userData.tick = (t) => { const s = 1 + Math.sin(t / 300) * 0.08; glow.scale.set(s, s, 1); };
    return g;
  }

  function depositRocks(res, i) {
    return model(i % 2 ? 'rocks_A' : 'rocks_B', 1.7, { tint: RES_COLOR[res] ?? 0x999999 });
  }

  // Modèle d'un bâtiment, centré sur son emprise (size × size cases).
  function buildingModel(S, b) {
    const d = BUILDINGS[b.type]; const F = d.size * T;
    const g = new THREE.Group();
    const add = (o, x = 0, z = 0, y = 0) => { o.position.set(x, y, z); g.add(o); return o; };
    switch (b.type) {
      case 'mine': add(depositRocks(b.dep, 0)); add(model('drill_structure', 1.4), 0.1, 0.1, 0.1); break;
      case 'carriere': add(depositRocks('sable', 1)); add(model('structure_low', 1.1), 0.3, 0.3, 0.1); break;
      case 'pompe': add(model('watertower', 1.5)); break;
      case 'extracteur': add(mesh(geo('pool', () => new THREE.CylinderGeometry(0.85, 0.85, 0.12, 24)), mat(0xf6c3e3)), 0, 0, 0.06); add(model('basemodule_C', 1.1), 0.3, 0.3, 0.1); break;
      case 'solaire': add(model('solarpanel', 1.8)); break;
      case 'acierie': add(model('basemodule_garage', 3.2, { rotY: -Math.PI / 2 }), -0.4, 0); add(chimney(0xe8443a, 0xffffff), 1.5, -1.3); add(chimney(0xe8443a, 0xffffff), 1.5, 0.2); break;
      case 'centrale_beton': add(model('basemodule_A', 2.4), -0.6, 0.6); add(silo(0xd8d4cc), 1.1, -1.0); add(silo(0xd8d4cc), 1.1, 0.4); break;
      case 'fonderie': add(model('basemodule_garage', 3.2, { rotY: Math.PI / 2 }), 0.3, 0); add(chimney(0x3a3f4a, 0xff8a2f), -1.4, -1.2); break;
      case 'trefilerie': add(model('basemodule_B', 2.8), -0.3, 0.3); add(coil(0xffd23a, 0.45, 0.16), 1.3, -1.2, 0.6).rotation.y = Math.PI / 4; break;
      case 'bobinage': add(model('basemodule_D', 2.8), -0.4, 0.2); add(coil(0xff7a2f, 0.6, 0.2), 1.2, -1.1, 0.8).rotation.y = Math.PI / 4; break;
      case 'usine_tungstene': add(model('basemodule_C', 3)); add(chimney(0x5d6f8f, 0xffffff), 1.4, -1.4); break;
      case 'usine_deuterium': add(model('basemodule_E', 3)); break;
      case 'usine_tritium': add(model('lander_base', 3.2)); add(mesh(geo('tritGlow', () => new THREE.SphereGeometry(0.45, 16, 12)), new THREE.MeshBasicMaterial({ color: 0x7cf09a })), 0, 0, 1.6); break;
      case 'entrepot': add(model('cargodepot_B', 3)); add(model('containers_A', 1.4), 1.2, 1.2); break;
      case 'siege': add(model('building_B', 3.3, { rotY: -Math.PI / 2 })); add(model('streetlight', 0.5), 1.7, 1.7); break;
      case 'tokamak': add(tokamak(Math.min(S.stage, 4))); break;
      default: add(mesh(new RoundedBoxGeometry(F * 0.8, 1, F * 0.8, 3, 0.2), mat(0xcccccc)), 0, 0, 0.5);
    }
    const box = new THREE.Box3().setFromObject(g);
    g.userData.h = box.max.y;
    return g;
  }

  // --- Sol -----------------------------------------------------------------------------------
  const groundG = new THREE.Group(); scene.add(groundG);
  const island = mesh(new RoundedBoxGeometry(N * T + 1.2, 3, N * T + 1.2, 6, 0.9), mat(0x8a5a32), 0, -1.6, 0); island.castShadow = false;
  const grassTop = mesh(new RoundedBoxGeometry(N * T + 0.8, 0.5, N * T + 0.8, 6, 0.3), mat(0x58cc32), 0, -0.25, 0); grassTop.castShadow = false;
  scene.add(island, grassTop);
  const seaGeo = new THREE.PlaneGeometry(400, 400); const sea = new THREE.Mesh(seaGeo, mat(0x3fb4f0, { roughness: 0.3 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -2.4; sea.receiveShadow = true; scene.add(sea);

  const roadPiece = { straight: ['road_straight', ['N', 'S']], corner: ['road_corner', ['E', 'S']], tsplit: ['road_tsplit', ['N', 'S', 'E']], junction: ['road_junction', ['N', 'S', 'E', 'W']] };
  const ORDER = ['E', 'N', 'W', 'S']; // rotation d'un quart de tour (sens trigo vu de dessus)
  function roadFor(set) {
    const key = [...set].sort().join('');
    const n = set.size;
    const pieces = n >= 4 ? ['junction'] : n === 3 ? ['tsplit'] : n === 2 ? ['straight', 'corner'] : ['straight'];
    for (const p of pieces) {
      for (let k = 0; k < 4; k += 1) {
        const dirs = roadPiece[p][1].map((d) => ORDER[(ORDER.indexOf(d) + k) % 4]);
        const want = n <= 1 ? (set.has('E') || set.has('W') ? ['E', 'W'] : ['N', 'S']) : [...set];
        if (dirs.length === want.length && want.every((d) => dirs.includes(d))) return [roadPiece[p][0], k];
      }
    }
    return ['road_junction', 0, key];
  }

  let groundKey = '';
  function buildGround(S) {
    const key = S.tiles.map((t) => t.t[0]).join('') + S.zones.join('');
    if (key === groundKey) return;
    groundKey = key;
    groundG.clear();
    const at = (c, r) => (c >= 0 && r >= 0 && c < N && r < N ? S.tiles[r * N + c] : null);
    const checker = []; const water = []; const fog = [];
    for (let r = 0; r < N; r += 1) {
      for (let c = 0; c < N; c += 1) {
        const t = at(c, r); const [x, z] = cell(c, r);
        if (t.t === 'eau') water.push([x, z]);
        else if ((c + r) % 2) checker.push([x, z]);
        if (!S.zones[t.zone]) fog.push([x, z]);
        if (t.t === 'route') {
          const set = new Set();
          if (at(c + 1, r)?.t === 'route') set.add('E');
          if (at(c - 1, r)?.t === 'route') set.add('W');
          if (at(c, r + 1)?.t === 'route') set.add('S');
          if (at(c, r - 1)?.t === 'route') set.add('N');
          const [name, k] = roadFor(set);
          const m = shadows(models[name].clone(true)); m.rotation.y = (k * Math.PI) / 2; m.position.set(x, 0.001, z);
          m.traverse((o) => { if (o.isMesh) o.castShadow = false; });
          groundG.add(m);
        }
      }
    }
    const inst = (list, g, m, y, recv = true) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(g, m, list.length); im.receiveShadow = recv;
      const mx = new THREE.Matrix4();
      list.forEach(([x, z], i) => { mx.makeTranslation(x, y, z); im.setMatrixAt(i, mx); });
      groundG.add(im);
    };
    inst(checker, geo('tilePlane', () => new THREE.BoxGeometry(T, 0.02, T)), mat(0x52c22e), 0.0);
    inst(water, geo('waterTile', () => new THREE.BoxGeometry(T, 0.06, T)), mat(0x2bb0f2, { roughness: 0.2 }), 0.01);
    inst(fog, geo('fogTile', () => new THREE.BoxGeometry(T, 0.5, T)), new THREE.MeshStandardMaterial({ color: 0xf2f6fb, transparent: true, opacity: 0.6, roughness: 1 }), 0.25, false);
  }

  // --- Objets dynamiques avec réutilisation (clé → objet) ------------------------------------------
  const objG = new THREE.Group(); scene.add(objG);
  const pool = new Map(); const used = new Set();
  const anims = new Set();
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
    if (!el) { el = document.createElement('div'); el.className = `l3 ${cls}`; labels.appendChild(el); lab.set(key, el); el._html = null; }
    if (el._html !== html) { el.innerHTML = html; el._html = html; }
    return el;
  }
  function sweep() {
    for (const [k, o] of pool) if (!used.has(k)) { objG.remove(o); o.traverse((c) => anims.delete(c)); pool.delete(k); }
    used.clear();
    for (const [k, el] of lab) if (!labUsed.has(k)) { el.remove(); lab.delete(k); }
    labUsed.clear();
  }

  // Projection d'un point 3D vers l'écran (pixels CSS).
  const v3 = new THREE.Vector3();
  function project(x, y, z) {
    v3.set(x, y, z).project(camera);
    return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H };
  }
  function place(el, x, y, z) {
    const p = project(x, y, z);
    const off = p.x < -80 || p.y < -80 || p.x > W + 80 || p.y > H + 80;
    el.style.display = off ? 'none' : '';
    if (!off) el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
  }

  let pw = { ratio: 1 };
  const DEP_ROCKS = new Set(['fer', 'cuivre', 'niobium', 'tungstene', 'sable', 'lithium']);
  function tileObjects(S) {
    for (let i = 0; i < S.tiles.length; i += 1) {
      const t = S.tiles[i]; const c = i % N; const r = Math.floor(i / N);
      const [x, z] = cell(c, r);
      if (t.t === 'foret') {
        const o = get(`f${i}`, () => {
          const g = new THREE.Group();
          let a = i * 9301 + 49297; const rnd = () => ((a = (a * 233280 + 49297) % 233280) / 233280);
          for (let k = 0; k < 3; k += 1) { const tr = tree(0.8 + rnd() * 0.5); tr.position.set((rnd() - 0.5) * 1.3, 0, (rnd() - 0.5) * 1.3); g.add(tr); }
          g.position.set(x, 0, z); return g;
        });
        o.visible = true;
      } else if (t.dep && DEP_ROCKS.has(t.dep) && !G.buildingAt(S, c, r)) {
        get(`d${i}:${t.dep}`, () => { const o = depositRocks(t.dep, i); o.position.set(x, 0, z); return o; });
      }
    }
    for (let z = 1; z <= 4; z += 1) {
      if (S.zones[z]) continue;
      const pos = [[9, 1], [18, 9], [10, 18], [1, 10]][z - 1];
      const [x, zz] = cell(pos[0], pos[1]);
      get(`lock${z}`, () => {
        const g = new THREE.Group();
        g.add(mesh(geo('post', () => new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8)), mat(0x8a5a32), 0, 0.7, 0));
        g.add(mesh(geo('board', () => new RoundedBoxGeometry(1.2, 0.7, 0.12, 3, 0.05)), mat(0xffd23a), 0, 1.4, 0));
        g.position.set(x, 0.3, zz); return g;
      });
      place(label(`lock${z}`, 'lock', '🔒 Zone à acheter'), x, 2.3, zz);
    }
  }

  function buildingSprite(S, b) {
    const d = BUILDINGS[b.type];
    const stage = b.type === 'tokamak' ? Math.min(S.stage, 4) : 0;
    const key = `b${b.id}:${b.type}:${stage}`;
    const ctr = G.center(b); const [x, z] = cell(ctr.c, ctr.r);
    const o = get(key, () => { const g = buildingModel(S, b); g.position.set(x, 0, z); g.userData.bid = b.id; return g; });
    // Chantier : le bâtiment « pousse » pendant la construction.
    const k = b.busy?.kind === 'build' ? Math.max(0.15, 1 - b.busy.left / b.busy.total) : 1;
    o.scale.set(1, k, 1);
    const h = (o.userData.h || 2) * k;
    if (b.type === 'tokamak' && S.stage === 0) place(label(`${key}:plot`, 'plot', 'Terrain du tokamak'), x, 0.6, z + 0.6);
    const showLvl = ['collector', 'factory', 'power'].includes(d.kind);
    if (showLvl && !b.busy) place(label(`${key}:lv`, 'lvl', `Nv ${b.lvl}`), x, 0.2, z + d.size * 0.9);
    if (b.busy) {
      const pct = Math.round(Math.max(0, Math.min(1, 1 - b.busy.left / b.busy.total)) * 100);
      const txt = `${b.busy.kind === 'build' ? 'Chantier' : `Nv ${b.lvl + 1}`} · ${Math.ceil(b.busy.left)} s`;
      place(label(`${key}:work`, `work ${b.busy.kind}`, `<b>${txt}</b><i><i style="width:${pct}%"></i></i>`), x, h + 0.6, z);
    }
    // Bulle d'état : ce qui bloque ce bâtiment. Touchable pour ouvrir sa fiche.
    if (b.busy || !['collector', 'factory'].includes(d.kind)) return;
    const bub = (cls, html) => { const el = label(`${key}:st`, `st ${cls}`, html); el.dataset.bid = b.id; place(el, x, h + 0.6 + Math.sin(performance.now() / 300) * 0.12, z); };
    const outRes = Object.keys(b.outb).filter((r) => d.kind === 'collector' ? r === b.dep : true);
    const hasOut = S.routes.some((rt) => rt.from === b.id);
    if (!G.hasAccess(S, b)) bub('bad', '🚧 Pas de route');
    else if (d.kind === 'factory' && b.prog === 0 && Object.keys(d.recipe.in).some((r) => (b.inb[r] || 0) < d.recipe.in[r])) {
      const miss = Object.keys(d.recipe.in).find((r) => (b.inb[r] || 0) < d.recipe.in[r]);
      bub('bad', `<img src="assets/v2/i_${RES[miss].icon}.webp" alt="" />Manque`);
    } else if (d.kind === 'factory' && pw.ratio < 1) bub('warn', '⚡ Énergie');
    else if (!hasOut) bub('warn', '📦 Aucune livraison');
    else if (outRes.some((r) => (b.outb[r] || 0) >= G.outCap(b))) bub('warn', '📦 Plein');
  }

  // Liaisons du bâtiment sélectionné : chevrons animés le long du trajet, sens et ressource.
  const chevGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.32, -0.22); sh.lineTo(0, 0.18); sh.lineTo(0.32, -0.22); sh.lineTo(0.32, -0.02); sh.lineTo(0, 0.38); sh.lineTo(-0.32, -0.02); sh.closePath(); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); return g; })();
  const chevMat = { out: new THREE.MeshBasicMaterial({ color: 0xffa21f }), in: new THREE.MeshBasicMaterial({ color: 0x2bb0f2 }) };
  function routeLinks(S, ui, now) {
    const sel = ui.mode === 'route' ? ui.routeFrom : ui.selected;
    if (sel == null) return;
    for (const rt of S.routes) {
      if (rt.from !== sel && rt.to !== sel) continue;
      const a = G.byId(S, rt.from); const b = G.byId(S, rt.to);
      if (!a || !b) continue;
      const pts = [G.center(a), ...(rt.path || []).map(([c, r]) => ({ c, r })), G.center(b)];
      const segs = []; let total = 0;
      for (let i = 0; i < pts.length - 1; i += 1) { const l = Math.hypot(pts[i + 1].c - pts[i].c, pts[i + 1].r - pts[i].r); segs.push(l); total += l; }
      const dir = rt.from === sel ? 'out' : 'in';
      const n = Math.max(2, Math.floor(total / 0.7));
      const off = (now / 900) % 1;
      for (let k = 0; k < n; k += 1) {
        let dist = ((k + off) / n) * total; let i = 0;
        while (i < segs.length - 1 && dist > segs[i]) { dist -= segs[i]; i += 1; }
        const t = segs[i] ? dist / segs[i] : 0;
        const c = pts[i].c + (pts[i + 1].c - pts[i].c) * t; const r = pts[i].r + (pts[i + 1].r - pts[i].r) * t;
        const m = get(`chev${rt.id}:${k}:${dir}`, () => new THREE.Mesh(chevGeo, chevMat[dir]));
        const [x, z] = cell(c, r); m.position.set(x, 0.32, z);
        m.rotation.y = Math.atan2(pts[i + 1].c - pts[i].c, pts[i + 1].r - pts[i].r);
      }
      const mid = pts[Math.floor(pts.length / 2)];
      const [mx, mz] = cell(mid.c, mid.r);
      const other = dir === 'out' ? b : a;
      const rate = G.routeRate(S, rt);
      place(label(`rtl${rt.id}:${dir}`, `rtl ${dir}`, `<img src="assets/v2/i_${RES[rt.res].icon}.webp" alt="" />${dir === 'out' ? '→' : '←'} ${BUILDINGS[other.type].name} · ${rate < 1 ? rate.toFixed(1).replace('.', ',') : Math.round(rate)}/s`), mx, 0.9, mz);
    }
  }

  // Mode « Envoyer » : une bulle « Ici » sur chaque destination possible.
  function sendTargets(S, ui) {
    if (ui.mode !== 'route') return;
    for (const b of S.buildings) {
      if (b.id === ui.routeFrom || !G.acceptsRes(S, b, ui.routeRes)) continue;
      const ctr = G.center(b); const [x, z] = cell(ctr.c, ctr.r);
      const o = pool.get(`b${b.id}:${b.type}:${b.type === 'tokamak' ? Math.min(S.stage, 4) : 0}`);
      const h = o?.userData.h || 2;
      const el = label(`ici${b.id}`, 'ici', `<img src="assets/v2/i_${RES[ui.routeRes].icon}.webp" alt="" />Ici`);
      el.dataset.bid = b.id;
      place(el, x, h + 0.5 + Math.sin(performance.now() / 250) * 0.15, z);
    }
    const src = G.byId(S, ui.routeFrom);
    if (src) { const ctr = G.center(src); const [x, z] = cell(ctr.c, ctr.r); place(label('srcl', 'srcl', 'Départ'), x, 0.3, z); }
  }

  function beltDirs(path, i, a, b) {
    const cur = path[i];
    const toward = (p) => [Math.sign(p[0] - cur[0]), Math.sign(p[1] - cur[1])];
    const nearest = (bld) => [Math.max(bld.c, Math.min(cur[0], bld.c + G.sizeOf(bld) - 1)), Math.max(bld.r, Math.min(cur[1], bld.r + G.sizeOf(bld) - 1))];
    return [toward(i > 0 ? path[i - 1] : nearest(a)), toward(i < path.length - 1 ? path[i + 1] : nearest(b))];
  }
  const BELT_COL = [0xffd23a, 0xff8a2f, 0xff5fa8];
  function beltSprites(S, rt) {
    const a = G.byId(S, rt.from); const b = G.byId(S, rt.to);
    rt.path.forEach(([c, r], i) => {
      get(`belt${rt.id}:${i}:${rt.tier}`, () => {
        const g = new THREE.Group(); const [x, z] = cell(c, r); g.position.set(x, 0, z);
        for (const [dc, dr] of beltDirs(rt.path, i, a, b)) {
          const arm = new THREE.Group();
          arm.add(mesh(geo('beltBase', () => new THREE.BoxGeometry(0.9, 0.3, 1.0)), mat(0x4b5563), 0, 0.15, 0.5));
          arm.add(mesh(geo('beltTop', () => new THREE.BoxGeometry(0.7, 0.06, 1.0)), mat(0x2b2f36), 0, 0.32, 0.5));
          for (const s of [-1, 1]) arm.add(mesh(geo('beltRail', () => new THREE.BoxGeometry(0.1, 0.14, 1.0)), mat(BELT_COL[rt.tier - 1]), s * 0.42, 0.36, 0.5));
          arm.rotation.y = Math.atan2(dc, dr);
          g.add(arm);
        }
        return g;
      });
    });
    const pts = [G.center(a), ...rt.path.map(([c, r]) => ({ c, r })), G.center(b)];
    rt.items.forEach((pos, k) => {
      const s = get(`item${rt.id}:${k}:${rt.res}`, () => mesh(geo('item', () => new RoundedBoxGeometry(0.42, 0.42, 0.42, 2, 0.1)), mat(RES_COLOR[rt.res] ?? 0xffffff)));
      const f = Math.max(0, Math.min(pts.length - 1.001, pos));
      const i0 = Math.floor(f); const t = f - i0;
      const c = pts[i0].c + (pts[i0 + 1].c - pts[i0].c) * t; const r = pts[i0].r + (pts[i0 + 1].r - pts[i0].r) * t;
      const [x, z] = cell(c, r); s.position.set(x, 0.58, z);
    });
  }

  const VEH = [['spacetruck', 1.0], ['car_stationwagon', 1.2], ['spacetruck_large', 1.5]];
  function vehicleModel(tier) {
    const [name, len] = VEH[tier - 1];
    const box = new THREE.Box3().setFromObject(models[name]);
    const alongX = box.max.x - box.min.x > box.max.z - box.min.z;
    const m = model(name, len, { rotY: alongX ? Math.PI / 2 : 0 });
    const g = new THREE.Group(); g.add(m); return g;
  }
  function vehicleSprites(S, rt) {
    if (!rt.path) return;
    const v = VEHICLES[rt.tier - 1];
    const travel = G.routeDistance(S, rt) / (v.speed * (S.incident?.vehicleSpeed ?? 1));
    const pts = rt.path.map(([c, r]) => ({ c, r }));
    const total = pts.length - 1;
    rt.vehicles.forEach((veh, i) => {
      const o = get(`veh${rt.id}:${i}:${rt.tier}`, () => vehicleModel(rt.tier));
      let f = 0; let forward = true;
      if (veh.phase === 'go') f = Math.min(1, veh.t / travel);
      else if (veh.phase === 'unload') f = 1;
      else if (veh.phase === 'back') { f = 1 - Math.min(1, veh.t / travel); forward = false; }
      o.visible = veh.phase !== 'load' || i === 0;
      let c = pts[0].c; let r = pts[0].r; let mc = 1; let mr = 0;
      if (total > 0) {
        const k = Math.min(total - 1e-6, f * total);
        const j = Math.floor(k); const t = k - j;
        const p0 = pts[j]; const p1 = pts[j + 1];
        const dc = p1.c - p0.c; const dr = p1.r - p0.r; const sgn = forward ? 1 : -1;
        const lane = 0.2;
        c = p0.c + dc * t + (dr * sgn) * -lane; r = p0.r + dr * t + (dc * sgn) * lane;
        mc = dc * sgn; mr = dr * sgn;
      }
      const [x, z] = cell(c, r); o.position.set(x, 0.1, z);
      o.rotation.y = Math.atan2(mc, mr);
    });
  }


  // --- Carte vivante : ouvriers sur les routes, cycle jour/nuit, gains qui sautent ---------------
  const live = { dayNight: true, last: 0, night: 0, shift: 0 };
  const skin = [0xf2c9a0, 0xd9a273, 0x9c6b43, 0xf5d5b8];
  const vests = [0xff7a1a, 0xffc21a, 0x2bb0f2, 0x7ad13b];
  function workerModel(i) {
    const g = new THREE.Group();
    const body = mesh(geo('wBody', () => new THREE.CapsuleGeometry(0.12, 0.2, 4, 10)), mat(vests[i % 4], { roughness: 0.7 }), 0, 0.3, 0);
    const legs = mesh(geo('wLegs', () => new THREE.CapsuleGeometry(0.1, 0.12, 4, 8)), mat(0x2f4a8a), 0, 0.14, 0);
    const head = mesh(geo('wHead', () => new THREE.SphereGeometry(0.11, 14, 10)), mat(skin[i % 4]), 0, 0.56, 0);
    const hat = mesh(geo('wHat', () => new THREE.SphereGeometry(0.125, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)), mat(i % 3 ? 0xffd21a : 0xffffff, { roughness: 0.4 }), 0, 0.6, 0);
    const brim = mesh(geo('wBrim', () => new THREE.CylinderGeometry(0.16, 0.16, 0.025, 14)), hat.material, 0, 0.6, 0.02);
    g.add(legs, body, head, hat, brim); g.scale.setScalar(1.1); g.userData.body = body; g.userData.legs = legs;
    return g;
  }
  const walkers = [];
  const isRoadT = (S, c, r) => c >= 0 && r >= 0 && c < N && r < N && S.tiles[r * N + c].t === 'route' && S.zones[S.tiles[r * N + c].zone];
  function roadNeighbors(S, c, r) { return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => [c + dc, r + dr]).filter(([x, y]) => isRoadT(S, x, y)); }
  function updateWalkers(S, dt) {
    const roads = [];
    for (let i = 0; i < S.tiles.length; i += 1) if (S.tiles[i].t === 'route' && S.zones[S.tiles[i].zone]) roads.push([i % N, Math.floor(i / N)]);
    const want = roads.length < 2 ? 0 : Math.min(16, 3 + Math.floor(roads.length / 5) + Math.floor(S.buildings.length / 2));
    while (walkers.length < want) {
      const [c, r] = roads[Math.floor(Math.random() * roads.length)];
      const i = walkers.length;
      walkers.push({ c, r, pc: c, pr: r, nc: c, nr: r, t: 1, speed: 0.55 + Math.random() * 0.35, side: Math.random() < 0.5 ? 1 : -1, ph: Math.random() * 6, i });
    }
    walkers.length = Math.min(walkers.length, want);
    for (const w of walkers) {
      const o = get(`walker${w.i}`, () => workerModel(w.i));
      if (!isRoadT(S, w.nc, w.nr)) { const [c, r] = roads[Math.floor(Math.random() * roads.length)]; Object.assign(w, { c, r, pc: c, pr: r, nc: c, nr: r, t: 1 }); }
      w.t += dt * w.speed;
      if (w.t >= 1) {
        w.t = 0; w.pc = w.nc; w.pr = w.nr;
        const nb = roadNeighbors(S, w.pc, w.pr);
        const fwd = nb.filter(([x, y]) => x !== w.c || y !== w.r);
        const pick = (fwd.length ? fwd : nb);
        w.c = w.pc; w.r = w.pr;
        if (pick.length) { const [x, y] = pick[Math.floor(Math.random() * pick.length)]; w.nc = x; w.nr = y; }
      }
      const dc = w.nc - w.pc; const dr = w.nr - w.pr;
      const c = w.pc + dc * w.t - dr * w.side * 0.36; const r = w.pr + dr * w.t + dc * w.side * 0.36;
      const [x, z] = cell(c, r);
      const moving = dc || dr;
      w.ph += dt * 10;
      o.position.set(x, moving ? Math.abs(Math.sin(w.ph)) * 0.05 : 0, z);
      if (moving) o.rotation.y = Math.atan2(dc, dr);
      o.userData.body.rotation.z = moving ? Math.sin(w.ph) * 0.08 : 0;
    }
  }
  const dayCol = new THREE.Color(0x6cc6f2); const nightCol = new THREE.Color(0x1c2a5a); const duskCol = new THREE.Color(0xf6a26b);
  const sunDay = new THREE.Color(0xfff1d6); const sunNight = new THREE.Color(0x8ea2ff); const tmpC = new THREE.Color();
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffa24a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const glowGeo = new THREE.CircleGeometry(1, 28); glowGeo.rotateX(-Math.PI / 2);
  const DAY_LEN = 360; // secondes pour un jour complet
  function dayNight(S, now) {
    const p = (((now + live.shift) / 1000) % DAY_LEN) / DAY_LEN; // 0 = midi
    const light = 0.5 + 0.5 * Math.cos(2 * Math.PI * p);
    const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const n = live.dayNight ? sm(0.4, 0.08, light) : 0;
    const dusk = live.dayNight ? Math.max(0, 1 - Math.abs(light - 0.32) / 0.14) * 0.45 : 0;
    live.night = n;
    hemi.intensity = 1.6 - 1.15 * n;
    sun.intensity = 2.6 - 2.3 * n;
    sun.color.copy(sunDay).lerp(sunNight, n).lerp(duskCol, dusk * 0.6);
    tmpC.copy(dayCol).lerp(duskCol, dusk).lerp(nightCol, n);
    gl.setClearColor(tmpC, 1);
    glowMat.opacity = n * 0.4;
    nightEl.style.opacity = (n * 0.5).toFixed(3);
    if (n > 0.02) {
      for (const b of S.buildings) {
        if (G.isBuilding?.(b)) continue;
        const d = BUILDINGS[b.type]; const ctr = G.center(b); const [x, z] = cell(ctr.c, ctr.r);
        const o = get(`glow${b.id}`, () => { const m = new THREE.Mesh(glowGeo, glowMat); m.renderOrder = 2; return m; });
        const s = d.size * T * 0.6; o.scale.set(s, 1, s); o.position.set(x, 0.04, z);
      }
    }
  }
  const pops = []; let popSeq = 0; const lastMade = new Map();
  function popGains(S, now) {
    for (const b of S.buildings) {
      const d = BUILDINGS[b.type];
      if (!['collector', 'factory'].includes(d.kind)) continue;
      const made = b.made || 0; const prev = lastMade.get(b.id);
      if (prev == null || made < prev.v) { lastMade.set(b.id, { v: made, acc: 0, at: now }); continue; }
      prev.acc += made - prev.v; prev.v = made;
      if (prev.acc > 0 && now - prev.at > 2200) {
        const res = d.kind === 'collector' ? b.dep : Object.keys(d.recipe.out)[0];
        const qty = d.kind === 'collector' ? prev.acc : prev.acc * Object.values(d.recipe.out)[0];
        const ctr = G.center(b); const [x, z] = cell(ctr.c, ctr.r);
        const o = pool.get(`b${b.id}:${b.type}:0`); const h = (o?.userData.h || 2);
        pops.push({ key: `pop${popSeq++}`, x, z, y: h + 1.3, t0: now, html: `+${qty}<img src="assets/v2/i_${RES[res]?.icon}.webp" alt="" />` });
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

  // --- Parcelles ---------------------------------------------------------------------------------
  function drawLots(S, ui) {
    for (const l of G.lots(S)) {
      const [x, z] = cell(l.c + 0.5, l.r + 0.5);
      get(`lot${l.c},${l.r}`, () => {
        const g = new THREE.Group(); g.position.set(x, 0, z);
        g.add(mesh(geo('lotRim', () => new RoundedBoxGeometry(3.8, 0.1, 3.8, 4, 0.05)), mat(0xffc93c), 0, 0.03, 0));
        g.add(mesh(geo('lotPad', () => new RoundedBoxGeometry(3.5, 0.14, 3.5, 4, 0.06)), mat(0xeef1f5), 0, 0.06, 0));
        return g;
      });
      if (!ui.mode) place(label(`lot${l.c},${l.r}`, 'lotb', '+'), x, 0.5, z);
    }
  }

  // --- Marqueurs ---------------------------------------------------------------------------------
  function frame(key, c, r, size, color) {
    const o = get(`${key}:${size}:${color}`, () => {
      const g = new THREE.Group(); const L = size * T - 0.15; const m = new THREE.MeshBasicMaterial({ color });
      const bar = geo(`fr${L}`, () => new THREE.BoxGeometry(L, 0.12, 0.16));
      for (const [px, pz, ry] of [[0, -L / 2, 0], [0, L / 2, 0], [-L / 2, 0, Math.PI / 2], [L / 2, 0, Math.PI / 2]]) {
        const b = new THREE.Mesh(bar, m); b.position.set(px, 0.2, pz); b.rotation.y = ry; g.add(b);
      }
      return g;
    });
    const [x, z] = cell(c + (size - 1) / 2, r + (size - 1) / 2);
    o.position.set(x, 0, z);
    const s = 1 + Math.sin(performance.now() / 220) * 0.02; o.scale.set(s, 1, s);
  }
  function drawMarks(S, ui) {
    if (ui.mode === 'road') {
      for (let r = 0; r < N; r += 1) {
        for (let c = 0; c < N; c += 1) {
          if (ui.roadErase) { if (G.isRoad(S, c, r)) frame(`er${c},${r}`, c, r, 1, 0xef5a3c); continue; }
          if (G.roadError(S, c, r)) continue;
          if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => G.isRoad(S, c + dc, r + dr))) continue;
          const [x, z] = cell(c, r);
          get(`dot${c},${r}`, () => { const m = new THREE.Mesh(geo('dot', () => new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16)), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.position.set(x, 0.06, z); return m; });
        }
      }
    }
    if (ui.mode === 'route') for (const b of S.buildings) if (b.id !== ui.routeFrom && G.acceptsRes(S, b, ui.routeRes)) frame(`rt${b.id}`, b.c, b.r, G.sizeOf(b), 0x3ec6e0);
    if (ui.selected) { const b = G.byId(S, ui.selected); if (b) frame('sel', b.c, b.r, G.sizeOf(b), 0xffb347); }
    if (ui.lot) frame('sel', ui.lot.c, ui.lot.r, 2, 0xffb347);
    else if (ui.tile) frame('sel', ui.tile.c, ui.tile.r, 1, 0xffb347);
  }

  // --- Caméra --------------------------------------------------------------------------------------
  let W = 1; let H = 1;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 500);
  const cam = { tx: 0, tz: 0, half: 10, rot: 0, angle: Math.PI / 4 };
  const DIST = 60; const ELEV = 40;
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
  const clampT = () => { const m = (N / 2) * T + 4; cam.tx = Math.max(-m, Math.min(m, cam.tx)); cam.tz = Math.max(-m, Math.min(m, cam.tz)); };
  function fit() {
    resize();
    const across = W < 600 ? 6.5 : 14;
    cam.half = Math.max(6, (across * T * Math.SQRT2) / 2 / (W / H));
    if (W >= 600) cam.half = Math.min(cam.half, 18);
    cam.tx = 0; cam.tz = 0; applyCamera();
  }
  function pan(dx, dy) {
    const a = groundAt(W / 2, H / 2); const b = groundAt(W / 2 + dx, H / 2 + dy);
    cam.tx -= b.x - a.x; cam.tz -= b.z - a.z; clampT(); applyCamera();
  }
  function zoomAt(f, sx, sy) {
    const a = groundAt(sx, sy);
    cam.half = Math.max(3.5, Math.min(26, cam.half / f)); applyCamera();
    const b = groundAt(sx, sy);
    cam.tx += a.x - b.x; cam.tz += a.z - b.z; clampT(); applyCamera();
  }
  function centerOn(c, r, fy = 0.42) {
    const [x, z] = cell(c, r); cam.tx = x; cam.tz = z; applyCamera();
    pan(0, -H * (0.5 - fy));
  }
  // Cadre la caméra pour voir toutes ces cases (mode « Envoyer »).
  function frameTiles(list) {
    if (!list.length) return;
    const xs = list.map((p) => cell(p.c, p.r));
    cam.tx = (Math.min(...xs.map((p) => p[0])) + Math.max(...xs.map((p) => p[0]))) / 2;
    cam.tz = (Math.min(...xs.map((p) => p[1])) + Math.max(...xs.map((p) => p[1]))) / 2;
    applyCamera();
    let m = 0;
    for (const [x, z] of xs) { v3.set(x, 1, z).project(camera); m = Math.max(m, Math.abs(v3.x) / 0.75, Math.abs(v3.y) / 0.55); }
    cam.half = Math.max(5, Math.min(26, cam.half * Math.max(m, 0.6)));
    applyCamera();
  }
  function rotate(dir) {
    // garde le même point au centre de l'écran
    cam.rot = (cam.rot + dir + 4) % 4;
    cam.goal = (cam.goal ?? cam.angle) + (dir * Math.PI) / 2;
  }
  const pickables = () => objG.children.filter((o) => o.userData.bid != null);
  function screenToTile(sx, sy) {
    ndc.set((sx / W) * 2 - 1, -(sy / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickables(), true);
    if (hits.length) {
      let o = hits[0].object; while (o && o.userData.bid == null) o = o.parent;
      if (o) { const g = o.userData; if (g.c != null) return { c: g.c, r: g.r }; }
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

  function sync(S, ui, now = performance.now()) {
    if (resize()) applyCamera();
    if (cam.goal != null) {
      const d = cam.goal - cam.angle;
      if (Math.abs(d) < 0.002) { cam.angle = cam.goal; cam.goal = null; } else cam.angle += d * 0.18;
      applyCamera();
    }
    buildGround(S);
    tileObjects(S);
    pw = G.power(S);
    for (const b of S.buildings) {
      buildingSprite(S, b);
      const stage = b.type === 'tokamak' ? Math.min(S.stage, 4) : 0;
      const o = pool.get(`b${b.id}:${b.type}:${stage}`); if (o) { o.userData.c = b.c; o.userData.r = b.r; }
    }
    for (const rt of S.routes) {
      if (!G.byId(S, rt.from) || !G.byId(S, rt.to)) continue;
      if (rt.mode === 'belt') beltSprites(S, rt); else vehicleSprites(S, rt);
    }
    drawLots(S, ui);
    drawMarks(S, ui);
    routeLinks(S, ui, now);
    sendTargets(S, ui);
    const dt = Math.min(0.1, (now - (live.last || now)) / 1000); live.last = now;
    updateWalkers(S, dt);
    dayNight(S, now);
    popGains(S, now);
    sweep();
    for (const o of anims) o.userData.tick(now);
    gl.render(scene, camera);
  }

  return {
    canvas: gl.domElement, sync, fit, pan, zoomAt, rotate, frameTiles, screenToTile, tileToScreen, centerOn,
    resetGround: () => { groundKey = ''; },
    setDayNight: (on) => { live.dayNight = on; }, shiftTime: (ms) => { live.shift = ms; }, get night() { return live.night; },
  };
}
