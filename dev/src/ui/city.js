// Fiches de la ville : maisons, habitants, argent et commerce. Tout tient en « ce qu'il faut » et « ce qui manque ».
import { JOBS, NEEDS, RES, RES_KEYS, SERVICES, TAX, SHIP, MONEY, MODES, AIR, HOME_MATS } from '../core/data.js';
import * as E from '../core/economy.js';
import * as C from '../core/commands.js';
import { t, num, signed } from '../core/i18n.js';
import { alerts } from '../core/goals.js';
import { growthBlock, conditions, nextIn } from '../core/town.js';
import { ic } from './icons.js';
import { btn, sw, bar, why as whyRow, alertRows, fmtTime, knownRes } from './panels.js';
import { LISTS, ready, cure, needIcon } from './advice.js';

const ICON = { commerce: 'shop' };
const tile = (n, ok) => `<span class="nt ${ok ? 'ok' : 'no'}">${ic(ICON[n] || n)}<b>${t(`n_${n}`)}</b>${ic(ok ? 'check' : 'close')}</span>`;
const tiles = (S, i) => LISTS.slice(0, i + 1).flat().map((n) => tile(n, S.sat[n] >= NEEDS.ok)).join('');

/** Taille d'une maison : combien de monde elle loge, ce que coûte la suivante, et son verrou. */
function sizeBox(S, b) {
  const n = b.size || 1; const mats = HOME_MATS[n + 1]; const pips = `<span class="pips">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`; let h = `<h3>${t('size_t')}</h3><div class="lvl">${pips}<small>${t('size_n', { n: num(E.homesOf(b)) })}</small></div>`;
  if (!mats) return `${h}<p class="hintt">${t('size_max')}</p>`; const can = C.canEnlarge(S, b);
  h += `<p class="meta mats"><span>${t('size_next', { n: num(E.homesOf({ ...b, size: n + 1, room: 0 })) })}</span>${Object.entries(mats).map(([r, q]) => `<button type="button" class="${S.stock[r] < q ? 'neg' : ''}" data-a="res" data-v="${r}">${ic(r)}${num(Math.min(q, Math.floor(S.stock[r])))} / ${q}</button>`).join('')}</p>`;
  return `${h}${btn('enlarge', t('size_go'), { v: b.id, cls: can.error ? 'soft wide' : 'main wide', icon: 'up', off: !!can.error })}${sw('hold', !!b.hold, t('hold_t'), t('hold_d'), b.id)}`;
}
export function housePanel(S, b) {
  const i = (b.act || 1) - 1; const people = Math.round(E.liveIn(S, b)); const pay = Math.round(people * E.payOf(S, i)); const air = E.airAt(E.airOf(S), b); let h = '';
  h += `<div class="duo"><div><small>${t(`jobs_${JOBS[i]}`)}</small><b>${ic(JOBS[i])}${num(people)} / ${num(E.homesOf(b))}</b></div><div><small>${t('tax_h')}</small><b>${ic('credits')}${num(pay)} ${t('permin')}</b></div></div><h3>${t('need_now')}</h3><div class="nts">${tiles(S, i)}</div><h3>${t('pay_t')}</h3><ul class="rows pay">${E.payList(S, i).map((x) => `<li>${ic(needIcon(x.k))}<span>${t(`n_${x.k}`)}</span><b class="${x.v < x.top * 0.9 ? 'neg' : ''}">${num(x.v * people)} / ${num(x.top * people)}</b></li>`).join('')}</ul>`;
  if (b.type === 'residence' && b.lvl < JOBS.length) {
    const to = JOBS[b.lvl]; const why = E.promotionBlock(S, b, S.flow, true) || S.climb; const f = why && cure(S, why);
    h += `<h3>${t('need_next', { x: t(`jobs_${to}`).toLowerCase() })}</h3><div class="nts">${LISTS[b.lvl].map((n) => tile(n, ready(S, n))).join('')}</div>${whyRow(S, 'evo', t(b.act < b.lvl ? 'w_act' : why === 'act' ? 'w_act' : `w_${why || 'pret'}`), f, why ? '' : 'good')}${sw('lock', !!b.lock, t('lock_t'), t('lock_d', { x: t(`jobs_${JOBS[b.lvl - 1]}`).toLowerCase() }), b.id)}`;
  } else if (b.type === 'residence') h += `<div class="why good"><p>${t('w_max')}</p></div>`;
  if (b.type === 'residence') h += sizeBox(S, b);
  if (air > AIR.bad) h += whyRow(S, 'air', t('air_home', { n: num(air * AIR.loss * 100) }), { build: 'parc' });
  return h;
}

