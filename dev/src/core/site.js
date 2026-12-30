// Choisir la place d'ITER, puis prévoir la ville avant de la bâtir : trois emplacements conseillés, et des plans fantômes sans effet.
import { N, SITE, BUILDINGS, OFF, SITE_MOVES } from './data.js';
import { key, inside, terrain, flatAt, levels, wild, siteOf, occupancy, network, connection, placeError, areaOf, roadError, railError, fixedRoad, mine, riverEdge, riverWide, wideOf, tallOf } from './world.js';
import { openMap } from './ten.js';
import { mapOf } from './maps.js';
import { genOf } from './relief.js';
import { freightNet, siteLinked } from './roads.js';
import { plusSpots } from './lodes.js';

const SIZE = SITE.size;
/** Le chantier se déplace librement jusqu'au premier terrassement. */
export const siteFreeToMove = (S) => !S.land && openMap(S) && !S.sitePlacement?.locked && S.prep != null && (S.prep < 1 || (S.prep === 1 && !S.paid));
/** Après le premier terrassement, le chantier se déplace encore, mais il faut payer. Le démontage, lui, le fixe pour de bon. */
export const sitePaidMove = (S) => !S.land && openMap(S) && !S.decom && !siteFreeToMove(S);
/** Ce que coûte ce déplacement aujourd'hui : { cost, mats }, ou null s'il est gratuit ou impossible. */
export const sitePrice = (S) => (sitePaidMove(S) ? SITE_MOVES.findLast((x) => x.from <= (S.prep != null ? 0 : S.stage)) : null);
/** Tout ce que le chantier occupe à cet endroit : la plateforme et sa bande de travail. */
export const siteCells = (c, r) => { const l = []; for (let y = r; y <= r + SIZE; y += 1) for (let x = c - 1; x <= c + SIZE; x += 1) l.push([x, y]); return l; };
/** Matières dont la partie a besoin : il doit toujours en rester de quoi poser plusieurs mines. */
const NEEDED = ['pierre', 'fer', 'foret', 'cuivre', 'sable', 'charbon', 'gaz', 'uranium', 'bauxite', 'lithium', 'niobium', 'tungstene']; const KEEP = 20;
const stocks = new Map(); const stockOf = (seed) => { if (!stocks.has(seed)) { const n = {}; for (const k of terrain(seed)) n[k] = (n[k] || 0) + 1; stocks.set(seed, n); } return stocks.get(seed); };
/** La mine de chaque matière : sert à savoir si le chantier prendrait la dernière place possible. */
const MINE_OF = Object.fromEntries(NEEDED.filter((k) => k !== 'foret').map((k) => [k, Object.keys(BUILDINGS).find((b) => BUILDINGS[b].terrain === k)]));
const sealed = (S, c, r, kind) => { const type = MINE_OF[kind]; return !!type && !S.buildings.some((b) => BUILDINGS[b.type].terrain === kind) && !plusSpots({ ...S, sitePlacement: { c, r } }, type).some((x) => x.spot); };
/**
 * Les critères d'un emplacement, tous montrés au joueur : [{ k, ok, ... }]. Trois questions séparées :
 * `why` : ce qui empêche physiquement la pose, ou null. Une route qui manque n'en fait jamais partie.
 * `linked` : les camions arrivent-ils aujourd'hui, par le vrai réseau de fret ?
 * `path` : un tracé simple proposé jusqu'au réseau, ou null s'il faut un détour, un pont ou un tunnel. Une idée, pas un raccordement.
 */
