// Interface PC « B1, les onglets » (souris et clavier) : bandeau haut, ressources sous le nom de la ville, neuf outils en bas,
// catalogue à onglets sur une rangée, fiches en fenêtres flottantes. Aucun panneau latéral.
// Le téléphone et la tablette n'en voient rien. Les fiches et les gestes restent ceux du jeu : on ne fait ici que les présenter.
import { BUILDINGS, N, RES, STAGES } from '../../core/data.js';
import * as C from '../../core/commands.js';
import * as E from '../../core/economy.js';
import { t, num, short, signed } from '../../core/i18n.js';
import { joyOf, moodOn } from '../../core/mood.js';
import { SEASONS, seasonOf } from '../../core/chapters.js';
import { groundOf, hasLand } from '../../core/goals.js';
import { openMap } from '../../core/ten.js';
import { zoneOpen, ZONES } from '../../core/world.js';
import { ic } from '../icons.js';
import { pi } from './icons.js';
import { desk } from '../keys.js';
import { shown } from '../catalogue.js';
import * as A from '../after.js';
import * as D from './data.js';
import * as Side from './side.js';
import { createMap } from './map.js';
import { createCopy } from './copy.js';
import * as K from './keys.js';
import { createVisit } from './visit.js';
import { createErase } from './erase.js';
import * as P from '../panels.js';
import { PAGES, isOpen } from '../../core/nav.js';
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
  const on = desk(); const state = { open: false, tab: 'habitat', sub: {}, find: false, q: '', pick: false, hold: null, sys: false, tool: '', mark: '', obj: '', objpick: false, goals: false, atlas: false, card: 0, layers: false, listen: '', second: '' };
  const api = { on, state, draw() {}, act() {}, tap: () => false, escape: null, dress: (v) => v, bellPage: (v) => v, hides: () => false, shift: () => false, key: null };
  if (!on) return api;
  document.body.classList.add('pc');
  const root = document.createElement('div'); root.id = 'pc';
  root.innerHTML = '<header id="pctop"><div id="pcstats" class="grp"></div><div id="pcres"></div><div id="pcright" class="grp"></div><div id="pccity"></div><div id="pcsite" hidden></div></header><div id="pcthumbs" hidden></div><nav id="pcdock"></nav><button type="button" id="pcundo" data-a="undo" hidden></button><aside id="pcobj" hidden></aside><div id="pccard" hidden></div><div id="pcsecond" hidden></div><div id="pcmap" hidden><div class="dest"></div><div class="mapc"><canvas></canvas></div></div><div id="pclayers" hidden></div><button type="button" id="pcfiltered" data-a="pc-layers" hidden></button><div id="pcpop" hidden></div><div id="pchint" hidden></div><div id="pctip" role="tooltip" hidden></div>';
  document.getElementById('modal').before(root);
  const $ = (id) => document.getElementById(id);
  const memo = {};
  const morph = (from, to) => {
    const old = [...from.childNodes]; const next = [...to.childNodes];
    next.forEach((n, i) => {
      const o = old[i];
      if (!o) return void from.append(n);
      if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || o.dataset?.a !== n.dataset?.a || o.dataset?.v !== n.dataset?.v) return void o.replaceWith(n);
      if (n.nodeType === 3) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
      for (const at of [...o.attributes]) if (!n.hasAttribute(at.name)) o.removeAttribute(at.name);
      for (const at of n.attributes) if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
      morph(o, n);
    });
    for (const o of old.slice(next.length)) o.remove();
  };
  const put = (id, html) => { if (memo[id] === html) return; memo[id] = html; const x = document.createElement('template'); x.innerHTML = html; morph($(id), x.content); };
  const copy = createCopy(g, root);
  const visit = createVisit(root);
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

  // --- Bandeau haut : les chiffres à gauche, les ressources au centre, les commandes à droite ;
  // en dessous, la ville à gauche et l’avancement d’ITER à droite.
  const stat = (cls, value, label, icon, attrs) => `<button type="button" class="st ${cls}" aria-label="${label}" ${attrs}>${ic(icon)}<b>${value}</b></button>`;
  function stats(S) {
    const F = S.flow; const m = D.money(F); const h = D.hands(F); const air = F.airHomes || 0;
    const parts = Object.entries(F.money).filter(([, v]) => Math.abs(v || 0) >= 0.5).map(([k, v]) => `${t(`pc_m_${k}`)} : ${num(v)}`);
    const serv = (k, icon, label) => { const v = F.serv[k]; const low = v.need > v.cap + 0.5; return stat(low ? 'bad' : '', `${low ? '▲ ' : ''}${short(v.need)}/${short(v.cap)}`, label, icon, `data-a="open" data-v="${k === 'courant' ? 'courant' : 'services'}" ${tip(label, `${t('pc_need')} : ${num(v.need)}`, `${t('pc_cap')} : ${num(v.cap)}`)}`); };
    const folk = [`${num(F.pop)} / ${num(F.popMax)}`, `${t('pc_hands')} : ${num(h.idle)}`, `${t('pc_jobless')} : ${num(h.rate, 1)} %`];
    const water = F.serv.eau; const dry = water.need > water.cap + 0.5;
    return [stat('', Math.abs(S.credits) >= 1e6 ? short(S.credits) : big(S.credits), t('pc_cash'), 'credits', `data-a="open" data-v="bilan" ${tip(t('pc_cash'), num(Math.floor(S.credits)), t('pc_open'))}`),
      stat(m.net < -0.5 ? 'bad' : 'ok', `${m.net < -0.5 ? '▼ ' : m.net > 0.5 ? '▲ ' : ''}${m.net < 0 ? '−' : '+'}${short(Math.abs(m.net))}`, t('pc_net'), 'manage', `data-a="open" data-v="bilan" ${tip(t('pc_net'), `${t('pc_gain')} : +${num(m.gain)}`, `${t('pc_cost')} : −${num(m.cost)}`, ...parts)}`),
      stat('', short(F.pop), t('pc_pop'), 'pop', `data-a="open" data-v="habitants" ${tip(t('pc_pop'), ...folk)}`),
      stat('', moodOn(S) ? `${num(joyOf(S))} %` : '—', t('pc_joy'), 'o', `data-a="open" data-v="habitants" ${tip(t('pc_joy'), moodOn(S) ? '' : t('pc_joy_no'))}`),
      serv('courant', 'courant', t('pc_power')),
      dry ? serv('eau', 'eau', t('pc_water')) : '', air ? stat('warn', num(air), t('pc_air'), 'air', `data-a="pc-air" ${tip(t('pc_air'), t('pc_air_d'))}`) : '',
      S.land ? '' : `<button type="button" class="ib" data-a="open" data-v="commerce" aria-label="${t('pc_trade')}" ${tip(t('pc_trade'), t('pc_open'))}>${ic('echange')}</button>`].join('');
  }
  const city = () => `<button type="button" class="name" data-a="pc-atlas" aria-expanded="${state.atlas}" ${tip(t('pc_dest'), t('pc_city_d'))}>${esc(placeName(g.ui.zone || 'cadarache'))}</button>`;
  function site(S) {
    const G = g.goal(); const n = Math.min(STAGES.length, S.stage + 1); const part = Math.min(1, G?.part ?? (S.stage >= STAGES.length ? 1 : 0));
    const step = S.prep != null ? t('pc_prep') : `${S.stage >= STAGES.length ? '' : `${n}/${STAGES.length} · `}${G?.text?.replace(/^[^:·]*[:·]\s*/, '') || ''}`;
    return S.land ? '' : `<button type="button" class="iter" data-a="tab" data-v="site" ${tip('ITER', G?.text || '', G?.sub || '')}>${ic('site')}<span><b>ITER · ${esc(step)}</b><u><s style="width:${Math.round(part * 100)}%"></s></u></span><em>${Math.floor(part * 100)} %</em></button>`;
  }
  function right(S, R, goals) {
    const speed = [[0, 'pause', t('pause')], [1, 'play', t('pc_x1')], [3, 'fast', t('pc_x3')]].map(([v, i, label]) => `<button type="button" class="ib ${R.speed === v ? 'on' : ''}" data-a="speed" data-v="${v}" aria-pressed="${R.speed === v}" aria-label="${label}" ${tip(label, t(`sn_${SEASONS[seasonOf(S)]}`))}>${ic(i)}</button>`).join('');
    const b = g.bell.state(R); const c = g.cloud.state; const cloud = !c.on ? ['local', t('pc_local')] : c.paused || c.err ? ['warn', t('pc_cloud_no')] : ['ok', c.busy ? t('pc_cloud_busy') : t('pc_cloud_ok')];
    return `<button type="button" class="ib" data-a="pc-home" aria-label="${t('pc_home_view')}" ${tip(t('pc_home_view'))}>◎</button>${speed}<button type="button" class="ib" data-a="skip" aria-label="${t('skip')}" ${tip(t('skip'))}>${ic('skip')}</button><button type="button" class="ib" data-a="pc-goals" aria-expanded="${state.goals}" aria-label="${t('pc_goals')}" ${tip(t('pc_goals'))}>${ic('trophy')}${goals ? `<i class="badge">${goals}</i>` : ''}</button><button type="button" class="ib" data-a="bell" aria-label="${t('be_t')} : ${num(b.n)}" ${tip(t('be_t'))}>${ic('cloche')}${b.n ? `<i class="badge">${b.n > 9 ? '9+' : b.n}</i>` : ''}</button><button type="button" class="ib gear c-${cloud[0]}" data-a="pc-sys" data-v="open" aria-label="${t('pc_sys')}" ${tip(t('pc_sys'), cloud[1], g.ui.saveText)}>${pi('gear')}</button>`;
  }

  // --- Deuxième ligne : les ressources épinglées
  const known = (S) => P.knownRes(S);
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

  // --- Construction : cinq onglets et les favoris, une seule rangée
  const listOf = (S, cat) => D.typesOf(cat).filter((k) => (k === 'residence' || shown(S, k) || (BUILDINGS[k].partner && C.available(S, k))) && !(BUILDINGS[k].unique && S.buildings.some((b) => b.type === k)) && (!BUILDINGS[k].partner || S.land));
  function thumbCard(S, k, fav) {
    const d = BUILDINGS[k]; const open = k === 'residence' || C.available(S, k); const none = open && groundOf(k) && !hasLand(S, groundOf(k));
    const p = C.priceOf(k); const pay = open && !d.item && k !== 'residence' ? C.canPay(S, p.cost, p.mats || {}) : { ok: true };
    const why = !open ? A.laterText(S, k) : none ? t('zone_need', { x: t(`z_${groundOf(k)}`) }) : pay.error ? t(pay.error === 'credits' ? 'e_credits' : 'e_matiere', { n: num(pay.lack), x: pay.res ? t(`r_${pay.res}`).toLowerCase() : '' }) : '';
    const held = g.ui.place && !g.ui.place.id && g.ui.place.type === k; const mats = Object.entries(p.mats || {}).map(([r, q]) => `${t(`r_${r}`)} ${num(q)}`).join(', ');
    const a = !open ? 'type' : none ? 'zones' : 'build'; const v = none ? groundOf(k) : k;
    return `<div class="cardw"><button type="button" class="th ${open ? '' : 'lock'} ${why && open ? 'poor' : ''} ${held ? 'sel' : ''} ${state.mark === k ? 'mark' : ''}" data-a="${a}" data-v="${v}" data-k="${k}" aria-label="${esc(t(k))}" ${tip(t(k), t(`d_${k}`), p.cost && k !== 'residence' ? `${t('cost')} : ${num(p.cost)}${mats ? `, ${mats}` : ''}` : '', why)}><img alt="" src="${g.thumb(k)}">${open ? '' : `<span class="padlock">${pi('lock')}</span>`}</button><button type="button" class="fav ${fav.includes(k) ? 'is' : ''}" data-a="pc-fav" data-v="${k}" aria-pressed="${fav.includes(k)}" aria-label="${t(fav.includes(k) ? 'pc_unfav' : 'pc_dofav')} : ${t(k)}">${pi('etoile')}</button>${state.tab === 'fav' ? `<span class="order"><button type="button" data-a="pc-favmove" data-v="${k}" data-w="-1" aria-label="${t('pc_before')}">${pi('chevl')}</button><button type="button" data-a="pc-favmove" data-v="${k}" data-w="1" aria-label="${t('pc_after')}">${pi('chev')}</button></span>` : ''}</div>`;
  }
  const tile = (a, icon, name, v = '', why = '') => `<div class="cardw"><button type="button" class="th tool" data-a="${a}" data-v="${v}" aria-label="${esc(name)}" ${tip(name, why)}>${icon}<span class="n">${name}</span></button></div>`;
  const all = (S, tab) => D.TABS[tab].flatMap((c) => listOf(S, c));
  /** Les outils qui se rangent parmi les bâtiments : quartier, zones, terrains, rue et avenue. */
  function extras(S, tab, sub) {
    if (tab === 'habitat') { const land = !openMap(S) && Array.from({ length: ZONES }, (_, z) => z).some((z) => zoneOpen(S, z)); return [tile('quarter', pi('c_habitat'), t('pc_quarter')), !S.land && S.prep == null && S.stage >= 1 ? tile('shopzone', pi('c_commerce'), t('pc_shops')) : '', land ? tile('zones', ic('map'), t('pc_land')) : ''].filter(Boolean); }
    if (tab === 'reseaux' && sub === 'transport') return [tile('pc-way', pi('t_route'), t('rk_rue'), 'rue'), tile('pc-way', pi('c_route'), t('rk_avenue'), 'avenue')];
    return [];
  }
  /** Les sous-catégories qui ont quelque chose à montrer, avec leur nombre. */
  function subs(S, tab) {
    if (!D.SUBCATS[tab]) return [];
    const list = all(S, tab); return [...D.SUBCATS[tab].map(([k]) => k), 'autres'].map((k) => [k, list.filter((x) => D.subOf(tab, x) === k).length + extras(S, tab, k).length]).filter(([, n]) => n);
  }
  /** Le nom sans accents ni majuscules. */
  const bare = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  function found(S) {
    const q = bare(state.q.trim()); if (!q) return [];
    const out = []; for (let c = 1; c <= D.CAT_COUNT; c += 1) for (const k of listOf(S, c)) {
      const res = Object.keys(BUILDINGS[k].out || {}).map((r) => t(`r_${r}`)).join(' ');
      if (bare(t(k)).includes(q) || bare(res).includes(q)) out.push(k);
    }
    return out;
  }
  const MAX_HITS = 11;
  const results = (S) => { const hits = found(S); return hits.slice(0, MAX_HITS).map((k) => `<button type="button" class="hit" data-a="pc-hit" data-v="${k}"><img alt="" src="${g.thumb(k)}"><span><b>${t(k)}</b></span></button>`).join('') + (hits.length > MAX_HITS ? `<span class="empty">+${num(hits.length - MAX_HITS)}</span>` : '') || (state.q.trim() ? `<span class="empty">${t('fx_none')}</span>` : ''); };
  function thumbs(S) {
    const tabs = [...Object.keys(D.TABS), 'fav'].map((k) => `<button type="button" role="tab" data-a="pc-tab" data-v="${k}" aria-selected="${!state.find && state.tab === k}">${t(k === 'fav' ? 'pc_favs' : `pc_tab_${k}`)}</button>`).join('');
    const head = `<div class="tabs" role="tablist">${tabs}<button type="button" class="loupe ${state.find ? 'on' : ''}" data-a="pc-find" aria-label="${t('cs_find')}" ${tip(t('cs_find'))}>${pi('loupe')}</button></div>`;
    if (state.find) return `${head}<input id="pcq" type="search" autocomplete="off" spellcheck="false" placeholder="${t('pc_find_ph')}" value="${esc(state.q)}" aria-label="${t('pc_find_ph')}"><div class="scroll">${results(S)}</div>`;
    const fav = favs(); const chips = subs(S, state.tab); let sub = state.sub[state.tab]; if (chips.length && !chips.some(([k]) => k === sub)) sub = chips[0][0];
    const list = state.tab === 'fav' ? fav : chips.length ? all(S, state.tab).filter((k) => D.subOf(state.tab, k) === sub) : all(S, state.tab);
    const items = [...(state.tab === 'fav' ? [] : extras(S, state.tab, sub)), ...list.map((k) => thumbCard(S, k, fav))].join('') || `<span class="empty">${t(state.tab === 'fav' ? 'pc_fav_none' : 'pc_cat_none')}</span>`;
    const row = chips.length ? `<div class="subs" role="tablist">${chips.map(([k, n]) => `<button type="button" role="tab" data-a="pc-sub" data-v="${k}" data-w="${state.tab}" aria-selected="${k === sub}">${t(`pc_sub_${k}`)}<i>${n}</i></button>`).join('')}</div>` : '';
    return `${head}${row}<div class="scroll">${items}</div>`;
  }
  /** Les neuf outils. */
  function dock(S, R) {
    const map = binds(); const key = (a) => (map[a] || '').toUpperCase();
    const btn = (icon, name, a, v, k, active, off, why, dot) => `<button type="button" data-a="${a}" data-v="${v}" aria-pressed="${!!active}" ${off ? 'aria-disabled="true"' : ''} ${why ? tip(name, why) : ''}>${pi(icon)}<span>${name}</span><kbd>${key(k)}</kbd>${dot ? '<i class="dot"></i>' : ''}</button>`;
    const none = !S.buildings.length; const tool = (icon, name, v, k, why) => btn(icon, name, 'pc-tool', v, k, state.tool === v, none, why);
    const news = Object.keys(g.techs()).some((k) => C.techState(R, k) === 'prete') || g.ready(R);
    return [btn('t_route', t('pc_d_road'), 'roads', '', 'road', !!g.ui.road && !g.ui.road.lots && !g.ui.road.clear, false, t('pc_tool_road')),
      btn('g_batiments', t('pc_d_build'), 'pc-cat', 'build', 'catalog', state.open, false),
      btn('g_admin', t('pc_d_manage'), 'pc-gest', 'home', 'manage', g.ui.panel && ['manage', 'research'].includes(g.ui.panel.k), false, '', news),
      btn('g_monde', t('world_t'), 'world', '', 'world', g.ui.panel?.k === 'world', R.slot !== 'campagne' && R.slot !== 'test'),
      tool('t_copier', t('pc_d_copy'), 'copy', 'copy', t('pc_tool_copy')), tool('t_deplacer', t('move'), 'move', 'move', t('pc_tool_move')),
      tool('t_demolir', t('demolish'), 'demolish', 'demolish', t('pc_tool_demolish')),
      btn('t_defricher', t('cl_t'), 'clearland', '', 'clear', !!g.ui.road?.clear, false, t('pc_tool_clear')), tool('t_ameliorer', t('upgrade'), 'upgrade', 'upgrade', t('pc_tool_upgrade')),
      btn('t_calques', t('pc_d_layers'), 'pc-layers', '', 'layers', state.layers || !!g.ui.layer, false, t('pc_tool_layers'))].join('');
  }

  // --- Calques, rangés par sujet, et problèmes montrés sur la carte
  function layers() {
    const off = hidden();
    return `<header><b>${t('ly_t')}</b><button type="button" class="pcic" data-a="pc-layers" aria-label="${t('close')}">${pi('x')}</button></header>${LAYER_GROUPS.map(([g_, list]) => `<h4>${t(g_)}</h4><div class="chips">${list.length ? list.map((k) => `<button type="button" data-a="layer" data-v="${g.ui.layer === k ? '' : k}" aria-pressed="${g.ui.layer === k}">${t(`ly_${k}`)}</button>`).join('') : `<span class="none">${t('pc_nodata')}</span>`}</div>`).join('')}<h4>${t('pc_problems')}</h4><div class="chips">${PROBLEMS.map((k) => `<button type="button" class="check" data-a="pc-problem" data-v="${k}" aria-pressed="${!off.has(k)}">${off.has(k) ? '' : ic('check')}${t(`pc_p_${k}`)}</button>`).join('')}</div>`;
  }

  // --- Clavier
  let shift = false; api.shift = () => shift;
  for (const type of ['keydown', 'keyup', 'pointerdown', 'pointerup']) addEventListener(type, (e) => { shift = e.shiftKey; }, true);
  const binds = () => K.bindings(g.prefs.get('pckeys'), g.lang());
  const tool = (v) => { if (g.ui.place || g.ui.road) g.back(); if (g.ui.panel) g.back(); state.tool = state.tool === v ? '' : v; state.open = false; api.draw(); };
  const street = (way) => { if (!g.ui.road || g.ui.road.lots) g.act('roads'); g.act('roadkind', way); };
  const RUN = {
    catalog: () => api.act('cat'), road: (e) => (e.shiftKey ? street('avenue') : g.act(g.ui.road ? 'endroad' : 'roads')), home: () => g.act('quarter'), store: () => { if (C.available(g.S(), 'entrepot')) g.act('build', 'entrepot'); },
    move: () => tool('move'), demolish: () => tool('demolish'), copy: () => tool('copy'), upgrade: () => tool('upgrade'),
    plan: () => { if (g.ui.place) g.act('planplace'); else if (g.ui.road) g.act('roadplan'); }, turnb: () => { if (g.ui.place) g.act('turnplace'); }, turnb2: () => RUN.turnb(),
    prod: () => { if (g.ui.panel?.k === 'building') g.act('pause', String(g.ui.panel.id)); }, pause: () => g.act('speed', g.R().speed ? 0 : 1), slow: () => g.act('speed', 1), fast: () => g.act('speed', 3),
    turnl: () => g.act('turn', -1), turnr: () => g.act('turn', 1), zoomin: () => g.view().zoom(0.85), zoomout: () => g.view().zoom(1.18),
    clear: () => g.act(g.ui.road?.clear ? 'endroad' : 'clearland'), layers: () => api.act('layers'), stocks: () => g.act('open', 'stocks'), manage: () => api.act('gest', 'home'), world: () => g.act('world'), site: () => g.act('tab', 'site'), journal: () => g.act('bell'), find: () => api.act('find'),
  };
  /** Vrai si la touche est à nous. Les anciennes lettres ne font plus rien sur PC : tout passe par ce tableau. */
  api.key = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    if (e.code === 'NumpadAdd' || e.code === 'NumpadSubtract') { e.preventDefault(); g.act('speed', e.code === 'NumpadAdd' ? 3 : 1); return true; }
    if (e.key === 'Delete') { e.preventDefault(); tool('demolish'); return true; }
    const k = K.keyOf(e); if (k.length !== 1 || k === ' ' || (g.ui.place && '+-='.includes(k))) return false;
    const map = binds(); const a = K.ACTIONS.find((x) => map[x] === k || (x === 'zoomin' && k === '=' && map[x] === '+')); e.preventDefault(); if (a) RUN[a](e); return true;
  };
  // Réaffectation : la touche suivante est prise, avant toute autre écoute.
  addEventListener('keydown', (e) => {
    if (!state.listen) return; e.preventDefault(); e.stopImmediatePropagation();
    if (e.key !== 'Escape') { if (!K.bindable(e)) return; const saved = g.prefs.get('pckeys') || {}; g.prefs.set('pckeys', { v: 2, profile: saved.profile, map: { ...(saved.v === 2 ? saved.map : K.bindings(saved, g.lang())), [state.listen]: K.keyOf(e) } }); }
    state.listen = ''; g.redraw();
  }, true);
  function keyEditor() {
    const map = binds(); const bad = K.conflicts(map); const profile = g.prefs.get('pckeys')?.profile || (g.lang() === 'fr' ? 'azerty' : 'qwerty');
    const name = (k) => (k === ' ' ? t('k_space') : k.toUpperCase());
    return `<div class="pckeys"><h3>${t('k_t')}</h3><div class="seg">${['azerty', 'qwerty'].map((p) => `<button type="button" data-a="pc-profile" data-v="${p}" aria-pressed="${profile === p}">${p.toUpperCase()}</button>`).join('')}</div>${bad.size ? `<p class="bad">${t('pc_k_conflict')}</p>` : ''}<ul>${K.ACTIONS.map((a) => `<li class="${bad.has(a) ? 'bad' : ''}"><span>${t(`pc_k_${a}`)}</span><button type="button" data-a="pc-bind" data-v="${a}" aria-pressed="${state.listen === a}">${state.listen === a ? t('pc_k_press') : name(map[a] || '')}</button></li>`).join('')}</ul><p>${t('pc_k_fixed')}</p><button type="button" class="btn soft wide" data-a="pc-profile" data-v="${profile}">${t('pc_k_reset')}</button></div>`;
  }

  // --- Deux fenêtres de gestion côte à côte
  const SECOND = () => Object.keys(PAGES).filter((k) => PAGES[k].in[0] === 'manage' && isOpen(g.S(), k));
  function second(S) {
    const on = !!state.second && g.ui.panel?.k === 'manage'; $('pcsecond').hidden = !on; document.body.classList.toggle('pctwo', on); if (!on) return;
    if (!SECOND().includes(state.second)) state.second = SECOND()[0];
    const box = $('pcsecond'); if (box.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const v = P.managePanel(S, { ...g.ui, page: state.second, last: {} });
    put('pcsecond', `<header><select aria-label="${t('pc_second')}">${SECOND().map((k) => `<option value="${k}" ${k === state.second ? 'selected' : ''}>${t(`pg_${k}`)}</option>`).join('')}</select><button type="button" class="pcic" data-a="pc-two" aria-label="${t('close')}">${pi('x')}</button></header><div class="scroll2">${v.body}</div>`);
  }

  // --- Reprise : la fenêtre de gestion ouverte la dernière fois, jamais un achat ni une pose.
  let restored = false;
  function restore() {
    if (restored || g.modalOpen() || !g.ready0()) return; restored = true; const w = g.prefs.get('pcwin'); if (!w) return;
    if (D.TABS[w.tab] || w.tab === 'fav') state.tab = w.tab; state.second = w.second || '';
    if (w.k === 'manage' && w.page && PAGES[w.page]) g.act('open', w.page); else if (w.k === 'research' || w.k === 'site') g.act('tab', w.k);
  }
  let kept = '';
  function keep() {
    const p = g.ui.panel; const w = JSON.stringify({ k: p && ['manage', 'research', 'site'].includes(p.k) ? p.k : '', page: p?.k === 'manage' ? g.ui.page : '', second: state.second, tab: state.tab });
    if (restored && w !== kept) { kept = w; g.prefs.set('pcwin', JSON.parse(w)); }
  }

  // --- Affichage
  const scale = () => { const k = Math.max(0.66, Math.min(2.4, Math.min(innerWidth / 1600, innerHeight / 900))); document.documentElement.style.setProperty('--pcs', k.toFixed(3)); return k; };
  addEventListener('resize', () => { scale(); api.draw(); }); scale();
  /** La fiche d'un bâtiment flotte à côté de lui et le suit quand la vue bouge. */
  function follow() {
    requestAnimationFrame(follow); const p = g.ui.panel; const S = g.S(); const b = p?.k === 'building' && S && (g.ui.zone || 'cadarache') === 'cadarache' ? C.find(S, p.id) : null;
    const box = $('panel'); if (document.body.classList.contains('pcbubble') !== !!b) { document.body.classList.toggle('pcbubble', !!b); if (!b) { box.style.left = ''; box.style.top = ''; } }
    if (!b) return; const k = scale(); const [x, y] = g.view().screenOf(b.c + (b.w || 2) / 2, b.r + (b.h || 2) / 2, 1); const w = box.offsetWidth * k; const h = box.offsetHeight * k;
    const left = x + 70 * k + w < innerWidth - 8 ? x + 70 * k : Math.max(8, x - 70 * k - w); const top = Math.max(150 * k, Math.min(innerHeight - h - 100 * k, y - h / 2));
    box.style.left = `${Math.round(left / k)}px`; box.style.top = `${Math.round(top / k)}px`;
  }
  const erase = createErase(g, root, { tool: () => (!g.ui.place && !g.ui.road && !g.ui.panel && state.tool !== 'copy' ? state.tool : ''), raze: (cells) => { const r = C.editRoads(g.S(), cells, false); if (r.error || !r.n) return g.toast(t('pc_road_fixed')); g.done(r, t('pc_road_razed', { n: num(r.n) })); api.draw(); } });
  follow();
  api.draw = () => {
    const S = g.S(); const R = g.R(); if (!S || !S.flow) return;
    if (state.tool === 'copy' && !g.ui.place && !g.ui.road && !g.ui.panel && !g.modalOpen()) copy.start(); else { if (state.tool === 'copy' && (g.ui.place || g.ui.road || g.ui.panel)) state.tool = ''; copy.stop(); }
    // La pause du menu système : l'allure d'avant revient quand le menu et ses réglages sont refermés.
    if (state.hold != null && !g.modalOpen() && g.ui.panel?.k !== 'settings') { const v = state.hold; state.hold = null; state.sys = false; if (R.speed === 0 && v) g.act('speed', String(v)); }
    // Déplacer reste en main : après la pose, on peut prendre le bâtiment suivant.
    if (state.tool && state.tool !== 'copy' && (g.ui.road || (g.ui.place && !(state.tool === 'move' && g.ui.place.id)))) state.tool = '';
    if (g.ui.place || g.ui.road || g.ui.panel || state.tool) { state.open = false; state.find = false; }
    if (!state.tool) erase.clear();
    const list = !S.land && S.slot !== 'libre' ? Side.actions(S, R, { signs: g.signs(), rewards: g.rewards(R), research: Object.keys(g.techs()).some((k) => C.techState(R, k) === 'prete') }) : [];
    put('pcstats', stats(S)); put('pccity', city()); put('pcright', right(S, R, list.length)); put('pcres', resources(S)); const iter = site(S); $('pcsite').hidden = !iter; put('pcsite', iter); put('pcdock', dock(S, R)); side(S, R, list);
    $('pcundo').hidden = !S.undo || !!g.ui.road; put('pcundo', `${pi('t_annuler')}<span>${t('pc_undo')}</span><kbd>Ctrl Z</kbd>`);
    $('pcmap').hidden = !state.atlas; if (state.atlas && !dest.contains(document.activeElement)) { const html = places(R); if (memo.dest !== html) { memo.dest = html; dest.innerHTML = html; } }
    visit.draw(); map.draw(); second(S); restore(); keep();
    $('pclayers').hidden = !state.layers; if (state.layers) put('pclayers', layers());
    const n = hidden().size; $('pcfiltered').hidden = !n; if (n) put('pcfiltered', `${pi('filter')}${t('pc_filtered', { n: num(n) })}`);
    $('pcthumbs').hidden = !state.open; document.body.classList.toggle('pcrow', state.open);
    if (state.open && !(state.find && document.activeElement?.id === 'pcq')) put('pcthumbs', thumbs(S));
    $('pcpop').hidden = !state.pick; if (state.pick) put('pcpop', picker(S));
    const hint = state.tool && state.tool !== 'copy' && !g.ui.place ? t(`pc_hint_${state.tool}`) : ''; $('pchint').hidden = !hint; if (hint) put('pchint', `<b>${hint}</b><button type="button" data-a="pc-tool" data-v="">${t('close')}</button>`);
  };
  /** Les objectifs dans une petite fenêtre à la demande ; la petite carte épinglée à gauche. */
  function side(S, R, list) {
    const show = state.goals && !g.ui.panel && !g.ui.place && !g.ui.road && !g.ui.siting && !state.pick && S.slot !== 'libre'; $('pcobj').hidden = !show;
    if (show) { $('pcobj').setAttribute('aria-label', t('pc_goals')); put('pcobj', Side.objectives(S, { goal: g.goal(), list, open: state.obj, picking: state.objpick, pins: get('pcobj', []), iter: get('pciter', true), fold: false })); }
    const b = state.card ? C.find(S, state.card) : null; const on = !!b && g.ui.panel?.id !== b.id && !g.ui.layer && !g.ui.place; $('pccard').hidden = !on;
    if (on) { const h = Side.health(S, b); put('pccard', `<button type="button" class="go" data-a="select" data-v="${b.id}">${ic(h.icon)}<span><b>${t(b.type)}</b><small class="${h.cls}">${h.label}${h.part !== null ? ` · ${num(Math.round(h.part * 100))} %` : ''}</small></span></button><button type="button" class="ib" data-a="pc-card" data-v="${b.id}" aria-label="${t('close')}">${pi('x')}</button>`); }
  }
  /** Ce que la version PC ajoute aux fiches du jeu. */
  api.dress = (v, p) => {
    const S = g.S(); if (!v) return v;
    // Gestion : ses autres pages à un clic, en tête de fenêtre.
    if (p.k === 'manage' || p.k === 'research') {
      const at = p.k === 'research' ? 'research' : g.ui.page || 'manage';
      const nav = `<nav class="pcgtabs">${[['manage', 'pc_admin'], ['research', 'research'], ['bilan', 'pc_stats'], ['batiments', 'pg_batiments'], ['defis', 'pc_journal']].map(([k, name]) => `<button type="button" data-a="pc-gest" data-v="${k}" aria-pressed="${at === k}">${t(name)}</button>`).join('')}</nav>`;
      v = { ...v, body: `${nav}${v.body}` };
    }
    if (p.k === 'building') { const b = C.find(S, p.id); if (!b || BUILDINGS[b.type].homes) return v; const top = Side.buildingTop(S, b, state.card); if (v.tab === 'more') return v; return { ...v, body: `${top.html}<div class="pcb ${top.chain ? 'haschain' : ''}">${v.body}</div>` }; }
    if (p.k === 'settings' && g.ui.set === 'reglages') return { ...v, body: `${v.body}${keyEditor()}` };
    if (p.k === 'manage' && g.ui.page) return { ...v, body: `<button type="button" class="pctwob" data-a="pc-two" aria-pressed="${!!state.second}">${pi('cols')}${t('pc_two')}</button>${v.body}` };
    if (p.k === 'res') return { ...v, body: `${v.body}<div class="pcb">${Side.resourceExtra(S, p.r)}</div>` };
    return v;
  };
  /** La cloche : les alertes en cours, groupées, avant les nouvelles. */
  api.bellPage = (html) => { const top = Side.bellTop(g.S()); if (!top) return html; const at = html.indexOf('<h3>'); return at < 0 ? `${html}${top}` : `${html.slice(0, at)}${top}${html.slice(at)}`; };
  const redrawRow = () => { api.draw(); };
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'pcq') return; state.q = e.target.value; const box = $('pcthumbs').querySelector('.scroll'); box.innerHTML = results(g.S()); delete memo.pcthumbs;
  });

  // --- Menu système
  function sysOpen() {
    const R = g.R(); if (!R) return; if (state.hold == null) { state.hold = R.speed; if (R.speed) g.act('speed', '0'); } state.sys = true;
    g.modal(`<h2>${t('pc_sys')}</h2><p>${t('pc_sys_d')}</p><div class="acts"><button type="button" class="btn main wide" data-a="closemodal">${t('pc_resume')}</button><button type="button" class="btn soft wide" data-a="pc-sys" data-v="reglages">${t('settings')}</button><button type="button" class="btn soft wide" data-a="pc-sys" data-v="save">${t('pc_savenow')}</button><button type="button" class="btn soft wide" data-a="pc-sys" data-v="sauvegarde">${t('pc_load')}</button></div>`);
  }
  function closeAll() { state.layers = false; state.open = false; state.find = false; state.pick = false; state.goals = false; state.atlas = false; state.tool = ''; state.q = ''; }
  const openSomething = () => !!(g.ui.place || g.ui.road || g.ui.siting || g.ui.panel || g.ui.layer || state.layers || state.open || state.pick || state.goals || state.atlas || state.tool);
  /** Échap : d'abord tout ce qui est ouvert, d'un coup ; puis, à l'appui suivant, le menu système. */
  api.escape = () => {
    if (visit.on) { visit.stop(); return; }
    if (g.modalOpen()) return g.back();
    if (openSomething()) { let n = 0; while (n < 8 && (g.ui.place || g.ui.road || g.ui.siting || g.ui.panel || g.ui.layer)) { g.back(); n += 1; } closeAll(); api.draw(); return; }
    sysOpen(); api.draw();
  };
  /** Clic droit : un niveau à la fois. Vrai si l'interface PC avait quelque chose à fermer. */
  api.backOne = () => {
    if (g.ui.place || g.ui.road || g.ui.siting) return false;
    if (state.tool) state.tool = ''; else if (state.layers) state.layers = false; else if (state.pick) state.pick = false; else if (state.goals) state.goals = false; else if (state.atlas) state.atlas = false; else if (state.open) { state.open = false; state.find = false; } else return false;
    api.draw(); return true;
  };

  document.addEventListener('keydown', (e) => { if (e.target.id !== 'pcq') return; if (e.key === 'Escape') { e.preventDefault(); closeAll(); e.target.blur(); api.draw(); } else if (e.key === 'Enter') $('pcthumbs').querySelector('.hit')?.click(); });

  // --- Gestes
  api.act = (a, v, w) => {
    const S = g.S();
    if (a === 'cat') { state.open = !state.open; state.find = false; state.mark = ''; if (state.open) { state.tool = ''; state.layers = state.goals = state.atlas = state.pick = false; if (g.ui.place || g.ui.road) g.back(); if (g.ui.panel) g.back(); } redrawRow(); }
    else if (a === 'tab' ) { state.tab = v; state.find = false; redrawRow(); }
    else if (a === 'sub') { state.sub[w] = v; redrawRow(); }
    else if (a === 'find') { if (!state.open) api.act('cat'); state.find = !state.find; if (state.find) state.q = ''; redrawRow(); $('pcq')?.focus(); }
    else if (a === 'hit') { const at = D.tabOf(v); state.find = false; state.tab = at.tab; state.sub[at.tab] = at.sub; state.mark = v; redrawRow(); }
    else if (a === 'fav') { set('pcfav', D.toggleIn(favs(), v)); redrawRow(); }
    else if (a === 'favmove') { set('pcfav', D.moveIn(favs(), v, Number(w))); redrawRow(); }
    else if (a === 'way') { state.open = false; street(v); }
    else if (a === 'gest') { const was = g.ui.panel?.k; let n = 0; while (n < 8 && g.ui.panel) { g.back(); n += 1; } closeAll(); if (v === 'home') { if (was !== 'manage' && was !== 'research') g.act('tab', 'manage'); } else if (v === 'manage') g.act('tab', 'manage'); else if (v === 'research') g.act('tab', 'research'); else g.act('open', v); api.draw(); }
    else if (a === 'goals') { state.goals = !state.goals; if (state.goals && g.ui.panel) g.back(); state.atlas = state.pick = state.open = false; api.draw(); }
    else if (a === 'atlas') { state.atlas = !state.atlas; state.goals = state.pick = state.open = false; api.draw(); }
    else if (a === 'home') { const l = S.buildings; const view = g.view(); if (l.length) view.look((l.reduce((x, b) => x + b.c, 0) / l.length - N / 2) * 2, (l.reduce((x, b) => x + b.r, 0) / l.length - N / 2) * 2, 62); }
    else if (a === 'scroll') { const box = $('pcres').querySelector('.scroll'); box?.scrollBy({ left: Number(v) * box.clientWidth * 0.7, behavior: 'smooth' }); }
    else if (a === 'pick') { state.pick = !state.pick; api.draw(); }
    else if (a === 'respin') { set('pcres', D.toggleIn(D.pinned(get('pcres'), known(S)), v)); api.draw(); }
    else if (a === 'resmove') { set('pcres', D.moveIn(D.pinned(get('pcres'), known(S)), v, Number(w))); api.draw(); }
    else if (a === 'obj') { state.obj = state.obj === v ? '' : v; api.draw(); }
    else if (a === 'fold') { state.goals = false; api.draw(); }
    else if (a === 'objpick') { state.objpick = !state.objpick; api.draw(); }
    else if (a === 'objpin') { set('pcobj', D.toggleIn(get('pcobj', []), v)); api.draw(); }
    else if (a === 'iterpin') { set('pciter', !get('pciter', true)); api.draw(); }
    else if (a === 'card') { state.card = state.card === Number(v) ? 0 : Number(v); g.redraw(); api.draw(); }
    else if (a === 'layers') { state.layers = !state.layers; if (state.layers && g.ui.panel) g.back(); state.pick = state.open = false; api.draw(); }
    else if (a === 'problem') { g.prefs.set('pchide', D.toggleIn([...hidden()], v)); api.draw(); }
    else if (a === 'copy') {
      if (v === 'stop') state.tool = '';
      else if (copy.act(v) === 'paste') { const r = copy.paste(); if (!r.error && !shift) state.tool = ''; g.done(r); }
      api.draw();
    }
    else if (a === 'visit') { if (v === 'next') visit.next(); else if (v === 'quit') visit.stop(); else { let n = 0; while (n < 8 && g.ui.panel) { g.back(); n += 1; } closeAll(); api.draw(); visit.start(); } }
    else if (a === 'two') { state.second = state.second ? '' : SECOND().find((k) => k !== g.ui.page) || ''; g.redraw(); api.draw(); }
    else if (a === 'profile') { g.prefs.set('pckeys', { v: 2, profile: v, map: {} }); state.listen = ''; g.redraw(); }
    else if (a === 'bind') { state.listen = state.listen === v ? '' : v; g.redraw(); }
    else if (a === 'goto') { const b = C.find(S, Number(v)); if (b) { g.closeModal(); g.act('select', String(b.id)); } }
    else if (a === 'locate') { const b = C.find(S, Number(v)); if (b) { g.view().select(b.id); g.view().lookAt(b); } }
    else if (a === 'air') { if (g.ui.panel) g.back(); g.act('layer', g.ui.layer === 'air' ? '' : 'air'); }
    else if (a === 'tool') tool(v);
    else if (a === 'sys') {
      if (v === 'open') sysOpen();
      else if (v === 'save') { g.act('savenow'); g.closeModal(); }
      else { g.closeModal(); g.act('settings', v); }
      api.draw();
    } else if (a === 'closeall') { closeAll(); api.draw(); }
  };

  /** Clic sur la ville avec un outil en main. Vrai si l'outil a pris le clic. */
  api.tap = (hit) => {
    if (g.ui.place || g.ui.road) return false;
    if (state.open || state.goals || state.atlas) { state.open = state.goals = state.atlas = state.find = false; api.draw(); }
    if (!state.tool || state.tool === 'copy') return false;
    if (!hit.id) return true; const S = g.S(); const b = C.find(S, hit.id); if (!b) return true; erase.clear();
    if (state.tool === 'move') g.act('move', String(b.id));
    else if (state.tool === 'upgrade') g.act('upgrade', String(b.id));
    else if (state.tool === 'demolish') { if (C.levelOf(b) >= 3 || E.def(b).fixed) g.act('select', String(b.id)); if (!E.def(b).fixed) g.act('demolish', String(b.id)); }
    api.draw(); return true;
  };
  // Clic droit sur une vignette : ajouter ou retirer des favoris.
  root.addEventListener('contextmenu', (e) => { const el = e.target.closest('#pcthumbs [data-k]'); e.preventDefault(); if (el) api.act('fav', el.dataset.k); });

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
  root.addEventListener('change', (e) => { if (e.target.closest('#pcsecond') && e.target.tagName === 'SELECT') { state.second = e.target.value; e.target.blur(); memo.pcsecond = null; api.draw(); } });
  root.addEventListener('wheel', (e) => { const box = e.target.closest('.scroll'); if (box && box.scrollWidth > box.clientWidth && !e.deltaX) { box.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  return api;
}
