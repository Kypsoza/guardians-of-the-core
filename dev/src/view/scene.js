// Scène 3D. Lit l'état du jeu, ne le modifie jamais : couper le rendu ne change aucun résultat économique.
// Performances : un seul matériau à couleurs de sommets, pièces dessinées par lots (InstancedMesh),
// ombres recalculées seulement quand la ville change, netteté ajustée à la vitesse mesurée.
import { decomAt } from '../core/decom.js';
import { ringOf } from '../core/horizon.js';
import { kindAt as hoodStyle, hoodAt } from '../core/gaps.js';
import { quarterOf } from '../core/civil.js';
import { COZY_KEYS, cozyParts } from './own3.js';
import { CELL_MAX } from '../core/shots.js';
import * as THREE from 'three';
import { N, AIR, SITE as HOME_SITE, SITE_ROAD, FERTILE, BUILDINGS, STAGES, stageAt, PREP, OFF, ZONE, LANDS } from '../core/data.js';
import { inSite, stripOf, siteOf, footprint, terrain, field, soilOf, key, inside, placeError, occupancy, around, roadError, railError, railKinds, mine, owns, zoneAt, zoneBox, zoneOpen, riverEdge, riverWide, ZONES, wideOf, tallOf, areaOf, sideOf, network, PLOTS } from '../core/world.js';
import { access, cellsOf, lotKind, wantOf } from '../core/town.js';
import { layerCells, trailCells } from '../core/layers.js';
import { freeLodes, plusSpots, digger, townKey } from '../core/lodes.js';
import { airOf, awaited } from '../core/economy.js';
import { SEASONS, seasonOf } from '../core/chapters.js';
import { Shape, unpack, lights } from './geo.js';
import { need } from './late.js';
import { hourOf, windOf } from '../core/power.js';
import { createTraffic, tracks } from './traffic.js';
import { streetShape, lampAt } from './streets.js';
import { kindsOf, roadKind, freightNet } from '../core/roads.js';
import { mapOf } from '../core/maps.js';
import { LINES } from '../core/transit.js';
import { CUSTOM, parts, rotor, smokeOf, coil, sample, FLAG } from './buildings.js';
import { PLANTS, plantShape, isHome, styledHome } from './nations.js';
import { createUpgrades, homeUps, homeShape } from './upgrades.js';
import { smokeKept } from '../core/marks.js';
import { natPart } from '../core/nations.js';
import { createRelief, STEP } from './relief.js';
import { createMassif } from './massif.js';
import { genOf } from '../core/relief.js';
import { createFinish, finish, riverMat, shoreMap } from './finish.js';
import { depotMap, lossAt, haulOn } from '../core/depots.js';
import { treeState, living } from '../core/forest.js';
import { planCells, planClash, planAt } from '../core/site.js';

