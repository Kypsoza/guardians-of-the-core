// Scène 3D. Lit l'état du jeu, ne le modifie jamais : couper le rendu ne change aucun résultat économique.
// Performances : un seul matériau à couleurs de sommets, pièces dessinées par lots (InstancedMesh),
// ombres recalculées seulement quand la ville change, netteté ajustée à la vitesse mesurée.
import * as THREE from 'three';
import { N, SITE, SIZE, BUILDINGS, STAGES } from '../core/data.js';
import { terrain, key, inside, placeError, occupancy, around, roadError } from '../core/world.js';
import { airOf } from '../core/economy.js';
import { Shape, unpack } from './geo.js';
import { CUSTOM, parts, SMOKE } from './buildings.js';

const T = 2; const HALF = (N * T) / 2;
export const wx = (c) => c * T - HALF; // bord ouest de la case
const mid = (c) => wx(c) + T / 2;
const center = (b) => [wx(b.c) + SIZE, wx(b.r) + SIZE];
const hash = (a, b, s = 0) => { let h = (a * 374761393 + b * 668265263 + s * 974711) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const noise = (x, y, s) => { const i = Math.floor(x); const j = Math.floor(y); const u = smooth(0, 1, x - i); const v = smooth(0, 1, y - j); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
const SKY = 0xc4e9f3;

export async function loadModels(onProgress) {
  const res = await fetch('assets/models.json'); if (!res.ok) throw new Error(`models.json ${res.status}`);
  const total = 1.6e6; const reader = res.body?.getReader?.(); let text = '';
  if (reader) { const dec = new TextDecoder(); let got = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; got += value.length; text += dec.decode(value, { stream: true }); onProgress?.(Math.min(0.9, got / total)); } } else text = await res.text();
  const models = {}; const raw = JSON.parse(text);
  for (const k of Object.keys(raw)) models[k] = unpack(raw[k]);
  for (const [k, make] of Object.entries(CUSTOM)) { const g = make().geometry(); g.computeBoundingBox(); const s = new THREE.Vector3(); g.boundingBox.getSize(s); models[k] = { g, s: [s.x, s.y, s.z] }; }
  onProgress?.(1); return models;
}

export function createScene(host, models, hooks = {}) {
  const gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  gl.setClearColor(SKY); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
  gl.toneMapping = THREE.NoToneMapping; host.appendChild(gl.domElement);
  const labels = document.createElement('div'); labels.className = 'labels'; host.appendChild(labels);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(SKY, 70, 150);
  scene.add(new THREE.HemisphereLight(0xeaf5ff, 0xe0c79a, 2.0));
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.1); sun.position.set(-26, 44, 20); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 5, far: 110 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun);
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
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
    k.cap = Math.max(4, Math.ceil(n * 1.5)); k.mesh = new THREE.InstancedMesh(models[name].g, paint, k.cap); k.mesh.frustumCulled = false; k.mesh.castShadow = k.cast; k.mesh.receiveShadow = true; scene.add(k.mesh);
    return k;
  }
  const entities = new Map(); // identifiant → { x, z, list, scale }
  const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const V = new THREE.Vector3(); const W = new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0);
  function matrixOf(e, p) {
    const [name, x, z, o] = p; const s = models[name].s; const k = o.w ? o.w / s[0] : o.h ? o.h / s[1] : o.s || 1;
    Q.setFromAxisAngle(UP, o.rot || 0); const sy = e.scale ?? 1; const sx = 1 + (1 - sy) * 0.35;
    V.set(e.x + x * sx, (0.11 + (o.y || 0)) * sy + (e.lift || 0), e.z + z * sx); if (name === 'p/plot' || name === 'p/garden' || e.flat) V.y = (o.y || 0) + (e.lift || 0);
    return M.compose(V, Q, W.set(k * sx, k * sy, k * sx));
  }
  function layout() {
    const count = new Map(); for (const e of entities.values()) for (const p of e.list) count.set(p[0], (count.get(p[0]) || 0) + 1);
    for (const [name, n] of count) reserve(name, n);
    for (const k of buckets.values()) k.n = 0;
    for (const e of entities.values()) { e.slots = []; for (const p of e.list) { const k = buckets.get(p[0]); k.mesh.setMatrixAt(k.n, matrixOf(e, p)); e.slots.push(k.n); k.n += 1; } }
    for (const k of buckets.values()) if (k.mesh) { k.mesh.count = k.n; k.mesh.visible = k.n > 0; k.mesh.instanceMatrix.needsUpdate = true; }
    gl.shadowMap.needsUpdate = true;
  }
  function refresh(e) { e.list.forEach((p, i) => { const k = buckets.get(p[0]); k.mesh.setMatrixAt(e.slots[i], matrixOf(e, p)); k.mesh.instanceMatrix.needsUpdate = true; }); }

  // --- Terrain ---------------------------------------------------------------------------------------
  let S = null; let landMesh = null; const landGroup = new THREE.Group(); scene.add(landGroup);
  const edgeOf = (r) => 21 + Math.round(Math.sin(r / 4 + (S.seed % 7)) * 0.6);
  const kindAt = (c, r) => (inside(c, r) ? terrain(S.seed)[key(c, r)] : c >= edgeOf(r) && c < edgeOf(r) + 5 ? 'eau' : 'herbe');
  const TINT = { herbe: 0xa9d160, pierre: 0xeadcb6, fer: 0xd49a72, foret: 0x7db64c, champ: 0xdcc873, eau: 0xe9dcbc };
  function hill(c, r) { const d = Math.max(-c, -r, r - N, c < 12 ? 0 : c - (edgeOf(r) + 6.5), 0); return d <= 0 ? 0 : smooth(0, 9, d) * (1.5 + noise(c / 5, r / 5, S.seed) * 7.5) + noise(c / 2, r / 2, S.seed) * Math.min(0.5, d * 0.2); }
  /** Limite du terrain constructible : muret de pierre sur la terre, bouées sur la Durance. */
  function limits() {
    const g = new Shape(); const e = N * T; const o = -HALF;
    for (let i = 0; i < N; i += 1) for (const [c, r, x, z, alongX] of [[i, -1, o + (i + 0.5) * T, o - 0.2, 1], [i, N, o + (i + 0.5) * T, o + e + 0.2, 1], [-1, i, o - 0.2, o + (i + 0.5) * T, 0], [N, i, o + e + 0.2, o + (i + 0.5) * T, 0]]) {
      const ci = Math.min(N - 1, Math.max(0, c)); const ri = Math.min(N - 1, Math.max(0, r)); if (kindAt(ci, ri) === 'eau' || kindAt(c, r) === 'eau') { if (i % 2 === 0) g.cyl(x, -0.5, z, 0.3, 0.3, 0.35, 0xffffff, 10).cyl(x, -0.15, z, 0.3, 0.12, 0.5, 0xf0503c, 10); continue; }
      g.box(x, -0.1, z, alongX ? T : 0.42, 0.62, alongX ? 0.42 : T, 0xf3e6c8, 0.05).box(x, 0.52, z, alongX ? T : 0.56, 0.14, alongX ? 0.56 : T, 0xd8663a, 0.03); if (i % 4 === 0) g.box(x - (alongX ? T / 2 : 0), -0.1, z - (alongX ? 0 : T / 2), 0.72, 1.05, 0.72, 0xfff3d8, 0.05).box(x - (alongX ? T / 2 : 0), 0.95, z - (alongX ? 0 : T / 2), 0.86, 0.16, 0.86, 0xffb61b, 0.04);
    }
    return g;
  }
  function drawLand() {
    for (const o of [...landGroup.children]) { landGroup.remove(o); o.geometry.dispose(); }
    const pad = 22; const a = -pad; const b = N + pad; const w = b - a + 1; const pos = []; const col = []; const idx = []; const cc = new THREE.Color(); const c2 = new THREE.Color();
    for (let r = a; r <= b; r += 1) for (let c = a; c <= b; c += 1) {
      const near = [[c, r], [c - 1, r], [c, r - 1], [c - 1, r - 1]].map(([x, y]) => kindAt(x, y)); const wet = near.filter((k) => k === 'eau').length; const jx = !inside(c, r) || wet ? hash(c, r, 3) * 0.7 - 0.35 : 0;
      const h = wet === 4 ? -1.5 : wet ? -0.12 : hill(c, r); pos.push(wx(c) + jx * T * 0.5, h, wx(r) + jx * 0.6);
      cc.setRGB(0, 0, 0); for (const k of near) { c2.set(TINT[k]); cc.r += c2.r / 4; cc.g += c2.g / 4; cc.b += c2.b / 4; }
      if (wet) cc.set(0xf0e4c6); const v = 0.9 + noise(c / 2.6, r / 2.6, 5) * 0.2 - (h > 3 ? 0.05 : 0); if (h > 6.2) cc.lerp(c2.set(0xe9dcbc), 0.75); const out = Math.max(-c, -r, c - N, r - N); if (out > 0) { const k = Math.min(1, out) * 0.55; cc.lerp(c2.set(0x5f7f74), k); } // au-delà des limites, le sol s'éteint
      col.push(cc.r * v, cc.g * v, cc.b * v * 0.98);
    }
    for (let r = a; r < b; r += 1) for (let c = a; c < b; c += 1) {
      if (c >= SITE.c && r >= SITE.r && c < SITE.c + SITE.size && r < SITE.r + SITE.size) continue;
      const i = (r - a) * w + (c - a); if ((c + r) % 2) idx.push(i, i + w, i + 1, i + 1, i + w, i + w + 1); else idx.push(i, i + w, i + w + 1, i, i + w + 1, i + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    landMesh = new THREE.Mesh(g, paint); landMesh.receiveShadow = true; landGroup.add(landMesh); const w2 = new THREE.Mesh(limits().geometry(), paint); w2.castShadow = true; w2.receiveShadow = true; landGroup.add(w2);
  }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(40, 150).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, fogc: { value: new THREE.Color(SKY) } },
    vertexShader: 'varying vec3 w; varying float d; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; vec4 v = viewMatrix * p; d = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float t; uniform vec3 fogc; varying vec3 w; varying float d;
      void main(){ vec2 q = w.xz * .55; float a = sin(q.x*1.7 + sin(q.y*1.1 + t*.7)*1.6) * sin(q.y*1.3 - t*.55 + sin(q.x*.9)*1.4); float b = sin(q.x*3.1 - t*.9 + sin(q.y*2.3)*1.2) * sin(q.y*2.7 + t*.6);
      vec3 c = mix(vec3(.018,.42,.50), vec3(.045,.62,.66), .5 + .5*a); c = mix(c, vec3(.72,.95,.93), smoothstep(.62,.8,a*.62 + b*.42)); c = mix(c, fogc, smoothstep(70.,150.,d)); gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
      }`,
  })); water.position.set(wx(24.5), -0.42, 0); scene.add(water);

  // --- Routes ----------------------------------------------------------------------------------------
  let roadMesh = null; let roadKey = '';
  function roadShape(cells, ghost = false) {
    const set = new Set(cells); const near = ghost ? new Set([...cells, ...S.roads]) : set; const g = new Shape(); const land = terrain(S.seed);
    for (const k of set) {
      const c = k % N; const r = (k - c) / N; const x = mid(c); const z = mid(r); const on = (dc, dr) => (c + dc >= N && r === SITE.r - 1 ? true : inside(c + dc, r + dr) && near.has(key(c + dc, r + dr))); const wet = land[k] === 'eau';
      g.box(x, -0.1, z, T, 0.14, T, ghost ? 0xffd27a : 0x47546c); const E = on(1, 0); const O = on(-1, 0); const Z = on(0, 1); const A = on(0, -1); const kerb = wet ? 0xe6d7b4 : 0xf1e7d2;
      for (const [open, dx, dz] of [[E, 1, 0], [O, -1, 0], [Z, 0, 1], [A, 0, -1]]) if (!open) { g.box(x + dx * 0.9, 0, z + dz * 0.9, dx ? 0.2 : T, wet ? 0.62 : 0.11, dz ? 0.2 : T, kerb, 0.03); if (wet) g.box(x + dx * 0.95, 0.62, z + dz * 0.95, dx ? 0.3 : T, 0.1, dz ? 0.3 : T, 0xf6ecd3, 0.03); }
      for (const [p, q, dx, dz] of [[E, Z, 1, 1], [E, A, 1, -1], [O, Z, -1, 1], [O, A, -1, -1]]) if (p && q && !near.has(key(c + dx, r + dz))) g.box(x + dx * 0.9, 0, z + dz * 0.9, 0.2, 0.11, 0.2, kerb, 0.03);
      if (wet) for (const s of [-1, 1]) g.box(x, -1.6, z + s * 0.8, 0.5, 1.5, 0.35, 0xe1d0a8, 0.05);
      const n = E + O + Z + A; if (n === 2 && E && O) g.box(x, 0.02, z, 0.7, 0.03, 0.09, 0xfff4d6); else if (n === 2 && Z && A) g.box(x, 0.02, z, 0.09, 0.03, 0.7, 0xfff4d6);
      else if (n > 2) for (const [open, dx, dz] of [[E, 1, 0], [O, -1, 0], [Z, 0, 1], [A, 0, -1]]) if (open) for (let i = -2; i <= 2; i += 1) g.box(x + dx * 0.86 + (dz ? i * 0.3 : 0), 0.02, z + dz * 0.86 + (dx ? i * 0.3 : 0), dx ? 0.26 : 0.15, 0.03, dz ? 0.26 : 0.15, 0xf5ecd6);
    }
    return g;
  }
  function drawRoads() {
    const k = `${S.seed}|${S.roads.length}|${S.roads.reduce((a, b) => (a * 31 + b) % 1e9, 7)}`; if (k === roadKey) return false; roadKey = k;
    if (roadMesh) { scene.remove(roadMesh); roadMesh.geometry.dispose(); }
    const g = roadShape(S.roads); // la route du pont continue sur l'autre rive
    for (let c = N; c < N + 16; c += 1) { const wet = kindAt(c, SITE.r - 1) === 'eau'; const x = mid(c); const z = mid(SITE.r - 1); const y = wet ? 0 : Math.max(0, hill(c + 0.5, SITE.r - 0.5)); g.box(x, y - 0.1, z, T, 0.16, T, 0x47546c).box(x, y + 0.05, z, 0.7, 0.02, 0.09, 0xfff4d6); for (const s of [-1, 1]) { g.box(x, y, z + s * 0.9, T, wet ? 0.62 : 0.11, 0.2, wet ? 0xe6d7b4 : 0xf1e7d2); if (wet) g.box(x, -1.6, z + s * 0.8, 0.5, 1.5, 0.35, 0xe1d0a8); } }
    roadMesh = new THREE.Mesh(g.geometry(), paint); roadMesh.receiveShadow = true; roadMesh.castShadow = true; scene.add(roadMesh); return true;
  }

  // --- Décor -----------------------------------------------------------------------------------------
  function drawDecor() {
    const list = []; const occ = occupancy(S); const roads = new Set(S.roads); const land = terrain(S.seed); if (ghost) for (let y = 0; y < SIZE; y += 1) for (let x = 0; x < SIZE; x += 1) occ.set(key(ghost.c + x, ghost.r + y), -1);
    const busy = (c, r) => !inside(c, r) || occ.has(key(c, r)) || roads.has(key(c, r)) || (c >= SITE.c - 0 && r >= SITE.r && c < SITE.c + SITE.size && r < SITE.r + SITE.size);
    const put = (m, c, r, o, j = 0.45) => list.push([m, mid(c) + (hash(c, r, 1) - 0.5) * 2 * j, mid(r) + (hash(c, r, 2) - 0.5) * 2 * j, { rot: hash(c, r, 4) * 6.3, ...o }]);
    for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) {
      if (busy(c, r)) continue; const h = hash(c, r, S.seed); const k = land[key(c, r)];
      if (k === 'foret') { put(`nat/Tree_${1 + Math.floor(h * 3.99)}_A_Color1`, c, r, { h: 1.7 + h * 0.9 }); if (h > 0.6) put('nat/Bush_1_A_Color1', c, r, { w: 0.6, y: 0 }, 0.9); } else if (k === 'pierre') { if (h < 0.6) put(h < 0.3 ? 'nat/Rock_1_J_Color1' : 'nat/Rock_3_A_Color1', c, r, { w: 0.6 + h * 1.4 }); } else if (k === 'fer') { if (h < 0.35) put('nat/Rock_3_K_Color1', c, r, { w: 0.8 + h }); else if (h < 0.6) put('res/Iron_Nuggets', c, r, { w: 0.6 }); } else if (k === 'champ') { if (h < 0.5) put('p/lavender', c, r, { s: 0.85, rot: 0 }, 0); } else if (k === 'herbe') { if (h < 0.05) put('p/olive', c, r, { s: 1 }); else if (h < 0.09) put('p/cypress', c, r, { s: 0.85 }); else if (h < 0.115) put('p/plane', c, r, { s: 0.95 }); else if (h < 0.19) put('nat/Bush_3_A_Color1', c, r, { w: 0.5 }); else if (h < 0.215) put('nat/Rock_1_A_Color1', c, r, { w: 0.5 }); }
    }
    for (let r = -14; r < N + 14; r += 1) for (let c = -14; c < N + 18; c += 1) { if (inside(c, r) || kindAt(c, r) === 'eau' || kindAt(c - 1, r) === 'eau' || Math.abs(r - SITE.r + 1) < 2) continue; const h = hash(c, r, S.seed + 9); if (h > 0.3) continue; put(h < 0.14 ? 'p/cypress' : h < 0.23 ? 'p/plane' : 'p/olive', c, r, { s: 0.9 + h * 2, y: hill(c + 0.5, r + 0.5) - 0.15 }); }
    entities.set('decor', { x: 0, z: 0, list, flat: true });
  }

  // --- Chantier ITER ---------------------------------------------------------------------------------
  let siteMesh = null; let siteKey = ''; const siteAt = [wx(SITE.c + SITE.size / 2), wx(SITE.r + SITE.size / 2)];
  const crane = new THREE.Group(); const jib = new THREE.Group(); const load = new THREE.Group(); let hookY = 0;
  { const g = new Shape(); g.box(0, 0, 0, 1.2, 0.35, 1.2, 0xd8d2c4, 0.05); for (let y = 0.35; y < 7; y += 0.7) { for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) g.box(x, y, z, 0.09, 0.7, 0.09, 0xffb61b); g.box(0, y, 0, 0.5, 0.07, 0.5, 0xe89c10); }
    const m = new THREE.Mesh(g.geometry(), paint); m.castShadow = true; crane.add(m);
    const j = new Shape(); j.box(0, 0, 0, 0.7, 0.75, 0.7, 0xffb61b, 0.05).box(0.2, 0.15, 0.36, 0.35, 0.4, 0.06, 0x9fdcf0).box(2.9, 0.75, 0, 7, 0.1, 0.36, 0xffb61b).box(2.7, 1.15, 0, 5.8, 0.08, 0.08, 0xe89c10).box(-1.7, 0.75, 0, 2.4, 0.1, 0.36, 0xffb61b).box(-2.5, 0.35, 0, 0.8, 0.55, 0.6, 0x8b95a5, 0.05).box(0, 0.75, 0, 0.12, 1.2, 0.12, 0xe89c10); for (let x = 0.4; x < 5.8; x += 0.6) j.box(x, 0.8, 0, 0.06, 0.38, 0.06, 0xe89c10);
    const jm = new THREE.Mesh(j.geometry(), paint); jm.castShadow = false; jib.add(jm); jib.position.y = 7; crane.add(jib);
    const l = new Shape(); l.box(0, 0, 0, 0.03, 1, 0.03, 0x33415c); const cable = new THREE.Mesh(l.geometry(), paint); const b = new Shape(); b.box(0, 0, 0, 1.3, 0.2, 0.26, 0xe8823a, 0.03).box(0, 0.2, 0, 0.12, 0.2, 0.12, 0x33415c); const beam = new THREE.Mesh(b.geometry(), paint); load.add(cable, beam); load.userData = { cable, beam }; load.position.set(4.6, 0.75, 0); jib.add(load); }
  crane.position.set(siteAt[0] + 5.0, 0.12, siteAt[1] - 5.0); scene.add(crane);

  function siteShape(stage, part) {
    const g = new Shape(); const H = SITE.size; const R = 4.35; const done = (k) => (stage > k ? 1 : stage === k ? part : 0); const flat = done(0); const dig = done(1); const slab = done(2); const frame = done(3);
    const top = flat >= 1 ? 0xe8dcc0 : 0xc79f6c; const seg = 48; const depth = dig > 0 ? 0.25 + dig * 2.1 : 0;
    // Plateforme carrée percée d'un cercle
    const sq = (a) => { const c = Math.cos(a); const s = Math.sin(a); const k = H / Math.max(Math.abs(c), Math.abs(s)); return [c * k, 0.1, s * k]; }; const ci = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    for (let i = 0; i < seg; i += 1) { const a = (i / seg) * Math.PI * 2; const b = ((i + 1) / seg) * Math.PI * 2; g.quad(ci(a, R, 0.1), ci(b, R, 0.1), sq(b), sq(a), top); if (!dig) g.tri(ci(b, R, 0.1), ci(a, R, 0.1), [0, 0.1, 0], top); }
    for (const s of [-1, 1]) { g.box(0, -0.1, s * (H - 0.1), H * 2, 0.26, 0.2, 0xf6efe0).box(s * (H - 0.1), -0.1, 0, 0.2, 0.26, H * 2, 0xf6efe0); }
    if (dig) { const y = 0.1 - depth; for (let i = 0; i < seg; i += 1) { const a = (i / seg) * Math.PI * 2; const b = ((i + 1) / seg) * Math.PI * 2; const mid1 = y + depth * 0.5; g.quad(ci(b, R, 0.1), ci(a, R, 0.1), ci(a, R - 0.18, mid1), ci(b, R - 0.18, mid1), 0xd2ac74).quad(ci(b, R - 0.18, mid1), ci(a, R - 0.18, mid1), ci(a, R - 0.45, mid1), ci(b, R - 0.45, mid1), 0xdcb983).quad(ci(b, R - 0.45, mid1), ci(a, R - 0.45, mid1), ci(a, R - 0.6, y), ci(b, R - 0.6, y), 0xbf9860).tri(ci(b, R - 0.6, y), ci(a, R - 0.6, y), [0, y, 0], 0xcfa96f); } }
    const y0 = 0.1 - depth;
    if (slab) { const to = Math.PI * 2 * slab; const n = Math.max(3, Math.round(40 * slab)); g.ring(y0, 0, 3.7, 0.3, 0xcfd4d8, n, 0, to).ring(y0 + 0.3, 1.0, 1.35, 0.35, 0xe3e7ea, n, 0, to).ring(y0 + 0.3, 3.3, 3.65, 0.75, 0xe3e7ea, n, 0, to); for (let i = 0; i < 18 * slab; i += 1) { const a = (i / 18) * Math.PI * 2; g.cyl(Math.cos(a) * 2.35, y0 + 0.3, Math.sin(a) * 2.35, 0.16, 0.14, 0.45, 0xb9c0c7, 8); } } else if (dig) for (let i = 0; i < 9; i += 1) { const a = i * 0.7; g.box(Math.cos(a) * 2.2, y0, Math.sin(a) * 2.2, 0.7, 0.25, 0.5, 0xb98f58, 0.08); }
    if (frame) { // charpente circulaire : poteaux blancs, ceintures orange
      const n = 18; const lim = Math.round(n * Math.min(1, frame * 1.4)); const h = 3.1;
      for (let i = 0; i < lim; i += 1) { const a = (i / n) * Math.PI * 2; const x = Math.cos(a) * 3.95; const z = Math.sin(a) * 3.95; const p = new Shape().box(0, 0, 0, 0.3, h + depth, 0.24, 0xf4f6f8, 0.03).box(-0.18, h + depth - 0.55, 0, 0.12, 0.3, 0.4, 0xe8823a).box(-0.18, h * 0.45 + depth, 0, 0.12, 0.24, 0.4, 0xe8823a); g.add(p, x, y0, z, -a); }
      for (const [k, yy] of [[0.35, 1.3], [0.6, 2.55]]) if (frame > k) { const f = Math.min(1, (frame - k) / 0.3); g.ring(0.1 + yy, 3.55, 3.9, 0.22, 0xe8823a, Math.max(3, Math.round(48 * f)), 0, Math.PI * 2 * f); }
      if (frame >= 1) { g.ring(0.1 + 3.1, 3.5, 4.2, 0.18, 0xf4f6f8, 54); for (let i = 0; i < 18; i += 1) { const a = ((i + 0.5) / 18) * Math.PI * 2; g.add(new Shape().box(0, 0, 0, 0.05, 1.1, 1.18, i % 3 ? 0x2678dc : 0x4a9bea), Math.cos(a) * 4.02, 0.35, Math.sin(a) * 4.02, -a); } g.ring(y0 + 0.65, 1.5, 2.9, 0.55, 0xb7c2cc, 48).ring(y0 + 1.2, 1.7, 2.7, 0.2, 0xffb61b, 48); }
    }
    // Abords : cabanes, matériaux, balisage
    g.box(-5.1, 0.1, 4.9, 1.7, 0.8, 0.85, 0x2678dc, 0.04).box(-5.1, 0.9, 4.9, 1.7, 0.75, 0.85, 0xf4f6f8, 0.04).box(-5.5, 1.1, 5.34, 0.35, 0.35, 0.04, 0x7fc4e8).box(-4.7, 1.1, 5.34, 0.35, 0.35, 0.04, 0x7fc4e8).box(-5.1, 0.12, 5.34, 0.36, 0.62, 0.05, 0xf4f6f8);
    for (let i = 0; i < 3; i += 1) g.box(5.0, 0.1 + i * 0.16, 4.9, 1.5, 0.14, 0.9 - i * 0.12, i % 2 ? 0xd9b98a : 0xc69c66);
    if (stage >= 3) for (let i = 0; i < 4; i += 1) g.box(-5.0, 0.1 + i * 0.15, -5.0 + (i % 2) * 0.1, 1.7, 0.13, 0.7, 0xe8823a);
    if (stage < 1) for (let i = 0; i < 16; i += 1) { const a = (i / 16) * Math.PI * 2; g.box(Math.cos(a) * R, 0.1, Math.sin(a) * R, 0.09, 0.5, 0.09, i % 2 ? 0xffffff : 0xe8823a); if (i / 16 < part) g.add(new Shape().box(0, 0, 0, 1.5, 0.05, 1.3, 0xe8dcc0), Math.cos(a) * 2.6, 0.1, Math.sin(a) * 2.6, -a); }
    return g;
  }
  function drawSite() {
    const st = STAGES[S.stage]; const part = st ? Object.keys(st.need).reduce((n, r) => n + Math.min(1, (S.site[r] || 0) / st.need[r]), 0) / Object.keys(st.need).length : 0; const q = Math.floor(part * 10) / 10; const k = `${S.stage}|${q}`; if (k === siteKey) return false; siteKey = k;
    if (siteMesh) { scene.remove(siteMesh); siteMesh.geometry.dispose(); }
    siteMesh = new THREE.Mesh(siteShape(S.stage, q).geometry(), paint); siteMesh.position.set(siteAt[0], 0, siteAt[1]); siteMesh.castShadow = true; siteMesh.receiveShadow = true; scene.add(siteMesh); return true;
  }

  // --- Véhicules, passants, fumée : purement décoratifs ---------------------------------------------------
  const movers = new Map(); // modèle → lot mobile
  function mover(name, max) { let k = movers.get(name); if (!k) { const m = new THREE.InstancedMesh(models[name] ? models[name].g : name, paint, max); m.frustumCulled = false; m.count = 0; scene.add(m); k = { m, n: 0, max }; movers.set(name, k); } return k; }
  const putMover = (name, x, y, z, rot, s, max = 24) => { const k = mover(name, max); if (k.n >= k.max) return; Q.setFromAxisAngle(UP, rot); k.m.setMatrixAt(k.n, M.compose(V.set(x, y, z), Q, W.set(s, s, s))); k.n += 1; };
  models['p/puff'] = { g: new Shape().ball(0, 0, 0, 1, 0xf4f1ea, 1, 7).geometry(), s: [2, 2, 2] }; models['p/shade'] = { g: new Shape().quad([-0.45, 0, 0.75], [0.45, 0, 0.75], [0.45, 0, -0.75], [-0.45, 0, -0.75], 0x323d50).geometry(), s: [1, 0, 1] };
  const trips = []; const people = []; const puffs = []; let roadSet = new Set(); let tripClock = 0;
  const doorOf = (b) => { for (let k = 0; k < SIZE; k += 1) for (const [x, y] of [[b.c + k, b.r + SIZE], [b.c + SIZE, b.r + k], [b.c + k, b.r - 1], [b.c - 1, b.r + k]]) if (inside(x, y) && roadSet.has(key(x, y))) return key(x, y); return -1; };
  function path(a, b) { if (a < 0 || b < 0) return null; const from = new Map([[a, -1]]); const q = [a]; for (let i = 0; i < q.length; i += 1) { const k = q[i]; if (k === b) { const out = []; let p = k; while (p !== -1) { out.unshift(p); p = from.get(p); } return out; } const x = k % N; const y = (k - x) / N; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nk = key(x + dx, y + dy); if (inside(x + dx, y + dy) && roadSet.has(nk) && !from.has(nk)) { from.set(nk, k); q.push(nk); } } } return null; }
  const TRUCK = { pierre: 'car/truck', bois: 'car/truck-flat', fer: 'car/truck', ble: 'car/tractor', repas: 'car/van', mobilier: 'car/delivery', beton: 'car/garbage-truck', acier: 'car/truck-flat', poutre: 'car/truck-flat' };
  function newTrip() {
    const src = S.buildings.filter((b) => S.flow?.b.get(b.id)?.rate > 0.3 && BUILDINGS[b.type].out); if (!src.length) return; const b = src[Math.floor(Math.random() * src.length)]; const r = Object.keys(BUILDINGS[b.type].out)[0];
    const users = S.buildings.filter((x) => BUILDINGS[x.type].in?.[r] || (r === 'repas' && x.type === 'residence') || (r === 'mobilier' && x.type === 'marche')); const toSite = S.flow.r[r].use.chantier > 0 && Math.random() < 0.6; let end = -1;
    if (toSite || !users.length) end = key(SITE.c + 2, SITE.r + SITE.size); else end = doorOf(users[Math.floor(Math.random() * users.length)]);
    const p = path(doorOf(b), end); if (p && p.length > 2) trips.push({ p: [...p, ...p.slice(0, -1).reverse()], t: 0, m: TRUCK[r], v: 2.1 + Math.random() * 0.5, rot: null });
  }
  function along(p, t, side) { // position sur le trajet, en tenant sa droite
    const i = Math.min(p.length - 2, Math.floor(t)); const f = t - i; const a = p[i]; const b = p[i + 1]; const ax = mid(a % N); const az = mid(Math.floor(a / N)); const bx = mid(b % N); const bz = mid(Math.floor(b / N)); const dx = Math.sign(bx - ax); const dz = Math.sign(bz - az); return [ax + (bx - ax) * f - dz * side, az + (bz - az) * f + dx * side, Math.atan2(dx, dz)];
  }
  function animate(dt, now, live) {
    for (const k of movers.values()) k.n = 0;
    if (live) { tripClock -= dt; const max = Math.min(quality.low ? 6 : 12, 2 + Math.floor(S.buildings.length / 2)); if (tripClock <= 0 && trips.length < max) { tripClock = 1.1; newTrip(); } }
    for (let i = trips.length - 1; i >= 0; i -= 1) {
      const o = trips[i]; if (live) o.t += (dt * o.v) / T; if (o.t >= o.p.length - 1.01 || o.p.some((k) => !roadSet.has(k))) { trips.splice(i, 1); continue; }
      const [x, z, rot] = along(o.p, o.t, 0.4); o.x = o.x == null ? x : o.x + (x - o.x) * Math.min(1, dt * 9); o.z = o.z == null ? z : o.z + (z - o.z) * Math.min(1, dt * 9); let d = rot - (o.rot ?? rot); d = Math.atan2(Math.sin(d), Math.cos(d)); o.rot = (o.rot ?? rot) + d * Math.min(1, dt * 8);
      const s = 0.62 / models[o.m].s[0]; putMover(o.m, o.x, 0.05, o.z, o.rot, s, 12); putMover('p/shade', o.x + 0.1, 0.052, o.z - 0.05, o.rot, 0.85);
    }
    const want = Math.min(quality.low ? 8 : 18, Math.floor((S.flow?.pop || 0) / 7)); const cells = S.roads;
    while (people.length < want && cells.length > 6) { const k = cells[Math.floor(Math.random() * cells.length)]; people.push({ a: k, b: k, f: 1, side: Math.random() < 0.5 ? 0.9 : -0.9, m: ['p/person', 'p/person2', 'p/person3'][people.length % 3], v: 0.55 + Math.random() * 0.3, prev: -1, ph: Math.random() * 9 }); }
    people.length = Math.min(people.length, want);
    for (const w of people) {
      if (live) w.f += (dt * w.v) / T; if (w.f >= 1 || !roadSet.has(w.b)) { if (!roadSet.has(w.b)) w.b = cells[0]; const x = w.b % N; const y = (w.b - x) / N; const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => (inside(x + dx, y + dy) ? key(x + dx, y + dy) : -1)).filter((k) => roadSet.has(k)); const fwd = o.filter((k) => k !== w.a); const list = fwd.length ? fwd : o; if (!list.length) continue; const nb = list[Math.floor(Math.random() * list.length)]; w.a = w.b; w.b = nb; w.f = 0; }
      const [x, z, rot] = along([w.a, w.b], w.f, w.side); w.x = w.x == null ? x : w.x + (x - w.x) * Math.min(1, dt * 5); w.z = w.z == null ? z : w.z + (z - w.z) * Math.min(1, dt * 5); putMover(w.m, w.x, 0.1 + Math.abs(Math.sin(now * 0.009 + w.ph)) * 0.05, w.z, rot, 0.62);
    }
    if (live && !quality.low && !hooks.calm?.()) for (const b of S.buildings) { const pts = SMOKE[b.type]; if (pts && S.flow?.b.get(b.id)?.x > 0.05 && Math.random() < dt * 1.6) { const [x, z] = center(b); const p = pts[Math.floor(Math.random() * pts.length)]; puffs.push({ x: x + p[0], y: p[1] + 0.1, z: z + p[2], t: 0 }); } }
    for (let i = puffs.length - 1; i >= 0; i -= 1) { const p = puffs[i]; p.t += dt; if (p.t > 2.4) { puffs.splice(i, 1); continue; } const k = p.t / 2.4; putMover('p/puff', p.x + k * 0.8, p.y + k * 1.7, p.z - k * 0.3, 0, 0.12 + 0.22 * Math.sin(Math.PI * Math.min(1, k * 1.05)), 60); }
    for (const k of movers.values()) { k.m.count = k.n; k.m.instanceMatrix.needsUpdate = true; }
    if (live) { jib.rotation.y = Math.sin(now * 0.00016) * 1.5 + 2.4; hookY = 2.6 + Math.sin(now * 0.0005) * 1.4; } load.userData.cable.scale.y = hookY; load.userData.cable.position.y = -hookY; load.userData.beam.position.y = -hookY - 0.35; load.userData.beam.visible = S.stage < STAGES.length;
  }

  // --- Sélection, pose, étiquettes -----------------------------------------------------------------------
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff }); const ring = new THREE.Group();
  { const L = 3.98; for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(L, 0.1, 0.13), ringMat); a.position.set(0, 0.09, (s * L) / 2); const b = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, L), ringMat); b.position.set((s * L) / 2, 0.09, 0); ring.add(a, b); } } ring.visible = false; scene.add(ring);
  const zoneMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.42, depthWrite: false }); let zoneMesh = null; let ghost = null; let selected = 0;
  const airMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false }); let airMesh = null;
  /** Air pollué, du jaune au rouge, pendant la pose d'une résidence, d'une usine polluante ou d'un parc. */
  function drawAir(g) {
    if (airMesh) { scene.remove(airMesh); airMesh.geometry.dispose(); airMesh = null; } const d = g && BUILDINGS[g.type]; if (!d || (!d.homes && !d.poll)) return; const m = airOf(S, g); const s = new Shape(); let n = 0;
    m.forEach((a, i) => { if (a < 0.05) return; const x = wx(i % N) + 0.05; const z = wx(Math.floor(i / N)) + 0.05; const w = T - 0.1; const k = Math.min(1, a / 0.7); const hex = (Math.round(255 - 23 * k) << 16) | (Math.round(205 - 150 * k) << 8) | Math.round(60 - 20 * k); s.quad([x, 0.145, z + w], [x + w, 0.145, z + w], [x + w, 0.145, z], [x, 0.145, z], hex); n += 1; });
    if (n) { airMesh = new THREE.Mesh(s.geometry(), airMat); scene.add(airMesh); }
  }
  const tile = new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x35c46a, transparent: true, opacity: 0.55, depthWrite: false })); tile.visible = false; tile.position.y = 0.16; scene.add(tile);
  // Tracé des routes : un doigt dessine, deux doigts déplacent la carte.
  let pen = false; let pathMesh = null;
  function drawAccess() { // bords possibles des bâtiments qui attendent une route
    if (pathMesh) { scene.remove(pathMesh); pathMesh.geometry.dispose(); pathMesh = null; } if (!pen) return; const s = new Shape(); const occ = occupancy(S); let n = 0;
    for (const b of S.buildings) if (b.far) for (const [c, r] of around(b.c, b.r)) if (!roadError(S, c, r, occ) && !roadSet.has(key(c, r))) { const x = wx(c) + 0.15; const z = wx(r) + 0.15; const w = T - 0.3; s.quad([x, 0.13, z + w], [x + w, 0.13, z + w], [x + w, 0.13, z], [x, 0.13, z], 0xffffff); n += 1; }
    if (n) { pathMesh = new THREE.Mesh(s.geometry(), zoneMat); scene.add(pathMesh); }
  }
  function setPen(on) { pen = on; drag.stroke = null; drawAccess(); }
  function setGhost(g) { // { type, c, r, id } ou null
    const same = g && ghost && g.type === ghost.type; ghost = g ? { ...g } : null; tile.visible = !!g;
    if (zoneMesh && !same) { scene.remove(zoneMesh); zoneMesh.geometry.dispose(); zoneMesh = null; } entities.delete('ghost');
    for (const e of entities.values()) if (e.id) e.hide = !!g?.id && e.id === g.id;
    if (g) {
      const why = placeError(S, g.type, g.c, g.r, g.id); ghost.why = why; const x = wx(g.c) + SIZE; const z = wx(g.r) + SIZE; tile.position.x = x; tile.position.z = z; tile.material.color.set(why ? 0xf0503c : 0x35c46a);
      const src = g.id ? S.buildings.find((b) => b.id === g.id) : { id: S.nextId, type: g.type, lvl: 1, act: 1 }; entities.set('ghost', { x, z, list: parts(src), lift: 0.18 });
      const kind = BUILDINGS[g.type].terrain; if (kind && !zoneMesh) { const s = new Shape(); const t = terrain(S.seed); t.forEach((k, i) => { if (k !== kind) return; const cx = wx(i % N); const cz = wx(Math.floor(i / N)); s.quad([cx, 0.13, cz + T], [cx + T, 0.13, cz + T], [cx + T, 0.13, cz], [cx, 0.13, cz], 0xffffff); }); zoneMesh = new THREE.Mesh(s.geometry(), zoneMat); scene.add(zoneMesh); }
    }
    drawAir(g); sync(true); return ghost?.why ?? null;
  }
  const pool = []; const tags = new Map();
  function tag(id, cls, html) { let t = tags.get(id); if (!t) { const el = document.createElement('div'); labels.appendChild(el); t = { el, cls: '', html: '' }; tags.set(id, t); } if (t.cls !== cls) { t.el.className = `tag ${cls}`; t.cls = cls; } if (t.html !== html) { t.el.innerHTML = html; t.html = html; } t.on = true; return t; }
  const screen = new THREE.Vector3();
  function place(el, x, y, z) { screen.set(x, y, z).project(camera); const px = (screen.x * 0.5 + 0.5) * size.w; const py = (0.5 - screen.y * 0.5) * size.h; const ok = px > -40 && px < size.w + 40 && py > -20 && py < size.h + 40; el.style.display = ok ? '' : 'none'; if (ok) el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`; }
  function drawTags() {
    labels.classList.toggle('far', cam.d > 58);
    for (const t of tags.values()) t.on = false;
    if (!ghost && hooks.tagOf) for (const b of S.buildings) { const h = hooks.tagOf(b); if (h) { const [x, z] = center(b); const t = tag(b.id, h.cls, h.html); place(t.el, x, 2.9, z); } }
    for (const [id, t] of tags) if (!t.on) { t.el.remove(); tags.delete(id); }
    for (const f of pool) place(f.el, f.x, 3.5 + f.t * 1.5, f.z);
  }
  function float(b, html) { if (pool.length > 9) return; const el = document.createElement('div'); el.className = 'gain'; el.innerHTML = html; labels.appendChild(el); const [x, z] = b ? center(b) : siteAt; pool.push({ el, x, z, t: 0 }); }

  // --- Synchronisation avec l'état ---------------------------------------------------------------------
  const anims = new Map(); let sig = '';
  function pop(id, kind = 'pop') { anims.set(id, { t: 0, kind }); }
  function sync(force = false) {
    if (!S) return; const r = drawRoads(); if (r) roadSet = new Set(S.roads); const st = drawSite();
    const s = S.buildings.map((b) => `${b.id}${b.type}${b.c},${b.r},${b.lvl}${b.act || ''}`).join('|'); if (!force && !r && s === sig) { if (st) gl.shadowMap.needsUpdate = true; return; }
    if (sig) for (const b of S.buildings) { const o = entities.get(b.id); if (!o) pop(b.id, 'new'); else if (o.look !== `${b.lvl}${b.act || ''}`) pop(b.id); }
    sig = s; for (const [id, e] of [...entities]) if (e.id && !S.buildings.some((b) => b.id === id)) entities.delete(id);
    for (const b of S.buildings) { const [x, z] = center(b); entities.set(b.id, { id: b.id, x, z, look: `${b.lvl}${b.act || ''}`, list: ghost?.id === b.id ? [] : parts(b), scale: entities.get(b.id)?.scale }); }
    drawDecor(); layout(); drawAccess();
  }
  function setState(next) { S = next; sig = ''; roadKey = ''; siteKey = ''; entities.clear(); trips.length = 0; people.length = 0; ghost = null; pen = false; tile.visible = false; selected = 0; roadSet = new Set(S.roads); drawLand(); sync(true); sig ||= '-'; }

  // --- Caméra -----------------------------------------------------------------------------------------
  const cam = { x: 0, z: 9, d: 50, yaw: Math.PI / 4, tx: 0, tz: 9, td: 50, tyaw: Math.PI / 4, vx: 0, vz: 0, ox: 0, oy: 0, tox: 0, toy: 0 }; const size = { w: 1, h: 1 }; const LIM = { min: 20, max: 92 };
  const quality = { steps: [Math.min(2, window.devicePixelRatio || 1), 1.5, 1.2, 1], i: 0, low: false, acc: 0, n: 0, fps: 0, auto: true };
  quality.steps = quality.steps.filter((v, i) => i === 0 || v < quality.steps[0]);
  function resize() { size.w = Math.max(1, host.clientWidth); size.h = Math.max(1, host.clientHeight); gl.setPixelRatio(quality.steps[quality.i]); gl.setSize(size.w, size.h); camera.aspect = size.w / size.h; camera.fov = size.w < size.h ? 34 : 26; }
  new ResizeObserver(resize).observe(host); resize();
  function aim(dt) {
    const k = 1 - Math.exp(-dt * 9); const cl = (v) => Math.max(-HALF - 2, Math.min(HALF + 2, v)); if (!drag.on && (Math.abs(cam.vx) + Math.abs(cam.vz) > 0.02)) { cam.tx += cam.vx * dt; cam.tz += cam.vz * dt; const f = Math.exp(-dt * 5); cam.vx *= f; cam.vz *= f; }
    cam.tx = cl(cam.tx); cam.tz = cl(cam.tz); for (const a of ['x', 'z', 'd', 'yaw']) cam[a] += (cam[`t${a}`] - cam[a]) * (drag.on && a !== 'yaw' ? 1 : k); cam.ox += (cam.tox - cam.ox) * k; cam.oy += (cam.toy - cam.oy) * k;
    const pitch = 0.80 + 0.16 * smooth(30, 90, cam.d); const h = Math.cos(pitch) * cam.d; camera.position.set(cam.x + Math.sin(cam.yaw) * h, Math.sin(pitch) * cam.d, cam.z + Math.cos(cam.yaw) * h); camera.lookAt(cam.x, 0.6, cam.z);
    camera.setViewOffset(size.w, size.h, cam.ox, cam.oy, size.w, size.h); camera.updateMatrixWorld(); scene.fog.near = 60 + cam.d * 0.55; scene.fog.far = 130 + cam.d * 0.8;
  }
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  function ground(px, py, y = 0) { const b = gl.domElement.getBoundingClientRect(); ndc.set(((px - b.left) / b.width) * 2 - 1, 1 - ((py - b.top) / b.height) * 2); ray.setFromCamera(ndc, camera); const o = ray.ray.origin; const d = ray.ray.direction; const t = (y - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t]; }
  const cellAt = (px, py, y) => { const [x, z] = ground(px, py, y); return [Math.floor((x + HALF) / T), Math.floor((z + HALF) / T)]; };
  function pick(px, py) { const occ = occupancy(S); for (const y of [1.7, 0.9, 0]) { const [c, r] = cellAt(px, py, y); if (!inside(c, r)) continue; const id = occ.get(key(c, r)); if (id) return { id }; if (c >= SITE.c && r >= SITE.r && c < SITE.c + SITE.size && r < SITE.r + SITE.size) return { site: true }; } return {}; }

  // Gestes : un doigt déplace, deux doigts zooment ; un appui court sélectionne.
  const drag = { on: false, pts: new Map(), moved: 0, ghost: false, last: null, t: 0 }; const el = gl.domElement; el.style.touchAction = 'none';
  const spread = () => { const [a, b] = [...drag.pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  el.addEventListener('pointerdown', (e) => { try { el.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } drag.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); cam.vx = 0; cam.vz = 0; if (drag.pts.size === 1) { drag.on = true; drag.moved = 0; drag.multi = false; drag.stroke = null; drag.start = cellAt(e.clientX, e.clientY, 0); drag.last = ground(e.clientX, e.clientY); if (ghost) { const [c, r] = cellAt(e.clientX, e.clientY, 0.5); drag.ghost = c >= ghost.c - 1 && c <= ghost.c + SIZE && r >= ghost.r - 1 && r <= ghost.r + SIZE; } else drag.ghost = false; } else { drag.multi = true; drag.pinch = spread(); } cam.tx = cam.x; cam.tz = cam.z; });
  el.addEventListener('pointermove', (e) => {
    const p = drag.pts.get(e.pointerId); if (!p) return; drag.moved += Math.hypot(e.clientX - p.x, e.clientY - p.y); p.x = e.clientX; p.y = e.clientY;
    if (drag.pts.size >= 2) { const s = spread(); const a = ground(drag.pinch.x, drag.pinch.y); const b = ground(s.x, s.y); cam.tx = cam.x += a[0] - b[0]; cam.tz = cam.z += a[1] - b[1]; cam.td = cam.d = Math.max(LIM.min, Math.min(LIM.max, (cam.d * drag.pinch.d) / Math.max(20, s.d))); drag.pinch = s; aim(0); return; }
    if (pen && !drag.multi) { if (drag.moved >= 8) trace(e.clientX, e.clientY); return; }
    if (drag.moved < 8 || !drag.last) return; if (drag.ghost && ghost) { const [c, r] = cellAt(e.clientX, e.clientY, 0); if (c - 1 !== ghost.c || r - 1 !== ghost.r) hooks.onGhost?.(Math.max(0, Math.min(N - SIZE, c - 1)), Math.max(0, Math.min(N - SIZE, r - 1))); return; }
    const g = ground(e.clientX, e.clientY); const dx = drag.last[0] - g[0]; const dz = drag.last[1] - g[1]; const now = performance.now(); const dt = Math.max(8, now - drag.t) / 1000; drag.t = now; cam.tx = cam.x += dx; cam.tz = cam.z += dz; cam.vx = cam.vx * 0.6 + (dx / dt) * 0.4; cam.vz = cam.vz * 0.6 + (dz / dt) * 0.4; aim(0); drag.last = ground(e.clientX, e.clientY);
  });
  function trace(px, py) { // relie la dernière case touchée à la nouvelle, sans diagonale
    const [c, r] = cellAt(px, py, 0); const first = !drag.stroke; if (first) drag.stroke = drag.start; let [x, y] = drag.stroke; const cells = first ? [[x, y]] : [];
    while (x !== c || y !== r) { if (Math.abs(c - x) >= Math.abs(r - y)) x += Math.sign(c - x); else y += Math.sign(r - y); cells.push([x, y]); }
    drag.stroke = [c, r]; if (cells.length) hooks.onRoad?.(cells, first);
  }
  const up = (e) => { if (!drag.pts.delete(e.pointerId)) return; if (drag.pts.size) { const [p] = drag.pts.values(); drag.last = ground(p.x, p.y); return; } drag.on = false; if (performance.now() - drag.t > 90) { cam.vx = 0; cam.vz = 0; } const drew = drag.stroke; drag.stroke = null; if (pen && !drag.multi) { if (drag.moved < 8 && e.type === 'pointerup') hooks.onRoad?.([cellAt(e.clientX, e.clientY, 0)], true, true); else if (drew) hooks.onRoad?.([], false, true); return; } if (drag.moved < 8 && !drag.multi && e.type === 'pointerup') { cam.vx = 0; cam.vz = 0; if (ghost) { const [c, r] = cellAt(e.clientX, e.clientY, 0); hooks.onGhost?.(Math.max(0, Math.min(N - SIZE, c - 1)), Math.max(0, Math.min(N - SIZE, r - 1))); } else hooks.onTap?.(pick(e.clientX, e.clientY)); } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => { e.preventDefault(); cam.td = Math.max(LIM.min, Math.min(LIM.max, cam.td * Math.exp(e.deltaY * 0.0011))); }, { passive: false });
  let lost = false; el.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }); el.addEventListener('webglcontextrestored', () => { lost = false; gl.shadowMap.needsUpdate = true; });

  // --- Image ------------------------------------------------------------------------------------------
  let floatClock = 0;
  function frame(dt, now, live) {
    if (!S || lost) return; aim(dt); water.material.uniforms.t.value = now / 1000;
    for (const [id, a] of anims) { const e = entities.get(id); a.t += dt / 0.55; if (!e || !e.slots) { anims.delete(id); continue; } const k = Math.min(1, a.t); e.scale = a.kind === 'new' ? 1 - (1 - k) ** 3 * Math.cos(k * 9) : 1 + Math.sin(k * Math.PI * 3) * (1 - k) * 0.16; if (k >= 1) { e.scale = 1; anims.delete(id); gl.shadowMap.needsUpdate = true; } refresh(e); }
    animate(dt, now, live);
    const sel = S.buildings.find((b) => b.id === selected); ring.visible = !!sel && !ghost; if (sel) { const [x, z] = center(sel); ring.position.set(x, 0, z); const p = 1 + Math.sin(now * 0.006) * 0.012; ring.scale.set(p, 1, p); }
    if (live) { floatClock -= dt; if (floatClock <= 0) { floatClock = 1.4; if (!hooks.calm?.()) hooks.onPulse?.(); } }
    for (let i = pool.length - 1; i >= 0; i -= 1) { const f = pool[i]; f.t += dt / 1.5; f.el.style.opacity = String(Math.min(1, (1 - f.t) * 3)); if (f.t >= 1) { f.el.remove(); pool.splice(i, 1); } }
    drawTags(); gl.render(scene, camera);
    quality.acc += dt; quality.n += 1; if (quality.acc >= 2) { quality.fps = quality.n / quality.acc; quality.calls = gl.info.render.calls; quality.tris = gl.info.render.triangles; quality.acc = 0; quality.n = 0; const target = hooks.fpsCap?.() === 30 ? 24 : 40; if (quality.auto && quality.fps < target) { quality.bad = (quality.bad || 0) + 1; if (quality.bad >= 2) { quality.bad = 0; if (quality.i < quality.steps.length - 1) { quality.i += 1; resize(); } else quality.low = true; } } else quality.bad = 0; }
  }
  return {
    /** auto : s'adapte à la vitesse mesurée ; belle : netteté maximale ; fluide : plus légère, sans fumée. */
    setQuality(mode) { quality.auto = mode === 'auto'; quality.i = mode === 'fluide' ? quality.steps.length - 1 : 0; quality.low = mode === 'fluide'; quality.bad = 0; resize(); },
    setState, sync, frame, setGhost, setPen, float, pop, quality, resize, cam, ground,
    get ghost() { return ghost; },
    select(id) { selected = id || 0; if (id) pop(id); },
    look(x, z, d) { cam.tx = x; cam.tz = z; cam.vx = 0; cam.vz = 0; if (d) cam.td = d; },
    lookAt(b, d) { const [x, z] = center(b); this.look(x, z, d ?? Math.min(cam.td, 40)); },
    lookSite(d = 40) { this.look(siteAt[0], siteAt[1], d); },
    turn(k) { cam.tyaw += (k * Math.PI) / 2; }, zoom(f) { cam.td = Math.max(LIM.min, Math.min(LIM.max, cam.td * f)); },
    inset(right, bottom) { cam.tox = right / 2; cam.toy = bottom / 2; },
    /** Position à l'écran d'une case (ou du centre d'un bâtiment). */
    screenOf(c, r, y = 0.2) { screen.set(wx(c), y, wx(r)).project(camera); const o = el.getBoundingClientRect(); return [o.left + (screen.x * 0.5 + 0.5) * size.w, o.top + (0.5 - screen.y * 0.5) * size.h]; },
    centerCell() { const x = cam.tx; const z = cam.tz; return [Math.floor((x + HALF) / T), Math.floor((z + HALF) / T)]; },
  };
}
