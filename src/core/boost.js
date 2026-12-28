// Combien de temps reste-t-il, qu'est-ce qui retient un bâtiment, et que donnerait chaque amélioration ? Lecture seule : les essais se jouent sur une copie de la ville.
// Aucun texte ici (ui/flows.js). Une estimation vaut tant que les entrées et les sorties ne changent pas.
import { RES } from './data.js';
import { def, running, capFor, reserveOf } from './economy.js';
import { canUpgrade, upgradePrice, upgradeMats, canPay, forecastPause, forecastUpgrade, forecastBuild } from './commands.js';
import { bottleneck, makerOf, hasLand, groundOf } from './goals.js';


const EPS = 0.05;
/** Ce qui entre, ce qui sort et ce qui reste d'une ressource. `min` : minutes de jeu avant la fin du stock, ou null s'il ne baisse pas. `lent` : ce que les convois provisoires apportent chaque minute. `safe` : minutes avant d'atteindre la réserve. */
export function runway(S, r) {
  const F = S.flow.r[r]; const stock = Math.max(0, S.stock[r]); const top = capFor(S, r); const held = RES[r].part ? 0 : Math.max(reserveOf(S, r), S.aside?.[r] || 0); const free = Math.max(0, stock - held); const lent = RES[r].part ? 0 : S.lend?.rate[r] || 0; const net = F.made + lent - F.used; const full = Number.isFinite(top) && stock >= top - 0.5;
  const min = net < -EPS ? stock / -net : null; return { stock, held, free, lent, made: F.made, used: F.used, ask: Math.min(RES[r].part ? F.want : F.ask, 9999), net, full, top, min, safe: net < -EPS && free > 0.5 ? free / -net : null, fill: net > EPS && !full && Number.isFinite(top) ? (top - stock) / net : null };
}

/** Marche d'un bâtiment, en un mot, avec sa cause principale : { k: 'marche' | 'lent' | 'attente' | 'arret', x, cause }. */
export function health(S, b) {
  if (b.far) return { k: 'arret', x: 0, cause: { k: 'route' } }; for (const k of ['trip', 'hurt', 'susp', 'dry']) if (b[k]) return { k: 'arret', x: 0, cause: { k } }; if (b.paused) return { k: 'arret', x: 0, cause: { k: 'pause' } }; if (b.plots && !b.plots.length) return { k: 'arret', x: 0, cause: { k: 'champs' } };
  const f = S.flow.b.get(b.id); const calm = (f?.causes || []).find((c) => c.k === 'place' || c.k === 'demande'); if (!f) return { k: 'marche', x: 1 }; const bad = (f.causes || []).filter((c) => c.k !== 'demande' && c.k !== 'place' && c.v < 0.95).sort((a, c) => a.v - c.v)[0]; if (bad) return { k: bad.v < 0.02 ? 'arret' : 'lent', x: f.x, cause: bad };
  return calm && f.x < 0.97 ? { k: 'attente', x: f.x, cause: calm } : { k: 'marche', x: f.x };
}

/** Effet d'un essai sur la ressource et sur le budget. */
const effect = (r, f) => ({ made: f.base.r[r].made, then: f.flow.r[r].made, gain: f.net });
/** Améliorations possibles d'une production, chacune essayée sur une copie. `sure` : la hausse apparaît dans l'essai ; sinon la capacité monte mais autre chose retient. Les plus utiles d'abord. */
export function boosts(S, r) {
  if (RES[r].part || RES[r].danger) return []; const own = S.buildings.filter((b) => def(b).out?.[r] && !b.far); const out = [];
  const add = (k, o, f) => { const e = effect(r, f); out.push({ k, ...o, ...e, sure: e.then > e.made + Math.max(EPS, e.made * 0.02) }); };
  const idle = own.find((b) => !running(b)); if (idle) add('relance', { id: idle.id, type: idle.type, cost: 0, mats: {}, can: { ok: true } }, forecastPause(S, idle.id));
  const up = own.filter((b) => running(b) && ['max', 'type'].indexOf(canUpgrade(S, b).error) < 0).sort((a, b) => a.lvl - b.lvl)[0]; if (up) add('niveau', { id: up.id, type: up.type, lvl: up.lvl, cost: upgradePrice(up), mats: upgradeMats(up), can: canUpgrade(S, up) }, forecastUpgrade(S, up.id));
  const type = makerOf(S, r); if (type && !def({ type }).partner && !def({ type }).unique && (def({ type }).from || 0) <= S.stage && (!groundOf(type) || hasLand(S, groundOf(type)))) { const d = def({ type }); add('batir', { type, cost: d.cost || 0, mats: d.mats || {}, can: canPay(S, d.cost || 0, d.mats || {}) }, forecastBuild(S, type)); }
  return out.sort((a, b) => (b.sure - a.sure) || (b.then - a.then));
}
/** Premier maillon à regarder quand la ville demande plus qu'elle ne fabrique : le remède de goals.js, ou null. */
export const weak = (S, r) => { const F = S.flow.r[r]; const ask = Math.min(RES[r].part ? F.want : F.ask, 9999); return F.made < ask * 0.98 - EPS ? bottleneck(S, r) : null; };
