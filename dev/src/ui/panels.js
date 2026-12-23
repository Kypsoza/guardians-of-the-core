// Contenu des fiches, en HTML. Aucune décision de jeu ici : on lit l'état et on propose des actions (data-a).
import { BUILDINGS, CATS, RES, RES_KEYS, STAGES, TECHS, BRANCHES, MODES, MONEY, NEEDS, AIR, PEOPLE, SERVICES, SERVICE_KEYS, VERSION, JOBS, LEVEL, MAX_LEVEL, SCIENTISTS, LANDS, LAND_KEYS, PROGRAMS, PROGRAMS_FROM, lookOf, EVENTS } from '../core/data.js';
import { VIEW, REST, SHAPES } from './worldmap.js';
import { zoneContent, ZONES, zoneOpen } from '../core/world.js';
import * as E from '../core/economy.js';
import * as C from '../core/commands.js';
import { t, num, short, signed, getLang } from '../core/i18n.js';
import { alerts, serviceFix, makerOf, hasLand, bottleneck } from '../core/goals.js';
import { ic } from './icons.js';
import { TRIALS } from '../core/trials.js';
import { PROJECTS } from '../core/chapters.js';
import * as A from './after.js';

export const fmtTime = (s) => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} ${t('h')} ${String(m % 60).padStart(2, '0')}`; };
export const btn = (a, label, o = {}) => `<button type="button" class="btn ${o.cls || ''}" data-a="${a}" ${o.v != null ? `data-v="${o.v}"` : ''} ${o.w != null ? `data-w="${o.w}"` : ''} ${o.off ? 'aria-disabled="true"' : ''}>${o.icon ? ic(o.icon) : ''}<span>${label}</span></button>`;
export const sw = (a, on, label, sub = '', v = '') => `<button type="button" class="switch" role="switch" aria-checked="${on}" data-a="${a}" data-v="${v}"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span><i></i></button>`;
export const bar = (x, cls = '') => `<span class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, x * 100)).toFixed(0)}%"></i></span>`;
/** Débit lisible, même très lent : par minute, ou par heure sous un dixième. */
export const flowOf = (n) => (n > 0.004 && n < 0.1 ? `${num(n * 60, 1)} ${t('perh')}` : `${num(n, 1)} ${t('permin')}`);
const rootOf = (S) => (S.land ? S.root : S); // partie de Cadarache, même vue depuis un pays
const tone = (n) => (n < -0.05 ? 'neg' : n > 0.05 ? 'pos' : '');
const price = (S, d) => `<span class="price"><span class="${S.credits < d.cost ? 'neg' : ''}">${ic('credits')}${num(d.cost)}</span>${Object.entries(d.mats || {}).map(([r, q]) => `<span class="${S.stock[r] < q ? 'neg' : ''}">${ic(r)}${S.stock[r] < q ? `${num(Math.floor(S.stock[r]))} / ${q}` : q}</span>`).join('')}</span>`;
const jobText = (jobs) => Object.entries(jobs).filter(([, n]) => n).map(([k, n]) => `<span>${ic(k)}${num(n, 1)}</span>`).join('');
const flowText = (d) => `${Object.entries(d.in || {}).map(([r, q]) => `<span>${ic(r)}${q}</span>`).join('')}${d.in ? `<em>${ic('chevron')}</em>` : ''}${Object.entries({ ...d.out, ...d.serv }).map(([r, q]) => `<span>${d.serv ? '+' : ''}${ic(r)}${q}</span>`).join('')}`;
const useText = (d) => (d.use ? `<span class="uses">${t('uses')} ${Object.entries(d.use).map(([k, q]) => `${ic(k)}${q}`).join(' ')}</span>` : '');
export const failText = (e) => (e.error === 'credits' ? t('e_credits', { n: num(e.lack) }) : e.error === 'matiere' ? t('e_matiere', { n: num(e.lack), x: t(`r_${e.res}`).toLowerCase() }) : e.error === 'recherche' ? t('e_recherche', { x: t(e.tech) }) : e.error === 'promotion' ? t(`w_${e.why}`) : e.error === 'points' ? t('e_points', { n: num(e.lack) }) : t(`e_${e.error}`));
export const whyText = (w) => (w.startsWith('terrain:') ? t('p_terrain', { x: t(`z_${w.slice(8)}`) }) : t(`p_${w}`));
const fixBtn = (S, f, cls = 'soft') => { if (f.roads) return btn('roads', t('road_t'), { v: f.roads, cls, icon: 'route' }); if (f.build) return btn('build', t('x_build', { x: t(f.build) }), { v: f.build, cls, icon: 'build' }); if (f.zone) return btn('zones', t('zones'), { v: f.zone, cls, icon: 'map' }); if (f.idle) return btn('select', t('x_idle', { x: t(C.find(S, f.idle)?.type || 'x_open') }), { v: f.idle, cls }); return btn('open', t('x_open'), { v: f.open, cls }); };
export const alertText = (a) => t(a.soon ? `a_${a.id}_soon` : `a_${a.id}`, { n: num(a.n), m: num(a.min || 0) }) + (SERVICES[a.id] && a.min ? ` ${t('relief_s', { n: num(a.min) })}` : '');
export const iconOf = (b) => { const d = E.def(b); if (b.type === 'residence') return ['home', 'home2', 'home3', 'home4'][(b.act || 1) - 1]; if (d.monument) return d.monument; if (d.out) return Object.keys(d.out)[0]; if (d.serv) return Object.keys(d.serv)[0]; return { mairie: 'hall', marche: 'shop', parc: 'tree', labo: 'pr', institut: 'pr', entrepot: 'stock', clinique: 'sante', ecole: 'savoirs' }[b.type]; };
export const ALERT_ICON = { repas: 'repas', route: 'route', commerce: 'pop', eau: 'eau', courant: 'courant', dechets: 'dechets', entretien: 'entretien', air: 'air', jobs_o: 'o', jobs_t: 't', jobs_i: 'i', jobs_s: 's', sante: 'sante', savoirs: 'savoirs', vetements: 'vetements', electronique: 'electronique', solde: 'credits', stock: 'stock' };
/** Tableaux des bulles du haut : ressources, services, vitesse du temps. */
const fine = (n) => (Math.abs(n) < 0.1 ? 2 : Math.abs(n) < 10 ? 1 : 0); const amount = (n) => num(n, fine(n));
/** Ressources que la ville a déjà vues passer. */
export const knownRes = (S, extra = '') => RES_KEYS.filter((r) => S.stock[r] >= 1 || S.flow.r[r].made > 0 || S.flow.r[r].demand > 0.05 || r === extra);
export const resTable = (S, list, lack) => `<table class="tb"><thead><tr><th>${t('h_res')}</th><th>${t('h_stock')}</th><th>${t('h_made')}</th><th>${t('h_used')}</th><th>${t('h_min')}</th></tr></thead><tbody>${list.map((r) => { const f = S.flow.r[r]; const d = f.made - f.used; const full = Math.abs(d) < 0.05 && S.buildings.some((b) => E.def(b).out?.[r] && S.flow.b.get(b.id)?.causes[0]?.k === 'demande'); const low = lack(r); return `<tr class="${low ? 'need' : ''}" data-a="res" data-v="${r}" tabindex="0"><td>${ic(r)}<span><b>${t(`r_${r}`)}</b>${low || full ? `<small>${t(low ? 'st_lack' : 'st_full')}</small>` : ''}</span></td><td><b>${short(S.stock[r])}</b></td><td>${amount(f.made)}</td><td>${amount(f.used)}</td><td class="${tone(d)}"><b>${signed(d, fine(d))}</b></td></tr>`; }).join('')}</tbody></table>`;
export const servTable = (load) => `<div class="sv">${load.map((o) => { const left = o.v.cap - o.v.need; return `<button type="button" data-a="open" data-v="services">${ic(o.k)}<span><b>${t(`v_${o.k}`)}</b><em class="${o.cls}"><u style="width:${Math.min(100, o.x * 100).toFixed(0)}%"></u></em></span><span class="n"><b>${num(o.v.need)} / ${num(o.v.cap)}</b><small class="${o.cls === 'neg' ? 'neg' : ''}">${left < -0.05 ? t('sv_lack', { n: num(Math.ceil(-left)) }) : t('sv_left', { n: num(left) })}</small></span></button>`; }).join('')}</div>`;
export const clockMenu = (S) => `<div class="ck">${[[0, 'pause', t('pause')], [1, 'play', '×1'], [3, 'fast', '×3']].map(([v, i, n]) => `<button type="button" data-a="speed" data-v="${v}" aria-pressed="${S.speed === v}">${ic(i)}<span>${n}</span></button>`).join('')}<button type="button" data-a="skip">${ic('skip')}<span>${t('skip_s')}</span></button></div>`;
export const alertRows = (S) => alerts(S).map((a) => `<div class="alert ${a.big ? 'big' : ''}">${ic('alert')}<p>${alertText(a)}</p>${fixBtn(S, a.fix, 'soft small')}</div>`).join('');

