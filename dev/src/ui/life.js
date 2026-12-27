// Vie de la ville : bonheur, conseil et lois, décisions, salle de jeux.
import { ic } from './icons.js';
import { FACES, crewFace, councilFace, mayorFace } from './faces.js';
import { btn, fmtTime } from './panels.js';
import { markLine } from './marks.js';
import { t, num, getLang } from '../core/i18n.js';
import * as Mood from '../core/mood.js';
import * as Laws from '../core/laws.js';
import { ASKS, CHECKS, gainsOf, canPick } from '../core/choices.js';
import { GAMES, GAME_KEYS, PRIZES, prizeOf, paid } from '../core/games.js';
import { wordOf } from '../core/research.js';
import { BUILDINGS } from '../core/data.js';
import { MAYORS } from '../core/mayors.js';
import { councilTop, councilEnd } from './politics.js';

// --- Effets écrits en clair : vert ce qui aide, rouge ce qui coûte
const DOWN = { charges: 1, equipe: 1, conso: 1, air: 1 }; const BAD_UP = { table: 1, usure: 1 };
/** Une pastille par effet. `v` positif aide la ville, sauf pour les repas et l'entretien. */
export const effects = (p) => Object.entries(p || {}).map(([k, v]) => { const good = BAD_UP[k] ? v < 0 : v > 0; const n = k === 'joie' ? Math.abs(Math.round(v)) : `${num(Math.abs(v) * 100)}${getLang() === 'fr' ? ' %' : '%'}`; const sign = (DOWN[k] ? -v : v) > 0 ? '+' : '−'; return `<span class="fx ${good ? 'up' : 'dn'}">${t(`k_${k}`)} ${sign}${n}</span>`; }).join('');

// --- Visage
const MOUTH = { fete: 'M9 18c3 8 11 8 14 0z', bien: 'M10 19c3 4 9 4 12 0', moyen: 'M11 20h10', triste: 'M10 22c3-4 9-4 12 0', colere: 'M10 23c3-5 9-5 12 0' }; const TINT = { fete: '#ffd23f', bien: '#8fdc7f', moyen: '#ffe08a', triste: '#ffb27a', colere: '#ff8a75' };
export function smile(n) { const k = Mood.faceOf(n); const brow = k === 'colere' ? '<path d="M8 9l5 3M24 9l-5 3"/>' : ''; return `<svg class="ic smile" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13.500" fill="${TINT[k]}" stroke="#12284a" stroke-width="2.200"/><g fill="${k === 'fete' ? '#fff' : 'none'}" stroke="#12284a" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round">${brow}<path d="M11.500 13v1.600M20.500 13v1.600" stroke-width="3.400"/><path d="${MOUTH[k]}"/></g></svg>`; }
const effect = (S, n) => (S.strike > 0 ? t('je_greve', { x: fmtTime(Math.max(60, S.strike)) }) : t(n >= Mood.HAPPY ? 'je_bien' : n >= Mood.SAD ? 'je_moyen' : n >= Mood.ANGRY ? 'je_triste' : 'je_colere'));
/** En tête de la page des habitants : le visage, ses causes, la fête. */
export function moodBox(S) {
  if (!Mood.moodOn(S)) return ''; const n = Mood.joyOf(S); const C = Mood.causesOf(S); const f = Mood.festState(S);
  const row = ([k, v]) => `<li><span>${t(`jy_${k}`)}</span><i class="mm"><u class="${v < 0 ? 'dn' : 'up'}" style="width:${Math.min(50, Math.abs(v) * 2)}%"></u></i><b class="${v < 0 ? 'neg' : v > 0 ? 'pos' : ''}">${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(v))}</b></li>`;
  return `<div class="box joy"><div class="jhead">${smile(n)}<div><b>${t(`joy_${Mood.faceOf(n)}`)}</b><small>${effect(S, n)}</small></div><strong>${num(n)}</strong></div><ul class="causes">${Object.entries(C).map(row).join('')}</ul>
    <p class="hintt">${t('fest_d')}</p>${f.ok ? btn('feast', `${t('fest')} · ${num(f.cost)}`, { cls: 'main wide', icon: 'credits' }) : `<p class="lockt">${ic('fete')}${f.why === 'repos' ? t('fest_rest', { x: fmtTime(Math.max(60, f.left)) }) : f.why === 'joie' ? t('fest_joy') : f.why === 'repas' ? t('fest_repas', { n: num(f.meals) }) : t('fest_argent')}</p>`}</div>`;
}

