// Page Électricité : ce que la ville produit, ce qu'elle demande, qui passe en premier, et l'échange avec les voisins.
import { centresBox } from './nations.js';
import { BUILDINGS, SERVICES } from '../core/data.js';
import * as E from '../core/economy.js';
import { GROUPS, LINE, linePrice, hourOf, homeCurve, sunAt, windOf } from '../core/power.js';
import { t, num } from '../core/i18n.js';
import { ic } from './icons.js';
import { btn, sw, bar } from './panels.js';

const low = (k) => t(k).toLowerCase();
/** Petite barre du haut : l'heure, et le vent si une éolienne existe. */
export const windArrow = (n) => `<svg class="ic wind w${n}" viewBox="0 0 32 32" aria-hidden="true">${[1, 2, 3].map((i) => `<path d="M${4 + (i - 1) * 8} 8l8 8-8 8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity="${i <= n ? 1 : 0.22}"/>`).join('')}</svg>`;
export const skyIcon = (h) => ic(h >= 6 && h < 19 ? 'soleil' : 'lune');
const skyLine = (S) => { const P = S.flow.power; const wind = S.buildings.some((b) => b.type === 'eolienne'); return `<div class="skyl"><span>${skyIcon(P.hour)}<b>${t('hour_h', { n: num(Math.floor(P.hour)) })}</b></span>${wind ? `<span>${windArrow(P.wind)}<b>${t(`el_wind${P.wind}`)}</b></span>` : ''}</div>`; };

/** Ce que donne chaque type de centrale à cet instant, et pourquoi il donne moins. */
function plantRows(S) {
  const F = S.flow; const P = F.power; const by = new Map();
  for (const b of S.buildings) { if (!E.def(b).serv?.courant || b.far) continue; const o = by.get(b.type) || { n: 0, now: 0, cap: 0, why: '', id: b.id }; const f = F.b.get(b.id); o.n += 1; o.now += f?.rate || 0; o.cap += f?.cap || E.servOf(S, b)?.q || 0; if (b.trip) o.why = t('el_trip'); else if (f?.causes.some((c) => c.k === 'coffre')) o.why ||= t('el_store'); const u = f?.causes.find((c) => c.k === 'fuel'); if (u) o.why ||= t('el_fuel', { x: low(`r_${u.res}`) }); by.set(b.type, o); }
  const list = [...by].sort((a, b) => b[1].cap - a[1].cap); if (!list.length) return `<p class="hintt">${t('el_none')}</p>`;
  return `<ul class="rows tap plants">${list.map(([k, o]) => { const s = BUILDINGS[k].source; const note = o.why || (s === 'soleil' && P.sun < 0.02 ? t('el_night') : s === 'vent' ? t(`el_wind${P.wind}`) : ''); return `<li><button type="button" data-a="select" data-v="${o.id}">${ic(PLANT_ICON[k] || 'courant')}<span>${t(k)}${o.n > 1 ? ` ×${o.n}` : ''}${bar(o.now / Math.max(1, o.cap))}${note ? `<small class="${o.why ? 'neg' : ''}">${note}</small>` : ''}</span><b>${num(o.now)} / ${num(o.cap)}</b></button></li>`; }).join('')}<li class="plain">${ic('route')}<span>${t('el_base')}</span><b>${num(SERVICES.courant.base)}</b></li></ul>`;
}
export const PLANT_ICON = { biomasse: 'bois', centrale: 'charbon', gaz: 'gaz', solaire: 'soleil', eolienne: 'vent', hydrolienne: 'riviere', barrage: 'riviere', bassin: 'riviere', incinerateur: 'dechets', nucleaire: 'atome', fusion: 'module', batterie: 'batterie' };

