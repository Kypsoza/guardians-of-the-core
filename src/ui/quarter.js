// Vie des quartiers à l'écran : nom, hauteur, immeuble en projet, souhaits, rue commerçante, emploi et réalisations.
import { t, num } from '../core/i18n.js';
import * as E from '../core/economy.js';
import { BUILDINGS, PEOPLE, LEAVE, MODES, AIR, N } from '../core/data.js';
import * as Civ from '../core/civil.js';
import * as D from '../core/dense.js';
import { WISHES, WISH_KEYS } from '../core/goods.js';
import { hoodAt, hoodsOf, kindOf } from '../core/gaps.js';

import { unit } from '../core/choices.js';
import { depanneOf } from '../core/mayors.js';
import { btn, bar, fmtTime, sw } from './panels.js';
import { mayorFace } from './faces.js';
import { ic } from './icons.js';

const low = (r) => t(`r_${r}`).toLowerCase(); const one = (n) => num(Math.round(n * 10) / 10); const fact = (a, b) => `<div class="fact"><small>${a}</small><b>${b}</b></div>`;
const at2 = (S, at) => hoodAt(S, at % N, Math.floor(at / N)); const homesIn = (S, h) => S.buildings.filter((b) => b.type === 'residence' && !b.far && h.cells.has(b.r * N + b.c));
const HOOD_ICON = { ouvrier: 'usine', etudiant: 'ecole', calme: 'parc' };

// --- En-tête d'un quartier
export function quarterRow(S, b) {
  if (!Civ.civilOn(S) || b.type !== 'residence') return ''; const h = hoodAt(S, b.c, b.r); if (!h) return ''; const k = kindOf(S, h); const q = Civ.quarterOf(S, h); const on = q?.on || [];
  return `<div class="box hoodrow">${ic(HOOD_ICON[k] || 'home')}<span><b>${Civ.nameOf(S, h)}</b><small>${t(k ? `hd_${k}` : 'qt_none')}${on.length ? ` · ${on.map((id) => t(`w_${id}`)).join(', ')}` : ''}</small></span>${btn('hood', t('qt_see'), { v: h.at, cls: 'soft small' })}</div>`;
}
export function quarterHead(S, at, ui) {
  if (!Civ.civilOn(S)) return ''; const h = at2(S, at); if (!h) return ''; const homes = homesIn(S, h); const m = E.airOf(S); const n = homes.reduce((a, b) => a + E.liveIn(S, b), 0); const room = homes.reduce((a, b) => a + E.homesOf(b), 0); const air = homes.length ? homes.reduce((a, b) => a + E.airAt(m, b), 0) / homes.length : 0; const k = kindOf(S, h); const name = Civ.nameOf(S, h);
  const title = ui.naming === h.at ? `<label class="qname"><small>${t('qt_name')}</small><input id="qname" type="text" maxlength="24" value="${name}" autocomplete="off"></label>${btn('qname', t('qt_ok'), { v: h.at, cls: 'main small', icon: 'check' })}` : `<span><b>${name}</b><small>${t(k ? `hd_${k}` : 'qt_none')}</small></span>${btn('qrename', t('qt_rename'), { v: h.at, cls: 'soft small' })}`;
  return `<div class="box hoodrow">${ic(HOOD_ICON[k] || 'home')}${title}</div>${homes.length ? `<div class="facts">${fact(t('qt_pop'), `${num(n)} / ${num(room)}`)}${fact(t('qt_work'), num(n * PEOPLE.work))}${fact(t('qt_air'), t(air > AIR.bad ? 'qt_air_bad' : air > 0.05 ? 'qt_air_mid' : 'qt_air_ok'))}</div>` : ''}`;
}

