// Autour de la ville : transports, maires voisins, défi d'Hector, directeurs, choix de la carte et de l'avantage.
import { rosalie } from './quarter.js';
import { t, num } from '../core/i18n.js';
import { ic } from './icons.js';
import { btn, bar, fmtTime } from './panels.js';
import { effects } from './life.js';
import { mayorFace, chiefFace } from './faces.js';
import * as T from '../core/transit.js';
import * as My from '../core/mayors.js';
import { diplomacy, crisisBox } from './politics.js';
import * as Ch from '../core/chiefs.js';
import { BUILDINGS } from '../core/data.js';
import { liveIn } from '../core/economy.js';
import { MAPS, MAP_KEYS, BOONS } from '../core/maps.js';

const low = (r) => t(`r_${r}`).toLowerCase(); const span = (s) => fmtTime(Math.max(60, s));
const lock = (n) => `<p class="lockt">${ic('cadenas')}${t('soon_n', { n })}</p>`;

// --- Transports
export const linesOpen = (S) => !S.land && S.stage >= BUILDINGS.bus.from;
const STOP = { bus: 'bus', tram: 'tramway', train: 'gare' };
function lackText(S, k, why) {
  if (why === 'depot') return t('tp_no_depot', { x: t(STOP[k]) }); if (why === 'gares') return t('tp_no_gares'); if (why === 'voie') return t('tp_no_voie');
  const on = new Set((S.lines || []).flatMap((l) => l.stops)); const far = S.buildings.find((b) => b.type === STOP[k] && !on.has(b.id)); return t('tp_no_lien', { x: t(far?.type || STOP[k]) });
}
function moveBox(S, k, R) {
  const L = T.LINES[k]; const from = BUILDINGS[STOP[k]].from; const head = `<div class="sline">${ic(STOP[k])}<b>${t(`tp_${k}`)}</b>`; if (S.stage < from) return `<div class="box line later">${head}</div>${lock(from)}</div>`;
  const lack = T.lackOf(S, k); const n = L ? T.trackOf(S, k).length : 0; const served = L ? S.buildings.filter((b) => b.fret === L.fret).length : 0; const depot = lack === 'depot';
  return `<div class="box line ${lack ? '' : 'on'}">${head}<em>${lack ? '' : t('tp_on')}</em></div>${lack ? `<p>${lackText(S, k, lack)}</p>` : `<p>${t('tp_carry', { n: num(R[k]) })}</p>`}${L ? `<small>${[n ? t('tp_cells', { n: num(n) }) : '', t('tp_price', { n: L.price }), L.deep ? t('tp_deep', { n: L.price * L.deep }) : '', lack ? t('tp_fret', { n: num(L.fret * 100) }) : t('tp_served', { n: num(served) })].filter(Boolean).join(' · ')}</small>` : ''}<div class="acts">${L ? btn('track', t('tp_draw'), { v: k, cls: lack && !depot ? 'main' : 'soft', icon: 'route' }) : ''}${depot || k === 'bus' || lack === 'gares' ? btn('build', t(STOP[k]), { v: STOP[k], cls: depot ? 'main' : 'soft', icon: 'plus' }) : ''}</div></div>`;
}
export function linesPage(S) {
  const R = T.riders(S, liveIn); const G = T.GAIN;
  return `<p class="hintt">${t('tp_d')}</p>${S.freightLines?.length ? `<div class="why"><p><b>${t('lm_t')}</b> ${t('lm_d')}</p>${btn('open', t('lm_go'), { v: 'fret', cls: 'soft small' })}</div>` : ''}<div class="box"><div class="sline">${ic('pop')}<b>${t('tp_cov')}</b><em>${t('tp_of', { a: num(R.moved), b: num(R.pop) })}</em></div>${bar(R.cov)}<small>${t('tp_gain', { j: G.joie, n: num(G.usines * 100) })}</small></div>${['bus', 'tram', 'train'].map((k) => moveBox(S, k, R)).join('')}`;
}

