// Fiches de la ville : maisons, habitants, argent et commerce. Tout tient en « ce qu'il faut » et « ce qui manque ».
import { JOBS, NEEDS, RES, RES_KEYS, SERVICES, TAX, SHIP, PEOPLE, MONEY, MODES, AIR, WANTS } from '../core/data.js';
import * as E from '../core/economy.js';
import * as C from '../core/commands.js';
import { t, num, signed } from '../core/i18n.js';
import { serviceFix, bottleneck, alerts } from '../core/goals.js';
import { growthBlock } from '../core/town.js';
import { ic } from './icons.js';
import { btn, sw, bar, fixBtn, alertRows, fmtTime, knownRes } from './panels.js';

const ICON = { commerce: 'shop' }; const LISTS = WANTS.map((l, i) => (i ? l : [...l, 'commerce']));
const tile = (n, ok) => `<span class="nt ${ok ? 'ok' : 'no'}">${ic(ICON[n] || n)}<b>${t(`n_${n}`)}</b>${ic(ok ? 'check' : 'close')}</span>`;
const cure = (S, n) => ({ sante: { build: 'clinique' }, savoirs: { build: 'ecole' }, commerce: { build: 'marche' } }[n] || (SERVICES[n] ? serviceFix(S, n) : RES[n] ? bottleneck(S, n) : null));
/** Le besoin `n` est-il couvert pour accueillir le métier de rang `i` ? */
const ready = (S, n) => { const F = S.flow; const c = F.care[n]; if (c) return c.cap > c.need; if (SERVICES[n]) return F.serv[n].cap > F.serv[n].need; return S.stock[n] >= 4 || F.r[n].made > F.r[n].demand + 0.05; };
const tiles = (S, i) => LISTS.slice(0, i + 1).flat().map((n) => tile(n, S.sat[n] >= NEEDS.ok)).join('');

export function housePanel(S, b) {
  const i = (b.act || 1) - 1; const people = Math.round(E.homesOf(b) * S.occ); const pay = Math.round(people * PEOPLE.income[i] * (S.tax.h / TAX.base)); const air = E.airAt(E.airOf(S), b); let h = '';
  h += `<div class="duo"><div><small>${t(`jobs_${JOBS[i]}`)}</small><b>${ic(JOBS[i])}${num(people)}</b></div><div><small>${t('tax_h')}</small><b>${ic('credits')}${num(pay)} ${t('permin')}</b></div></div><h3>${t('need_now')}</h3><div class="nts">${tiles(S, i)}</div>`;
  if (b.type === 'residence' && b.lvl < JOBS.length) {
    const to = JOBS[b.lvl]; const why = E.promotionBlock(S, b, S.flow, true) || S.climb; const f = why && cure(S, why);
    h += `<h3>${t('need_next', { x: t(`jobs_${to}`).toLowerCase() })}</h3><div class="nts">${LISTS[b.lvl].map((n) => tile(n, ready(S, n))).join('')}</div><div class="why ${why ? '' : 'good'}"><p>${t(b.act < b.lvl ? 'w_act' : why === 'act' ? 'w_act' : `w_${why || 'pret'}`)}</p>${f ? fixBtn(S, f, 'soft small') : ''}</div>${sw('stay', !S.stay[JOBS[b.lvl - 1]], t('evolve', { x: t(`jobs_${JOBS[b.lvl - 1]}`).toLowerCase() }), t('evolve_d'), JOBS[b.lvl - 1])}`;
  } else if (b.type === 'residence') h += `<div class="why good"><p>${t('w_max')}</p></div>`;
  if (air > AIR.bad) h += `<div class="why warn"><p>${t('air_home', { n: num(air * AIR.loss * 100) })}</p>${fixBtn(S, { build: 'parc' }, 'soft small')}</div>`;
  return h;
}

/** Pourquoi la ville grandit ou non, avec le geste qui débloque. */
export function growthBox(S) {
  const g = growthBlock(S); if (!g || g.ok) return `<div class="why good"><p>${t('grow_ok')}</p>${btn('quarter', t('quarter'), { cls: 'soft small', icon: 'home' })}</div>`;
  const f = g.why === 'place' ? null : cure(S, g.why); return `<div class="why warn"><p>${t(`grow_${g.why}`)}</p>${g.why === 'place' ? btn('quarter', t('quarter'), { cls: 'main small', icon: 'home' }) : g.why === 'impots' ? btn('open', t('bilan'), { v: 'bilan', cls: 'soft small' }) : f ? fixBtn(S, f, 'soft small') : ''}</div>`;
}
export function peoplePage(S) {
  const F = S.flow; const top = Math.min(JOBS.length - 1, Math.max(0, ...F.hab.map((n, i) => (n > 0.5 ? i : 0))) + 1);
  return `${growthBox(S)}${JOBS.slice(0, top + 1).map((k, i) => { const j = F.jobs[k]; const miss = Math.ceil(j.need - j.have - 0.05); return `<div class="box ppl"><div class="sline">${ic(k)}<b>${t(`jobs_${k}`)}</b><em>${num(F.hab[i])}</em></div>${miss > 0 ? `<p class="lack">${t(`a_jobs_${k}`, { n: num(miss) })}</p>` : ''}<div class="nts">${LISTS[i].map((n) => tile(n, F.hab[i] > 0.5 ? S.sat[n] >= NEEDS.ok : ready(S, n))).join('')}</div>${i < JOBS.length - 1 && F.hab[i] > 0.5 ? sw('stay', !S.stay[k], t('evolve_to', { x: t(`jobs_${JOBS[i + 1]}`).toLowerCase() }), '', k) : ''}</div>`; }).join('')}<p class="hintt">${t('people_d')}</p>`;
}

