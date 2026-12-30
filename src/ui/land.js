// Aménager la région : place d'ITER, plans à bâtir plus tard, coupe des forêts, distance aux entrepôts. Textes et panneaux seulement.
import { BUILDINGS, JOBS, N } from '../core/data.js';
import * as C from '../core/commands.js';
import * as E from '../core/economy.js';
import { siteCheck, sitePrice, planCells, planClash } from '../core/site.js';
import { siteOf } from '../core/world.js';
import { lodesIn } from '../core/lodes.js';
import { genOf } from '../core/relief.js';
import { terrain } from '../core/world.js';
import { groveView, hardOn, living, GROVE } from '../core/forest.js';
import { HAUL, haulOf, haulView, haulGain, haulOn, hauls, lossAt, depotMap } from '../core/depots.js';
import { ROADS } from '../core/roads.js';
import { LINES } from '../core/transit.js';
import { t, num } from '../core/i18n.js';
import { fold } from './flows.js';
import { ic } from './icons.js';
import { btn, fmtTime, whyText, failText, priceTags, iconOf } from './panels.js';
import { techNeed, laterText } from './after.js';

const pct = (x) => num(Math.round(x * 1000) / 10);
/** Ce que dit une idée d'emplacement, vérifié sur cette carte avant d'être affiché. */
function spotText(S, o) {
  if (genOf(S.seed) < 3) return t(`si_${o.id}_d`); const near = (kind) => lodesIn(terrain(S.seed)).some((l) => l.kind === kind && l.cells.some((k) => Math.max(Math.abs((k % N) - o.c - 3), Math.abs(Math.floor(k / N) - o.r - 3)) <= 17));
  if (o.id === 'usines') return t(near('pierre') || near('fer') ? 'si_usines_s' : 'si_usines_d'); if (o.id === 'centre') return t(siteCheck(S, o.c, o.r).linked ? 'si_centre_s' : 'si_centre_d'); return t('si_rive_d');
}
/** Barre du choix de l'emplacement : les critères, tous visibles, puis trois idées. */
export function siteBar(S, p) {
  const x = p.check; const state = x.why ? 'bad' : x.linked ? 'linked' : 'road'; const line = (o) => `<span class="${o.ok ? 'ok' : o.soft ? 'wait' : 'no'}">${ic(o.ok ? 'check' : o.soft ? 'route' : 'close')}${o.k === 'acces' && o.soft && !x.why && o.n ? t('si_acces_n', { n: num(o.n) }) : o.k === 'ressources' && !o.ok && o.lost?.length ? t('si_lost', { x: o.lost.map((k) => t(`z_${k}`)).join(', ') }) : t(`si_${o.k}`)}</span>`;
  const covers = (x.covers || []).filter((o) => o.n > 3); const spots = p.spots.map((o) => `<button type="button" data-a="sitespot" data-v="${o.id}" aria-pressed="${o.c === p.c && o.r === p.r}"><span>${t(`si_${o.id}`)}</span></button>`).join(''); const here = p.spots.find((o) => o.c === p.c && o.r === p.r);
  const price = sitePrice(S); const pay = price ? C.canPay(S, price.cost, price.mats) : { ok: true }; const here0 = price && siteOf(S).c === p.c && siteOf(S).r === p.r; const off = x.why || here0 || pay.error;
  const bill = price ? `<p class="meta mats">${priceTags(price)}</p>${pay.error ? `<p class="neg">${failText(pay)}</p>` : ''}` : '';
  return `<div class="pinfo"><b>${t(price ? 'si_pay_t' : 'si_t')}</b><p class="sstate ${state}" role="status">${ic({ bad: 'close', linked: 'check', road: 'route' }[state])}<b>${x.why ? whyText(`site_${x.why}`) : t(`si_st_${state}`)}</b></p><p>${state === 'road' ? t(x.path ? 'si_far_d' : 'si_far_hard') : state === 'bad' ? t('si_free') : here ? spotText(S, here) : t('si_free')}${!x.why && covers.length ? ` ${t('si_covers', { x: covers.map((o) => `${t(`z_${o.k}`)} (${num(o.n)})`).join(', ') })}` : ''}</p><p class="crit">${x.list.map(line).join('')}</p>${bill}</div><div class="seg pens spots">${spots}</div><button type="button" class="btn soft" data-a="sitelater">${ic('close')}<span>${t(p.first ? 'si_later' : 'cancel')}</span></button><button type="button" class="btn main" data-a="siteok" ${off ? 'aria-disabled="true"' : ''}>${ic('check')}<span>${price ? `${t(p.sure ? 'si_pay_sure' : 'si_pay_ok')} · ${num(price.cost)}` : t('si_ok')}</span></button>`;
}
/** Ce que coûtera un plan le jour où on le bâtira. */
export function planCost(S, p) {
  if (p.k === 'b') return C.priceOf(p.type, p.size || 0); const n = p.cells.length; if (p.k === 'road') return { cost: n * (ROADS.price[p.kind] || 0), mats: {} }; if (LINES[p.k]) return { cost: n * LINES[p.k].price, mats: {} }; return { cost: 0, mats: {} };
}
export const planName = (p) => (p.k === 'b' ? t(p.type) : p.k === 'road' ? t(`rk_${p.kind || 'rue'}`) : p.k === 'lots' ? t('quarter_t') : t(`line_${p.k}`));
export const planIcon = (p) => (p.k === 'b' ? iconOf({ type: p.type, act: 1, lvl: 1 }) : p.k === 'road' ? 'route' : p.k === 'lots' ? 'home' : LINES[p.k]?.stop || 'route');
/** Tout ce qui manque pour payer un bâtiment, une phrase par manque : l'argent, puis chaque matière. */
export const lacks = (S, { cost, mats = {} }) => [C.canPay(S, cost), ...Object.entries(mats).map(([r, q]) => C.canPay(S, 0, { [r]: q }))].filter((x) => x.error).map(failText);
/** Fiche d'un plan : emprise, conflit, coût futur, emplois, services et condition de déblocage. */
export function planPanel(S, id, ui) {
  const p = (S.plans || []).find((x) => x.id === id); if (!p) return null; const cost = planCost(S, p); const clash = planClash(S, p); const d = p.k === 'b' && BUILDINGS[p.type]; const locked = d && !C.available(S, p.type); const n = planCells(S, p).length; const fact = (a, b) => `<div class="fact"><small>${a}</small><b>${b}</b></div>`; const miss = d && !locked ? lacks(S, cost) : [];
  let h = miss.length ? `<div class="why warn" role="status"><p><b>${miss.join('<br>')}</b></p></div>` : ''; // ce qui manque se lit avant de toucher « Construire »
  h += `<p class="hintt">${t('pn_note')}</p><div class="facts">${fact(t('pn_size'), p.k === 'b' ? t('size_cells', { a: p.w, b: p.h }) : t('pn_cells', { n: num(n) }))}${fact(t('pn_cost'), cost.cost ? num(cost.cost) : t('free'))}${d ? fact(t('pn_jobs'), num(Object.values(d.jobs || {}).reduce((a, b) => a + b, 0))) : ''}</div>`;
  if (Object.keys(cost.mats || {}).length) h += `<p class="meta mats">${Object.entries(cost.mats).map(([r, q]) => `<span>${ic(r)}${num(q)}</span>`).join('')}</p>`;
  if (d) { const l = [...JOBS.filter((k) => d.jobs?.[k]).map((k) => `${num(d.jobs[k])} ${t(`jobs_${k}`).toLowerCase()}`), ...Object.entries(d.serv || {}).map(([k, q]) => `${t(`v_${k}`)} +${num(q)}`), ...Object.keys(d.service || {}).map((k) => `${t(`n_${k}`)} +${num(d.service[k])}`), ...Object.keys(d.out || {}).map((k) => t(`r_${k}`))]; if (l.length) h += `<ul class="rows">${l.map((x) => `<li><span>${x}</span></li>`).join('')}</ul>`; }
  if (locked) h += `<div class="why"><p>${t('pn_lock', { x: laterText(S, p.type) })}</p>${techNeed(S, p.type) ? btn('tech', t('show'), { v: techNeed(S, p.type), cls: 'soft small' }) : ''}</div>`;
  h += clash ? `<div class="why warn"><p>${t('pn_clash', { x: whyText(clash) })}</p></div>` : `<div class="why good"><p>${t('pn_free')}</p></div>`;
  h += `<div class="acts">${btn('planbuild', p.k === 'b' && cost.cost ? `${t('build')} · ${num(cost.cost)}` : t(p.k === 'b' ? 'build' : 'pn_draw'), { v: id, cls: locked || clash || miss.length ? 'soft' : 'main', icon: 'check', off: locked || !!clash || miss.join(' ') })}${p.k === 'b' ? btn('planmove', t('move'), { v: id, cls: 'soft', icon: 'move' }) : ''}${btn('plandrop', t('pn_drop'), { v: id, cls: 'danger', icon: 'trash' })}</div>`;
  return { title: planName(p), icon: planIcon(p), sub: t('pn_sub'), body: h };
}
/** Forêt d'une cabane : parcelles par état, bois durable, prochain retour, et façon de couper. */
export function groveBox(S, b) {
  if (b.trees == null || !living(S)) return ''; const v = groveView(S, b); const q = (x) => num(Math.round(E.capOf(S, { ...b, trees: x }) * 10) / 10); const hard = hardOn(b); const bar = ['mature', 'jeune', 'coupe'].map((k) => (v.n[k] ? `<i class="gr ${k}" style="flex:${v.n[k]}"></i>` : '')).join('');
  return `<div class="box"><b class="ih">${ic('tree')}<span>${t('gv_t', { n: num(v.total) })}</span></b><div class="grove">${bar}</div><p class="meta"><span>${t('gv_mature', { n: num(v.n.mature) })}</span><span>${t('gv_jeune', { n: num(v.n.jeune) })}</span><span>${t('gv_coupe', { n: num(v.n.coupe) })}</span></p><ul class="rows"><li><span>${t('gv_sure')}</span><b>${t('gv_rate', { n: q(v.sure) })}</b></li><li><span>${t('gv_next')}</span><b>${v.next ? fmtTime(Math.max(60, v.next)) : t('gv_all')}</b></li></ul>
    <div class="seg"><button type="button" data-a="cut" data-v="${b.id}" data-w="" aria-pressed="${!hard}"><span>${t('gv_soft')}</span><small>${t('gv_soft_d')}</small></button><button type="button" data-a="cut" data-v="${b.id}" data-w="1" aria-pressed="${hard}"><span>${t('gv_hard')}</span><small>${t('gv_hard_d', { a: num((GROVE.hard.rate - 1) * 100), b: num((1 - GROVE.hard.poor) * 100) })}</small></button></div>${btn('protect', t('gv_keep'), { v: b.id, cls: 'soft wide', icon: 'tree' })}</div>`;
}
/** Distance d'un atelier à son dépôt. */
export function haulBox(S, b) {
  if (!haulOn(S) || !hauls(b) || b.far) return ''; const d = haulOf(S, b); const v = lossAt(d); if (!v) return `<p class="lockt good">${ic('stock')}${t('hl_ok', { n: num(d) })}</p>`;
  return `<div class="why warn"><p>${d == null ? t('hl_none', { n: num(HAUL.max) }) : t('hl_far', { n: num(d), p: pct(v) })}</p>${btn('build', t('entrepot'), { v: 'entrepot', cls: 'soft small', icon: 'stock' })}</div>`;
}
/** Diagnostic d'une ancienne ville, avant d'activer les distances. */
export function haulPage(S) {
  if (S.land) return ''; const v = haulView(S); const on = haulOn(S); if (!v.all) return ''; const old = !on;
  const body = `<p>${t(old ? 'hl_old' : 'hl_d', { a: num(HAUL.free), b: num(HAUL.max) })}</p><p>${v.slow.length ? t(`${old ? 'hl_slow' : 'hl_now'}${v.slow.length > 1 ? '' : 1}`, { n: num(v.slow.length), m: num(v.all), p: pct(v.mean) }) : t('hl_all')}</p>${v.slow.length ? `<ul class="rows hauls">${v.slow.slice(0, 5).map((x) => `<li data-a="see" data-v="${x.b.id}" tabindex="0" role="button">${ic(iconOf(x.b))}<span>${t(x.b.type)}<small>${x.d == null ? t('hl_noroad') : t('hl_cells', { n: num(x.d) })}</small></span><b class="neg">−${pct(x.v)} %</b></li>`).join('')}</ul>` : ''}${old ? btn('distances', t('hl_on'), { v: '1', cls: 'main wide', icon: 'check' }) : S.flags.distances ? btn('distances', t('hl_off'), { v: '', cls: 'soft wide' }) : ''}`;
  return old || !v.slow.length ? `<div class="box"><b class="ih">${ic('stock')}<span>${t('hl_t')}</span></b>${body}</div>` : fold('haul', `${ic('stock')}<span>${t('hl_t')}</span><em>${t('hl_nb', { n: num(v.slow.length) })}</em>`, body);
}
/** Pendant la pose : ce que ce lieu change pour les distances. */
export function haulHint(S, p) {
  if (!haulOn(S) || !BUILDINGS[p.type]) return ''; const at = { id: p.id || -1, type: p.type, c: p.c, r: p.r, w: p.w, h: p.h, lvl: 1 };
  if (BUILDINGS[p.type].store) { const T = p.id ? { ...S, buildings: S.buildings.filter((b) => b.id !== p.id) } : S; const l = haulGain(T, at); return l.length ? t(l.length > 1 ? 'hl_gain' : 'hl_gain1', { n: num(l.length), x: `${t(l[0].b.type)} +${pct(l[0].gain)} %` }) : t('hl_nogain'); }
  if (!hauls(at)) return ''; const d = haulOf(S, at, depotMap(S)); return d == null ? '' : lossAt(d) ? t('hl_far', { n: num(d), p: pct(lossAt(d)) }) : t('hl_ok', { n: num(d) });
}
/** Ouvrages et pentes d'un tracé : « 1 pont de 3 cases, 2 pentes ». */
export function worksText(p) {
  const l = p.spans.map((x) => t(x.kind === 'pont' ? 'wk_pont' : 'wk_tunnel', { n: num(x.n), c: num(x.n * ROADS.works[x.kind]) })); if (p.slopes) l.push(t(p.slopes > 1 ? 'wk_slopes' : 'wk_slope', { n: num(p.slopes) })); return l.join(', ');
}
/** Profil d'un tracé, de gauche à droite : paliers, ponts et tunnels. */
export function profile(cells, level, works) {
  if (cells.length < 2) return ''; const w = 100 / cells.length; const y = (k) => 26 - level(k) * 7; const line = cells.map((k, i) => `${(i * w).toFixed(1)},${y(k)} ${((i + 1) * w).toFixed(1)},${y(k)}`).join(' '); const marks = cells.map((k, i) => (works[k] ? `<rect class="${works[k]}" x="${(i * w).toFixed(1)}" y="${works[k] === 'pont' ? y(k) : y(k) - 8}" width="${w.toFixed(1)}" height="${works[k] === 'pont' ? 6 : 8}"/>` : '')).join('');
  return `<svg class="profile" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">${marks}<polyline points="${line}"/></svg>`;
}
export { siteCheck, N };