export function buildPanel(S, ui, thumb) {
  const own = (k) => BUILDINGS[k].cat === ui.cat && !BUILDINGS[k].fixed && (!BUILDINGS[k].land || BUILDINGS[k].land === S.land); const all = Object.keys(BUILDINGS).filter((k) => own(k) && !(BUILDINGS[k].unique && S.buildings.some((b) => b.type === k))); const list = all.filter((k) => C.available(S, k)); const later = all.filter((k) => !C.available(S, k));
  const more = Array.from({ length: ZONES }, (_, z) => z).some((z) => zoneOpen(S, z)); const cats = S.land ? ['pays', ...CATS.filter((c) => c !== 'monuments')] : CATS;
  return { title: t('build'), tabs: cats.map((c) => ['cat', c, t(`cat_${c}`)]), tab: ui.cat, body: `<div class="tools"><button type="button" class="card" data-a="roads">${ic('route')}<span><b>${t('roads')}</b><small>${t('free')}</small></span></button>${more ? `<button type="button" class="card" data-a="zones">${ic('map')}<span><b>${t('zones')}</b><small>${ic('credits')}${num(C.nextZonePrice(S))}</small></span></button>` : ''}</div><div class="cards">${list.map((k) => { const d = BUILDINGS[k]; const f = ui.fore?.[k]; const none = d.terrain && !hasLand(S, d.terrain); return `<button type="button" class="card ${ui.hint === k ? 'hint' : ''}" data-a="${none ? 'zones' : 'build'}" data-v="${none ? d.terrain : k}"><img alt="" src="${thumb(k)}" width="96" height="84"><span class="ct"><b>${ic(iconOf({ type: k, act: 1, lvl: 1 }))}${t(k)}</b><small>${none ? t('zone_need', { x: t(`z_${d.terrain}`) }) : t(`d_${k}`)}</small><span class="meta">${d.perk ? `<span class="pk">${A.perkText(d.perk)}</span>` : ''}${flowText(d)}${jobText(d.jobs)}${useText(d)}${d.poll > 0 ? `<span>${ic('air')}${t('pollutes')}</span>` : ''}${f != null ? `<span class="${tone(f)}">${ic('credits')}${signed(f)}${t('permin')}</span>` : ''}</span>${price(S, d)}</span></button>`; }).join('')}</div>${later.length ? `<h3>${t('soon')}</h3><ul class="rows soon">${later.map((k) => `<li>${ic(iconOf({ type: k, act: 1, lvl: 1 }))}<span>${t(k)}</span><small>${A.laterText(S, k)}</small></li>`).join('')}</ul>` : ''}` };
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

/** Amélioration : ce qu'elle apporte, ce qu'elle demande, et le remède s'il manque quelque chose. */
function grow(S, b, ui, id, gain, word = 'upgrade') {
  const can = C.canUpgrade(S, b); if (can.error === 'max' || can.error === 'type') return { html: C.levelOf(b) >= MAX_LEVEL ? `<div class="lvl">${pips(b)}<small>${t('e_max')}</small></div>` : '', acts: [] };
  const mats = Object.entries(C.upgradeMats(b)); const next = C.levelOf(b) + 1; const look = [3, 6, 10].find((n) => n >= next); const p = ui.upg;
  let html = `<div class="lvl">${pips(b)}<small>${look === next ? t('look_next', { n: next }) : [gain, p ? t('f_net', { a: signed(S.flow.net), b: signed(p.after) }) : ''].filter(Boolean).join(' · ')}</small></div>`;
  if (mats.length) html += `<p class="meta mats"><span>${t('needs_mats')}</span>${mats.map(([r, q]) => `<button type="button" class="${S.stock[r] < q ? 'neg' : ''}" data-a="res" data-v="${r}">${ic(r)}${num(Math.min(q, Math.floor(S.stock[r])))} / ${q}</button>`).join('')}</p>`;
  const miss = mats.filter(([r, q]) => S.stock[r] < q); const held = miss.length && miss.every(([r, q]) => (S.aside?.[r] || 0) >= q); const acts = [];
  if (can.error === 'recherche') html += `<p class="lack">${failText(can)}</p>`; if (held) html += `<p class="hintt">${t('aside_on', { x: miss.map(([r]) => t(`r_${r}`).toLowerCase()).join(', ') })}. ${t('aside_ok')}.</p>`;
  if (can.error === 'recherche') acts.push(btn('tab', t('research'), { v: 'research', cls: 'main', icon: 'research' })); else if (miss.length && !held) acts.push(btn('aside', t('aside'), { v: id, cls: 'main', icon: 'stock' }));
  acts.push(btn('upgrade', `${t(word)} · ${num(C.upgradePrice(b))}`, { v: id, cls: can.error ? 'soft' : 'main', icon: 'up', off: !!can.error })); return { html, acts };
}
const pips = (b) => `<span class="pips l${lookOf(C.levelOf(b))}" aria-hidden="true">${Array.from({ length: MAX_LEVEL }, (_, i) => `<i class="${i < C.levelOf(b) ? 'on' : ''}"></i>`).join('')}</span>`;

export function buildingPanel(S, id, ui) {
  const b = C.find(S, id); if (!b) return null; const d = E.def(b); const f = S.flow.b.get(id); const F = S.flow; let h = ''; const acts = [];
  if (b.far) { h += causeRows(S, b, f); acts.push(btn('roads', t('road_go'), { v: id, cls: 'main', icon: 'route' })); }
  else if (d.homes) {
    const people = E.homesOf(b) * S.occ; const cls = (b.act || 1) - 1; const air = E.airAt(E.airOf(S), b); const k = JOBS[cls];
    h += `<div class="facts">${fact(t('pop'), `${num(people)} / ${E.homesOf(b)}`)}${fact(t(`jobs_${k}`), num(people / 2, 1))}${fact(t('income'), `${signed(people * PEOPLE.income[cls] * (1 - air * AIR.loss) || 0, 1)}`, t('permin'))}</div>${needs(S, air, cls)}${air > AIR.bad ? `<div class="why warn"><p>${t('air_home', { n: num(air * AIR.loss * 100) })}</p>${fixBtn(S, { build: 'parc' }, 'soft small')}</div>` : ''}`;
    if (b.type === 'residence') {
      const why = E.promotionBlock(S, b, F); const cure = { sante: { build: 'clinique' }, savoirs: { build: 'ecole' }, commerce: { build: 'marche' }, eau: serviceFix(S, 'eau'), courant: serviceFix(S, 'courant') }[why] || (RES[why] ? bottleneck(S, why) : null); h += `<div class="why ${why === 'max' ? 'good' : ''}"><p>${b.act < b.lvl ? t('w_act') : t(`w_${why || 'pret'}`)}</p>${cure && C.available(S, cure.build || 'mairie') ? fixBtn(S, cure, 'soft small') : ''}</div>`;
      if (b.lvl < JOBS.length) { const can = !E.promotionBlock(S, { ...b, lock: false }, F, true); const p = ui.promo; const to = JOBS[b.lvl]; const half = (i) => num(E.def(b).homes[i] * LEVEL.homes(b.ext || 1) * PEOPLE.work); h += `<p class="fore">${t('f_promo', { a: half(b.lvl - 1), x: t(`jobs_${JOBS[b.lvl - 1]}`).toLowerCase(), b: half(b.lvl), y: t(`jobs_${to}`).toLowerCase() })}${p ? ` · ${t('f_net', { a: signed(F.net), b: signed(p.after) })}` : ''}</p>`; acts.push(btn('promote', t(`promote_${to}`), { v: id, cls: 'main', off: !can, icon: to }), btn('lock', t(b.lock ? 'unlock' : 'lock'), { v: id, cls: 'soft', icon: 'lock' })); }
      const g = grow(S, b, ui, id, `${t('f_homes', { a: E.homesOf(b), b: E.homesOf({ ...b, ext: (b.ext || 1) + 1 }) })}`, 'enlarge'); h = h.replace('<div class="needs">', `<div class="box up">${g.html}<div class="acts">${g.acts.join('')}</div></div><div class="needs">`);
    }
  } else {
    const jobs = f?.jobs || E.jobsOf(S, b); const k = Object.keys(jobs)[0]; const r = Object.keys(d.out || {})[0]; const cost = f ? f.cost : 0;
    if (d.monument) h += A.extras(S, b, ui);
    if (r) h += `<div class="lead"><span class="big ${f && f.x < 0.98 && f.causes[0]?.k !== 'demande' ? 'neg' : 'pos'}">${ic(r)}${flowOf(f?.rate || 0)}</span><span>${t('capacity', { n: flowOf(E.capOf(S, b)) })}</span></div>${bar(f?.x || 0, f && f.causes[0] && f.causes[0].k !== 'demande' ? 'warn' : '')}`;
    h += '<div class="facts">'; if (r) h += fact(t('demand'), RES[r].part ? num(Math.min(F.r[r].want, 999)) : num(F.r[r].want, 1), t('permin')); else if (d.service) h += fact(t('serves'), num(f?.rate || 0), t('pop').toLowerCase()); else if (d.serv) h += fact(t('v_gives'), `${num(f?.rate || 0)} / ${num(E.servOf(S, b).q)}`) + fact(t('v_load'), `${num(F.serv[E.servOf(S, b).k].need)} / ${num(F.serv[E.servOf(S, b).k].cap)}`); else if (d.pr) h += fact(t('research'), signed(f?.rate || 0, 1), t('permin')); else if (d.store) h += fact(t('places'), num(d.store * LEVEL.out(b.lvl)));
    if (k) h += fact(t(`jobs_${k}`), `${num(f?.staff[k] || 0, 1)} / ${num(jobs[k], 1)}`); if (r) h += fact(t('stock'), num(S.stock[r])); h += `${fact(t('cost'), `−${num(cost)}`, t('permin'))}</div>`;
    const g = grow(S, b, ui, id, ui.upg?.b && r ? t('f_out', { n: num(ui.upg.b.rate, 1) }) : ''); if (g.html) h += `<div class="box up">${g.html}${g.acts.length ? `<div class="acts">${g.acts.join('')}</div>` : ''}</div>`;
    if (d.use) h += `<p class="meta"><span>${t('uses')}</span>${Object.keys(d.use).map((x) => `<span>${ic(x)}${num(E.useOf(S, b, x) * (f?.x || 0), 1)} / ${num(E.useOf(S, b, x), 1)}</span>`).join('')}</p>`;
    if (d.use?.entretien) { const hp = b.hp ?? 1; h += `<div class="needs"><div><span>${t('state')}</span>${bar(hp, hp < 0.5 ? 'warn' : '')}<b>${num(hp * 100)} %</b></div></div>`; } if (d.poll) h += `<p class="hintt">${t(d.poll > 0 ? 'poll_d' : 'park_d')}</p>`;
    h += causeRows(S, b, f); if (!d.monument) h += A.extras(S, b, ui); if (r) h += `<div class="chain">${chain(S, r)}</div>`;
    if (!d.monument) acts.push(E.running(b) ? btn('pause', t('pauseb'), { v: id, cls: 'soft', icon: 'pause' }) : btn('pause', t('resume'), { v: id, cls: 'main', icon: 'play' }));
  }
  if (!d.fixed) acts.push(btn('move', t('move'), { v: id, cls: 'soft', icon: 'move' }), btn('demolish', ui.sure === `d${id}` ? t('demolish2', { n: num(C.scrapOf(b)) }) : t('demolish'), { v: id, cls: 'danger', icon: 'trash' }));
  return { title: t(b.type), icon: iconOf(b), sub: d.fixed ? (S.land ? t(S.land) : 'Cadarache') : d.poll < 0 || d.monument ? '' : t('level10', { n: C.levelOf(b) }), body: `${h}<div class="acts">${acts.join('')}</div>` };
}
const needs = (S, air = null, cls = JOBS.length - S.flow.hab.slice().reverse().findIndex((n) => n > 0) - 1) => `<div class="needs"><h3>${t('needs')}</h3>${['repas', 'eau', 'commerce', ...(cls > 0 ? ['courant'] : []), ...(cls > 1 ? ['vetements', 'sante'] : []), ...(cls > 2 ? ['electronique', 'savoirs'] : []), 'dechets'].map((n) => `<div><span>${t(`n_${n}`)}</span>${bar(S.sat[n], S.sat[n] < NEEDS.ok ? 'warn' : '')}<b>${num(S.sat[n] * 100)} %</b></div>`).join('')}${cls > 0 ? `<div><span>${t('n_mobilier')}</span>${bar(S.flow.cov.mobilier, 'soft')}<b>${num(S.flow.cov.mobilier * 100)} %</b></div>` : ''}${air != null ? `<div><span>${t('n_air')}</span>${bar(1 - air, air > AIR.bad ? 'warn' : '')}<b>${num((1 - air) * 100)} %</b></div>` : ''}</div>`;

/** Chaîne illustrée d'une ressource, du gisement à l'usage, avec l'écart de chaque maillon. */
function chain(S, r, depth = 0) {
  const maker = makerOf(S, r); const n = RES[r].part && !S.land ? Number(!!S.partners[BUILDINGS[maker].partner]) : S.buildings.filter((b) => b.type === maker).length; const f = S.flow.r[r]; const bal = f.made - f.used;
  const up = Object.keys(BUILDINGS[maker].in || {}).map((i) => chain(S, i, depth + 1)).join('');
  return `${up}<button type="button" class="link ${n ? '' : 'miss'}" data-a="res" data-v="${r}">${ic(r)}<b>${t(`r_${r}`)}</b><small class="${tone(bal)}">${n ? signed(bal, fine(bal)) : `0 ${t(maker).toLowerCase()}`}</small></button>${depth ? `<em>${ic('chevron')}</em>` : ''}`;
}

export function resourcePanel(S, r) {
  const f = S.flow.r[r]; const bal = f.made - f.used; const maker = makerOf(S, r); const part = RES[r].part && !S.land; const land = BUILDINGS[maker].partner;
  const users = [...S.buildings.concat(E.partnersOf(S)).reduce((m, b) => { const q = E.def(b).in?.[r]; const x = S.flow.b.get(b.id); if (q && x) { const u = (q / Object.values(E.def(b).out)[0]) * x.rate; m.set(b.type, (m.get(b.type) || 0) + u); } return m; }, new Map())].map(([k, q]) => [BUILDINGS[k].partner ? t(BUILDINGS[k].partner) : t(k), q]).concat(Object.entries(f.use).map(([k, q]) => [t(`u_${k}`), q])).filter(([, q]) => q > 0.05);
  return { title: t(`r_${r}`), icon: r, body: `<div class="facts four">${fact(t('h_made'), amount(f.made), t('permin'))}${fact(t('h_used'), amount(f.used), t('permin'))}${fact(t('h_bal'), `<span class="${tone(bal)}">${signed(bal, fine(bal))}</span>`, t('permin'))}${fact(t('h_stock'), num(S.stock[r]))}</div>
    <h3>${t('chain')}</h3><div class="chain">${chain(S, r)}</div><h3>${t('usedby')}</h3>${users.length ? `<ul class="rows">${users.map(([k, q]) => `<li><span>${k}</span><b>${num(q, 1)} ${t('permin')}</b></li>`).join('')}</ul>` : `<p class="hintt">${t('nothing')}</p>`}
    ${part ? `<div class="acts">${btn('pays', t('page_pays'), { v: land, cls: 'main', icon: land })}</div>` : `${S.aside?.[r] ? `<div class="why"><p>${t('aside_on', { x: num(S.aside[r]) })}</p>${btn('unaside', t('cancel'), { v: r, cls: 'soft small' })}</div>` : ''}<div class="stepper"><span>${t('reserve')}</span><button type="button" class="btn soft" data-a="reserve" data-v="${r}" data-w="-5" aria-label="−5">−</button><b>${S.reserve[r]}</b><button type="button" class="btn soft" data-a="reserve" data-v="${r}" data-w="5" aria-label="+5">+</button></div>
    ${sw('autosell', !!S.autosell[r], t('autosell'), t('autosell_d', { n: RES[r].sale }), r)}
    <p class="fore">${t('price')} : ${num(E.priceOf(S, r), 1)}</p><div class="acts">${btn('sell', `${t('sell', { n: 10 })} · +${num(E.priceOf(S, r) * Math.min(10, Math.max(1, Math.floor(S.stock[r]))))}`, { v: r, cls: 'soft', off: S.stock[r] < 1 })}${btn('buy', `${t('buy', { n: 10 })} · −${num(E.buyPrice(S, r) * 10)}`, { v: r, cls: 'soft', off: S.credits < E.buyPrice(S, r) })}${C.available(S, maker) ? btn('build', t('x_build', { x: t(maker) }), { v: maker, cls: 'main', icon: 'build' }) : ''}</div>`}` };
}

const spark = (S) => { const h = S.hist; if (h.length < 3) return ''; const v = h.map((x) => x[2]); const lo = Math.min(0, ...v); const hi = Math.max(1, ...v); const X = (i) => (i / (h.length - 1)) * 300; const Y = (n) => 66 - ((n - lo) / (hi - lo)) * 60; const y0 = Y(0); return `<h3>${t('trend')}</h3><svg class="spark" viewBox="0 0 300 72" preserveAspectRatio="none" role="img" aria-label="${t('trend')} : ${signed(v[0])} / ${signed(v[v.length - 1])}"><path class="area" d="M0 ${y0}${v.map((n, i) => `L${X(i).toFixed(1)} ${Y(n).toFixed(1)}`).join('')}L300 ${y0}z"/><path class="zero" d="M0 ${y0}H300"/><path class="line" d="${v.map((n, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(n).toFixed(1)}`).join('')}"/></svg><p class="axis"><span>${signed(v[0])}</span><span>${signed(v[v.length - 1])}</span></p>`; };
const PAGES = {
  bilan(S) {
    const m = S.flow.money; const row = (k, v) => (Math.abs(v) >= 0.5 || k === 'm_homes' || k === 'm_charges' ? `<li><span>${t(k)}</span><b class="${tone(v)}">${signed(v)}</b></li>` : '');
    const top = [...S.flow.b].filter(([, f]) => f.cost > 0.5).sort((a, b) => b[1].cost - a[1].cost).slice(0, 4); const left = C.advanceLeft(S); const ready = C.redressReady(S);
    return `${alertRows(S) || `<div class="why good"><p>${t('a_none')}</p></div>`}<ul class="rows">${row('m_homes', m.homes)}${row('m_sales', m.sales)}${row('m_charges', -m.charges)}${row('m_repay', -m.repay)}<li class="sum"><span>${t('m_net')}</span><b class="${tone(S.flow.net)}">${signed(S.flow.net)}</b></li></ul>
      ${top.length ? `<h3>${t('top_costs')}</h3><ul class="rows tap">${top.map(([id, f]) => `<li><button type="button" data-a="select" data-v="${id}"><span>${t(C.find(S, id)?.type)}</span><b>−${num(f.cost)}</b>${ic('chevron')}</button></li>`).join('')}</ul>` : ''}${spark(S)}
      ${S.land ? `<p class="hintt">${t('land_share')}</p>` : `<div class="box"><b>${t('redress')}</b><p>${S.redress ? t('redress_on', { n: num(S.redress) }) : ready ? t('redress_d', { n: MODES[S.mode].redress }) : t('redress_no')}</p>${ready ? btn('redress', t('start'), { cls: 'main' }) : ''}</div>
      <div class="box"><b>${t('advance')}</b><p>${t('advance_d', { n: num(S.advance) })}</p>${btn('advance', t('take', { n: num(Math.min(MONEY.advanceStep, left)) }), { cls: 'soft', off: left < 1 })}</div>`}`;
  },
  stocks(S) {
    const cap = E.storeCap(S); const all = E.stockTotal(S);
    return `<div class="storage"><span>${t('storage', { a: num(all), b: num(cap) })}</span>${bar(all / cap, all / cap > 0.95 ? 'warn' : '')}</div><table class="grid"><thead><tr><th>${t('h_res')}</th><th>${t('h_stock')}</th><th>${t('h_made')}</th><th>${t('h_used')}</th><th>${t('h_min')}</th></tr></thead><tbody>${knownRes(S).map((r) => { const f = S.flow.r[r]; const b = f.made - f.used; return `<tr data-a="res" data-v="${r}" tabindex="0"><td>${ic(r)}<b>${t(`r_${r}`)}</b></td><td>${num(S.stock[r])}</td><td>${amount(f.made)}</td><td>${amount(f.used)}</td><td class="${tone(b)}">${signed(b, fine(b))}</td></tr>`; }).join('')}</tbody></table>`;
  },
  habitants(S) {
    const F = S.flow; const homes = S.buildings.filter((b) => b.type === 'residence');
    return `<div class="facts two">${JOBS.filter((k, i) => i < 2 || F.hab[i] > 0 || F.jobs[k].need > 0).map((k) => { const lack = F.jobs[k].need > F.jobs[k].have + 0.05; return `<div class="fact job ${lack ? 'warn' : ''}">${ic(k)}<small>${t(`jobs_${k}`)}</small><b>${num(F.jobs[k].have)}</b><em>${t('jobs_line', { a: num(F.jobs[k].have), b: num(F.jobs[k].need) })}</em></div>`; }).join('')}</div>${needs(S)}
      <h3>${t('priority')}</h3><div class="seg">${['equilibre', 'chantier', 'industrie'].map((p) => `<button type="button" data-a="priority" data-v="${p}" aria-pressed="${S.priority === p}">${t(`pr_${p}`)}</button>`).join('')}</div><p class="hintt">${t('priority_d')}</p>
      <h3>${t('homes')}</h3><ul class="rows homes">${homes.sort((a, b) => b.act - a.act || C.levelOf(b) - C.levelOf(a)).map((b) => `<li><button type="button" data-a="select" data-v="${b.id}">${ic(JOBS[b.act - 1])}<span>${t(`home_${JOBS[b.act - 1]}`)}<small>${E.homesOf(b)} ${t('pop').toLowerCase()} · ${t('level', { n: C.levelOf(b) }).toLowerCase()}</small></span></button>${b.lvl < JOBS.length ? btn('lock', t(b.lock ? 'unlock' : 'lock'), { v: b.id, cls: `small ${b.lock ? 'main' : 'soft'}`, icon: 'lock' }) : ''}</li>`).join('')}</ul>`;
  },
  commandes(S) { return `<p class="hintt">${t('orders_d')}</p>${S.orders.length ? S.orders.map((o) => `<div class="order">${ic(o.res)}<div><b>${num(o.qty)} ${t(`r_${o.res}`).toLowerCase()}</b><span>${ic('credits')}${num(o.credits)}</span>${o.on || o.got ? `${bar(o.got / o.qty)}<small>${t('delivered', { a: num(Math.floor(o.got)), b: num(o.qty) })}</small>` : ''}</div>${btn('order', t(o.on ? 'stop' : 'accept'), { v: o.id, cls: o.on ? 'soft' : 'main' })}</div>`).join('') : `<p>${t('orders_none')}</p>`}`; },
  equipe: (S) => A.crewPage(S),
  defis(S) {
    const list = C.challenges(S).sort((a, b) => b.ready - a.ready || (a.at >= a.all) - (b.at >= b.all)); return `<p class="hintt">${t('defis_d')}</p>${eventCard(S)}${list.map((c) => `<div class="order chal ${c.ready ? 'ready' : ''}">${ic(c.at >= c.all ? 'check' : 'trophy')}<div><b>${t(`c_${c.k}`)}</b>${c.goal == null ? `<small>${t('c_done')}</small>` : `${bar(c.v / c.goal)}<small>${num(Math.min(Math.floor(c.v), c.goal))} / ${num(c.goal)} · ${ic('credits')}${num(c.pay[0])} ${ic('pr')}${c.pay[1]}</small>`}</div>${c.ready ? btn('claim', t('claim'), { v: c.k, cls: 'main' }) : `<em>${c.at} / ${c.all}</em>`}</div>`).join('')}`;
  },
  services(S) {
    const F = S.flow; const tight = S.relief > 0 && S.relief < 1e6;
    return `${tight ? `<div class="why warn"><p>${t('relief', { n: num(Math.ceil(S.relief / 60)) })}</p></div>` : ''}<p class="hintt">${t('serv_d')}</p>${SERVICE_KEYS.map((k) => {
      const v = F.serv[k]; const lack = v.need - v.cap; const makers = S.buildings.filter((b) => E.def(b).serv?.[k]); const f = serviceFix(S, k);
      const users = [...S.buildings.reduce((m, b) => { const x = F.b.get(b.id); if (x && E.def(b).use?.[k]) m.set(b.type, (m.get(b.type) || 0) + E.useOf(S, b, k) * x.x); return m; }, new Map())].map(([b, q]) => [t(b), q]).concat([[t('m_homes'), v.home]]).filter(([, q]) => q > 0.05).sort((a, b) => b[1] - a[1]).slice(0, 4);
      return `<div class="box serv ${lack > 0.05 ? 'short' : ''}"><div class="sline">${ic(k)}<b>${t(`v_${k}`)}</b><em>${num(v.need)} / ${num(v.cap)}</em></div>${bar(v.need / Math.max(1, v.cap), lack > 0.05 ? 'warn' : '')}<p>${lack > 0.05 ? t(`v_${k}_lack`, { n: num(Math.ceil(lack)) }) : t('v_left', { n: num(-lack) })}</p><small>${t('usedby')} : ${users.map(([n, q]) => `${n} ${num(q)}`).join(', ')}</small><div class="acts">${makers.length ? btn('select', `${t('x_open')} : ${t(makers[makers.length - 1].type)}`, { v: makers[makers.length - 1].id, cls: 'soft' }) : ''}${f.idle ? '' : btn('build', t('x_build', { x: t(f.build) }), { v: f.build, cls: lack > 0.05 ? 'main' : 'soft', icon: 'build' })}</div></div>`; }).join('')}`;
  },
};
export const EVENT_ICON = { canicule: 'canicule', froid: 'froid', fete: 'fete', visite: 'visite', mistral: 'mistral', marche: 'marche_haut', route: 'convoi' };
/** Évènement annoncé ou en cours : son nom, son délai, ce qu'il demande. */
export function eventText(S) { const e = S.event; if (!e) return null; const on = S.time >= e.at; const n = Math.max(1, Math.ceil(((on ? e.end : e.at) - S.time) / 60)); return { on, need: EVENTS[e.id].need, icon: EVENT_ICON[e.id], title: t(on ? 'ev_now' : 'ev_soon', { x: t(`ev_${e.id}`), n }), text: t(`ev_${e.id}_d`, { x: e.res ? t(`r_${e.res}`).toLowerCase() : '' }) }; }
const eventCard = (S) => { const e = eventText(S); return e ? `<div class="box evt">${ic(e.icon)}<div><b>${e.title}</b><p>${e.text}</p></div></div>` : ''; };
export const managePanel = (S, ui) => { const pages = ['bilan', 'stocks', 'services', 'habitants', ...(S.land ? [] : ['equipe', 'commandes', 'defis'])]; const page = pages.includes(ui.page) ? ui.page : 'bilan'; return { title: t('manage'), sub: S.land ? t(S.land) : '', tabs: pages.map((k) => ['page', k, t(k)]), tab: page, body: PAGES[page](S, ui) }; };

