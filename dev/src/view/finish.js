// La finition de la ville : ombres de nuages, herbe et roche au sol, feuillages au vent, eau qui connaît ses rives,
// et immeubles qui s'effacent devant le bâtiment choisi. Tout se règle par quelques valeurs partagées ; en Fluide, rien de coûteux n'est calculé.
import * as THREE from 'three';

const NOISE = 'float fh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float fn(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(fh(i), fh(i + vec2(1, 0)), f.x), mix(fh(i + vec2(0, 1)), fh(i + vec2(1, 1)), f.x), f.y); }';
/** `rich` : 1 en Belle. `cloud` : force des ombres de nuages. `hole` : x, y, rayon à l'écran et recul du bâtiment choisi. `keep` : son emprise au sol. */
export const createFinish = () => ({ now: { value: 0 }, rich: { value: 1 }, cloud: { value: 1 }, hole: { value: new THREE.Vector4(0, 0, 0, 0) }, keep: { value: new THREE.Vector4() } });

/** Ajoute la finition à une matière. `ground` : le sol ; `leaf` : un feuillage ; `cut` : peut s'effacer devant la sélection. */
export function finish(m, F, { ground = false, leaf = false, cut = false } = {}) {
  const was = m.onBeforeCompile; m.onBeforeCompile = (o, r) => {
    was.call(m, o, r); Object.assign(o.uniforms, { fNow: F.now, fRich: F.rich, fCloud: F.cloud, fHole: F.hole, fKeep: F.keep });
    o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 fW; varying float fUp; uniform float fNow; uniform float fRich;')
      .replace('#include <project_vertex>', `vec4 fQ = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nfQ = instanceMatrix * fQ;\n#endif\nfW = (modelMatrix * fQ).xyz; fUp = position.y;\n${leaf ? '#ifdef USE_INSTANCING\ntransformed.x += sin(fNow * 1.3 + fW.x * 0.35 + fW.z * 0.22) * max(0., position.y) * 0.022 * fRich; transformed.z += cos(fNow * 1.05 + fW.z * 0.4) * max(0., position.y) * 0.016 * fRich;\n#endif\n' : ''}#include <project_vertex>`);
    o.fragmentShader = o.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 fW; varying float fUp; uniform float fNow; uniform float fRich; uniform float fCloud; uniform vec4 fHole; uniform vec4 fKeep; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${cut ? 'if (fHole.z > 0. && 1. / gl_FragCoord.w < fHole.w && fUp > 0.25 && !(fW.x > fKeep.x && fW.x < fKeep.z && fW.z > fKeep.y && fW.z < fKeep.w)) { float fd = length(gl_FragCoord.xy - fHole.xy) / fHole.z; if (fd < 1. && (mod(floor(gl_FragCoord.x), 2.) + mod(floor(gl_FragCoord.y), 2.) > 0.5 || fd < 0.45 && mod(floor(gl_FragCoord.x * .5) + floor(gl_FragCoord.y * .5), 2.) > 0.5)) discard; }' : ''}
      ${ground ? `float fGreen = smoothstep(0.02, 0.12, diffuseColor.g - max(diffuseColor.r * 0.92, diffuseColor.b)); vec3 fN = normalize(cross(dFdx(fW), dFdy(fW))); float fSteep = 1. - abs(fN.y); float fA = fn(fW.xz * 0.23); float fB = fn(fW.xz * 0.9 + 7.);
      diffuseColor.rgb *= 1.05 + (fA - 0.5) * 0.2 + (fB - 0.5) * 0.1 * fRich; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.13, 1.05, 0.78), smoothstep(0.55, 0.8, fn(fW.xz * 0.11 + 31.)) * 0.6 * fGreen);
      if (fRich > 0.5) { float fT = fn(fW.xz * 5.5); diffuseColor.rgb *= 1. - smoothstep(0.66, 0.74, fT) * 0.13 * fGreen; float fL = fh(floor(fW.xz * 3.2)); vec2 fP = fract(fW.xz * 3.2) - 0.5; float fF = step(0.965, fL) * step(length(fP - (vec2(fh(floor(fW.xz * 3.2) + 3.), fh(floor(fW.xz * 3.2) + 9.)) - 0.5) * 0.6), 0.15) * fGreen * smoothstep(0.42, 0.62, fA); diffuseColor.rgb = mix(diffuseColor.rgb, fract(fL * 91.) > 0.6 ? vec3(1., 0.8, 0.25) : fract(fL * 91.) > 0.3 ? vec3(1., 0.95, 0.9) : vec3(0.75, 0.45, 0.85), fF * 0.85); }
      if (fSteep > 0.18) { float fS = floor(fW.y * 1.6 + fn(fW.xz * 0.35) * 1.8); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (mod(fS, 2.) > 0.5 ? vec3(0.84, 0.79, 0.76) : vec3(1.06, 1.02, 0.96)), smoothstep(0.18, 0.42, fSteep) * 0.85); }` : 'diffuseColor.rgb *= mix(0.9, 1.02, smoothstep(0., 0.75, fUp));'}
      if (fCloud > 0.01) diffuseColor.rgb *= 1. - fCloud * 0.2 * smoothstep(0.52, 0.72, fn(fW.xz * 0.028 + vec2(fNow * 0.022, fNow * 0.009)) * 0.65 + fn(fW.xz * 0.075 + vec2(fNow * 0.03, 0.)) * 0.35);`);
  }; m.customProgramCacheKey = () => `fin${ground ? 'g' : ''}${leaf ? 'l' : ''}${cut ? 'c' : ''}`; return m;
}

/** L'eau de la carte. `shore` dit, pour chaque case, à combien de cases se trouve la rive : l'eau pâlit au bord et l'écume y respire. */
export function riverMat(fog) {
  return new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, dim: { value: 1 }, rich: { value: 1 }, near: { value: 70 }, far: { value: 150 }, fogc: { value: new THREE.Color(fog) }, shore: { value: null }, box: { value: new THREE.Vector4(0, 0, 1, 1) }, pit: { value: new THREE.Vector3(0, 0, 0) } },
    vertexShader: 'varying vec3 w; varying float d; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; vec4 v = viewMatrix * p; d = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float t; uniform float dim; uniform float rich; uniform vec3 fogc; uniform float near; uniform float far; uniform sampler2D shore; uniform vec4 box; uniform vec3 pit; varying vec3 w; varying float d; ${NOISE}
      void main(){ if (abs(w.x - pit.x) < pit.z && abs(w.z - pit.y) < pit.z) discard; float s = texture2D(shore, clamp((w.xz - box.xy) / box.zw, 0., 1.)).r * 6.; float bend = fn(w.xz * 0.5 + t * 0.06) * 0.6; float k = s + bend - 0.3;
      vec2 q = w.xz * .55; float a = sin(q.x * 1.7 + sin(q.y * 1.1 + t * .7) * 1.6) * sin(q.y * 1.3 - t * .55 + sin(q.x * .9) * 1.4);
      vec3 c = mix(vec3(.13, .74, .72), vec3(.022, .47, .60), smoothstep(0.2, 1.7, k)); c = mix(c, vec3(.008, .25, .47), smoothstep(1.5, 5., k)); c += a * 0.018;
      if (rich > .5) { float n1 = fn(w.xz * 1.15 + vec2(t * .22, -t * .13)); float n2 = fn(w.xz * 1.6 - vec2(t * .17, t * .2)); c += vec3(.55, .8, .75) * smoothstep(.045, .0, abs(n1 - n2)) * .22 * smoothstep(.45, .7, fn(w.xz * .16 - t * .02)); vec2 g = w.xz * 1.9; vec2 gi = floor(g); float gh = fh(gi + floor(t * .8 + fh(gi) * 7.)); float gd = length(fract(g) - .5); c += vec3(1., .97, .85) * step(.955, gh) * smoothstep(.17, .05, gd) * .5; }
      float wave = sin((s * 5.2 + bend * 2.2) - t * 1.15); float foam = smoothstep(.62, .95, wave) * smoothstep(1.25, .25, s) * .75 + smoothstep(.42, .16, s + bend * .25) * .9; c = mix(c, vec3(.86, .98, .96), clamp(foam, 0., 1.) * .8);
      c *= mix(vec3(.55, .7, 1.), vec3(1.), dim) * dim; c = mix(c, fogc, smoothstep(near, far, d)); gl_FragColor = vec4(c, 1.); \n#include <colorspace_fragment>\n }` });
}
/** Distance à la rive, de 0 à 6 cases, dans une petite image. */
export function shoreMap(a, w, wet, old) {
  const D = new Uint8Array(w * w).fill(255); const q = []; for (let i = 0; i < w * w; i += 1) if (!wet(a + (i % w), a + Math.floor(i / w))) { D[i] = 0; q.push(i); }
  for (let j = 0; j < q.length; j += 1) { const i = q[j]; if (D[i] >= 6) continue; const x = i % w; for (const [n, ok] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, i >= w], [i + w, i < w * w - w]]) if (ok && D[n] > D[i] + 1) { D[n] = D[i] + 1; q.push(n); } }
  for (let i = 0; i < D.length; i += 1) D[i] = Math.min(6, D[i]) * 42.5; old?.dispose(); const t = new THREE.DataTexture(D, w, w, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
