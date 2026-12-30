// Copie de blocs : relever un rectangle de la ville, l'essayer ailleurs sur une copie, puis le poser.
// Ne copie jamais d'habitants, de stocks, de crédits ni de contrats : seulement ce que le joueur bâtit ou dessine,
// et chaque pose passe par les mêmes commandes et les mêmes règles que la pose à la main.
import { N, BUILDINGS } from './data.js';
import * as C from './commands.js';
import { compute } from './economy.js';
import { key, footprint, wideOf, tallOf, farms } from './world.js';
import { roadKind } from './roads.js';
import { editLots, lotKind, kindOpen } from './town.js';

const inBox = ([c0, r0, c1, r1], c, r) => c >= c0 && c <= c1 && r >= r0 && r <= r1;
const at = (k) => [k % N, Math.floor(k / N)];
/** Rectangle remis dans l'ordre, à partir de deux coins. */
export const boxOf = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];

/** Ce que contient le rectangle, en positions relatives à son coin. */
export function capture(S, box) {
  const [c0, r0, c1, r1] = box; const rel = (c, r) => ({ dc: c - c0, dr: r - r0 });
  const out = { w: c1 - c0 + 1, h: r1 - r0 + 1, buildings: [], roads: [], rails: [], trams: [], lots: [], omitted: [], open: 0 };
  const zoned = new Set(); const lots = new Set(S.lots || []);
  for (const b of S.buildings) {
    const cells = footprint(b.c, b.r, wideOf(b), tallOf(b)); const n = cells.filter(([c, r]) => inBox(box, c, r)).length;
    if (!n) continue;
    if (n < cells.length) { out.omitted.push({ type: b.type, why: 'bord' }); continue; }
    const d = BUILDINGS[b.type];
    // Une maison ne se copie pas avec ses habitants : sa parcelle devient une zone d'habitation du même type.
    if (b.type === 'residence') { for (const [c, r] of cells) { const k = key(c, r); zoned.add(k); out.lots.push({ ...rel(c, r), kind: b.to || b.lvl || lotKind(S, k) }); } continue; }
    if (d.fixed || d.auto) { out.omitted.push({ type: b.type, why: 'fixe' }); continue; }
    if (d.unique) { out.omitted.push({ type: b.type, why: 'unique' }); continue; }
    if (d.item || d.expo || d.civil) { out.omitted.push({ type: b.type, why: 'special' }); continue; }
    const item = { type: b.type, ...rel(b.c, b.r), turn: tallOf(b) > wideOf(b) ? 1 : 0, size: d.sizes ? wideOf(b) : 0 };
    if (farms(b)) item.plots = (b.plots || []).filter((k) => inBox(box, ...at(k))).map((k) => rel(...at(k)));
    out.buildings.push(item);
  }
  for (const k of lots) if (inBox(box, ...at(k)) && !zoned.has(k)) out.lots.push({ ...rel(...at(k)), kind: lotKind(S, k) });
  const roads = new Set(S.roads);
  for (const k of S.roads) {
    const [c, r] = at(k); if (!inBox(box, c, r)) continue;
    out.roads.push({ ...rel(c, r), kind: roadKind(S, k) });
    // Une rue qui sortait du rectangle sera coupée dans la copie : on le signale.
    for (const [x, y] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) if (!inBox(box, x, y) && roads.has(key(x, y))) { out.open += 1; break; }
  }
  for (const line of ['rails', 'trams']) for (const k of S[line] || []) if (inBox(box, ...at(k))) out[line].push(rel(...at(k)));
  return out;
}
export const isEmpty = (b) => !b.buildings.length && !b.roads.length && !b.lots.length && !b.rails.length && !b.trams.length;