/** Pourquoi la ville grandit ou non, avec le geste qui débloque. */
export function growthBox(S) {
  const g = growthBlock(S); if (!g || g.ok) return `<div class="why good"><p>${t('grow_ok')}</p></div>`;
  return whyRow(S, 'grow', t(`grow_${g.why}`), g.why === 'place' ? { quarter: true } : g.why === 'impots' ? { text: 'h_impots' } : g.why === 'emploi' ? { text: 'h_emploi' } : cure(S, g.why));
}
export const waitIcon = (why) => ({ repas: 'repas', eau: 'eau', commerce: 'shop', courant: 'courant', emploi: 'o', impots: 'credits' }[why] || 'home');
/** Liste de tout ce qu'il faut pour qu'une maison se construise, coché ou non. */
export const checklist = (S) => `<ul class="rows cond">${conditions(S).map((c) => `<li class="${c.ok ? 'ok' : 'no'}">${ic(waitIcon(c.k))}<span>${t(`co_${c.k}`)}</span>${ic(c.ok ? 'check' : 'close')}</li>`).join('')}</ul>`;
/** Fiche d'un quartier : ouverte en touchant une parcelle libre. */
export function lotsPanel(S) {
  const g = growthBlock(S); return { title: t('quarter'), icon: 'home', body: `${growthBox(S)}<h3>${t('co_t')}</h3>${checklist(S)}<p class="hintt">${g?.ok ? t('co_in', { n: num(nextIn(S)) }) : t('co_d')}</p>` };
}
const locks = (S, i) => { const n = S.buildings.filter((b) => b.type === 'residence' && b.lock && b.lvl === i + 1).length; return n ? `<p class="hintt">${ic('cadenas')} ${t(n > 1 ? 'locks' : 'lock1', { n: num(n) })}</p>` : ''; };
export function peoplePage(S) {
  const F = S.flow; const top = Math.min(JOBS.length - 1, Math.max(0, ...F.hab.map((n, i) => (n > 0.5 ? i : 0))) + 1);
  return `${growthBox(S)}${checklist(S)}${JOBS.slice(0, top + 1).map((k, i) => { const j = F.jobs[k]; const miss = Math.ceil(j.need - j.have - 0.05); return `<div class="box ppl"><div class="sline">${ic(k)}<b>${t(`jobs_${k}`)}</b><em>${num(F.hab[i])}</em></div>${miss > 0 ? `<p class="lack">${t(`a_jobs_${k}`, { n: num(miss) })}</p>` : ''}<div class="nts">${LISTS[i].map((n) => tile(n, F.hab[i] > 0.5 ? S.sat[n] >= NEEDS.ok : ready(S, n))).join('')}</div>${locks(S, i)}</div>`; }).join('')}<p class="hintt">${t('people_d')}</p>`;
}

