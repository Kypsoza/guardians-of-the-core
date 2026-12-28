// Boîte à outils des lieux : une scène, ses matières, son sol, son ciel, ses pièces qui se montent, ses véhicules et ses objets à toucher.
// Un lieu ne calcule rien d'économique : il lit la partie et la dessine. Tout ce qu'il crée passe par `Stage`, qui sait tout libérer.
import * as THREE from 'three';
import { Shape, lights } from '../geo.js';

export const V3 = THREE.Vector3; export const PI2 = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); }; export const span = (x, a, b) => clamp((x - a) / (b - a));
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
const cell = (i, j, s) => rnd(i * 57.31 + j * 131.7 + s * 17.9); const curve = (t) => t * t * (3 - 2 * t);
export const wave = (x, y, s = 0) => { const i = Math.floor(x); const j = Math.floor(y); const u = curve(x - i); const v = curve(y - j); return mix(mix(cell(i, j, s), cell(i + 1, j, s), u), mix(cell(i, j + 1, s), cell(i + 1, j + 1, s), u), v); };
export const hills = (x, y, s = 0, n = 4) => { let a = 0; let g = 0.5; for (let i = 0; i < n; i += 1) { a += g * wave(x, y, s + i); x *= 2.03; y *= 2.03; g *= 0.5; } return a / (1 - 0.5 ** n); };

/** Forme qui se souvient de ses pièces : un ouvrage se monte pièce par pièce, jamais coupé à mi-hauteur. */
export class Parts extends Shape {
  constructor() { super(); this.cuts = []; this.deep = 0; }
  mark(f) { if (this.deep) return f(); const from = this.p.length; this.deep += 1; try { return f(); } finally { this.deep -= 1; if (this.p.length > from) this.cuts.push([from, this.p.length]); } }
  add(o, ...a) { if (!o.cuts?.length || this.deep) return this.mark(() => super.add(o, ...a)); const from = this.p.length; this.deep += 1; super.add(o, ...a); this.deep -= 1; for (const [x, y] of o.cuts) this.cuts.push([from + x, from + y]); return this; }
  /** Range les pièces : de bas en haut, ou selon `by` (x, y, z du bas de la pièce). Rend la géométrie et la fin de chaque pièce. */
  ordered(by = (x, y, z) => y + Math.hypot(x, z) * 0.02) {
    const l = this.cuts.map(([a, b]) => { let lo = Infinity; let x = 0; let z = 0; const n = (b - a) / 3; for (let i = a; i < b; i += 3) { lo = Math.min(lo, this.p[i + 1]); x += this.p[i]; z += this.p[i + 2]; } return { a, b, v: by(x / n, lo, z / n) }; }).sort((p, q) => p.v - q.v);
    const o = new Shape(); const ends = []; for (const { a, b } of l) { for (const k of ['p', 'n', 'c']) for (let i = a; i < b; i += 1) o[k].push(this[k][i]); ends.push(o.p.length / 3); } return { g: o.geometry(), ends };
  }
}
for (const k of ['box', 'gable', 'hip', 'cyl', 'ball', 'ring', 'torus', 'quad', 'tri']) { const own = Shape.prototype[k]; Parts.prototype[k] = function part(...a) { let out; this.mark(() => { out = own.apply(this, a); }); return out; }; }
export const parts = (f) => { const g = new Parts(); f(g); return g; }; export const shape = (f) => { const g = new Shape(); f(g); return g; };

