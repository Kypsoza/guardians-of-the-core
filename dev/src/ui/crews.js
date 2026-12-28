// Écrans du démontage : préparer la découpe, rythme payé par le fonds, nouveaux métiers des équipes.
import * as K from '../core/crews.js';
import { STEP_TIME, ROBOTS, robotsOn } from '../core/decom.js';
import { t, num } from '../core/i18n.js';
import { ic } from './icons.js';
import { btn, bar, fmtTime } from './panels.js';
import { effects } from './life.js';

const ICON = { robots: 'decoupe', equipes: 'pop', depots: 'dechets', pilote: 'decoupe', trieur: 'entretien', guide: 'musee', export: 'credits', grands: 'espace' };
const time = (s) => fmtTime(Math.max(60, s));
const price = (S, d) => `<p class="meta mats">${Object.entries(d.need).map(([r, q]) => `<span class="${S.stock[r] < q ? 'neg' : ''}">${ic(r)}${num(Math.min(q, Math.floor(S.stock[r])))} / ${q}</span>`).join('')}${d.cost ? `<span class="${S.credits < d.cost ? 'neg' : ''}">${ic('credits')}${num(d.cost)}</span>` : ''}</p>`;
function prepRow(S, k) {
  const d = K.READY[k]; const st = K.prepState(S, k); const all = K.prepTime(k, robotsOn(S)); const left = (S.decom.prep?.[k] || 0) - S.time; const lack = S.credits < d.cost || Object.entries(d.need).some(([r, q]) => S.stock[r] < q);
  const body = st === 'fini' ? `<p class="lockt good">${ic('check')}${t('pq_end')}</p>` : st === 'cours' ? `${bar(1 - left / all)}<p class="hintt">${t('pq_left', { x: time(left) })}</p>${k === 'equipes' && K.drillOpen(S) ? `<p class="hintt">${t('pq_drill_d')}</p>${btn('drill', t('pq_drill'), { cls: 'soft small', icon: 'jeu' })}` : ''}` : `${price(S, d)}${btn('cutprep', `${t('pq_go')} · ${time(all)}`, { v: k, cls: `${lack ? 'soft' : 'main'} small`, icon: 'play', off: lack })}`;
  return `<div class="way"><b>${ic(ICON[k])} ${t(`pq_${k}`)}</b><p class="hintt">${t(`pq_${k}_d`)}</p>${body}</div>`;
}
export const prepCard = (S) => `<div class="box proj"><div class="lhead">${ic('site')}<div><b>${t('pq_t')}</b><small>${t('pq_d')}</small></div></div>${K.PREP_KEYS.map((k) => prepRow(S, k)).join('')}</div>`;
/** Prix d'une étape : le fonds seul paie, la durée suit. */
export function costLine(S, c) { const x = time(STEP_TIME / (c.pace * (robotsOn(S) ? ROBOTS.speed : 1) * K.pilotGain(S))); return `<p>${c.pace >= 1 ? t('dp_full', { x }) : t('dp_part', { a: num(c.fund), b: num(c.price), x })}</p>`; }
export const paceLine = (S) => (K.paceNow(S) < 0.995 ? `<p class="lockt">${ic('fast')}${t('dp_slow', { n: num(K.paceNow(S) * 100) })}</p>` : '');
export function staffBox(S) {
  const T = S.decom?.staff; if (!T) return ''; const n = K.staffLeft(S); const got = K.JOBS_FOR.filter((k) => T.got[k]); const kept = got.length ? `<p class="meta mats">${got.map((k) => `<span>${ic(ICON[k])}${t(`tm_${k}`)} × ${T.got[k]}</span>`).join('')}</p>` : '';
  if (!n) return `<div class="box"><b class="ih">${ic('pop')}<span>${t('tm_t')}</span></b><p class="hintt">${T.gone ? t('tm_gone', { n: T.gone * K.GROUP }) : t('tm_done')}</p>${kept}</div>`;
  return `<div class="box soil new"><b class="ih">${ic('pop')}<span>${t('tm_t')}</span></b><p>${t('tm_d', { n: K.GROUP })}</p><p class="lockt">${ic('fast')}${t('tm_left', { n, x: time(T.left) })}</p>${kept}${K.JOBS_FOR.map((k) => `<div class="way"><b>${ic(ICON[k])} ${t(`tm_${k}`)}</b><p class="hintt">${t(`tm_${k}_d`)}</p><span class="fxs">${effects(K.TRADES[k])}</span>${btn('retrain', `${t('tm_go')} · ${num(K.TRAIN)}`, { v: k, cls: 'main small', icon: 'check', off: S.credits < K.TRAIN })}</div>`).join('')}</div>`;
}