// --- Maires voisins
const mood = (n) => ({ ami: '#35b08d', bien: '#7cc67a', neutre: '#ffc23d', froid: '#f09a3e', fache: '#e2503c' }[My.faceOf(n)]);
const trust = (n) => `<span class="rel"><i style="width:${num(n)}%;background:${mood(n)}"></i><u style="left:${My.FRIEND}%"></u></span>`;
function mayorCard(S, ui, k) {
  const m = My.MAYORS[k]; const n = My.relOf(S, k); const open = ui.mayor === k; const covet = k === 'aurore' && S.mayors?.covet; const race = k === 'aurore' && S.mayors?.race;
  const head = `<button type="button" class="mhead" data-a="mayor" data-v="${k}" aria-expanded="${open}"><span class="mf">${mayorFace(m.who)}</span><span><b>${t(m.who)}</b><small>${t(`tw_${k}`)} · ${t(`rl_${My.faceOf(n)}`)}</small>${trust(n)}</span>${ic(open ? 'close' : 'chevron')}</button>`; const notes = `${race ? raceBox(S) : ''}${covet ? `<p class="why warn">${t('ct_covet', { x: span(covet.end - S.time) })}</p>` : ''}`; if (!open) return `<div class="box mayor">${head}${notes}</div>`;
  const O = Object.entries(My.opinion(S, k)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); const wait = My.waitOf(S, k, 'talk'); const gw = My.waitOf(S, k, 'gift'); const g = My.wish(S, k); const said = ui.said?.k === k ? ui.said : null;
  return `<div class="box mayor open">${head}<p>${t(`${m.who}_d`)}</p>${notes}${said ? `<p class="said ${said.n > 0 ? 'up' : said.n < 0 ? 'dn' : ''}">« ${said.text} »<b>${said.n > 0 ? '+' : '−'}${num(Math.abs(said.n))}</b></p>` : ''}
    <h3>${t('tn')}</h3>${wait ? `<p class="hintt">${t('tn_wait', { x: span(wait) })}</p>` : `<div class="tones">${My.TONES.map((o) => btn('talk', t(`tn_${o}`), { v: k, w: o, cls: 'soft' })).join('')}</div>`}
    ${gw ? `<p class="hintt">${t('gi_wait', { x: span(gw) })}</p>` : btn('givegift', t('gi', { n: num(g.q), x: low(g.r) }), { v: k, cls: S.stock[g.r] >= g.q ? 'main wide' : 'soft wide', icon: g.r })}
    <h3>${t('op')}</h3>${O.length ? `<ul class="causes">${O.map(([id, v]) => `<li><span>${t(`op_${id}`)}</span><i class="mm"><u class="${v < 0 ? 'dn' : 'up'}" style="width:${Math.min(50, Math.abs(v) * 2.2)}%"></u></i><b class="${v < 0 ? 'neg' : 'pos'}">${v > 0 ? '+' : '−'}${num(Math.abs(v))}</b></li>`).join('')}</ul>` : `<p class="hintt">${t('op_none')}</p>`}
    ${k === 'valclair' ? rosalie(S) : ''}${diplomacy(S, ui, k)}</div>`;
}
export const mayorsPage = (S, ui) => `<p class="hintt">${t('vo_d')}</p>${crisisBox(S)}${My.MAYOR_KEYS.map((k) => mayorCard(S, ui, k)).join('')}`;

// --- Le défi : deux barres côte à côte
const lane = (name, v, q, cls) => `<div class="lane ${cls}"><b>${name}</b><span class="bar"><i style="width:${Math.min(100, (v / q) * 100).toFixed(0)}%"></i></span><em>${num(Math.floor(v))}</em></div>`;
export function raceBox(S) {
  const N = My.raceNow(S); if (!N) return btn('raceopen', t('rc_t'), { cls: 'main wide', icon: 'trophy' });
  return `<div class="race"><div class="sline">${ic(N.r)}<b>${num(N.q)} ${low(N.r)}</b><em>${t('ct_left', { x: span(N.left) })}</em></div>${lane(t('rc_me'), N.me, N.q, 'me')}${lane(t('rc_him'), N.him, N.q, 'him')}<small>${t('rc_tip')}</small></div>`;
}
export function raceModal(S) {
  const R = S.mayors.race; return `<div class="ihead"><div class="face">${mayorFace('hector')}</div><div><small>${t('hector')}</small><h2>${t('rc_t')}</h2></div></div><p>${t('rc_d', { n: num(R.q), x: low(R.r), m: My.RACE / 60 })}</p><div class="duel"><span>${t('rc_win')}<b class="pos">${ic('credits')}+${num(R.prize)}</b></span><span>${t('rc_lose')}<b class="neg">${ic('credits')}−${num(R.stake)}</b></span></div><p class="hintt">${t('rc_tip')}</p><button type="button" class="btn main wide" data-a="race" data-v="1">${t('rc_yes')}</button><button type="button" class="btn soft wide" data-a="race" data-v="0">${t('rc_no')}</button>`;
}

