// Terre, Lune et Mars vues de l'espace : vrai jour, vraie nuit, lumières des villes côté nuit, nuages à part et liseré d'air.
import * as THREE from 'three';
import { V3 } from './kit.js';

const RAD = Math.PI / 180;
/** Point du globe, dans le même repère que les images (longitude 0 au milieu). */
export const onGlobe = (lon, lat, r, o = new V3()) => { const a = (lon + 180) * RAD; const b = (90 - lat) * RAD; return o.set(-r * Math.cos(a) * Math.sin(b), r * Math.cos(b), r * Math.sin(a) * Math.sin(b)); };
const VERT = 'varying vec2 u; varying vec3 n; varying vec3 w; void main(){ u = uv; n = normalize(mat3(modelMatrix) * normal); vec4 q = modelMatrix * vec4(position, 1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }';
const HEAD = 'varying vec2 u; varying vec3 n; varying vec3 w; uniform vec3 sun; ';
const mesh = (st, r, m, seg) => { const o = new THREE.Mesh(st.keep(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.6))), st.keep(m)); return o; };

/** `sun` : direction partagée, un vecteur que le lieu peut déplacer. */
export function earth(st, r, sun, tex, tex2) {
  const g = new THREE.Group(); const seg = st.ctx.low ? 48 : 80; const U = { sun: { value: sun }, a: { value: tex }, b: { value: tex2 }, drift: { value: 0 } };
  const ball = mesh(st, r, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: `${HEAD} uniform sampler2D a; uniform sampler2D b; uniform float drift;
    void main(){ vec3 N = normalize(n); vec3 E = normalize(cameraPosition - w); vec3 base = texture2D(a, u).rgb; vec3 k = texture2D(b, u).rgb; float s = dot(N, sun); float day = smoothstep(-0.10, 0.32, s);
    float shade = texture2D(b, u + vec2(drift + 0.004, 0.003)).g; vec3 c = base * mix(vec3(0.028, 0.045, 0.10), vec3(1.18, 1.14, 1.06) * (1.0 - shade * 0.35), day);
    float warm = exp(-pow((s - 0.02) / 0.13, 2.0)); c += base * vec3(0.55, 0.20, 0.05) * warm * 0.7; float glint = pow(max(dot(reflect(-sun, N), E), 0.0), 42.0); c += vec3(1.0, 0.92, 0.72) * glint * k.b * 0.55 * day;
    float dark = 1.0 - smoothstep(-0.14, 0.08, s); c += vec3(1.0, 0.66, 0.27) * pow(k.r, 1.25) * dark * 1.9; float rim = pow(1.0 - max(dot(N, E), 0.0), 2.6); c = mix(c, vec3(0.42, 0.72, 1.0), rim * 0.75 * smoothstep(-0.25, 0.35, s)); gl_FragColor = vec4(c, 1.0); #include <colorspace_fragment>
    }`.replace('#include', '\n#include') }), seg);
  const clouds = mesh(st, r * 1.012, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: VERT, fragmentShader: `${HEAD} uniform sampler2D b; uniform float drift; void main(){ float s = dot(normalize(n), sun); float day = smoothstep(-0.12, 0.3, s); float k = texture2D(b, u + vec2(drift, 0.0)).g; vec3 c = mix(vec3(0.05, 0.07, 0.14), vec3(1.0), day) + vec3(0.5, 0.18, 0.02) * exp(-pow((s - 0.02) / 0.14, 2.0)); gl_FragColor = vec4(c, k * 0.94); \n#include <colorspace_fragment>\n }` }), seg);
  const air = mesh(st, r * 1.06, new THREE.ShaderMaterial({ uniforms: { sun: U.sun, r: { value: r } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VERT, fragmentShader: `${HEAD} uniform float r; void main(){ vec3 N = normalize(n); vec3 E = normalize(cameraPosition - w); float k = pow(clamp(-dot(N, E) * 2.7, 0.0, 1.0), 2.4); float s = smoothstep(-0.35, 0.45, dot(N, sun)); gl_FragColor = vec4(mix(vec3(1.0, 0.45, 0.2), vec3(0.30, 0.62, 1.0), smoothstep(0.1, 0.5, s)) * s * k * 0.95, 1.0); }` }), seg);
  clouds.renderOrder = 1; air.renderOrder = 2; g.add(ball, clouds, air); g.userData = { drift: U.drift, ball, clouds, air }; return g;
}
export function rock(st, r, sun, tex, { air = null, night = 0.05 } = {}) {
  const g = new THREE.Group(); g.add(mesh(st, r, new THREE.ShaderMaterial({ uniforms: { sun: { value: sun }, a: { value: tex }, night: { value: night } }, vertexShader: VERT, fragmentShader: `${HEAD} uniform sampler2D a; uniform float night; void main(){ float s = dot(normalize(n), sun); gl_FragColor = vec4(texture2D(a, u).rgb * (smoothstep(-0.06, 0.55, s) * 1.12 + night), 1.0); \n#include <colorspace_fragment>\n }` }), st.ctx.low ? 40 : 64));
  if (air) g.add(mesh(st, r * 1.05, new THREE.ShaderMaterial({ uniforms: { sun: { value: sun }, hue: { value: new THREE.Color(air) } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VERT, fragmentShader: `${HEAD} uniform vec3 hue; void main(){ float k = pow(clamp(-dot(normalize(n), normalize(cameraPosition - w)) * 2.7, 0.0, 1.0), 2.4); gl_FragColor = vec4(hue * k * smoothstep(-0.3, 0.5, dot(normalize(n), sun)) * 0.8, 1.0); }` }), 40)); return g;
}
/** Le Soleil : un disque et son halo, dessinés par calcul. */
export function sunDisc(st, sun, r = 700, size = 90) { const m = st.keep(new THREE.SpriteMaterial({ map: glare(st), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); const s = new THREE.Sprite(m); s.scale.setScalar(size); s.position.copy(sun).multiplyScalar(r); st.scene.add(s); return s; }
export function glare(st, hue = '255,240,205') { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.13, 'rgba(255,253,240,1)'); g.addColorStop(0.2, `rgba(${hue},.55)`); g.addColorStop(0.45, `rgba(${hue},.14)`); g.addColorStop(1, `rgba(${hue},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return st.keep(t); }
