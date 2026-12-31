// Spécialités d'un bâtiment, et liste de tous les bâtiments avec leur niveau.
import { markLine } from './marks.js';
import { BUILDINGS, CATS, MAX_LEVEL } from '../core/data.js';
import * as E from '../core/economy.js';
import * as C from '../core/commands.js';
import { choices, pending, EXTRA, SPEC_AT } from '../core/levels.js';
import { t, num, signed } from '../core/i18n.js';
import { ic } from './icons.js';
import { btn, iconOf } from './panels.js';

const about = (type, k) => t(`sq_${k}`, { x: EXTRA[type] ? t(`r_${EXTRA[type]}`).toLowerCase() : '' });
const wayBox = (S, b, at, ui) => {
  const cur = b.spec?.[at]; return `<div class="box spec ${cur ? '' : 'new'}"><b>${t('sp_t', { n: at })}</b>${cur ? '' : `<p>${t('sp_pick')}</p>`}${choices(b.type, at).map((k) => { const f = !cur && ui.specs?.[k]; return `<div class="way ${cur === k ? 'on' : ''}"><b>${cur === k ? ic('check') : ''}${t(`sp_${k}`)}</b><p>${about(b.type, k)}</p>${markLine(`spec:${k}`, cur === k)}${f && Math.round(f.after) !== Math.round(S.flow.net) ? `<small>${t('sp_net', { a: signed(S.flow.net), b: signed(f.after) })}</small>` : ''}${cur === k ? '' : btn('spec', cur ? t('sp_swap', { n: num(C.respecPrice(b)) }) : t('sp_go'), { v: b.id, w: `${at}:${k}`, cls: `${cur ? 'soft' : 'main'} small`, icon: 'check', off: !!cur && S.credits < C.respecPrice(b) })}</div>`; }).join('')}</div>`;
};
/** Le choix à faire maintenant, sur la fiche. Rien ne s'affiche s'il n'y en a pas. */
export const specPick = (S, b, ui) => pending(b).map((at) => wayBox(S, b, at, ui)).join('');
/** Les choix déjà faits, à revoir ou changer dans l'onglet Détails. Au niveau 10, la liste complète. */
export function specDone(S, b, ui) {
  if (b.lvl >= MAX_LEVEL) { const l = SPEC_AT.flatMap((at) => choices(b.type, at) || []); return l.length ? `<div class="box spec"><b>${t('sp_all')}</b><div class="nts">${l.map((k) => `<span class="nt ok">${ic('check')}<b>${t(`sp_${k}`)}</b></span>`).join('')}</div></div>` : ''; }
  return SPEC_AT.filter((at) => b.spec?.[at] && b.lvl >= at && choices(b.type, at)).map((at) => wayBox(S, b, at, ui)).join('');
}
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
const FILTERS = { tous: () => true, stop: (S, b) => stateOf(S, b) === 'stop', slow: (S, b) => stateOf(S, b) === 'slow', wait: (S, b) => pending(b).length > 0 };
/** Tous les bâtiments, rangés par type. Le filtre montre d'abord ce qui ne va pas, avec le nombre de chaque cas. */
export function listPage(S, ui) {
  const all = S.buildings.filter((b) => !E.def(b).fixed && b.type !== 'residence'); if (!all.length) return `<p class="hintt">${t('ls_none')}</p>`; const cur = FILTERS[ui.show] ? ui.show : 'tous';
  const bar = `<div class="chips lfilt" role="group" aria-label="${t('lp_filter')}">${[['tous', 'lp_all'], ['stop', 'lp_stop'], ['slow', 'lp_slow'], ['wait', 'lp_wait']].map(([k, n]) => `<button type="button" data-a="show" data-v="${k}" aria-pressed="${cur === k}">${t(n)} <b>${num(all.filter((b) => FILTERS[k](S, b)).length)}</b></button>`).join('')}</div>`;
  const by = new Map(); for (const b of all) if (FILTERS[cur](S, b)) (by.get(b.type) || by.set(b.type, []).get(b.type)).push(b); if (!by.size) return `${bar}<p class="hintt">${t('lp_empty')}</p>`;
  const bad = (l) => { const n = l.filter((b) => stateOf(S, b) === 'stop').length; const m = l.filter((b) => stateOf(S, b) === 'slow').length; return n ? `<small class="neg">${num(n)} ${t('lp_state_stop')}</small>` : m ? `<small class="mid">${num(m)} ${t('lp_state_slow')}</small>` : ''; };
  const rank = (k) => CATS.indexOf(BUILDINGS[k].cat); return `${bar}<p class="hintt">${t('ls_d')}</p><ul class="rows tap blist">${[...by].sort((a, b) => rank(a[0]) - rank(b[0]) || b[1].length - a[1].length).map(([k, l]) => {
    const on = ui.kind === k || by.size === 1; const lo = Math.min(...l.map((b) => b.lvl)); const hi = Math.max(...l.map((b) => b.lvl)); const wait = l.some((b) => pending(b).length); const flat = E.def(l[0]).monument || E.def(l[0]).unique;
    return `<li class="${on ? 'open' : ''}"><button type="button" data-a="kind" data-v="${k}" aria-expanded="${on}">${ic(iconOf(l[0]))}<span>${t(k)}${l.length > 1 ? ` ×${l.length}` : ''}${wait ? `<small class="pick">${t('sp_wait')}</small>` : ''}${bad(l)}</span><b>${flat ? '' : lo === hi ? t('level10', { n: lo }) : t('from_to', { a: lo, b: hi })}</b></button>${on ? `<div class="ctr"><div class="each">${l.sort((a, b) => a.lvl - b.lvl).map((b) => `<button type="button" class="${stateOf(S, b) === 'stop' ? 'bad' : pending(b).length ? 'pick' : ''}" data-a="select" data-v="${b.id}" aria-label="${t(k)}, ${t('level10', { n: b.lvl })}">${ic(b.far ? 'route' : pending(b).length ? 'etoile' : iconOf(b))}<b>${flat ? '' : b.lvl}</b></button>`).join('')}</div>${flat ? '' : groupLine(S, k)}</div>` : ''}</li>`;
  }).join('')}</ul>`;
}
