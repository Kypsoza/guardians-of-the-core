// Pages Marché et Contrats : prix, raisons des prix, villes voisines, grands clients.
import { RES, RES_KEYS, SHIP } from '../core/data.js';
import * as E from '../core/economy.js';
import * as C from '../core/commands.js';
import * as M from '../core/market.js';
import * as X from '../core/exports.js';
import { t, num } from '../core/i18n.js';
import { ic } from './icons.js';
import { btn, bar, fmtTime, knownRes } from './panels.js';
import { counter, shopBox } from './city.js';
import { perkText } from './after.js';

const low = (r) => t(`r_${r}`).toLowerCase(); const icons = (l) => l.map((r) => ic(r)).join('');
const tide = (x) => (x > 1.12 ? 'up' : x < 0.88 ? 'down' : 'flat'); const ARROW = { up: 'M4 15l6-8 6 8', down: 'M4 6l6 8 6-8', flat: 'M3 10h13' };
const arrow = (k) => `<svg class="tide ${k}" viewBox="0 0 20 20" role="img" aria-label="${t(`mk_${k}`)}"><path d="${ARROW[k]}"/></svg>`;
/** Courbe des vingt dernières minutes. Le trait pointillé est le prix habituel. */
function curve(S, r) {
  const h = [...(S.market?.h[r] || []), Math.round(M.levelOf(S, r) * 100)]; if (h.length < 3) return ''; const top = Math.max(130, ...h) + 8; const bot = Math.min(70, ...h) - 8; const y = (v) => (64 - ((v - bot) / (top - bot)) * 58).toFixed(1); const x = (i) => ((i / (h.length - 1)) * 292 + 4).toFixed(1);
  return `<svg class="spark" viewBox="0 0 300 68" preserveAspectRatio="none" role="img" aria-label="${t('mk_curve')}"><path class="usual" d="M4 ${y(100)}H296"/><path class="line" d="M${h.map((v, i) => `${x(i)} ${y(v)}`).join('L')}"/><path class="now" d="M${x(h.length - 1)} ${y(h.at(-1))}h0"/></svg><small class="axis">${t('mk_curve')}</small>`;
}
function detail(S, r) {
  const p = S.market?.p[r] || 0; const w = M.why(S, r); const say = p < -0.08 ? t('mk_me_down') : p > 0.15 ? t('mk_me_up') : w ? t(w.up ? 'mk_why_up' : 'mk_why_down', { x: t(`tw_${w.town}`) }) : ''; const n = M.fameOf(S, r);
  return `<div class="duo"><div><span>${t('mk_price')}</span><b>${ic('credits')}${num(Math.max(1, E.priceOf(S, r)))}</b></div><div><span>${t('mk_buy')}</span><b>${ic('credits')}${num(Math.max(1, E.buyPrice(S, r)))}</b></div></div>${say ? `<p>${say}</p>` : ''}${curve(S, r)}
    <p class="fame"><span aria-label="${t('mk_fame', { n })}">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}">${ic('etoile')}</i>`).join('')}</span><small>${n ? t('mk_fame_d', { p: num(n * M.FAME_GAIN * 100) }) : t('mk_fame_0')}</small></p>${counter(S, r)}`;
}
function row(S, ui, r) {
  const on = ui.good === r; const mode = S.autosell[r] ? 'sell' : S.autobuy?.[r] ? 'buy' : ''; return `<li class="${on ? 'open' : ''}"><button type="button" data-a="good" data-v="${r}" aria-expanded="${on}">${ic(r)}<span>${t(`r_${r}`)}</span>${mode ? `<em class="${mode}">${t(`tr_${mode}`)}</em>` : ''}<b>${num(Math.max(1, E.priceOf(S, r)))}</b>${arrow(tide(M.levelOf(S, r)))}</button>${on ? `<div class="ctr">${detail(S, r)}</div>` : ''}</li>`;
}
const townRow = (S, k) => { const m = M.mood(S, k); return `<div class="box town"><div class="sline"><b>${t(`tw_${k}`)}</b><em>${t(m > 0.68 ? 'mk_very' : m > 0.35 ? 'mk_busy' : 'mk_calm')}</em></div><div class="tw"><span>${t('mk_sells')}</span><i>${icons(M.TOWNS[k].makes.filter((r) => seen(S, r)))}</i></div><div class="tw"><span>${t('mk_wants')}</span><i>${icons(M.TOWNS[k].wants.filter((r) => seen(S, r)))}</i></div></div>`; };
/** Un produit apparaît chez les voisins quand la partie peut l'utiliser. */
const LATER = { gaz: 5, lithium: 5, bauxite: 5, niobium: 6, tungstene: 7, helium: 7, aluminium: 5, plastique: 5, electronique: 4, silicium: 4, conducteur: 5, pieces: 4, cuivre: 4, charbon: 4, alliage: 4, vetements: 3, fibres: 3, outils: 3, sable: 4 }; const seen = (S, r) => S.stage >= (LATER[r] || 0);
export function tradePage(S, ui) {
  if (!E.tradeOpen(S)) return `<div class="why warn"><p>${t('trade_no')}</p></div><h3>${t('trade_what')}</h3><p class="hintt">${t('trade_d')}</p>`;
  const made = RES_KEYS.filter((r) => RES[r].sale && (S.flow.r[r].made > 0.05 || S.autosell[r] || S.autobuy?.[r])); const rest = knownRes(S).filter((r) => RES[r].sale && !made.includes(r)); const others = RES_KEYS.filter((r) => RES[r].sale && !made.includes(r) && !rest.includes(r) && seen(S, r)); const price = C.shipPrice(S); const hot = M.hot(S, made.length ? made : knownRes(S).filter((r) => RES[r].sale)).slice(0, 4);
  const list = made.length ? made : rest; const more = made.length ? [...rest, ...others] : others;
  return `${shopBox(S)}${hot.length ? `<div class="box hot"><b>${t('mk_hot')}</b><div class="chips">${hot.map((r) => `<button type="button" data-a="good" data-v="${r}" aria-label="${t(`r_${r}`)}">${ic(r)}</button>`).join('')}</div></div>` : ''}
    <h3>${t('mk_mine')}</h3><p class="hintt">${t('counter_d')}</p><ul class="rows tap mk">${list.map((r) => row(S, ui, r)).join('')}${ui.allgoods || more.includes(ui.good) ? more.map((r) => row(S, ui, r)).join('') : ''}</ul>${more.length && !ui.allgoods && !more.includes(ui.good) ? btn('allgoods', t('mk_all'), { cls: 'soft wide' }) : ''}
    <h3>${t('mk_towns')}</h3><p class="hintt">${t('mk_d')}</p>${M.TOWN_KEYS.map((k) => townRow(S, k)).join('')}
    <h3>${t('ships')}</h3>${S.stage < SHIP.from ? `<p class="lockt">${ic('cadenas')}${t('soon_n', { n: SHIP.from })}</p>` : `<p class="hintt">${t('ships_d', { n: SHIP.upkeep })}</p>${S.ships.map((s, i) => `<div class="box"><div class="sline">${ic('monde')}<b>${t('ship_n', { n: i + 1 })}</b><em>${s.res ? t(`r_${s.res}`) : t('ship_idle')}</em></div><div class="chips">${made.map((r) => `<button type="button" data-a="load" data-v="${i}" data-w="${s.res === r ? '' : r}" aria-pressed="${s.res === r}" aria-label="${t(`r_${r}`)}">${ic(r)}</button>`).join('')}</div>${btn('sellship', t(ui.sure === `n${i}` ? 'ship_sure' : 'ship_sell'), { v: i, cls: 'soft small' })}</div>`).join('')}${S.ships.length < SHIP.max ? btn('buyship', `${t('ship_buy')} · ${num(price)}`, { cls: 'main wide', icon: 'credits', off: S.credits < price }) : ''}`}
    <h3>${t('commandes')}</h3><p class="hintt">${t('orders_d')}</p>${S.orders.length ? S.orders.map((o) => `<div class="order">${ic(o.res)}<div><b>${num(o.qty)} ${low(o.res)}</b><span>${ic('credits')}${num(o.credits)}</span>${o.on || o.got ? `${bar(o.got / o.qty)}<small>${t('delivered', { a: num(Math.floor(o.got)), b: num(o.qty) })}</small>` : ''}</div>${btn('order', t(o.on ? 'stop' : 'accept'), { v: o.id, cls: o.on ? 'soft' : 'main' })}</div>`).join('') : `<p>${t('orders_none')}</p>`}`;
}

// --- Images des projets : trois morceaux, un par livraison. Un morceau à venir reste transparent.
const SKY = { tempete: ['#8fa6bd', '#8fa15f'], hopital: ['#bfe3f5', '#d9c08a'], tgv: ['#a9dcf5', '#86b85b'], spatial: ['#223a70', '#5b6a8c'] };
const house = (x, c, r) => `<path d="M${x} 78V56h30v22z" fill="${c}"/><path d="M${x - 5} 57l20-15 20 15z" fill="${r}"/><path d="M${x + 12} 78V66h7v12z" fill="#8a5a36"/>`;
const tent = (x, s) => `<path d="M${x} 78l${16 * s}-${26 * s} ${16 * s} ${26 * s}z" fill="#fff"/><path d="M${x + 11 * s} 78l${5 * s}-${14 * s} ${5 * s} ${14 * s}z" fill="#8fa6bd"/><path d="M${x + 14 * s} ${78 - 21 * s}h${4 * s}M${x + 16 * s} ${78 - 23 * s}v${4 * s}" stroke="#e0503c" stroke-width="${2 * s}"/>`;
const ART = {
  tempete: [`<path d="M20 78h26v-8H20zM24 70h18v-7H24zM222 78h30v-9h-30z" fill="#b98d4a"/><path d="M60 78h34l-4-9H64z" fill="#e8823a"/>`, house(108, '#f3d69d', '#d8663a') + house(154, '#f7e6c4', '#c95a33'), house(26, '#eec28c', '#e07a45') + house(212, '#f3d69d', '#2f74c8') + '<circle cx="262" cy="22" r="11" fill="#ffd23f"/>'],
  hopital: [tent(34, 1) + tent(76, 1), tent(120, 1.5), `<path d="M190 78V44h64v34z" fill="#fff"/><path d="M190 44h64v7h-64z" fill="#2f86c8"/><path d="M216 56h12M222 50v12" stroke="#e0503c" stroke-width="4"/><path d="M198 58h9v8h-9zM236 58h9v8h-9z" fill="#9fdcf0"/>`],
  tgv: ['<path d="M0 74h280" stroke="#6b7b90" stroke-width="4"/><path d="M6 78h270" stroke="#8a5a36" stroke-width="4" stroke-dasharray="5 9"/>', '<path d="M96 72V40M186 72V40" stroke="#d9cdb2" stroke-width="8"/><path d="M60 72c20-40 52-40 81 0 29-40 61-40 81 0" fill="none" stroke="#e8a33d" stroke-width="5"/>', '<path d="M48 70h176c14 0 22-4 22-9 0-8-22-20-44-20H48z" fill="#fff"/><path d="M48 62h197l-6-6H48z" fill="#2678dc"/><path d="M58 46h16v7H58zM82 46h16v7H82zM106 46h16v7h-16zM130 46h16v7h-16zM154 46h16v7h-16zM204 45c12 2 20 6 25 10h-25z" fill="#24324c"/>'],
  spatial: ['<path d="M104 80h72v-6h-72zM170 74V20M170 24h-14M170 44h-14" stroke="#ffb61b" stroke-width="4" fill="#8c97a8"/>', '<path d="M126 74V34c0-12 7-20 12-24 5 4 12 12 12 24v40z" fill="#fff"/><path d="M126 60l-9 14h9zM150 60l9 14h-9z" fill="#e0503c"/><circle cx="138" cy="38" r="5" fill="#8fd8f2"/><path d="M126 50h24v5h-24z" fill="#2678dc"/>', '<path d="M214 26h26v9h-26z" fill="#dfe7ee"/><path d="M190 22h20v17h-20zM244 22h20v17h-20z" fill="#2f74c8"/><path d="M222 18h10v26h-10z" fill="#fff"/><circle cx="30" cy="18" r="1.500" fill="#fff"/><circle cx="64" cy="34" r="1.500" fill="#fff"/><circle cx="92" cy="14" r="1.500" fill="#fff"/>'],
};
const picture = (k, n) => `<svg class="art" viewBox="0 0 280 90" aria-hidden="true"><path d="M0 0h280v90H0z" fill="${SKY[k][0]}"/><path d="M0 76h280v14H0z" fill="${SKY[k][1]}"/>${ART[k].map((g, i) => `<g opacity="${i < n ? 1 : 0.2}">${g}</g>`).join('')}</svg>`;
const goods = (o) => `<span class="gd">${Object.entries(o).map(([r, q]) => `<span aria-label="${num(q)} ${low(r)}">${ic(r)}${num(q)}</span>`).join('')}</span>`;
function card(S, ui, k) {
  const c = X.CLIENTS[k]; const st = X.clientState(S, k); const n = X.trustOf(S, k); const R = S.deals?.run; const own = S.deals?.gifts.includes(k); const lack = X.missing(S, k);
  const head = `<div class="sline"><b>${t(`cl_${k}`)}</b>${st === 'plus_tard' ? '' : `<em>${t('ct_trust', { n })}</em>`}</div>`; if (st === 'plus_tard') return `<div class="box deal later">${head}<p class="lockt">${ic('cadenas')}${t('soon_n', { n: c.from })}</p></div>`;
  if (st === 'cours') { const need = X.legNow(S); return `<div class="box deal run">${picture(k, R.leg)}${head}<div class="sline"><span>${t('ct_leg', { n: R.leg + 1 })}</span><em class="${R.late ? 'neg' : ''}">${R.late ? '' : t('ct_left', { x: fmtTime(Math.max(60, R.left)) })}</em></div>${R.late ? `<p class="neg">${t('ct_late')}</p>` : ''}${Object.entries(need).map(([r, q]) => `<div class="dl">${ic(r)}<div>${bar((R.got[r] || 0) / q)}<small>${t('delivered', { a: num(Math.floor((R.got[r] || 0) + 1e-6)), b: num(q) })} · ${t(`r_${r}`)}</small></div></div>`).join('')}<div class="sline"><span>${t('ct_pay')}</span><b>${ic('credits')}${num(X.payOfLeg(S, k, R.leg, R.trust) * (R.late ? 1 - X.LATE : 1))}</b></div><p class="hintt">${t('ct_away')}</p>${btn('dropdeal', t(ui.sure === 'deal' ? 'ct_sure' : 'ct_drop'), { cls: 'soft small' })}</div>`; }
  const pay = c.legs.reduce((a, _, i) => a + X.payOfLeg(S, k, i), 0);
  return `<div class="box deal">${picture(k, 3)}${head}<p>${t(`cd_${k}`)}</p>${st === 'pause' ? `<p class="hintt">${t('ct_rest', { x: fmtTime(Math.max(60, S.deals.rest[k] - S.time)) })}</p>` : `<ol class="legs">${c.legs.map((_, i) => `<li>${goods(X.legOf(S, k, i))}</li>`).join('')}</ol><div class="sline"><span>${t('ct_min', { n: c.min })}</span><b>${ic('credits')}${num(pay)}</b></div>${lack.length ? `<p class="hintt">${t('ct_lack', { x: lack.map(low).join(', ') })}</p>` : ''}`}
    <p class="${own ? 'ok' : 'hintt'}">${t(own ? 'ct_got' : 'ct_gift', { x: `${t(`gf_${k}`)} (${perkText(c.gift)})` })}</p>${st === 'pret' ? btn('signdeal', t('ct_go'), { v: k, cls: lack.length ? 'soft' : 'main' }) : st === 'occupe' ? `<p class="hintt">${t('ct_busy')}</p>` : ''}</div>`;
}
/** Le contrat en cours d'abord, puis ceux que l'on peut signer. */
export function dealsPage(S, ui) {
  if (!E.tradeOpen(S)) return `<div class="why warn"><p>${t('ct_no')}</p></div>${btn('build', t('build'), { v: 'comptoir', cls: 'main wide' })}`; const rank = { cours: 0, pret: 1, occupe: 1, pause: 2, plus_tard: 3 };
  return `<p class="hintt">${t('ct_d')}</p>${[...X.CLIENT_KEYS].sort((a, b) => rank[X.clientState(S, a)] - rank[X.clientState(S, b)]).map((k) => card(S, ui, k)).join('')}`;
}
