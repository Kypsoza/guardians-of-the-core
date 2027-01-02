// Construire : sept rayons, la chaîne de chaque produit, la fiche d'un type de bâtiment et la recherche. Rien ici ne pose ni n'achète.
import { BUILDINGS, RES } from '../core/data.js';
import * as C from '../core/commands.js';
import * as E from '../core/economy.js';
import * as X from '../core/exports.js';
import { t, num, signed } from '../core/i18n.js';
import { makerOf, hasLand, groundOf, chainOf } from '../core/goals.js';
import { ZONES, zoneOpen } from '../core/world.js';
import { mapOf } from '../core/maps.js';
import { openMap } from '../core/ten.js';
import { natOf } from '../core/nations.js';
import { NATIONS } from '../core/atlas.js';
import { CATS, SUBS, catOf, shelf, PAGES, isOpen } from '../core/nav.js';
import { search, TOOLS } from '../core/find.js';
import { helpEntries } from '../core/help.js';
import { ic } from './icons.js';
import * as A from './after.js';
import { sizeText } from './build.js';
import { btn, iconOf, flowOf, flowText, jobText, useText, smokeText, price, tone, failText } from './panels.js';
import { lockText } from './manage.js';

const own = (S, k) => S.buildings.filter((b) => b.type === k);
const icon = (k) => ic(iconOf({ type: k, act: 1, lvl: 1 }));
/** Un « i » à côté d'une carte : la fiche complète, sans quitter le rayon. */
const more = (k) => `<button type="button" class="round info" data-a="type" data-v="${k}" aria-label="${t('ty_more')} : ${t(k)}">i</button>`;
/** Carte d'un bâtiment à construire. */
function buildCard(S, ui, thumb, k, step = '') {
  const d = BUILDINGS[k]; const f = ui.fore?.[k]; const none = groundOf(k) && !hasLand(S, groundOf(k)); const n = own(S, k).length; const open = C.available(S, k);
  const mark = n ? `<span class="own">${ic('check')}${t('bp_own', { n })}</span>` : step ? `<span class="own no">${t(open ? 'bp_miss' : 'pr_later')}</span>` : ''; const name = `<b>${icon(k)}${step ? `${step}. ` : ''}${t(k)}</b>`;
  if (!open) { const id = A.techNeed(S, k); const text = `${name}${mark}<small>${A.laterText(S, k)}</small>`; return `<div class="cardx">${id ? `<button type="button" class="card shut" data-a="tech" data-v="${id}">${text}</button>` : `<div class="card shut">${text}</div>`}${more(k)}</div>`; }
  return `<div class="cardx"><button type="button" class="card" data-a="${none ? 'zones' : 'build'}" data-v="${none ? groundOf(k) : k}"><img alt="" src="${thumb(k)}" width="96" height="84"><span class="ct">${name}${mark}<small>${none ? t('zone_need', { x: t(`z_${groundOf(k)}`) }) : t(`d_${k}`)}</small><span class="meta">${d.perk && !d.item ? `<span class="pk">${A.perkText(d.perk)}</span>` : ''}${flowText(d)}${d.item ? '' : `<span>${sizeText(d)}</span>`}${d.shore ? `<span>${ic('riviere')}${t('shore_c')}</span>` : ''}${jobText(d.jobs)}${useText(d)}${d.poll > 0 ? `<span>${ic('air')}${smokeText(k, d.poll)}</span>` : ''}${f != null ? `<span class="${tone(f)}">${ic('credits')}${signed(f)}${t('permin')}</span>` : ''}</span>${d.item ? '' : price(S, d)}</span></button>${more(k)}</div>`;
}
export const GOODS = { bp_goods: ['repas', 'mobilier', 'vetements', 'electronique', 'medicaments'], bp_works: ['beton', 'acier', 'poutre', 'outils', 'pieces', 'silicium', 'alliage', 'aluminium', 'plastique', 'verre', 'helium', 'module'], bp_power: ['gaz', 'uranium', 'combustible', 'hydrogene'], bp_danger: ['deuterium', 'tritium'], bp_food: ['pain', 'fromage', 'jus', 'farine', 'lait', 'fruits'], bp_culture: ['bouquets', 'livres', 'ensembles', 'decor', 'fleurs', 'papier'], bp_daily: ['tenues', 'soins', 'velos', 'appareils', 'ordis', 'tissu', 'coton', 'aromates', 'caoutchouc'], bp_raw: ['ble', 'pierre', 'bois', 'fer', 'fibres', 'sable', 'cuivre', 'charbon', 'bauxite', 'lithium', 'niobium', 'tungstene', 'liege', 'terres'] };
/** Autres façons de fabriquer le même produit. */
const others = (S, r, l) => Object.keys(BUILDINGS).filter((k) => { const d = BUILDINGS[k]; return d.out?.[r] && !l.includes(k) && !d.partner && (!d.land || d.land === S.land) && !d.nation && (C.available(S, k) || (d.from && !d.start && !S.land)); });
/** Ce type peut-il se montrer dans un rayon, ouvert ou à venir ? */
export const shown = (S, k) => { const d = BUILDINGS[k]; return k !== 'residence' && !d.auto && !d.fixed && !d.partner && !(d.item && !C.available(S, k)) && !(d.sea && mapOf(S.seed) !== 'ile') && (!(d.start || d.decom) || C.available(S, k)) && (!d.land || d.land === S.land) && (d.nation ? !!natOf(S) || own(S, k).length > 0 : d.cat !== 'pays' || !natOf(S)); };
/** Bâtiments d'un rayon, ou de la chaîne du produit choisi. */
export function buildTypes(S, ui) {
  const cat = catOf(ui.cat); if (cat === 'production' && ui.prod) { const l = chainOf(S, ui.prod).map((x) => x.type).filter((k) => !BUILDINGS[k].partner); return [...l, ...others(S, ui.prod, l)]; }
  if (cat === 'production' && ui.byname !== true) return [];
  return Object.keys(BUILDINGS).filter((k) => shelf(k)?.cat === cat && shown(S, k) && !(BUILDINGS[k].unique && own(S, k).length));
}
/** Les rayons qui ont quelque chose à montrer. */
export const catsOf = (S) => [...(S.land ? ['pays'] : []), ...Object.keys(CATS)].filter((c) => c === 'rues' || c === 'production' || buildTypes(S, { cat: c }).length || Object.keys(BUILDINGS).some((k) => shelf(k)?.cat === c && own(S, k).length));

