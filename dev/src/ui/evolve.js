// La nouvelle région d'une ville déjà bâtie : l'écran pendant le passage, le bilan, la liste des changements, la visite et le retour en arrière.
// Rien ici ne convertit ni n'écrit une partie : voir core/region.js (le terrain) et core/passage.js (les copies et l'écriture).
import { BUILDINGS, N } from '../core/data.js';
import { WORKS } from '../core/region.js';
import { PLAIN } from '../core/shoe.js';
import { find } from '../core/commands.js';
import { wideOf, tallOf } from '../core/world.js';
import { TONE } from '../core/layers.js';
import { btn, iconOf } from './panels.js';
import { ic } from './icons.js';
import { t, num, getLang } from '../core/i18n.js';

/** Les massifs montent à mesure que les opérations se terminent : `x`, part faite, de 0 à 1. */
const ridge = (x) => { const up = (h) => 96 - h * (0.25 + 0.75 * x); const m = (pts, fill) => `<path fill="${fill}" d="M${pts.map(([a, h]) => `${a} ${up(h).toFixed(1)}`).join('L')}V100H${pts[0][0]}Z"/>`; return `<svg class="ridge" viewBox="0 0 320 100" aria-hidden="true">${m([[0, 40], [38, 74], [70, 48], [112, 88], [150, 58], [196, 92], [238, 52], [276, 78], [320, 44]], '#3d5a86')}${m([[0, 62], [30, 50], [62, 26], [96, 12], [160, 6], [224, 12], [262, 30], [292, 56], [320, 66]], '#6f8f5b')}<path fill="#c9b27a" d="M0 92Q160 80 320 92V100H0Z"/><path fill="none" stroke="#5db7e8" stroke-width="5" stroke-linecap="round" d="M186 88Q176 94 190 99"/></svg>`; };
/** L'écran du passage. La barre avance d'une opération finie à la fois : aucun pourcentage inventé. */
export function createCrossing(box) {
  let at = -1;
  const row = (k, i) => `<li class="${i < at ? 'did' : i === at ? 'now' : ''}">${i < at ? ic('check') : `<i>${i + 1}</i>`}<span>${t(`rg_w_${k}`)}</span></li>`;
  const paint = () => { const text = t('rg_step', { n: Math.min(at + 1, WORKS.length), m: WORKS.length }); box.innerHTML = `<div>${ridge(Math.max(0, at) / WORKS.length)}<h2>${t('rg_title')}</h2><p>${t('rg_intro')}</p><i class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${WORKS.length}" aria-valuenow="${Math.max(0, at)}" aria-label="${text}"><i style="width:${(Math.max(0, at) / WORKS.length) * 100}%"></i></i><small aria-live="polite">${text}</small><ol>${WORKS.map(row).join('')}</ol><p class="keep"${at > 0 ? '' : ' hidden'}>${ic('check')}${t('rg_safe')}</p></div>`; };
  return {
    open() { at = -1; box.hidden = false; paint(); },
    /** Une étape peut revenir en arrière dans la liste quand une première disposition ne convient pas : la barre, elle, ne recule pas. */
    tell(k) { const i = WORKS.indexOf(k); if (i > at) { at = i; paint(); } },
    end(ok) { if (ok) { at = WORKS.length; paint(); } box.hidden = true; box.innerHTML = ''; },
    rest: () => new Promise((go) => { let done = false; const end = () => { if (!done) { done = true; go(); } }; requestAnimationFrame(() => setTimeout(end)); setTimeout(end, 120); }), // l'onglet caché ne dessine plus : on continue quand même
  };
}

const line = (icon, text, cls = '') => `<span class="${cls}">${ic(icon)}${text}</span>`;
const many = (k, n) => t(n > 1 ? k : `${k}1`, { n: num(n) });
/** Le bilan : uniquement des chiffres relevés pendant ce passage, et des contrôles qui ont vraiment eu lieu. */
export function bilanModal(S) {
  const g = S.region; const s = g.sum; const clash = (g.clash || []).filter((id) => (S.plans || []).some((p) => p.id === id)); const l = [];
  if (s.pop) l.push(line('home', many('rg_b_pop', s.pop))); l.push(s.moved ? line('pierre', many('rg_b_moved', s.moved)) : line('pierre', t('rg_b_moved0'))); if (s.stayed) l.push(line('check', many('rg_b_stayed', s.stayed)));
  if (s.roads) l.push(line('route', many('rg_b_roads', s.roads))); if (s.relays) l.push(line('convoi', many('rg_b_relays', s.relays)));
  l.push(line('site', t('rg_b_iter')), line('credits', t('rg_b_stock')), line('cadenas', t('rg_b_copy'))); if (clash.length) l.push(line('alert', many('rg_b_clash', clash.length), 'warn'));
  return `<h2>${t('rg_b_t')}</h2><p>${t('rg_b_d')}</p><div class="gains lines">${l.join('')}</div>${btn('regionvisit', t('rg_visit'), { cls: 'main wide', icon: 'eye' })}${btn('regionlist', t('rg_list'), { cls: 'soft wide' })}${btn('closemodal', t('rg_go'), { cls: 'soft wide' })}`;
}
const wayText = ([a, b]) => (b == null ? t('rg_way0') : a == null ? t('rg_way1', { b: num(b) }) : t('rg_way', { a: num(a), b: num(b) }));
/** Ce que le passage a changé, mine par mine. Toucher une ligne amène la carte dessus. */
export function regionPanel(S) {
  const g = S.region; if (!g || g.fresh) return { title: t('rg_list'), icon: 'map', body: `<p>${t('rg_none')}</p>` };
  const rows = g.moved.map((m) => { const b = find(S, m.id); return `<button type="button" class="card row" data-a="regiongo" data-v="${m.id}"${b ? '' : ' disabled'}>${ic(iconOf({ type: m.type, act: 1, lvl: 1 }))}<span class="ct"><b>${t(m.type)}</b><small>${b ? wayText(m.way) : t('rg_gone')}</small>${b && m.relay && b.was?.haul != null ? `<small>${t('rg_relay')}</small>` : ''}</span>${ic(b ? 'chevron' : 'close')}</button>`; }).join('');
  const clash = (g.clash || []).filter((id) => (S.plans || []).some((p) => p.id === id));
  return { title: t('rg_list'), icon: 'map', body: `<p>${t('rg_list_d')}</p><div class="acts">${btn('regionvisit', t('rg_visit'), { cls: 'main', icon: 'eye' })}${btn('regionlayer', t('rg_layer'), { cls: 'soft', icon: 'map' })}</div>${clash.length ? `<h3>${t('rg_clash_t')}</h3><p class="hintt">${t('rg_clash_d')}</p><div class="trials">${clash.map((id) => { const p = S.plans.find((x) => x.id === id); return btn('planopen', p.type && BUILDINGS[p.type] ? t(p.type) : t('pn_tag'), { v: id, cls: 'soft wide' }); }).join('')}</div>` : ''}<h3>${t('rg_mines_t')}</h3>${rows ? `<div class="trials">${rows}</div>` : `<p class="hintt">${t('rg_b_moved0')}</p>`}<h3>${t('rg_roads_t')}</h3><p>${g.roads.length ? many('rg_b_roads', g.roads.length) : t('rg_roads0')}</p>${btn('regionrecap', t('rg_again'), { cls: 'soft wide' })}<p class="hintt">${t('rg_back_hint')}</p>` };
}

