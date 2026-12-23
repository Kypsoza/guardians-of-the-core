// Contenu des fiches, en HTML. Aucune décision de jeu ici : on lit l'état et on propose des actions (data-a).
import { BUILDINGS, CATS, RES, RES_KEYS, STAGES, STAGES_LATER, TECHS, BRANCHES, MODES, MONEY, NEEDS, AIR, PEOPLE, SERVICES, SERVICE_KEYS, VERSION, upgradeTech } from '../core/data.js';
import * as E from '../core/economy.js';
import * as C from '../core/commands.js';
import { t, num, short, signed, getLang } from '../core/i18n.js';
import { alerts, serviceFix } from '../core/goals.js';
import { ic } from './icons.js';
import { TRIALS } from '../core/trials.js';

export const fmtTime = (s) => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} ${t('h')} ${String(m % 60).padStart(2, '0')}`; };
const btn = (a, label, o = {}) => `<button type="button" class="btn ${o.cls || ''}" data-a="${a}" ${o.v != null ? `data-v="${o.v}"` : ''} ${o.w != null ? `data-w="${o.w}"` : ''} ${o.off ? 'aria-disabled="true"' : ''}>${o.icon ? ic(o.icon) : ''}<span>${label}</span></button>`;
const sw = (a, on, label, sub = '', v = '') => `<button type="button" class="switch" role="switch" aria-checked="${on}" data-a="${a}" data-v="${v}"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span><i></i></button>`;
const bar = (x, cls = '') => `<span class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, x * 100)).toFixed(0)}%"></i></span>`;
const tone = (n) => (n < -0.05 ? 'neg' : n > 0.05 ? 'pos' : '');
const price = (S, d) => `<span class="price"><span class="${S.credits < d.cost ? 'neg' : ''}">${ic('credits')}${num(d.cost)}</span>${Object.entries(d.mats || {}).map(([r, q]) => `<span class="${S.stock[r] < q ? 'neg' : ''}">${ic(r)}${S.stock[r] < q ? `${num(Math.floor(S.stock[r]))} / ${q}` : q}</span>`).join('')}</span>`;
const jobText = (jobs) => Object.entries(jobs).filter(([, n]) => n).map(([k, n]) => `<span>${ic(k)}${num(n, 1)}</span>`).join('');
const flowText = (d) => `${Object.entries(d.in || {}).map(([r, q]) => `<span>${ic(r)}${q}</span>`).join('')}${d.in ? `<em>${ic('chevron')}</em>` : ''}${Object.entries({ ...d.out, ...d.serv }).map(([r, q]) => `<span>${d.serv ? '+' : ''}${ic(r)}${q}</span>`).join('')}`;
const useText = (d) => (d.use ? `<span class="uses">${t('uses')} ${Object.entries(d.use).map(([k, q]) => `${ic(k)}${q}`).join(' ')}</span>` : '');
export const failText = (e) => (e.error === 'credits' ? t('e_credits', { n: num(e.lack) }) : e.error === 'matiere' ? t('e_matiere', { n: num(e.lack), x: t(`r_${e.res}`).toLowerCase() }) : e.error === 'recherche' ? t('e_recherche', { x: t(e.tech) }) : e.error === 'promotion' ? t(`w_${e.why}`) : t(`e_${e.error}`));
export const whyText = (w) => (w.startsWith('terrain:') ? t('p_terrain', { x: t(`z_${w.slice(8)}`) }) : t(`p_${w}`));
const fixBtn = (S, f, cls = 'soft') => { if (f.roads) return btn('roads', t('road_t'), { v: f.roads, cls, icon: 'route' }); if (f.build) return btn('build', t('x_build', { x: t(f.build) }), { v: f.build, cls, icon: 'build' }); if (f.idle) return btn('select', t('x_idle', { x: t(C.find(S, f.idle)?.type || 'x_open') }), { v: f.idle, cls }); return btn('open', t('x_open'), { v: f.open, cls }); };
export const alertText = (a) => t(a.soon ? `a_${a.id}_soon` : `a_${a.id}`, { n: num(a.n), m: num(a.min || 0) }) + (SERVICES[a.id] && a.min ? ` ${t('relief_s', { n: num(a.min) })}` : '');
export const iconOf = (b) => { const d = E.def(b); if (b.type === 'residence') return b.act === 2 ? 'home2' : 'home'; if (d.out) return Object.keys(d.out)[0]; if (d.serv) return Object.keys(d.serv)[0]; return { mairie: 'hall', marche: 'shop', parc: 'tree', labo: 'pr', entrepot: 'stock' }[b.type]; };
export const ALERT_ICON = { repas: 'repas', route: 'route', commerce: 'pop', eau: 'eau', courant: 'courant', dechets: 'dechets', entretien: 'entretien', air: 'air', jobs_o: 'o', jobs_t: 't', solde: 'credits', stock: 'stock' };
/** Tableaux des bulles du haut : ressources, services, vitesse du temps. */
const amount = (n) => num(n, Math.abs(n) < 10 ? 1 : 0);
export const resTable = (S, list, lack) => `<table class="tb"><thead><tr><th>${t('h_res')}</th><th>${t('h_stock')}</th><th>${t('h_made')}</th><th>${t('h_used')}</th><th>${t('h_min')}</th></tr></thead><tbody>${list.map((r) => { const f = S.flow.r[r]; const d = f.made - f.used; const full = Math.abs(d) < 0.05 && S.buildings.some((b) => E.def(b).out?.[r] && S.flow.b.get(b.id)?.causes[0]?.k === 'demande'); const low = lack(r); return `<tr class="${low ? 'need' : ''}" data-a="res" data-v="${r}" tabindex="0"><td>${ic(r)}<span><b>${t(`r_${r}`)}</b>${low || full ? `<small>${t(low ? 'st_lack' : 'st_full')}</small>` : ''}</span></td><td><b>${short(S.stock[r])}</b></td><td>${amount(f.made)}</td><td>${amount(f.used)}</td><td class="${tone(d)}"><b>${signed(d, Math.abs(d) < 10 ? 1 : 0)}</b></td></tr>`; }).join('')}</tbody></table>`;
export const servTable = (load) => `<div class="sv">${load.map((o) => { const left = o.v.cap - o.v.need; return `<button type="button" data-a="open" data-v="services">${ic(o.k)}<span><b>${t(`v_${o.k}`)}</b><em class="${o.cls}"><u style="width:${Math.min(100, o.x * 100).toFixed(0)}%"></u></em></span><span class="n"><b>${num(o.v.need)} / ${num(o.v.cap)}</b><small class="${o.cls === 'neg' ? 'neg' : ''}">${left < -0.05 ? t('sv_lack', { n: num(Math.ceil(-left)) }) : t('sv_left', { n: num(left) })}</small></span></button>`; }).join('')}</div>`;
export const clockMenu = (S) => `<div class="ck">${[[0, 'pause', t('pause')], [1, 'play', '×1'], [3, 'fast', '×3']].map(([v, i, n]) => `<button type="button" data-a="speed" data-v="${v}" aria-pressed="${S.speed === v}">${ic(i)}<span>${n}</span></button>`).join('')}<button type="button" data-a="skip">${ic('skip')}<span>${t('skip_s')}</span></button></div>`;
export const alertRows = (S) => alerts(S).map((a) => `<div class="alert ${a.big ? 'big' : ''}">${ic('alert')}<p>${alertText(a)}</p>${fixBtn(S, a.fix, 'soft small')}</div>`).join('');

