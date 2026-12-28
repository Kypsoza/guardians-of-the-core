// Le premier décollage : la fusée du joueur quitte sa halle, monte, se sépare, puis pose son satellite en orbite. Scène originale, faite avec les pièces du jeu.
// Animations réduites : cinq images fixes, une par temps fort. La scène peut être passée à tout moment et revue au musée.
import * as THREE from 'three';
import { Shape } from './geo.js';
import { ROCKET, satellite, grandShape } from './grands.js';

const TIMES = [6, 6.5, 6, 5, 7]; const ease = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** `cues` : sons. `texts` : une légende par temps. `done` : appelé une seule fois, à la fin ou si le joueur passe. */
export function createLaunch({ box, texts, skip, calm, cues = {}, done }) {
  let gl; try { gl = new THREE.WebGLRenderer({ antialias: true }); } catch { done(); return { tick() {}, skip() {} }; }
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(38, 1, 0.5, 400); const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); const junk = []; const mesh = (g) => { const m = new THREE.Mesh(g.geometry(), mat); m.frustumCulled = false; junk.push(m.geometry); return m; };
  const hemi = new THREE.HemisphereLight(0xeaf5ff, 0xc9d8a8, 2); const sun = new THREE.DirectionalLight(0xfff0d2, 2.4); sun.position.set(6, 11, 9); scene.add(hemi, sun);
  const site = mesh(grandShape('e_centre:::3', 3, 1).shape); const more = new Shape().box(0, -0.36, 0, 160, 0.1, 160, 0x8fc06a); for (let i = 0; i < 26; i += 1) { const a = i * 2.4; const r = 13 + (i % 7) * 5; more.ball(Math.cos(a) * r, -0.3, Math.sin(a) * r, 2.4 + (i % 4), i % 2 ? 0x7cb35a : 0x6aa34c, 1.2 + (i % 3) * 0.6, 10); } const land = mesh(more); scene.add(site, land);
  const parts = (from, to) => { const g = new Shape(); ROCKET.slice(from, to).forEach((f) => f(g)); return mesh(g); }; const low = parts(0, 2); const high = parts(2, 6); const ship = new THREE.Group(); ship.add(low, high); scene.add(ship);
  const flame = mesh(new Shape().cyl(0, -2.6, 0, 0.05, 0.46, 2.7, 0xffb347, 16).cyl(0, -1.6, 0, 0.03, 0.26, 1.7, 0xfff3c4, 14)); flame.material = new THREE.MeshBasicMaterial({ vertexColors: true }); flame.visible = false; ship.add(flame);
  const N = 60; const puff = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), new THREE.MeshLambertMaterial({ color: 0xffffff }), N); puff.frustumCulled = false; scene.add(puff); const dummy = new THREE.Object3D(); const clouds = (age) => { for (let i = 0; i < N; i += 1) { const a = i * 2.399; const t = Math.max(0, age - i * 0.035); const r = Math.min(7, t * (1.4 + (i % 5) * 0.35)); dummy.position.set(3.2 + Math.cos(a) * r, 0.3 + Math.min(1.6, t * 0.3) + (i % 3) * 0.25, -1.2 + Math.sin(a) * r); dummy.scale.setScalar(t > 0 ? Math.min(1.5, 0.35 + t * 0.34) * Math.max(0.001, 1 - Math.max(0, age - 7) / 4) : 0.001); dummy.updateMatrix(); puff.setMatrixAt(i, dummy.matrix); } puff.instanceMatrix.needsUpdate = true; };
  const sat = mesh(satellite()); sat.visible = false; scene.add(sat); const globe = mesh(new Shape().ball(0, 0, 0, 30, 0x2f7fc4, 30, 56).add(Array.from({ length: 22 }, (_, i) => i).reduce((g, i) => { const a = i * 2.4; const b = 0.12 + (i % 8) * 0.13; return g.ball(Math.sin(b) * Math.cos(a) * 29.6, Math.cos(b) * 29.6, Math.sin(b) * Math.sin(a) * 29.6, 1.6 + (i % 4) * 0.8, i % 3 ? 0x6fb25a : 0xffffff, 0.8, 10); }, new Shape()))); globe.visible = false; scene.add(globe);
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 420 }, (_, i) => { const x = Math.sin(i * 91.7) * 43758.5; return ((x - Math.floor(x)) - 0.5) * 260; }), 3)); const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false })); stars.visible = false; scene.add(stars); junk.push(starGeo, puff.geometry);
  const day = new THREE.Color(0xbfe4f7); const dusk = new THREE.Color(0x2b5fa8); const night = new THREE.Color(0x0b1430); scene.background = day.clone();
  box.innerHTML = `<div class="launch"></div><div class="fcap low"><h2></h2></div>${skip}`; const holder = box.querySelector('.launch'); holder.append(gl.domElement); const title = box.querySelector('h2'); let shot = -1; let at = 0; let over = false; let size = '';
  const fit = () => { const w = holder.clientWidth || innerWidth; const h = holder.clientHeight || innerHeight; if (size === `${w}x${h}`) return; size = `${w}x${h}`; gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 54 : 38; cam.updateProjectionMatrix(); };
  const eye = (x, y, z, tx, ty, tz) => { cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); };
  /** Place tout pour l'instant `s` (0 à 1) du temps fort `n`. */
  function pose(n, s) {
    const sec = s * TIMES[n]; site.visible = land.visible = n < 4; globe.visible = stars.visible = n >= 3; puff.visible = n === 1 || n === 2; low.visible = true; high.visible = n < 4 || s < 0.3; flame.visible = false; sat.visible = n === 4; low.position.set(0, 0, 0); low.rotation.set(0, 0, 0); ship.visible = true;
    if (n === 0) { const k = ease((sec - 0.6) / 4.6); ship.position.set(-2.4 + k * 5.6, 0.06 + k * 0.3, -2.3 + Math.min(1, k * 2) * 1.1); eye(11 - k * 2, 5.5, 13, 0.2, 2.6, -1); scene.background.copy(day); }
    if (n === 1) { ship.position.set(3.2, 0.36, -1.2); const lit = sec > 5; flame.visible = lit; flame.scale.set(1, lit ? 0.35 : 0.01, 1); clouds(lit ? sec - 5 : 0); if (lit && !calm) ship.position.x += Math.sin(sec * 70) * 0.012; eye(10.5 - s * 2, 1.4 + s, 9.5, 3, 2.8 + s * 0.4, -1.2); scene.background.copy(day); }
    if (n === 2) { const y = 1.05 * sec * sec; ship.position.set(3.2, 0.36 + y, -1.2); flame.visible = true; flame.scale.set(1, 1 + Math.sin(sec * 40) * (calm ? 0 : 0.12), 1); clouds(1.5 + sec); eye(13, 2.4 + y * 0.3, 15, 3.2, 2.8 + y * 0.9, -1.2); scene.background.copy(day).lerp(dusk, ease(s * 1.1)); }
    if (n === 3) { site.visible = land.visible = false; ship.position.set(0, 0, 0); const k = ease((s - 0.25) / 0.6); low.position.y = -k * 7; low.rotation.z = k * 0.5; flame.visible = s < 0.24; flame.scale.set(1, 1, 1); globe.position.set(-6, -36, -16); eye(6.5, 4.4, 10.5, 0, 2.2 - k, 0); scene.background.copy(dusk).lerp(night, ease(s * 1.6)); }
    if (n === 4) { ship.visible = false; globe.position.set(-4, -33, -8); sat.rotation.set(0.25, 0.5 + s * (calm ? 0 : 1.1), 0.1); const k = ease(s * 1.8); sat.scale.setScalar(1.1); eye(3.4 + k, 1.6 + k * 0.6, 6 + k * 1.6, 0, 0.1, 0); scene.background.copy(night); }
  }
  function begin(n) { shot = n; at = 0; title.textContent = texts[n]; if (n === 1 || n === 4) cues.beep?.(); if (n === 2) cues.light?.(); if (n === 4) cues.party?.(); }
  function stop() { if (over) return; over = true; for (const g of junk) g.dispose(); mat.dispose(); gl.dispose(); gl.forceContextLoss?.(); box.hidden = true; box.innerHTML = ''; document.body.classList.remove('film'); done(); }
  document.body.classList.add('film'); box.hidden = false; begin(0);
  return {
    tick(dt) { if (over) return; at += dt; const len = calm ? 3.4 : TIMES[shot]; if (at > len) { if (shot === TIMES.length - 1) { stop(); return; } begin(shot + 1); } fit(); pose(shot, calm ? [0.7, 0.9, 0.62, 0.7, 0.8][shot] : at / TIMES[shot]); gl.render(scene, cam); },
    skip: stop, pose(n, s) { if (n !== shot) begin(n); fit(); pose(n, s); gl.render(scene, cam); },
  };
}
