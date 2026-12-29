// L'annonce d'une mise à jour : une petite carte qui ne bloque rien, puis un bouton discret si le joueur préfère plus tard. Ne sauvegarde et ne relance rien elle-même.
import { VERSION } from '../core/data.js';
import { t, getLang } from '../core/i18n.js';
import { btn } from './panels.js';
import { ic } from './icons.js';

const safe = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** `x` : { m: manifeste, step: 'dit' | 'garde' | 'pose' | 'echec' | 'attente' | 'coupe', small }. Vide quand il n'y a rien à annoncer. */
export function majBox(x) {
  if (!x?.m) return ''; const v = safe(x.m.version); if (x.small) return `<button type="button" class="btn soft small majpill" data-a="majopen">${ic('refresh')}<span>${t('mj_t')}</span></button>`;
  const busy = x.step === 'garde' || x.step === 'pose'; const bad = ['echec', 'attente', 'coupe'].includes(x.step); const head = `<header>${ic('refresh')}<b>${t('mj_head', { x: v })}</b>${busy ? '' : `<button type="button" class="round" data-a="majlater" aria-label="${t('close')}">${ic('close')}</button>`}</header>`;
  if (busy) return `<section class="majcard" aria-busy="true">${head}<p role="status">${t(x.step === 'garde' ? 'mj_save' : 'mj_run')}</p><i class="bar"><i class="flow"></i></i></section>`;
  return `<section class="majcard" role="region" aria-label="${t('mj_t')}">${head}<p role="status">${bad ? t(`mj_${x.step}`) : t('mj_d', { x: VERSION })}</p><div class="acts">${btn('majgo', t(bad ? 'mj_again' : 'up_go'), { cls: 'main', icon: 'refresh' })}${btn('majlater', t(bad ? 'mj_play' : 'nw_later'), { cls: 'soft' })}${!bad && x.m.news.length ? btn('majnews', t('mj_news'), { cls: 'soft' }) : ''}</div></section>`;
}
/** Ce que la version en ligne apporte, d'après elle. La lire ici ne marque rien comme lu : le jeu l'expliquera une fois installé. */
export const majNews = (m) => { const l = getLang() === 'en' ? 1 : 0; return `<h2>${t('mj_news_t', { x: safe(m.version) })}</h2><ul class="novel">${m.news.map((n) => `<li><span class="nvi">${ic('livre')}</span><span><b>${safe(n.t[l])}</b><small>${safe(n.d[l])}</small></span></li>`).join('')}</ul><div class="acts">${btn('majgo', t('up_go'), { cls: 'main', icon: 'refresh' })}${btn('closemodal', t('close'), { cls: 'soft' })}</div>`; };