// --- Conseil
const heads = (S, k) => `<div class="heads">${Laws.votes(S, k).map((v) => `<span class="${v.yes ? 'yes' : 'no'}" aria-label="${t(v.who)} : ${v.yes ? 'oui' : 'non'}">${councilFace(v.who)}<i>${ic(v.yes ? 'check' : 'close')}</i></span>`).join('')}</div>`;
const extra = (S, k) => { const L = Laws.LAWS[k]; return L.tax ? `<p>${t('lw_taxe_air_x', { n: L.tax })}</p>` : L.stop && S.buildings.some((b) => b.type === L.stop) ? `<p>${t(`lw_${k}_x`)}</p>` : ''; };
function lawRow(S, ui, k) {
  const st = Laws.lawState(S, k); const L = Laws.LAWS[k]; const ok = Laws.wins(S, k); const head = `<b>${t(`lw_${k}`)}</b><div class="fxs">${effects(L.perk)}</div>${extra(S, k)}${markLine(`loi:${k}`, st === 'votee')}`;
  if (st === 'votee') return `<div class="box law on">${head}${btn('unlaw', t('co_drop'), { v: k, cls: 'soft small', off: (S.nextVote || 0) > S.time })}</div>`; if (st === 'plus_tard') return `<div class="box law later"><b>${t(`lw_${k}`)}</b><p class="lockt">${ic('cadenas')}${t('soon_n', { n: L.from })}</p></div>`;
  const sure = ui.sure === `law${k}`; return `<div class="box law">${head}${st === 'contraire' ? `<p class="lockt">${ic('cadenas')}${t('co_not', { x: t(`lw_${L.not}`) })}</p>` : `${heads(S, k)}${btn('law', t(ok ? 'co_vote' : sure ? 'co_force_sure' : 'co_force'), { v: k, cls: ok ? 'main' : 'soft', off: st !== 'pret' })}`}</div>`;
}
export function councilPage(S, ui) {
  const mine = S.laws || []; const rest = Laws.LAW_KEYS.filter((k) => !mine.includes(k)); const wait = (S.nextVote || 0) - S.time;
  return `${councilTop(S, ui)}<p class="hintt">${t('cn_d')} ${t('co_balance')}</p><div class="council">${Laws.COUNCIL_KEYS.map((k) => `<button type="button" data-a="voter" data-v="${k}" aria-pressed="${ui.voter === k}">${councilFace(k)}<b>${t(k)}</b>${Laws.angry(S, k) ? `<small class="neg">${t('vw_angry')}</small>` : ''}</button>`).join('')}</div>${ui.voter ? `<p class="voter">${t(`${ui.voter}_d`)}</p>` : ''}${wait > 0 ? `<p class="lockt">${ic('cadenas')}${t('co_wait', { x: fmtTime(Math.max(60, wait)) })}</p>` : ''}
    ${mine.length ? `<h3>${t('co_on')}</h3>${mine.map((k) => lawRow(S, ui, k)).join('')}` : ''}<h3>${t('co_list')}</h3>${rest.map((k) => lawRow(S, ui, k)).join('')}${councilEnd(S)}`;
}

// --- Décisions
export const whoFace = (k) => FACES[k] || crewFace(k) || councilFace(k) || mayorFace(k);
export function gainsBox(g) {
  const cash = g.cr ? `<span class="fx ${g.cr > 0 ? 'up' : 'dn'}">${ic('credits')}${g.cr > 0 ? '+' : '−'}${num(Math.abs(g.cr))}</span>` : ''; const pr = g.pr ? `<span class="fx up">${ic('pr')}+${num(g.pr)}</span>` : ''; const rel = Object.entries(g.rel).map(([k, n]) => `<span class="fx ${n > 0 ? 'up' : 'dn'}">${t(MAYORS[k].who).split(' ')[0]} ${n > 0 ? '+' : '−'}${num(Math.abs(n))}</span>`).join(''); const mats = Object.entries(g.stock).map(([r, q]) => `<span class="fx ${q > 0 ? 'up' : 'dn'}">${ic(r)}${q > 0 ? '+' : '−'}${num(Math.abs(q))}</span>`).join('');
  const all = `${cash}${pr}${mats}${rel}${effects(g.perk)}${g.min ? `<small>${t('as_for', { n: g.min })}</small>` : ''}`; return all || `<small>${t('as_free')}</small>`;
}
const deal = (S, o) => gainsBox(gainsOf(S, o));
/** Fenêtre d'une décision : qui parle, ce qui se passe, et ce que coûte chaque réponse avant de choisir. */
export function askModal(S) {
  const { id } = S.ask; const A = ASKS[id]; return `<div class="ihead"><div class="face">${whoFace(A.who)}</div><div><small>${t(A.who)}</small><h2>${t(`aq_${id}`)}</h2></div></div><p>${t(`ad_${id}`)}</p><div class="picks">${A.opts.map((o, n) => { const can = canPick(S, o); return `<button type="button" class="choice" data-a="decide" data-v="${n}" ${can.error ? 'disabled' : ''}><b>${t(`a${n}_${id}`)}</b><span class="fxs">${o.check ? `<span class="fx ${CHECKS[o.check](S) ? 'up' : 'dn'}">${t(CHECKS[o.check](S) ? 'as_ready' : 'as_notready')}</span><span class="alt"><small>${t('as_ok')}</small>${deal(S, o.win)}</span><span class="alt"><small>${t('as_ko')}</small>${deal(S, o.lose)}</span>` : o.risk ? `<span class="fx risk">${t('as_risk', { x: t(`rk_${wordOf(o.risk)}`) })}</span><span class="alt"><small>${t('as_if')}</small>${deal(S, o.win)}</span><span class="alt"><small>${t('as_else')}</small>${deal(S, o.lose)}</span>` : `${deal(S, o)}${o.play ? `<small>${t('as_play')}</small>` : ''}`}</span>${can.error ? `<small class="neg">${can.type ? t('as_need', { x: t(can.type).toLowerCase() }) : t('as_lack')}</small>` : ''}</button>`; }).join('')}</div>`;
}
export function askResult(S, r) { const o = ASKS[r.id].opts[r.n]; const x = o.risk || o.check ? (r.won ? o.win : o.lose) : o; return `<h2>${t(r.won ? 'as_win' : 'as_lose')}</h2><p>${t(`a${r.n}_${r.id}`)}</p><div class="fxs big">${deal(S, x)}</div><button type="button" class="btn main wide" data-a="closemodal">${t('ok')}</button>`; }