// --- Argent
const taxRow = (S, k, v) => `<label class="range tax"><span>${ic(k === 'e' ? 'usine' : k)}<b>${t(k === 'e' ? 'tax_e' : `jobs_${k}`)}</b><output>${S.tax[k]} %</output></span><input type="range" data-tax="${k}" min="0" max="${TAX.max}" step="1" value="${S.tax[k]}" style="--v:${(S.tax[k] / TAX.max) * 100}%"><small data-taxn="${k}">${taxText(S, k, S.tax[k], v)}</small></label>`;
export function taxText(S, k, v, money) {
  const d = v - TAX.base; const note = k === 'e' ? (d > 0 ? 'tx_drag' : d < 0 ? 'tx_push' : 'tx_even') : v > TAX.flee ? 'tx_flee' : d > 0 && k === 'o' ? 'tx_slow' : d < 0 ? 'tx_low' : 'tx_mid';
  return `<b class="pos">+${num(money)} ${t('permin')}</b> · <span class="${note === 'tx_flee' || (k === 'e' && v > TAX.warn) ? 'neg' : ''}">${t(note, { n: num(Math.abs(d) * 100 * (d > 0 ? TAX.drag : TAX.push)) })}</span>`;
}
/** Un réglage par métier présent en ville, puis celui des entreprises. */
const taxRows = (S) => { const F = S.flow; return `<h3>${t('tax_h')}</h3><p class="hintt">${t('tax_h_d', { n: TAX.flee })}</p>${JOBS.filter((k, i) => !i || F.hab[i] > 0.5).map((k) => taxRow(S, k, F.taxes[JOBS.indexOf(k)])).join('')}<h3>${t('tax_e')}</h3><p class="hintt">${t('tax_e_d')}</p>${taxRow(S, 'e', F.money.firms)}`; };
export function moneyPage(S) {
  const m = S.flow.money; const row = (k, v, force) => (force || Math.abs(v) >= 0.5 ? `<li><span>${t(k)}</span><b class="${v < -0.5 ? 'neg' : v > 0.5 ? 'pos' : ''}">${signed(v)}</b></li>` : '');
  const left = C.advanceLeft(S); const take = Math.min(MONEY.advanceStep * (1 + S.stage), left); const ready1 = C.redressReady(S); const net = S.flow.net;
  return `<div class="lead"><span class="big ${net < 0 ? 'neg' : 'pos'}">${ic('credits')}${signed(net)} ${t('permin')}</span></div>${net < 0 && S.credits < 200 ? `<div class="why warn"><p>${t(S.mode === 'expert' ? 'broke_x' : 'broke_n')}</p></div>` : ''}
    ${taxRows(S)}
    <h3>${t('earn')}</h3><ul class="rows">${row('tax_h', m.homes, true)}${row('tax_e', m.firms, true)}${row('m_sales', m.sales, true)}${row('m_ships', Math.max(0, m.ships))}${row('m_power', Math.max(0, m.power))}</ul>
    <h3>${t('spend')}</h3><ul class="rows">${row('m_charges', -m.charges, true)}${row('m_buys', -m.buys)}${row('m_ships', Math.min(0, m.ships))}${row('m_power', Math.min(0, m.power))}${row('m_repay', -m.repay)}</ul>
    ${S.land ? `<p class="hintt">${t('land_share')}</p>` : `<div class="box"><b>${t('advance')}</b><p>${S.advance > 0 ? t('loan_due', { n: num(S.advance) }) : t('loan_d')}</p><div class="acts">${btn('advance', t('take', { n: num(take) }), { cls: 'soft', off: left < 1 })}</div></div>${ready1 || S.redress ? `<div class="box"><b>${t('redress')}</b><p>${S.redress ? t('redress_on', { n: num(S.redress) }) : t('redress_d', { n: MODES[S.mode].redress })}</p>${ready1 ? btn('redress', t('start'), { cls: 'main' }) : ''}</div>` : ''}`}${alerts(S).length ? `<h3>${t('watch')}</h3>${alertRows(S)}` : ''}`;
}