export function buildPanel(S, ui, thumb) {
  const list = Object.keys(BUILDINGS).filter((k) => BUILDINGS[k].cat === ui.cat && !BUILDINGS[k].fixed);
  return { title: t('build'), tabs: CATS.map((c) => ['cat', c, t(`cat_${c}`)]), tab: ui.cat, body: `<button type="button" class="card row roads" data-a="roads">${ic('route')}<span class="ct"><b>${t('roads')}</b><small>${t('roads_d')}</small></span>${ic('chevron')}</button><div class="cards">${list.map((k) => { const d = BUILDINGS[k]; const f = ui.fore?.[k]; return `<button type="button" class="card ${ui.hint === k ? 'hint' : ''}" data-a="build" data-v="${k}"><img alt="" src="${thumb(k)}" width="96" height="84"><span class="ct"><b>${ic(iconOf({ type: k, act: 1, lvl: 1 }))}${t(k)}</b><small>${t(`d_${k}`)}</small><span class="meta">${flowText(d)}${jobText(d.jobs)}${useText(d)}${d.poll > 0 ? `<span>${ic('air')}${t('pollutes')}</span>` : ''}${f != null ? `<span class="${tone(f)}">${ic('credits')}${signed(f)}${t('permin')}</span>` : ''}</span>${price(S, d)}</span></button>`; }).join('')}</div>` };
}