// --- Hauteur et immeuble en projet
const needsOf = (S, act, people) => { const f = S.flow; const pop = Math.max(1, f.pop); return { a: Math.ceil(((f.r.repas.use.habitants || 0) / pop) * people), b: Math.ceil(((f.serv.eau.home || 0) / pop) * people), c: Math.ceil(((f.serv.courant.home || 0) / pop) * people) }; };
export function heightBox(S, at) {
  if (!Civ.civilOn(S)) return ''; const h = at2(S, at); if (!h) return ''; const v = D.heightAt(S, h.at);
  return `<h3>${t('qt_height')}</h3><div class="seg">${D.HEIGHT_KEYS.map((k) => `<button type="button" data-a="qheight" data-v="${k}" data-w="${h.at}" aria-pressed="${v === k}">${t(`hg_${k}`)}</button>`).join('')}</div><p class="hintt">${t(`hg_${v}_d`)} ${t('hg_note')}</p>${riseBox(S, h)}`;
}
function riseBox(S, h) {
  const p = S.rise; const mine = p && h.cells.has(p.r * N + p.c); if (!mine) { const n = !p && D.nextRise(S); return n && h.cells.has(n.r * N + n.c) ? `<p class="lockt">${ic('tour')}${t('ri_next')}</p>` : ''; }
  const homes = p.ids.map((id) => S.buildings.find((b) => b.id === id)).filter(Boolean); const n = homes.reduce((a, b) => a + E.liveIn(S, b), 0); const speed = Math.max(0.01, homes.reduce((a, b) => a + E.homesOf(b), 0) * S.occ * D.RISE.pay * (p.mats ? D.RISE.quick : 1));
  return `<div class="box"><b class="ih">${ic('tour')}<span>${t(p.to === 6 ? 'ri_t6' : 'ri_t5')}</span></b>${bar(p.fund / p.need)}<p>${t('ri_left', { x: fmtTime(Math.max(60, ((p.need - p.fund) / speed) * 60)) })}. ${t('ri_d', { n: num(n) })}</p>${p.why ? `<p class="lack">${t('ri_stop', { x: low(p.why) })}</p>` : ''}<p class="hintt">${t('ri_gain', needsOf(S, 0, 40))}</p>${sw('risemats', !!p.mats, t('ri_mats'), t('ri_mats_d', { a: D.RISE.mats.beton, b: D.RISE.mats.acier }))}</div>`;
}

// --- Souhaits
const placesText = (id) => WISHES[id].at.map((x) => t(x).toLowerCase()).join(', ');
function wishCard(S, h, id) {
  const w = WISHES[id]; const v = Civ.wishState(S, h, id); const rate = w.per ? t('wq_total', { n: num(Math.max(1, v.total)) }) : t('wq_rate', { n: one(v.rate) }); const joy = w.per ? 1.2 : 2;
  const head = `<b>${ic(id)}${t(`w_${id}`)}</b><span class="fxs"><span class="fx up">${t('wq_joy', { n: one(joy) })}</span><span class="fx">${rate}</span></span><small>${t(`be_${w.beat}`)}</small>`;
  if (v.done) return `<div class="way on"><b>${ic(id)}${t(`w_${id}`)}</b><p class="pos">${ic('check')}${t('wq_done')}</p></div>`;
  const lack = v.why === 'lieu' ? t('wq_lieu', { x: placesText(id) }) : v.why === 'bien' ? t('wq_bien', { x: low(id) }) : ''; const tip = w.power ? `<p class="hintt">${t('wq_power', { n: num(w.power * w.per * 100) })}</p>` : '';
  const fix = v.why === 'bien' ? btn('makeof', t('wq_make'), { v: id, cls: 'soft small', icon: id }) : v.why === 'lieu' && v.on ? btn('shopzone', t('wq_shop'), { cls: 'soft small', icon: 'boutique' }) : '';
  return `<div class="way ${v.on ? 'on' : ''}">${head}${v.on ? bar(v.part) : ''}${lack ? `<p class="${v.on ? 'lack' : 'hintt'}">${lack}</p>` : ''}${tip}<div class="acts">${v.on ? btn('wish', t('wq_stop'), { v: h.at, w: `-${id}`, cls: 'soft small' }) : btn('wish', t('wq_go'), { v: h.at, w: id, cls: 'main small', icon: 'check' })}${fix}</div></div>`;
}
export function wishBox(S, at, ui) {
  if (!Civ.civilOn(S)) return ''; const h = at2(S, at); if (!h || !homesIn(S, h).length) return ''; const q = Civ.quarterOf(S, h); const on = q?.on || []; const done = WISH_KEYS.filter((id) => q?.done[id]); const l = Civ.ideas(S, h); const show = ui.wishes ? l : l.slice(0, Math.max(1, Civ.COZY.shown - on.length));
  return `<h3>${t('wq_t')}</h3><p class="hintt">${t('wq_d')}</p>${done.length ? `<div class="gains">${done.map((id) => `<span>${ic(id)}${t(`w_${id}`)}</span>`).join('')}</div>` : ''}<div class="ways">${[...on, ...(on.length < Civ.COZY.active || ui.wishes ? show : [])].map((id) => wishCard(S, h, id)).join('')}</div>${!on.length && !l.length ? `<p class="hintt">${t('wq_empty')}</p>` : ''}${l.length > show.length || (on.length >= 2 && l.length && !ui.wishes) ? btn('allwishes', t('wq_more'), { cls: 'soft wide' }) : ''}${rosalie(S)}`;
}
/** Avant de poser un atelier : ce que cent habitants demandent, où le bien se distribue, et si quelqu'un l'attend. */
export function needHint(S, type) {
  const d = BUILDINGS[type]; const r = d?.civil && Object.keys(d.out)[0]; const w = r && WISHES[r]; if (!w) return ''; const wanted = Object.values(S.civicProjects || {}).some((q) => q.on.includes(r) || q.done[r]);
  return `${w.per ? t('need_lot', { n: num(w.per * 100) }) : t('need_100', { n: one(w.rate * 100) })} ${w.at.length ? t('need_at', { x: [t('boutique').toLowerCase(), ...w.at.map((x) => t(x).toLowerCase())].join(', ') }) : t('need_home')}${wanted ? '' : ` ${t('need_wait')}`}`;
}