// --- Commerce
const step = (a, r, n) => `<span class="stepper"><button type="button" class="btn soft" data-a="${a}" data-v="${r}" data-w="-5" aria-label="−5">−</button><b>${num(n)}</b><button type="button" class="btn soft" data-a="${a}" data-v="${r}" data-w="5" aria-label="+5">+</button></span>`;
/** Réglage du comptoir pour une marchandise : garder, vendre au-dessus d'un seuil, acheter en dessous. */
export function counter(S, r) {
  if (!RES[r].sale) return ''; if (!E.tradeOpen(S)) return `<p class="hintt">${t('trade_no')}</p>`; const mode = S.autosell[r] ? 'sell' : S.autobuy?.[r] ? 'buy' : 'keep';
  return `<div class="seg">${['keep', 'sell', 'buy'].map((k) => `<button type="button" data-a="trade" data-v="${r}" data-w="${k}" aria-pressed="${mode === k}">${t(`tr_${k}`)}</button>`).join('')}</div>${mode === 'sell' ? `<div class="thr"><span>${t('tr_above')}</span>${step('reserve', r, S.reserve[r])}</div><p class="hintt">${t('tr_gain', { n: num(Math.max(1, E.priceOf(S, r))) })}</p>` : mode === 'buy' ? `<div class="thr"><span>${t('tr_below')}</span>${step('autobuy', r, S.autobuy[r])}</div><p class="hintt">${t('tr_cost', { n: num(E.buyPrice(S, r)) })}</p>` : ''}`;
}
export function shopBox(S) {
  const m = S.merchant; if (!m || S.time > m.end) return S.stage < 1 ? '' : `<p class="hintt">${t('shop_none')}</p>`;
  return `<div class="box shop"><b>${t('shop_t')}</b><p>${t('shop_d', { x: fmtTime(Math.max(60, m.end - S.time)) })}</p>${m.offers.map((o, i) => `<div class="order">${ic(o.res)}<div><b>${t(o.k === 'sell' ? 'of_sell' : 'of_buy', { n: num(o.qty), x: t(`r_${o.res}`).toLowerCase() })}</b><span>${ic('credits')}${o.k === 'sell' ? '+' : '−'}${num(o.credits)}</span><small>${t('of_have', { n: num(Math.floor(S.stock[o.res])) })}</small></div>${o.done ? `<span class="ok">${ic('check')}</span>` : btn('deal', t(o.k === 'sell' ? 'do_sell' : 'do_buy'), { v: i, cls: 'main', off: o.k === 'buy' && S.credits < o.credits })}</div>`).join('')}</div>`;
}
export function tradePage(S, ui) {
  if (!E.tradeOpen(S)) return `<div class="why warn"><p>${t('trade_no')}</p></div><h3>${t('trade_what')}</h3><p class="hintt">${t('trade_d')}</p>`; const goods = knownRes(S).filter((r) => RES[r].sale); const made = RES_KEYS.filter((r) => RES[r].sale && S.flow.r[r].made > 0.05); const price = C.shipPrice(S);
  return `${shopBox(S)}<h3>${t('counter')}</h3><p class="hintt">${t('counter_d')}</p><ul class="rows tap">${goods.map((r) => { const on = ui.good === r; const mode = S.autosell[r] ? 'sell' : S.autobuy?.[r] ? 'buy' : ''; return `<li class="${on ? 'open' : ''}"><button type="button" data-a="good" data-v="${r}">${ic(r)}<span>${t(`r_${r}`)}</span>${mode ? `<em class="${mode}">${t(`tr_${mode}`)}</em>` : ''}<b>${num(S.stock[r])}</b></button>${on ? `<div class="ctr">${counter(S, r)}</div>` : ''}</li>`; }).join('')}</ul>
    <h3>${t('ships')}</h3>${S.stage < SHIP.from ? `<p class="lockt">${ic('cadenas')}${t('soon_n', { n: SHIP.from })}</p>` : `<p class="hintt">${t('ships_d', { n: SHIP.upkeep })}</p>${S.ships.map((s, i) => `<div class="box"><div class="sline">${ic('monde')}<b>${t('ship_n', { n: i + 1 })}</b><em>${s.res ? t(`r_${s.res}`) : t('ship_idle')}</em></div><div class="chips">${made.map((r) => `<button type="button" data-a="load" data-v="${i}" data-w="${s.res === r ? '' : r}" aria-pressed="${s.res === r}" aria-label="${t(`r_${r}`)}">${ic(r)}</button>`).join('')}</div>${btn('sellship', t(ui.sure === `n${i}` ? 'ship_sure' : 'ship_sell'), { v: i, cls: 'soft small' })}</div>`).join('')}${S.ships.length < SHIP.max ? btn('buyship', `${t('ship_buy')} · ${num(price)}`, { cls: 'main wide', icon: 'credits', off: S.credits < price }) : ''}`}
    <h3>${t('commandes')}</h3><p class="hintt">${t('orders_d')}</p>${S.orders.length ? S.orders.map((o) => `<div class="order">${ic(o.res)}<div><b>${num(o.qty)} ${t(`r_${o.res}`).toLowerCase()}</b><span>${ic('credits')}${num(o.credits)}</span>${o.on || o.got ? `${bar(o.got / o.qty)}<small>${t('delivered', { a: num(Math.floor(o.got)), b: num(o.qty) })}</small>` : ''}</div>${btn('order', t(o.on ? 'stop' : 'accept'), { v: o.id, cls: o.on ? 'soft' : 'main' })}</div>`).join('') : `<p>${t('orders_none')}</p>`}`;
}
