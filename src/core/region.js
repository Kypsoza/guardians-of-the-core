// Une ville déjà bâtie reçoit la nouvelle Provence, sur mesure : le relief s'adapte à elle, seules les mines trop centrales partent au pied des massifs.
// Module pur : il travaille sur la partie qu'on lui donne (une copie, voir core/evolve.js) et ne lit ni n'écrit aucune sauvegarde.
// Le résultat (sol, paliers, rivière, richesse) est écrit dans la partie : rouvrir donne toujours exactement la même région.
import { N, BUILDINGS, SITE, SITE_ROAD, JOBS, RES_KEYS } from './data.js';
import { rng, terrain, levels, field, plant, soilOf, landOf, wideOf, tallOf, areaOf, turnsOf, footprint, around, key, inside, siteOf, stripOf, network, richAt, gapOf, farms, fixedRoad, riverEdge, riverWide, placeError, WOOD, startRoads } from './world.js';
import { OWN, SHOE, genOf, baseOf, oldOf } from './relief.js';
import { mapOf } from './maps.js';
import { openMap } from './ten.js';
import { design, massif, paint, pits, ORES, PLAIN, inPlain } from './shoe.js';
import { freightNet, siteLinked, heavy } from './roads.js';
import { depotMap, haulOf, hauls, lossAt } from './depots.js';
import { compute, smokeOf, running } from './economy.js';
import { relink, nearBy } from './commands.js';
import { siteFreeToMove, siteCheck, planCells, planClash } from './site.js';

/** Numéro du dessin. Une partie qui porte déjà ce numéro n'est plus jamais convertie. */
export const REGION = 1;
/** Opérations, dans l'ordre où elles ont vraiment lieu. L'écran suit cette liste. */
export const WORKS = ['garde', 'analyse', 'relief', 'gisements', 'mines', 'routes', 'reseaux', 'economie', 'fin'];
/** Cette partie est-elle encore sur l'ancienne Provence ? */
export const oldLand = (S) => !S.land && !/^essai-/.test(S.slot || '') && openMap(S) && mapOf(S.seed) === 'provence' && genOf(S.seed) === 2 && !S.region;
/** Une mine : tout ce qui s'appuie sur un gisement. Une cabane et un liège vivent de la forêt, qui ne bouge pas. */
export const digs = (b) => ORES.includes(BUILDINGS[b.type].terrain);

// --- Écriture compacte du sol
const KINDS = ['herbe', 'eau', 'roc', 'foret', 'champ', ...ORES];
const squeeze = (list) => { let out = ''; for (let i = 0; i < list.length;) { let n = 1; while (list[i + n] === list[i]) n += 1; out += String.fromCharCode(97 + list[i]) + (n > 1 ? n : ''); i += n; } return out; };
const spill = (text) => { const out = []; for (const [, a, n] of text.matchAll(/([a-z])(\d*)/g)) for (let i = +n || 1; i; i -= 1) out.push(a.charCodeAt(0) - 97); return out; };
const known = new WeakMap();
/** Remet le sol de cette partie en place. À appeler avant toute lecture de son terrain. Refuse un sol abîmé. */
export function settle(S) {
  const R = S.region; if (!R || !R.t) return; let x = known.get(R); if (!x) { const t = spill(R.t).map((i) => KINDS[i]); const l = Uint8Array.from(spill(R.l)); if (t.length !== N * N || l.length !== N * N || t.includes(undefined)) throw new Error('region'); known.set(R, x = { t, l }); } plant(S.seed, x.t, x.l, R.e, R.soil);
}

// --- Distances sur la grille
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]]; const cellOf = (k) => [k % N, Math.floor(k / N)];
/** Paliers possibles : ce qui est déjà fixé impose un écart d'un palier par case au plus. */
class Bounds {
  constructor() { this.hi = new Float32Array(N * N).fill(99); this.lo = new Float32Array(N * N).fill(-99); }
  fix(list) { let edge = []; for (const [k, v] of list) { this.hi[k] = Math.min(this.hi[k], v); this.lo[k] = Math.max(this.lo[k], v); edge.push(k); } while (edge.length) { const next = []; for (const k of edge) { const [c, r] = cellOf(k); for (const [x, y] of D4) { if (!inside(c + x, r + y)) continue; const q = key(c + x, r + y); let hit = false; if (this.hi[q] > this.hi[k] + 1) { this.hi[q] = this.hi[k] + 1; hit = true; } if (this.lo[q] < this.lo[k] - 1) { this.lo[q] = this.lo[k] - 1; hit = true; } if (hit) next.push(q); } } edge = next; } }
  /** Palier commun à toutes ces cases, le plus proche de `want`, ou -1. */
  level(cells, want) { let a = 0; let b = 3; for (const k of cells) { a = Math.max(a, this.lo[k]); b = Math.min(b, this.hi[k]); } return a > b ? -1 : Math.max(a, Math.min(b, want)); }
}

