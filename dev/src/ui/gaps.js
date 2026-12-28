// Écrans des choix de la ville : façon de bâtir une étape, spécialité d'un quartier, habitants à écouter, contrôle du sol.
import { STAGES, WAYS, N } from '../core/data.js';
import * as G from '../core/gaps.js';
import { SOIL, robotsOn } from '../core/decom.js';
import { unit } from '../core/choices.js';
import { available } from '../core/commands.js';
import { t, num } from '../core/i18n.js';
import { ic } from './icons.js';
import { btn, fmtTime } from './panels.js';
import { effects, whoFace } from './life.js';

const first = (k) => t(k).split(',')[0];
// --- Étape du chantier
const mats = (m) => Object.entries(m || {}).map(([r, k]) => `<span class="fx ${k < 1 ? 'up' : 'dn'}">${ic(r)}${k < 1 ? '−' : '+'}${num(Math.abs(1 - k) * 100)} %</span>`).join('');
const wayFx = (o) => `<small>${t('wy_now')}</small><span class="fxs">${mats(o.mats)}${effects(o.perk)}</span><small>${t('wy_keep')}</small><span class="fxs">${effects(o.keep)}</span>`;
export function wayBox(S) {
  const st = G.wayState(S); if (!st) return ''; const id = STAGES[S.stage].id; const w = S.plan?.[id];
  if (w) return `<div class="box waybox"><small>${t('wy_on')}</small><b>${t(`wy_${id}_${w}`)}</b><div class="fxs">${mats(WAYS[id][w].mats)}${effects(WAYS[id][w].perk)}</div></div>`;
  return `<div class="box waybox new"><b>${t('wy_t')}</b><p class="hintt">${t('wy_d')}</p><div class="picks">${['a', 'b'].map((k) => `<button type="button" class="choice" data-a="way" data-v="${k}"><b>${t(`wy_${id}_${k}`)}</b>${wayFx(WAYS[id][k])}</button>`).join('')}</div></div>`;
}
// --- Quartier
export const HOOD_ICON = { industriel: 'usine', etudiant: 'savoirs', calme: 'tree' };
/** Ligne de la fiche d'une maison : son quartier, et le chemin pour lui donner un caractère. */
export function hoodRow(S, b) {
  if (!G.hoodsOpen(S) || b.type !== 'residence') return ''; const h = G.hoodAt(S, b.c, b.r); if (!h) return ''; const k = G.kindOf(S, h); const i = G.hoodInfo(S, h);
  return `<div class="box hoodrow">${ic(HOOD_ICON[k] || 'home')}<span><b>${t(k ? `hd_${k}` : 'hd_none')}</b><small>${t('hd_homes', { n: num(i.homes), p: num(i.share * 100) })}</small></span>${btn('hood', t('hd_see'), { v: h.at, cls: 'soft small' })}</div>`;
}
export function hoodBox(S, at) {
  if (S.land || !S.lots.length) return ''; if (!G.hoodsOpen(S)) return `<h3>${t('hd_t')}</h3><p class="lockt">${ic('cadenas')}${t('hd_from', { n: G.HOOD_FROM + 1 })}</p>`;
  const h = G.hoodAt(S, at % N, Math.floor(at / N)); if (!h) return ''; const now = G.kindOf(S, h); const base = G.hoodInfo(S, h); const lack = G.HOOD_MIN - base.homes; const cost = G.hoodCost(S, h);
  const card = (k) => { const i = G.hoodInfo(S, h, k); const on = now === k; return `<div class="way ${on ? 'on' : ''}"><b>${ic(HOOD_ICON[k])}${t(`hd_${k}`)}</b><span class="fxs">${effects(G.hoodGain(S, k, i.share))}</span><p class="${i.ok ? 'pos' : 'neg'}">${ic(i.ok ? 'check' : 'close')}${t(`hd_n_${k}`)}${on && !i.ok ? ` ${t('hd_wait')}` : ''}</p>${on ? btn('sethood', t('hd_off'), { v: h.at, w: '', cls: 'soft small' }) : lack > 0 ? '' : btn('sethood', cost ? `${t('hd_go')} · ${num(cost)}` : t('hd_go'), { v: h.at, w: k, cls: `${i.ok ? 'main' : 'soft'} small`, icon: 'check', off: S.credits < cost })}</div>`; };
  return `<h3>${t('hd_t')}</h3><p class="hintt">${t('hd_d')} ${t('hd_homes', { n: num(base.homes), p: num(base.share * 100) })}.</p>${lack > 0 ? `<p class="lockt">${ic('cadenas')}${t(lack > 1 ? 'hd_small' : 'hd_small1', { n: lack })}</p>` : ''}<div class="ways">${G.HOOD_KEYS.map(card).join('')}</div>`;
}
// --- Habitants
const word = (S, k, w) => { const n = G.chapterOf(S, k); return `f${w}${n > 1 ? n : ''}_${k}`; }; // chaque habitant a trois chapitres
const ask = (S, k) => t(word(S, k, 'r'), { n: Math.min(8, 3 + Math.floor(S.stage / 2)) });
const wants = (S, k) => { const d = G.wantOf(S, k); return d.give ? `<p class="meta mats">${Object.entries(d.give).map(([r, q]) => `<span class="${S.stock[r] < q ? 'neg' : ''}">${ic(r)}${num(Math.min(q, Math.floor(S.stock[r])))} / ${q}</span>`).join('')}</p>` : ''; };
const thanks = (S, k) => { const d = G.wantOf(S, k); return `<span class="fxs">${d.cr ? `<span class="fx up">${ic('credits')}+${num(d.cr * unit(S))}</span>` : ''}${d.pr ? `<span class="fx up">${ic('pr')}+${num(d.pr * (3 + 3 * S.stage))}</span>` : ''}${effects({ joie: 1 })}</span>`; };
const other = (S, k) => { const o = G.insteadOf(S, k); if (!o || G.folkState(S, k) === 'pret') return ''; const ok = Object.entries(o).every(([r, q]) => S.stock[r] >= q); return `<div class="box"><b>${t('fk_alt')}</b><p class="meta mats">${Object.entries(o).map(([r, q]) => `<span class="${S.stock[r] < q ? 'neg' : ''}">${ic(r)}${num(Math.min(q, Math.floor(S.stock[r])))} / ${q}</span>`).join('')}</p>${btn('giftfolk', t('fk_give'), { v: k, cls: 'soft wide', off: !ok })}</div>`; };
function how(S, k) { const d = G.wantOf(S, k); return d.game ? btn('game', t(`g_t_${d.game}`), { v: d.game, cls: 'main', icon: 'jeu' }) : d.build && available(S, d.build) ? btn('build', t(d.build), { v: d.build, cls: 'main', icon: 'build' }) : ''; }
const request = (S, k) => { const ok = G.folkState(S, k) === 'pret'; return `<p>${t(word(S, k, 's'))}</p><h3>${t('fk_wants')}</h3><p class="${ok ? 'pos' : ''}">${ic(ok ? 'check' : 'target')} ${ask(S, k)}</p>${wants(S, k)}${thanks(S, k)}`; };
const chap = (S, k) => t('fk_ch', { n: G.chapterOf(S, k) });
export const folkModal = (S, k) => `<div class="ihead"><div class="face">${whoFace(k)}</div><div><small>${chap(S, k)}</small><h2>${t(k)}</h2></div></div>${request(S, k)}${G.folkState(S, k) === 'pret' ? btn('helpfolk', t('fk_help'), { v: k, cls: 'main wide', icon: 'check' }) : how(S, k).replace('btn main', 'btn main wide')}${other(S, k)}<button type="button" class="btn soft wide" data-a="closemodal">${t('ok')}</button>`;
export const folkThanks = (S, r, k) => `<div class="ihead"><div class="face">${whoFace(k)}</div><div><small>${t(k)}</small><h2>${t(word(S, k, 't'))}</h2></div></div><div class="fxs big">${r.cr ? `<span class="fx up">${ic('credits')}+${num(r.cr)}</span>` : ''}${r.pr ? `<span class="fx up">${ic('pr')}+${num(r.pr)}</span>` : ''}${effects({ joie: 1 })}</div><button type="button" class="btn main wide" data-a="closemodal">${t('ok')}</button>`;
export function folkBox(S) {
  if (S.land || !S.folk) return ''; const k = G.folkNow(S); const old = G.FOLK_KEYS.filter((x) => S.folk[x]?.done || S.folk[x]?.ch > 1); const home = k && G.homeOf(S, k);
  return `<h3>${t('fk_t')}</h3>${k ? `<div class="box folk"><div class="lhead"><span class="cf">${whoFace(k)}</span><div><b>${t(k)}</b><small>${chap(S, k)}</small></div></div>${request(S, k)}<div class="acts">${G.folkState(S, k) === 'pret' ? btn('helpfolk', t('fk_help'), { v: k, cls: 'main', icon: 'check' }) : how(S, k)}${home ? btn('see', t('fk_home'), { v: home.id, cls: 'soft', icon: 'home' }) : ''}</div>${other(S, k)}</div>` : `<p class="hintt">${t('fk_none')}</p>`}${old.length ? `<p class="hintt">${t('fk_know')}. ${t('fk_gain')}.</p><ul class="rows folks">${old.map((x) => `<li><span class="cf">${whoFace(x)}</span><span><b>${first(x)}</b><small>${t(`fn_${x}`)}</small></span></li>`).join('')}</ul>` : ''}`;
}
// --- Contrôle du sol
export function soilBox(S) {
  const Q = S.decom?.soil; if (!Q || S.project !== 'd_terrain') return ''; const left = fmtTime(Math.max(60, (Q.end || 0) - S.time)); const head = `<div class="lhead"><span class="cf">${whoFace('viviane')}</span><div><b>${t('so_t')}</b><small>${t('viviane')}</small></div></div>`;
  if (Q.st === 'ok') return `<div class="box soil">${head}<p class="lockt good">${ic('check')}${t('so_ok')}</p></div>`; if (Q.st !== 'sale') return `<div class="box soil">${head}<p>${t(Q.st === 'mesure' ? 'so_mesure' : 'so_soin', { x: left })}</p></div>`;
  const cost = SOIL.cost * Q.n; return `<div class="box soil new">${head}<p>${t(Q.n > 1 ? 'so_sale' : 'so_sale1', { n: Q.n })}</p><p class="hintt">${t('so_why')}</p><div class="picks"><button type="button" class="choice" data-a="soil" data-v="laver"><b>${t('so_laver')}</b><small>${t('so_laver_d', { x: fmtTime(SOIL.wash * Q.n) })}</small></button><button type="button" class="choice" data-a="soil" data-v="creuser" ${S.credits < cost ? 'disabled' : ''}><b>${t('so_creuser')}</b><span class="fxs"><span class="fx dn">${ic('credits')}−${num(cost)}</span></span><small>${t('so_creuser_d', { x: fmtTime(SOIL.dig * Q.n), n: SOIL.low * Q.n })}</small></button></div></div>`;
}
export const robotLine = (S) => (robotsOn(S) ? `<p class="lockt good">${ic('check')}${t('so_robots')}</p>` : `<p class="hintt">${t('so_robots_no')}</p>${btn('build', t('decoupe'), { v: 'decoupe', cls: 'soft small', icon: 'build' })}`);
export const gapNews = () => `<h2>${t('n13_t')}</h2><p>${t('n13_d')}</p><div class="gains">${[['site', 'n13_a'], ['home', 'n13_b'], ['stade', 'n13_c'], ['pop', 'n13_e']].map(([i, k]) => `<span>${ic(i)}${t(k)}</span>`).join('')}</div><button type="button" class="btn main wide" data-a="closemodal">${t('ok')}</button>`;
