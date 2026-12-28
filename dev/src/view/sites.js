// Images des chantiers lointains : la vraie machine à son stade exact, rendue une fois par palier de 5 %, avec un seul moteur graphique partagé.
import * as THREE from 'three';
import { plantShape } from './nations.js';

const W = 640; const H = 360; const HALF = 6; const LAST = 40; const STEP = 20;
/** Dessinateurs par sorte de chantier : (id, phase, part) donne une forme et son cadrage. */
const MAKERS = { pays: (id, step, part) => ({ shape: plantShape(id, step, part, HALF), at: [13.6, 12, 16.2], to: [0, 0.7, 0], sky: 0xeaf5ff }) };
export const addMaker = (kind, f) => { MAKERS[kind] = f; };
export function createSites() {
  let gl = null; let dead = false; const kept = new Map(); const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const engine = () => { if (gl || dead) return gl; try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.setSize(W, H, false); } catch { dead = true; } return gl; };
  function render(kind, id, step, part) {
    const g = engine(); if (!g) return ''; const m = MAKERS[kind](id, step, part); const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(m.sky, m.ground || 0xe0c79a, m.dim || 2)); const sun = new THREE.DirectionalLight(0xfff0d2, m.sun || 2.2); sun.position.set(4, 9, 6); scene.add(sun);
    const cam = new THREE.PerspectiveCamera(30, W / H, 1, 120); cam.position.set(...m.at); cam.lookAt(...m.to); g.setClearColor(m.back ?? 0, m.back == null ? 0 : 1); const geo = m.shape.geometry(); const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; scene.add(mesh); g.render(scene, cam); geo.dispose(); return g.domElement.toDataURL('image/webp', 0.86);
  }
  return function get(kind, id, step, part) {
    if (!MAKERS[kind]) return ''; const p = Math.floor(Math.min(1, Math.max(0, part)) * STEP + 1e-6) / STEP; const k = `${kind}/${id}/${step}/${p}`; if (!kept.has(k)) { kept.set(k, render(kind, id, step, p)); if (kept.size > LAST) kept.delete(kept.keys().next().value); } return kept.get(k);
  };
}
