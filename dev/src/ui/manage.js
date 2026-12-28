// Gérer : un sommaire de quatre rubriques avec un fait utile chacune, puis leurs pages. Une page fermée dit sa condition au lieu d'en ouvrir une autre.
import { fresh } from '../core/news.js';
import { STAGES } from '../core/data.js';
import { t, num, signed } from '../core/i18n.js';
import { GROUPS, PAGES, pagesIn, groupOf, isOpen, landing } from '../core/nav.js';
import { jobless } from '../core/town.js';
import { challenges } from '../core/commands.js';
import { missions } from '../core/missions.js';
import { signals } from './advice.js';
import { stateOf } from './levels.js';
import { ic } from './icons.js';
import { btn, alertRows } from './panels.js';

/** Pourquoi cette page n'est pas encore ouverte, avec les vrais chiffres. */
export function lockText(S, k) {
  const o = PAGES[k]?.open; if (!o) return ''; if (S.land && PAGES[k].in[0] === 'manage') return t('nv_town'); if (o.key) return t(o.key); return o.n >= STAGES.length ? t('nv_after') : t('nv_from', { n: o.n + 1, a: Math.min(STAGES.length, S.stage + 1) });
}
export const lockPage = (S, k) => `<div class="why warn">${ic('cadenas')}<p><b>${t('nv_lock')}</b> ${lockText(S, k)}</p></div><p>${t(`pd_${k}`)}</p><div class="acts">${btn('open', t('pg_etape'), { v: 'etape', cls: 'main', icon: 'site' })}</div>`;
export const prizes = (S) => (S.land ? 0 : challenges(S).filter((c) => c.ready).length + missions(S).filter((m) => m.ready).length);
const FACTS = {
  ville: (S) => { if (S.flow.pop < 1) return [t('nf_pop0'), false]; const n = Math.round(jobless(S)); return [`${t('nf_pop', { n: num(S.flow.pop) })}, ${n > 0 ? t('nf_idle', { n: num(n) }) : t('nf_jobs').toLowerCase()}`, n > 0]; },
  eco: (S) => [t('nf_net', { n: signed(S.flow.net) }), S.flow.net < -0.5],
  bat: (S) => { const l = S.buildings.filter((b) => stateOf(S, b) !== null); const n = l.filter((b) => stateOf(S, b) === 'stop').length; return [n ? t(n > 1 ? 'nf_stop' : 'nf_stop1', { n: num(n) }) : l.length ? t('nf_run', { n: num(l.length) }) : t('nf_run0'), n > 0]; },
  journal: (S) => { const p = prizes(S); if (p) return [t(p > 1 ? 'nf_prize' : 'nf_prize1', { n: num(p) }), false, true]; const w = S.land ? 0 : fresh(S).length; const n = signals(S).filter((a) => !a.info).length; return [n ? t(n > 1 ? 'nf_alert' : 'nf_alert1', { n: num(n) }) : w ? t(w > 1 ? 'nf_new' : 'nf_new1', { n: num(w) }) : t('nf_calm'), n > 0, !n && w > 0]; },
};
function homePage(S) {
  return `${Object.keys(GROUPS).filter((g) => pagesIn(S, 'manage', g).length).map((g) => { const [text, bad, gift] = FACTS[g](S); return `<section class="box mg"><button type="button" class="mgh" data-a="group" data-v="${g}">${ic(GROUPS[g])}<span><b>${t(`nvg_${g}`)}</b><small class="${bad ? 'neg' : ''}">${gift ? ic('trophy') : ''}${text}</small></span>${ic('chevron')}</button><div class="mgl">${pagesIn(S, 'manage', g).map((k) => `<button type="button" data-a="page" data-v="${k}">${ic(PAGES[k].icon)}<span>${t(`pg_${k}`)}</span></button>`).join('')}</div></section>`; }).join('')}${btn('find', t('fx_t'), { cls: 'soft wide', icon: 'loupe' })}`;
}
export const alertPage = (S) => `${signals(S).length ? `<div class="alist">${alertRows(S)}</div>` : `<p class="hintt">${t('al_none')}</p>`}${S.land ? '' : btn('bell', t('al_bell'), { cls: 'soft wide', icon: 'cloche' })}`;
/** Page à montrer en touchant une rubrique : la dernière vue, sinon la première. */
export const pageIn = (S, g, last = {}) => { const l = pagesIn(S, 'manage', g); return l.includes(last[g]) ? last[g] : l[0]; };
export function managePanel(S, ui, views) {
  const page = landing(S, ui.page); if (!page || PAGES[page]?.in[0] !== 'manage') return { title: t('manage'), icon: 'manage', body: homePage(S) };
  const g = groupOf(page); const ok = isOpen(S, page); if (ok) (ui.last ??= {})[g] = PAGES[page].under || page; const l = pagesIn(S, 'manage', g);
  return { tall: ['conseil', 'jeux'].includes(page), crumb: ['home', t('manage')], title: t(`nvg_${g}`), icon: GROUPS[g], tabs: l.length > 1 || !ok ? l.map((k) => ['page', k, t(`pg_${k}`), PAGES[k].icon, (k === 'defis' && prizes(S) > 0) || (k === 'nouveautes' && fresh(S).length > 0)]) : null, tab: PAGES[page].under || page, body: ok ? views[page](S, ui) : `<h3>${t(`pg_${page}`)}</h3>${lockPage(S, page)}` };
}
