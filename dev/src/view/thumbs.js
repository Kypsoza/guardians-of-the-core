// Vignettes du catalogue, rendues une seule fois à partir des vrais modèles.
import * as THREE from 'three';
import { parts } from './buildings.js';
import { BUILDINGS } from '../core/data.js';
import { sizeOf } from '../core/world.js';

export function makeThumbs(models) {
  const W = 192; const H = 168; const out = {}; let gl;
  try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { return () => ''; }
  gl.setSize(W, H, false); const cam = new THREE.PerspectiveCamera(26, W / H, 1, 60); cam.position.set(6.6, 7.4, 8.4); cam.lookAt(0, 0.62, 0); const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const type of Object.keys(BUILDINGS).filter((k) => !BUILDINGS[k].partner)) {
    const w = sizeOf(type); const tall = type === 'eolienne' ? 1.75 : type === 'barrage' ? 1.5 : 1; const k = Math.max(tall, w > 3 ? 1.9 : w > 2 ? 1.45 : 1); cam.position.set(6.6 * k, 7.4 * k, 8.4 * k); cam.lookAt(type === 'barrage' ? 2.4 : 0, tall > 1.6 ? 3.2 : 0.62, 0); const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xeaf5ff, 0xe0c79a, 2)); const sun = new THREE.DirectionalLight(0xfff0d2, 2.2); sun.position.set(3, 8, 6); scene.add(sun);
    for (const [name, x, z, o] of parts({ id: 0, type, lvl: 1, act: 1, w })) { const m = new THREE.Mesh(models[name].g, mat); const s = models[name].s; m.scale.setScalar(o.w ? o.w / s[0] : o.h ? o.h / s[1] : o.s || 1); m.position.set(x, /plot|garden/.test(name) ? 0 : 0.11 + (o.y || 0), z); m.rotation.y = o.rot || 0; scene.add(m); }
    if (type === 'eolienne') { const m = new THREE.Mesh(models['p/rotor'].g, mat); m.position.set(0, 6.6, 0.42); m.rotation.z = 0.3; scene.add(m); }
    gl.render(scene, cam); out[type] = gl.domElement.toDataURL('image/png');
  }
  mat.dispose(); gl.dispose(); gl.forceContextLoss(); return (k) => out[k] || '';
}