/** Les étapes de la visite. Chacune dit où regarder et quel calque montrer ; une étape sans rien à montrer n'existe pas. */
export function visitSteps(S) {
  const g = S.region || {}; const moved = (g.moved || []).map((m) => find(S, m.id)).filter(Boolean); const mid = (PLAIN.from + PLAIN.to + 1) / 2; const out = [{ k: 'relief', c: mid, r: 12, d: 96, layer: '' }, { k: 'ores', c: mid, r: mid - 4, d: 150, layer: 'mines' }];
  const see = (b) => ({ c: b.c + wideOf(b) / 2, r: b.r + tallOf(b) / 2, d: 44 }); if (moved.length) out.push({ k: 'mines', ...see(moved[0]), layer: 'region', x: t(moved[0].type) });
  if (g.roads?.length) { const k = g.roads[Math.floor(g.roads.length / 2)]; out.push({ k: 'roads', c: (k % N) + 0.5, r: Math.floor(k / N) + 0.5, d: 50, layer: 'region' }); }
  out.push({ k: 'plain', c: mid, r: mid, d: 92, layer: '' }, { k: 'next', c: mid, r: mid, d: 120, layer: 'mines' }); return out;
}
export function visitBar(S, i) {
  const l = visitSteps(S); const s = l[i]; const last = i === l.length - 1;
  return `<div class="lhead"><b>${t(`rg_v_${s.k}`)}</b><small>${i + 1}/${l.length}</small><button type="button" class="round" data-a="regionstop" aria-label="${t('close')}">${ic('close')}</button></div><p>${t(`rg_v_${s.k}_d`, { x: s.x || '' })}</p><div class="acts two">${i ? btn('regionstep', t('back'), { v: i - 1, cls: 'soft' }) : btn('regionstop', t('rg_v_stop'), { cls: 'soft' })}${last ? btn('regionstop', t('rg_v_end'), { cls: 'main', icon: 'check' }) : btn('regionstep', t('rg_v_on'), { v: i + 1, cls: 'main' })}</div>`;
}
const dot = (color, text) => `<span><i style="background:#${color.toString(16).padStart(6, '0')}"></i>${text}</span>`;
export const regionBar = () => `<div class="lhead"><b>${t('rg_layer')}</b><button type="button" class="round" data-a="layers" aria-label="${t('close')}">${ic('close')}</button></div><p>${t('rg_layer_d')}</p><div class="legend">${dot(TONE.good, t('rg_l_new'))}${dot(TONE.warn, t('rg_l_old'))}${dot(TONE.road, t('rg_l_road'))}</div>${btn('regionlist', t('rg_list'), { cls: 'soft wide' })}`;

const day = (at) => new Date(at).toLocaleString(getLang() === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
/** Paramètres, sauvegarde : revenir à la carte d'avant, reprendre la nouvelle, ou relancer un passage qui n'a pas abouti. `info` : ce que contiennent les copies. */
export function regionBox(S, ui) {
  const x = ui.region; if (!x) return ''; const sure = (k, a, b) => t(ui.sure === k ? b : a);
  if (S.region) return x.back ? `<div class="box"><b>${t('rg_s_back')}</b><p>${t('rg_s_back_d', { x: day(x.back) })}</p>${btn('regionback', sure('regionback', 'rg_s_back_go', 'rg_s_back_go2'), { cls: 'soft' })}</div>` : '';
  if (!x.old) return ''; return `<div class="box"><b>${t('rg_s_new')}</b><p>${t(x.why ? 'rg_s_fail' : 'rg_s_new_d')}</p><div class="acts">${x.next ? btn('regionforth', sure('regionforth', 'rg_s_forth', 'rg_s_forth2'), { cls: 'main' }) : ''}${btn('regiontry', t('rg_s_try'), { cls: x.next ? 'soft' : 'main' })}</div></div>`;
}
