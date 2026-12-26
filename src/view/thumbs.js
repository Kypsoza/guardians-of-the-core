// Vignettes du catalogue, rendues une seule fois à partir des vrais modèles.
import * as THREE from 'three';
import { parts } from './buildings.js';
import { need } from './late.js';
import { deepOf } from '../core/world.js';
import { BUILDINGS } from '../core/data.js';
import { sizeOf } from '../core/world.js';

const TALL = { eolienne: 8.6, eol_mer: 7.6, geothermie: 6.4, nucleaire: 8.6, e_eiffel: 13, e_atomium: 9.5, e_aiguille: 12, e_soleil: 10 };
/** Les objets à poser (souvenirs, trophées, monuments) attendent qu'on ouvre leur page. */
const groupOf = (k) => k.match(/^[oce]_/)?.[0] || 'base';
export function makeThumbs(models) {
  const out = {}; const done = new Set(); const want = (g) => { if (!done.has(g)) { done.add(g); draw(models, out, g); } }; want('base'); return (k) => { if (!out[k] && BUILDINGS[k]) want(groupOf(k)); return out[k] || ''; };
}
function draw(models, out, group) {
  const W = 192; const H = 168; let gl;
  try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { return; }
  gl.setSize(W, H, false); const cam = new THREE.PerspectiveCamera(26, W / H, 1, 60); const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const type of Object.keys(BUILDINGS).filter((k) => !BUILDINGS[k].partner && groupOf(k) === group)) {
    const w = sizeOf(type); const h = deepOf(type); const d = BUILDINGS[type]; const tall = TALL[type] || 0; const k = Math.max(tall ? tall / 5 : 0, w < 2 ? 0.62 : 0.46 + w * 0.27 + h * 0.06); cam.position.set(6.6 * k, 7.4 * k, 8.4 * k); cam.lookAt(0, tall ? tall * 0.42 : 0.62, 0); const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xeaf5ff, 0xe0c79a, 2)); const sun = new THREE.DirectionalLight(0xfff0d2, 2.2); sun.position.set(3, 8, 6); scene.add(sun);
    for (const [name, x, z, o] of parts({ id: 0, type, lvl: 1, act: 1, w, ...(h !== w ? { h } : {}), ...(d.plots ? { plots: [] } : {}) })) { need(models, name); const m = new THREE.Mesh(models[name].g, mat); const s = models[name].s; m.scale.setScalar(o.w ? o.w / s[0] : o.h ? o.h / s[1] : o.s || 1); m.position.set(x, /plot|garden/.test(name) ? 0 : 0.11 + (o.y || 0), z); m.rotation.y = o.rot || 0; scene.add(m); }
    if (type === 'eolienne') { const m = new THREE.Mesh(models['p/rotor'].g, mat); m.position.set(0, 6.6, 0.42); m.rotation.z = 0.3; scene.add(m); }
    gl.render(scene, cam); out[type] = gl.domElement.toDataURL('image/png');
  }
  mat.dispose(); gl.dispose(); gl.forceContextLoss();
}
