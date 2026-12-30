// Interface PC (souris et clavier) : barres du haut, ressources épinglées, gestion à gauche, construction en bas, outils à droite.
// Le téléphone et la tablette n'en voient rien. Les fiches et les gestes restent ceux du jeu : on ne fait ici que les présenter.
import { BUILDINGS, RES, STAGES } from '../../core/data.js';
import * as C from '../../core/commands.js';
import * as E from '../../core/economy.js';
import { t, num, short, signed } from '../../core/i18n.js';
import { joyOf, moodOn } from '../../core/mood.js';
import { hourOf } from '../../core/power.js';
import { SEASONS, seasonOf } from '../../core/chapters.js';
import { groundOf, hasLand } from '../../core/goals.js';
import { openMap } from '../../core/ten.js';
import { zoneOpen, ZONES } from '../../core/world.js';
import { ic } from '../icons.js';
import { pi } from './icons.js';
import { desk } from '../keys.js';
import { shown } from '../catalogue.js';
import { knownRes } from '../panels.js';
import * as A from '../after.js';
import * as D from './data.js';
import * as Side from './side.js';
import { createMap } from './map.js';
import { createCopy } from './copy.js';
import { PLACES, ABROAD, placeOpen } from '../../core/places.js';
import { placeName } from '../places.js';
import { PROBLEMS, LAYER_GROUPS } from './data.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
/** Infobulle : un titre, puis des lignes. */
const tip = (title, ...lines) => `data-tip="${esc([title, ...lines.filter(Boolean)].join('\n'))}"`;
const permin = (n) => `${signed(n, Math.abs(n) < 10 ? 1 : 0)} ${t('permin')}`;
const big = (n) => (Math.abs(n) >= 1e8 ? short(n) : num(Math.floor(n)));

/**
 * `g` : ce que le jeu prête à l'interface. { S, R, ui, act, thumb, view, goal, modal, closeModal, modalOpen, busy,
 * bell, cloud, prefs: { get, set } }
 */