export function siteCheck(S, c, r) {
  const t = terrain(S.seed); const cells = siteCells(c, r); const fits = cells.every(([x, y]) => inside(x, y)) && inside(c, r - 1); if (!fits) return { why: 'hors', list: [{ k: 'plat', ok: false }], linked: false, path: null, road: null };
  const flat = flatAt(S.seed, c - 1, r, SIZE + 2, SIZE + 1); const dry = !cells.some(([x, y]) => wild(t[key(x, y)])); const occ = occupancy(S); const roads = new Set(S.roads); const busy = cells.some(([x, y]) => occ.has(key(x, y)) || roads.has(key(x, y)) || fixedRoad(key(x, y), S));
  const used = {}; for (const [x, y] of cells) { const k = t[key(x, y)]; used[k] = (used[k] || 0) + 1; } const all = stockOf(S.seed); const fit = dry && flat && !busy; const lost = NEEDED.filter((k) => used[k] && (all[k] - used[k] < KEEP || (fit && sealed(S, c, r, k))));
  const linked = fit && siteLinked({ ...S, sitePlacement: { c, r } }); const path = linked ? [] : fit ? accessPath(S, c, r) : null; const list = [{ k: 'plat', ok: flat && dry }, { k: 'libre', ok: !busy }, { k: 'acces', ok: linked, soft: !linked, n: path?.length || 0 }, { k: 'ressources', ok: !lost.length, lost }];
  return { why: !dry ? 'sol' : !flat ? 'pente' : busy ? 'occupe' : lost.length ? 'ressource' : null, list, linked, path, road: path?.length ?? null, covers: Object.entries(used).filter(([k]) => NEEDED.includes(k)).map(([k, n]) => ({ k, n })) };
}
/** Route la plus courte jusqu'au réseau des camions, sans ouvrage. Une voie isolée ou piétonne ne compte pas. Le chantier d'aujourd'hui ne compte pas comme un obstacle. */
export function accessPath(S, c, r) { const T = { ...S, sitePlacement: { c, r }, roads: [...freightNet(S)] }; return connection(T, c - 1, r, undefined, SIZE + 2, SIZE + 1)?.map((k) => [k % N, Math.floor(k / N)]) || null; }
const fine = (S, c, r) => { const x = siteCheck(S, c, r); return !x.why && (x.linked || !!x.path); }; // une idée proposée doit pouvoir se relier simplement
/** Valeur d'un emplacement selon ce que l'on cherche. */
const SCORES = {
  centre: () => (c, r) => -Math.hypot(c - SITE.c, r - SITE.r),
  usines: (S) => { if (genOf(S.seed) >= 3) return (c, r) => -Math.hypot(c - 28, (r - 24) * 1.3) - (Math.hypot(c - 33, r - 33) < 8 ? 200 : 0); const t = terrain(S.seed); const ore = []; t.forEach((k, i) => { if (!/herbe|eau|roc|champ|foret/.test(k)) ore.push([i % N, Math.floor(i / N)]); }); return (c, r) => { let n = 0; for (const [x, y] of ore) { const d = Math.max(Math.abs(x - c - 3), Math.abs(y - r - 3)); if (d < 12) n += 1; } return Math.min(n, 90) - Math.hypot(c - 33, r - 33) * 1.6 - (Math.hypot(c - 33, r - 33) < 12 ? 200 : 0); }; },
  rive: (S) => { const isle = mapOf(S.seed) === 'ile'; const t = terrain(S.seed); return (c, r) => { let near = 99; if (isle) { for (let d = 1; d < 9 && near === 99; d += 1) if ([[c - 1 - d, r + 3], [c + SIZE + d, r + 3], [c + 3, r - 1 - d], [c + 3, r + SIZE + d]].some(([x, y]) => !inside(x, y) || t[key(x, y)] === 'eau')) near = d; } else { const e = riverEdge(S.seed, r + 3); near = c < e ? e - c - SIZE : c - e - riverWide(S.seed, r + 3); } return -Math.abs(near - 2) * 8 - Math.hypot(c - 33, r - 33) * 0.5 - (Math.abs(c - SITE.c) + Math.abs(r - SITE.r) < 9 ? 200 : 0); }; },
};
const memo = new Map();
/** Trois emplacements conseillés, toujours valables : { id, c, r }. */
export function siteSpots(S) {
  const id = `${S.seed}|${S.buildings.length}|${S.roads.length}`; if (memo.has(id)) return memo.get(id); const out = []; const far = (c, r) => out.every((o) => Math.abs(o.c - c) + Math.abs(o.r - r) > 7);
  for (const [k, make] of Object.entries(SCORES)) { const v = make(S); const l = []; for (let r = 1; r < N - SIZE - 1; r += 1) for (let c = 1; c < N - SIZE - 1; c += 1) l.push([v(c, r), c, r]); l.sort((a, b) => b[0] - a[0]); const hit = l.find(([, c, r]) => far(c, r) && fine(S, c, r)); if (hit) out.push({ id: k, c: hit[1], r: hit[2] }); }
  if (memo.size > 8) memo.clear(); memo.set(id, out); return out;
}
/** Pose le plan du chantier ailleurs. Gratuit, autant de fois que l'on veut, avant le premier terrassement. */
export function moveSite(S, c, r, paid = false) {
  if (!(paid ? sitePaidMove(S) : siteFreeToMove(S))) return { error: 'site_fixe' }; const x = siteCheck(S, c, r); if (x.why) return { error: 'place', why: `site_${x.why}` };
  const lots = new Set(siteCells(c, r).map(([a, b]) => key(a, b))); S.sitePlacement = paid ? { c, r, locked: true } : { c, r }; if (S.lots.some((k) => lots.has(k))) S.lots = S.lots.filter((k) => !lots.has(k)); S.undo = null; return { ok: true };
}
/** Le premier terrassement fixe la place pour toute la partie. */
export const lockSite = (S) => { if (!S.land) S.sitePlacement = { ...siteOf(S), size: undefined, locked: true }; delete S.sitePlacement?.size; };

