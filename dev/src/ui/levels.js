// Liste de tous les bâtiments avec leur niveau.
import { BUILDINGS, CATS, MAX_LEVEL } from '../core/data.js';
import * as E from '../core/economy.js';
import * as C from '../core/commands.js';
import { t, num, signed } from '../core/i18n.js';
import { ic } from './icons.js';
import { btn, iconOf } from './panels.js';

/** Prix pour monter tout un type d'un niveau. */
function groupLine(S, type) {
  const can = C.canUpgradeAll(S, type); if (can.error === 'max') return ''; if (can.error === 'recherche') return `<p class="hintt">${t('lv_all_no', { x: t(can.tech) })}</p>${btn('tech', t('research'), { v: can.tech, cls: 'soft wide', icon: 'research' })}`; const p = can.plan || C.groupPlan(S, type);
  return `${Object.keys(p.mats).length ? `<p class="meta mats"><span>${t('needs_mats')}</span>${Object.entries(p.mats).map(([r, q]) => `<button type="button" class="${S.stock[r] < q ? 'neg' : ''}" data-a="res" data-v="${r}">${ic(r)}${num(q)}</button>`).join('')}</p>` : ''}${btn('upall', t('ls_go', { n: num(p.cost) }), { v: type, cls: can.error ? 'soft wide' : 'main wide', icon: 'up', off: !!can.error })}`;
}
/** État d'un atelier ou d'un service : 'stop', 'slow', 'ok', ou null pour ce qui ne travaille pas (maison, monument, parc). */
export function stateOf(S, b) {
  const d = E.def(b); if (d.fixed || d.homes || d.item || d.expo || d.monument || d.shop || (d.poll < 0 && !d.out)) return null;
  if (b.far || b.dry || b.trip || b.hurt || b.susp || b.paused || (b.plots && !b.plots.length)) return 'stop';
  const f = S.flow?.b.get(b.id); if (!f) return 'ok'; const c = f.causes.filter((x) => x.k !== 'demande' && x.v < 0.95); if (!c.length) return 'ok'; return Math.min(...c.map((x) => x.v)) < 0.02 ? 'stop' : 'slow';
}
const FILTERS = { tous: () => true, stop: (S, b) => stateOf(S, b) === 'stop', slow: (S, b) => stateOf(S, b) === 'slow' };
/** Tous les bâtiments, rangés par type. Le filtre montre d'abord ce qui ne va pas, avec le nombre de chaque cas. */
export function listPage(S, ui) {
  const all = S.buildings.filter((b) => !E.def(b).fixed && b.type !== 'residence'); if (!all.length) return `<p class="hintt">${t('ls_none')}</p>`; const cur = FILTERS[ui.show] ? ui.show : 'tous';
  const bar = `<div class="chips lfilt" role="group" aria-label="${t('lp_filter')}">${[['tous', 'lp_all'], ['stop', 'lp_stop'], ['slow', 'lp_slow']].map(([k, n]) => `<button type="button" data-a="show" data-v="${k}" aria-pressed="${cur === k}">${t(n)} <b>${num(all.filter((b) => FILTERS[k](S, b)).length)}</b></button>`).join('')}</div>`;
  const by = new Map(); for (const b of all) if (FILTERS[cur](S, b)) (by.get(b.type) || by.set(b.type, []).get(b.type)).push(b); if (!by.size) return `${bar}<p class="hintt">${t('lp_empty')}</p>`;
  const bad = (l) => { const n = l.filter((b) => stateOf(S, b) === 'stop').length; const m = l.filter((b) => stateOf(S, b) === 'slow').length; return n ? `<small class="neg">${num(n)} ${t('lp_state_stop')}</small>` : m ? `<small class="mid">${num(m)} ${t('lp_state_slow')}</small>` : ''; };
  const rank = (k) => CATS.indexOf(BUILDINGS[k].cat); return `${bar}<p class="hintt">${t('ls_d')}</p><ul class="rows tap blist">${[...by].sort((a, b) => rank(a[0]) - rank(b[0]) || b[1].length - a[1].length).map(([k, l]) => {
    const on = ui.kind === k || by.size === 1; const lo = Math.min(...l.map((b) => b.lvl)); const hi = Math.max(...l.map((b) => b.lvl)); const flat = E.def(l[0]).monument || E.def(l[0]).unique;
    return `<li class="${on ? 'open' : ''}"><button type="button" data-a="kind" data-v="${k}" aria-expanded="${on}">${ic(iconOf(l[0]))}<span>${t(k)}${l.length > 1 ? ` ×${l.length}` : ''}${bad(l)}</span><b>${flat ? '' : lo === hi ? t('level10', { n: lo }) : t('from_to', { a: lo, b: hi })}</b></button>${on ? `<div class="ctr"><div class="each">${l.sort((a, b) => a.lvl - b.lvl).map((b) => `<button type="button" class="${stateOf(S, b) === 'stop' ? 'bad' : pending(b).length ? 'pick' : ''}" data-a="select" data-v="${b.id}" aria-label="${t(k)}, ${t('level10', { n: b.lvl })}">${ic(b.far ? 'route' : pending(b).length ? 'etoile' : iconOf(b))}<b>${flat ? '' : b.lvl}</b></button>`).join('')}</div>${flat ? '' : groupLine(S, k)}</div>` : ''}</li>`;
  }).join('')}</ul>`;
}