function causeRows(S, b, f) {
  if (b.far) return `<div class="why warn"><p>${t('c_route')}</p></div>`;
  if (b.susp) return `<div class="why warn"><p>${t('c_susp')}</p></div>`; if (b.paused) return `<div class="why"><p>${t('c_pause')}</p></div>`; if (!f) return '';
  const d = E.def(b); const rows = f.causes.filter((c) => c.k !== 'demande'); const only = f.causes.find((c) => c.k === 'demande');
  if (!rows.length) return `<div class="why good"><p>${only ? (f.x < 0.01 ? t('c_nodemand') : t('c_demande', { n: num(f.x * 100) })) : t('c_ok')}</p></div>`;
  return rows.map((c) => { let text = t('c_place'); let fix = { build: 'entrepot' };
    if (c.k === 'travail') { const k = Object.keys(f.jobs)[0]; const load = Math.max(c.v, f.want && f.cap ? f.want / f.cap : 1); text = t('c_travail', { n: num(Math.max(0.1, f.jobs[k] * (load - c.v)), 1), x: t(`jobs_${k}`).toLowerCase() }); fix = k === 'o' ? { build: 'residence' } : { open: 'habitants' }; }
    if (c.k === 'usure') { text = t('c_usure', { n: num(c.v * 100) }); fix = serviceFix(S, 'entretien'); }
    if (SERVICES[c.k]) { text = t(`c_${c.k}`, { n: num(c.v * 100) }); fix = serviceFix(S, c.k); }
    if (c.k === 'intrant') { text = t('c_intrant', { x: t(`r_${c.res}`).toLowerCase() }); return `<div class="why warn"><p>${text}</p>${btn('res', t('x_open'), { v: c.res, cls: 'soft small' })}</div>`; }
    return `<div class="why warn"><p>${text}</p>${fixBtn(S, fix, 'soft small')}</div>`; }).join('') + (d ? '' : '');
}
const fact = (label, value, sub = '') => `<div class="fact"><small>${label}</small><b>${value}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;

export function buildingPanel(S, id, ui) {
  const b = C.find(S, id); if (!b) return null; const d = E.def(b); const f = S.flow.b.get(id); const F = S.flow; let h = ''; const acts = [];
  if (b.far) { h += causeRows(S, b, f); acts.push(btn('roads', t('road_go'), { v: id, cls: 'main', icon: 'route' })); }
  else if (d.homes) {
    const people = E.homesOf(b) * S.occ; const lvl = (b.act || 1) - 1; const air = E.airAt(E.airOf(S), b); const k = lvl ? 't' : 'o';
    h += `<div class="facts">${fact(t('pop'), `${num(people)} / ${E.homesOf(b)}`)}${fact(t(`jobs_${k}`), num(people / 2, 1))}${fact(t('income'), `${signed(people * PEOPLE.income[lvl] * (1 - air * AIR.loss) || 0, 1)}`, t('permin'))}</div>${needs(S, air)}${air > AIR.bad ? `<div class="why warn"><p>${t('air_home', { n: num(air * AIR.loss * 100) })}</p>${fixBtn(S, { build: 'parc' }, 'soft small')}</div>` : ''}`;
    if (b.type === 'residence') {
      const why = E.promotionBlock(S, b, F); h += `<div class="why ${why === 'max' ? 'good' : ''}"><p>${b.act < b.lvl ? t('w_act') : t(`w_${why || 'pret'}`)}</p></div>`;
      if (b.lvl < 2) { const can = !E.promotionBlock(S, b, F, true) || !E.promotionBlock(S, { ...b, lock: false }, F, true); const p = ui.promo; h += `<p class="fore">${t('f_promo')}${p ? ` · ${t('f_net', { a: signed(F.net), b: signed(p.after) })}` : ''}</p>`; acts.push(btn('promote', t('promote'), { v: id, cls: 'main', off: !can, icon: 't' }), btn('lock', t(b.lock ? 'unlock' : 'lock'), { v: id, cls: 'soft', icon: 'lock' })); }
    }
  } else {
    const jobs = f?.jobs || E.jobsOf(S, b); const k = Object.keys(jobs)[0]; const r = Object.keys(d.out || {})[0]; const cost = f ? f.cost : 0;
    if (r) h += `<div class="lead"><span class="big ${f && f.x < 0.98 && f.causes[0]?.k !== 'demande' ? 'neg' : 'pos'}">${ic(r)}${num(f?.rate || 0, 1)}</span><span>${t('capacity', { n: num(E.capOf(S, b), 1) })} ${t('permin')}</span></div>${bar(f?.x || 0, f && f.causes[0] && f.causes[0].k !== 'demande' ? 'warn' : '')}`;
    h += '<div class="facts">'; if (r) h += fact(t('demand'), num(F.r[r].want, 1), t('permin')); else if (d.service) h += fact(t('serves'), num(f?.rate || 0), t('pop').toLowerCase()); else if (d.serv) h += fact(t('v_gives'), `${num(f?.rate || 0)} / ${num(E.servOf(b).q)}`) + fact(t('v_load'), `${num(F.serv[E.servOf(b).k].need)} / ${num(F.serv[E.servOf(b).k].cap)}`); else if (d.pr) h += fact(t('research'), signed(f?.rate || 0, 1), t('permin')); else if (d.store) h += fact(t('places'), num(d.store * [1, 1.5][b.lvl - 1]));
    if (k) h += fact(t(`jobs_${k}`), `${num(f?.staff[k] || 0, 1)} / ${num(jobs[k], 1)}`); if (r) h += fact(t('stock'), num(S.stock[r])); h += `${fact(t('cost'), `−${num(cost)}`, t('permin'))}</div>`;
    if (d.use) h += `<p class="meta"><span>${t('uses')}</span>${Object.keys(d.use).map((x) => `<span>${ic(x)}${num(E.useOf(S, b, x) * (f?.x || 0), 1)} / ${num(E.useOf(S, b, x), 1)}</span>`).join('')}</p>`;
    if (d.use?.entretien) { const hp = b.hp ?? 1; h += `<div class="needs"><div><span>${t('state')}</span>${bar(hp, hp < 0.5 ? 'warn' : '')}<b>${num(hp * 100)} %</b></div></div>`; } if (d.poll) h += `<p class="hintt">${t(d.poll > 0 ? 'poll_d' : 'park_d')}</p>`;
    h += causeRows(S, b, f); if (r) h += `<div class="chain">${chain(S, r)}</div>`;
    const can = C.canUpgrade(S, b); if (can.error !== 'max') { const p = ui.upg; if (p) h += `<p class="fore">${t('f_net', { a: signed(F.net), b: signed(p.after) })}${p.b && r ? ` · ${t('f_out', { n: num(p.b.rate, 1) })}` : ''}</p>`; if (can.error) h += `<p class="lack">${failText(can)}</p>`; acts.push(btn('upgrade', `${t('upgrade')} · ${num(C.upgradePrice(b))}`, { v: id, cls: 'main', icon: 'up', off: !!can.error })); }
    acts.push(E.running(b) ? btn('pause', t('pauseb'), { v: id, cls: 'soft', icon: 'pause' }) : btn('pause', t('resume'), { v: id, cls: 'main', icon: 'play' }));
  }
  if (!d.fixed) acts.push(btn('move', t('move'), { v: id, cls: 'soft', icon: 'move' }), btn('demolish', ui.sure === `d${id}` ? t('demolish2', { n: num(C.scrapOf(b)) }) : t('demolish'), { v: id, cls: 'danger', icon: 'trash' }));
  return { title: t(b.type), icon: iconOf(b), sub: d.fixed ? 'Cadarache' : t('level', { n: d.homes ? b.act : b.lvl }), body: `${h}<div class="acts">${acts.join('')}</div>` };
}
const needs = (S, air = null) => `<div class="needs"><h3>${t('needs')}</h3>${['repas', 'eau', 'commerce', ...(S.flow.hab[1] > 0 ? ['courant'] : []), 'dechets'].map((n) => `<div><span>${t(`n_${n}`)}</span>${bar(S.sat[n], S.sat[n] < NEEDS.ok ? 'warn' : '')}<b>${num(S.sat[n] * 100)} %</b></div>`).join('')}${S.flow.hab[1] > 0 ? `<div><span>${t('n_mobilier')}</span>${bar(S.flow.cov.mobilier, 'soft')}<b>${num(S.flow.cov.mobilier * 100)} %</b></div>` : ''}${air != null ? `<div><span>${t('n_air')}</span>${bar(1 - air, air > AIR.bad ? 'warn' : '')}<b>${num((1 - air) * 100)} %</b></div>` : ''}</div>`;

/** Chaîne illustrée d'une ressource, du gisement à l'usage, avec l'écart de chaque maillon. */
function chain(S, r, depth = 0) {
  const maker = Object.keys(BUILDINGS).find((k) => BUILDINGS[k].out?.[r]); const n = S.buildings.filter((b) => b.type === maker).length; const f = S.flow.r[r]; const bal = f.made - f.used;
  const up = Object.keys(BUILDINGS[maker].in || {}).map((i) => chain(S, i, depth + 1)).join('');
  return `${up}<button type="button" class="link ${n ? '' : 'miss'}" data-a="res" data-v="${r}">${ic(r)}<b>${t(`r_${r}`)}</b><small class="${tone(bal)}">${n ? signed(bal, 1) : `0 ${t(maker).toLowerCase()}`}</small></button>${depth ? `<em>${ic('chevron')}</em>` : ''}`;
}

export function resourcePanel(S, r) {
  const f = S.flow.r[r]; const bal = f.made - f.used; const maker = Object.keys(BUILDINGS).find((k) => BUILDINGS[k].out?.[r]);
  const users = [...S.buildings.reduce((m, b) => { const q = E.def(b).in?.[r]; const x = S.flow.b.get(b.id); if (q && x) { const u = (q / Object.values(E.def(b).out)[0]) * x.rate; m.set(b.type, (m.get(b.type) || 0) + u); } return m; }, new Map())].map(([k, q]) => [t(k), q]).concat(Object.entries(f.use).map(([k, q]) => [t(`u_${k}`), q])).filter(([, q]) => q > 0.05);
  return { title: t(`r_${r}`), icon: r, body: `<div class="facts four">${fact(t('h_made'), num(f.made, 1), t('permin'))}${fact(t('h_used'), num(f.used, 1), t('permin'))}${fact(t('h_bal'), `<span class="${tone(bal)}">${signed(bal, 1)}</span>`, t('permin'))}${fact(t('h_stock'), num(S.stock[r]))}</div>
    <h3>${t('chain')}</h3><div class="chain">${chain(S, r)}</div><h3>${t('usedby')}</h3>${users.length ? `<ul class="rows">${users.map(([k, q]) => `<li><span>${k}</span><b>${num(q, 1)} ${t('permin')}</b></li>`).join('')}</ul>` : `<p class="hintt">${t('nothing')}</p>`}
    <div class="stepper"><span>${t('reserve')}</span><button type="button" class="btn soft" data-a="reserve" data-v="${r}" data-w="-5" aria-label="−5">−</button><b>${S.reserve[r]}</b><button type="button" class="btn soft" data-a="reserve" data-v="${r}" data-w="5" aria-label="+5">+</button></div>
    ${sw('autosell', !!S.autosell[r], t('autosell'), t('autosell_d', { n: RES[r].sale }), r)}
    <p class="fore">${t('price')} : ${num(E.priceOf(S, r), 1)}</p><div class="acts">${btn('sell', `${t('sell', { n: 10 })} · +${num(E.priceOf(S, r) * Math.min(10, Math.max(1, Math.floor(S.stock[r]))))}`, { v: r, cls: 'soft', off: S.stock[r] < 1 })}${btn('buy', `${t('buy', { n: 10 })} · −${num(E.buyPrice(S, r) * 10)}`, { v: r, cls: 'soft', off: S.credits < E.buyPrice(S, r) })}${btn('build', t('x_build', { x: t(maker) }), { v: maker, cls: 'main', icon: 'build' })}</div>` };
}

const spark = (S) => { const h = S.hist; if (h.length < 3) return ''; const v = h.map((x) => x[2]); const lo = Math.min(0, ...v); const hi = Math.max(1, ...v); const X = (i) => (i / (h.length - 1)) * 300; const Y = (n) => 66 - ((n - lo) / (hi - lo)) * 60; const y0 = Y(0); return `<h3>${t('trend')}</h3><svg class="spark" viewBox="0 0 300 72" preserveAspectRatio="none" role="img" aria-label="${t('trend')} : ${signed(v[0])} / ${signed(v[v.length - 1])}"><path class="area" d="M0 ${y0}${v.map((n, i) => `L${X(i).toFixed(1)} ${Y(n).toFixed(1)}`).join('')}L300 ${y0}z"/><path class="zero" d="M0 ${y0}H300"/><path class="line" d="${v.map((n, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(n).toFixed(1)}`).join('')}"/></svg><p class="axis"><span>${signed(v[0])}</span><span>${signed(v[v.length - 1])}</span></p>`; };
const PAGES = {
  bilan(S) {
    const m = S.flow.money; const row = (k, v) => (Math.abs(v) >= 0.5 || k === 'm_homes' || k === 'm_charges' ? `<li><span>${t(k)}</span><b class="${tone(v)}">${signed(v)}</b></li>` : '');
    const top = [...S.flow.b].filter(([, f]) => f.cost > 0.5).sort((a, b) => b[1].cost - a[1].cost).slice(0, 4); const left = C.advanceLeft(S); const ready = C.redressReady(S);
    return `${alertRows(S) || `<div class="why good"><p>${t('a_none')}</p></div>`}<ul class="rows">${row('m_homes', m.homes)}${row('m_sales', m.sales)}${row('m_charges', -m.charges)}${row('m_repay', -m.repay)}<li class="sum"><span>${t('m_net')}</span><b class="${tone(S.flow.net)}">${signed(S.flow.net)}</b></li></ul>
      ${top.length ? `<h3>${t('top_costs')}</h3><ul class="rows tap">${top.map(([id, f]) => `<li><button type="button" data-a="select" data-v="${id}"><span>${t(C.find(S, id)?.type)}</span><b>−${num(f.cost)}</b>${ic('chevron')}</button></li>`).join('')}</ul>` : ''}${spark(S)}
      <div class="box"><b>${t('redress')}</b><p>${S.redress ? t('redress_on', { n: num(S.redress) }) : ready ? t('redress_d', { n: MODES[S.mode].redress }) : t('redress_no')}</p>${ready ? btn('redress', t('start'), { cls: 'main' }) : ''}</div>
      <div class="box"><b>${t('advance')}</b><p>${t('advance_d', { n: num(S.advance) })}</p>${btn('advance', t('take', { n: num(Math.min(MONEY.advanceStep, left)) }), { cls: 'soft', off: left < 1 })}</div>`;
  },
  stocks(S) {
    const cap = E.storeCap(S); const all = E.stockTotal(S);
    return `<div class="storage"><span>${t('storage', { a: num(all), b: num(cap) })}</span>${bar(all / cap, all / cap > 0.95 ? 'warn' : '')}</div><table class="grid"><thead><tr><th>${t('h_res')}</th><th>${t('h_stock')}</th><th>${t('h_made')}</th><th>${t('h_used')}</th><th>${t('h_min')}</th></tr></thead><tbody>${RES_KEYS.map((r) => { const f = S.flow.r[r]; const b = f.made - f.used; return `<tr data-a="res" data-v="${r}" tabindex="0"><td>${ic(r)}<b>${t(`r_${r}`)}</b></td><td>${num(S.stock[r])}</td><td>${num(f.made, 1)}</td><td>${num(f.used, 1)}</td><td class="${tone(b)}">${signed(b, 1)}</td></tr>`; }).join('')}</tbody></table>`;
  },
  habitants(S) {
    const F = S.flow; const homes = S.buildings.filter((b) => b.type === 'residence');
    return `<div class="facts two">${['o', 't'].map((k) => { const lack = F.jobs[k].need > F.jobs[k].have + 0.05; return `<div class="fact job ${lack ? 'warn' : ''}">${ic(k)}<small>${t(`jobs_${k}`)}</small><b>${num(F.jobs[k].have)}</b><em>${t('jobs_line', { a: num(F.jobs[k].have), b: num(F.jobs[k].need) })}</em></div>`; }).join('')}</div>${needs(S)}
      <h3>${t('priority')}</h3><div class="seg">${['equilibre', 'chantier', 'industrie'].map((p) => `<button type="button" data-a="priority" data-v="${p}" aria-pressed="${S.priority === p}">${t(`pr_${p}`)}</button>`).join('')}</div><p class="hintt">${t('priority_d')}</p>
      <h3>${t('homes')}</h3><ul class="rows homes">${homes.map((b) => `<li><button type="button" data-a="select" data-v="${b.id}">${ic(b.act === 2 ? 't' : 'o')}<span>${t(b.act === 2 ? 'home_t' : 'home_o')}<small>${E.homesOf(b)} ${t('pop').toLowerCase()}</small></span></button>${b.lvl < 2 ? btn('lock', t(b.lock ? 'unlock' : 'lock'), { v: b.id, cls: `small ${b.lock ? 'main' : 'soft'}`, icon: 'lock' }) : ''}</li>`).join('')}</ul>`;
  },
  commandes(S) { return `<p class="hintt">${t('orders_d')}</p>${S.orders.length ? S.orders.map((o) => `<div class="order">${ic(o.res)}<div><b>${num(o.qty)} ${t(`r_${o.res}`).toLowerCase()}</b><span>${ic('credits')}${num(o.credits)}</span>${o.on || o.got ? `${bar(o.got / o.qty)}<small>${t('delivered', { a: num(Math.floor(o.got)), b: num(o.qty) })}</small>` : ''}</div>${btn('order', t(o.on ? 'stop' : 'accept'), { v: o.id, cls: o.on ? 'soft' : 'main' })}</div>`).join('') : `<p>${t('orders_none')}</p>`}`; },
  services(S) {
    const F = S.flow; const tight = S.relief > 0 && S.relief < 1e6;
    return `${tight ? `<div class="why warn"><p>${t('relief', { n: num(Math.ceil(S.relief / 60)) })}</p></div>` : ''}<p class="hintt">${t('serv_d')}</p>${SERVICE_KEYS.map((k) => {
      const v = F.serv[k]; const lack = v.need - v.cap; const makers = S.buildings.filter((b) => E.def(b).serv?.[k]); const f = serviceFix(S, k);
      const users = [...S.buildings.reduce((m, b) => { const x = F.b.get(b.id); if (x && E.def(b).use?.[k]) m.set(b.type, (m.get(b.type) || 0) + E.useOf(S, b, k) * x.x); return m; }, new Map())].map(([b, q]) => [t(b), q]).concat([[t('m_homes'), v.home]]).filter(([, q]) => q > 0.05).sort((a, b) => b[1] - a[1]).slice(0, 4);
      return `<div class="box serv ${lack > 0.05 ? 'short' : ''}"><div class="sline">${ic(k)}<b>${t(`v_${k}`)}</b><em>${num(v.need)} / ${num(v.cap)}</em></div>${bar(v.need / Math.max(1, v.cap), lack > 0.05 ? 'warn' : '')}<p>${lack > 0.05 ? t(`v_${k}_lack`, { n: num(Math.ceil(lack)) }) : t('v_left', { n: num(-lack) })}</p><small>${t('usedby')} : ${users.map(([n, q]) => `${n} ${num(q)}`).join(', ')}</small><div class="acts">${makers.length ? btn('select', `${t('x_open')} : ${t(makers[makers.length - 1].type)}`, { v: makers[makers.length - 1].id, cls: 'soft' }) : ''}${f.idle ? '' : btn('build', t('x_build', { x: t(f.build) }), { v: f.build, cls: lack > 0.05 ? 'main' : 'soft', icon: 'build' })}</div></div>`; }).join('')}`;
  },
};
export const managePanel = (S, ui) => ({ title: t('manage'), tabs: ['bilan', 'stocks', 'services', 'habitants', 'commandes'].map((k) => ['page', k, t(k)]), tab: ui.page, body: PAGES[ui.page](S, ui) });

// --- Paramètres --------------------------------------------------------------------------------------------------
const seg = (a, list, cur) => `<div class="seg">${list.map(([v, n]) => `<button type="button" data-a="${a}" data-v="${v}" aria-pressed="${cur === v}">${n}</button>`).join('')}</div>`;
const slider = (k, v, label) => `<label class="range"><span><b>${label}</b><output>${v ? `${v} %` : t('off')}</output></span><input type="range" data-p="${k}" min="0" max="100" step="10" value="${v}" style="--v:${v}%"></label>`;
const SETS = {
  reglages(S, ui) {
    const p = ui.prefs; const q = ui.quality; const u = ui.update;
    return `<h3>${t('sound')}</h3>${slider('mus', p.mus, t('music'))}${slider('sfx', p.sfx, t('sfx'))}${ui.can.vib ? sw('pref', p.vib, t('vib'), '', 'vib') : ''}
      <h3>${t('image')}</h3>${seg('quality', ['auto', 'belle', 'fluide'].map((k) => [k, t(`q_${k}`)]), p.quality)}<p class="hintt">${t(`q_${p.quality}_d`)}</p>${sw('pref', p.saver, t('saver'), t('saver_d'), 'saver')}${sw('pref', p.calm, t('calm'), t('calm_d'), 'calm')}
      <h3>${t('screen')}</h3>${ui.can.full ? sw('full', ui.full, t('full')) : ''}${ui.can.awake ? sw('pref', p.awake, t('awake'), '', 'awake') : ''}${ui.can.install ? btn('install', t('install'), { cls: 'soft wide' }) : ''}
      <h3>${t('help')}</h3>${sw('pref', p.hand, t('hand'), t('hand_d'), 'hand')}
      <h3>${t('language')}</h3>${seg('lang', [['fr', 'Français'], ['en', 'English']], getLang())}
      <h3>${t('version')}</h3><div class="box"><b>${t('version_n', { x: VERSION })}</b><p>${t(`up_${u.state}`, { x: u.found })}</p>${ui.can.update ? btn('update', t(u.state === 'run' ? 'up_run' : 'up_go'), { cls: u.state === 'new' ? 'main' : 'soft', icon: 'refresh', off: u.state === 'run' }) : ''}<small>${t('up_safe')}</small></div>
      ${btn('resetprefs', t('resetprefs'), { cls: 'soft wide' })}<p class="hintt">${t('diag')} : ${t('diag_d', { f: num(q.fps), c: num(q.calls || 0), q: num(q.steps[q.i], 2) })}</p>`;
  },
  sauvegarde(S, ui) {
    return `<div class="box"><b>${t('save')}</b><p>${ui.saveText || t('saved_never')}</p><small>${t('save_auto')}</small><div class="acts">${btn('savenow', t('savenow'), { cls: 'main', icon: 'check' })}${btn('export', t('export'), { cls: 'soft' })}${btn('import', t('import'), { cls: 'soft' })}</div>${ui.importing ? `<textarea id="paste" rows="3" placeholder="${t('import_d')}" aria-label="${t('import_d')}"></textarea><div class="acts">${btn('import-go', t('import'), { cls: 'main' })}</div>` : ''}</div>
      ${ui.hasPrev ? `<div class="box"><b>${t('restore')}</b><p>${t('restore_d')}</p>${btn('restore', t(ui.sure === 'restore' ? 'restore2' : 'restore'), { cls: 'soft' })}</div>` : ''}<div class="box"><b>${t('google')}</b><p>${t('google_d')}</p></div>`;
  },
  partie(S, ui) {
    const main = S.slot === 'campagne';
    return `${main ? '' : btn('campaign', t('back_campaign'), { cls: 'main wide', icon: 'back' })}<h3>${t('mode')}</h3>${seg('mode', Object.keys(MODES).map((m) => [m, t(m)]), S.mode)}<p class="hintt">${t(`mode_d_${S.mode}`)}</p>
      ${main ? `<h3>${t('help')}</h3>${btn('replay', t('replay'), { cls: 'soft wide' })}` : ''}<h3>${t('trials')}</h3><p class="hintt">${t('trials_d')}</p><div class="trials">${Object.keys(TRIALS).map((k) => `<button type="button" class="card row" data-a="trial" data-v="${k}"><span class="ct"><b>${t(`t_${k}`)}</b><small>${t(`t_${k}_d`)}</small></span>${ic('chevron')}</button>`).join('')}</div>
      ${main ? `<h3>${t('newgame')}</h3>${btn('newgame', t(ui.sure === 'new' ? 'newgame2' : 'newgame'), { cls: 'danger wide' })}` : ''}`;
  },
  credits() {
    const link = (u, n) => `<a href="https://${u}" target="_blank" rel="noopener noreferrer">${n}</a>`; const row = (k, v) => `<li><span>${t(k)}</span><b>${v}</b></li>`;
    return `<div class="who"><h2>Guardians of the Core</h2><p>${t('version_n', { x: VERSION })}</p></div><ul class="rows credits">${row('cr_idea', 'Kypsoza')}${row('cr_code', t('cr_code_v'))}${row('cr_music', t('cr_music_v'))}</ul>
      <h3>${t('cr_art')}</h3><ul class="rows credits"><li><span>${link('kenney.nl', 'Kenney')}<small>${t('cr_kenney')}</small></span><b>CC0</b></li><li><span>${link('kaylousberg.com', 'KayKit, Kay Lousberg')}<small>${t('cr_kaykit')}</small></span><b>CC0</b></li></ul>
      <h3>${t('cr_tech')}</h3><ul class="rows credits"><li><span>${link('threejs.org', 'Three.js 0.170')}<small>${t('cr_three')}</small></span><b>MIT</b></li><li><span>${link('github.com/googlefonts/nunito', 'Nunito')}<small>${t('cr_font')}</small></span><b>OFL 1.1</b></li></ul>
      <div class="box"><b>${t('cr_iter')}</b><p>${t('cr_iter_d')}</p></div><div class="box"><b>${t('cr_priv')}</b><p>${t('cr_priv_d')}</p></div><p class="hintt">${t('cr_thanks')}</p>`;
  },
};
export const settingsPanel = (S, ui) => ({ title: t('settings'), icon: 'gear', tabs: Object.keys(SETS).map((k) => ['set', k, t(`set_${k}`)]), tab: ui.set, body: SETS[ui.set](S, ui) });

export function researchPanel(S) {
  const lab = S.buildings.some((b) => b.type === 'labo');
  return { title: t('research'), body: `<div class="lead"><span class="big">${ic('pr')}${num(Math.floor(S.pr))}</span><span>${t('rp_rate', { n: num(S.flow.pr, 1) })}</span></div>${lab ? '' : `<div class="why"><p>${t('rp_none')}</p>${btn('build', t('labo'), { v: 'labo', cls: 'soft small', icon: 'build' })}</div>`}${BRANCHES.map((br) => `<h3>${t(`b_${br}`)}</h3>${Object.keys(TECHS).filter((k) => TECHS[k].branch === br).map((k) => { const st = C.techState(S, k); return `<div class="tech ${st}"><div><b>${t(k)}</b><small>${t(`${k}_d`)}</small>${st === 'condition' || st === 'suite' ? `<em>${t('cond', { x: st === 'suite' ? t(TECHS[k].after) : t(`${k}_c`) })}</em>` : ''}</div>${st === 'faite' ? `<span class="ok">${ic('check')}${t('learned')}</span>` : btn('learn', `${TECHS[k].pr}`, { v: k, cls: st === 'prete' ? 'main' : 'soft', off: st !== 'prete', icon: 'pr' })}</div>`; }).join('')}`).join('')}` };
}
export function sitePanel(S) {
  const st = E.stageOf(S); let h = '';
  if (st) h = `<div class="stage"><small>${t('stage_n', { n: S.stage + 1 })}</small><h2>${t(`s_${st.id}`)}</h2><ul class="need">${Object.entries(st.need).map(([r, q]) => { const g = Math.min(q, S.site[r] || 0); const f = S.flow.r[r]; const has = S.buildings.some((b) => E.def(b).out?.[r]); const maker = Object.keys(BUILDINGS).find((k) => BUILDINGS[k].out?.[r]); return `<li>${ic(r)}<div><b>${t(`r_${r}`)}</b>${bar(g / q)}<small>${t('delivered', { a: num(Math.floor(g + 1e-6)), b: q })} · ${t('rate').toLowerCase()} ${num(f.made, 1)}${t('permin')}</small></div>${has ? btn('res', t('chain'), { v: r, cls: 'soft small' }) : btn('build', t(maker), { v: maker, cls: 'main small', icon: 'build' })}</li>`; }).join('')}</ul><p class="fore">${t('reward', { a: st.credits, b: st.pr })}</p>${st.service ? `<div class="why ${E.serviceReady(S, st) ? 'good' : 'warn'}"><p>${t(E.serviceReady(S, st) ? 'st_eau_ok' : 'st_eau')}</p>${E.serviceReady(S, st) ? ic('check') : btn('build', t('pompe'), { v: 'pompe', cls: 'soft small', icon: 'build' })}</div>` : ''}${sw('feed', S.feedSite, t('feed'), t('feed_d'))}</div>`;
  else h = `<div class="why good"><p>${t('site_done')}</p></div>`;
  return { title: t('site'), sub: 'ITER', body: `${h}<ol class="steps">${STAGES.map((s, i) => `<li class="${i < S.stage ? 'done' : i === S.stage ? 'now' : ''}">${i < S.stage ? ic('check') : `<i>${i + 1}</i>`}<span>${t(`s_${s.id}`)}</span></li>`).join('')}</ol><h3>${t('later')}</h3><ol class="steps later">${STAGES_LATER.map((s, i) => `<li><i>${i + 1 + STAGES.length}</i><span>${t(`s_${s}`)}</span></li>`).join('')}</ol>` };
}
export { upgradeTech, short };
