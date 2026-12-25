// Petites formes colorées assemblées par code, dans le même format que le paquet de modèles
// (position, normale, couleur) : maisons provençales, chantier, routes et décor.
import * as THREE from 'three';

const col = new THREE.Color();
export const rgb = (hex) => { col.set(hex); return [col.r, col.g, col.b]; }; // converti en linéaire

export class Shape {
  constructor() { this.p = []; this.n = []; this.c = []; }

  tri(a, b, c, hex) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; const k = rgb(hex);
    for (const q of [a, b, c]) { this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(...k); }
    return this;
  }

  quad(a, b, c, d, hex) { return this.tri(a, b, c, hex).tri(a, c, d, hex); }

  /** Boîte posée sur y, centrée en x/z, arêtes chanfreinées de `e`. */
  box(x, y, z, w, h, d, hex, e = 0) {
    const X = w / 2; const Z = d / 2; const y1 = y + h; const q = (sx, yy, sz, ix, iz) => [x + sx * (X - ix), yy, z + sz * (Z - iz)];
    const S = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    for (let i = 0; i < 4; i += 1) {
      const [ax, az] = S[i]; const [bx, bz] = S[(i + 1) % 4]; const onX = ax === bx; const f = (s, t, yy) => (onX ? q(s, yy, t, 0, e) : q(s, yy, t, e, 0));
      this.quad(f(ax, az, y), f(bx, bz, y), f(bx, bz, y1 - e), f(ax, az, y1 - e), hex);
      if (e) {
        this.quad(f(ax, az, y1 - e), f(bx, bz, y1 - e), q(bx, y1, bz, e, e), q(ax, y1, az, e, e), hex);
        const g = (yy) => (onX ? q(bx, yy, bz, 0, e) : q(bx, yy, bz, e, 0)); const g2 = (yy) => (onX ? q(bx, yy, bz, e, 0) : q(bx, yy, bz, 0, e));
        this.quad(g(y), g2(y), g2(y1 - e), g(y1 - e), hex); this.tri(g(y1 - e), g2(y1 - e), q(bx, y1, bz, e, e), hex);
      }
    }
    return this.quad(q(1, y1, 1, e, e), q(1, y1, -1, e, e), q(-1, y1, -1, e, e), q(-1, y1, 1, e, e), hex);
  }

  /** Toit à deux pans, faîtage le long de x, débord `o`. */
  gable(x, y, z, w, d, h, hex, o = 0.12, wall = hex) {
    const X = w / 2 + o; const Z = d / 2 + o; const t = 0.09; const y0 = y - 0.04;
    for (const s of [1, -1]) {
      const a = [x - X, y0, z + s * Z]; const b = [x + X, y0, z + s * Z]; const c = [x + X, y + h, z]; const e = [x - X, y + h, z]; const up = (v) => [v[0], v[1] + t, v[2]];
      if (s > 0) { this.quad(up(a), up(b), up(c), up(e), hex); this.quad(a, b, up(b), up(a), hex); } else { this.quad(up(b), up(a), up(e), up(c), hex); this.quad(b, a, up(a), up(b), hex); }
      this.quad(...(s > 0 ? [b, c, up(c), up(b)] : [c, b, up(b), up(c)]), hex); this.quad(...(s > 0 ? [e, a, up(a), up(e)] : [a, e, up(e), up(a)]), hex);
    }
    this.tri([x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y + h, z], wall);
    return this.tri([x - w / 2, y, z - d / 2], [x - w / 2, y, z + d / 2], [x - w / 2, y + h, z], wall);
  }

  /** Toit à quatre pans. */
  hip(x, y, z, w, d, h, hex, o = 0.14) {
    const X = w / 2 + o; const Z = d / 2 + o; const r = Math.max(0, X - Z); const t = 0.08; const A = [x - X, y + t, z + Z]; const B = [x + X, y + t, z + Z]; const C = [x + X, y + t, z - Z]; const D = [x - X, y + t, z - Z]; const E = [x - r, y + h, z]; const F = [x + r, y + h, z];
    this.box(x, y - 0.03, z, X * 2, t + 0.03, Z * 2, hex);
    return this.quad(A, B, F, E, hex).tri(B, C, F, hex).quad(C, D, E, F, hex).tri(D, A, E, hex);
  }

  /** Cylindre ou cône tronqué vertical, normales lissées. */
  cyl(x, y, z, r0, r1, h, hex, seg = 12, cap = true) {
    const k = rgb(hex); const s = (r0 - r1) / (h || 1); const l = Math.hypot(1, s);
    const v = (a, r, yy) => { this.p.push(x + Math.cos(a) * r, yy, z + Math.sin(a) * r); this.n.push(Math.cos(a) / l, s / l, Math.sin(a) / l); this.c.push(...k); };
    for (let i = 0; i < seg; i += 1) {
      const a = (i / seg) * Math.PI * 2; const b = ((i + 1) / seg) * Math.PI * 2;
      v(b, r0, y); v(a, r0, y); v(a, r1, y + h); v(b, r0, y); v(a, r1, y + h); v(b, r1, y + h);
      if (cap && r1 > 0) this.tri([x + Math.cos(b) * r1, y + h, z + Math.sin(b) * r1], [x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1], [x, y + h, z], hex);
    }
    return this;
  }

  /** Boule aplatie (feuillages, buissons). */
  ball(x, y, z, r, hex, ry = r, seg = 9) {
    const g = new THREE.SphereGeometry(1, seg, Math.max(5, seg - 3)).toNonIndexed(); const k = rgb(hex);
    for (let i = 0; i < g.attributes.position.count; i += 1) { const a = g.attributes.position; const b = g.attributes.normal; this.p.push(x + a.getX(i) * r, y + a.getY(i) * ry, z + a.getZ(i) * r); this.n.push(b.getX(i), b.getY(i), b.getZ(i)); this.c.push(...k); }
    return this;
  }

  /** Bandeau en arc de cercle (enceinte, dalle, murets). */
  ring(y, r0, r1, h, hex, seg = 40, from = 0, to = Math.PI * 2) {
    const P = (a, r, yy) => [Math.cos(a) * r, yy, Math.sin(a) * r];
    for (let i = 0; i < seg; i += 1) {
      const a = from + ((to - from) * i) / seg; const b = from + ((to - from) * (i + 1)) / seg;
      this.quad(P(a, r0, y + h), P(b, r0, y + h), P(b, r1, y + h), P(a, r1, y + h), hex); this.quad(P(b, r1, y), P(a, r1, y), P(a, r1, y + h), P(b, r1, y + h), hex); this.quad(P(a, r0, y), P(b, r0, y), P(b, r0, y + h), P(a, r0, y + h), hex);
    }
    return this;
  }

  /** Tore couché (enceinte à vide, plasma), entre deux angles. */
  torus(y, R, r, hex, seg = 40, tube = 10, from = 0, to = Math.PI * 2, sy = 1) {
    const k = rgb(hex); const P = (a, b) => { const c = Math.cos(b); return [Math.cos(a) * (R + r * c), y + Math.sin(b) * r * sy, Math.sin(a) * (R + r * c), Math.cos(a) * c, Math.sin(b), Math.sin(a) * c]; };
    const v = (q) => { this.p.push(q[0], q[1], q[2]); this.n.push(q[3], q[4], q[5]); this.c.push(...k); };
    for (let i = 0; i < seg; i += 1) for (let j = 0; j < tube; j += 1) {
      const a = from + ((to - from) * i) / seg; const b = from + ((to - from) * (i + 1)) / seg; const c = (j / tube) * Math.PI * 2; const d = ((j + 1) / tube) * Math.PI * 2;
      for (const q of [P(b, c), P(a, c), P(a, d), P(b, c), P(a, d), P(b, d)]) v(q);
    }
    return this;
  }

  add(o, x = 0, y = 0, z = 0, rot = 0, s = 1) {
    const c = Math.cos(rot); const n = Math.sin(rot);
    for (let i = 0; i < o.p.length; i += 3) { this.p.push(x + (o.p[i] * c + o.p[i + 2] * n) * s, y + o.p[i + 1] * s, z + (o.p[i + 2] * c - o.p[i] * n) * s); this.n.push(o.n[i] * c + o.n[i + 2] * n, o.n[i + 1], o.n[i + 2] * c - o.n[i] * n); this.c.push(o.c[i], o.c[i + 1], o.c[i + 2]); }
    return this;
  }

  /** Coupe la forme à la part `t` de sa hauteur, avec un dessus plat : elle a l'air en cours de montage. */
  rise(t) {
    if (t >= 1) return this; let lo = Infinity; let hi = -Infinity; for (let i = 1; i < this.p.length; i += 3) { lo = Math.min(lo, this.p[i]); hi = Math.max(hi, this.p[i]); }
    const y = lo + (hi - lo) * t; for (let i = 1; i < this.p.length; i += 3) this.p[i] = Math.min(this.p[i], y); return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return g;
  }
}

