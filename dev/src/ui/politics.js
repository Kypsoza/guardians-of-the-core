// Vie politique à l'écran (0.7) : cap de la ville, promesses, élections, journal, demandes aux maires, crises des voisins, suites d'un choix.
import { t, num } from '../core/i18n.js';
import { ic } from './icons.js';
import { btn, fmtTime } from './panels.js';
import { effects, gainsBox } from './life.js';
import { councilFace, mayorFace } from './faces.js';
import * as Po from '../core/politics.js';
import * as My from '../core/mayors.js';
import { oddsWord } from '../core/shots.js';

const span = (s) => fmtTime(Math.max(60, s)); const low = (r) => t(`r_${r}`).toLowerCase(); const name = (k) => t(k).split(',')[0];
const ok = () => `<button type="button" class="btn main wide" data-a="closemodal">${t('ok')}</button>`;
const head = (face, small, title) => `<div class="ihead"><div class="face">${face}</div><div><small>${small}</small><h2>${title}</h2></div></div>`;

// --- Conseil : promesse demandée, promesse en cours
const pleaText = (p) => t('vw_ask', { x: name(p.who), y: t(`lw_${p.k}`) });
const pleaActs = (cls) => `${btn('plea', t('vw_yes'), { v: 1, cls: `main ${cls}`, icon: 'check' })}${btn('plea', t('vw_no'), { v: 0, cls: `soft ${cls}` })}`;
export const pleaModal = (S) => { const p = Po.pleaNow(S); return `${head(councilFace(p.who), name(p.who), pleaText(p))}<p>${t('vw_d')}</p>${pleaActs('wide')}`; };
function vowBox(S) {
  const p = Po.pleaNow(S); if (p) return `<div class="box ask1"><div class="lhead"><span class="cf">${councilFace(p.who)}</span><div><b>${pleaText(p)}</b></div></div><p>${t('vw_d')}</p><div class="acts">${pleaActs('')}</div></div>`;
  const v = Po.vowNow(S); return v ? `<div class="box vow"><div class="lhead"><span class="cf">${councilFace(v.who)}</span><div><b>${t('vw_now', { x: name(v.who), y: t(`lw_${v.k}`) })}</b><small>${t('vw_left', { x: span(v.end - S.time) })}</small></div></div></div>` : '';
}
// --- Cap de la ville : replié une fois choisi
function courseBox(S, ui) {
  if (!Po.courseOpen(S)) return ''; const k = S.course?.k; const wait = Po.courseWait(S); const open = !k || ui.course; const C = Po.COURSES;
  const top = `<h3>${t('pl_course')}</h3>${k ? `<div class="box course on"><b>${ic('check')}${t(`cap_${k}`)}</b><div class="fxs">${effects(C[k].perk)}</div>${wait ? `<small>${t('pl_wait', { x: span(wait) })}</small>` : btn('course', t(open ? 'cancel' : 'pl_change'), { cls: 'soft small' })}</div>` : `<p class="hintt">${t('pl_course_d')}</p>`}`;
  return !open || (k && wait) ? top : `${top}<div class="picks">${Po.COURSE_KEYS.filter((x) => x !== k).map((x) => `<button type="button" class="choice" data-a="setcourse" data-v="${x}"><b>${t(`cap_${x}`)}</b><span class="fxs">${effects(C[x].perk)}</span></button>`).join('')}</div>`;
}
// --- Élection et journal
function pollBox(S) {
  if (!S.poll) return ''; const v = Po.pollView(S); const heads = `<div class="heads">${v.list.map((x) => `<span class="${x.yes ? 'yes' : 'no'}">${councilFace(x.who)}<i>${ic(x.yes ? 'check' : 'close')}</i></span>`).join('')}</div>`;
  return `<h3>${t('el_t')}</h3><div class="box poll"><b>${t('el_in', { x: span(S.poll.at - S.time) })}</b>${heads}<p class="${v.ok ? 'pos' : 'neg'}">${t('el_vote', { n: v.yes })}</p><p>${t('el_d')}</p></div>`;
}
const paperBtn = (S) => (S.paper ? btn('paper', t('gz_open'), { cls: 'soft wide', icon: 'livre' }) : '');
/** Haut et bas de la page du conseil. */
export const councilTop = (S, ui) => vowBox(S) + courseBox(S, ui);
export const councilEnd = (S) => pollBox(S) + paperBtn(S);
/** Résultat d'une élection : gagner fait la fête, perdre laisse le joueur en place. */
export const electionModal = (e) => `<div class="ihead">${ic(e.ok ? 'trophy' : 'hall')}<h2>${t(e.ok ? 'el_win' : 'el_lose', { n: e.yes })}</h2></div><p>${t(e.ok ? 'el_win_d' : 'el_lose_d')}</p>${ok()}`;
function article([key, d = {}]) { return t(key, { n: num(d.n ?? d.s ?? 0), x: d.who ? name(d.who) : d.g ? t(`tag_${d.g}`) : d.id ? t(`nw_${d.id}`) : '', y: d.k ? t(`lw_${d.k}`) : '' }); }
export const paperModal = (S) => `<div class="paper"><header><small>${t('gz_n', { n: S.paper.n })}</small><h2>${t('gz_name')}</h2></header>${S.paper.list.map((a, i) => (i ? `<p>${article(a)}</p>` : `<h3>${article(a)}</h3>`)).join('')}</div>${ok()}`;

