// Centrales des pays, start-up, centres de données et fin du jeu : fiches et scène du monde qui s'allume.
import * as Na from '../core/nations.js';
import * as Su from '../core/startups.js';
import * as E from '../core/economy.js';
import * as C from '../core/commands.js';
import { BUILDINGS, RES } from '../core/data.js';
import { chainOf, linkState } from '../core/goals.js';
import { oddsWord } from '../core/shots.js';
import { t, num } from '../core/i18n.js';
import { VIEW, REST, SHAPES } from './worldmap.js';
import { ic } from './icons.js';
import { btn, bar, sw, fmtTime, matRow, chainTiles, fmtMats, PINS } from './panels.js';
import { perkText } from './after.js';
import { crewFace } from './faces.js';
import { pactCard, pactRow, pactGoal } from './pacts.js';

const { NATIONS, NATION_KEYS, NAT_STEPS, NATIONS_FOR_END } = Na; const T = (s) => (s < 60 ? `${Math.max(1, Math.ceil(s))} s` : fmtTime(s)); const low = (k) => t(k).toLowerCase();
export const nameOf = (land) => t(`nn_${land}`); export const flagOf = (land) => (land === 'allemagne' ? 'europe' : land);
const hard = (land) => `<span class="hard h${NATIONS[land].hard}">${t(`na_h${NATIONS[land].hard}`)}</span>`;
const only = (land) => `<p class="only">${ic(NATIONS[land].res)}<span><small>${t('na_only')}</small><b>${t(`r_${NATIONS[land].res}`)}</b></span></p>`;
export const RULE_ICON = { chine: 'fast', japon: 'alert', coree: 'courant', russie: 'froid', inde: 'eau', usa: 'credits', allemagne: 'maires' };

/** Fiche d'un pays, pour la carte du monde et la page des centrales. */
export function nationCard(R, land, open = true) {
  if (R.partners?.[land]?.fret && R.nat?.now !== land && !R.lands[land]) return open ? pactCard(R, land, flagOf(land)) : pactRow(R, land, flagOf(land));
  const st = Na.nationState(R, land); const head = (sub, right = '') => `<div class="lhead">${ic(flagOf(land))}<div><b>${nameOf(land)}</b><small>${sub}</small></div>${right}</div>`;
  if (st === 'fini') return `<div class="box nat lit">${head(t('na_done'), ic('check'))}<div class="acts">${btn('take', t('na_town'), { v: land, cls: 'soft', icon: 'chevron' })}</div></div>`;
  if (st === 'cours') { const L = R.lands[land]; const N = R.nat.at[land]; return `<div class="box nat now">${head(t('na_now', { a: N.step + 1, x: t(`ns_${NAT_STEPS[N.step].id}`) }))}${bar(Na.natPart(L))}${wait(L)}<div class="acts">${btn('visit', t('na_visit'), { v: land, cls: 'main', icon: 'play' })}</div></div>`; }
  const rule = `<p class="rule">${ic(RULE_ICON[land])}<span><b>${t(`nr_${land}`)}</b>${t(`nrd_${land}`)}</span></p>`;
  if (!open) return `<button type="button" class="box nat row" data-a="natsee" data-v="${land}">${head(t(`nr_${land}`), hard(land))}</button>`;
  return `<div class="box nat">${head(t('na_start'), hard(land))}${rule}${only(land)}${Na.natHelp(R, land) < 1 ? `<p class="lockt good">${ic('check')}${t('na_help')}</p>` : ''}${st === 'pret' ? `<div class="acts">${btn('natgo', t('na_go'), { v: land, cls: 'main', icon: 'site' })}</div>` : `<p class="lockt">${ic('cadenas')}${R.nat?.now ? t('na_busy', { x: nameOf(R.nat.now) }) : t('lk_starts')}</p>`}</div>`;
}
const styles = (R) => (R.styles?.length ? `<h3>${t('st_t')}</h3><div class="seg wrap">${['', ...R.styles].map((k) => `<button type="button" data-a="homestyle" data-v="${k}" aria-pressed="${(R.style || '') === k}">${ic(k ? flagOf(k) : 'france')}<span>${k ? nameOf(k) : t('st_none')}</span></button>`).join('')}</div>` : '');
/** Partie « Centrales des pays » de la page Projets. */
export function nationsPart(R) {
  const n = R.nat?.done.length || 0; const now = R.nat?.now; const rank = (k) => ({ cours: 0, pret: 1, ferme: 2, fini: 3 }[Na.nationState(R, k)]); const l = [...NATION_KEYS].sort((a, b) => rank(a) - rank(b) || NATIONS[a].hard - NATIONS[b].hard);
  return `<p class="hintt">${t(n >= NATIONS_FOR_END ? 'na_free' : 'na_d')}</p><div class="hold">${bar(n / NATIONS_FOR_END)}<b>${t('na_count', { a: Math.min(n, 7), b: n > NATIONS_FOR_END ? 7 : NATIONS_FOR_END })}</b></div>${now ? nationCard(R, now) : btn('world', t('na_world'), { cls: 'main wide', icon: 'monde' })}${l.filter((k) => k !== now).map((k) => nationCard(R, k, false)).join('')}${styles(R)}${R.flags.monde ? btn('worldfilm', t('we_again'), { cls: 'soft wide', icon: 'play' }) : ''}`;
}
/** Ce qui bloque les livraisons du chantier d'un pays : { title, why } ou null. */
export function waitText(L) { const w = Na.natWait(L); if (!w) return null; return { title: t(`nw_${w}`), why: t(`nw_${w}_d`, { n: w === 'vote' ? Na.MAJORITY - Na.votes(Na.natOf(L)) : 0 }), icon: RULE_ICON[L.land] }; }
const wait = (L) => { const w = waitText(L); return w ? `<div class="why warn"><p><b>${w.title}.</b> ${w.why}</p></div>` : ''; };

