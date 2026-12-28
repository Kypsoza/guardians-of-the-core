// Résumé d'une mise à jour : trois sujets au plus, le reste se relit dans l'aide.
import { VERSION } from '../core/data.js';
import { copyOf } from '../core/novel.js';
import { t } from '../core/i18n.js';
import { ic } from './icons.js';

const line = (n) => `<li><span class="nvi">${ic(n.icon)}</span><span><b>${t(copyOf(n))}</b><small>${t(`${copyOf(n)}_d`)}</small></span>${n.go ? `<button type="button" class="btn soft small" data-a="novelgo" data-v="${n.id}">${t('nw_show')}</button>` : ''}</li>`;
export const novelModal = (l) => `<h2>${t('nw_head', { v: VERSION })}</h2><p>${t('nw_d')}</p><ul class="novel">${l.slice(0, 3).map(line).join('')}</ul><button type="button" class="btn main wide" data-a="closemodal">${t('ok')}</button>`;
