// Choix et surprises de la ville (0.6.13) : façon de bâtir une étape, spécialité d'un quartier, demandes des habitants.
// Rien n'est obligatoire : sans choix, la partie continue comme avant.
import { BUILDINGS, STAGES, WAYS, stageAt, N } from './data.js';
import { seasonOf } from './chapters.js';
import { key, wideOf, tallOf, footprint } from './world.js';

const no = (error, data) => ({ error, ...data }); const on = (b) => !b.far && !b.paused && !b.susp && !b.raw;

// --- Façon de bâtir une étape du chantier : se choisit au début, puis reste jusqu'au bout
export const WAY_UNTIL = 0.25; // au-delà de cette part livrée, il est trop tard pour changer de méthode
const partOf = (S) => { const l = Object.entries(stageAt(S)?.need || {}); return l.length ? l.reduce((n, [r, q]) => n + Math.min(1, (S.site[r] || 0) / q), 0) / l.length : 0; };
/** 'choix' : à prendre maintenant, 'pris' : déjà choisi, '' : rien à montrer. */
export function wayState(S) { if (S.land || S.prep != null) return ''; const id = STAGES[S.stage]?.id; if (!WAYS[id]) return ''; if (S.plan?.[id]) return 'pris'; return partOf(S) <= WAY_UNTIL ? 'choix' : ''; }
export function pickWay(S, w) { const id = STAGES[S.stage]?.id; if (wayState(S) !== 'choix' || !WAYS[id][w]) return no('type'); S.plan = { ...S.plan, [id]: w }; return { ok: true, id }; }
const wayPerks = (S) => { const l = []; if (S.plan) STAGES.forEach((st, i) => { const o = WAYS[st.id]?.[S.plan[st.id]]; if (o) l.push(S.stage > i ? o.keep : S.stage === i ? o.perk : null); }); return l; };