const RULE = {
  chine(N, L) { const s = N.due - L.time; return `${s > 0 ? `<div class="hold">${bar(s / Na.LIMIT, s < 300 ? 'warn' : '')}<b>${t('ch_left', { x: T(s) })}</b></div><p>${t('ch_prize', { n: num(Na.PAY.medal) })}</p>` : `<p class="lack">${t('ch_late')}</p>`}${N.medals ? `<p class="medals">${t('ch_medals', { n: N.medals })} ${ic('trophy').repeat(N.medals)}</p>` : ''}${sw('natnight', !!N.night, t('ch_night'), t('ch_night_d'))}`; },
  japon(N, L) { const w = Na.weak(L); const all = L.buildings.filter((b) => b.firm).length; const hurt = L.buildings.filter((b) => b.hurt).length; return `<p class="${N.warned ? 'lack' : ''}">${N.warned ? t('jp_soon') : t('jp_next', { x: T(Math.max(60, N.next - L.time)) })}</p><div class="hold">${bar(all / Math.max(1, all + w.length))}<b>${num(all)} / ${num(all + w.length)}</b></div><small>${t('jp_firm')}</small>${w.length ? `<p class="each">${t('jp_each')} ${fmtMats(L, Na.FIRM)}</p>` : ''}${hurt ? `<p class="lack">${t('jp_hurt', { n: hurt })}</p>` : ''}<div class="acts">${hurt ? btn('natheal', t('jp_heal'), { cls: 'main', icon: 'entretien' }) : ''}${w.length ? btn('natfirm', t('jp_go'), { cls: hurt ? 'soft' : 'main', icon: 'up', off: !!C.canPay(L, Na.FIRM.cost, Na.FIRM.mats).error }) : ''}</div>`; },
  coree(N, L) { const q = Na.qualityOf(L); return `<div class="hold">${bar(q, q < 0.7 ? 'warn' : '')}<b>${num(q * 100)} %</b></div><p>${t(q > 0.98 ? 'kr_ok' : 'kr_low')}</p>${q > 0.98 ? '' : btn('open', t('kr_go'), { v: 'courant', cls: 'soft', icon: 'courant' })}`; },
  russie(N, L) { const cold = N.on ? t('ru_on', { x: T(N.end - L.time) }) : N.warned ? t('ru_soon') : t('ru_calm', { x: T(Math.max(1, N.cold - L.time)) }); const heat = Na.HEAT.bois; return `<p class="${N.on || N.warned ? 'lack' : ''}">${cold}</p>${N.warm ? `<p class="lockt good">${ic('check')}${t('ru_warmed')}</p>` : N.on || N.warned ? btn('natwarm', `${t('ru_warm')} · ${heat}`, { cls: 'main', icon: 'bois', off: L.stock.bois < heat }) : ''}<p>${N.wait ? t('ru_full') : t('ru_wagon', { x: T(Math.max(1, N.wagon - L.time)) })}</p>`; },
  inde(N, L) { const v = N.level; return `<div class="hold">${bar(v / 100, v > 82 || v < 15 ? 'warn' : '')}<b>${num(v)} %</b></div><small>${t('in_level')}. ${t(N.rain ? 'in_rain' : 'in_dry', { x: T(N.turn - L.time) })}</small>${v > 82 && N.gate !== 'ouvrir' ? `<p class="lack">${t('in_high')}</p>` : v < 15 && !N.rain && N.gate !== 'garder' ? `<p class="lack">${t('in_low')}</p>` : ''}<div class="seg">${Object.keys(Na.GATES).map((k) => `<button type="button" data-a="natgate" data-v="${k}" aria-pressed="${N.gate === k}">${t(`in_${k}`)}</button>`).join('')}</div><p>${t(`in_${N.gate}_d`)}</p>`; },
  usa(N, L) { const v = Na.INVEST[N.inv]; if (v) return `<p>${t('us_now')} : <b>${t(`us_${N.inv}`)}</b></p><p>${v.time ? (N.due > L.time ? t('us_time', { x: T(N.due - L.time) }) : t('us_late')) : t(`us_${N.inv}_d`)}</p>`; return Object.keys(Na.INVEST).map((k) => `<div class="way"><b>${t(`us_${k}`)}</b><p>${t(`us_${k}_d`)}</p>${btn('natinv', t('us_pick'), { v: k, cls: 'soft small', icon: 'check' })}</div>`).join(''); },
  allemagne(N, L) { const R = L.root; const n = Na.votes(N); return `<div class="hold">${bar(n / Na.MAJORITY)}<b>${t('eu_votes', { n })}</b></div>${Na.TOWNS.map((k) => { const a = N.asks[k]; const [icon, q, have] = a.r ? [a.r, a.q, L.stock[a.r]] : a.cr ? ['credits', a.cr, R.credits] : ['pr', a.pr, R.pr]; return `<div class="vote ${a.ok ? 'ok' : ''}"><span><b>${t(`eu_${k}`)}</b>${!a.ok && N.sulk?.[k] ? `<small>${t('eu_sulk')}</small>` : ''}</span>${a.ok ? `<em>${ic('check')}${t('eu_yes')}</em>` : btn('natvote', `${num(q)}${a.r ? ` ${low(`r_${a.r}`)}` : ''}`, { v: k, cls: `${have >= q ? 'main' : 'soft'} small`, icon, off: have < q })}</div>`; }).join('')}<small>${t('eu_all')}</small>`; },
};
function convoyBox(R) {
  const M = R.nat; const left = Na.convoyLeft(R); const body = M.convoy ? `<p class="lockt">${ic('convoi')}${t('cn_road', { q: num(M.convoy.q), x: low(`r_${M.convoy.r}`), t: T(left) })}</p>` : left > 0 ? `<p class="lockt">${ic('fast')}${t('cn_rest', { t: T(left) })}</p>` : `<p>${t('cnv_d')}</p><div class="cargo">${Na.convoyGoods(R).map((r) => `<button type="button" data-a="natsend" data-v="${r}" ${R.stock[r] < 1 ? 'disabled' : ''}>${ic(r)}<span>${t(`r_${r}`)}<small>${num(Math.min(Na.CONVOY.q, Math.floor(R.stock[r])))}</small></span></button>`).join('')}</div>`;
  return `<div class="box"><b class="ih">${ic('convoi')}<span>${t('cn_t')}</span></b>${body}</div>`;
}
/** Page du chantier, depuis le pays : étape, règle propre, usine exclusive et convoi. Vide si aucune centrale n'y est en cours. */
export function nationPage(L) {
  const st = Na.natStage(L); if (!st) return ''; const N = Na.natOf(L); const land = L.land; const x = `x_${land}`; const has = L.buildings.some((b) => b.type === x); const cond = (st.cond ? E.meets(L, st) : []); const own = NATIONS[land].res;
  return `<div class="stage"><small>${t('na_now', { a: N.step + 1, x: '' }).replace(/\s*:\s*$/, '')}</small><h2>${t(`ns_${st.id}`)}</h2><div class="hold">${bar(Na.natPart(L))}<b>${num(Math.floor(Na.natPart(L) * 100))} %</b></div>${wait(L)}</div>
    <div class="box rule-${land}"><b class="ih">${ic(RULE_ICON[land])}<span>${t(`nr_${land}`)}</span></b>${N.step === 0 ? `<p>${t(`nrd_${land}`)}</p>` : ''}${RULE[land](N, L)}</div>
    ${has ? '' : `<div class="why"><p>${t('na_build', { x: t(x) })}</p></div>`}<div class="stage"><h3>${t('pr_mats')}</h3><ul class="need">${Object.entries(st.need).map(([r, q]) => matRow(L, r, q, L.site[r] || 0)).join('')}</ul>${cond.length ? `<h3>${t('pr_cond')}</h3><div class="hold">${bar((L.hold || 0) / st.hold)}<b>${fmtTime(Math.max(0, st.hold - (L.hold || 0)))}</b></div><p class="${cond.every((c) => c.ok) ? 'hintt' : 'lack'}">${t('nsd_allumage')}</p>` : `<p class="hintt">${t(`nsd_${st.id}`)}</p>`}</div>
    ${has || st.need[own] ? '' : chainTiles(L, chainOf(L, own).map((l) => ({ ...l, ...linkState(L, l.type) })))}${convoyBox(L.root)}<div class="acts">${btn('visit', t('na_home'), { v: '', cls: 'soft', icon: 'back' })}</div>`;
}
/** But affiché en haut pendant qu'on est dans un pays en chantier. */
export function nationGoal(L) { const st = Na.natStage(L); if (!st) return null; const w = waitText(L); const N = Na.natOf(L); const p = Na.natPart(L); return { icon: flagOf(L.land), text: `${N.step + 1} / 5 · ${t(`ns_${st.id}`)}`, part: p, sub: w ? w.title : t('goal_part', { n: num(Math.floor(p * 100)) }) }; }
export function homeGoal(R) { const c = R.nationalContracts && pactGoal(R, flagOf); if (c) return c; const k = R.nat?.now; if (k) { const p = Na.natPart(R.lands[k]); const w = waitText(R.lands[k]); return { icon: flagOf(k), text: `${nameOf(k)} · ${R.nat.at[k].step + 1} / 5`, part: p, sub: w ? w.title : t(`ns_${NAT_STEPS[R.nat.at[k].step].id}`) }; } if (Na.nationsOpen(R) && (R.nat?.done.length || 0) < NATIONS_FOR_END) return { icon: 'monde', text: t('na_goal'), part: (R.nat?.done.length || 0) / NATIONS_FOR_END, sub: t('na_count', { a: R.nat?.done.length || 0, b: NATIONS_FOR_END }) }; return null; }
/** Fenêtre du cadeau, une fois la centrale allumée. */
export function giftModal(R) {
  const k = R.nat.pick; const d = NATIONS[k]; const card = (v, icon, title, text) => `<button type="button" class="card row gift" data-a="natgift" data-v="${v}">${icon}<span class="ct"><b>${title}</b><small>${text}</small></span>${ic('chevron')}</button>`;
  return `<h2 class="ih">${ic(flagOf(k))}<span>${t('gi_t')}</span></h2><p>${t('gi_d')}</p><div class="modes">${card('tech', ic('pr'), t('gi_tech'), perkText(d.tech))}${card('who', `<span class="cf">${crewFace(d.who)}</span>`, `${t('gi_who')} : ${t(d.who).split(',')[0]}`, t('gi_who_d'))}${card('style', ic('home2'), t('gi_style'), t('gi_style_d'))}</div>`;
}