function goodsPage(S, ui, thumb) {
  if (ui.prod) return `<div class="prodh"><button type="button" class="round" data-a="prod" data-v="" aria-label="${t('bp_all')}">${ic('back')}</button><h3>${ic(ui.prod)}<span>${t(`r_${ui.prod}`)}<small>${t('bp_chain')}</small></span></h3></div><div class="cards steps1">${buildTypes(S, ui).map((k, i) => buildCard(S, ui, thumb, k, i + 1)).join('')}</div>`;
  const st = !S.land && E.stageOf(S); const now = st ? new Set(Object.keys(st.need).filter((r) => E.stageLeft(S, r) > 0).flatMap((r) => (RES[r].part ? [] : [r]))) : new Set();
  return Object.entries(S.land && natOf(S) ? { bp_nation: [NATIONS[S.land].res], ...GOODS } : GOODS).map(([g, l]) => `<h3>${t(g)}</h3><div class="goods">${l.map((r) => { const k = makerOf(S, r); const links = chainOf(S, r).filter((x) => !BUILDINGS[x.type].partner); const open = C.available(S, k); const all = links.every((x) => own(S, x.type).length); const f = S.flow.r[r];
    return open ? `<button type="button" class="good ${all ? 'ok' : ''}" data-a="prod" data-v="${r}">${ic(r)}<span><b>${t(`r_${r}`)}</b><small class="${all && f.demand > f.made + 0.5 ? 'neg' : ''}">${all ? flowOf(f.made) : now.has(r) ? t('bp_site') : t('bp_none')}</small></span>${all ? ic('check') : ''}</button>` : `<button type="button" class="good shut" data-a="type" data-v="${k}">${ic(r)}<span><b>${t(`r_${r}`)}</b><small>${A.laterText(S, k)}</small></span></button>`; }).join('')}</div>`).join('');
}
const canPlan = (S) => !S.land && (S.slot === 'campagne' || S.slot === 'test');
/** Mot d'introduction des monuments d'exposition et des souvenirs gagnés. */
const note = (S, sub, n) => (sub === 'expos' ? `<p class="hintt">${X.expoLeft(S) > 0 ? `${t('ex_left', { n: X.expoLeft(S) })}. ${t('ex_plan')}` : t('ex_why')}</p>` : sub === 'objets' ? `<p class="hintt">${t(n ? 'ob_d' : 'ob_none')}</p>` : '');
const tool = (S, k) => { const x = TOOLS[k]; return `<button type="button" class="card row" data-a="${x.act}">${ic(x.icon)}<span class="ct"><b>${t(x.name)}</b><small>${t(x.d)}</small></span>${ic('chevron')}</button>`; };
function streets(S) {
  const land = !openMap(S) && Array.from({ length: ZONES }, (_, z) => z).some((z) => zoneOpen(S, z));
  return `<div class="cards toolsx">${tool(S, 'quarter')}${tool(S, 'roads')}${!S.land ? tool(S, 'clear') : ''}${!S.land && S.prep == null && S.stage >= 1 ? tool(S, 'shopzone') : ''}${tool(S, 'layers')}${land ? `<button type="button" class="card row" data-a="zones">${ic('map')}<span class="ct"><b>${t('zones')}</b><small>${t('tl_zones_d')} ${num(C.nextZonePrice(S))}</small></span>${ic('chevron')}</button>` : ''}</div>`;
}
/** Un rayon : ce que l'on peut bâtir, rangé par usage, puis les conditions à remplir, puis les bâtiments uniques déjà posés. */
function shelfPage(S, ui, thumb, cat) {
  const list = buildTypes(S, { ...ui, cat, prod: '' }); const open = list.filter((k) => C.available(S, k)); const later = list.filter((k) => !C.available(S, k)); const subs = SUBS[cat];
  const mine = Object.keys(BUILDINGS).filter((k) => shelf(k)?.cat === cat && BUILDINGS[k].unique && own(S, k).length);
  const block = (sub) => { const l = open.filter((k) => shelf(k).sub === sub); const has = l.length || (sub === 'objets' && S.items?.length) || (sub === 'expos' && S.stage >= X.CLIENTS.expo.from && !S.land); return has ? `${subs.length > 1 ? `<h3>${t(`sx_${sub}`)}</h3>` : ''}${note(S, sub, l.length)}${l.length ? `<div class="cards">${l.map((k) => buildCard(S, ui, thumb, k)).join('')}</div>` : ''}` : ''; };
  return `${subs.map(block).join('')}${cat === 'reseaux' ? btn('fuels', t('bp_fuels'), { cls: 'soft wide', icon: 'gaz' }) : ''}${later.length ? `<h3>${t('bp_need')}</h3><ul class="rows soon">${later.map((k) => `<li data-a="type" data-v="${k}" tabindex="0" role="button">${icon(k)}<span>${t(k)}</span><small>${A.laterText(S, k)}</small>${canPlan(S) ? `<button type="button" class="btn soft small" data-a="plan" data-v="${k}">${t('pn_do')}</button>` : ic('chevron')}</li>`).join('')}</ul>` : ''}${mine.length ? `<h3>${t('bp_have')}</h3><ul class="rows">${mine.map((k) => `<li><span>${icon(k)}${t(k)}</span>${btn('select', t('bp_seehave'), { v: own(S, k)[0].id, cls: 'soft small', icon: 'eye' })}</li>`).join('')}</ul>` : ''}`;
}
export function buildPanel(S, ui, thumb) {
  const cats = catsOf(S); let cat = catOf(ui.cat); if (!cats.includes(cat)) cat = cats[0];
  const by = cat === 'production' && !ui.prod ? `<div class="seg">${[[0, 'bp_by'], [1, 'bp_type']].map(([v, n]) => `<button type="button" data-a="byname" data-v="${v}" aria-pressed="${!!ui.byname === !!v}">${t(n)}</button>`).join('')}</div>` : '';
  const body = cat === 'rues' ? streets(S) : cat === 'production' && (ui.prod || !ui.byname) ? by + goodsPage(S, ui, thumb) : by + shelfPage(S, ui, thumb, cat);
  return { title: t('build'), icon: 'build', tabs: [...cats.map((c) => ['cat', c, t(`cs_${c}`), c === 'pays' ? 'site' : CATS[c]]), ['find', '', t('cs_find'), 'loupe']], cols: 4, tab: cat, body: `${cats.length ? `<h3 class="shelft">${t(`cx_${cat}`)}</h3>` : ''}${body}` };
}