// --- Demander quelque chose à un maire : quatre façons de le convaincre, et il peut refuser
const oddsTag = (n) => { const w = oddsWord(n * 100); return `<span class="odds ${w}">${t(`od_${w}`)}</span>`; };
const gain = (S, k, what) => (what === 'pacte' ? effects(My.MAYORS[k].pact) : My.REQUESTS[what].perk ? `${effects(My.REQUESTS[what].perk)}<small>${t('as_for', { n: My.REQUESTS[what].min })}</small>` : what === 'clients' ? `<small>${t('dp_truce')}</small>` : '');
export function diplomacy(S, ui, k) {
  const l = My.REQUEST_KEYS.map((what) => [what, My.requestState(S, k, what)]).filter(([, st]) => st !== 'non'); const M = S.mayors; const wait = (M?.wait?.[k] || 0) - S.time; const debt = (M?.debt?.[k] || 0) > S.time;
  const row = ([what, st]) => {
    const on = ui.req === `${k}:${what}` && st === 'pret'; if (st === 'signe' || st === 'cours') return `<div class="box req on"><b>${ic('check')}${t(`dp_${what}`)}</b><div class="fxs">${gain(S, k, what)}</div><small>${t(st === 'signe' ? 'pa_on' : 'dp_on')}</small></div>`; if (st !== 'pret') return '';
    const sure = what === 'pacte' && My.pactState(S, k) === 'pret'; const args = sure ? btn('dask', t('pa_go'), { v: k, w: `${what}:amitie`, cls: 'main wide', icon: 'check' }) : `<small>${t('dp_how')}</small><div class="args">${My.ARGS.map((a) => `<button type="button" data-a="dask" data-v="${k}" data-w="${what}:${a}"><b>${t(`ar_${a}`)}</b>${oddsTag(My.chanceOf(S, k, what, a))}</button>`).join('')}</div>`;
    return `<div class="box req ${on ? 'open' : ''}"><button type="button" class="rq" data-a="req" data-v="${k}:${what}" aria-expanded="${on}"><span><b>${t(`dp_${what}`)}</b><span class="fxs">${gain(S, k, what)}</span></span>${ic(on ? 'close' : 'chevron')}</button>${on ? args : ''}</div>`;
  };
  return `<h3>${t('dp_ask')}</h3>${debt ? `<p class="ok">${ic('check')}${t('dp_debt')}</p>` : ''}${wait > 0 ? `<p class="hintt">${t('dp_wait', { x: span(wait) })}</p>` : `<p class="hintt">${t('dp_risk')}</p>`}${l.map(row).join('')}`;
}
// --- Un voisin en difficulté
const crisisGo = (S, C) => btn('rescue', t('cs_go', { n: num(C.q), x: low(C.r) }), { cls: `${S.stock[C.r] >= C.q ? 'main' : 'soft'} wide`, icon: C.r });
const crisisHead = (C) => head(mayorFace(My.MAYORS[C.k].who), `${t(My.MAYORS[C.k].who)} · ${t(`tw_${C.k}`)}`, t('cs_t'));
export const crisisBox = (S) => { const C = S.mayors?.crisis; return C ? `<div class="box ask1">${crisisHead(C)}<p>${t(`cs_${C.kind}`)} ${t('cs_left', { x: span(C.end - S.time) })}</p>${crisisGo(S, C)}</div>` : ''; };
export const crisisModal = (S) => { const C = S.mayors.crisis; return `${crisisHead(C)}<p>${t(`cs_${C.kind}`)} ${t('cs_left', { x: span(C.end - S.time) })}</p><p class="hintt">${t('h_stock')} : ${num(Math.floor(S.stock[C.r]))} ${low(C.r)}</p>${crisisGo(S, C)}<button type="button" class="btn soft wide" data-a="closemodal">${t('gm_later')}</button>`; };
/** Une heure après un choix, on apprend ce qu'il est devenu. */
export const suiteModal = (S, e, face) => `${head(face, t('su_t'), t(`aq_${e.id}`))}<p>${t(`su_${e.id}_${e.n}_${e.won ? 'w' : 'l'}`)}</p><div class="fxs big">${gainsBox(e.got)}</div>${ok()}`;
