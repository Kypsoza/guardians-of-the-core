// « Ça se voit » : la ligne qui dit ce qu'une découverte, une loi ou une spécialité change sur la ville.
import { seen, SPEC_MARKS } from '../core/marks.js';
import { t } from '../core/i18n.js';
import { ic } from './icons.js';
import { btn } from './panels.js';

export function markLine(why, done) {
  const spec = why.startsWith('spec:') && SPEC_MARKS[why.slice(5)]; const piece = spec ? spec[0] : seen(why)?.[1]; if (!piece) return '';
  return `<p class="mkl">${ic('eye')}${t(done ? 'mk_see' : 'mk_will', { x: t(`pc_${piece}`) })}</p>${done && !spec ? btn('shows', t('mk_go'), { v: why, cls: 'soft small', icon: 'eye' }) : ''}`;
}