// --- Argent
const taxRow = (S, k, v) => `<label class="range tax"><span><b>${t(`tax_${k}`)}</b><output>${S.tax[k]} %</output></span><input type="range" data-tax="${k}" min="0" max="${TAX.max}" step="1" value="${S.tax[k]}" style="--v:${(S.tax[k] / TAX.max) * 100}%"><small data-taxn="${k}">${taxText(S, k, S.tax[k], v)}</small></label>`;
export function taxText(S, k, v, money) {
  const d = v - TAX.base; const note = k === 'h' ? (v > TAX.flee && S.mode === 'expert' ? 'tx_flee' : v >= TAX.stop ? 'tx_stop' : d > 0 ? 'tx_slow' : d < 0 ? 'tx_low' : 'tx_mid') : d > 0 ? 'tx_drag' : d < 0 ? 'tx_push' : 'tx_even';
  return `<b class="pos">+${num(money)} ${t('permin')}</b> · ${t(note, { n: num(Math.abs(d) * 100 * (d > 0 ? TAX.drag : TAX.push)) })}`;
}
export function moneyPage(S) {
  const m = S.flow.money; const row = (k, v, force) => (force || Math.abs(v) >= 0.5 ? `<li><span>${t(k)}</span><b class="${v < -0.5 ? 'neg' : v > 0.5 ? 'pos' : ''}">${signed(v)}</b></li>` : '');
  const left = C.advanceLeft(S); const take = Math.min(MONEY.advanceStep * (1 + S.stage), left); const ready1 = C.redressReady(S); const net = S.flow.net;
  return `<div class="lead"><span class="big ${net < 0 ? 'neg' : 'pos'}">${ic('credits')}${signed(net)} ${t('permin')}</span></div>${net < 0 && S.credits < 200 ? `<div class="why warn"><p>${t(S.mode === 'expert' ? 'broke_x' : 'broke_n')}</p></div>` : ''}
    ${taxRow(S, 'h', m.homes)}${taxRow(S, 'e', m.firms)}
    <h3>${t('earn')}</h3><ul class="rows">${row('tax_h', m.homes, true)}${row('tax_e', m.firms, true)}${row('m_sales', m.sales, true)}${row('m_ships', Math.max(0, m.ships))}</ul>
    <h3>${t('spend')}</h3><ul class="rows">${row('m_charges', -m.charges, true)}${row('m_buys', -m.buys)}${row('m_ships', Math.min(0, m.ships))}${row('m_repay', -m.repay)}</ul>
    ${S.land ? `<p class="hintt">${t('land_share')}</p>` : `<div class="box"><b>${t('advance')}</b><p>${S.advance > 0 ? t('loan_due', { n: num(S.advance) }) : t('loan_d')}</p><div class="acts">${btn('advance', t('take', { n: num(take) }), { cls: 'soft', off: left < 1 })}</div></div>${ready1 || S.redress ? `<div class="box"><b>${t('redress')}</b><p>${S.redress ? t('redress_on', { n: num(S.redress) }) : t('redress_d', { n: MODES[S.mode].redress })}</p>${ready1 ? btn('redress', t('start'), { cls: 'main' }) : ''}</div>` : ''}`}${alerts(S).length ? `<h3>${t('watch')}</h3>${alertRows(S)}` : ''}`;
}

