// Nouveautés et reprise : le résumé d'une mise à jour, le journal qui se relit, et « Où en étais-je ? ». Rien ici n'achète, ne signe ni ne pose.
import { VERSION } from '../core/data.js';
import { RELEASES, copyOf } from '../core/novel.js';
import { live, unseen, fresh, stateOf } from '../core/news.js';
import { PAGES, pathOf } from '../core/nav.js';
import { gesture } from '../core/watch.js';
import { signals } from './advice.js';
import { prizes, lockText } from './manage.js';
import { actBtn } from './watch.js';
import { fold } from './flows.js';
import { btn } from './panels.js';
import { t, num, getLang } from '../core/i18n.js';
import { ic } from './icons.js';

const SIGN = { verifier: 'alert', adapte: 'check', decouvrir: 'loupe', attente: 'cadenas' };
const oldPath = (n) => { const w = n.page && PAGES[n.page]?.was; return w ? `<small>${t('nw_was', { a: w[getLang() === 'en' ? 1 : 0], b: pathOf(n.page) })}</small>` : ''; };
/** Une nouveauté. `full` : 1, avec l'état pour cette ville ; 2, avec aussi l'ancien chemin. */
function line(S, n, full) {
  const st = stateOf(S, n); const page = n.go?.[0] === 'open' ? n.go[1] : ''; const wait = st === 'attente' && page ? lockText(S, page) : '';
  return `<li><span class="nvi">${ic(n.icon)}</span><span>${full ? `<em class="nst ${st}">${ic(SIGN[st])}${t(`nw_s_${st}`)}</em>` : ''}<b>${t(copyOf(n))}</b><small>${t(`${copyOf(n)}_d`)}</small>${wait ? `<small>${wait}</small>` : ''}${full === 2 ? oldPath(n) : ''}</span>${n.go && st !== 'attente' ? btn('novelgo', t('nw_show'), { v: n.id, cls: 'soft small' }) : ''}</li>`;
}
/** Une fois par version : trois sujets au plus, les plus utiles à cette ville. « Compris » les marque comme lus, « Plus tard » garde la pastille. */
export function novelModal(S) {
  const l = fresh(S); const rest = l.length - 3;
  return `<h2>${t('nw_head', { v: VERSION })}</h2><p>${t('nw_modal_d')}</p><ul class="novel">${l.slice(0, 3).map((n) => line(S, n, 1)).join('')}</ul><div class="acts">${btn('novelread', t('ok'), { v: l.slice(0, 3).map((n) => n.id).join(), cls: 'main' })}${btn('closemodal', t('nw_later'), { cls: 'soft' })}</div>${rest > 0 ? btn('novelall', t(rest > 1 ? 'nw_more' : 'nw_more1', { n: num(rest) }), { cls: 'soft wide' }) : ''}`;
}
const OLD = [['n17', ['n17_a', 'n17_c']], ['n16', ['n16_a']], ['n15', ['n15_a', 'n15_b', 'n15_c']], ['n14', ['n14_a', 'n14_b', 'n14_c', 'n14_d']], ['n8_t', ['n8_a', 'n8_b', 'n8_c', 'n8_e']], ['n7_t', ['n7_a', 'n7_b', 'n7_c', 'n7_e', 'n7_f']]];
/** Le journal : ce que cette partie n'a pas vu, puis chaque version, la plus récente d'abord. */
export function novelPage(S) {
  const l = unseen(S); const mine = live().filter((n) => !n.only || n.only(S));
  return `${l.length ? `<h3>${t('nw_new')}</h3><ul class="novel">${l.map((n) => line(S, n, 2)).join('')}</ul>${btn('novelread', t('nw_readall'), { cls: 'soft wide', icon: 'check' })}` : `<p class="lockt good">${ic('check')}${t('nw_none')}</p>`}<h3>${t('nw_all')}</h3>${[...RELEASES].reverse().map((r) => { const x = mine.filter((n) => n.release === r); return x.length ? fold(`nw_${r}`, t('version_n', { x: r }), `<ul class="novel">${x.map((n) => line(S, n, 0)).join('')}</ul>`) : ''; }).join('')}${fold('nw_old', t('nw_old'), OLD.map(([h, k]) => `<h4>${t(h)}</h4><ul class="plain">${k.map((x) => `<li>${t(x)}</li>`).join('')}</ul>`).join(''))}`;
}
/** Objectif suivi, cause principale et récompenses, lus dans la ville à l'instant. `goal` vient du bandeau du haut. */
export function whereBox(S, goal) {
  const top = signals(S).find((a) => !a.info); const act = top && gesture(S, top.fix); const p = prizes(S); const row = (icon, head, text, sub, b) => `<li><span class="nvi">${ic(icon)}</span><span><small>${head}</small><b>${text}</b>${sub ? `<small>${sub}</small>` : ''}</span>${b}</li>`;
  return `<ul class="novel where">${goal ? row(goal.icon, t('wh_goal'), goal.text, goal.sub || '', btn('goal', t('wh_open'), { cls: 'soft small' })) : ''}${top ? row(top.icon, t('wh_cause'), top.title, top.why || '', '') : `<li><span class="nvi">${ic('check')}</span><span><b>${t('wh_ok')}</b></span></li>`}${p ? row('trophy', '', t(p > 1 ? 'wh_prize' : 'wh_prize1', { n: num(p) }), '', btn('open', t('wh_open'), { v: 'defis', cls: 'soft small' })) : ''}</ul>${top ? `<div class="acts">${act ? actBtn(act) : btn('open', t('pg_alertes'), { v: 'alertes', cls: 'soft' })}</div>` : ''}`;
}