// --- Plans fantômes : ils ne coûtent rien, n'occupent rien et ne comptent pour rien tant qu'ils ne sont pas bâtis
export const PLAN_MAX = 80;
export const planCells = (S, p) => { if (p.k !== 'b') return p.cells.map((k) => [k % N, Math.floor(k / N)]); const l = []; for (let y = 0; y < p.h; y += 1) for (let x = 0; x < p.w; x += 1) l.push([p.c + x, p.r + y]); return l; };
const nextPlan = (S) => S.plans.reduce((n, p) => Math.max(n, p.id), 0) + 1;
/** Prévoit un bâtiment, même verrouillé. */
export function planBuilding(S, type, c, r, turn = null, size = 0) {
  const d = BUILDINGS[type]; if (!d || d.fixed || S.land) return { error: 'type' }; if (S.plans.length >= PLAN_MAX) return { error: 'plans_max', n: PLAN_MAX }; const [w, h] = areaOf(S, type, 0, turn, size); if (!inside(c, r) || !inside(c + w - 1, r + h - 1)) return { error: 'place', why: 'hors' };
  const p = { id: nextPlan(S), k: 'b', type, c, r, w, h }; if (turn != null) p.turn = turn; if (size) p.size = size; S.plans = [...S.plans, p]; return { ok: true, p };
}
/** Prévoit un tracé : rue, avenue, rue piétonne, quartier ou voie ferrée. Les cases rejoignent le plan du même genre. */
export function planCellsOf(S, k, cells, kind = '') {
  if (S.land) return { error: 'type' }; const list = [...new Set(cells.filter(([c, r]) => inside(c, r)).map(([c, r]) => key(c, r)))]; if (!list.length) return { error: 'place', why: 'hors' };
  const near = new Set(list.flatMap((q) => [q, q + 1, q - 1, q + N, q - N])); const old = S.plans.find((p) => p.k === k && (p.kind || '') === kind && p.cells.some((q) => near.has(q))); if (old) { const p = { ...old, cells: [...new Set([...old.cells, ...list])] }; S.plans = S.plans.map((x) => (x === old ? p : x)); return { ok: true, p }; }
  if (S.plans.length >= PLAN_MAX) return { error: 'plans_max', n: PLAN_MAX }; const p = { id: nextPlan(S), k, cells: list }; if (kind) p.kind = kind; S.plans = [...S.plans, p]; return { ok: true, p };
}
export function movePlan(S, id, c, r) { const p = S.plans.find((x) => x.id === id); if (!p || p.k !== 'b') return { error: 'type' }; if (!inside(c, r) || !inside(c + p.w - 1, r + p.h - 1)) return { error: 'place', why: 'hors' }; S.plans = S.plans.map((x) => (x === p ? { ...p, c, r } : x)); return { ok: true }; }
export function dropPlan(S, id) { const n = S.plans.length; S.plans = S.plans.filter((p) => p.id !== id); return n === S.plans.length ? { error: 'type' } : { ok: true }; }
/** Efface des cases des tracés prévus. */
export function erasePlan(S, cells) { const gone = new Set(cells.map(([c, r]) => key(c, r))); let n = 0; S.plans = S.plans.flatMap((p) => { if (p.k === 'b') return [p]; const left = p.cells.filter((k) => !gone.has(k)); if (left.length === p.cells.length) return [p]; n += p.cells.length - left.length; return left.length ? [{ ...p, cells: left }] : []; }); return { ok: true, n }; }
/** Plan sous cette case, le dernier posé d'abord. */
export const planAt = (S, c, r) => [...(S.plans || [])].reverse().find((p) => planCells(S, p).some(([x, y]) => x === c && y === r)) || null;
/** Ce qui gêne un plan aujourd'hui, ou null. Une route qui manque n'est pas un conflit : elle viendra. */
export function planClash(S, p) {
  if (p.k === 'b') { const e = placeError(S, p.type, p.c, p.r, 0, undefined, [p.w, p.h]); return e === 'acces' ? null : e; } const occ = occupancy(S); for (const [c, r] of planCells(S, p)) { const e = p.k === 'train' ? railError(S, c, r) : roadError(S, c, r, occ); if (e && !(p.k === 'road' && (e === 'eau' || e === 'roc'))) return e; } return null;
}
/** Rien à payer pour une case déjà bâtie : le plan s'efface là où la ville l'a rattrapé. */
export function tidyPlans(S) { if (!S.plans?.length) return; const roads = new Set(S.roads); const lots = new Set(S.lots); const rails = new Set(S.rails || []); const trams = new Set(S.trams || []); const done = { road: roads, lots, train: rails, tram: trams }; let hit = false; const next = S.plans.flatMap((p) => { if (p.k === 'b') { if (S.buildings.some((b) => b.type === p.type && b.c === p.c && b.r === p.r)) { hit = true; return []; } return [p]; } const left = p.cells.filter((k) => !done[p.k]?.has(k) || (p.k === 'road' && p.kind !== 'rue' && (S.roadKinds?.[k] || 'rue') !== p.kind)); if (left.length === p.cells.length) return [p]; hit = true; return left.length ? [{ ...p, cells: left }] : []; }); if (hit) S.plans = next; }