/** L'état de la ville avant ou après, pour la comparaison. */
export function ledger(S) {
  const F = compute(S); const map = depotMap(S); const net = freightNet(S); const T = { ...S, flow: F };
  return { pop: F.pop, popMax: F.popMax, net: F.net, money: { ...F.money }, jobs: JOBS.map((k) => ({ ...F.jobs[k] })), made: Object.fromEntries(RES_KEYS.map((r) => [r, F.r[r].made || 0])), used: Object.fromEntries(RES_KEYS.map((r) => [r, F.r[r].used || 0])), cov: { ...F.cov }, power: { cap: F.power.mean, need: F.power.meanNeed }, air: F.air || 0, sat: { ...S.sat },
    credits: S.credits, stock: { ...S.stock }, site: { ...S.site }, stage: S.stage, prep: S.prep ?? null, linked: siteLinked(S, net), far: new Set(S.buildings.filter((b) => b.far).map((b) => b.id)), on: new Set(S.buildings.filter(running).map((b) => b.id)), loss: new Map(S.buildings.filter(hauls).map((b) => [b.id, b.haul || 0])), rate: new Map(S.buildings.map((b) => [b.id, F.b.get(b.id)?.rate || 0])), road: new Map(S.buildings.filter((b) => hauls(b) && !b.far).map((b) => [b.id, haulOf(S, b, map)])), rich: new Map(S.buildings.filter((b) => soilOf(b.type)).map((b) => [b.id, richAt(S.seed, b.type, b.c, b.r, wideOf(b), tallOf(b))])), clash: new Set((S.plans || []).filter((p) => planClash(T, p)).map((p) => p.id)) };
}
/** Tout ce que la conversion n'a pas le droit de toucher, en un seul texte : progression, stocks, contrats, réseaux, identifiants. */
export function keepsake(S) {
  const { flow, undo, region, seed, flat, buildings, roads, terrainVersion, schema, siteFar, lines, perk, ...rest } = S; const own = new Set(['c', 'r', 'w', 'h', 'near', 'haul', 'fret', 'was', 'far', 'trees']);
  return JSON.stringify([Object.entries(rest).filter(([k, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)), buildings.map((b) => Object.fromEntries(Object.entries(b).filter(([k]) => !own.has(k))))], (k, v) => (k === 'flow' || k === 'undo' || k === 'root' ? undefined : v));
}
const TOL = 0.004; const less = (a, b, room = 0.02) => a < b - Math.max(room, Math.abs(b) * TOL);
/** Compare avant et après. Rend la liste des défauts : vide, la conversion peut être gardée. */
export function judge(A, Z, S) {
  const bad = []; if (less(Z.pop, A.pop, 0.01)) bad.push('habitants'); if (less(Z.popMax, A.popMax, 0.01)) bad.push('logements'); if (Z.credits !== A.credits) bad.push('credits'); if (RES_KEYS.some((r) => Z.stock[r] !== A.stock[r])) bad.push('stocks'); if (Z.stage !== A.stage || Z.prep !== A.prep || JSON.stringify(Z.site) !== JSON.stringify(A.site)) bad.push('iter');
  if (A.linked && !Z.linked) bad.push('chantier'); if ([...Z.far].some((id) => !A.far.has(id))) bad.push('route'); if ([...A.on].some((id) => !Z.on.has(id))) bad.push('arret'); for (const r of RES_KEYS) { if (less(Z.made[r], A.made[r])) bad.push(`production:${r}`); }
  if (less(Z.net, A.net, 0.5)) bad.push('revenu'); for (const [k, v] of Object.entries(A.cov)) if (less(Math.min(1, Z.cov[k] ?? 0), Math.min(1, v), 0.005)) bad.push(`service:${k}`); if (less(Z.power.cap, A.power.cap, 0.05)) bad.push('courant'); if (Z.air > A.air + 0.02) bad.push('air'); for (const [id, v] of A.loss) if ((Z.loss.get(id) || 0) > v + 1e-9) bad.push(`distance:${id}`); for (const [id, d] of A.road) { const b = S?.buildings.find((x) => x.id === id); if (b && Math.min(lossAt(Z.road.get(id) ?? null), b.was?.haul ?? 1) > lossAt(d) + 1e-9) bad.push(`distance:${id}`); } for (const [id, v] of A.rich) if (less(Z.rich.get(id) ?? 0, v, 0.006)) bad.push(`sol:${id}`);
  if (S) { const occ = new Map(); for (const b of S.buildings) for (const [c, r] of landOf(b)) { const k = key(c, r); if (!inside(c, r)) bad.push('hors'); if (occ.has(k)) bad.push('dessus'); occ.set(k, b.id); } if (new Set(S.buildings.map((b) => b.id)).size !== S.buildings.length) bad.push('identifiant'); const t = terrain(S.seed); if (S.roads.some((k) => (t[k] === 'eau' || t[k] === 'roc') && !S.structures?.[k] && !fixedRoad(k, S))) bad.push('chaussee'); }
  return [...new Set(bad)];
}

/** Ce que la ville occupe : `solid`, où rien ne passe ; `hold`, dont le sol ne change pas du tout. */
function survey(S, moving) {
  const was = terrain(S.seed); const solid = new Set(); const hold = new Set(); const lots = new Set([...S.lots, ...Object.keys(S.commercialLots || {}).map(Number)]); const tag = (k, s = false) => { hold.add(k); if (s) solid.add(k); }; const wide = (k, d) => { const [c, r] = cellOf(k); for (let y = r - d; y <= r + d; y += 1) for (let x = c - d; x <= c + d; x += 1) if (inside(x, y)) hold.add(key(x, y)); };
  for (const b of S.buildings) if (!moving.has(b.id)) for (const [c, r] of landOf(b)) { solid.add(key(c, r)); wide(key(c, r), 1); } for (const k of lots) { tag(k, true); wide(k, 1); }
  const s = siteOf(S); for (let r = s.r - 1; r <= s.r + s.size; r += 1) for (let c = s.c - 1; c <= s.c + s.size; c += 1) if (inside(c, r)) { wide(key(c, r), 1); if (r >= s.r) solid.add(key(c, r)); }
  for (const k of S.roads) tag(k); for (const k of S.rails || []) tag(k); for (const p of S.plans || []) for (const [c, r] of planCells(S, p)) if (inside(c, r)) tag(key(c, r), true); for (const k of S.forestState?.keep || []) tag(k, true);
  // Les bois d'une cabane, au détail près : ni un arbre de moins, ni un arbre de plus. Les terres d'une ferme restent fertiles autour d'elle.
  for (const b of S.buildings) { if (moving.has(b.id)) continue; const d = BUILDINGS[b.type]; const reach = d.terrain === 'foret' ? WOOD.reach + 2 : farms(b) ? 3 : 0; if (!reach) continue; for (let r = b.r - reach; r < b.r + tallOf(b) + reach; r += 1) for (let c = b.c - reach; c < b.c + wideOf(b) + reach; c += 1) if (inside(c, r)) { const k = key(c, r); if (reach === 3 ? was[k] === 'champ' : true) hold.add(k); } }
  return { was, solid, hold, lots };
}
/** Première rangée où l'ancienne rivière doit encore couler : au-dessus de tout ce qui en vit. */
function source(S) {
  let top = 40; const t = terrain(S.seed); for (const b of S.buildings) { const d = BUILDINGS[b.type]; if (d.wet || d.shore || d.source === 'riviere') top = Math.min(top, b.r - 4); }
  for (const k of [...S.roads, ...(S.rails || [])]) if (t[k] === 'eau' && !fixedRoad(k, S)) top = Math.min(top, Math.floor(k / N) - 2); for (const p of S.plans || []) for (const [c, r] of planCells(S, p)) if (inside(c, r) && t[key(c, r)] === 'eau') top = Math.min(top, r - 2); return Math.max(0, top);
}

/** Un essai complet, à un niveau d'adaptation donné. `level` 1 à 4 : de la carte ordinaire à celle qui garde le plus d'ancien terrain. Rend le terrain et les déplacements, ou null. */
function attempt(S, level, salt) {
  const base = baseOf(S.seed); const D = design((base + salt * 15485863) % 1e9, rng); D.base = base; D.gaps = []; const old = levels(S.seed); const m0 = massif(D);
  // Une mine reste où elle est si elle se trouve déjà au pied d'un massif. Au niveau 4, seules celles de la grande plaine partent.
  const foot = level >= 4 ? -99 : level >= 3 ? -11 : -8; const box = level >= 3 ? 0 : 2; const cxy = (b) => [b.c + wideOf(b) / 2, b.r + tallOf(b) / 2]; const central = (b) => footprint(b.c, b.r, wideOf(b), tallOf(b)).some(([c, r]) => c >= PLAIN.from - box && c <= PLAIN.to + box && r >= PLAIN.from - box && r <= PLAIN.to + box); const moving = new Map(S.buildings.filter((b) => digs(b) && b.c != null && (central(b) || m0(...cxy(b)) < foot)).map((b) => [b.id, b]));
  const { was, solid, hold, lots } = survey(S, moving); const r0 = source(S); const edges = Array.from({ length: N }, (_, r) => (r >= r0 ? [riverEdge(S.seed, r), riverWide(S.seed, r)] : null)); const wet = new Set(); for (let r = r0; r < N; r += 1) for (let i = 0; i < edges[r][1]; i += 1) wet.add(key(edges[r][0] + i, r));
  for (const k of [...S.roads, ...(S.rails || [])]) if (was[k] === 'eau' || was[k] === 'roc') hold.add(k); // un pont garde son eau, un tunnel sa roche
  const B = new Bounds(); B.fix([...hold].map((k) => [k, old[k]])); B.fix([...wet].map((k) => [k, 0])); for (let c = SITE_ROAD.c; c < N; c += 1) B.fix([[key(c, SITE_ROAD.r), old[key(c, SITE_ROAD.r)]]]);
  const stay = S.buildings.filter((b) => digs(b) && !moving.has(b.id)); const homes = S.buildings.filter((b) => BUILDINGS[b.type].homes); const net = new Set(freightNet(S)); const road = new Set(S.roads); const taken = new Set(solid); const rails = new Set(S.rails || []); for (const b of stay) for (const [c, r] of landOf(b)) taken.add(key(c, r));
  // Distance au dépôt depuis chaque case de route, prolongée par les nouvelles.
  const depot = depotMap(S); const pits0 = []; const fixed = []; const made = new Set(); const moves = []; const list = [...moving.values()].sort((a, b) => wideOf(b) * tallOf(b) - wideOf(a) * tallOf(a) || a.id - b.id);
  /** Coût pour amener un camion jusqu'à chaque case, depuis le réseau. Les nouvelles voies évitent les maisons et la plaine. */
  const reachNow = () => {
    const cost = new Float32Array(N * N).fill(Infinity); const from = new Int32Array(N * N).fill(-1); const len = new Int32Array(N * N); const rows = [[]]; const push = (k, v) => { (rows[Math.round(v)] ||= []).push(k); }; for (const k of net) { cost[k] = 0; len[k] = depot.get(k) ?? 40; rows[0].push(k); }
    for (let v = 0; v < rows.length; v += 1) for (let i = 0; i < (rows[v]?.length || 0); i += 1) { const k = rows[v][i]; if (Math.round(cost[k]) !== v) continue; const [c, r] = cellOf(k); for (const [x, y] of D4) { if (!inside(c + x, r + y)) continue; const q = key(c + x, r + y); if (net.has(q) || taken.has(q) || road.has(q) || wet.has(q) || (hold.has(q) && (was[q] === 'eau' || was[q] === 'roc'))) continue; const [a, b] = cellOf(q); const near = D4.some(([i2, j2]) => inside(a + i2, b + j2) && lots.has(key(a + i2, b + j2))); const w = v + 1 + (inPlain(a, b) ? 2 : 0) + (near ? 3 : 0) + (rails.has(q) ? 2 : 0); if (w < cost[q]) { cost[q] = w; from[q] = k; len[q] = len[k] + 1; push(q, w); } } }
    return { cost, from, len };
  };
  const slotOf = (kind) => D.slots.filter((s) => s.kind === kind); let way = reachNow();
  for (const b of list) {
    const kind = BUILDINGS[b.type].terrain; const w0 = wideOf(b); const h0 = tallOf(b); const smoke = smokeOf(b.type) + 1; const oldHaul = haulOf(S, b, depot) ?? 40; let best = null;
    for (const [w, h] of w0 === h0 ? [[w0, h0]] : [[w0, h0], [h0, w0]]) for (let r = 1; r + h < N; r += 1) for (let c = 1; c + w < N; c += 1) {
      const x = c + w / 2; const y = r + h / 2; const m = m0(x, y); if (m > 3.5 || m < foot || (level < 4 && c + w > PLAIN.from - 1 && c <= PLAIN.to + 1 && r + h > PLAIN.from - 1 && r <= PLAIN.to + 1) || inPlain(c, r) || inPlain(c + w - 1, r + h - 1) || inPlain(c, r + h - 1) || inPlain(c + w - 1, r)) continue;
      let v = 0; for (const s of slotOf(kind)) { const d = Math.hypot(x - s.c, y - s.r); if (!v || d < v) v = d; } v = Math.max(0, v - 2.2) * 1.5 + Math.abs(m + 3) * 0.25; if (kind !== 'sable') for (const s of D.slots) if (s.kind !== kind && Math.hypot(x - s.c, y - s.r) < 4) { v += 6; break; }
      if (best && v >= best.v) continue; let ok = true; const cells = []; for (let j = r; ok && j < r + h; j += 1) for (let i = c; i < c + w; i += 1) { const k = key(i, j); if (taken.has(k) || hold.has(k) || wet.has(k) || made.has(k)) { ok = false; break; } cells.push(k); } if (!ok) continue;
      let q = Infinity; let door = -1; let road1 = 99; for (const [i, j] of around(c, r, w, h)) { const k = key(i, j); if (way.cost[k] < q) { q = way.cost[k]; door = k; road1 = way.len[k]; } } if (door < 0) continue; v += q * 0.6 + Math.max(0, road1 - Math.max(12, oldHaul)) * 0.5; if (best && v >= best.v) continue;
      if (homes.some((g) => gapOf(g, c, r, w, h) < smoke)) { if (level < 3) continue; v += 40; } const lvl = B.level(cells, kind === 'sable' ? 0 : 1); if (lvl < 0) continue; best = { v, c, r, w, h, cells, lvl, door };
    }
    if (!best) return null; const path = []; for (let k = best.door; k >= 0 && !net.has(k); k = way.from[k]) path.push(k);
    for (const k of best.cells) taken.add(k); for (const k of path) { net.add(k); road.add(k); made.add(k); depot.set(k, way.len[k]); } B.fix(best.cells.map((k) => [k, best.lvl])); fixed.push(...best.cells.map((k) => [k, best.lvl])); moves.push({ b, kind, c: best.c, r: best.r, w: best.w, h: best.h, lvl: best.lvl }); pits0.push({ kind, c: best.c + best.w / 2, r: best.r + best.h / 2, n: 10, out: Math.max(best.w, best.h) * 0.75 + 1.6, lvl: best.lvl }); way = reachNow();
  }
  // Les gisements : sous les mines déjà là et sous celles qui arrivent, puis les places du plan pour la suite.
  const keep = new Map(); for (const k of hold) keep.set(k, ORES.includes(was[k]) ? 'herbe' : was[k]); for (const k of hold) if (was[k] === 'eau' && !wet.has(k) && ((!road.has(k) && !rails.has(k)) || fixedRoad(k, S))) keep.set(k, 'herbe'); for (const b of stay) { const kind = BUILDINGS[b.type].terrain; for (const [c, r] of footprint(b.c, b.r, wideOf(b), tallOf(b))) if (was[key(c, r)] === kind) keep.set(key(c, r), kind); pits0.push({ kind, c: b.c + wideOf(b) / 2, r: b.r + tallOf(b) / 2, n: 12, out: 3.4, lvl: old[key(b.c, b.r)] }); } for (const { kind, c, r, w, h } of moves) for (const [x, y] of footprint(c, r, w, h)) keep.set(key(x, y), kind);
  const slots = level >= 4 ? D.slots.filter((s) => s.first) : D.slots; const dry = new Set([...made].filter((k) => !hold.has(k))); for (let c = SITE_ROAD.c; c < N; c += 1) hold.add(key(c, SITE_ROAD.r)); for (const k of made) keep.set(k, was[k] === 'champ' && hold.has(k) ? 'champ' : 'herbe'); const bare = new Set();
  // Loin de la ville, le relief est libre ; près d'elle, il s'arrête à deux cases.
  const near = new Float32Array(N * N).fill(99); { let edge = [...hold, ...made]; for (const k of edge) near[k] = 0; while (edge.length) { const next = []; for (const k of edge) { const [c, r] = cellOf(k); for (const [x, y] of D4) if (inside(c + x, r + y) && near[key(c + x, r + y)] > near[k] + 1) { near[key(c + x, r + y)] = near[k] + 1; next.push(key(c + x, r + y)); } } edge = next; } }
  const solidNow = new Set([...taken, ...made]); const blocked = new Set([...hold, ...solidNow]); const plan = { ...D, slots: [...pits0, ...slots.map((s) => ({ ...s, n: Math.round(s.n * (level > 1 ? 0.85 : 1)) }))] }; let out = null;
  const room = new Set([...S.buildings.flatMap((b) => landOf(b).map(([c, r]) => key(c, r))), ...S.roads, ...lots]); const had = pits({ t: was.map((k, i) => (room.has(i) && ORES.includes(k) ? 'herbe' : k)), l: old }); const need = Object.fromEntries(ORES.map((k) => [k, level === 1 ? 2 : Math.min(2, had[k])])); // une ville déjà pleine ne perd rien, sans qu'on lui invente de la place
  for (let turn = 0; turn < 5; turn += 1) { // chaque matière garde de la place pour au moins deux mines de plus
    out = paint(plan, { hold: blocked, was, lv: old, keep, dry, bare, edges, set: fixed, near, frozen: hold }); const open = { t: out.t.map((k, i) => (solidNow.has(i) && ORES.includes(k) ? 'herbe' : k)), l: out.l }; const free = pits(open); const lack = ORES.filter((k) => free[k] < need[k]); if (!lack.length) break; if (turn === 4) return level >= 4 ? { plan, out, moves, made, keep, edges, wet, lack } : null;
    for (const kind of lack) { let top = null; for (let r = 5; r < N - 5; r += 1) for (let c = 5; c < N - 5; c += 1) { const m = m0(c, r); if (m > 2.5 || m < -12 || (inPlain(c, r) && level < 4)) continue; let n = 0; for (let y = r - 3; y <= r + 3; y += 1) for (let x = c - 3; x <= c + 3; x += 1) { const k = key(x, y); if (!blocked.has(k) && !wet.has(k) && !ORES.includes(out.t[k]) && !inPlain(x, y)) n += 1; } const v = n - Math.abs(m + 2) * 0.8; if (n >= (level >= 3 ? 18 : 30) && plan.slots.every((s) => Math.hypot(s.c - c, s.r - r) > (s.kind === kind ? 3 : 7)) && (!top || v > top.v)) top = { v, c, r }; } if (top) plan.slots.push({ kind, c: top.c + 0.5, r: top.r + 0.5, n: 36, first: false }); }
  }
  return { plan, out, moves, made, keep, edges, wet };
}

/** Convertit la partie, étape par étape : chaque `yield` nomme l'opération qui commence. Rend { ok, report } ou { ok: false, why }. La partie reçue est modifiée : travailler sur une copie. */
export function* evolve(S) {
  yield 'analyse'; if (!oldLand(S)) return { ok: false, why: ['terrain'] }; relink(S); const seed = S.seed; const before = ledger(S); const kept = keepsake(S);
  if (untouched(S)) { yield 'relief'; const p = { ...S.sitePlacement }; S.seed = SHOE + baseOf(seed); delete S.flat; S.region = { v: REGION, fresh: true, tell: 1 }; S.terrainVersion = 3; if (siteCheck(S, p.c, p.r).why && siteCheck({ ...S, sitePlacement: { c: SITE.c, r: SITE.r } }, SITE.c, SITE.r).why == null) S.sitePlacement = { c: SITE.c, r: SITE.r }; S.undo = null; relink(S); S.flow = compute(S); yield 'economie'; const bad = judge(before, ledger(S), S); return bad.length ? { ok: false, why: bad } : { ok: true, report: S.region }; }
  let why = [];
  for (let level = 1; level <= 4; level += 1) for (let salt = 0; salt < (level === 1 ? 2 : 1); salt += 1) {
    yield 'relief'; const W = JSON.parse(JSON.stringify({ ...S, flow: undefined, undo: undefined, lands: undefined })); W.lands = S.lands; W.seed = seed; const x = attempt(W, level, salt); if (!x) { why = ['place']; continue; }
    yield 'gisements'; const hush = checksumOf(x.out.t.join('') + x.out.l.join('')); const next = oldOf(seed) + OWN * (1 + hush); const soil = soils(W, x, before); const report = { v: REGION, level, t: squeeze(x.out.t.map((k) => KINDS.indexOf(k))), l: squeeze([...x.out.l]), e: x.edges, soil };
    yield 'mines'; const ties = new Map(x.moves.map(({ b }) => [b.id, nearBy(W, b).map((y) => y.id)])); report.moved = x.moves.map(({ b, c, r, w, h }) => { const o = W.buildings.find((y) => y.id === b.id); const line = { id: o.id, type: o.type, from: [o.c, o.r], to: [c, r], loss: before.road.has(o.id) ? lossAt(before.road.get(o.id)) : 0 }; const was = { haul: line.loss }; if (ties.get(o.id).length) was.near = ties.get(o.id); if (o.fret) was.fret = o.fret; o.c = c; o.r = r; if (w !== h) { o.w = w; o.h = h; } o.was = was; return line; });
    yield 'routes'; W.roads = [...W.roads, ...x.made]; report.roads = [...x.made]; W.seed = next; W.region = report; delete W.flat; W.terrainVersion = 3; settle(W); W.undo = null;
    yield 'reseaux'; relink(W); W.flow = compute(W); const map = depotMap(W); for (const l of report.moved) { const o = W.buildings.find((b) => b.id === l.id); { l.way = [before.road.get(l.id) ?? null, haulOf(W, o, map)]; l.raw = lossAt(l.way[1]); if (l.raw > l.loss + 1e-9) l.relay = true; else delete o.was.haul; } if (o.was && !Object.keys(o.was).length) delete o.was; }
    yield 'economie'; const after = ledger(W); why = judge(before, after, W); if (keepsake(W) !== kept) why.push('progression'); report.clash = [...after.clash].filter((id) => !before.clash.has(id)); if (why.length) continue;
    report.sum = { pop: Math.round(after.pop), moved: report.moved.length, roads: report.roads.length, relays: report.moved.filter((l) => l.relay).length, stayed: W.buildings.filter(digs).length - report.moved.length, homes: W.buildings.filter((b) => BUILDINGS[b.type].homes).length, linked: after.linked, plans: (W.plans || []).length }; report.tell = 1; // le bilan reste à montrer
    for (const k of Object.keys(S)) if (!(k in W)) delete S[k]; Object.assign(S, W); S.region = report; relink(S); S.flow = compute(S); return { ok: true, report, before, after };
  }
  return { ok: false, why };
}
const checksumOf = (text) => { let a = 5381; for (let i = 0; i < text.length; i += 1) a = (Math.imul(a, 33) ^ text.charCodeAt(i)) >>> 0; return a % 65000; };
/** Rien n'est encore bâti ni tracé : la partie reçoit une carte neuve, comme un nouveau départ. */
const untouched = (S) => !S.buildings.length && !S.lots.length && !(S.plans || []).length && !(S.rails || []).length && S.roads.length === startRoads().length && (siteFreeToMove(S) || S.prep === 0);
/** Richesse du sol à garder au point près : sous les mines, les fermes et leurs champs, et les pompes. */
function soils(S, x, before) {
  const out = {}; const put = (kind, k, v) => { (out[kind] ||= {})[k] = Math.round(v * 1e4) / 1e4; }; const gone = new Set(x.moves.map((m) => m.b.id));
  for (const b of S.buildings) { const kind = soilOf(b.type); if (!kind || kind === 'foret' || gone.has(b.id)) continue; const f = field(S.seed, kind); for (const [c, r] of landOf(b)) if (inside(c, r)) put(kind, key(c, r), f[key(c, r)]); }
  for (const { b, kind, c, r, w, h } of x.moves) { const v = before.rich.get(b.id); for (const [i, j] of footprint(c, r, w, h)) put(kind, key(i, j), v); } return out;
}
/** Le même travail d'un seul trait, pour les essais. */
export function evolveAll(S) { const run = evolve(S); for (;;) { const x = run.next(); if (x.done) return x.value; } }