const T = 2; const HALF = (N * T) / 2; const SITE = { ...HOME_SITE }; const BRIDGE = SITE_ROAD.r; // `SITE` suit l'emplacement choisi dans la partie affichée ; la route du pont ne bouge jamais
export const wx = (c) => c * T - HALF; // bord ouest de la case
const mid = (c) => wx(c) + T / 2;
const center = (b) => [wx(b.c) + wideOf(b), wx(b.r) + tallOf(b)];
const hash = (a, b, s = 0) => { let h = (a * 374761393 + b * 668265263 + s * 974711) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const noise = (x, y, s) => { const i = Math.floor(x); const j = Math.floor(y); const u = smooth(0, 1, x - i); const v = smooth(0, 1, y - j); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
const SKY = 0xc4e9f3;

export async function loadModels(onProgress) {
  const res = await fetch('assets/models.json'); if (!res.ok) throw new Error(`models.json ${res.status}`);
  const total = 1.6e6; const reader = res.body?.getReader?.(); let text = '';
  if (reader) { const dec = new TextDecoder(); let got = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; got += value.length; text += dec.decode(value, { stream: true }); onProgress?.(Math.min(0.9, got / total)); } } else text = await res.text();
  const models = {}; const raw = JSON.parse(text);
  for (const k of Object.keys(raw)) { models[k] = unpack(raw[k]); lights(models[k].g); }
  for (const [k, make] of Object.entries(CUSTOM)) { const g = lights(make().geometry()); g.computeBoundingBox(); const s = new THREE.Vector3(); g.boundingBox.getSize(s); models[k] = { g, s: [s.x, s.y, s.z] }; }
  models['p/rotor'] = { g: rotor().geometry(), s: [5, 5, 0.3] }; onProgress?.(1); return models;
}

export function createScene(host, models, hooks = {}) {
  const gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  gl.setClearColor(SKY); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
  gl.toneMapping = THREE.NoToneMapping; host.appendChild(gl.domElement);
  const labels = document.createElement('div'); labels.className = 'labels'; host.appendChild(labels);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(SKY, 70, 150);
  const sky = new THREE.HemisphereLight(0xeaf5ff, 0xe0c79a, 2.0); scene.add(sky);
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.1); sun.position.set(-26, 44, 20); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 5, far: 110 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
  // Trois matières identiques : pièces par lots, objets mobiles et formes seules. La nuit, fenêtres et lampes y brillent.
  const lit = { value: 0 }; const street = { value: 1 }; const ALL = { value: 1 };
  /** `on` : part des lampes allumées. Une pièce sans courant porte un bleu à peine sous 1 dans sa teinte de lot. */
  function painted(on = ALL) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = (o) => {
      o.uniforms.lit = lit; o.uniforms.lampsOn = on; o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;\n#ifdef USE_INSTANCING_COLOR\nvGlow *= step(0.995, instanceColor.b);\n#endif');
      o.fragmentShader = o.fragmentShader.replace('#include <common>', '#include <common>\nuniform float lit; uniform float lampsOn; varying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.66, 0.26) * (vGlow * lit * lampsOn);');
    }; return m;
  }
  const F = createFinish(); const paint = finish(painted(), F, { cut: true }); const moving = finish(painted(), F); const solid = finish(painted(street), F); const soil = finish(new THREE.MeshLambertMaterial({ vertexColors: true }), F, { ground: true });
  // Feuillages : même matériau, dont la teinte suit la saison.
  const leaf = finish(new THREE.MeshLambertMaterial({ vertexColors: true }), F, { leaf: true, cut: true }); const leafy = (name) => /^nat\/(Tree|Bush)|^p\/plane$/.test(name);
  const SEASON = { printemps: { leaf: [1.08, 1.1, 0.9], ground: 0xb6e06a, k: 0.35 }, ete: { leaf: [1, 1, 1], ground: 0xd3cc62, k: 0.22 }, automne: { leaf: [3.1, 0.66, 0.3], ground: 0xd0b058, k: 0.36 }, hiver: { leaf: [2, 1.4, 3.6], ground: 0xeef3f3, k: 0.8 } };
  const place0 = () => (S.land ? S.land : mapOf(S.seed)); // pays, ou carte choisie au départ
  const seasonNow = () => (hooks.decor?.() === false || place0() === 'desert' ? 'ete' : SEASONS[seasonOf(S)]);
  const camera = new THREE.PerspectiveCamera(28, 1, 4, 260);

  // --- Lots de pièces -------------------------------------------------------------------------------
  const buckets = new Map();
  function bucket(name, cast = true) {
    let k = buckets.get(name);
    if (!k) { k = { mesh: null, n: 0, cap: 0, cast }; buckets.set(name, k); }
    return k;
  }
  function reserve(name, n) {
    const k = bucket(name); if (k.cap >= n && k.mesh) return k;
    if (k.mesh) { scene.remove(k.mesh); k.mesh.dispose(); }
    k.cap = Math.max(4, Math.ceil(n * 1.5)); k.all = new Float32Array(k.cap * 16); k.on = new Float32Array(k.cap).fill(1); const ball = models[name].g.boundingSphere || (models[name].g.computeBoundingSphere(), models[name].g.boundingSphere); k.r = ball.radius + ball.center.length(); k.mesh = new THREE.InstancedMesh(models[name].g, leafy(name) ? leaf : paint, k.cap); if (!leafy(name)) { k.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(k.cap * 3).fill(1), 3); } k.mesh.frustumCulled = false; k.mesh.castShadow = k.cast; k.mesh.receiveShadow = true; scene.add(k.mesh);
    return k;
  }
  const entities = new Map(); // identifiant → { x, z, list, scale }
  const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const V = new THREE.Vector3(); const W = new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0);
  function matrixOf(e, p) {
    const [name, x, z, o] = p; const s = models[name].s; const k = o.w ? o.w / s[0] : o.h ? o.h / s[1] : o.s || 1;
    Q.setFromAxisAngle(UP, o.rot || 0); const sy = e.scale ?? 1; const sx = 1 + (1 - sy) * 0.35;
    V.set(e.x + x * sx, (0.11 + (o.y || 0)) * sy + (e.lift || 0), e.z + z * sx); if (name === 'p/plot' || name === 'p/garden' || e.flat) V.y = (o.y || 0) + (e.lift || 0);
    return M.compose(V, Q, W.set(k * sx, k * sy * (o.v || 1), k * sx));
  }
  function layout() {
    const count = new Map(); for (const e of entities.values()) for (const p of e.list) count.set(p[0], (count.get(p[0]) || 0) + 1);
    for (const [name, n] of count) reserve(name, n);
    for (const k of buckets.values()) k.n = 0;
    for (const e of entities.values()) { e.slots = []; for (const p of e.list) { const k = buckets.get(p[0]); matrixOf(e, p).toArray(k.all, k.n * 16); k.on[k.n] = e.off ? 0.99 : 1; e.slots.push(k.n); k.n += 1; } }
    stale = true; gl.shadowMap.needsUpdate = true;
  }
  function refresh(e) { e.list.forEach((p, i) => { const k = buckets.get(p[0]); matrixOf(e, p).toArray(k.all, e.slots[i] * 16); }); stale = true; }
  /** Ne garde que les pièces dans le champ, et saute celles qui feraient moins de deux points à l'écran. La carte des ombres, elle, voit toute la ville. */
  let stale = true; const seen = { x: 1e9, y: 0, z: 0, yaw: 0, all: false }; const cone = new THREE.Frustum(); const eyeM = new THREE.Matrix4();
  function cull() {
    const all = gl.shadowMap.needsUpdate; const P = camera.position; const far = Math.hypot(P.x - seen.x, P.y - seen.y, P.z - seen.z) > cam.d * 0.012 || Math.abs(cam.yaw - seen.yaw) > 0.012 || cam.ox !== seen.ox || cam.oy !== seen.oy; if (!stale && !far && !all && !seen.all) return; stale = false; Object.assign(seen, { x: P.x, y: P.y, z: P.z, yaw: cam.yaw, all, ox: cam.ox, oy: cam.oy });
    cone.setFromProjectionMatrix(eyeM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const L = cone.planes; const dot = size.h / (2 * Math.tan((camera.fov * Math.PI) / 360)) / cam.d; const slack = 1.2 + cam.d * 0.03;
    for (const k of buckets.values()) {
      if (!k.mesh) continue; const A = k.all; const B = k.mesh.instanceMatrix.array; const C = k.mesh.instanceColor?.array; let n = 0; if (all) { B.set(A.subarray(0, k.n * 16)); if (C) for (let i = 0; i < k.n; i += 1) C[i * 3 + 2] = k.on[i]; n = k.n; } else for (let i = 0; i < k.n; i += 1) {
        const o = i * 16; const s = Math.max(Math.hypot(A[o], A[o + 1], A[o + 2]), Math.abs(A[o + 5])) * k.r; if (s * dot < (k.tiny ? 2.1 : 1.7)) continue; const x = A[o + 12]; const y = A[o + 13]; const z = A[o + 14]; let hid = false; for (let j = 0; j < 4; j += 1) { const q = L[j]; if (q.normal.x * x + q.normal.y * y + q.normal.z * z + q.constant < -s - slack) { hid = true; break; } } if (hid) continue; const t = n * 16; for (let j = 0; j < 16; j += 1) B[t + j] = A[o + j]; if (C) C[n * 3 + 2] = k.on[i]; n += 1;
      }
      k.tiny = n === 0; k.mesh.count = n; k.mesh.visible = n > 0; k.mesh.instanceMatrix.clearUpdateRanges(); k.mesh.instanceMatrix.addUpdateRange(0, n * 16); k.mesh.instanceMatrix.needsUpdate = true; if (C) k.mesh.instanceColor.needsUpdate = true;
    }
  }

  /** Fenêtres éteintes là où le courant n'arrive pas. */
  const unlit = (b) => { if (b.far || b.paused || b.susp || b.trip) return true; if (BUILDINGS[b.type].homes) return !!S.dark; return b.cold > 0 || !!S.flow?.b.get(b.id)?.causes.some((x) => x.k === 'courant' && x.v < 0.25); };
  function blackout() { street.value = S.dark ? 0 : 1; for (const e of entities.values()) { if (!e.id || !e.slots) continue; const b = S.buildings.find((x) => x.id === e.id); const off = !!b && unlit(b); if (off === !!e.off) continue; e.off = off; e.list.forEach((p, i) => { const k = buckets.get(p[0]); if (k?.on) k.on[e.slots[i]] = off ? 0.99 : 1; }); stale = true; } }

  // --- Terrain ---------------------------------------------------------------------------------------
  const relief = createRelief(); const drape = (g) => relief.drape(g); const lift = (x, z) => relief.at(x, z); const liftOf = (b) => relief.level(b.c, b.r) * STEP;
  let S = null; let landMesh = null; const landGroup = new THREE.Group(); scene.add(landGroup);
  /** Une région en fer à cheval : ses massifs ont leur propre dessin, et la Durance coule derrière eux, à l'est. */
  const shoe = () => !S.land && genOf(S.seed) >= 3; const massif = createMassif(noise); const GORGE = N + 5; const durance = (r) => GORGE + Math.round(Math.sin(r / 5) * 0.6);
  const edgeOf = (r) => (shoe() ? durance(r) : riverEdge(S.seed, r)); /** L'eau hors de la carte : le fleuve, et la petite rivière qui sort par le sud. */
  const outWet = (c, r) => { if (c >= durance(r) && c < durance(r) + 5) return true; if (r < N) return false; const e = riverEdge(S.seed, N - 1); return c >= e && c < e + riverWide(S.seed, N - 1); };
  const kindAt = (c, r) => (inside(c, r) ? terrain(S.seed)[key(c, r)] : place0() === 'ile' ? 'eau' : shoe() ? (outWet(c, r) ? 'eau' : 'herbe') : c >= edgeOf(r) && c < edgeOf(r) + 5 ? 'eau' : 'herbe');
  const GRASS = { inde: 0xc9c25a, russie: 0xe3ecf2, coree: 0x9fce74, japon: 0xb4d780, usa: 0xe0b878, chine: 0xb9cd6b, allemagne: 0x93c65a, provence: 0xc0cb60, ile: 0xa4dc74, montagne: 0x86ba7c, desert: 0xe8c78a }; const WOOD = { russie: 0xb7cfc4, usa: 0xb9a562, montagne: 0x55896a, desert: 0xb7b46c }; // chaque pays a sa terre
  const TINT = { herbe: 0xa9d160, foret: 0x7db64c, eau: 0xe9dcbc, roc: 0x98a1ad }; // un gisement ne se voit qu'à son rocher, ou en plaçant un bâtiment qui en a besoin
  const tintOf = (k) => (k === 'herbe' && GRASS[place0()]) || (k === 'foret' && WOOD[place0()]) || TINT[k];
  /** Hauteur des sommets rocheux à chaque coin de case : plus on est loin du bord, plus c'est haut. */
  let peaks = null; let peakKey = -1;
  function peak(c, r) {
    if (shoe()) return massif.peak(c, r);
    if ((place0() !== 'montagne' && !relief.on) || c < 1 || r < 1 || c >= N || r >= N) return 0;
    if (peakKey !== S.seed) { peakKey = S.seed; const t = terrain(S.seed); peaks = new Uint8Array((N + 1) * (N + 1)); const roc = (x, y) => x > 0 && y > 0 && x < N && y < N && t[key(x, y)] === 'roc' && t[key(x - 1, y)] === 'roc' && t[key(x, y - 1)] === 'roc' && t[key(x - 1, y - 1)] === 'roc'; for (let k = 1; k < 6; k += 1) for (let y = 1; y < N; y += 1) for (let x = 1; x < N; x += 1) if (k === 1 ? roc(x, y) : peaks[y * (N + 1) + x] === k - 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => peaks[(y + b) * (N + 1) + x + a] >= k - 1)) peaks[y * (N + 1) + x] = k; }
    const k = peaks[r * (N + 1) + c]; return k ? k * (place0() === 'montagne' ? 2.5 : 1.75) + noise(c * 1.3, r * 1.3, S.seed) * 1.3 : 0;
  }
  const RISE = { ile: 0, desert: 0.55, montagne: 1.75 };
  function hill(c, r) { const d = Math.max(-c, -r, r - N, c - N, 0); if (shoe()) return (Number.isInteger(c) ? [[c, r], [c - 1, r], [c, r - 1], [c - 1, r - 1]].some(([x, y]) => massif.at(x, y)) : massif.at(Math.floor(c), Math.floor(r))) ? 0 : smooth(2, 12, d) * noise(c / 6, r / 6, S.seed) * 1.6; return d <= 0 ? peak(c, r) : (smooth(0, 9, d) * (1.5 + noise(c / 5, r / 5, S.seed) * 7.5) + noise(c / 2, r / 2, S.seed) * Math.min(0.5, d * 0.2)) * (RISE[place0()] ?? 1); }
  /** Limite du terrain constructible : muret de pierre sur la terre, bouées sur la Durance. Elle suit les zones achetées. */
  function limits() {
    const g = new Shape(); if (shoe()) return g; // les montagnes bornent la région, pas un muret
    const o = -HALF;
    for (let z = 0; z < ZONES; z += 1) {
      if (!owns(S, z)) continue; const [c0, r0] = zoneBox(z);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (mine(S, c0 + (dx > 0 ? ZONE : dx), r0 + (dz > 0 ? ZONE : dz))) continue; // la ville continue de ce côté
        for (let i = 0; i < ZONE; i += 1) {
          const c = dx ? (dx > 0 ? c0 + ZONE - 1 : c0) : c0 + i; const r = dz ? (dz > 0 ? r0 + ZONE - 1 : r0) : r0 + i; const alongX = !dx; const x = o + (c + 0.5) * T + dx * (T / 2 + 0.2); const y = o + (r + 0.5) * T + dz * (T / 2 + 0.2);
          if (r === BRIDGE && dx && c > SITE_ROAD.c) continue; if (kindAt(c, r) === 'eau' || kindAt(c + dx, r + dz) === 'eau') { if (i % 2 === 0) g.cyl(x, -0.5, y, 0.3, 0.3, 0.35, 0xffffff, 10).cyl(x, -0.15, y, 0.3, 0.12, 0.5, 0xf0503c, 10); continue; }
          g.box(x, -0.1, y, alongX ? T : 0.42, 0.62, alongX ? 0.42 : T, 0xf3e6c8, 0.05).box(x, 0.52, y, alongX ? T : 0.56, 0.14, alongX ? 0.56 : T, 0xd8663a, 0.03); if (i % 4 === 0) g.box(x - (alongX ? T / 2 : 0), -0.1, y - (alongX ? 0 : T / 2), 0.72, 1.05, 0.72, 0xfff3d8, 0.05).box(x - (alongX ? T / 2 : 0), 0.95, y - (alongX ? 0 : T / 2), 0.86, 0.16, 0.86, 0xffb61b, 0.04);
        }
      }
    }
    return g;
  }
  /** Talus entre deux paliers, par bandes du haut vers le bas : terre ocre, calcaire, roche grise ou grès. */
  const BANKS = { ile: [0xf4ead0, 0xe3d2a8, 0xcdb88a], montagne: [0xb3b8bf, 0x8c949f, 0xa4abb4], desert: [0xe9a566, 0xc9723f, 0xdd9156], base: [0xd9b27a, 0xb98a55, 0xa0784c] };
  let landKey = ''; const bounds = [-24, -24, 24, 24]; // ville achetée, en unités de scène
  /** La lumière et la caméra suivent la taille de la ville : ombres nettes au début, larges ensuite. */
  function frameZones() {
    bounds.splice(0, 4, Infinity, Infinity, -Infinity, -Infinity); for (let z = 0; z < ZONES; z += 1) if (owns(S, z)) { const [c, r] = zoneBox(z); bounds[0] = Math.min(bounds[0], wx(c)); bounds[1] = Math.min(bounds[1], wx(r)); bounds[2] = Math.max(bounds[2], wx(c + ZONE)); bounds[3] = Math.max(bounds[3], wx(r + ZONE)); }
    const x = (bounds[0] + bounds[2]) / 2; const z = (bounds[1] + bounds[3]) / 2; const half = Math.hypot(bounds[2] - bounds[0], bounds[3] - bounds[1]) / 2; sun.position.set(x - 26 * 1.5, 44 * 1.5, z + 20 * 1.5); sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld(); Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 5, far: 170 }); sun.shadow.camera.updateProjectionMatrix();
  }
  /** Avant le premier travail, le futur chantier n'est qu'un terrain vague : herbe, buissons et un panneau. */
  const vague = () => S.prep <= 1;
  /** Distance de ce coin à l'eau, en cases, jusqu'à 4 : les plages d'une île. */
  const coast = (c, r) => { for (let d = 1; d < 4; d += 1) for (let i = -d; i < d; i += 1) if ([[c + i, r - d], [c + i, r + d - 1], [c - d, r + i], [c + d - 1, r + i]].some(([x, y]) => kindAt(x, y) === 'eau')) return d; return 4; };
  function drawLand() {
    for (const o of [...landGroup.children]) { landGroup.remove(o); o.geometry.dispose(); } const sn = SEASON[seasonNow()]; leaf.color.setRGB(...sn.leaf); const hue = {}; const turf = new THREE.Color(sn.ground); for (const k of Object.keys(TINT)) { hue[k] = new THREE.Color(tintOf(k)); if (k === 'herbe' || k === 'foret') if (place0() !== 'desert') hue[k].lerp(turf, k !== 'foret' ? sn.k : sn.k * 0.7); }
    const rocky = place0() === 'montagne'; const wide = place0() === 'ile' || shoe(); water.scale.x = wide ? 17 : 1; water.position.x = wide ? 0 : wx(OFF + 24.5); if (shoe()) massif.update(`${S.seed}`, terrain(S.seed), relief.level, (c, r) => kindAt(c, r) === 'eau'); const pad = 18; const a = -pad; const b = N + pad; const w = b - a + 1; const pos = []; const col = []; const idx = []; const cc = new THREE.Color(); const c2 = new THREE.Color();
    for (let r = a; r <= b; r += 1) for (let c = a; c <= b; c += 1) {
      const near = [[c, r], [c - 1, r], [c, r - 1], [c - 1, r - 1]].map(([x, y]) => kindAt(x, y)); const wet = near.filter((k) => k === 'eau').length; const jx = !inside(c, r) || wet ? hash(c, r, 3) * 0.7 - 0.35 : 0;
      const h = wet === 4 ? -1.5 : wet ? -0.12 : hill(c, r) + (relief.on ? (relief.level(c, r) + relief.level(c - 1, r) + relief.level(c, r - 1) + relief.level(c - 1, r - 1)) * STEP / 4 : 0); pos.push(wx(c) + jx * T * 0.5, h, wx(r) + jx * 0.6);
      cc.setRGB(0, 0, 0); for (const k of near) { const q = hue[k] || hue.herbe; cc.r += q.r / 4; cc.g += q.g / 4; cc.b += q.b / 4; }
      if (vague() && c >= SITE.c - 1 && r >= SITE.r && c <= SITE.c + SITE.size + 1 && r <= SITE.r + SITE.size + 1) cc.lerp(c2.set(0xc9a468), 0.6 + noise(c / 1.7, r / 1.7, 8) * 0.4); // terre sèche du terrain vague
      if (wet) cc.set(0xf0e4c6); const v = 0.9 + noise(c / 2.6, r / 2.6, 5) * 0.2 - (h > 3 && !relief.on ? 0.05 : 0); if (relief.on && inside(c, r)) { const top = peak(c, r); if (top > 0.4) cc.lerp(c2.set(rocky ? 0x98a1ad : 0xa7a19a), Math.min(1, top / 2.4)); if (rocky && top + noise(c, r, 6) > 4.6) cc.lerp(c2.set(0xffffff), 0.92); if (place0() === 'ile' && !wet) { const sea = coast(c, r); if (sea < 4) cc.lerp(c2.set(0xf3e3b8), sea < 3 ? 0.85 : 0.4); } } else if (rocky) { const snow = h + noise(c, r, 6); if (h > 2.6 || (h > 0.5 && inside(c, r))) cc.lerp(c2.set(0x98a1ad), Math.min(1, h / 3)); if (snow > (inside(c, r) ? 4.1 : 7.4)) cc.lerp(c2.set(0xffffff), 0.92); } else if (h > 6.2) cc.lerp(c2.set(0xe9dcbc), 0.75); const own = [[c, r], [c - 1, r], [c, r - 1], [c - 1, r - 1]].filter(([x, y]) => mine(S, x, y)).length; if (own < 4) cc.lerp(c2.set(0x5f7f74), (inside(c, r) ? 0.42 : 0.55) * (1 - own / 4)); // hors de la ville, le sol s'éteint
      col.push(cc.r * v, cc.g * v, cc.b * v * 0.98);
    }
    for (let r = a; r < b; r += 1) for (let c = a; c < b; c += 1) {
      if (!vague() && c >= SITE.c && r >= SITE.r && c < SITE.c + SITE.size && r < SITE.r + SITE.size) continue;
      if (shoe() && massif.at(c, r)) continue; // la roche a sa propre forme
      const i = (r - a) * w + (c - a); if (relief.mixed(c, r)) { // case au bord d'un palier : son propre sol, puis ses talus
        const n0 = pos.length / 3; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([u, v]) => { const j = (i + u + v * w) * 3; pos.push(wx(c + u), relief.inCell(c, r, u, v) + peak(c + u, r + v), wx(r + v)); col.push(col[j], col[j + 1], col[j + 2]); }); idx.push(n0, n0 + 2, n0 + 1, n0 + 1, n0 + 2, n0 + 3);
        for (const [[p, q], dx, dy] of relief.banks(c, r)) (BANKS[place0()] || BANKS.base).forEach((hex, n, all) => { const m = pos.length / 3; const rim = !inside(c + dx, r + dy); const top = (e) => (rim ? Math.max(e[2], pos[((Math.round((e[1] + HALF) / T) - a) * w + Math.round((e[0] + HALF) / T) - a) * 3 + 1]) : e[2]); const low = (e, i) => top(e) + (e[3] - top(e)) * (i / all.length); // au bord de la carte, le talus rejoint le sol du dehors
          for (const e of [p, q]) for (const y of [low(e, n), low(e, n + 1)]) { const pk = peak(Math.round((e[0] + HALF) / T), Math.round((e[1] + HALF) / T)); pos.push(e[0], y + pk, e[1]); cc.set(hex); col.push(cc.r, cc.g, cc.b); } if ((dx > 0 || dy < 0) !== (rim && [p, q].some((e) => top(e) > e[2] + 0.02))) idx.push(m, m + 2, m + 1, m + 1, m + 2, m + 3); else idx.push(m, m + 1, m + 2, m + 1, m + 3, m + 2); }); continue; }
      if ((c + r) % 2) idx.push(i, i + w, i + 1, i + 1, i + w, i + w + 1); else idx.push(i, i + w, i + w + 1, i, i + w + 1, i + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const U = water.material.uniforms; U.shore.value = shoreMap(a, w, (c, r) => kindAt(c, r) === 'eau', U.shore.value); U.box.value.set(wx(a), wx(a), w * T, w * T); } landMesh = new THREE.Mesh(g, soil); landMesh.receiveShadow = true; landGroup.add(landMesh); if (shoe()) { const m = new THREE.Mesh(massif.build(seasonNow(), (c, r) => inside(c, r)).clone(), soil); m.receiveShadow = true; m.castShadow = true; landGroup.add(m); } const w2 = new THREE.Mesh(limits().geometry(), solid); w2.castShadow = true; w2.receiveShadow = true; landGroup.add(w2);
  }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(24, 260).rotateX(-Math.PI / 2), riverMat(SKY)); water.position.set(wx(OFF + 24.5), -0.42, 0); scene.add(water);

  // --- Routes ----------------------------------------------------------------------------------------
  let roadMesh = null; let roadKey = '';
  const bridgeEdge = (c, r) => c >= N && r === BRIDGE; // la route du pont continue sur l'autre rive
  /** Lumière au sol, sous chaque réverbère. Une seule nappe transparente pour toute la ville. */
  const poolMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new THREE.Vector3(1, 0.68, 0.3) } }, vertexShader: 'attribute vec2 uv2d; varying vec2 u; void main(){ u = uv2d; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float k; uniform vec3 c; varying vec2 u; void main(){ float d = max(0., 1. - length(u)); gl_FragColor = vec4(c * d * d * k, 1.); }' }); let poolMesh = null;
  function drawPools() {
    if (poolMesh) { scene.remove(poolMesh); poolMesh.geometry.dispose(); poolMesh = null; } const p = []; const u = []; const land = terrain(S.seed); for (const k of S.roads) { const c = k % N; const r = (k - c) / N; if (!lampAt(c, r, roadKind(S, k)) || land[k] === 'eau') continue; const x = mid(c); const z = mid(r); const R = 2.6; for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]]) { p.push(x + a * R, 0.17 + lift(x, z), z + b * R); u.push(a, b); } }
    if (!p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv2d', new THREE.Float32BufferAttribute(u, 2)); poolMesh = new THREE.Mesh(g, poolMat); poolMesh.renderOrder = 2; poolMesh.visible = false; scene.add(poolMesh);
  }
  function drawRoads() {
    const own = kindsOf(S); let mix = 7; for (const i in own) mix = (mix * 31 + +i * (own[i] === 'avenue' ? 2 : 3)) % 1e9; const some = mix !== 7; const k = `${S.seed}|${S.roads.length}|${S.roads.reduce((a, b) => (a * 31 + b) % 1e9, 7)}|${mix}|${S.rails?.length || 0}|${S.trams?.length || 0}|${some ? S.buildings.reduce((n, b) => (n * 31 + b.c * N + b.r + (b.size || 0)) % 1e9, 7) : 0}`; if (k === roadKey) return false; roadKey = k;
    if (roadMesh) { scene.remove(roadMesh); roadMesh.geometry.dispose(); }
    const g = streetShape(S.roads, { S, edge: bridgeEdge }); const flat = drape(g.geometry()); g.p = [...flat.attributes.position.array]; const more = relief.works(peak); if (more) g.add(more);
    for (let c = N; c < N + (place0() === 'ile' ? 46 : 16); c += 1) { const wet = kindAt(c, BRIDGE) === 'eau'; const x = mid(c); const z = mid(BRIDGE); const y = wet ? 0 : Math.max(0, hill(c + 0.5, BRIDGE + 0.5)); g.box(x, y - 0.1, z, T, 0.16, T, 0x47546c).box(x, y + 0.05, z, 0.7, 0.02, 0.09, 0xfff4d6); for (const s of [-1, 1]) { g.box(x, y, z + s * 0.9, T, wet ? 0.62 : 0.11, 0.2, wet ? 0xe6d7b4 : 0xf1e7d2); if (wet) g.box(x, -1.6, z + s * 0.8, 0.5, 1.5, 0.35, 0xe1d0a8); } }
    roadMesh = new THREE.Mesh(lights(g.geometry()), solid); roadMesh.receiveShadow = true; roadMesh.castShadow = true; scene.add(roadMesh); drawPools(); return true;
  }

  // --- Voies de train et de tram
  let trackMesh = null; let trackKey = ''; const traffic = createTraffic({ put: (...a) => putMover(...a), path: (a, b) => path(a, b), door: (b) => doorOf(b), lane: (k, w) => lane(k, w) });
  function drawTracks() {
    const sum = (l) => (l || []).reduce((a, b) => (a * 31 + b) % 1e9, 7); const k = `${S.seed}|${sum(S.rails)}|${sum(S.trams)}|${S.trams?.length || S.rails?.length ? S.roads.length : 0}|${S.rails?.length ? S.buildings.reduce((n, b) => (n * 31 + b.c * N + b.r) % 1e9, 7) : 0}`; traffic.refresh(S); if (k === trackKey) return false; trackKey = k; if (trackMesh) { scene.remove(trackMesh); trackMesh.geometry.dispose(); trackMesh = null; }
    if (!S.land && (S.rails?.length || S.trams?.length)) { trackMesh = new THREE.Mesh(drape(tracks(S).geometry()), solid); trackMesh.receiveShadow = true; scene.add(trackMesh); } return true;
  }

  // --- Décor -----------------------------------------------------------------------------------------
  function drawDecor() {
    const dry = place0() === 'desert'; const alp = place0() === 'montagne'; const sun0 = place0() === 'provence'; const TALL = S.land === 'usa' || dry ? 'p/cactus' : S.land === 'japon' || S.land === 'coree' ? 'p/cherry' : alp ? 'p/fir' : place0() === 'ile' ? 'p/palm' : 'p/cypress';
    const list = []; const occ = occupancy(S); const roads = new Set(S.roads); const land = terrain(S.seed); if (ghost) for (let y = 0; y < ghost.h; y += 1) for (let x = 0; x < ghost.w; x += 1) occ.set(key(ghost.c + x, ghost.r + y), -1);
    const busy = (c, r) => !inside(c, r) || occ.has(key(c, r)) || roads.has(key(c, r)) || (!vague() && inSite(S, c, r));
    const [x0, z0, x1, z1] = bounds.map((v) => (v + HALF) / T); const beyond = (c, r) => c < x0 - 14 || r < z0 - 14 || c > x1 + 14 || r > z1 + 14; // trop loin de la ville : rien à dessiner
    const put = (m, c, r, o, j = 0.45) => list.push([m, mid(c) + (hash(c, r, 1) - 0.5) * 2 * j, mid(r) + (hash(c, r, 2) - 0.5) * 2 * j, { rot: hash(c, r, 4) * 6.3, ...o, y: (o.y || 0) + relief.level(c, r) * STEP }]); const grove = living(S);
    for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) {
      if (busy(c, r) || beyond(c, r)) continue; const h = hash(c, r, S.seed); const k = land[key(c, r)]; if (k === 'eau' || k === 'roc') continue; const own = mine(S, c, r); if (!own && hash(c, r, 77) > 0.55) continue; // les zones voisines restent légères
      if (vague() && c >= SITE.c - 1 && r >= SITE.r && c <= SITE.c + SITE.size && r <= SITE.r + SITE.size && !(c > SITE.c && c < SITE.c + 4 && r === SITE.r)) { if (S.prep === 1 && S.paid && (r - SITE.r) * 6 + c - SITE.c < Math.round(36 * siteStep)) continue; const w = hash(c, r, 21); if (w < 0.3) put('nat/Bush_1_A_Color1', c, r, { w: 0.6 + w * 2 }, 0.8); else if (w < 0.38) put('nat/Rock_1_J_Color1', c, r, { w: 0.7 }); else if (w < 0.44) put('nat/Tree_2_A_Color1', c, r, { h: 1.8 }); continue; }
      if (grove && k === 'foret') { const s = treeState(S, key(c, r)); if (s === 'coupe') { need(models, 'p/stump'); put('p/stump', c, r, { s: 1, y: -0.02 }); continue; } if (s === 'jeune') { put(dry ? 'p/palm' : `nat/Tree_${1 + Math.floor(h * 3.99)}_A_Color1`, c, r, dry ? { s: 0.45 } : { h: 0.8 + h * 0.3 }); continue; } }
      if (dry) { if (k === 'foret') { put(h < 0.5 ? 'p/palm' : 'p/olive', c, r, { s: 0.9 + h * 0.5 }); if (h > 0.7) put('nat/Bush_1_A_Color1', c, r, { w: 0.6 }, 0.9); } else if (h < 0.045) put('p/cactus', c, r, { s: 0.8 + h * 6 }); else if (h < 0.07) put('p/palm', c, r, { s: 1.1 }); else if (h < 0.12) put('nat/Rock_1_A_Color1', c, r, { w: 0.6 }); } else if (k === 'foret') { if (alp && h > 0.2) put('p/fir', c, r, { s: 0.85 + h * 0.5 }); else put(`nat/Tree_${1 + Math.floor(h * 3.99)}_A_Color1`, c, r, { h: 1.7 + h * 0.9 }); if (h > 0.6) put('nat/Bush_1_A_Color1', c, r, { w: 0.6, y: 0 }, 0.9); } else { if (sun0 && k !== 'champ' && r % 2 && noise(c / 4.5, r / 4.5, S.seed + 3) > 0.7) { put('p/lavender', c, r, { s: 1, rot: 0 }, 0.02); continue; } if (h < 0.05) put(alp ? 'nat/Rock_1_J_Color1' : 'p/olive', c, r, alp ? { w: 0.9 } : { s: 1 }); else if (h < 0.09) put(TALL, c, r, { s: 0.85 }); else if (h < 0.115) put('p/plane', c, r, { s: 0.95 }); else if (h < 0.19) put('nat/Bush_3_A_Color1', c, r, { w: 0.5 }); else if (h < 0.215) put('nat/Rock_1_A_Color1', c, r, { w: 0.5 }); }
    }
    for (let r = -9; r < N + 9; r += 1) for (let c = -9; c < N + 9; c += 1) { if (inside(c, r) || kindAt(c, r) === 'eau' || kindAt(c - 1, r) === 'eau' || Math.abs(r - BRIDGE) < 2 || beyond(c, r)) continue; const h = hash(c, r, S.seed + 9); if (h > 0.16) continue; put(h < 0.08 ? TALL : h < 0.13 && !dry ? 'p/plane' : dry ? 'p/palm' : 'p/olive', c, r, { s: 0.9 + h * 2, y: hill(c + 0.5, r + 0.5) - 0.15 }); }
    if (shoe()) for (let r = -9; r < N + 9; r += 1) for (let c = -9; c < N + 9; c += 1) { // garrigue, pins et blocs sur les pentes
      if (!massif.at(c, r)) continue; const h = hash(c, r, S.seed + 31); if (h > 0.34) continue; const x = c + 0.25 + hash(c, r, 1) * 0.5; const z = r + 0.25 + hash(c, r, 2) * 0.5; const y = massif.top(x, z); if (y == null) continue; list.push([h < 0.1 ? 'nat/Bush_1_A_Color1' : h < 0.2 ? 'p/pine' : h < 0.24 ? 'p/cypress' : h < 0.29 ? 'nat/Bush_3_A_Color1' : 'nat/Rock_1_A_Color1', wx(x), wx(z), { rot: h * 40, y: y - 0.12, ...(h < 0.1 || h >= 0.24 ? { w: 0.6 + h * 1.6 } : { s: 0.75 + h }) }]); }
    findLodes(); for (const l of lodes) if (l.kind !== 'foret') list.push([`p/lode_${l.kind}`, l.x, l.z, { rot: 0.6, s: 1.45, y: lift(l.x, l.z) }]);
    entities.set('decor', { x: 0, z: 0, list, flat: true });
  }

  // --- Chantier ITER ---------------------------------------------------------------------------------
  let siteMesh = null; let siteY = 0; let siteStep = 0; let siteKey = ''; const siteAt = [wx(SITE.c + SITE.size / 2), wx(SITE.r + SITE.size / 2)];
  const crane = new THREE.Group(); const jib = new THREE.Group(); const load = new THREE.Group(); let hookY = 0;
  { const g = new Shape(); g.box(0, 0, 0, 1.2, 0.35, 1.2, 0xd8d2c4, 0.05); for (let y = 0.35; y < 7; y += 0.7) { for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) g.box(x, y, z, 0.09, 0.7, 0.09, 0xffb61b); g.box(0, y, 0, 0.5, 0.07, 0.5, 0xe89c10); }
    const m = new THREE.Mesh(g.geometry(), solid); m.castShadow = true; crane.add(m);
    const j = new Shape(); j.box(0, 0, 0, 0.7, 0.75, 0.7, 0xffb61b, 0.05).box(0.2, 0.15, 0.36, 0.35, 0.4, 0.06, 0x9fdcf0).box(2.9, 0.75, 0, 7, 0.1, 0.36, 0xffb61b).box(2.7, 1.15, 0, 5.8, 0.08, 0.08, 0xe89c10).box(-1.7, 0.75, 0, 2.4, 0.1, 0.36, 0xffb61b).box(-2.5, 0.35, 0, 0.8, 0.55, 0.6, 0x8b95a5, 0.05).box(0, 0.75, 0, 0.12, 1.2, 0.12, 0xe89c10); for (let x = 0.4; x < 5.8; x += 0.6) j.box(x, 0.8, 0, 0.06, 0.38, 0.06, 0xe89c10);
    const jm = new THREE.Mesh(j.geometry(), solid); jm.castShadow = false; jib.add(jm); jib.position.y = 7; crane.add(jib);
    const l = new Shape(); l.box(0, 0, 0, 0.03, 1, 0.03, 0x33415c); const cable = new THREE.Mesh(l.geometry(), solid); const b = new Shape(); b.box(0, 0, 0, 1.3, 0.2, 0.26, 0xe8823a, 0.03).box(0, 0.2, 0, 0.12, 0.2, 0.12, 0x33415c); const beam = new THREE.Mesh(b.geometry(), solid); load.add(cable, beam); load.userData = { cable, beam }; load.position.set(4.6, 0.75, 0); jib.add(load); }
  crane.position.set(siteAt[0] + 5.0, 0.12, siteAt[1] - 5.0); scene.add(crane);

  // Avancement visible : chaque étape se dessine en STEPS paliers, un tous les 5 %.
  const STEPS = 20; const span = (f, a, b) => Math.min(1, Math.max(0, (f - a) / (b - a))); const nth = (f, n, i) => { const v = f * n - i; return v < 1e-6 ? 0 : v > 1 - 1e-6 ? 1 : v; }; // part de la i-ième pièce sur n
  /** Le tokamak, étape par étape : portique, cryostat, bobines et secteurs, solénoïde, équipements, coupole nervurée. */
  function machine(g, stage, part, y0, set) {
    const done = (k) => (stage > k ? 1 : stage === k ? part : 0); const hall = done(4); const cryo = done(5); const lid = done(10); const mid0 = 0.25; const PI2 = Math.PI * 2;
    if (hall) { // hall ouvert : façade bleue au fond et demi-portique roulant, pour ne jamais cacher la machine
      const h = 5.6; const up = (t, o) => { if (t > 0) g.add(o.rise(t)); }; const legs = span(hall, 0, 0.35); const foot = span(hall, 0.2, 0.45); const beam = span(hall, 0.4, 0.65); const rail = span(hall, 0.75, 1);
      for (const x of [-4.9, 0, 4.9]) up(legs, new Shape().box(x, 0.1, -4.9, 0.36, h, 0.36, 0xf4f6f8, 0.03)); up(foot, new Shape().box(-4.6, 0.1, 4.0, 0.36, h, 0.6, 0xf4f6f8, 0.03)); if (foot) g.box(-4.6, 0.1, 4.0, 0.7, 0.3, 1.5, 0x33415c, 0.04);
      if (beam) g.box(-5.2 + 5.2 * beam, h, -4.9, 10.4 * beam, 0.34, 0.4, 0x2678dc); if (rail) g.box(-4.6, h + 0.34, -5.2 + 4.8 * rail, 0.5, 0.4, 9.6 * rail, 0xffb61b); if (hall >= 1) g.box(-4.6, h - 0.3, 0.6, 0.8, 0.7, 0.9, 0x33415c, 0.04).box(-4.6, h - 2.1, 0.6, 0.05, 1.9, 0.05, 0x33415c);
      for (let i = 0; i < 9; i += 1) up(nth(span(hall, 0.5, 0.95), 9, i), new Shape().box(-4.4 + i * 1.1, 0.1, -5.0, 0.98, 2.4, 0.12, i % 2 ? 0x2f6bc9 : 0x4a8fdc));
    }
    if (cryo) { const to = PI2 * cryo; const n = Math.max(3, Math.round(54 * cryo)); g.ring(y0 + 0.5, 3.12, 3.3, 2.7, 0xc9d3dc, n, 0, to); for (let i = 0; i < n; i += 3) { const a = ((i + 0.5) / 54) * PI2; g.add(new Shape().box(0, 0, 0, 0.12, 2.8, 0.14, 0x9fb0c0), Math.cos(a) * 3.36, y0 + 0.5, Math.sin(a) * 3.36, -a); } if (cryo >= 1) g.ring(y0 + 3.2, 3.05, 3.45, 0.14, 0xe8eef3, 54); }
    const back = PI2 * (5 / 9); const seats = 18; const first = done(6); const ring = done(7); // on commence au fond, bien en vue ; module : un secteur puis deux bobines ; anneau : les huit autres secteurs et seize bobines
    const live = set && stage === 7 ? set : null; const start = set?.first && stage === 6 ? set : null; // les pièces livrées se posent une à une ; un ensemble complet reçoit son arc doré
    const sect = (i) => (i ? (live ? +(live.sect >= i) : nth(ring, 8, i - 1)) : start ? Math.min(1, start.sect) : span(first, 0, 0.4)); const coilAt = (i) => (i < 2 ? (start ? +(start.coils > i) : nth(span(first, 0.35, 1), 2, i)) : live ? +(live.coils > i - 2) : nth(ring, 16, i - 2)); const lined = (i) => (i ? (live ? +(live.lots >= i) : stage > 7 ? 1 : 0) : start ? Math.min(1, start.screens / 48) : stage > 6 ? 1 : 0);
    if (stage < 10) for (let i = 0; i < 9; i += 1) { const f = lined(i); const a = back + (i / 9) * PI2; const n = Math.round(6 * f); for (let k = 0; k < n; k += 1) { const w = a + ((k + 0.5) / 6) * (PI2 / 9); g.add(new Shape().box(0, 0, 0, 0.07, 0.62, 0.17, k % 2 ? 0xe8823a : 0xd8663a, 0.01), Math.cos(w) * 1.17, mid0 - 0.31, Math.sin(w) * 1.17, -w); } if (live && i && live.done >= i) g.ring(y0 + 0.62, 2.78, 2.98, 0.09, 0xffb61b, 5, a + 0.03, a + PI2 / 9 - 0.03); }
    for (let i = 0; i < 9; i += 1) { const t = sect(i); const a = back + (i / 9) * PI2; if (t > 0) g.add(new Shape().torus(mid0, 1.95, 0.72, i % 2 ? 0xaebdca : 0xbfccd7, 5, 12, a + 0.015, a + PI2 / 9 - 0.015, 1.35).rise(t)); }
    const D = first ? coil(0xd98a3d) : null; for (let i = 0; i < seats; i += 1) { const t = coilAt(i); const a = back + ((i + 0.5) / seats) * PI2; if (t > 0) g.add(t < 1 ? coil(0xd98a3d).rise(t) : D, Math.cos(a) * 1.9, mid0, Math.sin(a) * 1.9, -a, 0.98); }
    for (let i = 0; i < 6; i += 1) { const t = nth(done(8), 6, i); if (t > 0) g.add(new Shape().cyl(0, y0 + 0.75 + i * 0.68, 0, 0.62, 0.62, 0.62, i % 2 ? 0x3f86e0 : 0x2456b8, 20).cyl(0, y0 + 1.37 + i * 0.68, 0, 0.66, 0.66, 0.06, 0xffb61b, 20).rise(t)); } if (done(8) >= 1) g.cyl(0, y0 + 4.85, 0, 0.75, 0.55, 0.22, 0xe8eef3, 20);
    const eq = done(9); for (let i = 0; i < 12; i += 1) { // une armoire, puis l'appareil qu'elle commande
      const a = ((i + 0.5) / 12) * PI2; const box = nth(eq, 24, i * 2); const port = nth(eq, 24, i * 2 + 1); if (box > 0) g.add(new Shape().box(Math.cos(a) * 4.75, 0.1, Math.sin(a) * 4.75, 0.42, 0.62, 0.42, 0xf4f6f8, 0.03).rise(box));
      if (port > 0) g.add(new Shape().box(0, 0, 0, 1.0, 0.42, 0.42, i % 3 ? 0x35a58f : 0xe8823a, 0.04).box(0.55, -0.05, 0, 0.12, 0.52, 0.52, 0xe8eef3).box(0.85, 0.12, 0, 0.75, 0.2, 0.24, i % 3 ? 0x35a58f : 0xe8823a).rise(port), Math.cos(a) * 3.55, 0.3, Math.sin(a) * 3.55, -a); }
    if (lid) { const f = span(lid, 0, 0.9); const lvl = [[3.3, 0.95], [3.0, 1.75], [2.35, 2.4], [1.35, 2.85]]; for (let i = 0; i < 18; i += 1) { const t = nth(f, 18, i); if (t <= 0) break; const a = (i / 18) * PI2; const rib = new Shape(); for (let k = 0; k < 3; k += 1) { const [r1, h1] = lvl[k]; const [r2, h2] = lvl[k + 1]; const l = Math.hypot(r1 - r2, h2 - h1); const w = Math.atan2(r1 - r2, h2 - h1); const o = new Shape().box(0, 0, 0, 0.13, l, 0.16, 0xf4f6f8, 0.02); for (let j = 0; j < o.p.length; j += 3) { const x = o.p[j]; const y = o.p[j + 1]; o.p[j] = x * Math.cos(w) - y * Math.sin(w); o.p[j + 1] = x * Math.sin(w) + y * Math.cos(w); } rib.add(o, r1, h1, 0); } g.add(rib.rise(t), 0, 0, 0, -a); }
      for (const [r1, h1] of lvl.slice(1)) g.ring(h1 - 0.06, r1 - 0.1, r1 + 0.06, 0.14, 0x2678dc, Math.max(3, Math.round(54 * f)), 0, PI2 * f); const cap = span(lid, 0.85, 1); if (cap) g.add(new Shape().cyl(0, 2.8, 0, 1.4, 1.0, 0.25, 0xe8eef3, 24).cyl(0, 3.05, 0, 0.5, 0.42, 0.35, 0xffb61b, 18).rise(cap)); }
    const end = done(11); if (end) { // dernière étape : conduite de courant, réservoirs de deutérium et de tritium, puis les drapeaux
      const f = span(end, 0, 0.45); g.ring(0.1, 4.2, 4.42, 0.16, 0xffb61b, Math.max(3, Math.round(60 * f)), 0, PI2 * f); for (let i = 0; i < 4; i += 1) { const t = nth(span(end, 0.35, 0.7), 4, i); if (t > 0) g.add(new Shape().cyl(5.55, 0.1, -0.6 + i * 0.85, 0.3, 0.3, 1.0, 0xf4f8fb, 14).cyl(5.55, 0.6, -0.6 + i * 0.85, 0.31, 0.31, 0.2, i < 2 ? 0x2678dc : 0x35a58f, 14).ball(5.55, 1.1, -0.6 + i * 0.85, 0.3, 0xdfe9f1, 0.18, 10).rise(t)); }
      for (let i = 0; i < 12; i += 1) { const t = nth(span(end, 0.6, 1), 12, i); if (t <= 0) break; const a = (i / 12) * PI2; const o = new Shape().cyl(0, 0.1, 0, 0.05, 0.05, 1.7, 0xffffff, 5); if (t >= 1) o.box(0.25, 1.45, 0, 0.46, 0.3, 0.03, [0x2456b8, 0xffb61b, 0xd83a3a, 0x35a58f][i % 4]); g.add(o.rise(t), Math.cos(a) * 5.0, 0, Math.sin(a) * 5.0); }
    }
  }
  /** Au centre d'un territoire partenaire : la halle d'expédition et la pièce qu'on y fabrique. */
  function dockShape(land) {
    const g = new Shape(); const H = SITE.size; const [a, b, c] = FLAG[land]; g.box(0, -0.05, 0, H * 2, 0.17, H * 2, 0xe8dcc0).box(0, 0.12, 1.6, 9.5, 0.05, 0.9, 0x47546c).box(0, 0.12, 3.4, 9.5, 0.05, 0.9, 0x47546c);
    g.box(-0.4, 0.1, -3.4, 9.4, 2.8, 3.2, 0xeef2f6, 0.05).gable(-0.4, 2.9, -3.4, 9.4, 3.2, 1.0, 0x3b4f70, 0.15, 0xeef2f6); [a, b, c].forEach((h, i) => g.box(-0.4, 2.35 - i * 0.24, -1.78, 9.44, 0.24, 0.05, h)); for (let i = 0; i < 4; i += 1) g.box(-3.7 + i * 2.2, 0.1, -1.78, 1.6, 1.5, 0.08, 0x33415c);
    for (let i = 0; i < 9; i += 1) g.box(-4.4 + (i % 5) * 1.35, 0.12 + (i > 4 ? 0.62 : 0), 5.0, 1.2, 0.6, 0.62, [0x2678dc, 0xe8823a, 0x35a58f, 0xffb61b, 0xd83a3a][i % 5], 0.02);
    for (const x of [3.4, 5.2]) for (const z of [0.9, 4.1]) g.box(x, 0.1, z, 0.22, 3.6, 0.22, 0xffb61b); g.box(4.3, 3.7, 0.9, 2.2, 0.3, 0.26, 0xffb61b).box(4.3, 3.7, 4.1, 2.2, 0.3, 0.26, 0xffb61b).box(4.3, 4.0, 2.5, 0.4, 0.26, 4.4, 0xe89c10);
    LANDS[land].lines.forEach((r, i) => { g.box(-2.2 + i * 3.2, 0.12, 0.2, 1.9, 0.3, 1.6, 0x33415c, 0.04); g.add(sample(r), -2.2 + i * 3.2, 0.42, 0.2, 0, 1.35); });
    g.cyl(-5.4, 0.1, -0.6, 0.05, 0.05, 4.2, 0xffffff, 6); [a, b, c].forEach((h, i) => g.box(-4.8, 4.0 - i * 0.26, -0.6, 1.15, 0.26, 0.04, h)); return g;
  }
  // Plasma : le seul objet lumineux du jeu, réservé au tokamak terminé.
  const glow = new THREE.MeshBasicMaterial({ color: 0xff4fd0 });
  const plasma = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.42, 14, 60).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff7de0, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); plasma.visible = false; plasma.position.set(siteAt[0], 0.25, siteAt[1]); plasma.renderOrder = 3; scene.add(plasma); for (const [r, w, y] of [[2.95, 0.14, 1.95], [2.0, 0.11, 2.62]]) { const halo = new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 60).rotateX(Math.PI / 2), glow); halo.position.y = y; halo.renderOrder = 3; plasma.add(halo); }
  /** Terrain vague : un panneau au bord de la route. Une fois acheté, des piquets en marquent le tour. */
  /** Bande qui entoure le chantier, jusqu'à la clôture : on voit d'un coup d'œil où la ville s'arrête. `look` : terrain nu, travaux, tokamak fini ou parc. */
  function yard(g, look) {
    const taken = new Set([...S.roads, ...(S.rails || [])]); const L = SITE.size + T; const ground = { lot: 0, works: 0xd9c398, done: 0xe8e2d3, park: 0x94c65c }[look];
    for (const k of stripOf(S)) {
      if (taken.has(k)) continue; const c = k % N; const r = (k - c) / N; const x = mid(c) - siteAt[0]; const z = mid(r) - siteAt[1]; if (ground) g.box(x, -0.1, z, T, 0.18, T, ground);
      const sides = [c < SITE.c && [-L, z, 0], c >= SITE.c + SITE.size && [L, z, 0], r >= SITE.r + SITE.size && [x, L, 1]].filter(Boolean); if (r === SITE.r) sides.push([x, -SITE.size, 1]);
      for (const [px, pz, flat] of sides) {
        const inX = flat ? 0 : -Math.sign(px); const inZ = flat ? -Math.sign(pz) : 0; const put = (d, y, along, w, h, th, hex) => g.box(px + inX * d + (flat ? along : 0), y, pz + inZ * d + (flat ? 0 : along), flat ? w : th, h, flat ? th : w, hex);
        if (look === 'lot') { put(0.15, 0, -0.5, 0.13, 0.85, 0.13, 0x8a5a36); put(0.15, 0, 0.5, 0.13, 0.85, 0.13, 0x8a5a36); put(0.15, 0.6, 0, T, 0.09, 0.05, 0xf0503c); put(0.15, 0.36, 0, T, 0.05, 0.04, 0xffffff); }
        if (look === 'works') { for (let i = 0; i < 4; i += 1) put(0.52, 0.08, -0.75 + i * 0.5, 0.5, 0.03, 0.42, i % 2 ? 0x2b2f3a : 0xffc21a); for (const i of [-0.5, 0.5]) put(0.15, 0.08, i, 0.92, 0.62, 0.08, i < 0 ? 0xffffff : 0xe8823a); }
        if (look === 'done') { put(0.22, 0.08, 0, T, 0.42, 0.34, 0x6fae48); put(0.62, 0.08, 0, T, 0.04, 0.2, 0xffffff); }
        if (look === 'park') put(0.2, 0.08, 0, T, 0.34, 0.3, 0x7fb552);
      }
    }
    if (look !== 'works') return; const free = (c, r) => !taken.has(key(c, r)); const at = (c, r) => [mid(c) - siteAt[0], mid(r) - siteAt[1]]; const [a, b] = [SITE.c - 1, SITE.c + SITE.size]; // matériel posé au bord
    if (free(a, SITE.r + 4)) { const [x, z] = at(a, SITE.r + 4); for (let i = 0; i < 3; i += 1) g.box(x + 0.35, 0.08 + i * 0.16, z, 0.8 - i * 0.15, 0.14, 1.7, 0xe8823a); }
    if (free(b, SITE.r + 1)) { const [x, z] = at(b, SITE.r + 1); g.box(x - 0.3, 0.08, z, 0.8, 0.75, 1.7, 0x2678dc, 0.03); } if (free(b, SITE.r + 2)) { const [x, z] = at(b, SITE.r + 2); g.box(x - 0.3, 0.08, z, 0.8, 0.75, 1.7, 0x35a58f, 0.03); }
    if (free(SITE.c + 4, b)) { const [x, z] = at(SITE.c + 4, b); for (let i = 0; i < 3; i += 1) g.cyl(x - 0.6 + i * 0.6, 0.08, z - 0.3, 0.26, 0.26, 0.42, i % 2 ? 0xffb61b : 0xc69c66, 10); }
  }
  function lotShape(bought, f = 0) {
    const g = new Shape(); const H = SITE.size; for (const s of [-1, 1]) g.box(-2 + s * 0.95, 0, -H + 0.9, 0.12, 1.5, 0.12, 0x8a5a36);
    g.box(-2, 0.75, -H + 0.9, 2.5, 1.1, 0.1, 0xf4f8fb, 0.03).box(-2, 1.52, -H + 0.96, 2.5, 0.33, 0.04, bought ? 0x35a58f : 0x2678dc).box(-2, 1.2, -H + 0.96, 1.9, 0.09, 0.03, 0x8b95a5).box(-2, 0.98, -H + 0.96, 1.4, 0.09, 0.03, 0x8b95a5);
    if (bought) for (let k = 0; k < Math.round(36 * f); k += 1) g.box(-H + 1 + (k % 6) * 2, -0.1, -H + 1 + Math.floor(k / 6) * 2, 2, 0.17, 2, 0xc79f6c); // le terrain se dégage rangée par rangée
    yard(g, bought ? 'works' : 'lot');
    return g;
  }
  function siteShape(stage, part, early = 1, set = null) {
    const g = new Shape(); const H = SITE.size; const R = 4.35; const done = (k) => (stage > k ? 1 : stage === k ? part : 0); const flat = done(0); const dig = done(1); const slab = done(2); const frame = done(3);
    const seg = 60; const topAt = (i) => (i < seg * flat - 1e-6 ? 0xe8dcc0 : 0xc79f6c); const bench = (i) => (dig >= 1 ? 4 : Math.floor((Math.round(dig * STEPS) + 4 - Math.floor(((i + seg) % seg) / 12)) / 5)); const deep = (i) => bench(i) * 0.5875; const depth = dig > 0 ? 0.25 + dig * 2.1 : 0;
    // Plateforme carrée percée d'un cercle
    const sq = (a) => { const c = Math.cos(a); const s = Math.sin(a); const k = H / Math.max(Math.abs(c), Math.abs(s)); return [c * k, 0.1, s * k]; }; const ci = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    for (let i = 0; i < seg; i += 1) { const a = (i / seg) * Math.PI * 2; const b = ((i + 1) / seg) * Math.PI * 2; g.quad(ci(a, R, 0.1), ci(b, R, 0.1), sq(b), sq(a), topAt(i)); if (!bench(i)) g.tri(ci(b, R, 0.1), ci(a, R, 0.1), [0, 0.1, 0], topAt(i)); }
    for (const s of [-1, 1]) { g.box(0, -0.1, s * (H - 0.1), H * 2, 0.26, 0.2, 0xf6efe0).box(s * (H - 0.1), -0.1, 0, 0.2, 0.26, H * 2, 0xf6efe0); }
    if (dig) for (let i = 0; i < seg; i += 1) { // la fouille descend par cinq secteurs et quatre paliers
      const a = (i / seg) * Math.PI * 2; const b = ((i + 1) / seg) * Math.PI * 2; const d = deep(i); const prev = deep(i - 1); if (Math.abs(prev - d) > 0.01) { const l = 0.1 - Math.max(d, prev); const h = 0.1 - Math.min(d, prev); const m = (h + 0.1) / 2; for (const w of [[[0, l, 0], ci(a, R - 0.6, l), ci(a, R - 0.6, h), [0, h, 0]], [ci(a, R - 0.6, l), ci(a, R, l), ci(a, R - 0.45, m), ci(a, R - 0.6, h)], [ci(a, R, l), ci(a, R, 0.1), ci(a, R - 0.18, m), ci(a, R - 0.45, m)]]) g.quad(...w, 0xd2ac74).quad(...w.reverse(), 0xd2ac74); }
      if (!d) continue; const y = 0.1 - d; const mid1 = y + d * 0.5; g.quad(ci(b, R, 0.1), ci(a, R, 0.1), ci(a, R - 0.18, mid1), ci(b, R - 0.18, mid1), 0xd2ac74).quad(ci(b, R - 0.18, mid1), ci(a, R - 0.18, mid1), ci(a, R - 0.45, mid1), ci(b, R - 0.45, mid1), 0xdcb983).quad(ci(b, R - 0.45, mid1), ci(a, R - 0.45, mid1), ci(a, R - 0.6, y), ci(b, R - 0.6, y), 0xbf9860).tri(ci(b, R - 0.6, y), ci(a, R - 0.6, y), [0, y, 0], 0xcfa96f);
    }
    const y0 = 0.1 - depth;
    if (slab) { const to = Math.PI * 2 * slab; const n = Math.max(3, Math.round(40 * slab)); g.ring(y0, 0, 3.7, 0.3, 0xcfd4d8, n, 0, to).ring(y0 + 0.3, 1.0, 1.35, 0.35, 0xe3e7ea, n, 0, to).ring(y0 + 0.3, 3.3, 3.65, 0.75, 0xe3e7ea, n, 0, to); for (let i = 0; i < 18 * slab; i += 1) { const a = (i / 18) * Math.PI * 2; g.cyl(Math.cos(a) * 2.35, y0 + 0.3, Math.sin(a) * 2.35, 0.16, 0.14, 0.45, 0xb9c0c7, 8); } } else if (dig) for (let i = 0; i < 9; i += 1) { const a = i * 0.7; const d = deep(Math.floor((a / 6.2832) * seg)); if (d) g.box(Math.cos(a) * 2.2, 0.1 - d, Math.sin(a) * 2.2, 0.7, 0.25, 0.5, 0xb98f58, 0.08); }
    if (frame) { // charpente circulaire : poteaux blancs, ceintures orange
      const n = 18; const h = 3.1; const PI2 = Math.PI * 2; const post = () => new Shape().box(0, 0, 0, 0.3, h + depth, 0.24, 0xf4f6f8, 0.03).box(-0.18, h + depth - 0.55, 0, 0.12, 0.3, 0.4, 0xe8823a).box(-0.18, h * 0.45 + depth, 0, 0.12, 0.24, 0.4, 0xe8823a);
      for (let i = 0; i < n; i += 1) { const t = nth(span(frame, 0, 0.5), n, i); if (t <= 0) break; const a = (i / n) * PI2; g.add(post().rise(t), Math.cos(a) * 3.95, y0, Math.sin(a) * 3.95, -a); }
      const belt = (f, y, r0, r1, w, hex) => { if (f > 0) g.ring(y, r0, r1, w, hex, Math.max(3, Math.round(54 * f)), 0, PI2 * f); }; belt(span(frame, 0.4, 0.65), 1.4, 3.55, 3.9, 0.22, 0xe8823a); belt(span(frame, 0.55, 0.8), 2.65, 3.55, 3.9, 0.22, 0xe8823a); belt(span(frame, 0.7, 1), 3.2, 3.5, 4.2, 0.18, 0xf4f6f8); belt(span(frame, 0.8, 1), y0 + 0.65, 1.5, 2.9, 0.55, 0xb7c2cc); belt(span(frame, 0.8, 1), y0 + 1.2, 1.7, 2.7, 0.2, 0xffb61b);
      for (let i = 0; i < n; i += 1) { const t = nth(span(frame, 0.65, 1), n, i); if (t <= 0) break; const a = ((i + 0.5) / n) * PI2; g.add(new Shape().box(0, 0, 0, 0.05, 1.1, 1.18, i % 3 ? 0x2678dc : 0x4a9bea).rise(t), Math.cos(a) * 4.02, 0.35, Math.sin(a) * 4.02, -a); }
    }
    machine(g, stage, part, y0, set);
    const U = S.decom ? {} : S.sites || {}; reuse(g, U); const lv = giant(); if (stage >= 12 && lv >= 0) for (let i = 0; i < 6; i += 1) { const x = -3.1 + i * 1.02; g.box(x, 0.1, 5.35, 0.86, 1.15, 0.8, 0xf4f8fb, 0.05).box(x, 1.25, 5.35, 0.5, 0.12, 0.5, 0x33415c).box(x, 0.3, 5.76, 0.5, 0.7, 0.04, i < lv ? 0x3fe0b0 : 0x3a4a66); } // batteries géantes, une lumière par sixième
    // Abords : cabanes, matériaux, balisage
    const P = S.prep ?? 9; const got = (k) => (P > k ? 1 : P === k ? early : 0); const road = got(2); const base = got(3); // travaux d'avant chantier : piste, puis cabanes et clôture
    if (stage < 4) for (let i = 0; i < 20; i += 1) if (nth(road, 20, i) >= 1) g.box(-5.1, 0.02, -H + 0.3 + i * 0.6, 1.3, 0.1, 0.62, i % 2 ? 0xcdb98f : 0xc4ae82);
    if (!S.land) yard(g, stage < 12 ? 'works' : 'done');
    if (!U.ateliers && base > 0) { g.add(new Shape().box(-5.1, 0.1, 4.9, 1.7, 0.8, 0.85, 0x2678dc, 0.04).box(-5.1, 0.9, 4.9, 1.7, 0.75, 0.85, 0xf4f6f8, 0.04).rise(base)); if (base >= 1) g.box(-5.5, 1.1, 5.34, 0.35, 0.35, 0.04, 0x7fc4e8).box(-4.7, 1.1, 5.34, 0.35, 0.35, 0.04, 0x7fc4e8).box(-5.1, 0.12, 5.34, 0.36, 0.62, 0.05, 0xf4f6f8); }
    if (!U.laboratoire && P > 2) for (let i = 0; i < 3; i += 1) g.box(5.0, 0.1 + i * 0.16, 4.9, 1.5, 0.14, 0.9 - i * 0.12, i % 2 ? 0xd9b98a : 0xc69c66);
    if (stage >= 3 && !U.hall) for (let i = 0; i < 4; i += 1) g.box(-5.0, 0.1 + i * 0.15, -5.0 + (i % 2) * 0.1, 1.7, 0.13, 0.7, 0xe8823a);
    if (stage < 1 && P > 4) for (let i = 0; i < 16; i += 1) { const a = (i / 16) * Math.PI * 2; g.box(Math.cos(a) * R, 0.1, Math.sin(a) * R, 0.09, 0.5, 0.09, i % 2 ? 0xffffff : 0xe8823a); }
    return g;
  }
  /** Nouvel usage de chaque installation, visible autour de la machine. */
  function reuse(g, U) {
    if (U.hall) { const c = { campus: 0x8fd0e8, civil: 0xe8823a, logistique: 0x2678dc }[U.hall]; g.box(0, 0.1, -5.5, 9.6, 3.2, 0.9, 0xf4f8fb, 0.05).box(0, 0.9, -5.02, 9.0, 0.7, 0.06, c).box(0, 2.0, -5.02, 9.0, 0.7, 0.06, c); if (U.hall === 'campus') for (let i = 0; i < 7; i += 1) g.ball(-3.9 + i * 1.3, 3.5, -5.5, 0.42, 0x6fae48, 0.36, 7); else if (U.hall === 'civil') for (const x of [-3, 0, 3]) g.cyl(x, 3.3, -5.5, 0.3, 0.26, 1.3, 0xc3ced9, 10).cyl(x, 4.4, -5.5, 0.3, 0.3, 0.16, 0xe8823a, 10); else for (let i = 0; i < 8; i += 1) g.box(-4 + i * 1.15, 3.3, -5.5, 1.05, 0.5, 0.6, [0x2678dc, 0xffb61b, 0x35a58f, 0xd83a3a][i % 4], 0.02); }
    if (U.ateliers) { g.box(-5.0, 0.1, 4.8, 1.8, 1.3, 1.7, 0xf2e3c2, 0.04).gable(-5.0, 1.4, 4.8, 1.8, 1.7, 0.5, U.ateliers === 'produire' ? 0x5c6b8a : 0xffb61b, 0.12, 0xf2e3c2).box(-5.0, 0.1, 5.68, 0.8, 0.9, 0.05, 0x24324c); if (U.ateliers === 'produire') g.cyl(-5.5, 1.5, 4.3, 0.16, 0.13, 1.2, 0x8b95a5, 8); else g.box(-5.0, 1.0, 5.7, 1.2, 0.3, 0.06, 0x2678dc); }
    if (U.laboratoire) { g.cyl(5.0, 0.1, 4.8, 0.95, 0.95, 0.9, 0xf4f8fb, 20).ball(5.0, 1.0, 4.8, 0.92, U.laboratoire === 'universite' ? 0xd8663a : 0x7cc4e6, 0.72, 16).box(5.0, 0.1, 5.75, 0.5, 0.7, 0.1, 0x24324c); if (U.laboratoire === 'universite') for (const x of [-0.6, -0.2, 0.2, 0.6]) g.cyl(5.0 + x, 0.1, 5.75, 0.07, 0.07, 0.95, 0xffffff, 8); }
    if (U.terrain === 'promenade') for (let i = 0; i < 7; i += 1) { const a = i * 0.9; g.cyl(4.9 + Math.cos(a) * 0.8, 0.1, -3.4 + Math.sin(a) * 0.9, 0.07, 0.05, 0.5, 0x8a5a36, 6).ball(4.9 + Math.cos(a) * 0.8, 0.85, -3.4 + Math.sin(a) * 0.9, 0.38, i % 2 ? 0x86b944 : 0xf0a7c4, 0.32, 8); } else if (U.terrain === 'essais') g.box(5.0, 0.1, -2.9, 1.5, 0.05, 3.6, 0x47546c).box(5.0, 0.16, -2.9, 0.1, 0.02, 3.4, 0xffffff).box(5.0, 0.15, -4.5, 1.4, 0.03, 0.2, 0xffffff).box(5.0, 0.16, -2.2, 0.5, 0.26, 0.9, 0xd83a3a, 0.08); else if (U.terrain === 'solaire') for (let i = 0; i < 4; i += 1) { const z = -4.5 + i * 0.95; g.quad([4.3, 0.2, z + 0.4], [5.8, 0.2, z + 0.4], [5.8, 0.62, z - 0.3], [4.3, 0.62, z - 0.3], 0x2456a8).box(5.05, 0.1, z - 0.2, 1.4, 0.35, 0.06, 0x8c97a8); }
  }
  // Villes de l'énergie : elles s'allument à l'horizon, au-delà des collines.
  const far = new THREE.Group(); scene.add(far); let farKey = ''; const AWAY = { solaris: [-34, -58, 0xffb61b], ferrum: [-60, -8, 0xe8823a], verde: [-58, 40, 0x35a58f], nova: [6, -62, 0x8a63d2] };
  function drawCities() {
    const list = S.land ? [] : Object.keys(AWAY).filter((k) => S.done?.includes(k)); const k = list.join(); if (k === farKey) return; farKey = k; for (const o of [...far.children]) { far.remove(o); o.geometry.dispose(); }
    for (const id of list) { const [x, z, hue] = AWAY[id]; const g = new Shape(); g.cyl(0, -3, 0, 9, 8, 3.2, 0x9ccb57, 26); for (let i = 0; i < 26; i += 1) { const a = i * 2.4; const r = Math.sqrt(i) * 1.45; const h = 7.2 * Math.exp(-r / 4.2) + 1 + hash(i, 3, x + 99) * 1.2; const px = Math.cos(a) * r; const pz = Math.sin(a) * r; g.box(px, 0.2, pz, 1.25, h, 1.25, i % 3 ? 0xf4f8fb : hue, 0.06).box(px, 0.2 + h, pz, 0.8, 0.14, 0.8, hue); for (let f = 0.8; f < h - 0.4; f += 0.8) g.box(px, f, pz, 1.29, 0.24, 1.29, 0x7cc4e6); } g.cyl(0, 8.4, 0, 0.1, 0.05, 2.4, 0xffffff, 6).ball(0, 11, 0, 0.3, hue, 0.3, 8); const m = new THREE.Mesh(g.geometry(), solid); const X = x * 1.55; const Z = z * 1.55; m.position.set(X, hill(Math.floor((X + HALF) / T), Math.floor((Z + HALF) / T)) + 0.6, Z); far.add(m); }
  }
  // Démontage : la construction rejouée à l'envers, un petit pas à la fois, puis l'anneau de pierre.
  const BACK = [12, 11, 8, 6, 4, 2, 0]; const undone = () => { const d = S.land ? null : decomAt(S); if (!d) return null; const a = BACK[d.n]; const b = BACK[Math.min(6, d.n + 1)]; return Math.round((a + (b - a) * d.part) * STEPS) / STEPS; };
  const plantOn = () => !!S.land && !!S.root?.nat?.done.includes(S.land); const aglow = () => plantOn() || !S.land && S.stage >= STAGES.length && !S.decom; const giant = () => (S.iter && !S.land ? Math.min(6, Math.floor((S.iter.charge / CELL_MAX) * 6 + 0.02)) : -1);
  /** Le terrain rendu : prairie ou jeune forêt, et un anneau de pierre de la taille du tokamak. `f` : part déjà plantée et posée. */
  function ringShape(wood, park, f = 1) {
    const g = new Shape(); const H = SITE.size; const PI2 = Math.PI * 2; const R = 4.35; g.box(0, -0.1, 0, H * 2, 0.2, H * 2, wood ? 0x7fb552 : 0x94c65c); if (f < 1) g.box(0, 0.1 - 0.02, -H * f, H * 2, 0.05, H * 2 * (1 - f), 0xc79f6c); g.ring(0.1, R - 0.42, R + 0.42, 0.06, 0xd9cfb8, 60);
    for (let i = 0; i < Math.round(24 * f); i += 1) { const a = (i / 24) * PI2; const h = 0.62 + hash(i, 7, 3) * 0.34; g.add(new Shape().box(0, 0, 0, 0.5, h, 0.74, i % 3 ? 0xd3cab6 : 0xc2b8a2, 0.1), Math.cos(a) * R, 0.14, Math.sin(a) * R, -a); }
    yard(g, 'park');
    if (f >= 1) g.cyl(0, 0.1, 0, 0.95, 0.95, 0.1, 0xe3dac4, 24).box(0, 0.2, 0, 0.34, 1.7, 0.34, 0xcabf9f, 0.06).ball(0, 2.05, 0, 0.26, 0xffb61b, 0.26, 10);
    const tree = (x, z, s, hue) => g.cyl(x, 0.1, z, 0.09 * s, 0.07 * s, 0.6 * s, 0x8a5a36, 6).ball(x, 0.1 + 1.0 * s, z, 0.52 * s, hue, 0.5 * s, 8); const n = Math.round((wood ? 34 : 9) * f);
    for (let i = 0; i < n; i += 1) { const a = i * 2.4; const e = i % 2; const r = e ? 5.35 + hash(i, 2, 9) * 0.5 : 1.7 + hash(i, 4, 9) * 1.7; const c = Math.cos(a); const s = Math.sin(a); const k = e ? r / Math.max(Math.abs(c), Math.abs(s)) : r; if (e || wood) tree(c * k, s * k, 0.6 + hash(i, 5, 5) * 0.55, i % 3 ? 0x6fae48 : 0x86b944); }
    if (!wood) for (let i = 0; i < 90 * f; i += 1) { const a = i * 2.4; const r = 1.3 + Math.sqrt(i / 90) * 2.4; g.box(Math.cos(a) * r, 0.1, Math.sin(a) * r, 0.13, 0.17, 0.13, [0xf0a7c4, 0xffd95a, 0xffffff, 0xb48be0][i % 4]); }
    if (park) { for (const [x, z, w, d] of [[0, 3.1, 0.8, 5.8], [0, -3.1, 0.8, 5.8], [3.1, 0, 5.8, 0.8], [-3.1, 0, 5.8, 0.8]]) g.box(x, 0.1, z, w, 0.05, d, 0xeadfc6); for (let i = 0; i < 8; i += 1) { const a = ((i + 0.5) / 8) * PI2; g.add(new Shape().box(0, 0.18, 0, 0.22, 0.08, 0.85, 0xb07a48).box(0, 0, 0.3, 0.16, 0.18, 0.08, 0x33415c).box(0, 0, -0.3, 0.16, 0.18, 0.08, 0x33415c), Math.cos(a) * 3.3, 0.1, Math.sin(a) * 3.3, -a); g.cyl(Math.cos(a) * 5.0, 0.1, Math.sin(a) * 5.0, 0.05, 0.04, 1.2, 0x33415c, 6).ball(Math.cos(a) * 5.0, 1.36, Math.sin(a) * 5.0, 0.14, 0xffe9a8, 0.14, 7); } }
    return g;
  }
  function drawSite() {
    drawCities();
    const nat = S.land && S.root?.nat?.at[S.land] ? { step: S.root.nat.at[S.land].step, part: Math.floor(natPart(S) * STEPS + 1e-6) / STEPS } : null; if (S.land) { const k = nat ? `${S.land}|${nat.step}|${nat.part}` : S.land; if (siteKey === k) return false; siteKey = k; } const st = S.land ? null : S.prep != null ? (S.paid ? PREP[S.prep] : null) : stageAt(S); const part = st ? Object.keys(st.need).reduce((n, r) => n + Math.min(1, (S.site[r] || 0) / st.need[r]), 0) / Object.keys(st.need).length : 0; const q = Math.floor(part * STEPS + 1e-6) / STEPS; siteStep = q; if (!S.land) { const o = S.stage === 6 || S.stage === 7 ? ringOf(S) : null; const k = `${S.prep}|${S.paid}|${S.stage}|${q}|${o ? `${o.sect},${o.coils},${o.first ? Math.floor(o.screens / 8) : o.lots}` : ''}|${Object.values(S.sites || {})}|${undone() ?? giant()}|${S.decom?.park}|${`${SITE.c},${SITE.r}`}|${stripOf(S).filter((x) => S.roads.includes(x) || S.rails?.includes(x))}`; if (k === siteKey) return false; siteKey = k; } plasma.visible = aglow(); const up = S.prep === 4 ? (S.paid ? q : 0) : 1; const off = undone(); if (nat && plasma.visible) { plasma.position.y = 1.75 * PLANTS[S.land].tall; plasma.children.forEach((o) => { o.visible = false; }); } else { plasma.position.y = 0.25; plasma.children.forEach((o) => { o.visible = true; }); } crane.visible = nat ? nat.step < 5 : !S.land && (S.stage < 5 || off > 0.5 && off < 11.5) && !(S.prep < 4) && up > 0; crane.scale.y = 0.1 + 0.9 * up;
    if (siteMesh) { scene.remove(siteMesh); siteMesh.geometry.dispose(); }
    siteMesh = new THREE.Mesh(lights((nat ? plantShape(S.land, nat.step, nat.part, SITE.size) : S.land ? dockShape(S.land) : vague() ? lotShape(S.prep, S.prep && S.paid ? q : 0) : S.prep != null ? siteShape(0, 0, S.paid ? q : 0) : off != null ? off < 1 ? ringShape(S.ways?.d_terrain === 'b', S.decom?.park, 1 - off) : off >= 12 ? siteShape(12, 0) : siteShape(Math.floor(off), off % 1) : siteShape(S.stage, q, 1, ringOf(S))).geometry()), solid); siteMesh.position.set(siteAt[0], siteY, siteAt[1]); water.material.uniforms.pit.value.set(siteAt[0], siteAt[1], S.land ? 0 : SITE.size); /* la nappe d’eau passe sous toute la carte : jamais au fond de la fouille */ siteMesh.castShadow = true; siteMesh.receiveShadow = true; scene.add(siteMesh); return true;
  }

  // --- Véhicules, passants, fumée : purement décoratifs ---------------------------------------------------
  const movers = new Map(); // modèle → lot mobile
  function mover(name, max) { let k = movers.get(name); if (!k) { const m = new THREE.InstancedMesh(models[name] ? models[name].g : name, moving, max); m.frustumCulled = false; m.count = 0; scene.add(m); k = { m, n: 0, max }; movers.set(name, k); } return k; }
  const putMover = (name, x, y, z, rot, s, max = 40) => { const k = mover(name, max); if (k.n >= k.max) return; Q.setFromAxisAngle(UP, rot); k.m.setMatrixAt(k.n, M.compose(V.set(x, y + (y > -0.3 ? lift(x, z) : 0), z), Q, W.set(s, s, s))); k.n += 1; };
  models['p/puff'] = { g: new Shape().ball(0, 0, 0, 1, 0xf4f1ea, 1, 7).geometry(), s: [2, 2, 2] }; models['p/shade'] = { g: new Shape().quad([-0.45, 0, 0.75], [0.45, 0, 0.75], [0.45, 0, -0.75], [-0.45, 0, -0.75], 0x323d50).geometry(), s: [1, 0, 1] };
  models['p/cask'] = { g: new Shape().box(0, 0, 0, 0.95, 0.9, 2.1, 0xf2c21a, 0.08).box(0, 0.25, 0, 0.99, 0.3, 1.2, 0x24324c).box(0, 0.9, 0, 0.5, 0.14, 1.5, 0x8b95a5).geometry(), s: [1, 1, 2] };
  models['p/barge'] = { g: new Shape().box(0, 0, 0, 2.5, 0.55, 6.4, 0x24324c, 0.18).box(0, 0.55, 0, 2.2, 0.08, 6.0, 0xd8b27a).box(0, 0.6, 2.35, 1.5, 1.1, 1.0, 0xf4f8fb, 0.05).box(0, 1.2, 1.83, 1.2, 0.34, 0.05, 0x3c5a78).box(0, 1.7, 2.35, 1.7, 0.1, 1.2, 0xe8823a).box(0, 0.05, -3.1, 1.4, 0.4, 0.5, 0x24324c, 0.12).geometry(), s: [2.5, 1.8, 6.4] };
  models['p/crates'] = { g: new Shape().box(-0.5, 0, 0.9, 0.9, 0.6, 1.4, 0x2678dc, 0.02).box(0.5, 0, 0.9, 0.9, 0.6, 1.4, 0xffb61b, 0.02).box(-0.5, 0, -0.7, 0.9, 0.6, 1.4, 0x35a58f, 0.02).box(0.5, 0, -0.7, 0.9, 0.6, 1.4, 0xd83a3a, 0.02).box(-0.5, 0.6, 0.1, 0.9, 0.6, 1.4, 0xf4f8fb, 0.02).geometry(), s: [2, 1.2, 3] };
  /** Où les camions déchargent : à l'entrée du chantier, sur la route du pont. */
  const gate = () => { const k = key(SITE.c + 2, SITE.r - 1); if (roadSet.has(k)) return k; for (const [c, r] of around(SITE.c - 1, SITE.r, SITE.size + 2, SITE.size + 1)) if (roadSet.has(key(c, r))) return key(c, r); return -1; };
  const boat = { z: 200, rest: 12, dir: 0, load: '' };
  /** Pièce qu'un pays partenaire est en train d'envoyer, pour la charger sur la barge puis sur le convoi. */
  function cargo() { if (S.land) return LANDS[S.land].lines[0]; const l = Object.entries(S.partners || {}).filter(([, P]) => !P.fret).flatMap(([id]) => LANDS[id].lines).filter((r) => awaited(S, r) - S.stock[r] > 0.01).concat((S.manifests || []).filter((x) => x.leg === 'retour' && x.mode === 'public').flatMap((x) => Object.keys(x.goods))); return l.length ? l[Math.floor(Math.random() * l.length)] : S.flow?.r.module.made > 0.05 ? 'module' : ''; }
  /** La barge remonte la Durance, s'arrête sous le pont, et un camion emporte la pièce jusqu'au chantier. */
  function sail(dt, now, live) {
    const dock = wx(BRIDGE + 1) + 5.5; const end = HALF + 34; if (live && hooks.decor?.() !== false) {
      if (!boat.dir) { boat.rest -= dt; if (boat.rest <= 0) { boat.dir = -1; boat.z = end; boat.load = cargo(); } } else if (boat.dir < 0) { const left = boat.z - dock; boat.z -= dt * Math.min(3.4, 0.35 + left * 0.45); if (left < 0.06) { boat.dir = 2; boat.rest = 3; } } else if (boat.dir === 2) { boat.rest -= dt; if (boat.rest <= 0) { if (boat.load && !S.land) { const p = path(key(Math.min(N, edgeOf(BRIDGE)) - 1, BRIDGE), gate()); if (p) trips.push({ p, t: 0, m: 'car/truck-flat', v: 1.5, rot: null, cargo: `p/s_${boat.load}`, big: 1.35 }); boat.load = '-'; } boat.dir = 1; } } else { boat.z += dt * Math.min(3.4, 0.4 + (boat.z - dock) * 0.5); if (boat.z > end) { boat.dir = 0; boat.rest = 25 + Math.random() * 30; } }
    }
    if (!boat.dir) return; const x = wx(edgeOf(Math.max(0, Math.min(N - 1, Math.floor((boat.z + HALF) / T)))) + 2.5); boat.x = boat.x == null ? x : boat.x + (x - boat.x) * Math.min(1, dt); const y = -0.62 + Math.sin(now * 0.0016) * 0.05; const rot = 0; putMover('p/barge', boat.x, y, boat.z, rot, 0.95, 2);
    if (boat.load !== '-') putMover(boat.load ? `p/s_${boat.load}` : 'p/crates', boat.x, y + 0.58, boat.z - 0.9, rot, boat.load ? 1.05 : 0.85, 4);
  }
  // Météo décorative : quelques particules autour du regard, jamais un effet sur le jeu.
  const FLAKES = 170; let sky2 = null; const drift = Array.from({ length: FLAKES }, () => [Math.random(), Math.random(), Math.random(), 0.6 + Math.random() * 0.8]);
  function weather(dt, now, live) {
    const sn = S && hooks.decor?.() !== false && !quality.low && !hooks.calm?.() && !S.land ? seasonNow() : ''; const wet = Math.floor((S.time || 0) / 240) % 2 === 0; const kind = sn === 'hiver' && wet ? { c: 0xffffff, n: 1, fall: 0.10, s: 4.4 } : sn === 'automne' && wet ? { c: 0xd9762b, n: 0.28, fall: 0.055, s: 5 } : sn === 'printemps' && wet ? { c: 0xffc4dc, n: 0.3, fall: 0.045, s: 4.4 } : null;
    if (!kind || cam.d > 95) { if (sky2) sky2.visible = false; return; }
    if (!sky2) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FLAKES * 3), 3)); sky2 = new THREE.Points(g, new THREE.PointsMaterial({ sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false })); sky2.frustumCulled = false; scene.add(sky2); }
    const wind = S.event?.id === 'mistral' && S.event.on ? 5 : 1; const n = Math.floor(FLAKES * kind.n); const w = cam.d * 1.1; const P = sky2.geometry.attributes.position; sky2.visible = true; sky2.material.color.set(kind.c); sky2.material.size = kind.s * gl.getPixelRatio();
    for (let i = 0; i < n; i += 1) { const f = drift[i]; if (live) { f[1] -= dt * kind.fall * f[3]; f[0] += dt * (0.012 * wind + Math.sin(now * 0.001 + i) * 0.01); if (f[1] < 0) f[1] += 1; if (f[0] > 1) f[0] -= 1; } const x = (((f[0] * w - cam.x) % w) + w) % w; const z = (((f[2] * w - cam.z) % w) + w) % w; P.setXYZ(i, cam.x + x - w / 2, 0.2 + f[1] * cam.d * 0.45, cam.z + z - w / 2); }
    sky2.geometry.setDrawRange(0, n); P.needsUpdate = true;
  }
  let convoyAt = 0; const trips = []; const people = []; const puffs = []; let roadSet = new Set(); let tripClock = 0;
  const doorOf = (b, ways = roadSet) => { for (const [x, y] of around(b.c, b.r, wideOf(b), tallOf(b))) if (ways.has(key(x, y))) return key(x, y); return -1; };
  const lane = (k, wide) => (roadKind(S, k) === 'avenue' ? wide : wide * 0.62); // chacun roule dans la largeur de sa voie
  function path(a, b, ways = roadSet) { if (a < 0 || b < 0) return null; const from = new Map([[a, -1]]); const q = [a]; for (let i = 0; i < q.length; i += 1) { const k = q[i]; if (k === b) { const out = []; let p = k; while (p !== -1) { out.unshift(p); p = from.get(p); } return out; } const x = k % N; const y = (k - x) / N; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nk = key(x + dx, y + dy); if (inside(x + dx, y + dy) && ways.has(nk) && !from.has(nk)) { from.set(nk, k); q.push(nk); } } } return null; }
  const TRUCK = { pierre: 'car/truck', bois: 'car/truck-flat', fer: 'car/truck', ble: 'car/tractor', repas: 'car/van', mobilier: 'car/delivery', beton: 'car/garbage-truck', acier: 'car/truck-flat', poutre: 'car/truck-flat', fibres: 'car/tractor', vetements: 'car/delivery', electronique: 'car/van', silicium: 'car/delivery', outils: 'car/van' };
  /** Habitants qui s'arrêtent : marché, parc, école, monument. Ils se balancent sur place, tournés vers le centre. */
  const SPOTS = { marche: 5, parc: 4, ecole: 3, mairie: 3, clinique: 2 };
  function gather(now) {
    if ((S.flow?.pop || 0) < 30) return; let n = 0; for (const b of S.buildings) { const q = SPOTS[b.type] || (BUILDINGS[b.type].monument ? 5 : 0); if (!q || b.far) continue; const [x, z] = center(b); for (let i = 0; i < q && n < 40; i += 1) { const a = hash(b.id, i, 5) * 1.9 - 0.2; const r = 1.45 + hash(b.id, i, 6) * 0.35; n += 1; putMover(['p/person', 'p/person2', 'p/person3'][(b.id + i) % 3], x + Math.cos(a) * r, 0.14 + Math.max(0, Math.sin(now * 0.004 + b.id + i * 2)) * 0.05, z + Math.sin(a) * r, -a - Math.PI / 2 + Math.sin(now * 0.0009 + i) * 0.5, 0.6); } }
  }
  /** Convois du fret : un camion part du dépôt vers le terminal au départ, un autre ramène les pièces au chantier avant l'arrivée. On peut les toucher. */
  let shown = null; let shownOf = null; const TERMINAL = { train: 'gare', navire: 'port', avion: 'aeroport', public: 'port', camion: '' };
  function freightTrips() {
    const far = (S.programs?.trips || []).map((y) => ({ id: `g${y.id}`, grand: true, leg: 'aller', from: 'cadarache', mode: 'train', at: y.at, end: y.end, goods: y.goods })); const all = far.length ? [...(S.manifests || []), ...far] : S.manifests;
    if (S.land || !all) return; if (shownOf !== S) { shownOf = S; shown = new Set(all.flatMap((x) => (S.time - x.at > 5 ? [`${x.id}${x.leg}`] : []))); } if (shown.size > 400) shown = new Set([...shown].slice(-100));
    for (const x of all) {
      const out = x.leg === 'aller' && x.from === 'cadarache'; const back = x.leg === 'retour' && x.from === 'cadarache' && x.end - S.time < 12 && Object.keys(x.goods).length; const k = `${x.id}${x.leg}`; if (!(out || back) || shown.has(k)) continue; shown.add(k); if (trips.filter((o) => o.far).length > (quality.low ? 2 : 6)) continue;
      const at = (types) => { const b = S.buildings.find((y) => types.includes(y.type) && !y.far); return b ? doorOf(b) : -1; }; const edge = key(N - 1, BRIDGE); const term = TERMINAL[x.mode] ? at([TERMINAL[x.mode]]) : -1; const away = term >= 0 ? term : roadSet.has(edge) ? edge : roadSet.has(key(S.regionEntry?.c ?? 0, S.regionEntry?.r ?? 0)) ? key(S.regionEntry.c, S.regionEntry.r) : -1; const home = at(['entrepot', 'comptoir', 'mecanique', 'acierie']); const p = out ? path(home, away) : path(away, gate()); const main = Object.entries(x.goods).sort((a, b) => b[1] - a[1])[0]?.[0];
      if (p && p.length > 1) trips.push({ p, t: 0, m: 'car/truck-flat', v: 1.6, rot: null, big: 1.35, man: x.grand ? null : x.id, far: true, cargo: back && BUILDINGS[`p_${main}`] ? `p/s_${main}` : 'p/crates' });
    }
  }
  function newTrip() {
    const src = S.buildings.filter((b) => S.flow?.b.get(b.id)?.rate > 0.3 && BUILDINGS[b.type].out); if (!src.length) return; const b = src[Math.floor(Math.random() * src.length)]; const r = Object.keys(BUILDINGS[b.type].out)[0];
    const net = freightNet(S); const users = S.buildings.filter((x) => BUILDINGS[x.type].in?.[r] || (r === 'repas' && x.type === 'residence') || (r === 'mobilier' && x.type === 'marche')); const toSite = S.flow.r[r].use.chantier > 0 && Math.random() < 0.6; let end = -1;
    if (toSite || !users.length) end = gate(); else end = doorOf(users[Math.floor(Math.random() * users.length)], net);
    const p = path(doorOf(b, net), end, net); if (p && p.length > 2) trips.push({ p: [...p, ...p.slice(0, -1).reverse()], t: 0, m: TRUCK[r] || 'car/truck', v: 2.1 + Math.random() * 0.5, rot: null });
  }
  function along(p, t, side) { // position sur le trajet, en tenant sa droite
    const i = Math.min(p.length - 2, Math.floor(t)); const f = t - i; const a = p[i]; const b = p[i + 1]; const ax = mid(a % N); const az = mid(Math.floor(a / N)); const bx = mid(b % N); const bz = mid(Math.floor(b / N)); const dx = Math.sign(bx - ax); const dz = Math.sign(bz - az); return [ax + (bx - ax) * f - dz * side, az + (bz - az) * f + dx * side, Math.atan2(dx, dz)];
  }
  // Vent : les pales tournent plus ou moins vite, et une brise traverse la ville.
  let spun = 0; let gust = 2; const E3 = new THREE.Euler(); const puffMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }); const STREAKS = 14; let breeze = null; const waft = Array.from({ length: STREAKS }, () => [Math.random(), Math.random(), 0.7 + Math.random() * 0.6, Math.random()]);
  function windy(dt, live) {
    const force = windOf(S); gust += (force - gust) * Math.min(1, dt * 0.4); if (live) spun -= dt * (0.5 + gust * 0.75); const mills = S.buildings.filter((b) => b.type === 'eolienne'); if (ghost?.type === 'eolienne') mills.push({ ...ghost, id: 0 });
    if (mills.length) { const k = mover('p/rotor', 90); for (const b of mills) { if (k.n >= k.max || (ghost?.id && ghost.id === b.id)) continue; const [x, z] = center(b); const s = entities.get(b.id)?.scale ?? 1; Q.setFromEuler(E3.set(0, 0, b.far || b.paused ? 0.4 : spun + b.id * 0.7)); k.m.setMatrixAt(k.n, M.compose(V.set(x, 6.62 * s + (b.id ? 0 : 0.18) + liftOf(b), z + 0.42), Q, W.set(s, s, s))); k.n += 1; } }
    const show = mills.length > 0 && !quality.low && !hooks.calm?.() && cam.d < 110; if (!show) { if (breeze) breeze.visible = false; return; } if (!breeze) { breeze = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.07).rotateX(-Math.PI / 2), puffMat, STREAKS); breeze.frustumCulled = false; breeze.renderOrder = 4; scene.add(breeze); }
    breeze.visible = true; const n = [0, 5, 9, 14][force]; const w = cam.d * 1.2; for (let i = 0; i < n; i += 1) { const f = waft[i]; if (live) { f[0] += (dt * gust * 3.2 * f[2]) / w; f[3] += dt; if (f[0] > 1) { f[0] -= 1; f[1] = Math.random(); } } const x = (((f[0] * w - cam.x) % w) + w) % w; const z = (((f[1] * w - cam.z) % w) + w) % w; const e = Math.sin(Math.PI * (x / w)); Q.identity(); breeze.setMatrixAt(i, M.compose(V.set(cam.x + x - w / 2, 2.6 + f[2] * 2.2 + Math.sin(f[3] * 1.3 + i) * 0.35, cam.z + z - w / 2 + Math.sin(f[3] + i) * 0.4), Q, W.set((1.4 + gust * 1.1) * e, 1, e))); } breeze.count = n; breeze.instanceMatrix.needsUpdate = true;
  }
  function animate(dt, now, live) {
    for (const k of movers.values()) k.n = 0; drawCat(now); windy(dt, live); daylight(dt);
    sail(dt, now, live); weather(dt, now, live); if (!quality.low && hooks.decor?.() !== false) gather(now); traffic.tick(dt, now, live, { low: quality.low, calm: hooks.calm?.(), cam, decor: hooks.decor?.() !== false });
    if (live) freightTrips(); if (live) { tripClock -= dt; const max = Math.min(quality.low ? 6 : 12, 2 + Math.floor(S.buildings.length / 2)); if (tripClock <= 0 && trips.length < max) { tripClock = 1.1; newTrip(); } }
    if (S.paid && S.prep <= 2) { const a = now * 0.0003; for (const [r, d, m] of [[3.6, 0, 'car/tractor-shovel'], [2, 2.4, 'car/truck']]) putMover(m, siteAt[0] + Math.cos(a + d) * r, 0.12, siteAt[1] + Math.sin(a + d) * r, -a - d, 0.8 / models[m].s[0], 12); } // engins au travail
    if (live && !S.land && S.decom?.road && S.decom.road !== convoyAt) { convoyAt = S.decom.road; const p = path(gate(), key(N - 1, BRIDGE)); if (p) trips.push({ p, t: 0, m: 'car/truck-flat', v: 1.7, rot: null, big: 1.35, cargo: 'p/cask' }, { p, t: 1.4, m: 'car/van', v: 1.7, rot: null }); } // déchets très radioactifs, avec leur escorte
    for (let i = trips.length - 1; i >= 0; i -= 1) {
      const o = trips[i]; if (live) o.t += (dt * o.v) / T; if (o.t >= o.p.length - 1.01 || o.p.some((k) => !roadSet.has(k))) { trips.splice(i, 1); continue; }
      const [x, z, rot] = along(o.p, o.t, lane(o.p[Math.min(o.p.length - 1, Math.round(o.t))], 0.4)); o.x = o.x == null ? x : o.x + (x - o.x) * Math.min(1, dt * 9); o.z = o.z == null ? z : o.z + (z - o.z) * Math.min(1, dt * 9); let d = rot - (o.rot ?? rot); d = Math.atan2(Math.sin(d), Math.cos(d)); o.rot = (o.rot ?? rot) + d * Math.min(1, dt * 8);
      const s = (0.62 * (o.big || 1)) / models[o.m].s[0]; putMover(o.m, o.x, 0.05, o.z, o.rot, s, 12); putMover('p/shade', o.x + 0.1, 0.052, o.z - 0.05, o.rot, 0.85 * (o.big || 1)); if (o.cargo) putMover(o.cargo, o.x - Math.sin(o.rot) * 0.22, 0.42, o.z - Math.cos(o.rot) * 0.22, o.rot, o.cargo === 'p/crates' ? 0.38 : 0.5, 4);
    }
    const want = Math.min(quality.low ? 8 : 34, Math.floor((S.flow?.pop || 0) / 6)); const cells = S.roads;
    while (people.length < want && cells.length > 6) { const k = cells[Math.floor(Math.random() * cells.length)]; people.push({ a: k, b: k, f: 1, side: Math.random() < 0.5 ? 0.9 : -0.9, m: ['p/person', 'p/person2', 'p/person3'][people.length % 3], v: 0.55 + Math.random() * 0.3, prev: -1, ph: Math.random() * 9 }); }
    people.length = Math.min(people.length, want);
    for (const w of people) {
      if (live) w.f += (dt * w.v) / T; if (w.f >= 1 || !roadSet.has(w.b)) { if (!roadSet.has(w.b)) w.b = cells[0]; const x = w.b % N; const y = (w.b - x) / N; const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => (inside(x + dx, y + dy) ? key(x + dx, y + dy) : -1)).filter((k) => roadSet.has(k)); const fwd = o.filter((k) => k !== w.a); const list = fwd.length ? fwd : o; if (!list.length) continue; const nb = list[Math.floor(Math.random() * list.length)]; w.a = w.b; w.b = nb; w.f = 0; }
      const [x, z, rot] = along([w.a, w.b], w.f, w.side); w.x = w.x == null ? x : w.x + (x - w.x) * Math.min(1, dt * 5); w.z = w.z == null ? z : w.z + (z - w.z) * Math.min(1, dt * 5); putMover(w.m, w.x, 0.1 + Math.abs(Math.sin(now * 0.009 + w.ph)) * 0.05, w.z, rot, 0.62);
    }
    if (live && !quality.low && !hooks.calm?.()) for (const b of S.buildings) { const pts = smokeOf(b); if (pts && S.flow?.b.get(b.id)?.x > 0.05 && Math.random() < dt * 1.6 * smokeKept(S, b)) { const [x, z] = center(b); const p = pts[Math.floor(Math.random() * pts.length)]; puffs.push({ x: x + p[0], y: p[1] + 0.1, z: z + p[2], t: 0 }); } }
    for (let i = puffs.length - 1; i >= 0; i -= 1) { const p = puffs[i]; p.t += dt; if (p.t > 2.4) { puffs.splice(i, 1); continue; } const k = p.t / 2.4; putMover('p/puff', p.x + k * 0.8, p.y + k * 1.7, p.z - k * 0.3, 0, 0.12 + 0.22 * Math.sin(Math.PI * Math.min(1, k * 1.05)), 60); }
    if (film || bursts.length || mood.heat < 1) filming(dt, now);
    for (const k of movers.values()) { k.m.count = k.n; k.m.instanceMatrix.needsUpdate = true; }
    if (live) { jib.rotation.y = Math.sin(now * 0.00016) * 1.5 + 2.4; hookY = 2.6 + Math.sin(now * 0.0005) * 1.4; } load.userData.cable.scale.y = hookY; load.userData.cable.position.y = -hookY; load.userData.beam.position.y = -hookY - 0.35; load.userData.beam.visible = S.stage < STAGES.length || !!S.decom;
    if (plasma.visible && !hooks.calm?.()) { const mine = S.land && PLANTS[S.land]; const k = (1 + Math.sin(now * 0.004) * 0.05) * (mine ? mine.s : 1); plasma.scale.set(k, 1 + Math.sin(now * 0.007) * 0.12, k); plasma.material.color.setHSL((mine ? mine.hue : 0.86) + Math.sin(now * 0.0009) * (mine ? 0.02 : 0.06), 1, mine ? 0.5 : 0.72); glow.color.setHSL(0.87 + Math.sin(now * 0.0009) * 0.05, 1, 0.66 + Math.sin(now * 0.005) * 0.06); }
  }

  // --- Scène de fin : nuit, plasma qui monte, foule et feux d'artifice ----------------------------------------
  let film = null; const mood = { night: 0, heat: 1 }; const DAY = new THREE.Color(SKY); const NIGHT = new THREE.Color(0x14244f); const FIRE = 480; let fire = null; const bursts = []; let fireClock = 0;
  function sparks() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FIRE * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FIRE * 4), 4)); fire = new THREE.Points(g, new THREE.PointsMaterial({ size: 6 * gl.getPixelRatio(), sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false })); fire.frustumCulled = false; fire.renderOrder = 5; scene.add(fire); }
  function fireworks(dt) {
    if (!film?.fire && !bursts.length) { if (fire) fire.visible = false; return; } if (!fire) sparks(); fire.visible = true; fireClock -= dt;
    if (film?.fire && fireClock <= 0 && bursts.length < 8) { fireClock = 0.45; const a = Math.random() * 6.28; const r = 5 + Math.random() * 9; bursts.push({ x: siteAt[0] + Math.cos(a) * r, y: siteY + 6 + Math.random() * 5, z: siteAt[1] + Math.sin(a) * r, t: 0, c: new THREE.Color().setHSL(Math.random(), 1, 0.62), d: Array.from({ length: 60 }, () => { const u = Math.random() * 2 - 1; const f = Math.random() * 6.28; const k = Math.sqrt(1 - u * u) * (3 + Math.random()); return [Math.cos(f) * k, u * 3.6, Math.sin(f) * k]; }) }); }
    const P = fire.geometry.attributes.position; const K = fire.geometry.attributes.color; let n = 0;
    for (let i = bursts.length - 1; i >= 0; i -= 1) { const b = bursts[i]; b.t += dt; if (b.t > 2.1) { bursts.splice(i, 1); continue; } const e = 1 - Math.exp(-b.t * 2.6); const l = Math.max(0, 1 - b.t / 2.1) ** 0.8; for (const [x, y, z] of b.d) { P.setXYZ(n, b.x + x * e, b.y + y * e - b.t * b.t * 0.7, b.z + z * e); K.setXYZW(n, b.c.r, b.c.g, b.c.b, l); n += 1; } }
    fire.geometry.setDrawRange(0, n); P.needsUpdate = true; K.needsUpdate = true;
  }
  /** Nuit voulue par le réglage : 1 normale, environ une moitié pour « claire », 0 pour « toujours jour ». */
  const nightAt = (h) => (h < 12 ? 1 - smooth(5, 7.5, h) : smooth(18.5, 21, h)); const DUSK = new THREE.Color(0xf6b98a); const WARM = new THREE.Color(0xff9a55); const NOON = new THREE.Color(0xfff0d2); const MOON = new THREE.Color(0x9dbcff); const HIGH = new THREE.Color(0xeaf5ff); const MOONSKY = new THREE.Color(0x8ea8ea); let lightKey = '';
  function daylight(dt) {
    const h = hourOf(S); const deep = hooks.night?.() ?? 1; const aimed = film ? film.night || 0 : nightAt(h) * 0.78 * deep; const d = aimed - mood.night; mood.night = Math.abs(d) < 0.002 ? aimed : mood.night + d * (1 - Math.exp(-dt * 1.6)); const k = mood.night; const red = film ? 0 : deep * Math.max(0, 1 - Math.abs(h - 19.3) / 1.6, 1 - Math.abs(h - 6.2) / 1.2) * 0.75; const id = `${k.toFixed(3)}|${red.toFixed(2)}`; if (id === lightKey) return; lightKey = id;
    sky.color.lerpColors(HIGH, MOONSKY, k); sky.intensity = 2 - k * 1.3; sun.intensity = 2.1 - k * 1.8; sun.color.lerpColors(NOON, WARM, red).lerp(MOON, k * 0.85); scene.fog.color.lerpColors(DAY, NIGHT, k).lerp(DUSK, red * 0.55 * (1 - k)); gl.setClearColor(scene.fog.color); water.material.uniforms.fogc.value.copy(scene.fog.color); water.material.uniforms.dim.value = 1 - k * 0.62; lit.value = smooth(0.12, 0.5, k) * 0.95; poolMat.uniforms.k.value = S?.laws?.includes('nuit_noire') ? 0 : lit.value * 0.75; if (S?.techs?.includes('en1')) poolMat.uniforms.c.value.set(0.72, 0.8, 0.95); else poolMat.uniforms.c.value.set(1, 0.68, 0.3);
  }
  function filming(dt, now) {
    const ease = 1 - Math.exp(-dt * 1.6); const heat = film ? film.heat : 1;
    mood.heat += (heat - mood.heat) * ease; if (Math.abs(heat - mood.heat) < 0.01) mood.heat = heat; if (aglow()) { plasma.visible = mood.heat > 0.03; if (mood.heat < 1) { plasma.scale.setScalar((0.35 + 0.65 * mood.heat) * (S.land ? PLANTS[S.land].s : 1)); plasma.material.opacity = 0.8 * mood.heat; } else plasma.material.opacity = 0.8; }
    if (film?.crowd) for (let i = 0; i < 54; i += 1) { const a = i * 2.39996; const r = 5.35 + (i % 3) * 0.42; putMover(['p/person', 'p/person2', 'p/person3'][i % 3], siteAt[0] + Math.cos(a) * r, 0.1 + Math.abs(Math.sin(now * 0.007 + i * 1.7)) * 0.16, siteAt[1] + Math.sin(a) * r, -a - Math.PI / 2, 0.72); }
    fireworks(dt);
  }

  // --- Sélection, pose, étiquettes -----------------------------------------------------------------------
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff }); const ring = new THREE.Group();
  { const L = 3.98; for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(L, 0.1, 0.13), ringMat); a.position.set(0, 0.09, (s * L) / 2); const b = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, L), ringMat); b.position.set((s * L) / 2, 0.09, 0); ring.add(a, b); } } ring.visible = false; scene.add(ring);
  const zoneMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.42, depthWrite: false }); let zoneMesh = null; let ghost = null; let selected = 0;
  const airMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false }); let airMesh = null;
  /** Air pollué, du jaune au rouge, pendant la pose d'une résidence, d'une usine polluante ou d'un parc. */
  function drawAir(g) {
    if (airMesh) { scene.remove(airMesh); airMesh.geometry.dispose(); airMesh = null; } const d = g && BUILDINGS[g.type]; if (!d || (!d.homes && !d.poll)) return; const m = airOf(S, g); const s = new Shape(); let n = 0;
    m.forEach((a, i) => { if (a < AIR.seen) return; const x = wx(i % N) + 0.05; const z = wx(Math.floor(i / N)) + 0.05; const w = T - 0.1; const k = Math.min(1, a / 0.7); const hex = (Math.round(255 - 23 * k) << 16) | (Math.round(205 - 150 * k) << 8) | Math.round(60 - 20 * k); s.quad([x, 0.145, z + w], [x + w, 0.145, z + w], [x + w, 0.145, z], [x, 0.145, z], hex); n += 1; });
    if (n) { airMesh = new THREE.Mesh(drape(s.geometry()), airMat); scene.add(airMesh); }
  }
  // Calque choisi par le joueur, ou zone du bâtiment touché. Une pose en cours passe devant.
  const tintMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false }); const overMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, depthTest: false }); let tintMesh = null; let tintKey = ''; let layer = '';
  /** Pendant la pose d'un entrepôt : chaque rue prend la couleur de sa distance au dépôt le plus proche, celui-ci compris. */
  function haulCells() { const d = depotMap(S, ghost.why ? null : { id: -1, type: ghost.type, c: ghost.c, r: ghost.r, w: ghost.w, h: ghost.h }); return S.roads.map((k) => { const v = d.has(k) ? lossAt(d.get(k)) : 0.1; return [k, v <= 0 ? 0x35c46a : v < 0.05 ? 0xffe14d : v < 0.1 ? 0xff9a2c : 0xe5372f]; }); }
  function drawTint() {
    const b = selected && S.buildings.find((x) => x.id === selected); const own = b && BUILDINGS[b.type].poll && layer !== 'air'; const list = ghost && BUILDINGS[ghost.type].store && haulOn(S) ? haulCells() : ghost || pen ? [] : own ? trailCells(S, b) : layer ? layerCells(S, layer) : []; const key2 = list.length ? `${layer}|${list.join('|')}` : ''; if (key2 === tintKey) return; tintKey = key2;
    if (tintMesh) { scene.remove(tintMesh); tintMesh.geometry.dispose(); tintMesh = null; } if (!list.length) return; const s = new Shape(); const over = !own && ['air', 'maisons', 'routes', 'region'].includes(layer); // en ville dense, le sol disparaît sous les bâtiments
    for (const [k, hex] of list) { const x = wx(k % N) + 0.05; const z = wx(Math.floor(k / N)) + 0.05; const w = T - 0.1; s.quad([x, 0.145, z + w], [x + w, 0.145, z + w], [x + w, 0.145, z], [x, 0.145, z], hex); }
    tintMesh = new THREE.Mesh(drape(s.geometry()), over ? overMat : tintMat); tintMesh.renderOrder = over ? 5 : 0; scene.add(tintMesh);
  }
  const tile = new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x35c46a, transparent: true, opacity: 0.55, depthWrite: false })); tile.visible = false; tile.position.y = 0.16; scene.add(tile);
  // Bâtiment tenu : un cadre épais autour de son emprise, visible à travers tout, pour le repérer d'un coup d'œil.
  const holdMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, depthWrite: false }); const holdEdge = new THREE.MeshBasicMaterial({ color: 0x12284a, transparent: true, depthTest: false, depthWrite: false });
  const hold = new THREE.Group(); hold.visible = false; scene.add(hold); const bars = [holdEdge, holdMat].map((mat, i) => [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 1), mat); m.renderOrder = 8 + i; hold.add(m); return m; }));
  /** Cadre autour de `ghost` : `pulse` écarte légèrement ses bords. */
  function frameHold(pulse) {
    const [x, z] = center(ghost); hold.position.set(x, 0.24 + liftOf(ghost), z); const W0 = ghost.w * T + pulse; const H0 = ghost.h * T + pulse;
    bars.forEach((set, i) => { const e = i ? 0.2 : 0.38; set.forEach((m, j) => { const side = j % 2 ? 1 : -1; if (j < 2) { m.scale.set(W0 + e, 1, e); m.position.set(0, 0, (side * H0) / 2); } else { m.scale.set(e, 1, H0 + e); m.position.set((side * W0) / 2, 0, 0); } }); });
  }
  // Tracé des routes : un doigt dessine, deux doigts déplacent la carte.
  let pen = false; let lay = false; let pathMesh = null; // `pen` : le doigt trace ; `lay` : ce que l'on est en train d'aménager (true : routes, 'lots' : quartier)
  const deepMat = new THREE.MeshBasicMaterial({ color: 0x2f7dea, transparent: true, opacity: 0.75, depthTest: false }); let deepMesh = null;
  /** Pendant le tracé d'une voie : ses tunnels se voient à travers les bâtiments. */
  function drawDeep() {
    if (deepMesh) { scene.remove(deepMesh); deepMesh.geometry.dispose(); deepMesh = null; } if (lay !== 'train' || !S.rails?.length) return; const s = new Shape(); let n = 0;
    for (const [k, kind] of railKinds(S)) if (kind === 'tunnel') { const x = wx(k % N) + 0.45; const z = wx(Math.floor(k / N)) + 0.45; const w = T - 0.9; s.quad([x, 0.2, z + w], [x + w, 0.2, z + w], [x + w, 0.2, z], [x, 0.2, z], 0xffffff); n += 1; }
    if (n) { deepMesh = new THREE.Mesh(drape(s.geometry()), deepMat); deepMesh.renderOrder = 6; scene.add(deepMesh); }
  }
  function drawAccess() { drawDeep(); // bords possibles des bâtiments qui attendent une route
    if (pathMesh) { scene.remove(pathMesh); pathMesh.geometry.dispose(); pathMesh = null; } if (!lay || lay === 'lots') return; const s = new Shape(); const occ = occupancy(S); let n = 0;
    if (lay === 'field') { // la terre que cette ferme peut semer : orange (pauvre), jaune, puis vert (riche)
      const b = S.buildings.find((x) => x.id === farm); if (!b) return; const f = field(S.seed, 'champ'); const roads = network(S.roads); const R = PLOTS.reach; const q = new THREE.Color(); const [lo, mid, hi] = [0xff8a2c, 0xffe14d, 0x1fae4b].map((x) => new THREE.Color(x)); const w = T - 0.14;
      for (let r = b.r - R; r < b.r + tallOf(b) + R; r += 1) for (let c = b.c - R; c < b.c + wideOf(b) + R; c += 1) { if (!inside(c, r)) continue; const k = key(c, r); if (!f[k] || occ.has(k) || roads.has(k) || !mine(S, c, r)) continue; const v = (f[k] - FERTILE.low) / (FERTILE.high - FERTILE.low); if (v < 0.5) q.lerpColors(lo, mid, v * 2); else q.lerpColors(mid, hi, v * 2 - 1); const x = wx(c) + 0.07; const z = wx(r) + 0.07; s.quad([x, 0.14, z + w], [x + w, 0.14, z + w], [x + w, 0.14, z], [x, 0.14, z], q.getHex()); n += 1; }
      if (n) { pathMesh = new THREE.Mesh(drape(s.geometry()), airMat); scene.add(pathMesh); } return;
    }
    if (LINES[lay]) { // là où une ligne peut toucher ses arrêts
      for (const b of S.buildings) if (b.type === LINES[lay].stop) for (const [c, r] of around(b.c, b.r, wideOf(b), tallOf(b))) { const k = key(c, r); if (lay === 'tram' ? !roadSet.has(k) || S.trams.includes(k) : S.rails.includes(k) || railError(S, c, r)) continue; const x = wx(c) + 0.15; const z = wx(r) + 0.15; const w = T - 0.3; s.quad([x, 0.13, z + w], [x + w, 0.13, z + w], [x + w, 0.13, z], [x, 0.13, z], 0xffffff); n += 1; }
    } else for (const b of S.buildings) if (b.far) for (const [c, r] of around(b.c, b.r, wideOf(b), tallOf(b))) if (!roadError(S, c, r, occ) && !roadSet.has(key(c, r))) { const x = wx(c) + 0.15; const z = wx(r) + 0.15; const w = T - 0.3; s.quad([x, 0.13, z + w], [x + w, 0.13, z + w], [x + w, 0.13, z], [x, 0.13, z], 0xffffff); n += 1; }
    if (n) { pathMesh = new THREE.Mesh(drape(s.geometry()), zoneMat); scene.add(pathMesh); }
  }
  // Quartiers dessinés : la couleur du type là où une maison peut venir, orange là où il manque une route. À peine visible hors du dessin.
  const lotMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false }); let lotMesh = null;
  const KIND = [0x2fbf74, 0x2f8fe0, 0x9257d6, 0xe0559a, 0xffb01f]; // ouvriers, techniciens, ingénieurs, scientifiques
  function drawLots(box = null, kind = 1) { // `box` : zone en cours de tracé, `kind` : son type
    if (lotMesh) { scene.remove(lotMesh); lotMesh.geometry.dispose(); lotMesh = null; } const Z = S.land ? null : S.commercialLots; const shops = Z ? Object.keys(Z).map(Number) : []; if (!(S.lots.length || box || shops.length)) return; const full = lay === 'lots'; const occ = occupancy(S); const roads = new Set(S.roads); lotMat.opacity = full ? 0.78 : lay ? 0.5 : 0.24; const s = new Shape(); let n = 0;
    const zone = box && kind === 5 ? new Set([...shops, ...cellsOf(box).filter(([c, r]) => !roadError(S, c, r, occ)).map(([c, r]) => key(c, r))]) : shops;
    for (const k of zone) { if (roads.has(k) || (occ.has(k) && !full)) continue; const x = wx(k % N) + 0.06; const z = wx(Math.floor(k / N)) + 0.06; const w = T - 0.12; s.quad([x, 0.155, z + w], [x + w, 0.155, z + w], [x + w, 0.155, z], [x, 0.155, z], KIND[4]); n += 1; }
    if (kind === 5) box = null; const lots = box ? [...new Set([...S.lots, ...cellsOf(box).filter(([c, r]) => !roadError(S, c, r, occ)).map(([c, r]) => key(c, r))])] : S.lots; const inBox = box && new Set(cellsOf(box).map(([c, r]) => key(c, r))); const lived = new Map(); if (full) for (const b of S.buildings) if (b.type === 'residence') for (const [c, r] of footprint(b.c, b.r)) lived.set(key(c, r), inBox?.has(key(b.c, b.r)) ? kind : wantOf(b)); const kindAt = (k) => lived.get(k) || (inBox?.has(k) ? kind : lotKind(S, k)); const { near, far } = access(S, lots, kindAt);
    for (const k of lots) { if (roads.has(k) || (occ.has(k) && !full) || !(full || near.has(k) || far.has(k))) continue; const x = wx(k % N) + 0.06; const z = wx(Math.floor(k / N)) + 0.06; const w = T - 0.12; s.quad([x, 0.15, z + w], [x + w, 0.15, z + w], [x + w, 0.15, z], [x, 0.15, z], near.has(k) || occ.has(k) ? KIND[kindAt(k) - 1] : 0xff8a1f); n += 1; }
    if (n) { lotMesh = new THREE.Mesh(drape(s.geometry()), lotMat); scene.add(lotMesh); }
  }
  // Voie choisie, avant de confirmer : la couleur du type voulu, et en rouge ce qui empêche.
  const pickMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, depthTest: false }); let pickMesh = null; let freshMesh = null; const WAY = { rue: 0xffc93c, avenue: 0x2f7dea, pedestrian: 0xa35be0 };
  function setRoadPick(plan) { // aperçu de core/roads.js, ou null
    for (const m of [pickMesh, freshMesh]) if (m) { scene.remove(m); m.geometry.dispose(); } pickMesh = freshMesh = null; if (!plan?.all?.length) return; const s = new Shape(); const bad = new Set(plan.blocked?.cells || []); const change = new Set([...plan.cells, ...plan.fresh]);
    for (const k of plan.all) { const x = wx(k % N) + 0.08; const z = wx(Math.floor(k / N)) + 0.08; const w = T - 0.16; s.quad([x, 0.16, z + w], [x + w, 0.16, z + w], [x + w, 0.16, z], [x, 0.16, z], bad.has(k) ? 0xe5372f : change.has(k) ? WAY[plan.kind] : 0xb9c3d3); }
    pickMesh = new THREE.Mesh(drape(s.geometry()), pickMat); pickMesh.renderOrder = 6; scene.add(pickMesh); if (plan.fresh.length) { freshMesh = new THREE.Mesh(drape(lights(streetShape(plan.fresh, { S, near: new Set([...plan.fresh, ...S.roads]), kind: plan.kind, edge: bridgeEdge, plain: true }).geometry())), solid); scene.add(freshMesh); }
  }
  let farm = 0; function setPen(on, what = on, id = 0) { pen = on; lay = what; farm = id; drawLots(); drag.stroke = null; drawAccess(); drawTint(); if (on !== true) setRoadPick(null); drawNo(); }
  /** Un ouvrage du bord de l'eau se tourne vers la rivière. */
  const facing = (b, c = b.c, r = b.r) => (BUILDINGS[b.type].shore ? { ...b, side: sideOf(S.seed, { ...b, c, r }) } : b);
  /** Pendant une pose ou un tracé, le terrain d'ITER se couvre de rayures rouges : rien ne s'y construit. */
  const noMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, depthTest: false, side: THREE.DoubleSide }); let noMesh = null;
  function drawNo() {
    const on = !S.land && !!(ghost || lay); if (on === !!noMesh) return; if (!on) { scene.remove(noMesh); noMesh.geometry.dispose(); noMesh = null; return; }
    const s = new Shape(); const x0 = wx(SITE.c - 1); const z0 = wx(SITE.r); const w = (SITE.size + 2) * T; const h = (SITE.size + 1) * T; const step = 1.5; const cut = (d) => [[Math.min(w, d), Math.max(0, d - w)], [Math.max(0, d - h), Math.min(h, d)]]; // bandes en biais, coupées aux bords
    for (let i = 0; i * step < w + h; i += 1) { const [a, b] = cut(i * step); const [c, d] = cut(Math.min(w + h, (i + 1) * step)); const v = ([x, z]) => [x0 + x, 0.2, z0 + z]; const hex = i % 2 ? 0xffffff : 0xe5372f; const pts = [b]; const turn = (p, q, corner) => (p[0] !== q[0] && p[1] !== q[1] ? [corner] : []); pts.push(...turn(b, d, [0, h]), d, c, ...turn(c, a, [w, 0]), a); for (let j = 1; j < pts.length - 1; j += 1) s.tri(v(pts[0]), v(pts[j]), v(pts[j + 1]), hex); }
    noMesh = new THREE.Mesh(s.geometry(), noMat); noMesh.position.y = siteY; noMesh.renderOrder = 7; scene.add(noMesh);
  }
  function setGhost(g) { // { type, c, r, id, turn, size } ou null
    const same = g && ghost && g.type === ghost.type; const box = g && areaOf(S, g.type, g.id, g.turn, g.size); ghost = g ? { ...g, w: box[0], h: box[1] } : null; tile.visible = !!g; drawNo();
    if (zoneMesh && !same) { scene.remove(zoneMesh); zoneMesh.geometry.dispose(); zoneMesh = null; } entities.delete('ghost');
    for (const e of entities.values()) if (e.id) e.hide = !!g?.id && e.id === g.id;
    if (g) {
      const why = placeError(S, g.type, g.c, g.r, g.id, undefined, box); ghost.why = why; const { w, h } = ghost; const x = wx(g.c) + w; const z = wx(g.r) + h; tile.scale.set(w / 2, 1, h / 2); tile.position.x = x; tile.position.y = 0.16 + liftOf(g); tile.position.z = z; tile.material.color.set(why ? 0xf0503c : 0x35c46a); holdMat.color.set(why ? 0xff5a45 : 0x45ff8f);
      const src = { ...(g.id ? S.buildings.find((b) => b.id === g.id) : { id: S.nextId, type: g.type, lvl: 1, act: 1, ...(BUILDINGS[g.type].plots ? { plots: [] } : {}), ...(BUILDINGS[g.type].expo ? { raw: 1 } : {}) }), w, h, c: g.c, r: g.r }; const list = parts(facing(src)); for (const p of list) need(models, p[0]); entities.set('ghost', { x, z, list, lift: 0.18 + liftOf(g) });
      ghost.top = Math.max(1, ...list.map(([name, , , o]) => { const s = models[name].s; return s[1] * (o.w ? o.w / s[0] : o.h ? o.h / s[1] : o.s || 1) + (o.y || 0); }));
      const kind = soilOf(g.type); if (kind && !zoneMesh) { // le sol dont ce bâtiment a besoin : orange (peu), jaune, puis vert (beaucoup) ; ailleurs rien
        const s = new Shape(); const from = new THREE.Color(0xff8a2c); const mid = new THREE.Color(0xffe14d); const to = new THREE.Color(0x1fae4b); const q = new THREE.Color(); const m = 0.05;
        field(S.seed, kind).forEach((v, i) => { const c = i % N; const r = (i - c) / N; if (!v || !mine(S, c, r)) return; const x = (v - FERTILE.low) / (FERTILE.high - FERTILE.low); if (x < 0.5) q.lerpColors(from, mid, x * 2); else q.lerpColors(mid, to, x * 2 - 1); const cx = wx(c); const cz = wx(r); s.quad([cx + m, 0.13, cz + T - m], [cx + T - m, 0.13, cz + T - m], [cx + T - m, 0.13, cz + m], [cx + m, 0.13, cz + m], q.getHex()); });
        zoneMesh = new THREE.Mesh(drape(s.geometry()), airMat); scene.add(zoneMesh); }
    }
    findPlus(); drawAir(g); drawTint(); sync(true); return ghost?.why ?? null;
  }
  // --- Choix de l'emplacement d'ITER : le tokamak fini en transparence, sa surface et sa route d'accès ---------------
  const ghostMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.72 }); let siteGhost = null; let siteTile = null; let siting = null;
  function setSite(o) { // { c, r, ok, path, spots } ou null
    siting = o; if (siteTile) { scene.remove(siteTile); siteTile.geometry.dispose(); siteTile = null; } if (!o) { if (siteGhost) siteGhost.visible = false; return; }
    if (!siteGhost) { siteGhost = new THREE.Mesh(lights(siteShape(12, 0).geometry()), ghostMat); siteGhost.renderOrder = 4; scene.add(siteGhost); } const y = relief.level(Math.max(0, Math.min(N - 1, o.c + 2)), Math.max(0, Math.min(N - 1, o.r + 2))) * STEP; siteGhost.visible = true; siteGhost.position.set(wx(o.c + SITE.size / 2), y + 0.1, wx(o.r + SITE.size / 2));
    const s = new Shape(); const cell = (c, r, hex, m = 0.06) => { if (!inside(c, r)) return; const x = wx(c) + m; const z = wx(r) + m; const w = T - 2 * m; s.quad([x, 0.17, z + w], [x + w, 0.17, z + w], [x + w, 0.17, z], [x, 0.17, z], hex); }; for (const p of o.spots || []) for (let y = p.r; y <= p.r + SITE.size; y += 1) for (let x = p.c - 1; x <= p.c + SITE.size; x += 1) cell(x, y, 0x2f7dea, 0.3);
    for (let y = o.r; y <= o.r + SITE.size; y += 1) for (let x = o.c - 1; x <= o.c + SITE.size; x += 1) cell(x, y, !o.ok ? 0xe5372f : o.linked ? 0x35c46a : 0xff9a2e); for (const [c, r] of o.path || []) cell(c, r, 0xffc93c, 0.45); siteTile = new THREE.Mesh(drape(s.geometry()), pickMat); siteTile.renderOrder = 3; scene.add(siteTile);
  }
  // --- Plans fantômes : dessinés en bleu transparent, sans jamais occuper le sol -------------------------------------
  const planMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, color: 0x9fd0ff }); const planGroup = new THREE.Group(); scene.add(planGroup); let planKey = ''; let planTile = null; const PLAN_HEX = { road: 0x57a8ff, lots: 0x7fe0c0, train: 0xb48be0, tram: 0x35b08d };
  function drawPlans() {
    const list = S.land ? [] : S.plans || []; const k = `${JSON.stringify(list)}|${S.buildings.length}|${S.roads.length}|${S.seed}`; if (k === planKey) return; planKey = k; planGroup.clear(); if (planTile) { scene.remove(planTile); planTile.geometry.dispose(); planTile = null; } if (!list.length) return; const s = new Shape();
    for (const p of list) {
      const clash = planClash(S, p); for (const [c, r] of planCells(S, p)) { const m = p.k === 'b' ? 0.04 : p.k === 'lots' ? 0.12 : 0.5; const x = wx(c) + m; const z = wx(r) + m; const w = T - 2 * m; s.quad([x, 0.155, z + w], [x + w, 0.155, z + w], [x + w, 0.155, z], [x, 0.155, z], clash ? 0xff7a4d : p.kind ? WAY[p.kind] === WAY.rue ? 0x57a8ff : WAY[p.kind] : PLAN_HEX[p.k] || 0x57a8ff); }
      if (p.k !== 'b') continue; const b = { id: -p.id, type: p.type, lvl: 1, act: 1, c: p.c, r: p.r, w: p.w, h: p.h, ...(p.size ? { size: p.size } : {}), ...(BUILDINGS[p.type].plots ? { plots: [] } : {}) }; const e = { x: wx(p.c) + p.w, z: wx(p.r) + p.h, lift: 0.1 + liftOf(p) }; for (const q of parts(facing(b))) { need(models, q[0]); const m = new THREE.Mesh(models[q[0]].g, planMat); m.matrixAutoUpdate = false; m.matrix.copy(matrixOf(e, q)); m.renderOrder = 4; planGroup.add(m); }
    }
    planTile = new THREE.Mesh(drape(s.geometry()), tintMat); planTile.renderOrder = 3; scene.add(planTile);
  }
  /** Un rocher et un nom par filon encore vierge. Recalculé quand la carte ou la ville change, jamais pendant un simple mouvement. */
  let lodes = []; let lodeKey = '';
  function findLodes() { const id = `${townKey(S)}|${S.flags?.vide ? 1 : 0}|${S.cleared?.length || 0}`; if (id === lodeKey) return; lodeKey = id; lodes = freeLodes(S).map((l) => ({ ...l, id: `g${l.id}`, x: wx(l.c) + T / 2, z: wx(l.r) + T / 2 })); }
  // Pendant la pose d'une mine : un « + » et sa parcelle sur chaque filon de sa matière qui a vraiment une place, la raison sur les autres.
  let plus = []; let plusKey = ''; let plusMesh = null; const plusMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false });
  function findPlus() {
    const g = ghost && digger(ghost.type) ? ghost : null; const id = g ? [townKey(S), g.type, g.id || 0, g.size || 0, g.hand ? g.turn : ''].join('|') : ''; if (id === plusKey) return; plusKey = id; plus = g ? plusSpots(S, g.type, { id: g.id || 0, size: g.size || 0, turn: g.hand ? g.turn : null }) : [];
    if (plusMesh) { scene.remove(plusMesh); plusMesh.geometry.dispose(); plusMesh = null; } if (!plus.length) return; const s = new Shape(); const e = 0.14;
    for (const { spot } of plus) if (spot) { const [x0, z0, x1, z1] = [wx(spot.c) + 0.1, wx(spot.r) + 0.1, wx(spot.c + spot.w) - 0.1, wx(spot.r + spot.h) - 0.1]; for (const [a, b, c, d] of [[x0, z0, x1, z0 + e], [x0, z1 - e, x1, z1], [x0, z0, x0 + e, z1], [x1 - e, z0, x1, z1]]) s.quad([a, 0.17, d], [c, 0.17, d], [c, 0.17, b], [a, 0.17, b], 0xffffff); }
    plusMesh = new THREE.Mesh(drape(s.geometry()), plusMat); plusMesh.renderOrder = 4; scene.add(plusMesh);
  }
  const taken = (s) => ghost && ghost.c < s.c + s.w && s.c < ghost.c + ghost.w && ghost.r < s.r + s.h && s.r < ghost.r + ghost.h; const heartOf = ({ spot: s, c, r }) => (s ? [wx(s.c) + s.w, wx(s.r) + s.h] : [wx(c) + T / 2, wx(r) + T / 2]);
  /** Le « + » sous le doigt, sur une surface d'au moins 44 pixels. */
  function plusAt(px, py) { let best = null; let near = 26; for (const p of plus) { if (!p.spot || taken(p.spot)) continue; const [x, z] = heartOf(p); screen.set(x, 1.6 + lift(x, z), z).project(camera); const d = Math.hypot((screen.x * 0.5 + 0.5) * size.w - px, (0.5 - screen.y * 0.5) * size.h - 22 - py); if (d < near) { near = d; best = p; } } return best; }
  const pool = []; const tags = new Map();
  function tag(id, cls, html) { let t = tags.get(id); if (!t) { const el = document.createElement('div'); labels.appendChild(el); t = { el, cls: '', html: '' }; tags.set(id, t); } if (t.cls !== cls) { t.el.className = `tag ${cls}`; t.cls = cls; } if (t.html !== html) { t.el.innerHTML = html; t.html = html; } t.on = true; return t; }
  const screen = new THREE.Vector3();
  function place(el, x, y, z) { screen.set(x, y + lift(x, z), z).project(camera); const px = (screen.x * 0.5 + 0.5) * size.w; const py = (0.5 - screen.y * 0.5) * size.h; const ok = px > -40 && px < size.w + 40 && py > -20 && py < size.h + 40; el.style.display = ok ? '' : 'none'; if (ok) el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`; }
  function drawTags() {
    scene.fog.near = Math.max(70, cam.d); scene.fog.far = Math.max(150, cam.d + 90); // vue d'ensemble : la brume recule avec la caméra
    labels.classList.toggle('far', cam.d > 58);
    for (const t of tags.values()) t.on = false;
    const held = ghost && !film && hooks.heldTag?.(); if (held) { const [x, z] = center(ghost); place(tag('held', held.cls, held.html).el, x, ghost.top + 0.5, z); } // l'écriteau « c'est ici », au-dessus du bâtiment tenu
    if (!ghost && hooks.tagOf) for (const b of S.buildings) { const h = hooks.tagOf(b); if (h) { const [x, z] = center(b); const t = tag(b.id, h.cls, h.html); place(t.el, x, BUILDINGS[b.type].monument ? 5.2 : wideOf(b) > 2 ? 4.2 : wideOf(b) < 2 ? 2.1 : 2.9, z); } }
    const bx = (bounds[0] + bounds[2]) / 2; const bz = (bounds[1] + bounds[3]) / 2; if (!ghost && !lay && hooks.zoneTag) for (let z = 0; z < ZONES; z += 1) if (zoneOpen(S, z)) { const h = hooks.zoneTag(z); if (!h) break; const [c, r] = zoneBox(z); const t = tag(`z${z}`, h.cls, h.html); const k = 0.76; /* étiquette rapprochée de la ville, pour rester à l'écran */ place(t.el, bx + (wx(c + ZONE / 2) - bx) * k, 1, bz + (wx(r + ZONE / 2) - bz) * k); }
    if (!ghost && !lay && (!layer || layer === 'mines') && hooks.lodeTag) for (const l of lodes) { const h = hooks.lodeTag(l.kind, l.own); if (h) place(tag(l.id, h.cls, h.html).el, l.x, 2.9, l.z); }
    if (hooks.plusTag) for (const p of plus) { if (p.spot && taken(p.spot)) continue; const h = hooks.plusTag(p, cam.d > 74); if (!h) continue; const [x, z] = heartOf(p); place(tag(`+${p.id}`, h.cls, h.html).el, x, 1.6, z); }
    const land = !siting && !S.land && hooks.iterTag?.(!!(ghost || lay)); if (land) place(tag('iter', land.cls, land.html).el, siteAt[0], ghost || lay ? 1.5 : 2.6, siteAt[1]);
    const wait = !ghost && !lay && hooks.lotTag?.(); if (wait) { const t = tag('lots', 'lots', wait.html); place(t.el, wx(wait.c) + T, 1.2, wx(wait.r) + T); }
    for (const [id, t] of tags) if (!t.on) { t.el.remove(); tags.delete(id); }
    if (!ghost && !lay && !siting && hooks.planTag) for (const p of S.land ? [] : S.plans || []) { const h = hooks.planTag(p); const l = planCells(S, p); const [c, r] = l[Math.floor(l.length / 2)]; if (h) place(tag(`p${p.id}`, h.cls, h.html).el, p.k === 'b' ? wx(p.c) + p.w : wx(c) + 1, 2.2, p.k === 'b' ? wx(p.r) + p.h : wx(r) + 1); }
    for (const f of pool) place(f.el, f.x, 3.5 + f.t * 1.5, f.z);
  }
  function float(b, html) { if (pool.length > 9) return; const el = document.createElement('div'); el.className = 'gain'; el.innerHTML = html; labels.appendChild(el); const [x, z] = b ? center(b) : siteAt; pool.push({ el, x, z, t: 0 }); }

  // --- Synchronisation avec l'état ---------------------------------------------------------------------
  const anims = new Map(); let sig = '';
  function pop(id, kind = 'pop') { anims.set(id, { t: 0, kind }); }
  const styleNow = () => S.land || S.root?.style || S.style || ''; /** Une maison prend le style du pays choisi, sinon celui de la spécialité de son quartier. */
  const homeStyle = (b) => (b.act ? styleNow() || hoodStyle(S, b) : ''); const cozyOf = (b) => (b.type === 'residence' && !S.land && S.civicProjects ? quarterOf(S, hoodAt(S, b.c, b.r))?.done : null); const cozyKey = (b) => { const d = cozyOf(b); return d ? COZY_KEYS.filter((k) => d[k]).join('') : ''; };
  const lookKey = (b) => `${b.lvl}${b.sells || ''}${cozyKey(b)}${b.act || ''}${b.size || ''}${b.raw ? `r${b.raw}` : ''}${b.plots?.length ?? ''}${b.plots?.at(-1) ?? ''}${homeStyle(b)}${upgrades.sig(b)}`;
  /** Pièces d'un bâtiment, avec les maisons au style du pays, ou à celui choisi pour Cadarache. */
  /** Teinte de la rue : la même pour un pâté de maisons, avec une exception de temps en temps. */
  const streetOf = (b) => (S.land ? 0 : Math.floor(hash(Math.floor(b.c / 7) + (hash(b.c, b.r, 61) < 0.2 ? 1 : 0), Math.floor(b.r / 7), 62) * 3.999));
  function dressed(b, bare = false) {
    const l = parts(facing(b)); for (const p of l) need(models, p[0]); if (!b.act) return l; const k = homeStyle(b);
    return l.map(([m, ...o]) => { if (!isHome(m)) return [m, ...o]; const ups = bare ? '' : homeUps(m, upgrades.on()); const hue = k || bare ? 0 : streetOf(b); if (!k && !ups && !hue) return [m, ...o]; const name = `${m}~${k}${ups && `+${ups}`}${hue ? `#${hue}` : ''}`; if (!models[name]) { const g = lights((ups || hue ? homeShape(m, k, ups, hue) : styledHome(m, k)).geometry()); g.computeBoundingBox(); const s = new THREE.Vector3(); g.boundingBox.getSize(s); models[name] = { g, s: [s.x, s.y, s.z] }; } return [name, ...o]; });
  }
  const upgrades = createUpgrades(models, (b) => dressed(b, true)); // ce que les découvertes, spécialités et lois ajoutent
  /** Le bâtiment, plus ce qui l'entoure : ses champs, ou les souches laissées par les bûcherons. */
  function full(b) {
    const l = [...dressed(b), ...upgrades.list(b)]; const won = cozyOf(b); if (won) for (const p of cozyParts(b, won)) { need(models, p[0]); l.push(p); } const [x, z] = center(b);
    if (b.plots?.length) for (const k of b.plots) { const c = k % N; const r = (k - c) / N; const m = `p/f_${b.type === 'ferme' ? 'ble' : 'fib'}${(c + r) % 2}`; need(models, m); l.push([m, mid(c) - x, mid(r) - z, { s: 1, y: -0.08 + relief.level(c, r) * STEP - liftOf(b) }]); }
    if (b.trees != null && !S.land && !living(S)) { need(models, 'p/stump'); const occ = occupancy(S); const roads = new Set(S.roads); const land = terrain(S.seed); let n = 0; for (let r = b.r - 2; r < b.r + tallOf(b) + 2; r += 1) for (let c = b.c - 2; c < b.c + wideOf(b) + 2; c += 1) { if (!inside(c, r) || land[key(c, r)] !== 'foret' || occ.has(key(c, r)) || roads.has(key(c, r)) || hash(c, r, 55) > 0.62) continue; if ((n += 1) > 7) break; l.push(['p/stump', mid(c) - x + (hash(c, r, 3) - 0.5), mid(r) - z + (hash(c, r, 8) - 0.5), { s: 1, y: -0.1 + relief.level(c, r) * STEP - liftOf(b), rot: hash(c, r, 4) * 6 }]); } }
    return l;
  }
  /** Le chantier se dessine là où le joueur l'a voulu. */
  function moveSite() { const s = siteOf(S); if (s.c === SITE.c && s.r === SITE.r && siteY === relief.level(s.c, s.r) * STEP) return; SITE.c = s.c; SITE.r = s.r; siteY = relief.level(s.c, s.r) * STEP; siteAt[0] = wx(s.c + s.size / 2); siteAt[1] = wx(s.r + s.size / 2); crane.position.set(siteAt[0] + 5.0, 0.12 + siteY, siteAt[1] - 5.0); plasma.position.set(siteAt[0], 0.25 + siteY, siteAt[1]); siteKey = ''; landKey = ''; if (noMesh) { scene.remove(noMesh); noMesh.geometry.dispose(); noMesh = null; } }
  let groveSig = 0; const groveNow = () => { const F = S.forestState; if (!F?.cut || !living(S)) return 0; let n = 7; for (const k in F.cut) n = (n * 31 + +k * 3 + (treeState(S, +k) === 'coupe' ? 1 : 2)) % 1e9; return n; };
  function sync(force = false) {
    if (!S) return; const slope = relief.update(S); moveSite(); const gs = groveNow(); if (gs !== groveSig) { groveSig = gs; force = true; } const lk = `${S.seed}|${S.zones.length}|${S.cleared?.length || 0}|${seasonNow()}|${vague()}|${slope}|${SITE.c},${SITE.r}`; const grown = lk !== landKey; if (grown) { landKey = lk; frameZones(); drawLand(); } const st = drawSite(); const rails = drawTracks(); const r = drawRoads() || rails || grown || (st && vague()); if (r) roadSet = new Set(S.roads); upgrades.update(S);
    const s = S.buildings.map((b) => `${b.id}${b.type}${b.c},${b.r},${lookKey(b)}`).join('|'); if (!force && !r && s === sig) { if (st) gl.shadowMap.needsUpdate = true; drawPlans(); return; }
    if (sig) for (const b of S.buildings) { const o = entities.get(b.id); if (!o) pop(b.id, 'new'); else if (o.look !== lookKey(b)) pop(b.id); }
    sig = s; for (const [id, e] of [...entities]) if (e.id && !S.buildings.some((b) => b.id === id)) entities.delete(id);
    for (const b of S.buildings) { const [x, z] = center(b); entities.set(b.id, { id: b.id, x, z, look: lookKey(b), off: entities.get(b.id)?.off, lift: liftOf(b), list: ghost?.id === b.id ? [] : full(b), scale: entities.get(b.id)?.scale }); }
    findPlus(); drawDecor(); layout(); drawAccess(); drawLots(); drawTint(); drawPlans();
  }
  function setState(next) { S = next; lodeKey = ''; setSite(null); planKey = ''; sig = ''; roadKey = ''; trackKey = ''; siteKey = ''; entities.clear(); trips.length = 0; people.length = 0; boat.dir = 0; boat.rest = 6; boat.x = null; farKey = '-'; ghost = null; pen = false; lay = false; tile.visible = false; selected = 0; roadSet = new Set(S.roads); landKey = ''; sync(true); sig ||= '-'; drawNo(); }

  // --- Caméra -----------------------------------------------------------------------------------------
  const cam = { x: 0, z: 9, d: 50, yaw: Math.PI / 4, tx: 0, tz: 9, td: 50, tyaw: Math.PI / 4, vx: 0, vz: 0, ox: 0, oy: 0, tox: 0, toy: 0, tilt: 0 }; const size = { w: 1, h: 1 }; const LIM = { min: 20, max: 175 };
  const quality = { steps: [Math.min(2, window.devicePixelRatio || 1), 1.5, 1.2, 1], i: 0, low: false, acc: 0, n: 0, fps: 0, auto: true };
  quality.steps = quality.steps.filter((v, i) => i === 0 || v < quality.steps[0]);
  function resize() { size.w = Math.max(1, host.clientWidth); size.h = Math.max(1, host.clientHeight); gl.setPixelRatio(quality.steps[quality.i]); gl.setSize(size.w, size.h); camera.aspect = size.w / size.h; camera.fov = size.w < size.h ? 34 : 26; }
  new ResizeObserver(resize).observe(host); resize();
  function aim(dt) {
    const k = 1 - Math.exp(-dt * 9); const cl = (v, i) => Math.max(bounds[i] - 6, Math.min(bounds[i + 2] + 6, v)); if (!drag.on && (Math.abs(cam.vx) + Math.abs(cam.vz) > 0.02)) { cam.tx += cam.vx * dt; cam.tz += cam.vz * dt; const f = Math.exp(-dt * 5); cam.vx *= f; cam.vz *= f; }
    cam.tx = cl(cam.tx, 0); cam.tz = cl(cam.tz, 1); for (const a of ['x', 'z', 'd', 'yaw']) cam[a] += (cam[`t${a}`] - cam[a]) * (drag.on && a !== 'yaw' ? 1 : k); cam.ox += (cam.tox - cam.ox) * k; cam.oy += (cam.toy - cam.oy) * k;
    cam.tilt += ((film?.tilt ?? 0) - cam.tilt) * Math.min(1, dt * 1.8); const flat = 0.80 + 0.16 * smooth(30, 90, cam.d); const pitch = Math.max(flat, cam.tilt); const h = Math.cos(pitch) * cam.d; camera.position.set(cam.x + Math.sin(cam.yaw) * h, Math.sin(pitch) * cam.d, cam.z + Math.cos(cam.yaw) * h); camera.lookAt(cam.x, 0.6, cam.z);
    camera.setViewOffset(size.w, size.h, cam.ox, cam.oy, size.w, size.h); camera.updateMatrixWorld(); scene.fog.near = 60 + cam.d * 0.55; scene.fog.far = 130 + cam.d * 0.8; water.material.uniforms.near.value = scene.fog.near; water.material.uniforms.far.value = scene.fog.far;
  }
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  function ground(px, py, y = 0) { const b = gl.domElement.getBoundingClientRect(); ndc.set(((px - b.left) / b.width) * 2 - 1, 1 - ((py - b.top) / b.height) * 2); ray.setFromCamera(ndc, camera); const o = ray.ray.origin; const d = ray.ray.direction; const t = (y - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t]; }
  /** Case sous le doigt. Sur un relief, on regarde d'abord les paliers du haut. */
  const cellAt = (px, py, y) => { const cell = (h) => { const [x, z] = ground(px, py, h); return [Math.floor((x + HALF) / T), Math.floor((z + HALF) / T)]; }; if (relief.on) for (let l = 3; l > 0; l -= 1) { const [c, r] = cell(y + l * STEP); if (inside(c, r) && relief.level(c, r) >= l) return [c, r]; } return cell(y); };
  /** Le chat perdu : toujours au même endroit pendant qu'on le cherche, au bord d'un bâtiment. */
  let catKey = -1; let catAt = null; function stray() {
    if (!S.cat || S.land) { catKey = -1; return null; } if (catKey === S.cat.n) return catAt; catKey = S.cat.n; const occ = occupancy(S); const roads = network(S.roads); const l = S.buildings.filter((b) => !b.far && !BUILDINGS[b.type].monument);
    for (let i = 0; i < l.length; i += 1) { const b = l[(S.cat.n + i * 7) % l.length]; const free = around(b.c, b.r, wideOf(b), tallOf(b)).filter(([c, r]) => inside(c, r) && mine(S, c, r) && !occ.has(key(c, r)) && !roads.has(key(c, r)) && !['eau', 'roc'].includes(terrain(S.seed)[key(c, r)]) && (c >= b.c + wideOf(b) || r >= b.r + tallOf(b)) && [1, 2, 3].every((n) => !occ.has(key(c + n, r + n)))); if (free.length) { const [c, r] = free[S.cat.n % free.length]; return (catAt = [wx(c) + T / 2, wx(r) + T / 2]); } }
    return (catAt = [wx(OFF + 11) + 1, wx(OFF + 11) + 1]);
  }
  function drawCat(now) { const at = stray(); if (!at) return; need(models, 'p/cat'); const k = mover('p/cat', 1); Q.setFromEuler(E3.set(0, 0.8 + Math.sin(now * 0.0006) * 0.7, 0)); const hop = Math.max(0, Math.sin(now * 0.0021)) ** 8 * 0.25; k.m.setMatrixAt(0, M.compose(V.set(at[0], 0.05 + hop + lift(at[0], at[1]), at[1]), Q, W.set(1.25, 1.25, 1.25))); k.n = 1; }
  function pick(px, py) { const cat = stray(); if (cat) { const [x, z] = ground(px, py, 0.4); if (Math.hypot(x - cat[0], z - cat[1]) < Math.max(1.1, cam.d * 0.028)) return { cat: true }; } for (const o of trips) if (o.man && o.x != null) { const [x, z] = ground(px, py, 0.4); if (Math.hypot(x - o.x, z - o.z) < Math.max(1.2, cam.d * 0.03)) return { cargo: o.man }; } const occ = occupancy(S); for (const y of [1.7, 0.9, 0]) { const [c, r] = cellAt(px, py, y); if (!inside(c, r)) continue; const id = occ.get(key(c, r)); if (id > 0) return { id }; if (inSite(S, c, r) && !roadSet.has(key(c, r))) return { site: true }; if (!S.land && S.plans?.length && !roadSet.has(key(c, r))) { const p = planAt(S, c, r); if (p) return { plan: p.id }; } } const lode = lodes.find((l) => { if (!l.own) return false; screen.set(l.x, 2.9 + lift(l.x, l.z), l.z).project(camera); return Math.abs((screen.x * 0.5 + 0.5) * size.w - px) < 44 && Math.abs((0.5 - screen.y * 0.5) * size.h - 18 - py) < 24; }); if (lode) return { land: lode.kind }; const [c, r] = cellAt(px, py, 0); const z = zoneAt(c, r); if (zoneOpen(S, z)) return { zone: z }; const k = inside(c, r) && mine(S, c, r) ? terrain(S.seed)[key(c, r)] : 'herbe'; if (inside(c, r) && !S.land && S.commercialLots?.[key(c, r)]) return { shop: true, at: key(c, r) }; return inside(c, r) && S.lots.includes(key(c, r)) ? { lot: true, at: key(c, r) } : /herbe|eau|champ|roc/.test(k) ? {} : { land: k }; }

  // Gestes : un doigt déplace, deux doigts zooment ; un appui court sélectionne.
  const drag = { on: false, pts: new Map(), moved: 0, ghost: false, last: null, t: 0 }; const el = gl.domElement; el.style.touchAction = 'none';
  const mid0 = (v, w) => Math.round(v - w / 2); const aside = (c, r) => hooks.onGhost?.(Math.max(0, Math.min(N - ghost.w, mid0(c, ghost.w))), Math.max(0, Math.min(N - ghost.h, mid0(r, ghost.h))));
  const spread = () => { const [a, b] = [...drag.pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  el.addEventListener('pointerdown', (e) => { try { el.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } drag.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); cam.vx = 0; cam.vz = 0; if (drag.pts.size === 1) { drag.on = true; drag.moved = 0; drag.multi = false; const mouse = e.pointerType === 'mouse' && !!hooks.mouse?.(); drag.button = e.button; drag.pan = mouse && (e.button === 1 || e.button === 2); drag.follow = mouse; drag.x = e.clientX; drag.stroke = null; drag.start = cellAt(e.clientX, e.clientY, 0); drag.last = ground(e.clientX, e.clientY); if (ghost && !drag.follow) { const [c, r] = cellAt(e.clientX, e.clientY, 0.5); drag.ghost = c >= ghost.c - 1 && c <= ghost.c + ghost.w && r >= ghost.r - 1 && r <= ghost.r + ghost.h; } else if (siting) { const [c, r] = cellAt(e.clientX, e.clientY, 0); drag.ghost = c >= siting.c - 1 && c <= siting.c + SITE.size && r >= siting.r && r <= siting.r + SITE.size; } else drag.ghost = false; } else { drag.multi = true; drag.pinch = spread(); } cam.tx = cam.x; cam.tz = cam.z; });
  el.addEventListener('pointermove', (e) => {
    const p = drag.pts.get(e.pointerId); if (!p) { if (ghost && e.pointerType === 'mouse' && hooks.mouse?.()) follow(e); return; } drag.moved += Math.hypot(e.clientX - p.x, e.clientY - p.y); p.x = e.clientX; p.y = e.clientY;
    if (drag.pts.size >= 2) { const s = spread(); const a = ground(drag.pinch.x, drag.pinch.y); const b = ground(s.x, s.y); cam.tx = cam.x += a[0] - b[0]; cam.tz = cam.z += a[1] - b[1]; cam.td = cam.d = Math.max(LIM.min, Math.min(LIM.max, (cam.d * drag.pinch.d) / Math.max(20, s.d))); drag.pinch = s; aim(0); return; }
    if (drag.pan && drag.button === 1) { cam.tyaw = cam.yaw = cam.yaw + (e.clientX - drag.x) * 0.006; drag.x = e.clientX; aim(0); return; }
    if (pen && !drag.multi && !drag.pan) { if (drag.moved >= 8) trace(e.clientX, e.clientY); return; }
    if (drag.moved < 8 || !drag.last) return; if (drag.ghost && siting) { const [c, r] = cellAt(e.clientX, e.clientY, 0); if (c - 3 !== siting.c || r - 3 !== siting.r) hooks.onSite?.(c - 3, r - 3); return; } if (drag.ghost && ghost) { const [c, r] = cellAt(e.clientX, e.clientY, 0); if (mid0(c, ghost.w) !== ghost.c || mid0(r, ghost.h) !== ghost.r) aside(c, r); return; }
    const g = ground(e.clientX, e.clientY); const dx = drag.last[0] - g[0]; const dz = drag.last[1] - g[1]; const now = performance.now(); const dt = Math.max(8, now - drag.t) / 1000; drag.t = now; cam.tx = cam.x += dx; cam.tz = cam.z += dz; cam.vx = cam.vx * 0.6 + (dx / dt) * 0.4; cam.vz = cam.vz * 0.6 + (dz / dt) * 0.4; aim(0); drag.last = ground(e.clientX, e.clientY);
  });
  /** Sur ordinateur, le bâtiment tenu suit le pointeur : un clic le pose. */
  function follow(e) { const [c, r] = cellAt(e.clientX, e.clientY, 0); const x = Math.max(0, Math.min(N - ghost.w, mid0(c, ghost.w))); const y = Math.max(0, Math.min(N - ghost.h, mid0(r, ghost.h))); if (x !== ghost.c || y !== ghost.r) hooks.onGhost?.(x, y); }
  function trace(px, py) { // relie la dernière case touchée à la nouvelle, sans diagonale
    const [c, r] = cellAt(px, py, 0); const first = !drag.stroke; if (first) drag.stroke = drag.start; let [x, y] = drag.stroke; const cells = first ? [[x, y]] : [];
    while (x !== c || y !== r) { if (Math.abs(c - x) >= Math.abs(r - y)) x += Math.sign(c - x); else y += Math.sign(r - y); cells.push([x, y]); }
    drag.stroke = [c, r]; if (cells.length) hooks.onRoad?.(cells, first);
  }
  const up = (e) => { if (!drag.pts.delete(e.pointerId)) return; if (drag.pts.size) { const [p] = drag.pts.values(); drag.last = ground(p.x, p.y); return; } drag.on = false; if (performance.now() - drag.t > 90) { cam.vx = 0; cam.vz = 0; } const drew = drag.stroke; drag.stroke = null; if (drag.pan) { drag.pan = false; return; } if (pen && !drag.multi) { if (drag.moved < 8 && e.type === 'pointerup') hooks.onRoad?.([cellAt(e.clientX, e.clientY, 0)], true, true); else if (drew) hooks.onRoad?.([], false, true); return; } if (drag.moved < 8 && !drag.multi && e.type === 'pointerup') { cam.vx = 0; cam.vz = 0; if (siting) { const [c, r] = cellAt(e.clientX, e.clientY, 0); hooks.onSite?.(c - 3, r - 3); } else if (ghost) { const p = plusAt(e.clientX, e.clientY); if (p) { hooks.onPlus?.(p.spot); return; } const [c, r] = cellAt(e.clientX, e.clientY, 0); if (drag.follow) { follow(e); hooks.onDrop?.(); } else aside(c, r); } else hooks.onTap?.(pick(e.clientX, e.clientY)); } };
  el.addEventListener('pointerup', up); el.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false }); /* sinon le téléphone rejoue un clic sur le bouton arrivé sous le doigt */ el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => { e.preventDefault(); const was = cam.td; cam.td = Math.max(LIM.min, Math.min(LIM.max, cam.td * Math.exp(e.deltaY * 0.0011))); if (hooks.mouse?.() && was !== cam.td) { const at = ground(e.clientX, e.clientY); const k = cam.td / was; cam.tx = at[0] + (cam.tx - at[0]) * k; cam.tz = at[1] + (cam.tz - at[1]) * k; } }, { passive: false }); // sur ordinateur, le zoom vise le pointeur
  let lost = false; el.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }); el.addEventListener('webglcontextrestored', () => { lost = false; gl.shadowMap.needsUpdate = true; });

  // --- Image ------------------------------------------------------------------------------------------
  let floatClock = 0; let blinkClock = 0;
  /** Valeurs de la finition, une fois par image : vent, nuages, et trouée devant le bâtiment choisi. */
  function polish(now) {
    const calm = hooks.calm?.(); const rich = quality.low ? 0 : 1; F.now.value = calm ? 0 : (now / 1000) % 7200; F.rich.value = rich; water.material.uniforms.rich.value = rich; F.cloud.value = rich && hooks.decor?.() !== false ? 1 - mood.night : 0; const b = !film && (ghost || S.buildings.find((x) => x.id === selected)); if (!b) { F.hole.value.z = 0; return; } // le bâtiment tenu, ou choisi, reste visible à travers ceux qui le cachent
    const [x, z] = center(b); const w = wideOf(b); const h = tallOf(b); V.set(x, liftOf(b) + 0.9, z).applyMatrix4(camera.matrixWorldInverse); const deep = -V.z; V.applyMatrix4(camera.projectionMatrix); const px = gl.getPixelRatio(); F.hole.value.set((V.x * 0.5 + 0.5) * size.w * px, (V.y * 0.5 + 0.5) * size.h * px, ((Math.max(w, h) * 0.9 + 1.1) / deep) * (size.h / (2 * Math.tan((camera.fov * Math.PI) / 360))) * px, deep - 0.2); F.keep.value.set(x - w, z - h, x + w, z + h);
  }
  function frame(dt, now, live) {
    if (!S || lost) return; aim(dt); water.material.uniforms.t.value = now / 1000; polish(now);
    for (const [id, a] of anims) { const e = entities.get(id); a.t += dt / 0.55; if (!e || !e.slots) { anims.delete(id); continue; } const k = Math.min(1, a.t); e.scale = a.kind === 'new' ? 1 - (1 - k) ** 3 * Math.cos(k * 9) : 1 + Math.sin(k * Math.PI * 3) * (1 - k) * 0.16; if (k >= 1) { e.scale = 1; anims.delete(id); gl.shadowMap.needsUpdate = true; } refresh(e); }
    animate(dt, now, live);
    const sel = S.buildings.find((b) => b.id === selected); ring.visible = !!sel && !ghost; hold.visible = !!ghost && !film; if (hold.visible) frameHold(hooks.calm?.() ? 0.2 : 0.2 + Math.sin(now * 0.005) * 0.16); if (sel) { const [x, z] = center(sel); ring.position.set(x, liftOf(sel), z); const p = 1 + Math.sin(now * 0.006) * 0.012; ring.scale.set((p * wideOf(sel)) / 2, 1, (p * tallOf(sel)) / 2); }
    if (live) { floatClock -= dt; if (floatClock <= 0) { floatClock = 1.4; if (!hooks.calm?.()) hooks.onPulse?.(); } }
    for (let i = pool.length - 1; i >= 0; i -= 1) { const f = pool[i]; f.t += dt / 1.5; f.el.style.opacity = String(Math.min(1, (1 - f.t) * 3)); if (f.t >= 1) { f.el.remove(); pool.splice(i, 1); } }
    blinkClock -= dt; if (blinkClock <= 0) { blinkClock = 0.5; blackout(); } if (poolMesh) poolMesh.visible = lit.value > 0.02 && street.value > 0;
    drawTags(); cull(); gl.render(scene, camera); measure(dt);
  }
  /** Vitesse mesurée toutes les deux secondes, en ville comme dans un lieu. En Auto, baisse après 4 s de lenteur ; remonte d'un cran après 40 s de confort, deux fois au plus, pour ne jamais osciller. */
  function measure(dt) {
    quality.acc += dt; quality.n += 1; if (quality.acc >= 2) { quality.fps = quality.n / quality.acc; quality.calls = gl.info.render.calls; quality.tris = gl.info.render.triangles; quality.acc = 0; quality.n = 0; const target = hooks.fpsCap?.() === 30 ? 24 : 40; if (quality.auto && quality.fps < target) { quality.bad = (quality.bad || 0) + 1; if (quality.bad >= 2) { quality.bad = 0; if (quality.i < quality.steps.length - 1) { quality.i += 1; resize(); } else quality.low = true; } } else quality.bad = 0; quality.good = quality.auto && !quality.bad && quality.fps > (target === 24 ? 28 : 56) ? (quality.good || 0) + 1 : 0; if (quality.good >= 20 && (quality.ups || 0) < 2 && (quality.low || quality.i)) { quality.good = 0; quality.ups = (quality.ups || 0) + 1; if (quality.low) quality.low = false; else { quality.i -= 1; resize(); } } }
  }
  return { gl, trips: () => trips,
    /** auto : s'adapte à la vitesse mesurée ; belle : netteté maximale ; fluide : plus légère, sans fumée. */
    setQuality(mode) { quality.auto = mode === 'auto'; quality.i = mode === 'fluide' ? quality.steps.length - 1 : 0; quality.low = mode === 'fluide'; quality.bad = quality.good = quality.ups = 0; resize(); }, measure,
    get plus() { return plus; }, setState, setSite, drawPlans, stray, sync, frame, setGhost, setPen, setRoadPick, drawLots, float, pop, quality, resize, cam, ground, pick,
    get ghost() { return ghost; },
    select(id) { selected = id || 0; if (id) pop(id); drawTint(); },
    /** Calque affiché ('' : aucun). À rappeler quand la ville change : rien n'est refait si rien n'a bougé. */
    setLayer(k) { layer = k; drawTint(); },
    look(x, z, d) { cam.tx = x; cam.tz = z; cam.vx = 0; cam.vz = 0; if (d) cam.td = d; },
    /** Le bâtiment le plus proche qui montre cette découverte, ou null. */
    shows(why) { upgrades.update(S); const l = upgrades.holders(S, why); if (!l.length) return null; return l.map((b) => { const [x, z] = center(b); return [Math.hypot(x - cam.tx, z - cam.tz), b]; }).sort((a, b) => a[0] - b[0])[0][1]; }, upgrades,
    lookAt(b, d) { const [x, z] = center(b); this.look(x, z, d ?? Math.min(cam.td, 40)); },
    lookZone(z, d = 60) { const [c, r] = zoneBox(z); this.look(wx(c + ZONE / 2), wx(r + ZONE / 2), d); }, overview() { this.look((bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2, size.w < size.h ? 168 : 112); },
    lookCell(c, r, d) { this.look(wx(c), wx(r), d); },
    lookSite(d = 40) { this.look(siteAt[0], siteAt[1], d); },
    /** Glisse d'un pas à l'écran : `dx` vers la droite, `dy` vers le bas. */
    slide(dx, dy) { const b = el.getBoundingClientRect(); const x = b.left + b.width / 2; const y = b.top + b.height / 2; const p = ground(x, y); const q = ground(x + dx * 90, y + dy * 90); cam.tx += q[0] - p[0]; cam.tz += q[1] - p[1]; cam.vx = 0; cam.vz = 0; },
    turn(k) { cam.tyaw += (k * Math.PI) / 2; }, zoom(f) { cam.td = Math.max(LIM.min, Math.min(LIM.max, cam.td * f)); },
    inset(right, bottom) { cam.tox = right / 2; cam.toy = bottom / 2; },
    /** Ferme un panneau sans déplacer l'image : le point au milieu de la partie dégagée reste au même endroit de l'écran. */
    release() {
      if (!cam.ox && !cam.oy) { cam.tox = cam.toy = 0; return; } const box = gl.domElement.getBoundingClientRect(); const px = box.left + box.width / 2 - cam.ox; const py = box.top + box.height / 2 - cam.oy; const [ax, az] = ground(px, py, 0.6);
      cam.ox = cam.oy = cam.tox = cam.toy = 0; cam.vx = cam.vz = 0; aim(0); const [bx, bz] = ground(px, py, 0.6); cam.tx = cam.x += ax - bx; cam.tz = cam.z += az - bz; aim(0);
    },
    /** Position à l'écran d'une case (ou du centre d'un bâtiment). */
    screenOf(c, r, y = 0.2) { screen.set(wx(c), y + lift(wx(c) + 0.1, wx(r) + 0.1), wx(r)).project(camera); const o = el.getBoundingClientRect(); return [o.left + (screen.x * 0.5 + 0.5) * size.w, o.top + (0.5 - screen.y * 0.5) * size.h]; },
    /** Réglages de la scène de fin (heat, night, tilt, crowd, fire), ou null pour revenir au jeu. */
    film(o) { if (o && !film) mood.heat = o.heat; film = o; fireClock = 0; },
    /** Poids de chaque lot de pièces, pour mesurer : [modèle, nombre, triangles]. */
    meshes: () => [...buckets].map(([n, k]) => [n, k.n, Math.round(((k.mesh?.geometry.index?.count ?? k.mesh?.geometry.attributes.position.count ?? 0) / 3) * k.n)]).sort((a, b) => b[2] - a[2]),
    centerCell() { const x = cam.tx; const z = cam.tz; return [Math.floor((x + HALF) / T), Math.floor((z + HALF) / T)]; },
  };
}