// --- Start-up
export function startsPage(R, thumb = () => '') {
  if (!R.starts) return `<p class="lockt">${ic('cadenas')}${t('lk_starts')}</p>`; const rival = Su.rivalNow(R); const race = R.nat?.now ? `<div class="why ${R.nat.beaten ? 'warn' : ''}"><p><b>${t('su_race')}.</b> ${R.nat.beaten ? t('su_race_no') : rival ? t('su_race_d', { x: t(`su_${rival}`), n: num(Na.PAY.first) }) : t('su_race_ally')}</p></div>` : '';
  return `<p class="hintt">${t('su_d')}</p>${race}${Su.STARTUP_KEYS.map((k) => {
    const s = R.starts[k]; const head = `<img class="machine" alt="" src="${thumb(`m_${k}`)}" width="192" height="168"><div class="lhead"><div><b>${t(`su_${k}`)}</b><small>${t(`su_${k}_d`)}</small></div>${s.on ? ic('check') : `<span class="hard ${Su.ally(s) ? 'h1' : 'h2'}">${t(Su.ally(s) ? 'su_ally' : 'su_rival')}</span>`}</div>`;
    const perk = `<p class="perk">${ic('up')}<span>${s.on ? '' : `${t('su_gain')} : `}${perkText(Su.STARTUPS[k].perk)}</span></p>`; if (s.on) return `<div class="box su done">${head}<p class="lockt good">${ic('check')}${t('su_on')}</p>${Su.ally(s) ? perk + (R.buildings.some((b) => b.type === `m_${k}`) ? `<p class="lockt good">${ic('check')}${t('su_shown')}</p>` : btn('build', `${t('su_show')} · ${num(BUILDINGS[`m_${k}`].cost)}`, { v: `m_${k}`, cls: 'soft', icon: 'build' })) : ''}</div>`;
    const w = Su.wantOf(R, k); const word = oddsWord(Su.chanceOf(R, k)); const canEarly = Su.ally(s) && s.prog >= Su.EARLY.at; const cost = Su.BUYOUT - s.stake;
    return `<div class="box su">${head}<div class="hold">${bar(s.prog / 100)}<b>${num(Math.floor(s.prog))} %</b></div><div class="chance"><span>${t('su_odds')}</span><span class="odds ${word}">${t(`od_${word}`)}</span></div>${s.tries ? `<small>${t('su_tries', { n: s.tries })}</small>` : ''}${perk}<p>${s.own ? t('su_own') : s.stake ? t('su_stake', { a: num(s.stake), b: num(s.stake * Su.BACK) }) : t('su_nostake')}</p>
      <div class="acts">${s.own || s.stake >= Su.STAKE * Su.STAKES ? '' : btn('suput', t('su_put', { n: num(Su.STAKE) }), { v: k, cls: 'main', icon: 'credits', off: R.credits < Su.STAKE })}${w.wait > 0 ? '' : btn('susell', `${t('su_sell', { q: w.q, x: low(`r_${w.r}`) })} · +${num(w.credits)}`, { v: k, cls: 'soft', icon: w.r, off: R.stock[w.r] < w.q })}${s.own ? '' : btn('subuy', `${t('su_buy')} · ${num(cost)}`, { v: k, cls: 'soft', icon: 'check', off: R.credits < cost })}${canEarly && !s.early ? btn('suearly', `${t('su_early')} · ${Su.EARLY.pr}`, { v: k, cls: 'soft', icon: 'pr', off: R.pr < Su.EARLY.pr }) : ''}</div>${w.wait > 0 ? `<small>${t('su_wait', { x: T(w.wait) })}</small>` : ''}${s.early ? `<small>${t('su_early_ok')}</small>` : canEarly ? '' : `<small>${t('su_early_no')}</small>`}</div>`;
  }).join('')}`;
}
/** Contrats des centres de données, au bas de la page Courant. */
export function centresBox(S) {
  if (!Su.centresOpen(S)) return ''; const D = S.dc; const line = (k) => t('dc_line', { a: num(Su.CENTRES[k].need), b: fmtTime(Su.CENTRES[k].time) });
  if (D) return `<h3>${t('dc_t')}</h3><div class="box"><b>${t(`dc_${D.k}`)}</b><div class="hold">${bar(1 - D.left / Su.CENTRES[D.k].time)}<b>${t('dc_now', { x: T(D.left) })}</b></div><p class="${D.cut ? 'lack' : ''}">${t(D.cut ? 'dc_cut' : 'dc_ok')}</p>${btn('dcdrop', t('dc_drop'), { cls: 'soft small' })}</div>`;
  return `<h3>${t('dc_t')}</h3><p class="hintt">${t('dc_d')}</p>${Object.keys(Su.CENTRES).map((k) => `<div class="vote"><span><b>${t(`dc_${k}`)}</b><small>${line(k)}</small></span>${btn('dcgo', `+${num(Su.CENTRES[k].pay)}`, { v: k, cls: 'soft small', icon: 'credits' })}</div>`).join('')}`;
}

