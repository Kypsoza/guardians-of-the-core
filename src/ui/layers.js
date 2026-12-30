// Barre des calques : choisir ce que la carte montre, avec sa légende et un conseil.
import { t, num } from '../core/i18n.js';
import { LAYERS, ORES, TONE, WORK_LAYERS, homeState, oresOf } from '../core/layers.js';
import { airOf, airAt } from '../core/economy.js';
import { farLot } from '../core/town.js';
import { ic } from './icons.js';

const ICON = { air: 'air', champ: 'ble', nappe: 'eau', mines: 'pierre', maisons: 'home', routes: 'route' };
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const dot = (color, text) => `<span><i style="background:${hex(color)}"></i>${text}</span>`;
const scale = (cls, a, b) => `<span class="lscale">${a}<i class="${cls}"></i>${b}</span>`;
function legend(S, k) {
  if (WORK_LAYERS.includes(k)) return dot(TONE.good, t(`ly_${k}_good`)) + dot(TONE.warn, t(`ly_${k}_warn`)) + dot(TONE.bad, t(`ly_${k}_bad`));
  if (k === 'air') return scale('smog', t('ly_clean'), t('ly_dirty')); if (k === 'champ' || k === 'nappe') return scale('soil', t('ly_poor'), t('ly_rich'));
  if (k === 'mines') return [...new Set(oresOf(S).map(([, o]) => o))].map((o) => dot(ORES[o], t(`r_${o === 'foret' ? 'bois' : o}`))).join('');
  if (k === 'maisons') return dot(TONE.good, t('ly_h_good')) + dot(TONE.warn, t('ly_h_warn')) + dot(TONE.bad, t('ly_h_bad'));
  const kinds = new Set(Object.values(S.roadKinds || {})); return dot(TONE.road, t('ly_r_road')) + (kinds.has('avenue') ? dot(TONE.avenue, t('ly_r_av')) : '') + (kinds.has('pedestrian') ? dot(TONE.walk, t('ly_r_ped')) : '') + dot(TONE.bad, t('ly_r_bad')) + dot(TONE.warn, t('ly_r_lot'));
}
/** Une phrase sur l'état de la ville pour ce calque. */
function note(S, k) {
  const homes = S.buildings.filter((b) => b.type === 'residence');
  if (k === 'air') { const m = airOf(S); const n = homes.filter((b) => airAt(m, b) > 0.05).length; return n ? t(n > 1 ? 'ly_air_n' : 'ly_air_1', { n: num(n) }) : m.some((a) => a >= 0.05) ? t('ly_air_ok') : t('ly_air_0'); }
  if (k === 'maisons') { const m = airOf(S); const n = homes.filter((b) => homeState(S, b, m) !== 'good').length; return !homes.length ? t('ly_h_0') : n ? t(n > 1 ? 'ly_h_n' : 'ly_h_1', { n: num(n) }) : t('ly_h_ok'); }
  if (k === 'routes') return t(S.buildings.some((b) => b.far) || farLot(S) ? 'ly_r_no' : 'ly_r_ok'); return t(`ly_${k}_d`);
}
export const layerBar = (S, on) => `<div class="lhead"><b>${t(`ly_${on}`)}</b><button type="button" class="round" data-a="layers" aria-label="${t('close')}">${ic('close')}</button></div><p>${note(S, on)}</p><div class="legend">${legend(S, on)}</div><div class="lchips">${LAYERS.map((k) => `<button type="button" data-a="layer" data-v="${k}" aria-pressed="${k === on}">${ic(ICON[k])}<span>${t(`ly_${k}_s`)}</span></button>`).join('')}</div><button type="button" class="btn soft wide quietgo" data-a="quiet">${ic('eye')}<span>${t('qv_t')}</span></button>`;
