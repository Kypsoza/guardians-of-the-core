// Hauteur d'un quartier et immeubles : quatre maisons de 40 places, voisines et du même type, peuvent devenir une résidence de 200 places,
// puis une tour de 240. Les habitants paient. Personne ne part, personne ne change de métier, et rien ne se fait si le joueur a gardé la taille.
import { N, JOBS } from './data.js';
import { key, wideOf, tallOf, around } from './world.js';
import { openMap } from './ten.js';
import { roadKind } from './roads.js';
import { hoodsOf } from './gaps.js';
import { homesOf, reserveOf } from './economy.js';

/** Taille la plus haute permise : 1 à 4 pour une maison, 5 une résidence, 6 une tour. */
export const HEIGHTS = { bas: 2, moyen: 4, libre: 6 };
export const HEIGHT_KEYS = Object.keys(HEIGHTS);
/** `fund` : coût payé par les habitants ; `pay` : crédits par habitant et par minute ; `avenue` : une avenue au pied accélère, une fois ; `mats` : matériaux par minute si le joueur les autorise, `quick` : gain de temps alors. */
export const RISE = { fund: { 5: 2400, 6: 3600 }, pay: 1.5, avenue: 1.4, mats: { beton: 3, acier: 1 }, quick: 1.8 };
const SHAPES = [{ w: 4, h: 4, at: [[0, 0], [2, 0], [0, 2], [2, 2]] }, { w: 8, h: 2, at: [[0, 0], [2, 0], [4, 0], [6, 0]] }, { w: 2, h: 8, at: [[0, 0], [0, 2], [0, 4], [0, 6]] }];