// --- Carte du monde : lignes lumineuses entre Cadarache et les centrales finies
export function gridLines(R) { const done = R.nat?.done || []; const w = 2.5 + done.length * 0.9; return done.map((k) => { const [, , a, b] = PINS.cadarache; const [, , x, y] = PINS[k]; return `<path class="glowline" style="stroke-width:${w}" d="${arc(a, b, x, y)}"/>`; }).join(''); }
const arc = (a, b, x, y) => { const lift = 24 + Math.hypot(x - a, y - b) * 0.16; return `M${a} ${b}Q${(a + x) / 2} ${Math.min(b, y) - lift} ${x} ${y}`; };
export const worldNews = () => `<h2>${t('n9_t')}</h2><p>${t('n9_d')}</p><div class="gains">${[['monde', 'n9_a'], ['alert', 'n9_b'], ['atome', 'n9_c'], ['soleil', 'n9_e']].map(([i, k]) => `<span>${ic(i)}${t(k)}</span>`).join('')}</div><button type="button" class="btn main wide" data-a="seenat">${t('na_see')}</button><button type="button" class="btn soft wide" data-a="closemodal">${t('close')}</button>`;
/** Fin du jeu : la nuit, les pays finis s'allument l'un après l'autre, puis la partie en chiffres et un mot de remerciement. */
export function createWorldEnd({ box, R, calm, cues, done }) {
  const list = R.nat.done.slice(0, 7); const facts = [['fast', 'we_time', fmtTime(R.time)], ['pop', 'we_pop', num(R.flow.pop)], ['build', 'we_built', num(R.buildings.filter((b) => !BUILDINGS[b.type].fixed).length)], ['atome', 'we_shots', num(R.iter?.wins || 0)], ['stock', 'we_made', num(Object.values(R.made).reduce((a, b) => a + b, 0))], ['monde', 'we_nat', num(list.length)]].map(([i, k, v]) => `<li>${ic(i)}<span>${t(k)}</span><b>${v}</b></li>`);
  const lamps = Array.from({ length: 90 }, (_, i) => { const l = Object.values(PINS); const [, , x, y] = l[i % l.length]; const a = i * 2.4; const r = 6 + (i % 13) * 4.2; return `<circle class="lamp" style="--d:${(i % 30) * 0.05}s" cx="${(x + Math.cos(a) * r).toFixed(0)}" cy="${(y + Math.sin(a) * r * 0.6).toFixed(0)}" r="1.7"/>`; }).join('');
  let eye = null; const [CX, CY] = PINS.cadarache.slice(2); let at = 0; let step = -1; const LINE = 1.7; const t1 = 4; const t2 = t1 + list.length * LINE + 1.5; const t3 = t2 + facts.length * 1.3 + 2.5; const t4 = t3 + 9; let stop = false;
  document.body.classList.add('film', 'nightfilm'); box.hidden = false; box.classList.add('worldend'); box.innerHTML = `<svg class="nightmap ${calm ? 'calm' : ''}" viewBox="0 0 ${VIEW.join(' ')}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="rest" d="${REST}"/>${Object.entries(SHAPES).map(([k, d]) => `<path class="land" data-k="${k}" d="${d}"/>`).join('')}<g class="lamps">${lamps}</g><g class="lines"></g></svg><div class="fcap"></div><button type="button" class="btn soft" data-a="filmskip">${ic('skip')}${t('fin_skip')}</button>`;
  const cap = box.querySelector('.fcap'); const lines = box.querySelector('.lines'); const say = (h) => { cap.innerHTML = h; cap.style.animation = 'none'; void cap.offsetWidth; cap.style.animation = ''; }; const light = (k) => box.querySelector(`[data-k="${k}"]`)?.classList.add('lit');
  const SAY = [`<h2>${t('we_1')}</h2><p>${t('we_1d')}</p>`, `<h2>${t('we_2')}</h2><p>${t('we_2d')}</p>`]; light('cadarache'); let shown = 0; let drawn = 0;
  function end() { if (stop) return; stop = true; box.hidden = true; box.innerHTML = ''; box.classList.remove('worldend'); document.body.classList.remove('film', 'nightfilm'); done(facts); }
  const go = (n) => { if (n === step) return; step = n; if (n < 2) say(SAY[n]); if (n === 3) { say(`<h2>${t('we_4')}</h2><p>${t('we_4d')}</p><p class="next">${t('we_credits')}</p>`); cues.end(); } };
  /** La vue suit la lumière d'un pays à l'autre, puis recule pour montrer le monde entier. */
  function look(dt) {
    const svg = box.querySelector('.nightmap'); if (!svg) return; const b = svg.getBoundingClientRect(); const k = b.height / Math.max(1, b.width); const wide = Math.max(VIEW[0], VIEW[1] / k); const near = calm ? wide : Math.min(wide, 380); const last = PINS[list[drawn - 1]]; const all = at > t2 - 1.4 || calm;
    const to = all ? [VIEW[0] / 2, k > 1 ? 210 : VIEW[1] / 2 + 20, wide] : at < t1 ? [CX, CY + 20, near] : last ? [(CX + last[2] * 2) / 3, (CY + last[3] * 2) / 3 - 10, Math.max(near, Math.abs(last[2] - CX) * 1.15)] : [CX, CY, near]; eye ||= [...to]; const e = 1 - Math.exp(-dt * 1.9); eye = eye.map((v, i) => v + (to[i] - v) * e); const [x, y, w] = eye; svg.setAttribute('viewBox', `${(x - w / 2).toFixed(1)} ${(y - (w * k) / 2).toFixed(1)} ${w.toFixed(1)} ${(w * k).toFixed(1)}`);
  }
  return { tick(dt) {
    at += dt; look(dt); if (at < t1) return go(0); if (at < t2) { go(1); const n = Math.min(list.length, 1 + Math.floor((at - t1) / LINE)); while (drawn < n) { const k = list[drawn]; const [, , a, b] = PINS.cadarache; const [, , x, y] = PINS[k]; lines.insertAdjacentHTML('beforeend', `<path class="glowline draw" pathLength="1" d="${arc(a, b, x, y)}"/><circle class="gnode" cx="${x}" cy="${y}" r="6"/>`); light(k); drawn += 1; cues.line(); if (drawn === list.length) box.querySelector('.nightmap').classList.add('all'); } return undefined; }
    if (at < t3) { step = 2; const n = Math.min(facts.length, 1 + Math.floor((at - t2) / 1.3)); if (n !== shown) { if (!shown) say(`<h2>${t('we_3')}</h2><ul></ul>`); cap.querySelector('ul').insertAdjacentHTML('beforeend', facts[n - 1]); shown = n; cues.fact(); box.querySelector('.nightmap')?.classList.add('all'); } return undefined; }
    if (at < t4) return go(3); return end();
  }, skip() { if (at < t1) at = t1; else if (at < t2) at = t2; else if (at < t3) at = t3; else end(); } };
}
export const worldRecap = (facts) => `<h2>${t('we_t')}</h2><p>${t('we_d')}</p><ul class="recap">${facts.join('')}</ul><div class="gains">${[['monde', 'we_a'], ['module', 'we_b'], ['visite', 'we_c']].map(([i, k]) => `<span>${ic(i)}${t(k)}</span>`).join('')}</div><button type="button" class="btn main wide" data-a="closemodal">${t('we_go')}</button>`;
export const goodOf = (r) => RES[r].nation;