// --- Fiche d'un type de bâtiment : la même depuis un rayon, la recherche ou l'aide
const line = (k, v) => (v ? `<li><span>${t(k)}</span><b>${v}</b></li>` : '');
export function typePanel(S, k, ui, thumb) {
  const d = BUILDINGS[k]; if (!d) return null; const l = own(S, k); const open = C.available(S, k); const s = shelf(k); const none = groundOf(k) && !hasLand(S, groundOf(k)); const f = open && !d.item && !d.expo && !d.auto && !d.fixed ? (ui.fore?.[k] ?? C.forecastBuild(S, k).net) : null; const p = d.item ? null : C.priceOf(k); const pay = p && C.canPay(S, p.cost, p.mats);
  const lock = open ? '' : `<div class="why warn">${ic('cadenas')}<p>${A.laterText(S, k)}</p>${A.techNeed(S, k) ? btn('tech', t('show'), { v: A.techNeed(S, k), cls: 'soft small' }) : ''}</div>`;
  const once = d.unique && l.length; const go = d.auto ? `<p class="hintt">${t('ty_auto')}</p>` : d.fixed ? `<p class="hintt">${t('ty_fixed')}</p>` : once || !open ? '' : none ? btn('zones', t('zone_need', { x: t(`z_${groundOf(k)}`) }), { v: groundOf(k), cls: 'main wide', icon: 'map' }) : k === 'residence' ? btn('quarter', t('tl_quarter'), { cls: 'main wide', icon: 'home' }) : btn('build', t('ty_go'), { v: k, cls: 'main wide', icon: 'build' });
  const mats = p && !d.auto && !d.fixed ? `<h3>${t('ty_cost')}</h3><div class="pline">${price(S, { cost: p.cost, mats: p.mats })}</div>${open && pay?.error && !once ? `<p class="lack">${failText(pay)}</p>` : ''}` : '';
  return { title: t(k), icon: iconOf({ type: k, act: 1, lvl: 1 }), sub: s && s.cat !== 'pays' ? t(`cx_${s.cat}`) : '', body: `<div class="tyh"><img alt="" src="${thumb(k)}" width="120" height="105"><p>${t(`d_${k}`)}</p></div>${lock}${flowText(d) ? `<h3>${t('ty_run')}</h3><p class="meta flowl">${flowText(d)}</p>` : ''}${mats}
    <ul class="rows">${line('ty_net', f != null ? `<span class="${tone(f)}">${signed(f)} ${t('permin')}</span>` : '')}${line('ty_jobs', jobText(d.jobs || {}) && `<span class="meta">${jobText(d.jobs)}</span>`)}${line('ty_uses', d.use && `<span class="meta">${Object.entries(d.use).map(([r, q]) => `<span>${ic(r)}${q}</span>`).join('')}</span>`)}${line('ty_size', d.auto || d.item ? '' : sizeText(d))}${line('dirt_t', d.poll > 0 ? smokeText(k, d.poll) : '')}</ul>
    ${l.length ? `<h3>${t('ty_mine_n', { n: num(l.length) })}</h3><div class="acts">${l.length === 1 ? btn('select', t('bp_seehave'), { v: l[0].id, cls: 'soft', icon: 'eye' }) : btn('mine', t('ty_mine'), { v: k, cls: 'soft', icon: 'eye' })}</div>` : ''}${s?.product && !d.partner ? `<div class="acts">${btn('makeof', t('ty_chain'), { v: s.product, cls: 'soft', icon: s.product })}</div>` : ''}<div class="acts sticky">${go}</div>` };
}