export class Stage {
  /** `ctx` : { low, calm, load(nom) } */
  constructor(ctx) { this.ctx = ctx; this.scene = new THREE.Scene(); this.lit = { value: 0 }; this.bin = new Set(); this.mats = {}; this.spots = new Map(); this.runs = []; this.solid = []; this.dirty = true; }
  keep(x) { this.bin.add(x); return x; }
  /** 'mat' : peinture ; 'metal' : reflets doux ; 'verre' : translucide ; 'plan' : ouvrage prévu, bleuté ; 'lueur' : sans ombre. */
  mat(k = 'mat') {
    if (this.mats[k]) return this.mats[k]; const lit = this.lit; let m;
    if (k === 'verre') m = new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.34, shininess: 90, specular: 0xffffff, depthWrite: false, side: THREE.DoubleSide }); else if (k === 'plan') m = new THREE.MeshBasicMaterial({ color: 0x7fd0ff, transparent: true, opacity: 0.13, depthWrite: false }); else if (k === 'lueur') m = new THREE.MeshBasicMaterial({ vertexColors: true }); else if (k === 'feu') m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
    else {
      m = k === 'metal' ? new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 46, specular: 0x4a5566 }) : new THREE.MeshLambertMaterial({ vertexColors: true });
      m.onBeforeCompile = (o) => { o.uniforms.lit = lit; o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;'); o.fragmentShader = o.fragmentShader.replace('#include <common>', '#include <common>\nuniform float lit; varying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.66, 0.26) * (vGlow * lit);'); };
    }
    this.keep(m); return (this.mats[k] = m);
  }
  geo(s) { if (s.isBufferGeometry) return this.keep(s); return this.keep(lights(s.geometry())); }
  /** Pose une forme. `o` : x, y, z, rot, s, mat, cast, get (recevoir l'ombre), to (parent). */
  add(s, o = {}) { const m = new THREE.Mesh(this.geo(s), typeof o.mat === 'object' ? o.mat : this.mat(o.mat)); return this.put(m, o); }
  put(m, o = {}) { m.position.set(o.x || 0, o.y || 0, o.z || 0); if (o.rot) m.rotation.y = o.rot; if (o.s) m.scale.setScalar(o.s); m.castShadow = o.cast !== false; m.receiveShadow = o.get !== false; (o.to || this.scene).add(m); return m; }
  group(o = {}) { const g = new THREE.Group(); return this.put(g, o); }
  /** La même forme en grand nombre. `list` : { x, y, z, rot, s, sy }. */
  many(s, list, o = {}) { const m = new THREE.InstancedMesh(this.geo(s), this.mat(o.mat), Math.max(1, o.max || list.length)); this.keep(m); m.castShadow = o.cast !== false; m.receiveShadow = !!o.get; (o.to || this.scene).add(m); this.place(m, list); return m; }
  place(m, list) { list.forEach((q, i) => { D.position.set(q.x, q.y || 0, q.z); D.rotation.set(q.rx || 0, q.rot || 0, q.rz || 0); D.scale.set(q.s || 1, (q.s || 1) * (q.sy || 1), q.s || 1); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.count = list.length; m.instanceMatrix.needsUpdate = true; m.boundingSphere = null; m.computeBoundingSphere(); }
  /** Sol en relief. `high(x, z)` hauteur, `hue(x, z, h, pente)` couleur. */
  land({ size = 200, seg = 120, high, hue, smooth = true, far = 0 }) {
    if (this.ctx.low) seg = Math.round(seg * 0.6); let g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i += 1) { let x = p.getX(i); let z = p.getZ(i); if (far) { const d = Math.max(Math.abs(x), Math.abs(z)) / (size / 2); const k = 1 + far * d ** 4; x *= k; z *= k; p.setX(i, x); p.setZ(i, z); } p.setY(i, high(x, z)); }
    if (!smooth) g = g.toNonIndexed(); g.computeVertexNormals(); const q = g.attributes.position; const n = g.attributes.normal; const c = new Float32Array(q.count * 3); const col = new THREE.Color(); for (let i = 0; i < q.count; i += 1) { hue(col, q.getX(i), q.getZ(i), q.getY(i), 1 - n.getY(i)); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return this.add(g, { cast: false, mat: this.keep(new THREE.MeshLambertMaterial({ vertexColors: true })) });
  }
  /** Soleil, ciel et voile de distance. */
  light({ sun = 0xfff0d2, power = 2.2, sky = 0xeaf5ff, ground = 0xe0c79a, dim = 1.9, from = [-26, 44, 20], shade = 46, map = 2048 } = {}) {
    this.hemi = new THREE.HemisphereLight(sky, ground, dim); this.sun = new THREE.DirectionalLight(sun, power); this.sunFrom = new V3(...from); this.sun.position.copy(this.sunFrom); this.scene.add(this.hemi, this.sun, this.sun.target);
    if (shade) { this.sun.castShadow = true; const c = this.sun.shadow.camera; Object.assign(c, { left: -shade, right: shade, top: shade, bottom: -shade, near: 1, far: 260 }); this.sun.shadow.mapSize.set(this.ctx.low ? 1024 : map, this.ctx.low ? 1024 : map); this.sun.shadow.bias = -0.0007; this.sun.shadow.normalBias = 0.07; this.keep(this.sun.shadow); } return this.sun;
  }
  dome(top, low, r = 420) { const m = this.keep(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(low) } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 a; uniform vec3 b; varying vec3 p; void main(){ float h = clamp(normalize(p).y * 1.7 + 0.04, 0.0, 1.0); gl_FragColor = vec4(mix(b, a, pow(h, 0.6)), 1.0); \n#include <colorspace_fragment>\n }' })); this.skyMat = m; this.sky = new THREE.Mesh(this.keep(new THREE.SphereGeometry(r, 24, 14)), m); this.sky.renderOrder = -5; this.sky.frustumCulled = false; this.scene.add(this.sky); return this.sky; }
  stars(n = 1400, r = 900) { const p = []; const c = []; for (let i = 0; i < n; i += 1) { const y = rnd(i) * 2 - 1; const a = rnd(i + 5000) * PI2; const q = Math.sqrt(1 - y * y); p.push(q * Math.cos(a) * r, y * r, q * Math.sin(a) * r); const b = 0.35 + 0.65 * rnd(i + 900) ** 3; const w = rnd(i + 77); c.push(b * (w > 0.85 ? 0.8 : 1), b * 0.95, b * (w < 0.12 ? 0.75 : 1)); } const g = this.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); this.starMat = this.keep(new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false })); const m = new THREE.Points(g, this.starMat); m.frustumCulled = false; m.renderOrder = -4; this.scene.add(m); this.starry = m; return m; }
  /** Heure de la ville : lumière, ciel, fenêtres. `T` : teintes de jour. */
  clock(h, T) {
    const up = Math.sin(((h - 6) / 12) * Math.PI); const day = ease(span(up, -0.12, 0.3)); const red = ease(span(up, -0.2, 0.05)) * (1 - ease(span(up, 0.12, 0.45))); this.lit.value = (1 - day) * 0.95; this.sun.intensity = mix(0.95, T.power || 2.2, day); this.sun.color.set(T.sun || 0xfff0d2).lerp(C1.set(0xff9a55), red * 0.8).lerp(C1.set(0x9db8ff), (1 - day) * (1 - red)); this.hemi.intensity = mix(1.25, T.dim || 1.9, day); this.hemi.color.set(T.sky || 0xeaf5ff).lerp(C1.set(0x8fa6e6), 1 - day);
    if (this.skyMat) { this.skyMat.uniforms.a.value.set(T.top).lerp(C1.set(0x0c1838), 1 - day); this.skyMat.uniforms.b.value.set(T.low).lerp(C1.set(0x1d2c58), 1 - day).lerp(C1.set(0xffb27a), red * 0.7); if (this.scene.fog) this.scene.fog.color.copy(this.skyMat.uniforms.b.value); } if (this.starMat) this.starMat.opacity = (1 - day) * 0.9; return day;
  }
  /** Un ouvrage qui se monte : `set(t)` montre sa part faite, le plan bleuté du reste et une grue tant qu'il n'est pas fini. */
  rising(make, o = {}) {
    const box = this.group({ ...o, cast: false }); const { g, ends } = parts(make).ordered(o.by); lights(g); this.keep(g); const mesh = new THREE.Mesh(g, this.mat(o.mat)); mesh.castShadow = o.cast !== false; mesh.receiveShadow = true; box.add(mesh); const ghost = new THREE.Mesh(this.keep(g.clone()), this.mat('plan')); box.add(ghost); g.computeBoundingBox(); const b = g.boundingBox; const tall = b.max.y; let crane = null; let last = -1; const st = this;
    const R = { box, mesh, tall, wide: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2, t: 0, set(t, plan = false) {
      t = clamp(t); if (t > 0.999) t = 1; const key = Math.round(t * 400) + (plan ? 1000 : 0); if (key === last) return R; last = key; st.dirty = true; R.t = t; const n = t >= 1 ? ends.length : t <= 0 ? 0 : Math.max(1, Math.floor(t * ends.length)); g.setDrawRange(0, n ? ends[n - 1] : 0); mesh.visible = n > 0; ghost.visible = t < 1 && (plan || t > 0); if (ghost.visible) ghost.geometry.setDrawRange(n ? ends[n - 1] : 0, Infinity); box.visible = mesh.visible || ghost.visible;
      const work = t > 0 && t < 1 && o.crane !== false; if (work && !crane) { crane = st.crane(Math.max(3, tall + 2), Math.max(2.5, R.wide)); crane.position.set(b.min.x - 0.9, 0, b.min.z + 0.4); box.add(crane); } if (crane) { crane.visible = work; crane.userData.at = b.min.y + tall * (n / ends.length); } return R; } };
    R.set(0); return R;
  }
  /** Grue de chantier : sa flèche tourne et son crochet descend. */
  crane(h, arm) {
    const g = new THREE.Group(); const mk = (s) => { const m = new THREE.Mesh(this.geo(s), this.mat()); m.castShadow = true; return m; }; g.add(mk(shape((s) => { s.box(0, 0, 0, 1, 0.25, 1, 0x8b95a5); const n = Math.max(3, Math.round(h / 0.8)); for (let i = 0; i < n; i += 1) { const y = 0.25 + (i * h) / n; for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) s.box(a, y, b, 0.08, h / n, 0.08, 0xffb61b); s.box(0, y, 0, 0.46, 0.06, 0.46, i % 2 ? 0xd83a3a : 0xffb61b); } })));
    const top = new THREE.Group(); top.position.y = h + 0.25; top.add(mk(shape((s) => { s.box(0, 0, 0, 0.6, 0.5, 0.6, 0xf6f8fa).box(0.32, 0.12, 0, 0.05, 0.28, 0.42, 0x5aa9d8).box(arm / 2, 0.55, 0, arm + 0.6, 0.12, 0.14, 0xffb61b).box(-0.9, 0.5, 0, 1.4, 0.14, 0.2, 0xffb61b).box(-1.4, 0.05, 0, 0.5, 0.5, 0.5, 0x33415c); }))); const hook = mk(shape((s) => s.box(0, -0.16, 0, 0.24, 0.18, 0.24, 0xd83a3a))); const rope = mk(shape((s) => s.box(0, -1, 0, 0.04, 1, 0.04, 0x33415c))); hook.position.x = arm * 0.7; rope.position.set(arm * 0.7, 0.55, 0); top.add(hook, rope); g.add(top); g.userData = { crane: true, at: 0 }; const seed = this.runs.length; this.runs.push((dt, now) => { if (!g.visible || !g.parent?.visible) return; const calm = this.ctx.calm; top.rotation.y = calm ? 0.4 : Math.sin(now * 0.00022 + seed) * 0.9 + 0.5; const len = clamp(h - g.userData.at - 0.4 + (calm ? 0 : Math.sin(now * 0.0006 + seed) * 0.4), 0.3, h); rope.scale.y = len; hook.position.y = 0.55 - len; }); return g;
  }
  /** Objet que l'on peut toucher. `at` : fonction qui donne sa place ; `r` : son rayon ; `tag` : icône de sa balise ; `d` : recul conseillé. */
  spot(id, o) { const s = { id, r: 1, on: true, ...o }; this.spots.set(id, s); return s; }
  drop(id) { this.spots.delete(id); }
  tick(dt, now) { for (const f of this.runs) f(dt, now); }
  dispose() { for (const x of this.bin) x.dispose?.(); this.bin.clear(); this.spots.clear(); this.runs = []; this.scene.clear(); }
}
const D = new THREE.Object3D(); const C1 = new THREE.Color();
/** Trajet lissé : `at(u, out)` place, `head(u)` cap. */
export function way(points, y = 0) { const c = new THREE.CatmullRomCurve3(points.map((p) => new V3(p[0], p.length > 2 ? p[1] : y, p.length > 2 ? p[2] : p[1])), false, 'catmullrom', 0.12); const T = new V3(); return { c, len: c.getLength(), at: (u, o = new V3()) => c.getPointAt(clamp(u), o), head: (u) => { c.getTangentAt(clamp(u, 0.001, 0.999), T); return Math.atan2(-T.z, T.x); }, slope: (u) => { c.getTangentAt(clamp(u, 0.001, 0.999), T); return Math.asin(clamp(T.y, -1, 1)); } }; }
export const drive = (m, w, u) => { w.at(u, m.position); m.rotation.y = w.head(u); };
/** Bouffées : fumée, vapeur ou poussière lunaire. `born(i)` place une bouffée, elle monte ou retombe selon `fall`. */
export function puffs(st, { n = 40, hue = 0xffffff, opacity = 0.75, size = 1, life = 4, soft = true } = {}) {
  if (st.ctx.low) n = Math.round(n * 0.5); const mat = st.keep(new THREE.MeshLambertMaterial({ color: hue, transparent: opacity < 1, opacity, depthWrite: opacity >= 0.99 })); const m = new THREE.InstancedMesh(st.keep(new THREE.SphereGeometry(1, soft ? 9 : 5, soft ? 7 : 4)), mat, n); st.keep(m); m.frustumCulled = false; m.castShadow = false; st.scene.add(m); const l = Array.from({ length: n }, () => ({ t: 9, life: 1, p: new V3(), v: new V3(), s: 1 })); let next = 0; m.visible = false;
  return { m, emit(p, v, s = 1, lf = life) { const q = l[next]; next = (next + 1) % n; q.t = 0; q.life = lf; q.p.copy(p); q.v.copy(v); q.s = s * size; m.visible = true; }, tick(dt, fall = 0, drag = 0.6) { if (!m.visible) return; let any = false; l.forEach((q, i) => { q.t += dt; const k = q.t / q.life; if (k >= 1) D.scale.setScalar(0.0001); else { any = true; q.v.y -= fall * dt; q.v.multiplyScalar(Math.exp(-drag * dt)); q.p.addScaledVector(q.v, dt); D.scale.setScalar(Math.max(0.0001, q.s * (fall ? 1 - k : 0.4 + k * 1.6) * Math.min(1, (1 - k) * 2.5))); } D.position.copy(q.p); D.rotation.set(0, 0, 0); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.instanceMatrix.needsUpdate = true; m.visible = any; } };
}