// --- Quartiers : les parcelles qui se touchent, même de part et d'autre d'une rue, forment un seul quartier
/** `need` : ce qu'il faut à côté ; `perk` : effet si toute la ville vit dans ce genre de quartier. */
export const HOODS = {
  industriel: { need: 1, near: (b) => BUILDINGS[b.type].cat === 'industrie', perk: { usines: 0.12, extraction: 0.06, joie: -8 } },
  etudiant: { need: 1, near: (b) => ['ecole', 'labo', 'institut', 'universite', 'campus'].includes(b.type), perk: { savoir: 0.3, usines: -0.03 } },
  calme: { need: 2, near: (b) => b.type === 'parc', perk: { joie: 12, ventes: -0.04 } },
};
export const HOOD_KEYS = Object.keys(HOODS); export const HOOD_FROM = 2; export const HOOD_MIN = 3; const REACH = 12;
const blocks = new WeakMap(); // un découpage par liste de parcelles : la liste est remplacée à chaque tracé
/** Quartiers de la ville : [{ at: case d'ancrage, cells }]. */
export function hoodsOf(S) {
  const had = blocks.get(S.lots); if (had) return had; const left = new Set(S.lots); const list = [];
  for (const k of S.lots) {
    if (!left.delete(k)) continue; const cells = new Set([k]); const q = [k];
    while (q.length) { const n = q.pop(); const c = n % N; const r = (n - c) / N; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const a = c + x; const b = r + y; if (a < 0 || b < 0 || a >= N || b >= N) continue; const m = key(a, b); if (left.delete(m)) { cells.add(m); q.push(m); } } }
    list.push({ at: k, cells });
  }
  blocks.set(S.lots, list); return list;
}
export const hoodAt = (S, c, r) => { const k = key(c, r); return hoodsOf(S).find((h) => h.cells.has(k)) || null; };
/** Case où la spécialité de ce quartier est rangée, ou undefined. */
const mark = (S, h) => (S.hoods ? Object.keys(S.hoods).find((k) => h.cells.has(+k)) : undefined);
export const kindOf = (S, h) => { const k = h && mark(S, h); return k === undefined || !k ? '' : S.hoods[k]; };
/** Genre du quartier d'une maison : sert au dessin, donc sans recalcul inutile. */
export const kindAt = (S, b) => (S.hoods && b.type === 'residence' ? kindOf(S, hoodAt(S, b.c, b.r)) : '');
const homesIn = (S, h) => S.buildings.filter((b) => b.type === 'residence' && h.cells.has(key(b.c, b.r)));
/** Bilan d'un quartier : ses maisons, sa part de la ville, et si ce qu'il lui faut est assez près. */
export function hoodInfo(S, h, kind = kindOf(S, h)) {
  const mine = homesIn(S, h); const all = S.buildings.filter((b) => b.type === 'residence').length || 1; const d = HOODS[kind]; let near = 0; if (d && mine.length) for (const b of S.buildings) if (on(b) && !BUILDINGS[b.type].partner && d.near(b) && mine.some((x) => Math.hypot(x.c - b.c, x.r - b.r) <= REACH)) near += 1;
  return { homes: mine.length, share: mine.length / all, near, ok: !!d && near >= d.need };
}
export const hoodsOpen = (S) => !S.land && S.stage >= HOOD_FROM && S.stage != null;
export const hoodCost = (S, h) => (kindOf(S, h) ? 200 + 100 * S.stage : 0);
export function setHood(S, at, kind) {
  const h = hoodsOf(S).find((x) => x.cells.has(+at)); if (!h || !hoodsOpen(S) || (kind && !HOODS[kind]) || kindOf(S, h) === kind) return no('type'); if (kind && homesIn(S, h).length < HOOD_MIN) return no('type');
  const cost = kind ? hoodCost(S, h) : 0; if (S.credits < cost) return no('credits', { lack: Math.ceil(cost - S.credits) }); S.credits -= cost;
  S.hoods = Object.fromEntries(Object.entries(S.hoods || {}).filter(([k]) => !h.cells.has(+k))); if (kind) S.hoods[h.at] = kind; if (!Object.keys(S.hoods).length) delete S.hoods; return { ok: true };
}
export const scaled = (p, n) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v * n]));
/** Effet d'un quartier selon sa part de la ville. L'université double les quartiers étudiants. */
export const hoodGain = (S, kind, share) => scaled(HOODS[kind].perk, share * (kind === 'etudiant' && count(S, 'universite') ? 2 : 1));
function hoodPerks(S) { if (!S.hoods) return []; const out = []; for (const h of hoodsOf(S)) { const kind = kindOf(S, h); if (!kind) continue; const i = hoodInfo(S, h, kind); if (i.ok) out.push(hoodGain(S, kind, i.share)); } return out; }

// --- Loisirs : une plage plaît surtout en été, et des lieux variés plaisent plus qu'un seul en grand
const SUN = [1.1, 1.7, 0.8, 0.4]; // printemps, été, automne, hiver
export const funOf = (S, type) => (BUILDINGS[type].fun || 0) * (BUILDINGS[type].sun ? SUN[seasonOf(S)] : 1);
export const variety = (S) => Math.min(6, Math.max(0, new Set(S.buildings.filter((b) => BUILDINGS[b.type]?.fun && on(b)).map((b) => (BUILDINGS[b.type].start ? 'machine' : b.type))).size - 1) * 2);