// --- Rue commerçante
/** Une parcelle de la zone : ce qui va ouvrir, ou ce qui manque. */
export function shopsPanel(S, at) {
  const c = at % N; const r = Math.floor(at / N); const p = Civ.shopSpots(S).find((x) => c >= x.c && c < x.c + 2 && r >= x.r && r < x.r + 2); const i = p ? Civ.shopIdea(S, p) : { why: 'far' }; const text = i.sells ? t('bq_ok', { x: low(i.sells) }) : t(`bq_${i.why}`, { x: i.id ? low(i.id) : '' });
  const fix = i.why === 'route' ? btn('roads', t('road_go'), { cls: 'main small', icon: 'route' }) : i.why === 'biens' ? btn('makeof', t('wq_make'), { v: i.id, cls: 'main small', icon: i.id }) : i.why === 'clients' && S.lots.length ? btn('hood', t('wq_t'), { v: hoodsOf(S)[0]?.at ?? S.lots[0], cls: 'main small' }) : '';
  return { title: t('bq_t'), icon: 'boutique', body: `<div class="why ${i.sells ? 'good' : 'warn'}"><p>${text}</p>${fix}</div><p class="hintt">${t('bq_draw')} ${t('bq_avenue')}</p><div class="acts">${btn('shopzone', t('wq_shop'), { cls: 'soft', icon: 'boutique' })}</div>` };
}
export function shopPanel(S, b) {
  const n = Civ.clientsOf(S, b); const size = b.size || 1; const cap = Civ.SHOP.serves[size - 1]; const f = S.flow.b.get(b.id); const staff = Civ.shopJobs(b) * BUILDINGS.boutique.jobs.o;
  return `<div class="duo"><div><small>${t('bq_sells')}</small><b>${ic(b.sells)}${t(`r_${b.sells}`)}</b></div><div class="${n >= Civ.SHOP.serves[0] * 0.2 ? 'good' : 'bad'}"><small>${t('bq_clients_n')}</small><b>${ic('pop')}${num(n)}</b></div></div><div class="facts">${fact(t('bq_serves'), num(cap * (b.work ?? 1)))}${fact(t('bq_size'), `${size} / 3`)}${fact(t('jobs_o'), `${num((f?.x ?? 1) * staff)} / ${num(staff)}`)}</div><p class="hintt">${n < Civ.SHOP.serves[0] * 0.2 ? t('bq_low') : `${t('bq_grow')} ${size === 2 ? t('bq_avenue') : ''}`}</p>`;
}
export const crewBox = (S, b) => { const n = b.team ?? 10; const x = S.flow.b.get(b.id)?.x ?? 1; return `<div class="box"><label class="range"><span><b>${t('eq_t')}</b><output>${t('eq_n', { n })}</output></span><input type="range" data-crew="${b.id}" min="0" max="10" step="1" value="${n}" style="--v:${n * 10}%"></label><p class="hintt">${t('eq_d')}</p><span class="fxs"><span class="fx up">${t('eq_joy', { n: one(4 * (n / 10) * x) })}</span></span></div>`; };

