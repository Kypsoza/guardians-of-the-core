// Les lieux : un seul moteur de rendu pour la ville et pour tous les autres décors. Ce module ouvre un lieu, garde sa caméra, reçoit les gestes et libère tout au départ.
// Il ne modifie jamais la partie : la simulation continue pendant la visite, il en montre l'état.
import * as THREE from 'three';
import { hourOf } from '../core/power.js';

const BUILD = { iter: () => import('./places/iter.js'), centre: () => import('./places/centre.js'), orbite: () => import('./places/orbit.js'), lune: () => import('./places/moon.js'), mars: () => import('./places/mars.js'), ocean: () => import('./places/ocean.js'), abysses: () => import('./places/depths.js'), desert: () => import('./places/desert.js'), fusion: () => import('./places/fusion.js'), pays: () => import('./places/abroad.js') };
const SPACE = new Set(['orbite', 'fusion']); const V = () => new THREE.Vector3(); const clamp = (x, a, b) => Math.min(b, Math.max(a, x)); const smooth = (t) => t * t * (3 - 2 * t);
const FADE = { iter: '#dbeefc', centre: '#dbeefc', orbite: '#070d20', lune: '#0b1020', mars: '#f0b58c', ocean: '#cdeaf6', abysses: '#0a3247', desert: '#f6e2b4', fusion: '#070d20', pays: '#dbeefc' };

