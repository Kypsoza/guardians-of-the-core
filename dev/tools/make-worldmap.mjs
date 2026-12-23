// Prépare la carte du monde des pays partenaires : node tools/make-worldmap.mjs countries-110m.json > src/ui/worldmap.js
// Source : paquet npm « world-atlas » 2.0.2 (contours Natural Earth, domaine public).
import { readFileSync } from 'node:fs';
const W = 800, H = 450, WEST = -128, EAST = 150, NORTH = 76;
const PARTNERS = { 356: 'inde', 643: 'russie', 410: 'coree', 392: 'japon', 840: 'usa', 156: 'chine', 276: 'allemagne', 250: 'cadarache' };
const K = W / (EAST - WEST); const miller = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + (0.4 * lat * Math.PI) / 180)) * (180 / Math.PI);
const project = ([lon, lat]) => [(lon - WEST) * K, (miller(NORTH) - miller(Math.max(-60, lat))) * K];
const topo = JSON.parse(readFileSync(process.argv[2], 'utf8')); const { scale, translate } = topo.transform;
const arcs = topo.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return project([x * scale[0] + translate[0], y * scale[1] + translate[1]]); }); });
/** Simplifie une ligne (Douglas-Peucker), arc par arc pour que les frontières communes restent jointives. */
function simplify(p, tol = 1.3) {
  if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i += 1) { const d = len < 0.01 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / len; if (d > far) { far = d; at = i; } }
  return far <= tol ? [a, b] : [...simplify(p.slice(0, at + 1), tol).slice(0, -1), ...simplify(p.slice(at), tol)];
}
const light = arcs.map((a) => simplify(a).map((p) => p.map(Math.round)));
const area = (r) => Math.abs(r.reduce((n, p, i) => { const q = r[(i + 1) % r.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
function path(g, wrap) { // wrap : la Russie passe la ligne de changement de date
  const polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []; let out = '';
  for (const [ring] of polys) {
    const pts = ring.flatMap((i) => (i < 0 ? [...light[~i]].reverse() : light[i]).slice(0, -1)).map(([x, y]) => [wrap && x < 0 ? x + Math.round(360 * K) : x, y]); if (area(pts) < 14 || pts.every(([x, y]) => x < 0 || x > W || y > H)) continue;
    let [px, py] = pts[0]; out += `M${px} ${py}l`; const steps = []; for (const [x, y] of pts.slice(1)) { if (x === px && y === py) continue; steps.push(`${x - px} ${y - py}`); [px, py] = [x, y]; } out += `${steps.join(' ').replace(/ -/g, '-')}z`;
  }
  return out;
}
let rest = ''; const own = {}; for (const g of topo.objects.countries.geometries) { const k = PARTNERS[+g.id]; if (k) own[k] = path(g, k === 'russie'); else if (+g.id !== 10) rest += path(g); }
console.log(`// Fichier produit par tools/make-worldmap.mjs : contours Natural Earth (domaine public), simplifiés.\nexport const VIEW = [${W}, ${H}];\nexport const REST = '${rest}';\nexport const SHAPES = ${JSON.stringify(own, null, 1).replace(/"(\w+)":/g, '$1:').replace(/"/g, "'")};`);