export function createPc(g) {
  const on = desk(); const state = { cat: 0, find: false, q: '', pick: false, hold: null, sys: false, tool: '', mark: '', obj: '', objpick: false, card: 0, layers: false };
  const api = { on, state, draw() {}, act() {}, tap: () => false, escape: null, dress: (v) => v, bellPage: (v) => v, hides: () => false };
  if (!on) return api;
  document.body.classList.add('pc');
  const root = document.createElement('div'); root.id = 'pc';
  root.innerHTML = '<header id="pctop"></header><div id="pcres"></div><nav id="pccol"></nav><div id="pcthumbs" hidden></div><nav id="pcdock"></nav><nav id="pctools"></nav><aside id="pcobj" aria-label="" hidden></aside><div id="pccard" hidden></div><div id="pcmap"><div class="dest"></div><div class="mapc"><canvas></canvas></div></div><div id="pclayers" hidden></div><button type="button" id="pcfiltered" data-a="pc-layers" hidden></button><div id="pcpop" hidden></div><div id="pchint" hidden></div><div id="pctip" role="tooltip" hidden></div>';
  document.getElementById('modal').before(root);
  const $ = (id) => document.getElementById(id);
  const memo = {};
  const put = (id, html) => {
    if (memo[id] === html) return; memo[id] = html; const el = $(id); const at = document.activeElement; const key = at && el.contains(at) && at.dataset?.a ? [at.dataset.a, at.dataset.v] : null; const x = el.querySelector('.scroll')?.scrollLeft || 0;
    el.innerHTML = html; if (x && el.querySelector('.scroll')) el.querySelector('.scroll').scrollLeft = x; if (key) [...el.querySelectorAll('[data-a]')].find((n) => n.dataset.a === key[0] && n.dataset.v === key[1])?.focus({ preventScroll: true });
  };
  const copy = createCopy(g, root);
  const map = createMap(document.querySelector('#pcmap canvas'), g);
  // Le choix de la destination : la ville, le monde, et les lieux déjà ouverts.
  const dest = document.querySelector('#pcmap .dest');
  dest.addEventListener('change', (e) => { const v = e.target.value; if (v) g.act('goplace', v); e.target.blur(); });
  function places(R) {
    const here = g.ui.zone || 'cadarache';
    const list = R.slot === 'campagne' || R.slot === 'test' ? [...PLACES, ...ABROAD].filter((id) => placeOpen(R, id)) : ['cadarache'];
    return `<select aria-label="${t('pc_dest')}">${list.map((id) => `<option value="${id}" ${id === here ? 'selected' : ''}>${placeName(id)}</option>`).join('')}</select>`;
  }
  const hidden = () => new Set(g.prefs.get('pchide') || []);
  api.hides = (k) => hidden().has(k);
  const get = (k, d) => g.prefs.get(k) ?? d; const set = (k, v) => g.prefs.set(k, v);
  const favs = () => get('pcfav', []).filter((k) => BUILDINGS[k]);

  // --- Première ligne : argent, habitants, services, ITER, temps
  const stat = (cls, label, value, extra = '', attrs = '') => `<${attrs.includes('data-a') ? 'button type="button"' : 'div tabindex="0"'} class="st ${cls}" ${attrs}>${extra}<span><small>${label}</small><b>${value}</b></span></${attrs.includes('data-a') ? 'button' : 'div'}>`;
  function top(S, R) {
    const F = S.flow; const m = D.money(F); const h = D.hands(F); const air = F.airHomes || 0;
    const serv = (k, icon, label) => { const v = F.serv[k]; const short_ = v.need > v.cap + 0.5; return stat(short_ ? 'bad' : '', label, `${short_ ? '▲ ' : ''}${short(v.need)}<i>/ ${short(v.cap)}</i>`, ic(icon), `data-a="open" data-v="${k === 'courant' ? 'courant' : 'services'}" ${tip(label, `${t('pc_need')} : ${num(v.need)}`, `${t('pc_cap')} : ${num(v.cap)}`)}`); };
    const parts = Object.entries(F.money).filter(([, v]) => Math.abs(v || 0) >= 0.5).map(([k, v]) => `${t(`pc_m_${k}`)} : ${num(v)}`);
    const money = `<div class="grp">${stat('', t('pc_cash'), big(S.credits), ic('credits'), `data-a="open" data-v="bilan" ${tip(t('pc_cash'), num(Math.floor(S.credits)), t('pc_open'))}`)}${stat(m.net < -0.5 ? 'bad' : 'ok', t('pc_net'), `${m.net < -0.5 ? '▼ ' : m.net > 0.5 ? '▲ ' : ''}${signed(m.net)}`, '', `data-a="open" data-v="bilan" ${tip(t('pc_net'), t('pc_net_d'), ...parts)}`)}${stat('ok', t('pc_gain'), `+${big(m.gain)}`, '', `data-a="open" data-v="bilan" ${tip(t('pc_gain'), t('pc_permin'))}`)}${stat('warn', t('pc_cost'), `−${big(m.cost)}`, '', `data-a="open" data-v="bilan" ${tip(t('pc_cost'), t('pc_permin'))}`)}${S.land ? '' : `<button type="button" class="ib" data-a="open" data-v="commerce" aria-label="${t('pc_trade')}" ${tip(t('pc_trade'), t('pc_open'))}>${ic('echange')}</button>`}</div>`;
    const mood = moodOn(S) ? `${num(joyOf(S))} %` : '—';
    const folk = `<div class="grp">${stat('', t('pc_pop'), big(F.pop), ic('pop'), `data-a="open" data-v="habitants" ${tip(t('pc_pop'), `${num(F.pop)} / ${num(F.popMax)}`, t('pc_open'))}`)}${stat('', t('pc_hands'), num(h.idle), '', `data-a="open" data-v="habitants" ${tip(t('pc_hands'), t('pc_hands_d', { a: num(h.idle), b: num(h.all) }))}`)}${stat(S.flow.pop && h.rate >= 15 ? 'warn' : '', t('pc_jobless'), `${num(h.rate, 1)} %`, '', `data-a="open" data-v="habitants" ${tip(t('pc_jobless'), t('pc_jobless_d'))}`)}${stat('', t('pc_joy'), mood, ic('o'), `data-a="open" data-v="habitants" ${tip(t('pc_joy'), moodOn(S) ? '' : t('pc_joy_no'))}`)}</div>`;
    const city = `<div class="grp">${serv('courant', 'courant', t('pc_power'))}${serv('eau', 'eau', t('pc_water'))}${stat(air ? 'warn' : '', t('pc_air'), `${num(air)}<i>${t(air > 1 ? 'pc_homes' : 'pc_home')}</i>`, ic('air'), `data-a="pc-air" ${tip(t('pc_air'), t('pc_air_d'))}`)}</div>`;
    const G = g.goal(); const n = Math.min(STAGES.length, S.stage + 1); const part = G?.part;
    const iter = S.land ? '' : `<button type="button" class="grp iter" data-a="pc-iter" ${tip('ITER', G?.text || '', G?.sub || '', t('pc_iter_d'))}>${ic('atome')}<span><b>ITER ${S.prep != null || S.stage >= STAGES.length ? '' : `${n}/${STAGES.length}`} · ${esc(S.prep != null ? t('pc_prep') : G?.text?.replace(/^[^:·]*[:·]\s*/, '') || '')}</b><u><s style="width:${Math.round(Math.min(1, part ?? (S.stage >= STAGES.length ? 1 : 0)) * 100)}%"></s></u></span><em>${Math.floor(Math.min(1, part ?? (S.stage >= STAGES.length ? 1 : 0)) * 100)} %</em></button>`;
    const hr = hourOf(S); const clock = `${String(Math.floor(hr)).padStart(2, '0')}:${String(Math.floor((hr % 1) * 60)).padStart(2, '0')}`;
    const speed = [[0, 'pause', t('pause')], [1, 'play', t('pc_x1')], [3, 'fast', t('pc_x3')]].map(([v, i, label]) => `<button type="button" class="ib ${R.speed === v ? 'on' : ''}" data-a="speed" data-v="${v}" aria-pressed="${R.speed === v}" aria-label="${label}" ${tip(label)}>${ic(i)}</button>`).join('');
    const b = g.bell.state(R); const c = g.cloud.state; const cloud = !c.on ? ['local', t('pc_local')] : c.paused || c.err ? ['warn', t('pc_cloud_no')] : ['ok', c.busy ? t('pc_cloud_busy') : t('pc_cloud_ok')];
    const time = `<div class="grp time"><div class="st"><span><small>${t(`sn_${SEASONS[seasonOf(S)]}`)}</small><b>${clock}</b></span></div>${speed}<button type="button" class="ib" data-a="skip" aria-label="${t('skip')}" ${tip(t('skip'))}>${ic('skip')}</button><button type="button" class="ib" data-a="bell" aria-label="${t('be_t')} : ${num(b.n)}" ${tip(t('be_t'))}>${ic('cloche')}${b.n ? `<i class="badge">${b.n > 9 ? '9+' : b.n}</i>` : ''}</button><button type="button" class="ib cloud c-${cloud[0]}" data-a="settings" data-v="sauvegarde" aria-label="${cloud[1]}" ${tip(t('pc_save'), cloud[1], g.ui.saveText)}>${pi('cloudok')}</button></div>`;
    return `<button type="button" class="gear c-${cloud[0]}" data-a="pc-sys" data-v="open" aria-label="${t('pc_sys')}" ${tip(t('pc_sys'))}>${pi('gear')}</button>${money}${folk}${city}<i class="sp"></i>${iter}${time}`;
  }

  // --- Deuxième ligne : les ressources épinglées
  const known = (S) => knownRes(S);
  const shortage = (S, r) => S.stock[r] < 1 && S.flow.r[r].demand > S.flow.r[r].made + 0.05;
  function resource(S, r) {
    const f = S.flow.r[r]; const d = f.made - f.used; const low = shortage(S, r); const cap = E.capFor(S, r);
    const out = (f.use?.vente || 0) + (f.use?.navire || 0);
    const lines = [`${t('pc_stock')} : ${num(Math.floor(S.stock[r]))}${Number.isFinite(cap) ? ` / ${num(cap)}` : ''}`, d < -0.05 && S.stock[r] >= 1 ? t('pc_left', { x: num(Math.max(1, Math.round(S.stock[r] / -d))) }) : '', `${t('pc_made')} : ${permin(f.made)}`, `${t('pc_used')} : ${permin(-Math.max(0, f.used - out))}`, `${t('pc_in')} : ${permin(f.bought || 0)}`, `${t('pc_out')} : ${permin(-out)}`, low ? t('pc_short') : ''];
    return `<button type="button" class="res ${low ? 'bad' : ''}" data-a="res" data-v="${r}" ${tip(t(`r_${r}`), ...lines)}>${ic(r)}<b>${short(S.stock[r])}</b><small class="${d < -0.5 ? 'neg' : d > 0.5 ? 'pos' : ''}">${Math.abs(d) < 0.05 ? '0' : signed(d, Math.abs(d) < 10 ? 1 : 0)}</small>${low ? '<i>!</i>' : ''}</button>`;
  }
  function resources(S) {
    const list = D.pinned(get('pcres'), known(S));
    return `<span class="pcstar" ${tip(t('pc_res'))}>${pi('etoile')}</span><div class="scroll">${list.length ? list.map((r) => resource(S, r)).join('') : `<span class="empty">${t('pc_res_none')}</span>`}</div><button type="button" class="ib" data-a="pc-scroll" data-v="-1" aria-label="${t('pc_prev')}">${pi('chevl')}</button><button type="button" class="ib" data-a="pc-scroll" data-v="1" aria-label="${t('pc_next')}">${pi('chev')}</button><button type="button" class="pcpin" data-a="pc-pick" aria-expanded="${state.pick}">+ ${t('pc_pin')}</button>`;
  }
  function picker(S) {
    const list = D.pinned(get('pcres'), known(S)); const all = Object.keys(RES).filter((r) => known(S).includes(r) || list.includes(r));
    return `<header><b>${t('pc_res')}</b><button type="button" class="ib" data-a="pc-pick" aria-label="${t('close')}">${pi('x')}</button></header><p>${t('pc_res_d')}</p><ul>${list.map((r, i) => `<li>${ic(r)}<span>${t(`r_${r}`)}</span><button type="button" class="ib" data-a="pc-resmove" data-v="${r}" data-w="-1" aria-label="${t('pc_before')}" ${i ? '' : 'disabled'}>${pi('chevl')}</button><button type="button" class="ib" data-a="pc-resmove" data-v="${r}" data-w="1" aria-label="${t('pc_after')}" ${i < list.length - 1 ? '' : 'disabled'}>${pi('chev')}</button><button type="button" class="ib" data-a="pc-respin" data-v="${r}" aria-label="${t('pc_unpin')}">${pi('x')}</button></li>`).join('')}</ul><div class="add">${all.filter((r) => !list.includes(r)).map((r) => `<button type="button" data-a="pc-respin" data-v="${r}">${ic(r)}${t(`r_${r}`)}</button>`).join('')}</div>`;
  }

  // --- Colonne de gestion
  const COL = [['g_monde', 'world_t', 'world', ''], ['g_admin', 'pc_admin', 'tab', 'manage'], ['g_recherche', 'research', 'tab', 'research'], ['g_stats', 'pc_stats', 'open', 'bilan'], ['g_batiments', 'pg_batiments', 'open', 'batiments'], ['g_grands', 'pc_grands', 'tab', 'site'], ['g_journal', 'pc_journal', 'open', 'defis']];
  const column = (S, R) => COL.filter(([, , a]) => a !== 'world' || R.slot === 'campagne' || R.slot === 'test').map(([icon, key, a, v]) => {
    const dot = v === 'research' ? Object.keys(g.techs()).some((k) => C.techState(R, k) === 'prete') : v === 'defis' && g.ready(R);
    return `<button type="button" data-a="${a}" data-v="${v}" aria-label="${t(key)}" ${tip(t(key))}>${pi(icon)}${dot ? '<i class="dot"></i>' : ''}</button>`;
  }).join('');

  // --- Construction
  const listOf = (S, cat) => D.typesOf(cat).filter((k) => (k === 'residence' || shown(S, k) || (BUILDINGS[k].partner && C.available(S, k))) && !(BUILDINGS[k].unique && S.buildings.some((b) => b.type === k)) && (!BUILDINGS[k].partner || S.land));
  function thumbCard(S, k, fav) {
    const d = BUILDINGS[k]; const open = k === 'residence' || C.available(S, k); const none = open && groundOf(k) && !hasLand(S, groundOf(k));
    const p = C.priceOf(k); const pay = open && !d.item && k !== 'residence' ? C.canPay(S, p.cost, p.mats || {}) : { ok: true };
    const why = !open ? A.laterText(S, k) : none ? t('zone_need', { x: t(`z_${groundOf(k)}`) }) : pay.error ? t(pay.error === 'credits' ? 'e_credits' : 'e_matiere', { n: num(pay.lack), x: pay.res ? t(`r_${pay.res}`).toLowerCase() : '' }) : '';
    const held = g.ui.place && !g.ui.place.id && g.ui.place.type === k; const mats = Object.entries(p.mats || {}).map(([r, q]) => `${t(`r_${r}`)} ${num(q)}`).join(', ');
    const a = !open ? 'type' : none ? 'zones' : 'build'; const v = none ? groundOf(k) : k;
    return `<div class="cardw"><button type="button" class="th ${open ? '' : 'lock'} ${why && open ? 'poor' : ''} ${held ? 'sel' : ''} ${state.mark === k ? 'mark' : ''}" data-a="${a}" data-v="${v}" data-k="${k}" ${tip(t(k), t(`d_${k}`), p.cost && k !== 'residence' ? `${t('cost')} : ${num(p.cost)}${mats ? `, ${mats}` : ''}` : '', why)}><img alt="" src="${g.thumb(k)}">${p.cost && open && k !== 'residence' ? `<span class="c">${short(p.cost)}</span>` : ''}${open ? '' : `<span class="padlock">${pi('lock')}</span>`}<span class="n">${t(k)}</span></button><button type="button" class="fav ${fav.includes(k) ? 'is' : ''}" data-a="pc-fav" data-v="${k}" aria-pressed="${fav.includes(k)}" aria-label="${t(fav.includes(k) ? 'pc_unfav' : 'pc_dofav')} : ${t(k)}">${pi('etoile')}</button>${state.cat === -1 ? `<span class="order"><button type="button" data-a="pc-favmove" data-v="${k}" data-w="-1" aria-label="${t('pc_before')}">${pi('chevl')}</button><button type="button" data-a="pc-favmove" data-v="${k}" data-w="1" aria-label="${t('pc_after')}">${pi('chev')}</button></span>` : ''}</div>`;
  }
  const tile = (a, icon, name, v = '', why = '') => `<div class="cardw"><button type="button" class="th tool" data-a="${a}" data-v="${v}" ${tip(name, why)}>${icon}<span class="n">${name}</span></button></div>`;
  function streets(S) {
    const land = !openMap(S) && Array.from({ length: ZONES }, (_, z) => z).some((z) => zoneOpen(S, z));
    return [tile('roads', pi('t_route'), t('rd_t')), tile('quarter', pi('c_habitat'), t('pc_quarter')), !S.land && S.prep == null && S.stage >= 1 ? tile('shopzone', pi('c_commerce'), t('pc_shops')) : '', land ? tile('zones', ic('map'), t('pc_land')) : ''].join('');
  }
  /** Le nom sans accents ni majuscules. */
  const bare = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  function found(S) {
    const q = bare(state.q.trim()); if (!q) return [];
    const out = []; for (let c = 1; c <= D.CAT_COUNT; c += 1) for (const k of listOf(S, c)) {
      const res = Object.keys(BUILDINGS[k].out || {}).map((r) => t(`r_${r}`)).join(' ');
      if (bare(t(k)).includes(q) || bare(res).includes(q)) out.push([k, c]);
    }
    return out.slice(0, 14);
  }
  function thumbs(S) {
    if (state.find) {
      const hits = found(S);
      return `<div class="head">${t('cs_find')}</div><input id="pcq" type="search" autocomplete="off" spellcheck="false" placeholder="${t('pc_find_ph')}" value="${esc(state.q)}" aria-label="${t('pc_find_ph')}"><div class="scroll">${hits.map(([k, c]) => `<button type="button" class="hit" data-a="pc-hit" data-v="${k}" data-w="${c}"><img alt="" src="${g.thumb(k)}"><span><b>${t(k)}</b><small>${t(`pc_cat${c}`)}</small></span></button>`).join('') || (state.q.trim() ? `<span class="empty">${t('fx_none')}</span>` : '')}</div>`;
    }
    const fav = favs(); const list = state.cat === -1 ? fav : state.cat === 1 ? [] : listOf(S, state.cat);
    const body = state.cat === 1 ? streets(S) : list.map((k) => thumbCard(S, k, fav)).join('') || `<span class="empty">${t(state.cat === -1 ? 'pc_fav_none' : 'pc_cat_none')}</span>`;
    const name = state.cat === -1 ? t('pc_favs') : t(`pc_cat${state.cat}`);
    return `<div class="head">${name}${list.length ? ` · ${num(list.length)}` : ''}</div><button type="button" class="ib side" data-a="pc-page" data-v="-1" aria-label="${t('pc_prev')}">${pi('chevl')}</button><div class="scroll">${body}</div><button type="button" class="ib side" data-a="pc-page" data-v="1" aria-label="${t('pc_next')}">${pi('chev')}</button>`;
  }
  function dock() {
    const btn = (v, icon, name, cls = '') => `<button type="button" class="ib ${cls} ${state.cat === v && !state.find ? 'on' : ''}" data-a="pc-cat" data-v="${v}" aria-pressed="${state.cat === v && !state.find}" aria-label="${name}" ${tip(name)}>${pi(icon)}</button>`;
    return `${btn(-1, 'etoile', t('pc_favs'), 'gold')}${D.CAT_ICONS.map((icon, i) => btn(i + 1, icon, t(`pc_cat${i + 1}`))).join('')}<button type="button" class="ib find ${state.find ? 'on' : ''}" data-a="pc-find" aria-label="${t('cs_find')}" ${tip(t('cs_find'))}>${pi('loupe')}</button>`;
  }
  function tools(S) {
    const tool = (icon, name, a, v, active, off, why) => `<button type="button" class="ib ${active ? 'on' : ''}" data-a="${a}" data-v="${v}" aria-pressed="${!!active}" aria-label="${name}" ${off ? 'aria-disabled="true"' : ''} ${tip(name, why)}>${pi(icon)}</button>`;
    const none = !S.buildings.length;
    return [tool('t_route', t('rd_t'), 'roads', '', !!g.ui.road, false, t('pc_tool_road')),
      tool('t_demolir', t('demolish'), 'pc-tool', 'demolish', state.tool === 'demolish', none, t('pc_tool_demolish')),
      tool('t_deplacer', t('move'), 'pc-tool', 'move', state.tool === 'move', none, t('pc_tool_move')),
      tool('t_copier', t('pc_copy'), 'pc-tool', 'copy', state.tool === 'copy', none, t('pc_tool_copy')),
      tool('t_ameliorer', t('upgrade'), 'pc-tool', 'upgrade', state.tool === 'upgrade', none, t('pc_tool_upgrade')),
      tool('t_annuler', t('pc_undo'), 'undo', '', false, !S.undo, S.undo ? t('pc_tool_undo') : t('pc_tool_noundo')),
      tool('t_calques', t('ly_t'), 'pc-layers', '', state.layers || !!g.ui.layer, false, t('pc_tool_layers'))].join('');
  }

  // --- Calques, rangés par sujet, et problèmes montrés sur la carte
  function layers() {
    const off = hidden();
    return `<header><b>${t('ly_t')}</b><button type="button" class="pcic" data-a="pc-layers" aria-label="${t('close')}">${pi('x')}</button></header>${LAYER_GROUPS.map(([g_, list]) => `<h4>${t(g_)}</h4><div class="chips">${list.length ? list.map((k) => `<button type="button" data-a="layer" data-v="${g.ui.layer === k ? '' : k}" aria-pressed="${g.ui.layer === k}">${t(`ly_${k}`)}</button>`).join('') : `<span class="none">${t('pc_nodata')}</span>`}</div>`).join('')}<h4>${t('pc_problems')}</h4><div class="chips">${PROBLEMS.map((k) => `<button type="button" class="check" data-a="pc-problem" data-v="${k}" aria-pressed="${!off.has(k)}">${off.has(k) ? '' : ic('check')}${t(`pc_p_${k}`)}</button>`).join('')}</div>`;
  }

  // --- Affichage
  api.draw = () => {
    const S = g.S(); const R = g.R(); if (!S || !S.flow) return;
    if (state.tool === 'copy' && !g.ui.place && !g.ui.road && !g.ui.panel && !g.modalOpen()) copy.start(); else { if (state.tool === 'copy' && (g.ui.place || g.ui.road || g.ui.panel)) state.tool = ''; copy.stop(); }
    // La pause du menu système : l'allure d'avant revient quand le menu et ses réglages sont refermés.
    if (state.hold != null && !g.modalOpen() && g.ui.panel?.k !== 'settings') { const v = state.hold; state.hold = null; state.sys = false; if (R.speed === 0 && v) g.act('speed', String(v)); }
    if (state.tool && (g.ui.place || g.ui.road) && state.tool !== 'copy') state.tool = '';
    put('pctop', top(S, R)); put('pcres', resources(S)); put('pccol', column(S, R)); put('pcdock', dock()); put('pctools', tools(S)); side(S, R);
    if (!dest.contains(document.activeElement)) { const html = places(R); if (memo.dest !== html) { memo.dest = html; dest.innerHTML = html; } }
    map.draw();
    $('pclayers').hidden = !state.layers; if (state.layers) put('pclayers', layers());
    const n = hidden().size; $('pcfiltered').hidden = !n; if (n) put('pcfiltered', `${pi('filter')}${t('pc_filtered', { n: num(n) })}`);
    const open = !!state.cat || state.find; $('pcthumbs').hidden = !open; document.body.classList.toggle('pcrow', open);
    if (open && !(state.find && document.activeElement?.id === 'pcq')) put('pcthumbs', thumbs(S));
    $('pcpop').hidden = !state.pick; if (state.pick) put('pcpop', picker(S));
    const hint = state.tool && state.tool !== 'copy' ? t(`pc_hint_${state.tool}`) : ''; $('pchint').hidden = !hint || !!g.ui.place; if (hint) put('pchint', `<b>${hint}</b><button type="button" data-a="pc-tool" data-v="">${t('close')}</button>`);
  };
    /** Objectifs à droite quand aucune fiche n'est ouverte et qu'on ne pose rien ; petite carte épinglée à gauche. */
  function side(S, R) {
    const show = !g.ui.panel && state.tool !== 'copy' && !g.ui.place && !g.ui.road && !g.ui.siting && !state.pick && S.slot !== 'libre'; $('pcobj').hidden = !show;
    if (show) {
      const list = Side.actions(S, R, { signs: g.signs(), rewards: S.land ? [] : g.rewards(R), research: !S.land && Object.keys(g.techs()).some((k) => C.techState(R, k) === 'prete') });
      $('pcobj').setAttribute('aria-label', t('pc_goals'));
      put('pcobj', Side.objectives(S, { goal: g.goal(), list, open: state.obj, picking: state.objpick, pins: get('pcobj', []), iter: get('pciter', true), fold: get('pcfold', false) }));
    }
    const b = state.card ? C.find(S, state.card) : null; const on = !!b && g.ui.panel?.id !== b.id && !g.ui.layer && !g.ui.place; $('pccard').hidden = !on;
    if (on) { const h = Side.health(S, b); put('pccard', `<button type="button" class="go" data-a="select" data-v="${b.id}">${ic(h.icon)}<span><b>${t(b.type)}</b><small class="${h.cls}">${h.label}${h.part !== null ? ` · ${num(Math.round(h.part * 100))} %` : ''}</small></span></button><button type="button" class="ib" data-a="pc-card" data-v="${b.id}" aria-label="${t('close')}">${pi('x')}</button>`); }
  }
  /** Ce que la version PC ajoute aux fiches du jeu. */
  api.dress = (v, p) => {
    const S = g.S(); if (!v) return v;
    if (p.k === 'building') { const b = C.find(S, p.id); if (!b || BUILDINGS[b.type].homes) return v; const top = Side.buildingTop(S, b, state.card); return { ...v, body: `${top.html}<div class="pcb ${top.chain ? 'haschain' : ''}">${v.body}</div>` }; }
    if (p.k === 'res') return { ...v, body: `${v.body}<div class="pcb">${Side.resourceExtra(S, p.r)}</div>` };
    return v;
  };
  /** La cloche : les alertes en cours, groupées, avant les nouvelles. */
  api.bellPage = (html) => { const top = Side.bellTop(g.S()); if (!top) return html; const at = html.indexOf('<h3>'); return at < 0 ? `${html}${top}` : `${html.slice(0, at)}${top}${html.slice(at)}`; };
  const redrawRow = () => { memo.pcthumbs = null; api.draw(); };
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'pcq') return; state.q = e.target.value; const box = $('pcthumbs').querySelector('.scroll'); const html = thumbs(g.S()); const x = document.createElement('div'); x.innerHTML = html; box.innerHTML = x.querySelector('.scroll').innerHTML; memo.pcthumbs = null;
  });

  // --- Menu système
  function sysOpen() {
    const R = g.R(); if (!R) return; if (state.hold == null) { state.hold = R.speed; if (R.speed) g.act('speed', '0'); } state.sys = true;
    g.modal(`<h2>${t('pc_sys')}</h2><p>${t('pc_sys_d')}</p><div class="acts"><button type="button" class="btn main wide" data-a="closemodal">${t('pc_resume')}</button><button type="button" class="btn soft wide" data-a="pc-sys" data-v="reglages">${t('settings')}</button><button type="button" class="btn soft wide" data-a="pc-sys" data-v="save">${t('pc_savenow')}</button><button type="button" class="btn soft wide" data-a="pc-sys" data-v="sauvegarde">${t('pc_load')}</button></div>`);
  }
  function closeAll() { state.layers = false; state.cat = 0; state.find = false; state.pick = false; state.tool = ''; state.q = ''; }
  const openSomething = () => !!(g.ui.place || g.ui.road || g.ui.siting || g.ui.panel || g.ui.layer || state.layers || state.cat || state.find || state.pick || state.tool);
  /** Échap : d'abord tout ce qui est ouvert, d'un coup ; puis, à l'appui suivant, le menu système. */
  api.escape = () => {
    if (g.modalOpen()) return g.back();
    if (openSomething()) { let n = 0; while (n < 8 && (g.ui.place || g.ui.road || g.ui.siting || g.ui.panel || g.ui.layer)) { g.back(); n += 1; } closeAll(); api.draw(); return; }
    sysOpen(); api.draw();
  };
  /** Clic droit : un niveau à la fois. Vrai si l'interface PC avait quelque chose à fermer. */
  api.backOne = () => {
    if (g.ui.place || g.ui.road || g.ui.siting) return false;
    if (state.tool) state.tool = ''; else if (state.layers) state.layers = false; else if (state.pick) state.pick = false; else if (!g.ui.panel && (state.cat || state.find)) { state.cat = 0; state.find = false; } else return false;
    api.draw(); return true;
  };

  document.addEventListener('keydown', (e) => { if (e.target.id !== 'pcq') return; if (e.key === 'Escape') { e.preventDefault(); closeAll(); e.target.blur(); api.draw(); } else if (e.key === 'Enter') $('pcthumbs').querySelector('.hit')?.click(); });

  // --- Gestes
  api.act = (a, v, w) => {
    const S = g.S();
    if (a === 'cat') { const c = Number(v); state.cat = state.cat === c && !state.find ? 0 : c; state.find = false; state.tool = ''; state.mark = ''; if ($('pcthumbs').querySelector('.scroll')) $('pcthumbs').querySelector('.scroll').scrollLeft = 0; redrawRow(); }
    else if (a === 'find') { state.find = !state.find; if (state.find) { state.cat = 0; state.q = ''; } redrawRow(); $('pcq')?.focus(); }
    else if (a === 'hit') { state.find = false; state.cat = Number(w); state.mark = v; redrawRow(); $('pcthumbs').querySelector(`[data-k="${v}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
    else if (a === 'fav') { set('pcfav', D.toggleIn(favs(), v)); redrawRow(); }
    else if (a === 'favmove') { set('pcfav', D.moveIn(favs(), v, Number(w))); redrawRow(); }
    else if (a === 'page') { const box = $('pcthumbs').querySelector('.scroll'); box?.scrollBy({ left: Number(v) * box.clientWidth * 0.8, behavior: 'smooth' }); }
    else if (a === 'scroll') { const box = $('pcres').querySelector('.scroll'); box?.scrollBy({ left: Number(v) * box.clientWidth * 0.7, behavior: 'smooth' }); }
    else if (a === 'pick') { state.pick = !state.pick; api.draw(); }
    else if (a === 'respin') { set('pcres', D.toggleIn(D.pinned(get('pcres'), known(S)), v)); api.draw(); }
    else if (a === 'resmove') { set('pcres', D.moveIn(D.pinned(get('pcres'), known(S)), v, Number(w))); api.draw(); }
    else if (a === 'iter') g.view().lookSite(44);
    else if (a === 'obj') { state.obj = state.obj === v ? '' : v; api.draw(); }
    else if (a === 'fold') { set('pcfold', !get('pcfold', false)); api.draw(); }
    else if (a === 'objpick') { state.objpick = !state.objpick; api.draw(); }
    else if (a === 'objpin') { set('pcobj', D.toggleIn(get('pcobj', []), v)); api.draw(); }
    else if (a === 'iterpin') { set('pciter', !get('pciter', true)); api.draw(); }
    else if (a === 'card') { state.card = state.card === Number(v) ? 0 : Number(v); g.redraw(); api.draw(); }
    else if (a === 'layers') { state.layers = !state.layers; if (state.layers && g.ui.panel) g.back(); state.pick = false; api.draw(); }
    else if (a === 'problem') { g.prefs.set('pchide', D.toggleIn([...hidden()], v)); api.draw(); }
    else if (a === 'copy') {
      if (v === 'stop') state.tool = '';
      else if (copy.act(v) === 'paste') { const r = copy.paste(); g.done(r); }
      api.draw();
    }
    else if (a === 'goto') { const b = C.find(S, Number(v)); if (b) { g.closeModal(); g.act('select', String(b.id)); } }
    else if (a === 'locate') { const b = C.find(S, Number(v)); if (b) { g.view().select(b.id); g.view().lookAt(b); } }
    else if (a === 'air') { if (g.ui.panel) g.back(); g.act('layer', g.ui.layer === 'air' ? '' : 'air'); }
    else if (a === 'tool') { if (g.ui.place || g.ui.road) g.back(); if (g.ui.panel) g.back(); state.tool = state.tool === v ? '' : v; api.draw(); }
    else if (a === 'sys') {
      if (v === 'open') sysOpen();
      else if (v === 'save') { g.act('savenow'); g.closeModal(); }
      else { g.closeModal(); g.act('settings', v); }
      api.draw();
    } else if (a === 'closeall') { closeAll(); api.draw(); }
  };

  /** Clic sur la ville avec un outil en main. Vrai si l'outil a pris le clic. */
  api.tap = (hit) => {
    if (!state.tool || state.tool === 'copy' || g.ui.place || g.ui.road) return false;
    if (!hit.id) return true; const S = g.S(); const b = C.find(S, hit.id); if (!b) return true;
    if (state.tool === 'move') { state.tool = ''; g.act('move', String(b.id)); }
    else if (state.tool === 'upgrade') g.act('upgrade', String(b.id));
    else if (state.tool === 'demolish') { g.act('select', String(b.id)); g.act('demolish', String(b.id)); }
    api.draw(); return true;
  };

  // --- Infobulles : au survol et au clavier
  let tipAt = null;
  const showTip = (el) => {
    tipAt = el; const box = $('pctip'); if (!el) { box.hidden = true; return; }
    const [head, ...lines] = el.dataset.tip.split('\n'); box.innerHTML = `<b>${esc(head)}</b>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}`; box.hidden = false;
    const r = el.getBoundingClientRect(); const w = box.offsetWidth; const h = box.offsetHeight;
    box.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    box.style.top = `${r.bottom + h + 10 < innerHeight && r.top < innerHeight / 2 ? r.bottom + 8 : Math.max(8, r.top - h - 8)}px`;
  };
  const near = (e) => e.target.closest?.('#pc [data-tip]');
  document.addEventListener('pointerover', (e) => { const el = near(e); if (el !== tipAt) showTip(el || null); });
  document.addEventListener('focusin', (e) => { const el = near(e); if (el?.matches(':focus-visible')) showTip(el); });
  document.addEventListener('focusout', () => showTip(null));
  document.addEventListener('pointerdown', () => showTip(null), true);
  // La molette fait défiler les rangées à l'horizontale.
  root.addEventListener('wheel', (e) => { const box = e.target.closest('.scroll'); if (box && box.scrollWidth > box.clientWidth && !e.deltaX) { box.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  return api;
}