// --- Directeurs, en tête de la page Équipe
function chiefCard(S, k) {
  const C = Ch.CHIEFS[k]; const st = Ch.chiefState(S, k); const [name, job] = t(`ch_${k}`).split(', '); const head = `<span class="cf">${chiefFace(k)}</span><div><b>${name}</b><small>${job.charAt(0).toUpperCase()}${job.slice(1)}</small>`;
  if (st === 'plus_tard') return `<div class="order crew">${head}<small>${t('crew_from', { n: C.from })}</small></div><div class="cb">${ic('cadenas')}</div></div>`;
  if (st === 'pret') return `<div class="order crew">${head}<small>${t('chf_team', { n: num(Ch.team(S, k).length) })}</small></div><div class="cb">${btn('chief', num(C.cost), { v: k, cls: S.credits >= C.cost ? 'main small' : 'soft small', icon: 'credits', off: S.credits < C.cost })}</div></div>`;
  const c = S.chiefs[k]; const nx = Ch.nextSpend(S, k); const i = Ch.BUDGETS.indexOf(c.budget); const wait = Ch.chiefWait(S, k); const last = c.last ? t(c.last.k === 'up' ? 'chf_up' : 'chf_fix', { x: t(c.last.type), n: c.last.n }) : '';
  const step = (d, s) => `<button type="button" class="round" data-a="budget" data-v="${k}" data-w="${Ch.BUDGETS[i + d] ?? ''}" ${Ch.BUDGETS[i + d] == null ? 'aria-disabled="true"' : ''} aria-label="${s}">${s}</button>`;
  return `<div class="box chief"><div class="order crew">${head}<small>${t('chf_did', { a: num(c.ups), b: num(c.fixes) })}</small></div></div><div class="thr"><span><b>${t('chf_budget')}</b><small>${t('chf_purse', { n: num(c.purse) })}</small></span><span class="stepper">${step(-1, '−')}<b>${num(c.budget)}</b>${step(1, '+')}</span></div>${wait ? `<p class="hintt">${t(`chf_${wait}`)}</p>` : ''}${nx ? `<p class="hintt">${t('chf_next', { x: t(nx.type).toLowerCase(), n: nx.n, c: num(nx.cost) })}</p>` : ''}${last ? `<small>${last}</small>` : ''}</div>`;
}
export const chiefsBox = (S) => (S.land || S.stage < 3 ? '' : `<h3>${t('chf_t')}</h3><p class="hintt">${t('chf_d')}</p>${Ch.CHIEF_KEYS.map((k) => chiefCard(S, k)).join('')}`);

// --- Nouvelle partie : où, et avec quoi
const ART = {
  provence: '<path d="M0 0h120v70H0z" fill="#bfe8f5"/><path d="M0 34q30-16 60-4t60-6v46H0z" fill="#9fcb5f"/><path d="M70 70q-6-22 14-40h12q-14 20-4 40z" fill="#3fb7e8"/><path d="M14 58l6-22 6 22zM34 62l5-18 5 18z" fill="#4d8a4a"/><path d="M50 58h14v-9l-7-6-7 6z" fill="#fff3d8"/><path d="M48 50l9-8 9 8z" fill="#d8663a"/>',
  ile: '<path d="M0 0h120v70H0z" fill="#aee4f2"/><path d="M0 36h120v34H0z" fill="#2fa9c9"/><path d="M22 52q38-26 78 0-38 14-78 0z" fill="#f0dfae"/><path d="M32 49q28-18 58 0-28 8-58 0z" fill="#9fcb5f"/><path d="M58 46V22" stroke="#fff" stroke-width="3"/><path d="M58 22l12-6M58 22l2 13M58 22l-12-5" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/><path d="M88 60h18l-4 5H92z" fill="#d8663a"/>',
  montagne: '<path d="M0 0h120v70H0z" fill="#cfe6f4"/><path d="M-6 70l34-52 26 40 20-32 52 44z" fill="#8b95a5"/><path d="M28 18l-10 15 8-2 5 5 6-6zM74 26l-8 13 8-3 6 5 5-5z" fill="#fff"/><path d="M0 62h120v8H0z" fill="#8fbf62"/><path d="M46 62h26v-12H46z" fill="#d9cdb2"/><path d="M54 62v-8h10v8z" fill="#3fb7e8"/>',
  desert: '<path d="M0 0h120v70H0z" fill="#ffe3b0"/><circle cx="92" cy="18" r="11" fill="#ffc21f"/><path d="M0 46q30-14 62 0t58-4v28H0z" fill="#eec27a"/><path d="M0 58q40-12 120 2v10H0z" fill="#e0a95c"/><path d="M28 56V34M28 46h-8v-6M28 42h8v-6" fill="none" stroke="#5a9a4c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M62 58l20-8v8z" fill="#2456a8"/>',
};
export const mapModal = () => `<h2>${t('mp_t')}</h2><div class="maps">${MAP_KEYS.map((k) => `<button type="button" class="card map" data-a="map" data-v="${k}"><svg viewBox="0 0 120 70" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[k]}</svg><b>${t(`mp_${k}`)}</b><small>${t(`mp_${k}_d`)}</small><span class="fxs">${effects(MAPS[k].perk)}</span></button>`).join('')}</div>`;
export const boonModal = (list) => `<h2>${t('bn_t')}</h2><p>${t('bn_d')}</p><div class="picks">${list.map((k) => `<button type="button" class="choice" data-a="boon" data-v="${k}"><b>${t(`bn_${k}`)}</b><span class="fxs">${BOONS[k].cash ? `<span class="fx up">${ic('credits')}+${num(BOONS[k].cash)}</span>` : effects(BOONS[k].perk)}</span></button>`).join('')}</div>`;
/** Réponse d'un maire : la phrase de son caractère, ou l'ennui s'il l'a déjà entendue. */
export const answerOf = (k, tone, again) => { const who = My.MAYORS[k].who; const key = `y_${who}_${tone}_${again ? 2 : 1}`; const s = t(key); return s !== key ? s : t('tn_again'); };
