// Page Aide : reprendre le guide, comprendre un problème, parcourir les règles, relire les nouveautés. Le « ? » d'un écran ouvre la même page sur ses sujets.
import { t, num } from '../core/i18n.js';
import { TOPICS, TOPIC_IDS, THEMES, titleOf, bodyOf, topicsFor } from '../core/help.js';
import { TROUBLES } from '../core/find.js';
import { NOVEL, RELEASES, copyOf } from '../core/novel.js';
import * as M from '../core/start.js';
import { alerts } from '../core/goals.js';
import { FACES } from './faces.js';
import { hands } from './hands.js';
import { ic } from './icons.js';

const btn = (a, v, text, cls = 'soft', icon = '') => `<button type="button" class="btn ${cls}" data-a="${a}" data-v="${v}">${icon ? ic(icon) : ''}<span>${text}</span></button>`;
const vals = (o) => Object.fromEntries(Object.entries(o).map(([a, b]) => [a, num(b, Number.isInteger(b) ? 0 : 1)]));
/** Un sujet : la règle, ce qu'elle donne dans cette ville, et le bon écran. */
export function topicBody(S, k) {
  const T = TOPICS[k]; const x = T.fact && (!T.when || T.when(S)) && T.fact(S); return `<p>${hands(t(bodyOf(S, k), vals(T.args || {})))}</p>${x ? `<p class="gfact">${ic('home')}${t(x[0], vals(x[1]))}</p>` : ''}${T.go ? btn(T.go[0], T.go[1], t('hp_go'), 'soft small') : ''}`;
}
const row = (S, k, open) => `<details class="topic" data-f="t_${k}" ${open ? 'open' : ''}><summary>${ic(TOPICS[k].icon)}<span>${t(titleOf(k))}</span></summary><div class="tbody"><div class="face">${FACES[TOPICS[k].who]}</div><div>${topicBody(S, k)}</div></div></details>`;
function guideBox(S) {
  if (S.land) return ''; const G = S.guide; const n = M.doneCount(S); const all = M.allMet(S) || (!G && (S.flags.tour === 99 || S.prep == null)); /* une ville d'avant n'a rien à refaire */ const c = !all && M.current({ ...S, guide: structuredClone(S.guide || { read: {}, skip: {}, seen: {} }) });
  if (all) return btn('guidego', 'review', t('hp_review'), 'soft wide', 'livre');
  return `<div class="box"><h3 class="noh">${t('hp_guide')}</h3><p>${t('hp_n', { a: n, b: 6 })}</p>${c ? `<p class="gfact">${ic('livre')}${t(`guk_${c.k}`)}</p>` : ''}<div class="acts">${G?.on ? btn('guidego', 'big', t('hp_see'), 'main') : btn('guidego', 'resume', t('hp_resume'), 'main', 'play')}${btn('guidego', 'review', t('hp_review'), 'soft', 'livre')}</div></div>`;
}
const HUB = {
  guide: (S) => guideBox(S),
  souci(S) { const n = alerts(S).length; return `${n ? btn('open', 'alertes', t('hp_alerts', { n }), 'soft wide', 'alert') : ''}<ul class="rows tap">${Object.entries(TROUBLES).map(([k, x]) => `<li><button type="button" data-a="${x.go[0]}" data-v="${x.go[1]}">${ic(x.icon)}<span><b>${t(`fz_${k}`)}</b><small>${t(`fzd_${k}`)}</small></span>${ic('chevron')}</button></li>`).join('')}</ul>`; },
  regles: (S, ui) => Object.entries(THEMES).map(([g, i]) => { const l = TOPIC_IDS.filter((k) => TOPICS[k].in === g); return l.length ? `<h3 class="hcat">${ic(i)}${t(`hc_${g}`)}</h3>${l.map((k) => row(S, k, ui.help === k)).join('')}` : ''; }).join(''),
  neuf: () => [...RELEASES].reverse().map((r) => { const l = NOVEL.filter((n) => n.release === r); return l.length ? `<h3>${t('version_n', { x: r })}</h3><ul class="novel">${l.map((n) => `<li><span class="nvi">${ic(n.icon)}</span><span><b>${t(copyOf(n))}</b><small>${t(`${copyOf(n)}_d`)}</small></span>${n.go ? `<button type="button" class="btn soft small" data-a="novelgo" data-v="${n.id}">${t('nw_show')}</button>` : ''}</li>`).join('')}</ul>` : ''; }).join(''),
};
export const HELP_TABS = ['regles', 'souci', 'neuf'];
/** Le corps de l'aide, dans les paramètres comme dans son propre panneau. */
export const helpBody = (S, ui) => { const tab = HELP_TABS.includes(ui.helptab) ? ui.helptab : 'regles'; return `${btn('findhelp', '', t('hp_find'), 'soft wide', 'loupe')}${guideBox(S)}<div class="seg three">${HELP_TABS.map((k) => `<button type="button" data-a="helptab" data-v="${k}" aria-pressed="${tab === k}">${t(`hp_${k}`)}</button>`).join('')}</div>${HUB[tab](S, ui)}`; };
/** Panneau ouvert par un « ? » ou par la recherche : d'abord les sujets de cet écran, puis toute l'aide. */
export function helpPanel(S, ui, id) {
  if (!id) return { title: t('set_guide'), icon: 'livre', body: helpBody(S, ui) }; const l = TOPICS[id] ? [id] : topicsFor(id.replace('@', ''));
  return { title: TOPICS[id] ? t(titleOf(id)) : t('hp_here'), icon: TOPICS[id]?.icon || 'livre', body: `${l.map((k) => (l.length > 1 ? row(S, k, k === l[0]) : `<div class="tbody one"><div class="face">${FACES[TOPICS[k].who]}</div><div>${topicBody(S, k)}</div></div>`)).join('')}${btn('helpall', '', t('hp_all2'), 'soft wide', 'livre')}` };
}
/** Le « ? » de l'écran ouvert, ou une chaîne vide s'il n'a pas de sujet. */
export function helpMark(ui) { const p = ui.panel; const id = p?.k === 'manage' ? ui.page || '' : p?.k === 'site' ? ui.site : p?.k === 'world' ? (ui.wtab === 'carte' ? 'carte' : ui.wtab) : p?.k; return id && !['aide', 'settings', 'find'].includes(p.k) && topicsFor(id).length ? `@${id}` : ''; } // @ : un écran, car un sujet peut porter le même nom