/** Pose tout ce qui peut l'être dans `T`, et dit ce qui ne passe pas. */
function lay(T, block, c0, r0) {
  const cell = (x) => [c0 + x.dc, r0 + x.dr]; const inside = ([c, r]) => c >= 0 && r >= 0 && c < N && r < N;
  const out = { roads: [], buildings: [], lots: [], rails: [], skipped: [] };
  const skip = (what, why, pos) => out.skipped.push({ what, why, c: pos[0], r: pos[1] });
  const fresh = [];
  for (const x of block.roads) {
    const p = cell(x); if (!inside(p)) { skip('route', 'hors', p); continue; }
    if (T.roads.includes(key(...p))) continue;
    const done = C.editRoads(T, [p], true); if (done.n) { out.roads.push(p); fresh.push(x); } else skip('route', done.why || 'place', p);
  }
  for (const kind of new Set(fresh.map((x) => x.kind))) {
    if (kind === 'rue') continue; const cells = fresh.filter((x) => x.kind === kind).map(cell);
    const done = C.setRoadKind(T, cells, kind); if (done.error) skip(`voie_${kind}`, done.why || done.error, cells[0]);
  }
  for (const line of ['rails', 'trams']) for (const x of block[line]) {
    const p = cell(x); if (!inside(p)) { skip(line, 'hors', p); continue; }
    const done = C.editLine(T, line, [p], true); if (done.error) skip(line, done.why || done.error, p); else if (done.n) out.rails.push(p);
  }
  for (const x of block.buildings) {
    const p = cell(x); if (!inside(p)) { skip(x.type, 'hors', p); continue; }
    const done = C.build(T, x.type, p[0], p[1], x.turn, x.size);
    if (done.error) { skip(x.type, done.why || done.error, p); continue; }
    out.buildings.push({ id: done.b.id, type: x.type, c: p[0], r: p[1], w: wideOf(done.b), h: tallOf(done.b) });
    if (x.plots?.length) C.editPlots(T, done.b.id, x.plots.map(cell).filter(inside), true);
  }
  for (const kind of new Set(block.lots.map((x) => x.kind))) {
    const cells = block.lots.filter((x) => x.kind === kind).map(cell).filter(inside); const k = kindOpen(T, kind) ? kind : 1; const was = new Set(T.lots);
    editLots(T, cells, true);
    for (const p of cells) { const id = key(...p); if (was.has(id)) continue; if (T.lots.includes(id)) { out.lots.push(p); if (k > 1) T.kinds = { ...T.kinds, [id]: k }; } else skip('zone', 'place', p); }
  }
  return out;
}

const copyOf = (S) => { const { flow, lands, root, undo, ...rest } = S; const T = structuredClone(rest); T.undo = null; if (S.land) T.root = root; else T.lands = lands; T.flow = compute(T); return T; };
const RICH = 1e9;
/** L'essai, sur une copie : ce qui passerait, ce qui serait laissé, et le prix exact. La ville n'est pas touchée. */
export function preview(S, block, c0, r0) {
  const T = copyOf(S); T.credits = RICH; for (const r of Object.keys(T.stock)) T.stock[r] += RICH;
  const before = { credits: T.credits, stock: { ...T.stock } };
  const done = lay(T, block, c0, r0);
  const cost = Math.max(0, Math.round(before.credits - T.credits));
  const mats = Object.fromEntries(Object.entries(before.stock).map(([r, q]) => [r, Math.round(q - T.stock[r])]).filter(([, q]) => q > 0));
  const count = done.roads.length + done.buildings.length + done.lots.length + done.rails.length;
  return { ...done, cost, mats, count, pay: C.canPay(S, cost, mats) };
}

/** Pose pour de bon les éléments valides, après un nouvel essai. Jamais une partie choisie faute d'argent. */
export function paste(S, block, c0, r0) {
  const p = preview(S, block, c0, r0);
  if (!p.count) return { error: 'vide' };
  if (p.pay.error) return p.pay;
  const was = { roads: S.roads, roadKinds: S.roadKinds, structures: S.structures, rails: S.rails, trams: S.trams, lots: S.lots, kinds: S.kinds, credits: S.credits, stock: { ...S.stock }, last: S.nextId };
  const done = lay(S, block, c0, r0);
  S.undo = { block: { ...was, paid: was.credits - S.credits, used: Object.fromEntries(Object.entries(was.stock).map(([r, q]) => [r, q - (S.stock[r] || 0)]).filter(([, q]) => q > 0)), ids: done.buildings.map((b) => b.id) } };
  S.flow = compute(S);
  return { ok: true, ...done };
}

/** Retire d'un coup le bloc posé en dernier : remboursement intégral, tant qu'aucune autre action ne l'a suivi. */
export function unpaste(S) {
  const u = S.undo?.block; if (!u) return { error: 'rien' };
  if (S.buildings.some((b) => u.ids.includes(b.id) && b.lvl > 1 && b.type !== 'residence')) return { error: 'rien' };
  S.buildings = S.buildings.filter((b) => !u.ids.includes(b.id) && !(b.type === 'residence' && b.id >= u.last));
  for (const k of ['roads', 'roadKinds', 'structures', 'rails', 'trams', 'lots', 'kinds']) S[k] = u[k];
  S.credits += u.paid; for (const [r, q] of Object.entries(u.used)) S.stock[r] += q;
  S.undo = null; C.relink(S); S.flow = compute(S);
  return { ok: true };
}