// --- Habitants : chacun a son histoire, une demande, puis des nouvelles une fois aidé
const count = (S, type) => S.buildings.filter((b) => b.type === type && on(b)).length; const near = (S, b, type, d) => S.buildings.some((x) => x.type === type && on(x) && Math.hypot(x.c + wideOf(x) / 2 - b.c - 1, x.r + tallOf(x) / 2 - b.r - 1) <= d);
/** `if` : quand la demande a un sens ; `ok` : ce qui la satisfait ; `give` : ce qu'il faut offrir soi-même ; `cr`, `pr` : remerciement. */
export const FOLK = {
  lea: { from: 1, ok: (S, b) => near(S, b, 'parc', 7), build: 'parc', cr: 3 },
  paulette: { from: 1, give: { repas: 60 }, cr: 5 },
  nadia: { from: 4, ok: (S) => count(S, 'clinique') > 0 && S.sat.sante >= 0.95, build: 'clinique', cr: 5 },
  hugo: { from: 2, ok: (S) => (S.scores?.soudure?.[0] || 0) >= 2, game: 'soudure', pr: 4 },
  gaston: { from: 3, ok: (S) => count(S, 'parc') >= Math.min(8, 3 + Math.floor(S.stage / 2)), build: 'parc', cr: 4 },
  sami: { from: 6, ok: (S) => S.hoods && hoodsOf(S).some((h) => kindOf(S, h) === 'etudiant' && hoodInfo(S, h).ok), pr: 6 },
  rose: { from: 5, ok: (S) => count(S, 'cinema') > 0, build: 'cinema', cr: 7 },
  enzo: { from: 6, ok: (S) => count(S, 'stade') > 0, build: 'stade', cr: 12 },
  marin: { from: 4, ok: (S) => count(S, 'plage') > 0, build: 'plage', cr: 6 },
  olga: { from: 7, give: { electronique: 40, outils: 40 }, pr: 9 },
};
/** Leur histoire continue (0.7) : un deuxième puis un troisième chapitre, plus tard. */
export const FOLK_NEXT = {
  lea: [{ from: 6, ok: (S) => count(S, 'ecole') > 0, build: 'ecole', cr: 5 }, { from: 9, give: { mobilier: 40, verre: 30 }, pr: 6 }], paulette: [{ from: 4, ok: (S) => count(S, 'marche') >= 2, build: 'marche', cr: 5 }, { from: 7, give: { repas: 150, ble: 100 }, cr: 9 }],
  nadia: [{ from: 6, give: { medicaments: 15 }, cr: 7 }, { from: 8, ok: (S) => S.buildings.some((b) => b.type === 'clinique' && b.lvl >= 6 && on(b)), cr: 12 }], hugo: [{ from: 5, give: { acier: 60, outils: 20 }, pr: 5 }, { from: 8, ok: (S) => (S.scores?.levage?.[0] || 0) >= 2, game: 'levage', pr: 8 }],
  gaston: [{ from: 5, give: { bois: 80, pierre: 80 }, cr: 5 }, { from: 8, ok: (S) => (S.joy ?? 0) >= 80, cr: 10 }], sami: [{ from: 8, ok: (S) => count(S, 'institut') > 0, build: 'institut', pr: 8 }, { from: 10, ok: (S) => S.techs.includes('quantique1'), pr: 10 }],
  rose: [{ from: 6, give: { vetements: 60, mobilier: 30 }, cr: 7 }, { from: 9, ok: (S) => (S.scores?.artifice?.[0] || 0) >= 2, game: 'artifice', cr: 12 }], enzo: [{ from: 7, ok: (S) => (S.scores?.penalty?.[0] || 0) >= 2, game: 'penalty', cr: 8 }, { from: 9, give: { vetements: 80, medicaments: 15 }, cr: 14 }],
  marin: [{ from: 6, give: { bois: 60, plastique: 30 }, cr: 7 }, { from: 8, ok: (S) => count(S, 'quai') > 0, build: 'quai', cr: 10 }], olga: [{ from: 9, give: { pieces: 30, terres: 20 }, pr: 10 }, { from: 11, ok: (S) => count(S, 'institut') >= 2, build: 'institut', pr: 14 }],
};
/** Une histoire ne force jamais un mini-jeu : la même demande peut se régler avec un cadeau. */
export const INSTEAD = { soudure: { acier: 25 }, levage: { poutre: 20, outils: 15 }, artifice: { repas: 150, verre: 25 }, penalty: { vetements: 40, mobilier: 20 } };
export const insteadOf = (S, k) => INSTEAD[wantOf(S, k).game] || null;
export const FOLK_REST = 2400;
/** Chapitre en cours d'un habitant (1 à 3) et ce qu'il demande. */
export const chapterOf = (S, k) => S.folk?.[k]?.ch || 1; export const wantOf = (S, k) => (chapterOf(S, k) > 1 ? FOLK_NEXT[k][chapterOf(S, k) - 2] : FOLK[k]);
export const FOLK_KEYS = Object.keys(FOLK); export const FOLK_EVERY = 1500; const JOY = 1; // bonheur gagné pour toujours, par habitant aidé
export const homeOf = (S, k) => { const f = S.folk?.[k]; return f && (S.buildings.find((b) => b.id === f.home) || S.buildings.find((b) => b.type === 'residence')); };
export const folkNow = (S) => (S.folk ? FOLK_KEYS.find((k) => S.folk[k] && !S.folk[k].done) : null) || null;
const met = (S, k, b, d = wantOf(S, k)) => !!(d.ok && d.ok(S, b));
/** La demande peut-elle être close maintenant ? */
export function folkState(S, k) { const d = wantOf(S, k); const f = S.folk?.[k]; if (!f) return 'loin'; if (f.done) return 'aide'; if (d.give) return Object.entries(d.give).every(([r, q]) => S.stock[r] >= q) ? 'pret' : 'attend'; const b = homeOf(S, k); return b && met(S, k, b) ? 'pret' : 'attend'; }
/** Un habitant se présente : jamais pour demander ce qui existe déjà. */
export function folkComes(S, rand) {
  if (S.land || folkNow(S) || S.time < (S.nextFolk ??= S.time + 600)) return null; const homes = S.buildings.filter((b) => b.type === 'residence' && !b.far); if (homes.length < HOOD_MIN) return null; const home = homes[Math.floor(rand() * homes.length)];
  const k = FOLK_KEYS.find((x) => !S.folk?.[x] && S.stage >= FOLK[x].from && !met(S, x, home) && (x !== 'marin' || S.buildings.length > 20)); const old = FOLK_KEYS.find((x) => { const f = S.folk?.[x]; const n = f?.done && FOLK_NEXT[x][chapterOf(S, x) - 1]; return n && S.stage >= n.from && S.time >= f.done + FOLK_REST && !met(S, x, homeOf(S, x), n); });
  if (old && (!k || (S.folkTurn = !S.folkTurn))) { const f = S.folk[old]; S.folk[old] = { at: S.time, home: f.home, ch: chapterOf(S, old) + 1, n: f.n || 1 }; return old; } if (!k) { S.nextFolk = S.time + 300; return null; }
  S.folk = { ...S.folk, [k]: { at: S.time, home: home.id } }; return k;
}
export function helpFolk(S, k, unit, gift = false) {
  const d = wantOf(S, k); const other = gift && !S.folk?.[k]?.done ? insteadOf(S, k) : null; if (other ? !S.folk?.[k] || !Object.entries(other).every(([r, q]) => S.stock[r] >= q) : folkState(S, k) !== 'pret') return no('type'); for (const [r, q] of Object.entries(other || d.give || {})) S.stock[r] -= q; const cr = Math.round((d.cr || 0) * unit); const pr = d.pr ? d.pr * (3 + 3 * S.stage) : 0; S.credits += cr; S.pr += pr; S.folk[k] = { ...S.folk[k], done: S.time, n: chapterOf(S, k) }; S.nextFolk = S.time + FOLK_EVERY; return { ok: true, cr, pr };
}
const folkPerks = (S) => { const n = S.folk ? FOLK_KEYS.reduce((a, k) => a + (S.folk[k]?.n || (S.folk[k]?.done ? 1 : 0)), 0) : 0; return n ? [{ joie: n * JOY }] : []; };
export const gapPerks = (S) => (S.land ? [] : [...wayPerks(S), ...hoodPerks(S), ...folkPerks(S)]);
export const cellsOf = (b) => footprint(b.c, b.r, wideOf(b), tallOf(b));