/** `o` : { gl, host, state(), low(), calm(), ratio(), onTap(spot|null), onChange(), onEnd(id), prefs } */
const UPRIGHT = new THREE.Quaternion();
export function createPlaces(o) {
  const { gl, host } = o; const el = document.createElement('div'); el.id = 'lieu'; el.hidden = true; el.tabIndex = 0; const tags = document.createElement('div'); tags.id = 'lieutags'; const veil = document.createElement('div'); veil.id = 'lieuveil'; host.after(el, veil); el.append(tags);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 2400); const size = { w: 1, h: 1 }; const tex = new Map(); let cur = null; let token = 0; let film = null; let clear = null; const been = new Set();
  const rig = { t: V(), gt: V(), yaw: 0, gyaw: 0, pitch: 0.5, gpitch: 0.5, d: 20, gd: 20, q: new THREE.Quaternion(), gq: new THREE.Quaternion(), ox: 0, oy: 0, gox: 0, goy: 0, vx: 0, vy: 0, follow: '', lim: null, fly: 0 };
  // --- Images des planètes : chargées une fois, réduites en qualité Fluide, rendues au départ pour la ville
  const load = (name) => { const key = `${name}${o.low() ? 1 : 0}`; if (!tex.has(key)) tex.set(key, new Promise((ok, bad) => { const im = new Image(); im.onload = () => { let src = im; if (o.low() && im.width > 1024) { src = document.createElement('canvas'); src.width = 1024; src.height = 512; src.getContext('2d').drawImage(im, 0, 0, 1024, 512); } const t = new THREE.Texture(src); t.colorSpace = name === 'terre2' ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = o.low() ? 1 : 4; t.needsUpdate = true; ok(t); }; im.onerror = () => { tex.delete(key); bad(new Error(name)); }; im.src = `assets/space/${name}.webp`; })); return tex.get(key); };
  const drop = () => { for (const p of tex.values()) p.then((t) => t.dispose(), () => {}); tex.clear(); };
  const breathe = () => new Promise((ok) => setTimeout(ok, 0));
  /** Prépare un lieu sans l'afficher : le film s'en sert pour avoir déjà l'orbite pendant le décollage. */
  async function make(id, alive = () => true) { const [kind, land] = id.split(':'); const mod = await BUILD[kind](); const ctx = { low: o.low(), calm: o.calm(), land, load, breathe, alive, glLimits: gl.capabilities }; const sc = await mod.build(ctx, o.state()); sc.id = id; sc.sync(o.state()); return sc; }
  const trash = (sc) => { sc?.end?.(); sc?.stage.dispose(); };
  // --- Caméra
  function home(sc = cur, now = false) { const h = { q: UPRIGHT, ...sc.home(o.state()) }; if (size.w < size.h * 0.75 && h.tall) Object.assign(h, h.tall); aimAt(h, now); rig.lim = sc.limits; rig.follow = ''; }
  function aimAt(h, now = false) { if (h.t) rig.gt.set(...(h.t.isVector3 ? h.t.toArray() : h.t)); if (h.yaw != null) { const turn = Math.round((rig.yaw - h.yaw) / (Math.PI * 2)) * Math.PI * 2; rig.gyaw = h.yaw + turn; } if (h.pitch != null) rig.gpitch = h.pitch; if (h.d) rig.gd = h.d; if (h.q) rig.gq.copy(h.q); if (now) snap(); }
  const snap = () => { rig.t.copy(rig.gt); rig.yaw = rig.gyaw; rig.pitch = rig.gpitch; rig.d = rig.gd; rig.q.copy(rig.gq); rig.vx = rig.vy = 0; };
  const A = V(); const B = V();
  function put(dt) {
    const L = rig.lim; const s = rig.follow && cur.stage.spots.get(rig.follow); if (rig.follow && !s) rig.follow = ''; if (s) { s.at(rig.gt); if (s.q) s.q(rig.gq); }
    if (!drag.pts.size && Math.abs(rig.vx) + Math.abs(rig.vy) > 0.01) { if (L.space) { rig.gyaw -= rig.vx * dt; rig.gpitch += rig.vy * dt; } else slide(rig.vx * dt, rig.vy * dt); const f = Math.exp(-dt * 4.5); rig.vx *= f; rig.vy *= f; }
    rig.gpitch = clamp(rig.gpitch, L.pitch[0], L.pitch[1]); rig.gd = clamp(rig.gd, s?.near ?? L.d[0], L.d[1]); if (!s && L.reach) { const c = L.mid || [0, 0, 0]; const dx = rig.gt.x - c[0]; const dz = rig.gt.z - c[2]; const l = Math.hypot(dx, dz); if (l > L.reach) { rig.gt.x = c[0] + (dx * L.reach) / l; rig.gt.z = c[2] + (dz * L.reach) / l; } }
    const slow = rig.fly > 0 ? 2.6 : 9; rig.fly = Math.max(0, rig.fly - dt); const k = 1 - Math.exp(-dt * slow); const hold = drag.pts.size && !L.space ? 1 : k; rig.t.lerp(rig.gt, s && rig.fly <= 0 ? 1 - Math.exp(-dt * 14) : hold); rig.yaw += (rig.gyaw - rig.yaw) * (drag.pts.size ? Math.max(k, 0.5) : k); rig.pitch += (rig.gpitch - rig.pitch) * (drag.pts.size ? Math.max(k, 0.5) : k); rig.d *= Math.exp(Math.log(rig.gd / rig.d) * k); rig.q.slerp(rig.gq, s && rig.fly <= 0 ? 1 - Math.exp(-dt * 14) : k); rig.ox += (rig.gox - rig.ox) * k; rig.oy += (rig.goy - rig.oy) * k;
    const h = Math.cos(rig.pitch) * rig.d; A.set(Math.sin(rig.yaw) * h, Math.sin(rig.pitch) * rig.d, Math.cos(rig.yaw) * h).applyQuaternion(rig.q).add(rig.t); if (cur.floor) A.y = Math.max(A.y, cur.floor(A.x, A.z) + 0.5); if (cur.keep) cur.keep(A);
    camera.up.set(0, 1, 0).applyQuaternion(rig.q); camera.position.copy(A); camera.lookAt(rig.t); lens(L.fov);
  }
  function lens(fov = 36) { camera.fov = size.w < size.h ? fov * 1.22 : fov; camera.aspect = size.w / size.h; const d = camera.position.distanceTo(rig.t); camera.near = Math.max(0.05, Math.min(1, d * 0.03)); camera.far = 2400; camera.setViewOffset(size.w, size.h, rig.ox, rig.oy, size.w, size.h); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
  const scale = () => (2 * rig.d * Math.tan((camera.fov * Math.PI) / 360)) / size.h;
  function slide(px, py) { const k = scale(); const c = Math.cos(rig.gyaw); const s = Math.sin(rig.gyaw); const f = 1 / Math.max(0.35, Math.sin(rig.pitch)); rig.gt.x -= c * px * k + s * py * k * f; rig.gt.z -= -s * px * k + c * py * k * f; }
  // --- Gestes : au sol, un doigt déplace, deux doigts tournent et zooment ; dans l'espace, un doigt tourne autour
  const drag = { pts: new Map(), moved: 0, t: 0, alt: false }; el.style.touchAction = 'none'; const two = () => { const [a, b] = [...drag.pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  el.addEventListener('pointerdown', (e) => { if (!cur || film || e.target.closest('.ptag')) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } drag.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); rig.vx = rig.vy = 0; rig.fly = 0; if (drag.pts.size === 1) { drag.moved = 0; drag.multi = false; drag.alt = e.button === 2 || e.button === 1 || e.shiftKey; } else { drag.multi = true; drag.two = two(); } });
  el.addEventListener('pointermove', (e) => {
    const p = drag.pts.get(e.pointerId); if (!p || !cur) return; const dx = e.clientX - p.x; const dy = e.clientY - p.y; drag.moved += Math.hypot(dx, dy); p.x = e.clientX; p.y = e.clientY; if (drag.moved < 7) return; const space = rig.lim.space;
    if (drag.pts.size >= 2) { const s = two(); const q = drag.two; let turn = s.a - q.a; if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2; rig.gd = rig.gd * (q.d / Math.max(20, s.d)); rig.gyaw += turn; if (space) rig.gpitch += (s.y - q.y) * 0.004; else { unfollow(); slide(s.x - q.x, s.y - q.y); } drag.two = s; return; }
    const now = performance.now(); const dt = Math.max(8, now - drag.t) / 1000; drag.t = now;
    if (space || drag.alt || rig.follow) { rig.gyaw -= dx * 0.0062; rig.gpitch += dy * 0.0055; if (space) { rig.vx = rig.vx * 0.6 + ((dx * 0.0062) / dt) * 0.4; rig.vy = rig.vy * 0.6 + ((dy * 0.0055) / dt) * 0.4; } if (rig.follow && !space && drag.moved > 60 && !drag.alt) unfollow(); return; }
    slide(dx, dy); rig.vx = rig.vx * 0.6 + (dx / dt) * 0.4; rig.vy = rig.vy * 0.6 + (dy / dt) * 0.4;
  });
  const up = (e) => { if (!drag.pts.delete(e.pointerId)) return; if (drag.pts.size) { drag.two = null; drag.t = 0; if (drag.pts.size >= 2) drag.two = two(); return; } if (performance.now() - drag.t > 90) rig.vx = rig.vy = 0; if (drag.moved < 8 && !drag.multi && e.type === 'pointerup') { rig.vx = rig.vy = 0; const b = el.getBoundingClientRect(); o.onTap(pick(e.clientX - b.left, e.clientY - b.top)); } o.onChange?.(); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', (e) => e.preventDefault()); el.addEventListener('touchend', (e) => { if (e.cancelable && !e.target.closest('.ptag')) e.preventDefault(); }, { passive: false }); el.addEventListener('wheel', (e) => { e.preventDefault(); if (!cur || film) return; rig.gd *= Math.exp(e.deltaY * 0.0011); }, { passive: false });
  tags.addEventListener('click', (e) => { const b = e.target.closest('.ptag'); const s = b && cur?.stage.spots.get(b.dataset.id); if (s) o.onTap(s); });
  function unfollow() { if (rig.follow) { rig.follow = ''; o.onChange?.(); } }
  // --- Choisir un objet : le plus proche du doigt, avec une cible d'au moins 22 px
  const shown = (s) => { s.at(A); if (cur.hidden?.(A, camera.position)) return null; B.copy(A).applyMatrix4(camera.matrixWorldInverse); const z = -B.z; if (z < camera.near) return null; A.project(camera); return { x: (A.x * 0.5 + 0.5) * size.w, y: (0.5 - A.y * 0.5) * size.h, z, r: ((s.r || 1) / z) * (size.h / (2 * Math.tan((camera.fov * Math.PI) / 360))) }; };
  function pick(px, py) { let best = null; let q = 1e9; for (const s of cur.stage.spots.values()) { if (!s.on) continue; const p = shown(s); if (!p) continue; const d = Math.hypot(p.x - px, p.y - py); const r = Math.max(24, Math.min(p.r, size.h * 0.4)); if (d > r) continue; const k = d / r + p.z * 0.002 + (s.big ? 1 : 0); if (k < q) { q = k; best = s; } } return best; }
  /** Balises : petites, regroupées, jamais sur un objet caché derrière la planète. */
  const bubble = new Map(); let tagClock = 0;
  function beacons(dt) {
    const l = []; for (const s of cur.stage.spots.values()) { if (!s.tag || !s.on || film) continue; const p = shown(s); if (!p || p.x < -20 || p.y < -20 || p.x > size.w + 20 || p.y > size.h + 20) continue; if (s.far && rig.d > s.far) continue; l.push({ s, p, y: p.y - Math.min(p.r, size.h * 0.2) - 10 }); } l.sort((a, b) => (b.s.call ? 1 : 0) - (a.s.call ? 1 : 0) || (b.s.id === o.selected?.() ? 1 : 0) - (a.s.id === o.selected?.() ? 1 : 0) || a.p.z - b.p.z);
    const live = new Set(); const used = []; for (const q of l) { if (used.some((u) => Math.abs(u.p.x - q.p.x) < 40 && Math.abs(u.y - q.y) < 40)) continue; used.push(q); live.add(q.s.id); let b = bubble.get(q.s.id); if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'ptag'; b.dataset.id = q.s.id; tags.append(b); bubble.set(q.s.id, b); } const html = o.tag(q.s); if (b._h !== html) { b._h = html; b.innerHTML = html; b.setAttribute('aria-label', o.name(q.s)); } b.classList.toggle('call', !!q.s.call); b.classList.toggle('on', q.s.id === o.selected?.()); b.style.transform = `translate(${Math.round(q.p.x)}px,${Math.round(q.y)}px)`; }
    for (const [id, b] of bubble) if (!live.has(id)) { b.remove(); bubble.delete(id); }
  }
  // --- Aller et revenir
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); const cover = async (id, on, ms) => { veil.style.background = FADE[id.split(':')[0]] || '#dbeefc'; veil.style.transitionDuration = `${ms}ms`; veil.classList.toggle('on', on); await wait(ms); };
  const pose = () => ({ t: rig.t.toArray(), yaw: rig.gyaw, pitch: rig.gpitch, d: rig.gd, q: rig.gq.toArray() });
  const keep = () => { if (cur && !film) o.remember?.(cur.id, pose()); };
  /** `then` : { spot, saved, ready } — un objet à montrer, une vue à reprendre ou un lieu déjà préparé. */
  async function open(id, { spot = '', saved = null, ready = null, show = null } = {}) {
    const my = ++token; const calm = o.calm(); const ms = calm ? 160 : been.has(id) ? 260 : 480; keep(); el.classList.add('busy'); await cover(id, true, ms); if (my !== token) { trash(ready); return false; }
    let sc = ready; try { sc ||= await make(id, () => my === token); } catch (e) { if (my === token) { await cover(id, false, 200); el.classList.remove('busy'); o.onFail?.(id, e); } return false; } if (my !== token) { trash(sc); return false; }
    leave(false); enter(sc); home(sc, true); const s = spot && sc.stage.spots.get(spot); if (s) go(s, true); else if (saved && saved.d > 0) { rig.gt.fromArray(saved.t); rig.gyaw = saved.yaw; rig.gpitch = saved.pitch; rig.gd = saved.d; if (saved.q) rig.gq.fromArray(saved.q); snap(); }
    if (show) setFilm(show()); else if (!calm && !saved) { rig.d = rig.gd * (been.has(id) ? 1.25 : 1.9); rig.pitch = Math.min(rig.lim.pitch[1], rig.gpitch + (been.has(id) ? 0.05 : 0.22)); rig.yaw = rig.gyaw - (been.has(id) ? 0.1 : 0.5); rig.fly = been.has(id) ? 0.9 : 1.7; } been.add(id); frame(0.016, performance.now(), false); await cover(id, false, ms); el.classList.remove('busy'); return true;
  }
  function enter(sc) { cur = sc; el.hidden = false; document.body.classList.add('away'); clear = [gl.getClearColor(new THREE.Color()).getHex(), gl.shadowMap.enabled]; gl.setClearColor(sc.stage.scene.background?.isColor ? sc.stage.scene.background : sc.back ?? 0x070d20); resize(); gl.shadowMap.needsUpdate = true; o.onChange?.(); }
  function leave(end = true) { if (!cur) return; trash(cur); cur = null; for (const b of bubble.values()) b.remove(); bubble.clear(); drag.pts.clear(); rig.follow = ''; if (clear) gl.setClearColor(clear[0]); gl.renderLists?.dispose?.(); if (end) { el.hidden = true; document.body.classList.remove('away'); drop(); gl.shadowMap.needsUpdate = true; } }
  async function close({ quick = false } = {}) { if (!cur) return; const my = ++token; const id = cur.id; keep(); if (!quick) { await cover(id, true, o.calm() ? 140 : 300); if (my !== token) return; } leave(true); o.onEnd?.(id); if (quick) { veil.classList.remove('on'); return; } await cover(id, false, o.calm() ? 140 : 340); }
  function go(s, now = false, follow = !!s.moves) { s.at(rig.gt); if (s.q) s.q(rig.gq); else rig.gq.identity(); if (s.d) rig.gd = s.d; if (s.yaw != null) aimAt({ yaw: s.yaw }); if (s.pitch != null) rig.gpitch = s.pitch; rig.follow = follow ? s.id : ''; rig.fly = now ? 0 : 0.9; rig.vx = rig.vy = 0; if (now) snap(); o.onChange?.(); }
  function setFilm(f) { film = f; el.classList.toggle('film', !!f); }
  function resize() { size.w = Math.max(1, host.clientWidth); size.h = Math.max(1, host.clientHeight); } new ResizeObserver(resize).observe(host);
  // --- Image. Les ombres se recalculent moins souvent en qualité Fluide.
  let n = 0; let syncAt = 0; const stat = { ms: [], calls: 0, tris: 0 };
  function frame(dt, now, live) {
    if (!cur) return; const S = o.state(); syncAt -= dt; if (syncAt <= 0) { syncAt = 0.25; cur.sync(S); } cur.tick(dt, now, S, live, hourOf(S)); cur.stage.tick(dt, now); if (film) film.tick(dt, now); if (!cur) return; if (!film?.camera) put(dt); else lens(film.fov || 40); cur.after?.(camera, rig);
    if (cur.stage.sun?.castShadow) { n += 1; if (cur.stage.dirty || n % (o.low() ? 6 : 2) === 0) { gl.shadowMap.needsUpdate = true; cur.stage.dirty = false; } } if (cur.stage.sky) cur.stage.sky.position.copy(camera.position); if (cur.stage.starry) cur.stage.starry.position.copy(camera.position);
    gl.render(cur.stage.scene, camera); stat.calls = gl.info.render.calls; stat.tris = gl.info.render.triangles; tagClock -= dt; beacons(dt);
  }
  const api = { open, close, make, trash, frame, home: () => { if (!cur) return; home(); rig.fly = 0.9; o.onChange?.(); }, go: (id, follow) => { const s = cur?.stage.spots.get(id); if (s) go(s, false, follow ?? !!s.moves); return !!s; }, unfollow, turn: (k) => { rig.gyaw += (k * Math.PI) / 4; }, zoom: (f) => { rig.gd *= f; }, pan: (x, y) => { if (rig.lim?.space) { rig.gyaw += x * 0.2; rig.gpitch -= y * 0.12; } else { unfollow(); slide(-x * 60, -y * 60); } }, inset: (x, y) => { rig.gox = x / 2; rig.goy = y / 2; }, spot: (id) => cur?.stage.spots.get(id) || null, spots: () => (cur ? [...cur.stage.spots.values()] : []),
    get id() { return cur?.id || ''; }, get scene() { return cur; }, get busy() { return el.classList.contains('busy'); }, get following() { return rig.follow; }, get film() { return film; }, setFilm, slide: (x, y) => api.pan(x, y), swap(sc) { keep(); leave(false); enter(sc); home(sc, true); }, camera, rig, snap, pose, stat, cover, resize, el, cancel: () => { token += 1; }, load, forget: () => been.clear(), shown: (id) => { const s = cur?.stage.spots.get(id); return s ? shown(s) : null; } }; return api;
}
export { SPACE, smooth };