const bytes = (b64) => Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0)).buffer;
const LIN = Float32Array.from({ length: 256 }, (_, i) => new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r);
/** Décode une entrée de models.json. `s` = dimensions d'origine, pour poser le modèle à la bonne échelle. */
export function unpack(m) {
  const p = Float32Array.from(new Int16Array(bytes(m.p)), (v) => (v / 32767) * m.k); const c = Float32Array.from(new Uint8Array(bytes(m.c)), (v) => LIN[v]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(m.n)), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(m.i)), 1)); g.computeBoundingSphere();
  return { g, s: m.s };
}

// --- Fenêtres et lampes : ces couleurs s'éclairent la nuit
const PANES = [0x3c5a78, 0x5aa9d8, 0x7cc4e6, 0x8fd0e8, 0x3d8fd0, 0xc8c8dc, 0x9fdcf0, 0xff9d4a, 0xfff0b8, 0x7fc4e8, 0x35c08a, 0xfff3c4].map(rgb);
/** Ajoute à une forme ce qui brille la nuit, sommet par sommet. */
export function lights(g) {
  const c = g.attributes.color; const out = new Float32Array(c.count); let n = 0; for (let i = 0; i < c.count; i += 1) { const r = c.getX(i); const v = c.getY(i); const b = c.getZ(i); for (const p of PANES) if (Math.abs(p[0] - r) < 0.004 && Math.abs(p[1] - v) < 0.004 && Math.abs(p[2] - b) < 0.004) { out[i] = 1; n += 1; break; } }
  if (n) g.setAttribute('glow', new THREE.BufferAttribute(out, 1)); return g;
}