/** Une journée d'un coup d'œil : la demande suit les habitants, l'offre suit le soleil. */
function dayChart(S) {
  const F = S.flow; const P = F.power; const flat = P.asks.maisons[0] / homeCurve(P.hour); const rest = P.need - P.asks.maisons[0]; let sunny = 0; let steady = SERVICES.courant.base; const now = sunAt(P.hour);
  for (const b of S.buildings) { const s = !b.far && E.def(b).serv?.courant ? E.servOf(S, b) : null; if (!s) continue; if (E.def(b).source === 'soleil') sunny += s.q; else steady += P.avail.get(b.id) || 0; } if (now > 0.05 && sunny) sunny *= Math.min(1.2, S.buildings.filter((b) => E.def(b).source === 'soleil').reduce((n, b) => n + (P.avail.get(b.id) || 0), 0) / (sunny * now));
  const N = 48; const need = []; const give = []; for (let i = 0; i <= N; i += 1) { const h = (i / N) * 24; need.push(flat * homeCurve(h) + rest); give.push(steady + sunny * sunAt(h)); }
  const top = Math.max(...need, ...give, 1) * 1.12; const X = (i) => ((i / N) * 300).toFixed(1); const Y = (v) => (92 - (v / top) * 84).toFixed(1); const path = (l) => l.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join(''); const x = (P.hour / 24) * 300;
  return `<svg class="day" viewBox="0 0 300 112" role="img" aria-label="${t('el_day_d')}"><path d="M0 8h75v84H0zM237 8h63v84h-63z" fill="#12284a" opacity=".07"/><path d="${path(give)}L300 92L0 92Z" fill="#ffd23f" opacity=".45"/><path d="${path(give)}" fill="none" stroke="#e59a00" stroke-width="2.5"/><path d="${path(need)}" fill="none" stroke="#2678dc" stroke-width="3" stroke-linejoin="round"/><path d="M${x.toFixed(1)} 6V92" stroke="#12284a" stroke-width="2" stroke-dasharray="3 3"/>${[0, 6, 12, 18, 24].map((h) => `<text x="${(h / 24) * 300}" text-anchor="${h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}" y="107" font-size="12" fill="#56698a" font-weight="700">${t('hour_h', { n: h })}</text>`).join('')}</svg><p class="hintt">${t('el_day_d')}</p>`;
}
export function powerPage(S) {
  const F = S.flow; const P = F.power; const G = S.grid; const short = P.short > 0.5; const made = [...P.load].reduce((n, [id, x]) => n + (P.avail.get(id) || 0) * x, 0) + Math.min(P.need, SERVICES.courant.base);
  const cut = GROUPS.filter((g) => P.groups[g].v < 0.98).map((g) => low(`gr_${g}`)); const lines = [];
  if (!short) lines.push(t('el_ok')); if (P.batt < -0.5) lines.push(t('el_batt', { n: num(-P.batt) })); if (P.bought > 0.5) lines.push(t('el_bought', { n: num(P.bought) })); if (P.softGot > 0.5) lines.push(t('el_soft'));
  const o = S.order || GROUPS; const cheap = P.price < 0.9 ? 1 : P.price < 1.35 ? 2 : 3; const money = F.money.power;
  return `${skyLine(S)}<div class="facts ${P.size ? '' : 'two'}"><div class="fact"><small>${t('el_made')}</small><b>${num(made)}</b></div><div class="fact ${short ? 'warn' : ''}"><small>${t('el_need')}</small><b>${num(P.need)}</b></div>${P.size ? `<div class="fact"><small>${t('el_held')}</small><b>${num(P.held)} / ${num(P.size)}</b></div>` : ''}</div>
    <div class="why ${short ? 'warn' : 'good'}"><p>${short ? t('el_short', { n: num(Math.ceil(P.short)), x: cut.length ? t('el_cut', { x: cut.join(', ') }) : '' }) : lines.join(' ')}</p></div>
    <h3>${t('el_plants')}</h3>${plantRows(S)}<div class="acts">${btn('energy', t('build'), { cls: short ? 'main' : 'soft', icon: 'build' })}</div>
    <h3>${t('el_day')}</h3>${dayChart(S)}
    <h3>${t('el_order')}</h3><p class="hintt">${t('el_order_d')}</p><ul class="rows order4">${o.map((g, i) => { const x = P.groups[g]; const off = g === 'chantier' && (S.land || x.need < 0.01); return `<li><i>${i + 1}</i>${ic({ maisons: 'home', vital: 'sante', usines: 'usine', chantier: 'site' }[g])}<span>${t(`gr_${g}`)}<small class="${x.v < 0.98 ? 'neg' : ''}">${off ? num(0) : `${num(x.got)} / ${num(x.need)}`}</small></span>${i ? `<button type="button" class="round" data-a="first" data-v="${g}" aria-label="${t('el_up')} : ${t(`gr_${g}`)}">${ic('up')}</button>` : ''}</li>`; }).join('')}</ul>
    <h3>${t('el_line')}</h3><p class="hintt">${t('el_cap', { n: num(P.line) })} ${t(`el_p${cheap}`)}. ${money > 0.5 ? t('el_gain', { n: num(money) }) : money < -0.5 ? t('el_cost', { n: num(-money) }) : ''}</p>${sw('grid', G.buy, t('el_buy'), '', 'buy')}${sw('grid', G.sell, t('el_sell'), '', 'sell')}${G.lvl < LINE.max ? btn('growline', `${t('el_grow', { n: num(P.line + LINE.step) })} · ${num(linePrice(S))}`, { cls: 'soft wide', icon: 'up', off: S.credits < linePrice(S) }) : ''}${centresBox(S)}`;
}
/** Faut-il montrer l'heure et le vent en jeu ? Dès que la ville a une centrale. */
export const skyOn = (S) => S.buildings.some((b) => E.def(b).serv?.courant && !b.far);
export const skyChip = (S) => { const h = hourOf(S); return `${skyIcon(h)}${S.buildings.some((b) => b.type === 'eolienne') ? windArrow(windOf(S)) : ''}`; };
export const fuelText = (S, b) => { const u = E.fuelOf(S, b); return u ? t('b_fuel', { x: low(`r_${u.r}`) }) : ''; };