// --- Emploi et prochain logement
const vacant = (S) => {
  const m = new Map(); for (const b of S.buildings) { const f = S.flow.b.get(b.id); if (!f?.jobs) continue; const k = Object.keys(f.jobs)[0]; const n = k ? f.jobs[k] - (f.staff?.[k] ?? f.jobs[k]) : 0; if (n > 0.5 && f.causes?.some((c) => c.k === 'travail')) m.set(b.type, (m.get(b.type) || 0) + n); }
  const l = [...m].sort((a, b) => b[1] - a[1]).slice(0, 3); return l.length ? `<p class="hintt">${t('jb_where', { x: l.map(([k, n]) => `${t(k)} ${num(Math.ceil(n))}`).join(', ') })}</p>` : '';
};
export function jobsBox(S) {
  if (S.land || S.flow.pop < 1) return ''; const v = Civ.jobsView(S); const own = v.rows.reduce((a, r) => a + r.own, 0); const posts = v.rows.reduce((a, r) => a + r.posts, 0); const miss = v.rows.reduce((a, r) => a + Math.min(r.posts, r.miss), 0); const over = v.idle - LEAVE.idle - LEAVE.share * own; const wait = MODES[S.mode].wait;
  const row = (r, i) => (r.own < 0.5 && r.posts < 1 ? '' : `<li>${ic(r.k)}<span><b>${t(`jobs_${r.k}`)}</b><small>${r.posts ? t('jb_posts', { a: num(r.posts), b: num(Math.min(r.posts, r.posts - r.miss)) }) : t('jb_none')}</small></span><b class="${r.miss ? 'neg' : ''}">${r.miss ? t('jb_miss', { n: num(r.miss) }) : i === undefined ? '' : num(r.own)}</b></li>`);
  return `<div class="box"><b class="ih">${ic('o')}<span>${t('jb_t')}</span></b><p>${t('jb_line', { a: num(own), b: num(posts), c: num(posts - miss) })}</p>${vacant(S)}<ul class="rows jobl">${v.rows.map(row).join('')}<li><span>${t('jb_free')}</span><b>${num(v.idle)}</b></li></ul><p class="${over > 0 ? 'lack' : 'hintt'}">${S.fled ? t('jb_gone') : over > 0 ? t('jb_risk', { x: fmtTime(Math.max(60, wait - (S.idle || 0))) }) : t('jb_ok')} ${t('jb_up')}</p>${nextHome(S)}</div>`;
}
const nextHome = (S) => { const n = needsOf(S, 0, 10); return S.flow.pop < 5 ? '' : `<p><b>${t('jb_next')}</b><br>${t('jb_next_d', { a: 10, b: num(10 * PEOPLE.work), c: n.a, d: n.b, e: n.c })}</p>`; };

// --- Réalisations municipales
export function civicBox(S) {
  if (!Civ.civilOn(S)) return ''; const l = Civ.CIVIC_KEYS.map((id) => [id, Civ.civicState(S, id)]).filter(([, x]) => x.st !== 'plus_tard'); if (!l.length) return '';
  const card = ([id, x]) => `<div class="way ${x.st === 'fait' ? 'on' : ''}"><b>${t(`cv_n_${id}`)}</b>${x.st === 'fait' ? `<p class="pos">${ic('check')}${t('cv_done')}</p>` : `${x.h ? `<small>${Civ.nameOf(S, x.h)}</small>` : ''}<ul class="rows cond">${x.v.map((c) => `<li class="${c.ok ? 'ok' : 'no'}"><span>${t(c.k)}</span><b>${num(c.v)} / ${num(c.to)}</b>${ic(c.ok ? 'check' : 'close')}</li>`).join('')}</ul><div class="acts">${btn('civic', `${t('cvx_go')} · +${num(Civ.CIVICS[id].cr * unit(S))}`, { v: id, cls: x.st === 'pret' ? 'main small' : 'soft small', icon: 'credits', off: x.st !== 'pret' })}${x.h ? btn('hood', t('qt_see'), { v: x.h.at, cls: 'soft small' }) : ''}</div>`}</div>`;
  return `<h3>${t('cv_t')}</h3><p class="hintt">${t('cv_d')}</p><div class="ways">${l.map(card).join('')}</div>`;
}
/** Rosalie suit la rénovation d'un quartier : la même inauguration, vue depuis le quartier ou depuis les réalisations. */
export function rosalie(S) { const x = Civ.civicState(S, 'rehab'); if (x.st === 'plus_tard' || x.st === 'fait') return ''; return `<div class="box folk"><div class="lhead who1"><span class="cf">${mayorFace('rosalie')}</span><div><b>${t('ro_t')}</b></div></div><p>${t('ro_d')}</p>${x.st === 'pret' ? btn('civic', t('cvx_go'), { v: 'rehab', cls: 'main wide', icon: 'check' }) : ''}</div>`; }
/** Baptiste dépanne une matière qui manque. */
export function baptiste(S, r) {
  const o = depanneOf(S, r); if (!o) return ''; const head = `<div class="lhead who1"><span class="cf">${mayorFace('baptiste')}</span><div><b>${t('bp_t')}</b></div></div>`;
  return `<div class="box folk">${head}<p>${o.cold ? t('bp_cold') : t('bp_d', { n: num(o.q), x: low(r), c: num(o.cost) })}</p>${o.cold ? '' : btn('depanne', `${t('bp_go')} · ${num(o.cost)}`, { v: r, cls: 'main wide', icon: 'credits', off: S.credits < o.cost })}</div>`;
}