// --- Paramètres --------------------------------------------------------------------------------------------------
const seg = (a, list, cur) => `<div class="seg">${list.map(([v, n]) => `<button type="button" data-a="${a}" data-v="${v}" aria-pressed="${cur === v}">${n}</button>`).join('')}</div>`;
const slider = (k, v, label) => `<label class="range"><span><b>${label}</b><output>${v ? `${v} %` : t('off')}</output></span><input type="range" data-p="${k}" min="0" max="100" step="10" value="${v}" style="--v:${v}%"></label>`;
const SETS = {
  reglages(S, ui) {
    const p = ui.prefs; const q = ui.quality; const u = ui.update;
    return `<h3>${t('sound')}</h3>${slider('mus', p.mus, t('music'))}${slider('sfx', p.sfx, t('sfx'))}${ui.can.vib ? sw('pref', p.vib, t('vib'), '', 'vib') : ''}
      <h3>${t('lands_t')}</h3>${sw('pref', p.still, t('still'), t(p.still ? 'still_on' : 'still_off'), 'still')}<h3>${t('image')}</h3>${seg('quality', ['auto', 'belle', 'fluide'].map((k) => [k, t(`q_${k}`)]), p.quality)}<p class="hintt">${t(`q_${p.quality}_d`)}</p>${sw('pref', p.saver, t('saver'), t('saver_d'), 'saver')}${sw('pref', p.calm, t('calm'), t('calm_d'), 'calm')}${sw('pref', p.decor, t('decor'), t('decor_d'), 'decor')}${sw('pref', p.scenes, t('scenes'), t('scenes_d'), 'scenes')}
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
  test: (S, ui) => A.testPage(S, ui),
  partie(S, ui) {
    const main = S.slot === 'campagne';
    return `${main ? '' : btn('campaign', t('back_campaign'), { cls: 'main wide', icon: 'back' })}<label class="tname"><b>${t('town')}</b><input type="text" maxlength="24" data-name value="${String(S.name || 'Cadarache').replace(/[&<>"]/g, '')}"></label><h3>${t('mode')}</h3>${seg('mode', Object.keys(MODES).map((m) => [m, t(m)]), S.mode)}<p class="hintt">${t(`mode_d_${S.mode}`)}</p>
      ${main ? `<h3>${t('help')}</h3>${btn('replay', t('replay'), { cls: 'soft wide' })}` : ''}<h3>${t('trials')}</h3><p class="hintt">${t('trials_d')}</p><div class="trials">${Object.keys(TRIALS).map((k) => `<button type="button" class="card row" data-a="trial" data-v="${k}"><span class="ct"><b>${t(`t_${k}`)}</b><small>${t(`t_${k}_d`)}</small></span>${ic('chevron')}</button>`).join('')}</div>
      <h3>${t('libre')}</h3><p class="hintt">${t('libre_d')}</p>${btn('libre', t('libre'), { cls: 'soft wide', icon: 'build' })}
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
  const lab = rootOf(S).buildings.some((b) => b.type === 'labo'); const L = rootOf(S);
  return { title: t('research'), body: `<div class="lead"><span class="big">${ic('pr')}${num(Math.floor(S.pr))}</span><span>${t('rp_rate', { n: num(L.flow.pr + (S.land ? S.flow.pr : 0), 1) })}</span></div>${lab ? '' : `<div class="why"><p>${t('rp_none')}</p>${btn('build', t('labo'), { v: 'labo', cls: 'soft small', icon: 'build' })}</div>`}${BRANCHES.map((br) => `<h3>${t(`b_${br}`)}</h3>${Object.keys(TECHS).filter((k) => TECHS[k].branch === br).map((k) => { const st = C.techState(S, k); return `<div class="tech ${st}"><div><b>${t(k)}</b><small>${t(`${k}_d`)}</small>${st === 'condition' || st === 'suite' ? `<em>${t('cond', { x: st === 'suite' ? t(TECHS[k].after) : t(`${k}_c`) })}</em>` : ''}</div>${st === 'faite' ? `<span class="ok">${ic('check')}${t('learned')}</span>` : btn('learn', `${TECHS[k].pr}`, { v: k, cls: st === 'prete' ? 'main' : 'soft', off: st !== 'prete', icon: 'pr' })}</div>`; }).join('')}`).join('')}<h3>${t('progs')}</h3>${S.stage < PROGRAMS_FROM ? `<p class="hintt">${t('progs_later')}</p>` : `<p class="hintt">${t('progs_d')}</p>${Object.keys(PROGRAMS).map((k) => { const n = L.prog[k] || 0; const c = C.programCost(L, k); const g = (x) => num(x * PROGRAMS[k] * 100); return `<div class="tech ${S.pr >= c ? 'prete' : 'points'}"><div><b>${t(`g_${k}`, { n: g(n) })}</b><small>${t('prog_next', { n: n + 1, g: g(n + 1) })}</small></div>${btn('program', num(c), { v: k, cls: S.pr >= c ? 'main' : 'soft', off: S.pr < c, icon: 'pr' })}</div>`; }).join('')}`}` };
}
export const matRow = (S, r, q, got, act) => `<li>${ic(r)}<div><b>${t(`r_${r}`)}</b>${bar(got / q)}<small>${t('delivered', { a: num(Math.floor(got + 1e-6)), b: num(q) })} · ${flowOf(S.flow.r[r].made)}</small></div>${act}</li>`;
function stagePage(S) {
  if (S.stage >= STAGES.length) return A.projectsPage(S); const st = E.stageOf(S); const ok = E.serviceReady(S, st);
  const rows = Object.entries(st.need).map(([r, q]) => { const maker = makerOf(S, r); const land = BUILDINGS[maker].partner; const has = S.buildings.some((b) => E.def(b).out?.[r]); const lack = E.stageLeft(S, r) > 0; return matRow(S, r, q, Math.min(q, S.site[r] || 0), !lack ? ic('check') : land ? btn('pays', t(land), { v: land, cls: `${S.partners[land] ? 'soft' : 'main'} small`, icon: land }) : has ? btn('res', t('chain'), { v: r, cls: 'soft small' }) : btn('build', t(maker), { v: maker, cls: 'main small', icon: 'build' })); }).join('');
  return `<div class="stage"><small>${t('stage_n', { n: S.stage + 1 })}</small><h2>${t(`s_${st.id}`)}</h2><ul class="need">${rows}</ul><p class="fore">${t('reward', { a: num(st.credits), b: st.pr })}</p>${st.service ? `<div class="why ${ok ? 'good' : 'warn'}"><p>${t(ok ? `st_${st.service}_ok` : `st_${st.service}`)}${st.cond === 's' && !ok ? ` ${t('st_people', { a: num(Math.floor(S.flow.hab[3])), b: SCIENTISTS })}` : ''}</p>${ok ? ic('check') : st.cond === 's' ? btn('open', t('habitants'), { v: 'habitants', cls: 'soft small', icon: 's' }) : btn('build', t('pompe'), { v: 'pompe', cls: 'soft small', icon: 'build' })}</div>` : ''}${sw('feed', S.feedSite, t('feed'), t('feed_d'))}<p class="fun"><b>${t('fact')}</b>${t(`sf_${st.id}`)}</p></div>`;
}
const landDone = (S, id) => LANDS[id].lines.every((r) => E.awaited(S, r) - S.stock[r] <= 0.01);
/** Carte d'un pays partenaire : ce qu'il fabrique, ce qu'il reçoit, qui le dirige. */
function landCard(S, id, ui) {
  const play = ui.panel?.k === 'world'; // sur la carte du monde, jouer le pays passe avant le reste
  const L = LANDS[id]; const st = C.landState(S, id); const P = S.partners[id]; const goods = L.lines.map((r) => `<span>${ic(r)}${t(`r_${r}`)}</span>`).join(''); const head = (sub, list = '') => `<div class="lhead">${ic(id)}<div><b>${t(id)}</b><small>${sub}</small></div></div>${list}`;
  if (st === 'plus_tard') return `<div class="box land off">${head(t('pays_locked', { n: L.from }), `<p class="meta">${goods}</p>`)}</div>`;
  const ins = [...new Set(L.lines.flatMap((r) => Object.keys(BUILDINGS[`p_${r}`].in)))]; const sends = `<p class="meta"><span>${t('land_send')}</span>${ins.map((r) => `<button type="button" class="${S.stock[r] < 1 && S.flow.r[r].made < 0.1 ? 'neg' : ''}" data-a="res" data-v="${r}">${ic(r)}${t(`r_${r}`)}</button>`).join('')}</p>`;
  if (st === 'pret') return `<div class="box land ${ui.hint === id ? 'hint' : ''}">${head(t('land_makes'), `<p class="meta">${goods}</p>`)}${sends}<div class="acts">${btn('sign', `${t('sign')} · ${num(L.fee)}`, { v: id, cls: 'main', icon: 'check', off: S.credits < L.fee })}</div></div>`;
  if (P.mode === 'dir' && landDone(S, id)) return `<div class="box land ${ui.hint === id ? 'hint' : ''}">${head(t('land_done'), `<p class="meta">${goods}</p>`)}${A.missionLine(S, id)}${play ? `<div class="acts">${btn('take', t('play_land'), { v: id, cls: 'soft', icon: 'play' })}</div>` : ''}</div>`;
  const rows = L.lines.map((r) => { const f = P.mode === 'self' ? null : S.flow.b.get(`p_${r}`); const rate = P.mode === 'self' ? S.lands[id].flow?.r[r].made || 0 : f?.rate || 0; const c = f?.causes.find((x) => x.k === 'intrant'); const left = E.awaited(S, r) - S.stock[r]; return `<li><span>${ic(r)}${t(`r_${r}`)}</span><b>${flowOf(rate)}</b><small class="${c ? 'neg' : ''}">${left <= 0.01 ? t('c_done') : c ? t('land_missing', { x: t(`r_${c.res}`).toLowerCase() }) : rate < 0.004 ? t('land_idle') : P.mode === 'self' || f.x > 0.98 ? '' : ''}</small></li>`; }).join('');
  if (P.mode === 'self') return `<div class="box land self ${ui.hint === id ? 'hint' : ''}">${head(t('self'))}<ul class="lines">${rows}</ul>${sends}${A.missionLine(S, id)}<div class="acts">${btn('visit', t(play ? 'play_land' : 'visit'), { v: id, cls: 'main', icon: play ? 'play' : 'chevron' })}${btn('leave', t('leave_land'), { v: id, cls: 'soft' })}</div></div>`;
  const can = C.canRaiseDirector(S, id); const mats = can.error === 'max' ? [] : Object.entries(C.directorMats(S, id));
  return `<div class="box land ${ui.hint === id ? 'hint' : ''}">${head(P.off ? t('dir_off') : t('dir', { n: P.lvl }))}<ul class="lines">${rows}</ul>${sends}${mats.length ? `<p class="meta mats"><span>${t('needs_mats')}</span>${mats.map(([r, q]) => `<button type="button" class="${S.stock[r] < q ? 'neg' : ''}" data-a="res" data-v="${r}">${ic(r)}${num(Math.min(q, Math.floor(S.stock[r])))} / ${q}</button>`).join('')}</p>` : ''}<div class="acts">${play ? btn('take', t('play_land'), { v: id, cls: 'main', icon: 'play' }) : ''}${can.error === 'max' ? '' : btn('raise', `${t('dir_up')} · ${num(C.directorPrice(S, id))}`, { v: id, cls: can.error || play ? 'soft' : 'main', icon: 'up', off: !!can.error })}${play ? '' : btn('take', t('take_over'), { v: id, cls: 'soft' })}${btn('rest', t(P.off ? 'wake' : 'rest'), { v: id, cls: P.off ? 'main' : 'soft', icon: P.off ? 'play' : 'pause' })}</div></div>`;
}
/** Vue du chantier depuis un territoire : ses pièces, ses particularités, et le retour au directeur. */
function dockPage(S, ui) {
  const L = LANDS[S.land]; const R = S.root;
  return `<div class="stage"><ul class="need">${L.lines.map((r) => { const u = `u_${r}`; const has = S.buildings.some((b) => b.type === u); const f = S.flow.r[r]; const left = Math.max(0, E.awaited(R, r) - R.stock[r]); const all = STAGES.reduce((n, x) => n + (x.need[r] || 0), 0); return `<li>${ic(r)}<div><b>${t(`r_${r}`)}</b>${bar(1 - left / all)}<small>${t('delivered', { a: num(Math.floor(all - left + 1e-6)), b: num(all) })} · ${flowOf(f.made)}</small></div>${has ? btn('select', t('x_open'), { v: S.buildings.find((b) => b.type === u).id, cls: 'soft small' }) : btn('build', t(u), { v: u, cls: 'main small', icon: 'build' })}</li>`; }).join('')}</ul></div><h3>${t('land_trait')}</h3><p>${t(`tr_${S.land}`)}</p><p class="hintt">${t('land_share')}</p><div class="acts">${btn('visit', t('land_back'), { v: '', cls: 'main', icon: 'back' })}${btn('leave', t(ui.sure === 'leave' ? 'leave_ok' : 'leave_land'), { v: S.land, cls: 'soft' })}</div>`;
}
export function sitePanel(S, ui) {
  if (S.land) return { title: t(S.land), icon: S.land, body: dockPage(S, ui) }; const page = ui.site;
  const plan = () => `<ol class="steps">${STAGES.map((s, i) => `<li class="${i < S.stage ? 'done' : i === S.stage ? 'now' : ''}">${i < S.stage ? ic('check') : `<i>${i + 1}</i>`}<span>${t(`s_${s.id}`)}</span></li>`).join('')}</ol>`;
  const order = (k) => { const s = C.landState(S, k); return s === 'pret' ? 0 : s === 'plus_tard' ? 3 : landDone(S, k) && S.partners[k].mode === 'dir' ? 4 : LANDS[k].lines.some((r) => E.stageLeft(S, r) > 0) ? 1 : 2; }; // d'abord ceux qui comptent maintenant
  const lands = () => `<div class="acts">${btn('world', t('world_t'), { cls: 'soft', icon: 'monde' })}</div><p class="hintt">${t(S.stage < LANDS.inde.from ? 'pays_none' : 'pays_d')}</p>${[...LAND_KEYS].sort((a, b) => order(a) - order(b)).map((k) => landCard(S, k, ui)).join('')}`;
  return { title: t('site'), sub: 'ITER', tabs: (S.stage >= STAGES.length ? ['etape', 'sites', 'pays', 'plan'] : ['etape', 'pays', 'plan']).map((k) => ['spage', k, t(k === 'etape' && S.stage >= STAGES.length ? 'page_projets' : `page_${k}`)]), tab: page, body: page === 'sites' ? A.sitesPage(S, ui) : page === 'pays' ? lands() : page === 'plan' ? plan() : stagePage(S) };
}
// Carte du monde. Position des pastilles (centre, unités de la carte) : écartées des pays trop serrés, reliées par un trait.
const PINS = { usa: [90, 165, 90, 165], allemagne: [285, 78, 397, 116], cadarache: [285, 236, 385, 143], russie: [600, 72, 600, 72], chine: [650, 212, 650, 212], japon: [748, 315, 765, 169], coree: [618, 350, 736, 167], inde: [478, 345, 593, 213] };
/** Carte du monde : on touche un territoire pour voir où il en est, puis on le joue. R : partie de Cadarache, here : territoire affiché. */
export function worldPanel(R, ui, here) {
  const cur = ui.world ?? here; const id = cur || 'cadarache'; const state = (k) => (k === 'cadarache' ? 'self' : { plus_tard: 'off', pret: 'new', signe: R.partners[k]?.mode }[C.landState(R, k)]);
  const shapes = Object.entries(SHAPES).map(([k, d]) => `<path class="${state(k)}${k === id ? ' on' : ''}" d="${d}" data-a="wpick" data-v="${k}"/>`).join('');
  const links = Object.entries(PINS).map(([k, [x, y, a, b]]) => (Math.hypot(x - a, y - b) > 60 ? `<path class="link" d="M${x} ${y}L${a} ${b}"/><circle cx="${a}" cy="${b}" r="6"/>` : '')).join('');
  const pins = Object.entries(PINS).map(([k, [x, y]]) => { const st = state(k); return `<button type="button" class="pin ${st}" style="left:${(x / VIEW[0]) * 100}%;top:${(y / VIEW[1]) * 100}%" data-a="wpick" data-v="${k}" aria-pressed="${k === id}" aria-label="${t(k)}"><i>${ic(k === 'cadarache' ? 'france' : k)}${st === 'off' ? `<em>${ic('cadenas')}</em>` : st === 'new' ? `<em>${ic('plus')}</em>` : k === (here || 'cadarache') ? `<em class="me">${ic('play')}</em>` : ''}</i><small>${t(k)}</small></button>`; }).join('');
  const home = () => { const st = STAGES[R.stage]; const pj = !st && PROJECTS[R.project]; const need = st ? Object.values(st.need).reduce((a, b) => a + b, 0) : 1; const got = st ? Object.entries(st.need).reduce((a, [r, q]) => a + Math.min(q, R.site[r] || 0), 0) : 1; return `<div class="box land self"><div class="lhead">${ic('france')}<div><b>${t('cadarache')}</b><small>${st ? `${R.stage + 1} / ${STAGES.length} · ${t(`s_${st.id}`)}` : pj ? t(`x_${pj.id}`) : t('won_t')}</small></div></div>${bar(got / need)}<p class="meta"><span>${ic('pop')}${num(R.flow.pop)}</span><span>${ic('credits')}${signed(R.flow.net)} ${t('permin')}</span></p><div class="acts">${btn('visit', t('play_home'), { v: '', cls: 'main', icon: 'play' })}</div></div>`; };
  const card = id === (here || 'cadarache') ? `<p class="here">${ic('check')}${t('world_here')}</p>` : '';
  return { title: t('world_t'), icon: 'monde', body: `<div class="wmap"><svg viewBox="0 0 ${VIEW.join(' ')}" aria-hidden="true"><path class="rest" d="${REST}"/>${shapes}${links}</svg>${pins}</div><div class="wside">${card}${id === 'cadarache' ? home() : landCard(R, id, ui)}<p class="hintt">${t(ui.prefs?.still ? 'world_still' : 'world_d')}</p></div>` };
}
const LODE = { champ: 'ble', foret: 'bois' };
export function zonePanel(S, z) {
  if (!zoneOpen(S, z)) return null; const has = Object.entries(zoneContent(S.seed, z)).filter(([k, n]) => k !== 'eau' && n >= 4).sort((a, b) => b[1] - a[1]); const cost = C.nextZonePrice(S);
  return { title: t('zone_t'), icon: 'map', body: `<h3>${t('zone_in')}</h3>${has.length ? `<div class="gains">${has.map(([k]) => `<span>${ic(LODE[k] || k)}${t(`z_${k}`)}</span>`).join('')}</div>` : ''}<p class="hintt">${t('zone_empty')}</p><p class="fore">${t('m_net')} : ${signed(S.flow.net)}</p>${S.credits < cost ? `<p class="lack">${t('e_credits', { n: num(Math.ceil(cost - S.credits)) })}</p>` : ''}<div class="acts">${btn('buyzone', `${t('zone_buy')} · ${num(cost)}`, { v: z, cls: 'main', icon: 'check', off: S.credits < cost })}</div>` };
}
export { short };
