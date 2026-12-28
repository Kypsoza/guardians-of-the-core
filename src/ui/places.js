// Lieux : la liste pour voyager, la barre du lieu visité et la fiche de l'objet touché. Tout ce qui s'affiche vient de la partie.
import { t, num } from '../core/i18n.js';
import { PLACES, ABROAD, placeOpen, placeNext, placeCall, landOf, PLACE_WORKS } from '../core/places.js';
import * as G from '../core/grand.js';
import * as M from '../core/moon.js';
import * as Pa from '../core/pacts.js';
import * as Fr from '../core/fret.js';
import { NAT_STEPS } from '../core/atlas.js';
import { brakeText, convoyText } from './fret.js';
import { workName, lotName } from './grand.js';
import { btn, bar, fmtTime } from './panels.js';
import { PAGES as NAV, pagesIn } from '../core/nav.js';
import { picture } from './pics.js';
import { desk } from './keys.js';
import { ic } from './icons.js';

const T = (s) => fmtTime(Math.max(60, s)); const pct = (x) => num(Math.floor(x * 100 + 1e-6));
const ICON = { cadarache: 'france', iter: 'site', monde: 'monde', centre: 'centre_mission', orbite: 'satellite', lune: 'lune', mars: 'mars', ocean: 'oceans', abysses: 'abysses', desert: 'deserts', fusion: 'energie' }; const TAG = { fusee: 'espace', savoir: 'savoirs', lignes: 'convoi', habitat: 'home4', maison: 'france' };
export const placeIcon = (id) => ICON[id] || landOf(id) || 'pin'; export const placeName = (id) => (landOf(id) ? t(landOf(id)) : t(`lx_${id}`));
export const tagIcon = (s) => ic(TAG[s.tag] || s.tag);

// --- La liste des lieux
const shot = (S, id) => { const w = (PLACE_WORKS[id] || []).filter((k) => G.workOf(S, k)).at(-1); if (!w) return ''; const x = G.workOf(S, w); const lots = G.lotsOf(S, w).length; const more = w === 'o_archipel' ? (S.programs?.decks || G.DECKS).join(',') : w === 'v_mer' ? S.programs?.water || '' : x.pair ? x.pair.join('+') : ''; return picture('grand', `${w}:${x.site || S.programs?.moon?.sites[0] || ''}:${more}:${lots}`, x.st === 'cours' ? x.k : lots, x.st === 'cours' ? G.lotPart(S, w) : 1, ''); };
function card(S, id, ui) {
  const open = placeOpen(S, id); const here = (ui.zone || 'cadarache') === id; const call = open ? placeCall(S, id) : ''; const [k, w] = open ? ['', ''] : placeNext(S, id); const fav = ui.spots.fav.includes(id); const sub = !open ? t(k, { x: w ? workName(w) : '' }) : here ? t('lx_here') : call === 'pret' ? t('lx_call') : call === 'cours' ? t('lx_run') : t(landOf(id) ? 'lxd_pays' : `lxd_${id}`);
  return `<div class="lplace${open ? '' : ' off'}${here ? ' here' : ''}${call === 'pret' ? ' call' : ''}"><button type="button" data-a="goplace" data-v="${id}"${open ? '' : ' aria-disabled="true"'}>${open && ui.pics !== false ? shot(S, id) : ''}<i>${ic(placeIcon(id))}</i><span><b>${placeName(id)}</b><small>${sub}</small></span>${open ? '' : ic('cadenas')}</button>${open && id !== 'cadarache' && id !== 'monde' ? `<button type="button" class="round star${fav ? ' on' : ''}" data-a="favplace" data-v="${id}" aria-pressed="${fav}" aria-label="${t(fav ? 'lx_unfav' : 'lx_fav')}">${ic('etoile')}</button>` : ''}</div>`;
}
/** Pages de Monde. */
export const TABS = (S) => pagesIn(S, 'world').map((k) => ['wtab', k, t(`pg_${k}`), NAV[k].icon]);
export function placesPanel(S, ui) {
  const all = [...PLACES, ...ABROAD.map((k) => `pays:${k}`)]; const order = (id) => (id === 'cadarache' ? -2 : ui.spots.fav.includes(id) ? -1 : placeOpen(S, id) ? 0 : 1); const l = all.filter((id) => placeOpen(S, id) || !landOf(id)).sort((a, b) => order(a) - order(b)); const last = ui.spots.last; const back = last && last !== ui.zone && placeOpen(S, last) ? `<button type="button" class="btn soft wide" data-a="goplace" data-v="${last}">${ic(placeIcon(last))}${t('lx_last')} : ${placeName(last)}</button>` : '';
  return { title: t('world_t'), icon: 'monde', tabs: TABS(S), tab: 'lieux', body: `<p class="hintt">${t('lx_d')}</p>${back}<div class="lplaces">${l.map((id) => card(S, id, ui)).join('')}</div>` };
}