// --- Recherche
const KIND = { cat: 'page' };
function subOf(S, e) {
  if (e.kind === 'type') { const s = shelf(e.key); const n = own(S, e.key).length; return [t(`cx_${s.cat}`), n ? t('ty_mine_n', { n: num(n) }) : C.available(S, e.key) || BUILDINGS[e.key].auto || BUILDINGS[e.key].fixed ? '' : A.laterText(S, e.key)].filter(Boolean).join(' · '); }
  if (e.kind === 'res') return `${t('h_stock')} ${num(Math.floor(S.stock[e.key] || 0))}`; if (e.kind === 'page') return isOpen(S, e.key) ? t(`pd_${e.key}`) : lockText(S, e.key); if (e.kind === 'tool') return t(TOOLS[e.key].d); if (e.kind === 'fix') return t(`fzd_${e.key}`); if (e.kind === 'help') return e.sub ? t(e.sub) : ''; return SUBS[e.key]?.map((s) => t(`sx_${s}`)).join(', ');
}
const iconFor = (e) => (e.icon ? ic(e.icon) : e.kind === 'type' ? icon(e.key) : e.kind === 'res' ? ic(e.key) : e.kind === 'page' ? ic(PAGES[e.key].icon) : e.kind === 'tool' ? ic(TOOLS[e.key].icon) : e.kind === 'cat' ? ic(CATS[e.key]) : ic('souci'));
export function foundList(S, q, help = false) {
  const l = search(S, q, helpEntries(), help ? 24 : 14); if (help) l.sort((a, b) => (HELPS.includes(b.kind) ? 1 : 0) - (HELPS.includes(a.kind) ? 1 : 0)); if (!q.trim()) return `<h3>${t('fx_try')}</h3><div class="chips fxt">${['fz_repas', 'fz_chomage', 'fz_arret', 'r_acier', 'marche', 'pg_commerce'].map((k) => `<button type="button" data-a="findq" data-v="${t(k)}">${t(k)}</button>`).join('')}</div>`;
  if (!l.length) return `<p>${t('fx_none')}</p><div class="goods">${Object.entries(CATS).map(([c, i]) => `<button type="button" class="good" data-a="shelf" data-v="${c}">${ic(i)}<span><b>${t(`cx_${c}`)}</b></span></button>`).join('')}</div>`;
  return `<p class="hintt" role="status">${t(l.length > 1 ? 'fx_n' : 'fx_n1', { n: l.length })}</p><ul class="rows found">${l.map((e) => `<li><button type="button" data-a="${e.go[0]}" data-v="${e.go[1]}">${iconFor(e)}<span><b>${t(e.name)}</b><small>${t(`fe_${KIND[e.kind] || e.kind}`)} · ${subOf(S, e)}</small></span>${ic('chevron')}</button></li>`).join('')}</ul>`;
}
const HELPS = ['help', 'fix'];
export const findPanel = (S, ui) => ({ title: t(ui.panel?.help ? 'hp_find' : 'fx_t'), icon: 'loupe', body: `<div class="fxb"><input id="findq" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${t('fx_ph')}" aria-label="${t('fx_t')}" value="${String(ui.q || '').replace(/[&<>"]/g, '')}"><button type="button" class="btn soft small" data-a="findq" data-v="">${t('fx_clear')}</button></div><p class="hintt">${t('fx_d')}</p><div id="found">${foundList(S, ui.q || '', !!ui.panel?.help)}</div>` });