// --- Commerce
const step = (a, r, n) => `<span class="stepper"><button type="button" class="btn soft" data-a="${a}" data-v="${r}" data-w="-5" aria-label="−5">−</button><b>${num(n)}</b><button type="button" class="btn soft" data-a="${a}" data-v="${r}" data-w="5" aria-label="+5">+</button></span>`;
/** Réglage du comptoir pour une marchandise : garder, vendre au-dessus d'un seuil, acheter en dessous. */
export function counter(S, r) {
  if (!RES[r].sale) return ''; const mode = S.autosell[r] ? 'sell' : S.autobuy?.[r] ? 'buy' : 'keep';
  return `<div class="seg">${['keep', 'sell', 'buy'].map((k) => `<button type="button" data-a="trade" data-v="${r}" data-w="${k}" aria-pressed="${mode === k}">${t(`tr_${k}`)}</button>`).join('')}</div>${mode === 'sell' ? `<div class="thr"><span>${t('tr_above')}</span>${step('reserve', r, S.reserve[r])}</div><p class="hintt">${t('tr_gain', { n: num(Math.max(1, E.priceOf(S, r))) })}</p>` : mode === 'buy' ? `<div class="thr"><span>${t('tr_below')}</span>${step('autobuy', r, S.autobuy[r])}</div><p class="hintt">${t('tr_cost', { n: num(E.buyPrice(S, r)) })}</p>` : ''}`;
}
export function shopBox(S) {
  const m = S.merchant; if (!m || S.time > m.end) return S.stage < 1 ? '' : `<p class="hintt">${t('shop_none')}</p>`;
  return `<div class="box shop"><b>${t('shop_t')}</b><p>${t('shop_d', { x: fmtTime(Math.max(60, m.end - S.time)) })}</p>${m.offers.map((o, i) => `<div class="order">${ic(o.res)}<div><b>${t(o.k === 'sell' ? 'of_sell' : 'of_buy', { n: num(o.qty), x: t(`r_${o.res}`).toLowerCase() })}</b><span>${ic('credits')}${o.k === 'sell' ? '+' : '−'}${num(o.credits)}</span><small>${t('of_have', { n: num(Math.floor(S.stock[o.res])) })}</small></div>${o.done ? `<span class="ok">${ic('check')}</span>` : btn('deal', t(o.k === 'sell' ? 'do_sell' : 'do_buy'), { v: i, cls: 'main', off: o.k === 'buy' && S.credits < o.credits })}</div>`).join('')}</div>`;
}
export function tradePage(S, ui) {
  const goods = knownRes(S).filter((r) => RES[r].sale); const made = RES_KEYS.filter((r) => RES[r].sale && S.flow.r[r].made > 0.05); const price = C.shipPrice(S);
  return `${shopBox(S)}<h3>${t('counter')}</h3><p class="hintt">${t('counter_d')}</p><ul class="rows tap">${goods.map((r) => { const on = ui.good === r; const mode = S.autosell[r] ? 'sell' : S.autobuy?.[r] ? 'buy' : ''; return `<li class="${on ? 'open' : ''}"><button type="button" data-a="good" data-v="${r}">${ic(r)}<span>${t(`r_${r}`)}</span>${mode ? `<em class="${mode}">${t(`tr_${mode}`)}</em>` : ''}<b>${num(S.stock[r])}</b></button>${on ? `<div class="ctr">${counter(S, r)}</div>` : ''}</li>`; }).join('')}</ul>
    <h3>${t('ships')}</h3>${S.stage < SHIP.from ? `<p class="lockt">${ic('cadenas')}${t('soon_n', { n: SHIP.from })}</p>` : `<p class="hintt">${t('ships_d', { n: SHIP.upkeep })}</p>${S.ships.map((s, i) => `<div class="box"><div class="sline">${ic('monde')}<b>${t('ship_n', { n: i + 1 })}</b><em>${s.res ? t(`r_${s.res}`) : t('ship_idle')}</em></div><div class="chips">${made.map((r) => `<button type="button" data-a="load" data-v="${i}" data-w="${s.res === r ? '' : r}" aria-pressed="${s.res === r}" aria-label="${t(`r_${r}`)}">${ic(r)}</button>`).join('')}</div>${btn('sellship', t(ui.sure === `n${i}` ? 'ship_sure' : 'ship_sell'), { v: i, cls: 'soft small' })}</div>`).join('')}${S.ships.length < SHIP.max ? btn('buyship', `${t('ship_buy')} · ${num(price)}`, { cls: 'main wide', icon: 'credits', off: S.credits < price }) : ''}`}
    <h3>${t('commandes')}</h3><p class="hintt">${t('orders_d')}</p>${S.orders.length ? S.orders.map((o) => `<div class="order">${ic(o.res)}<div><b>${num(o.qty)} ${t(`r_${o.res}`).toLowerCase()}</b><span>${ic('credits')}${num(o.credits)}</span>${o.on || o.got ? `${bar(o.got / o.qty)}<small>${t('delivered', { a: num(Math.floor(o.got)), b: num(o.qty) })}</small>` : ''}</div>${btn('order', t(o.on ? 'stop' : 'accept'), { v: o.id, cls: o.on ? 'soft' : 'main' })}</div>`).join('') : `<p>${t('orders_none')}</p>`}`;
}