// --- La barre du lieu
export function spotName(s) { if (s.manifest) return t('sp_voyage', { n: s.manifest }); if (s.vars?.r) return t(s.name, { x: t(`r_${s.vars.r}`) }); if (s.link) return t('sp_lien', { x: t(`nn_${s.link[0]}`), y: s.link[1] === 'cadarache' ? t('lx_cadarache') : t(`nn_${s.link[1]}`) }); if (s.trip) return s.moon ? t('sp_vol', { n: s.trip }) : s.id.startsWith('camion') ? t('sp_camion') : t('sp_fret', { x: s.w ? workName(s.w) : '' }); if (s.site) return t(`si_${s.site}`); if (s.mod) return t(`mo_${s.mod}`); if (s.name) return t(s.name, s.vars); return s.title ? s.title() : t(`sp_${s.id}`); }
const goods = (o) => Object.entries(o || {}).filter(([, q]) => q >= 0.5).map(([r, q]) => `<span>${ic(r === 'lune' ? 'lune' : r)}${num(Math.round(q))}</span>`).join('');
/** Un pays : sa centrale, ce que son atelier garde sur place, et ce qui le retient. */
function landFacts(S, land) {
  const st = Pa.pactState(S, land); const P = Pa.pactOf(S, land); const at = st === 'fini' ? `<small class="pos">${ic('check')}${t('sp_plant_ok', { n: num(Math.round(G.freeWatts(S, land))) })}</small>` : P && !P.done ? `<small>${t('sp_plant', { n: P.step + 1, x: t(`ns_${NAT_STEPS[P.step].id}`) })}</small>${bar(Pa.pactPart(S, land))}` : S.nat?.now === land ? `<small>${t('sp_plant_there')}</small>` : `<small>${t('sp_plant_no')}</small>`; const K = S.partnerStocks?.[land]; const have = K && goods(K); const f = S.partners[land]?.fret ? Fr.forecast(S, land) : null; const l = f && (Array.isArray(f) ? f : f.list || [f])[0]; return `${at}${l?.brake ? `<small>${brakeText(S, land, l)}</small>` : ''}${have ? `<p class="meta mats">${have}</p>` : ''}`;
}
/** État d'un chantier en deux lignes, avec ce qui le retient. */
function workLines(S, id) {
  const x = G.workOf(S, id); if (!x) return `<small>${t('sp_todo')}</small>`; if (x.st === 'fini') return `<small class="pos">${ic('check')}${t('sp_done')}</small>`; if (x.st === 'pret') return `<small class="pos">${t('sp_ready')}</small>`; const l = G.lotNow(S, id); return `<small>${t('sp_lot', { x: lotName(l.id) })} · ${t('sp_part', { n: pct(G.workPart(S, id)) })}</small>${bar(G.lotPart(S, id))}`;
}
function facts(S, s) {
  const P = S.programs || {}; const L = P.moon; if (s.trip) { const x = [...(P.trips || []), ...(L?.trips || [])].find((q) => q.id === s.trip && !!q.life === !!s.moon); if (!x) return ''; return `<small>${t('sp_in', { x: T(x.end - S.time) })}</small>${bar((S.time - x.at) / Math.max(1, x.end - x.at))}<p class="meta mats">${x.goods ? goods(x.goods) : `${['vivres', 'eau', 'pieces', 'soins'].filter((k) => x.life?.[k]).map((k) => `<span>${ic({ vivres: 'repas' }[k] || k)}${num(x.life[k])}</span>`).join('')}${Object.entries(x.mods || {}).map(([k, q]) => `<span>${t(`mo_${k}`)} ${num(Math.round(q))}</span>`).join('')}`}</p>`; }
  if (s.mod) { const u = M.unitsOf(S, s.mod); return L?.has[s.mod] ? `<small class="pos">${ic('check')}${t('sp_mod_ok')}</small>` : `<small>${L?.plan.includes(s.mod) ? t('sp_mod_plan') : t('sp_mod_no')}</small><small>${t('sp_mod', { a: num(Math.floor(L?.sent[s.mod] || 0)), b: num(u) })}</small>${bar((L?.sent[s.mod] || 0) / u)}`; }
  if (s.manifest) { const x = (S.manifests || []).find((q) => q.id === s.manifest); return x ? `<small>${convoyText(S, x)}</small>${bar(x.leg === 'quai' ? 1 : (S.time - x.at) / Math.max(1, x.end - x.at))}<p class="meta mats">${goods(x.goods) || t('sp_vide')}</p>` : ''; } if (s.land && S.partners) return landFacts(S, s.land); if (s.link) { const q = G.WORK_KEYS.length && s.link.reduce((n, k) => n + G.promised(S, k).reduce((a, x) => a + x.q, 0), 0); return `${workLines(S, s.work)}<small>${t('sp_cap', { n: num(G.GRAND.link) })}</small>${q ? `<small>${t('sp_lent', { n: num(Math.round(q)) })}</small>` : ''}`; } if (s.deck) return `<small>${t(`dk_${s.deck}`)}</small>${workLines(S, s.work)}`; if (s.site) return `<small>${t(`sid_${s.site}`)}</small>`; const more = s.lines ? s.lines(S) : ''; const fly = ['fusee', 'fusee2', 'lander', 'base'].includes(s.id) && L?.on ? `<small>${S.time >= L.next && M.lateFor(S) ? t('lu_wait', { x: t(`r_${M.lateFor(S)}`).toLowerCase() }) : t('sp_next', { x: T(L.next - S.time) })}</small>` : ''; const extra = s.id === 'satellite' ? `<small>${t('sp_sat')}</small>` : s.id === 'base' && L?.free ? `<small class="pos">${ic('check')}${t('sp_free')}</small>` : ''; return `${s.work ? workLines(S, s.work) : ''}${more}${extra}${fly}`;
}
/** Ce que l'on peut faire de l'objet : toujours une vraie commande du jeu, jamais un bouton sans effet. */
function actions(S, s, z) {
  const l = []; const x = s.work && G.workOf(S, s.work); if (s.go) { if (placeOpen(S, s.go)) l.push(btn('goplace', t('sp_goto'), { v: s.go, cls: 'main small', icon: placeIcon(s.go) })); } if (x?.st === 'pret') l.push(btn('grandlaunch', t('sp_launch'), { v: s.work, cls: 'main small', icon: 'espace' })); if (s.site && !S.programs?.moon) { if (!G.workOf(S, 'e_relais') && G.workState(S, 'e_relais') === 'libre') l.push(btn('moonsite', t('sp_choose'), { v: s.site, cls: 'main small', icon: 'check' })); } else if (s.site && S.programs?.moon && !S.programs.moon.sites.includes(s.site) && G.workState(S, 'e_implant2') === 'libre') l.push(btn('moonsite', t('sp_choose'), { v: s.site, cls: 'main small', icon: 'check' }));
  if (s.moves) l.push(btn('followspot', t(z.following === s.id ? 'lx_free' : s.id === 'satellite' ? 'sp_inspect' : 'lx_follow'), { v: s.id, cls: 'soft small', icon: z.following === s.id ? 'hand' : 'eye' })); else l.push(btn('gospot', t('lx_center'), { v: s.id, cls: 'soft small', icon: 'target' })); if (s.mod || s.id === 'base') { if (S.programs?.moon?.on) l.push(btn('grand', t('sp_modules'), { v: 'lune', cls: 'soft small', icon: 'module' })); } else if (s.work) l.push(btn('grand', t('lx_sheet'), { v: s.work, cls: 'soft small', icon: 'site' })); if (s.id === 'fusee' && G.isDone(S, 'e_fusee')) l.push(btn('grandfilm', t('sp_replay'), { cls: 'soft small', icon: 'play' })); if (s.manifest) l.push(btn('cargo', t('sp_cargo'), { v: s.manifest, cls: 'soft small', icon: 'convoi' })); if (s.land) l.push(btn('pays', t('sp_land'), { v: s.land, cls: 'soft small', icon: s.land })); for (const a of s.acts?.(S) || []) l.push(btn(a[0], t(a[1]), { v: a[2], w: a[3], cls: `soft small${a[4] ? ' on' : ''}` })); return l.join('');
}
/** `z` : l'afficheur des lieux ; `s` : objet choisi. */
export function placeBar(S, z, ui, s) {
  const sc = z.scene; const extra = sc?.up && placeOpen(S, sc.up) ? btn('goplace', t('lx_up'), { v: sc.up, cls: 'soft small', icon: 'up' }) : sc?.views ? `<div class="seg lbefore" role="group">${sc.views.map((k, i) => (k ? `<button type="button" data-a="before" data-v="${i}" class="${sc.view === i ? 'on' : ''}" aria-pressed="${sc.view === i}">${t(k)}</button>` : '')).join('')}</div>` : sc?.compare ? `<div class="seg lbefore" role="group"><button type="button" data-a="before" data-v="1" class="${sc.before ? 'on' : ''}" aria-pressed="${sc.before}">${t('lx_before')}</button><button type="button" data-a="before" data-v="0" class="${sc.before ? '' : 'on'}" aria-pressed="${!sc.before}">${t('lx_today')}</button></div>` : ''; const home = `<button type="button" class="btn main small lhome" data-a="goplace" data-v="cadarache">${ic('france')}<span>${t('lx_home')}</span></button>`; const top = `${extra ? `<div class="lextra">${extra}</div>` : ''}<div class="lbar2">${home}<button type="button" class="btn soft small lname" data-a="places" aria-label="${t('lx_open')}">${ic(placeIcon(z.id))}<span>${placeName(z.id)}</span>${ic('chevron')}</button><button type="button" class="round" data-a="viewall" aria-label="${t('lx_all')}">${ic('vue')}</button></div>`;
  if (!s) { const first = !ui.spots.seen.includes(z.id); const space = z.scene?.limits.space; return `${first ? `<p class="lhint">${ic('hand')}${t(`lx_${space ? 'space' : 'ground'}${desk() ? '2' : ''}`)}</p>` : ''}${top}`; }
  return `<div class="lcard"><div class="lhead">${tagIcon(s)}<div><b>${spotName(s)}</b></div><button type="button" class="round" data-a="nospot" aria-label="${t('lx_close')}">${ic('close')}</button></div><div class="lfacts">${facts(S, s)}</div><div class="acts">${actions(S, s, z)}</div></div>${top}`;
}
