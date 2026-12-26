// Modèles fabriqués au moment où la ville en a besoin, puis gardés.
import * as THREE from 'three';
import { lights } from './geo.js';
import { LATE } from './buildings.js';

export function need(models, name) {
  if (models[name] || !LATE[name]) return models[name]; const g = lights(LATE[name]().geometry()); g.computeBoundingBox(); const s = new THREE.Vector3(); g.boundingBox.getSize(s); models[name] = { g, s: [s.x, s.y, s.z] }; return models[name];
}
