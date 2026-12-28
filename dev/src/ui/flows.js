// Fiches parlantes : ce qui reste d'un stock, pourquoi il en manque, et ce que donnerait chaque amélioration. Les nombres viennent de core/boost.js.
import * as E from '../core/economy.js';
import * as C from '../core/commands.js';
import { RES, BUILDINGS } from '../core/data.js';
import { runway, health, boosts, weak } from '../core/boost.js';
import { makerOf } from '../core/goals.js';
import { gesture } from '../core/watch.js';
import { t, num, signed } from '../core/i18n.js';
import { btn, flowOf, fmtTime, iconOf } from './panels.js';
import { whyRes } from './advice.js';
import { actBtn } from './watch.js';
import { ic } from './icons.js';

const one = (n) => num(Math.abs(n) < 10 ? Math.round(n * 10) / 10 : Math.round(n), Math.abs(n) < 10 ? 1 : 0); const span = (m) => fmtTime(Math.max(60, m * 60));
const fact = (label, value, sub = '', cls = '') => `<div class="fact"><small>${label}</small><b class="${cls}">${value}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;
/** Partie repliée d'une fiche. `k` la reconnaît d'un rafraîchissement à l'autre : elle reste ouverte. */
export const fold = (k, title, body) => (body ? `<details class="fold" data-f="${k}"><summary>${title}</summary><div>${body}</div></details>` : '');

/** Les trois nombres d'une ressource, puis une phrase : combien de temps, ou pourquoi rien ne presse. */
export function runBox(S, r) {
  const x = runway(S, r); const short = x.made < x.ask * 0.98 - 0.05; const place = Number.isFinite(x.top) ? t('fl_cap', { n: num(x.top) }) : '';
  const line = x.full && x.net > -0.05 ? t('fl_full') : x.stock < 1 && x.ask - x.made > 0.05 ? t('fl_dry', { d: one(x.ask - x.made) }) : x.min != null ? `${t('fl_down', { d: one(-x.net), x: span(x.min) })}${x.safe != null && x.held > 0.5 && x.min - x.safe > 1 ? ` ${t('fl_safe', { x: span(x.safe) })}` : ''}` : x.fill != null ? t('fl_up', { d: one(x.net), x: span(x.fill) }) : x.net > 0.05 ? t('fl_rise', { d: one(x.net) }) : t('fl_even');
  const bad = x.stock < 1 && short || x.min != null && x.min < 30; return `<div class="facts">${fact(t('fl_free'), num(Math.floor(x.free)), x.held > 0.5 && x.stock >= 1 ? t('fl_held', { n: num(Math.floor(Math.min(x.held, x.stock))) }) : place)}${fact(t('fl_made'), flowOf(x.made))}${fact(t('fl_used'), flowOf(x.used), short && x.ask > x.used + 0.5 ? t('fl_want', { n: flowOf(x.ask) }) : '', short ? 'neg' : '')}</div>
    <div class="why time ${bad ? 'warn' : ''}">${ic(bad ? 'souci' : 'horloge')}<p><b>${t('fl_time')}</b> ${line}${x.lent > 0.5 ? ` ${t('fl_lent', { d: one(x.lent), x: span(S.lend.left / 60) })}` : ''}${x.min != null || x.fill != null ? `<small>${t('fl_if')}</small>` : ''}</p></div>`;
}
/** Pourquoi il en manque, d'après le premier maillon faible, et le bouton qui y mène. */
export function shortBox(S, r) { const f = !RES[r].part && weak(S, r); if (!f) return ''; const act = f.res === r && f.build ? null : gesture(S, f); return `<div class="why warn">${ic('souci')}<p><b>${t('fl_why')}</b> ${whyRes(S, r)}</p></div>${act ? `<div class="acts">${actBtn(act)}</div>` : ''}`; }

/** Une amélioration : maintenant, après, ce qu'elle coûte tout de suite et chaque minute. Rien ne s'engage ici : « Voir » ouvre la fiche. */
function boostRow(S, r, o) {
  const mats = Object.entries(o.mats || {}); return `<li class="boost"><b>${ic(iconOf({ type: o.type, act: 1, lvl: 1 }))}<span>${t(`bo_${o.k}`, { x: t(o.type), n: (o.lvl || 0) + 1 })}</span></b>${o.sure ? `<p class="cmp"><span><small>${t('bo_now')}</small>${flowOf(o.made)}</span>${ic('chevron')}<span class="pos"><small>${t('bo_then')}</small>${flowOf(o.then)}</span></p>` : `<p class="hintt">${t('bo_same')}</p>`}
    <p class="meta"><span>${t('bo_cash')} : ${ic('credits')}${num(o.cost)}${mats.map(([m, q]) => ` ${ic(m)}${num(q)}`).join('')}</span><span>${t('bo_min')} : ${ic('credits')}<i class="${o.gain < -0.5 ? 'neg' : o.gain > 0.5 ? 'pos' : ''}">${signed(Math.round(o.gain))}</i></span></p>${btn(o.k === 'batir' ? 'type' : 'select', t('bo_see'), { v: o.k === 'batir' ? o.type : o.id, cls: 'soft small' })}</li>`;
}
/** Les améliorations possibles, essayées sur une copie. `ui.boost` garde le calcul tant que la fiche est ouverte. */
export function boostBox(S, r, ui) {
  if (RES[r].part || RES[r].danger) return ''; const x = runway(S, r); const need = x.made < x.ask * 0.98 - 0.05 || x.net < -0.05; const l = ui?.boost?.r === r ? ui.boost.list : boosts(S, r); if (!l.length) return '';
  const body = `<p class="hintt">${x.full && !need ? t('bo_full') : need ? t('bo_d') : `${t('bo_ok')} ${t('bo_d')}`}</p><ul class="boosts">${l.map((o) => boostRow(S, r, o)).join('')}</ul>`; return need ? `<h3>${t('bo_t')}</h3>${body}` : fold(`boost_${r}`, t('bo_t'), body);
}
/** La chaîne, de la source à la ressource : qui la fabrique, combien, et ce qui coince. */
export function chainList(S, r, seen = new Set(), depth = 0) {
  if (seen.has(r)) return ''; seen.add(r); const maker = makerOf(S, r); if (!maker) return ''; const F = S.flow.r[r]; const partner = RES[r].part && !S.land; const own = S.buildings.filter((b) => E.def(b).out?.[r]); const n = partner ? Number(!!S.partners?.[BUILDINGS[maker].partner]) : own.length; const x = runway(S, r); const low = x.made < x.ask * 0.98 - 0.05 && x.stock < 1;
  const from = Object.keys(E.def(own[0] || { type: maker }).in || {}); return `${from.map((i) => chainList(S, i, seen, depth + 1)).join('')}<li><button type="button" data-a="res" data-v="${r}" ${depth ? '' : 'aria-current="true"'}>${ic(r)}<span><b>${t(`r_${r}`)}</b><small>${partner ? t(BUILDINGS[maker].partner) : n ? `${t(maker)} ×${num(n)}` : t('fl_none')}</small></span><i class="${!n || low ? 'neg' : ''}">${n ? flowOf(F.made) : '0'}</i></button></li>`;
}

/** Première ligne de la fiche d'un bâtiment : son état en mots. La cause et le geste suivent juste en dessous. */
export function healthLine(S, b) {
  const h = health(S, b); const full = h.cause?.k === 'place'; const k = full ? 'plein' : h.k; const x = Math.round((h.x ?? 1) * 100); const cls = h.k === 'arret' ? 'bad' : h.k === 'lent' ? 'mid' : h.k === 'marche' ? 'ok' : 'calm';
  return `<p class="health ${cls}"><i></i><b>${t(`he_${k}`, { n: num(x) })}</b>${h.cause?.k === 'champs' ? `<span>${t('he_champs')}</span>` : ''}</p>`;
}
/** Ce qu'une amélioration coûte tout de suite, et ce qu'elle change ensuite chaque minute. */
export const costPair = (S, cost, f) => `<p class="cmp cost2"><span><small>${t('up_now')}</small>−${num(cost)}</span>${f ? `<span class="${f.net < -0.5 ? 'neg' : f.net > 0.5 ? 'pos' : ''}"><small>${t('up_min')}</small>${signed(Math.round(f.net))} ${t('permin')}</span>` : ''}</p>`;