/** Règle d'une case. Une ville d'avant la 1.0 garde ses maisons basses tant que le joueur n'a rien choisi. */
export const heightAt = (S, k) => S.zonePolicies?.[k] || (openMap(S) ? 'libre' : 'moyen');
export const capOf = (S, b) => HEIGHTS[heightAt(S, key(b.c, b.r))];
/** Règle la hauteur de tout un quartier. Une maison déjà plus haute reste comme elle est. */
export function setHeight(S, at, v) {
  const h = hoodsOf(S).find((x) => x.cells.has(+at)); if (!h || !HEIGHTS[v]) return { error: 'type' }; const base = openMap(S) ? 'libre' : 'moyen'; const now = { ...S.zonePolicies }; for (const k of h.cells) if (v === base) delete now[k]; else now[k] = v; S.zonePolicies = now;
  if (S.rise && !stillOk(S, S.rise)) delete S.rise; return { ok: true };
}
/** Une règle suit sa parcelle : effacer la parcelle efface la règle. */
export function tidyHeights(S) { const Z = S.zonePolicies; if (!Z) return; const ks = Object.keys(Z); if (!ks.length) return; const lots = new Set(S.lots); if (ks.every((k) => lots.has(+k))) return; S.zonePolicies = Object.fromEntries(ks.filter((k) => lots.has(+k)).map((k) => [k, Z[k]])); }
export const isTower = (b) => (b.size || 1) >= 5;
const ripe = (S, b) => b.type === 'residence' && b.size === 4 && !b.hold && !b.far && !b.to && !b.room && b.act === b.lvl && capOf(S, b) >= 6;
/** Prochain immeuble possible : quatre maisons à réunir, ou une résidence à surélever. */
export function nextRise(S, kinds = null) {
  if (S.land) return null; const at = new Map(); for (const b of S.buildings) if (ripe(S, b)) at.set(key(b.c, b.r), b); const good = (b) => !kinds || kinds.includes(b.lvl); const list = [];
  for (const b of S.buildings) if (b.type === 'residence' && b.size === 5 && !b.hold && !b.far && !b.fill && capOf(S, b) >= 6 && good(b)) list.push({ to: 6, ids: [b.id], c: b.c, r: b.r, w: wideOf(b), h: tallOf(b) });
  for (const b of at.values()) if (good(b)) for (const s of SHAPES) { const l = s.at.map(([x, y]) => (b.c + x < N && b.r + y < N ? at.get(key(b.c + x, b.r + y)) : null)); if (l.every((x) => x && x.lvl === b.lvl)) list.push({ to: 5, ids: l.map((x) => x.id), c: b.c, r: b.r, w: s.w, h: s.h }); }
  return list.sort((a, b) => +avenue(S, b) - +avenue(S, a) || b.to - a.to || a.ids[0] - b.ids[0])[0] || null;
}
const avenue = (S, p) => around(p.c, p.r, p.w, p.h).some(([c, r]) => roadKind(S, key(c, r)) === 'avenue');
const find = (S, id) => S.buildings.find((b) => b.id === id);
function stillOk(S, p) { return p.ids.every((id) => { const b = find(S, id); return b && !b.hold && !b.far && capOf(S, b) >= 6 && (p.to === 6 ? b.size === 5 : b.size === 4 && b.lvl === p.kind); }); }
/** Bâtiments une fois le projet fini, pour prévoir l'effet des quarante places en plus. */
export const afterRise = (S, p) => { const b = find(S, p.ids[0]); return [...S.buildings.filter((x) => !p.ids.includes(x.id)), { ...b, size: p.to, c: p.c, r: p.r, w: p.w, h: p.h }]; };
export function startRise(S, p) { S.rise = { ...p, kind: find(S, p.ids[0]).lvl, fund: 0, need: RISE.fund[p.to], at: S.time }; return S.rise; }
/** Le projet avance avec l'épargne de ses habitants. Avec des matériaux de la ville, il va plus vite, mais s'arrête s'ils manquent. */
export function rise(S, dt, push) {
  const p = S.rise; if (!p) return; if (!stillOk(S, p)) { delete S.rise; return; } const m = dt / 60; let speed = 1; delete p.why;
  if (p.mats) { const need = Object.entries(RISE.mats).map(([r, q]) => [r, q * m]); const short = need.find(([r, q]) => S.stock[r] - (S.aside?.[r] || 0) - reserveOf(S, r) < q); if (short) { p.why = short[0]; return; } for (const [r, q] of need) S.stock[r] -= q; speed = RISE.quick; }
  const n = p.ids.reduce((a, id) => a + homesOf(find(S, id)), 0) * S.occ; p.fund += n * RISE.pay * m * speed * (avenue(S, p) ? RISE.avenue : 1); if (p.fund < p.need) return;
  const b = find(S, p.ids[0]); const was = p.ids.reduce((a, id) => a + homesOf(find(S, id)), 0); const who = p.ids.map((id) => find(S, id)); S.buildings = S.buildings.filter((x) => x === b || !who.includes(x)); Object.assign(b, { size: p.to, c: p.c, r: p.r, w: p.w, h: p.h, fill: was }); delete b.room; delete S.rise; S.undo = null; push('immeuble', { id: b.id, to: p.to, kind: JOBS[b.lvl - 1] });
}
export function riseMats(S, on) { if (!S.rise) return { error: 'type' }; if (on) S.rise.mats = true; else delete S.rise.mats; return { ok: true }; }
/** Un immeuble neuf se remplit peu à peu, au rythme de la ville. */
export function fillTowers(S) { const b = S.buildings.find((x) => x.fill); if (!b) return false; b.fill += 10; if (b.fill >= homesOf({ ...b, fill: 0 })) delete b.fill; return true; }
/** Pourquoi une maison mûre ne peut pas rejoindre ses voisines : 'hauteur', 'tenu', 'voisins' ou null. */
export function riseWhy(S, b) { if (capOf(S, b) < 6) return 'hauteur'; if (b.hold) return 'tenu'; if ((b.size || 1) < 4) return 'taille'; const p = nextRise({ ...S, buildings: S.buildings.map((x) => x) }, [b.lvl]); const mine = p?.ids.includes(b.id); return mine || SHAPES.some((s) => s.at.some(([dx, dy]) => s.at.every(([x, y]) => { const o = S.buildings.find((q) => q.type === 'residence' && q.c === b.c - dx + x && q.r === b.r - dy + y); return o && ripe(S, o) && o.lvl === b.lvl; }))) ? null : 'voisins'; }