// --- Mini-jeux
const first = (k) => t(k).split(',')[0];
const stars = (n) => `<span class="stars" aria-label="${n} / 3">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">${ic('etoile')}</i>`).join('')}</span>`;
export const gameOffer = (S) => { const { id } = S.play; const w = GAMES[id].who; return `<div class="ihead"><div class="face">${whoFace(w)}</div><div><small>${t('gm_offer', { x: first(w) })}</small><h2>${t(`g_t_${id}`)}</h2></div></div><p>${t(`g_h_${id}`)}</p><button type="button" class="btn main wide" data-a="game" data-v="${id}">${t('gm_go')}</button><button type="button" class="btn soft wide" data-a="closemodal">${t('gm_later')}</button>`; };
/** Fin d'un mini-jeu : étoiles, record, puis une récompense au choix. */
export function gameEnd(S, k, n, score, best) {
  const pay = n > 0 && paid(S, k); const wait = (S.nextPrize || 0) - S.time; const prize = (p) => { const g = prizeOf(S, n, p); return `<button type="button" class="choice" data-a="prize" data-v="${p}" data-w="${k}:${n}"><b>${ic({ chantier: 'site', argent: 'credits', recherche: 'pr' }[p])}${t(`gm_p_${p}`)}</b><span class="fxs">${g.cr ? `<span class="fx up">+${num(g.cr)}</span>` : g.pr ? `<span class="fx up">+${num(g.pr)}</span>` : `${effects(g.perk)}<small>${t('as_for', { n: g.min })}</small>`}</span></button>`; };
  return `<h2 class="gend">${t(n ? `gm_win${n}` : 'gm_lose')}</h2>${stars(n)}<p>${n ? `${best ? `${t('gm_new')} · ${num(score)}` : t('gm_best', { n: num(S.scores[k][1]) })}` : t('gm_lose_d')}</p>${pay ? `<h3>${t('gm_prize')}</h3><div class="picks">${PRIZES.map(prize).join('')}</div>` : `${n && wait > 0 ? `<p class="hintt">${t('gm_nopay', { x: fmtTime(Math.max(60, wait)) })}</p>` : ''}<button type="button" class="btn main wide" data-a="game" data-v="${k}">${t('gm_again')}</button><button type="button" class="btn soft wide" data-a="closemodal">${t('gm_quit')}</button>`}`;
}
export function gamesPage(S) {
  const room = S.buildings.some((b) => b.type === 'musee' && !b.far); const offer = S.play ? `<div class="box"><b>${t('gm_offer', { x: first(GAMES[S.play.id].who) })}</b><p>${t(`g_t_${S.play.id}`)}</p>${btn('game', t('gm_go'), { v: S.play.id, cls: 'main' })}</div>` : '';
  if (!room) return `${offer}<div class="why"><p>${t('gm_no')}</p></div>${S.stage >= BUILDINGS.musee.from ? '' : `<p class="lockt">${ic('cadenas')}${t('soon_n', { n: BUILDINGS.musee.from })}</p>`}`; const wait = (S.nextPrize || 0) - S.time;
  return `${offer}<h3>${t('gm_room')}</h3><p class="hintt">${wait > 0 ? t('gm_nopay', { x: fmtTime(Math.max(60, wait)) }) : t('gm_room_d')}</p><div class="arcade">${GAME_KEYS.map((k) => { const on = GAMES[k].if(S) || !!S.scores?.[k]; const r = S.scores?.[k]; return `<button type="button" class="card" data-a="game" data-v="${k}" ${on ? '' : 'disabled'}><b>${t(`g_t_${k}`)}</b>${on ? stars(r?.[0] || 0) : `<small>${t('gm_lock')}</small>`}${r ? `<small>${t('gm_best', { n: num(r[1]) })}</small>` : ''}</button>`; }).join('')}</div>`;
}
