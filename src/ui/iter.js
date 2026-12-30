// Page ITER après le tokamak : batteries, expériences et risques, puis démontage, déchets, terrain rendu. Et la visite du musée.
import { PROJECTS, DECOM_KEYS } from '../core/chapters.js';
import { SHOTS, SHOT_KEYS, WALLS, needOf, STYLES, CELL_MAX, FUND_GOAL, odds, oddsWord, wearOfShot, gainOf, shotBlock, shotOpen, fueled, machineOn, repairCost, repairNeed, repairTime, FILL } from '../core/shots.js';
import { LOW_MAX, HIGH_MAX, parkLeft, siteFree, PARK_COST, PARK_PERK } from '../core/decom.js';
import * as C from '../core/commands.js';
import { t, num } from '../core/i18n.js';
import { whoFace } from './life.js';
import { ic } from './icons.js';
import { btn, bar, sw, fmtTime, paidMove } from './panels.js';
import { currentProject, perkText } from './after.js';
import { prepOn, prepDone } from '../core/crews.js';
import { costLine, prepCard, staffBox } from './crews.js';

const ICON = { allumage: 'soleil', long: 'fast', chaud: 'canicule', glacons: 'froid', chaleur: 'tungstene', equipes: 'monde', tritium: 'tritium', alpha: 'atome', dix: 'trophy', laser: 'visite', marathon: 'fast', tempete: 'mistral', mur: 'paroi', pilote: 'quantique', poire: 'souvenir' };
const wordOf = (n) => { const w = oddsWord(n); return `<span class="odds ${w}">${t(`od_${w}`)}</span>`; };
const left = (s) => (s < 60 ? `${Math.ceil(s)} s` : fmtTime(s));

function batteries(S, id) {
  const I = S.iter; const need = needOf(S, SHOTS[id] ? id : 'allumage'); const mode = I.off ? 'non' : I.mode; const now = S.flow.power.giant || 0; const full = I.charge >= CELL_MAX - 0.5;
  return `<div class="box giant"><b class="ih">${ic('batterie')}<span>${t('bt_t')}</span><em>${num(Math.floor(I.charge))} / ${num(CELL_MAX)}</em></b><span class="cells" style="--need:${(need / CELL_MAX) * 100}%">${bar(I.charge / CELL_MAX, I.charge >= need ? '' : 'soft')}</span><p>${full ? t('bt_full') : now >= 1 ? t('bt_in', { n: num(now) }) : mode === 'douce' ? t('bt_zero') : t('bt_d')}</p><div class="seg">${[...Object.keys(FILL), 'non'].map((k) => `<button type="button" data-a="fillmode" data-v="${k}" aria-pressed="${mode === k}">${t(`bt_${k}`)}</button>`).join('')}</div><p>${t(`bt_${mode}_d`)}</p></div>`;
}
function machine(S) {
  const w = S.iter.wear; const fixing = S.iter.fix > S.time; const need = repairNeed(S); const word = w < 35 ? 'ok' : w < 65 ? 'mid' : 'bad';
  return `<div class="box"><b class="ih">${ic('entretien')}<span>${t('mc_t')}</span><em>${t(`mc_${word}`)}</em></b>${bar(1 - w / 100, w >= 65 ? 'warn' : '')}<p>${fixing ? t('mc_fixing', { x: left(S.iter.fix - S.time) }) : t('mc_wear')}</p>${w >= 1 && !fixing ? `<p class="meta mats">${Object.entries(need).map(([r, q]) => `<button type="button" class="${S.stock[r] < q ? 'neg' : ''}" data-a="res" data-v="${r}">${ic(r)}${num(Math.min(q, Math.floor(S.stock[r])))} / ${q}</button>`).join('')}<span>${ic('fast')}${left(repairTime(S))}</span></p>${btn('mend', `${t('mc_fix')} · ${num(repairCost(S))}`, { cls: w >= 65 ? 'main' : 'soft', icon: 'entretien', off: S.credits < repairCost(S) || Object.keys(need).some((r) => S.stock[r] < need[r]) })}` : ''}</div>`;
}
const fund = (S) => `<div class="box"><b class="ih">${ic('credits')}<span>${t('fd_t')}</span><em>${num(S.iter.fund)} / ${num(FUND_GOAL)}</em></b>${bar(S.iter.fund / FUND_GOAL)}<p>${t('fd_d')}</p></div>`;
export const blockText = (b) => (b.why === 'avant' ? t('sh_after', { x: b.list.map((k) => t(`q_${k}`)).join(', ') }) : b.why === 'outil' ? t('sh_tool', { x: t(b.type) }) : t(`bk_${b.why}`, { n: num(Math.ceil(b.left || 0)) }));
const program = (id) => SHOTS[id].main || id === 'dix' || id === 'allumage';
/** Les deux murs ont tenu : on garde celui que l'on préfère, pour toujours. */
const wallBox = (S) => (!S.iter.done.mur ? '' : S.iter.wall ? `<p class="lockt good">${ic('check')}${t('wl_on', { x: t(`wl_${S.iter.wall}`).toLowerCase() })}</p>` : `<div class="box ask1"><b>${t('wl_t')}</b><p>${t('wl_d')}</p><div class="picks">${Object.keys(WALLS).map((k) => `<button type="button" class="choice" data-a="wall" data-v="${k}"><b>${t(`wl_${k}`)}</b><small>${t(`wl_${k}_d`)}</small></button>`).join('')}</div></div>`);
/** Une expérience : fermée elle tient sur une ligne, ouverte on choisit le risque puis on tire. */
function shotCard(S, id, ui) {
  const I = S.iter; const open = shotOpen(S, id); const on = open && ui.shot === id; const done = I.done[id]; const style = STYLES[ui.style] ? ui.style : 'normal'; const chance = odds(S, id, style);
  const head = `<button type="button" class="shead" data-a="shot" data-v="${id}" aria-expanded="${on}" ${open ? '' : 'disabled'}>${ic(ICON[id])}<span><b>${t(`q_${id}`)}</b><small>${open ? done ? t('sh_done') : t(program(id) ? 'sh_program' : SHOTS[id].help || SHOTS[id].pick ? 'sh_opt' : 'sh_bonus') : blockText({ why: 'avant', list: SHOTS[id].after.filter((k) => !I.done[k]) })}</small></span>${open ? done ? ic('check') : on ? '' : wordOf(chance) : ic('cadenas')}</button>`; if (!on) return `<div class="box shot ${open ? '' : 'off'} ${done ? 'done' : ''}">${head}</div>`;
  const g = gainOf(S, id, style); const b = shotBlock(S, id); const fx = (icon, v, cls = 'up') => `<span class="fx ${cls}">${ic(icon)}${v}</span>`;
  return `<div class="box shot on">${head}<p>${t(`qd_${id}`)}</p><div class="seg">${Object.keys(STYLES).map((k) => `<button type="button" data-a="style" data-v="${k}" aria-pressed="${style === k}">${t(`st_${k}`)}</button>`).join('')}</div><div class="chance"><span>${t('od_t')}</span>${wordOf(chance)}</div><div class="fxs">${fx('credits', `+${num(g.cr)}`)}${fx('pr', `+${num(g.pr)}`)}${fx('trash', `${t('sh_fund')} +${num(g.fund)}`)}${fx('entretien', `${t('sh_wear')} +${wearOfShot(S, id, style)}`, 'dn')}</div>${done ? `<p>${t('sh_again')}</p>` : I.tries[id] ? `<p>${t('sh_try', { n: I.tries[id] })}</p>` : ''}${fueled(S) ? `<p>${t('sh_fuel')}</p>` : ''}${b ? `<p class="lack">${blockText(b)}</p>` : ''}<div class="acts">${btn('fly', t('sh_fly'), { v: id, w: style, cls: 'main', icon: 'hand', off: !!b })}${btn('crewshot', t('sh_crew'), { v: id, w: style, cls: 'soft', icon: 'pop', off: !!b })}</div></div>`;
}
function wasteBox(S) {
  const D = S.decom; const road = D.road > S.time; const go = !road && D.high >= 1; const row = (k, v, max, sub, out) => `<div class="wline"><b>${t(`ws_${k}`)}</b><em>${max ? `${num(Math.floor(v))} / ${max}` : t('ws_out', { n: num(Math.floor(out)) })}</em>${max ? bar(v / max, v / max > 0.8 ? 'warn' : '') : ''}<small>${sub}${max && out >= 1 ? ` ${t('ws_out', { n: num(Math.floor(out)) })}.` : ''}</small></div>`;
  return `<div class="box"><b class="ih">${ic('dechets')}<span>${t('ws_t')}</span></b>${row('normal', 0, 0, t('ws_normal_d'), D.normal)}${row('low', D.low, LOW_MAX, D.low > 2 && S.stock.beton < 0.5 ? `<i class="neg">${t('ws_low_no')}</i>` : t('ws_low_d'), D.boxed)}${row('high', D.high, HIGH_MAX, t('ws_high_d'), D.sent)}${road ? `<p class="lockt">${ic('convoi')}${t('cv_road')}</p>` : `<div class="acts">${btn('convoy', t('cv_go'), { cls: D.high >= HIGH_MAX * 0.6 ? 'main' : 'soft', icon: 'convoi', off: !go })}${btn('convoyauto', t('cv_auto'), { cls: 'soft', off: !go })}</div>`}${D.trips >= 2 ? sw('autoconvoy', D.auto, t('cv_sw'), t('cv_sw_d')) : ''}</div>`;
}
function stepCard(S, id, ui) {
  const p = PROJECTS[id]; const n = DECOM_KEYS.indexOf(id) + 1; const c = C.stepCost(S); const kept = S.shelf?.[id]; const first = n === 1 && !kept && SHOT_KEYS.some((k) => !S.iter.done[k]);
  const go = (w, label) => { const sure = ui.sure === `dm${w}`; const warn = n === 1 && !kept; return btn(warn ? 'dismantle' : 'project', sure ? t('dm_sure') : label, { v: id, w, cls: `${sure ? 'main' : 'soft'} small`, icon: 'play', }); };
  return `<div class="box proj"><small>${t('dm_n', { n })}</small><div class="lhead">${ic('site')}<div><b>${t(`x_${id}`)}</b><small>${t(`xd_${id}`)}</small></div></div>${kept ? go(S.ways[id] || 'a', t('resume')) : `${costLine(S, c)}${first ? `<p class="lack">${t('dm_first')}</p>` : ''}<p class="hintt">${t('dm_pick')}</p>${Object.entries(p.ways).map(([w, o]) => `<div class="way"><b>${t(`way_${id}_${w}`)}</b><p class="meta">${Object.entries(o.need).map(([r, q]) => `<span>${ic(r)}${num(q)}</span>`).join('')}</p><p class="perk">${ic('up')}<span>${perkText(o.perk)}</span></p>${go(w, t('pj_start'))}</div>`).join('')}`}</div>`;
}
function landBox(S) {
  const wait = parkLeft(S); const park = S.decom?.park; return `<div class="box"><b class="ih">${ic('tree')}<span>${t('tr_t')}</span></b><p>${t('tr_d')}</p>${park ? `<p class="lockt good">${ic('check')}${t('tr_on')}</p>` : wait > 0 ? `<p class="lockt">${ic('fast')}${t('tr_wait', { x: fmtTime(Math.max(60, wait)) })}</p>` : `<p class="perk">${ic('up')}<span>${perkText(PARK_PERK)}</span></p>${btn('openpark', `${t('tr_park')} · ${num(PARK_COST)}`, { cls: 'main', icon: 'tree', off: S.credits < PARK_COST })}`}</div>`;
}
export function iterPage(S, ui) {
  if (!S.iter) return `<p class="lockt">${ic('cadenas')}${t('lk_tokamak')}</p>`; const visit = `${paidMove(S)}${btn('goplace', t('it_go'), { v: 'iter', cls: 'soft wide', icon: 'eye' })}${btn('museum', t('mu_go'), { cls: 'soft wide', icon: 'musee' })}`; const over = S.done.includes('derniere'); const next = DECOM_KEYS.find((k) => !S.done.includes(k));
  const decom = () => `${S.project && PROJECTS[S.project].ch === 'demontage' ? currentProject(S) : over && next ? (prepOn(S) && !prepDone(S) ? prepCard(S) : stepCard(S, next, ui)) : ''}`;
  if (machineOn(S)) return `${batteries(S, ui.shot || 'allumage')}${machine(S)}${wallBox(S)}<h3>${t('sh_t')}</h3>${SHOT_KEYS.filter(program).map((k) => shotCard(S, k, ui)).join('')}<h3>${t('sh_opts')}</h3>${SHOT_KEYS.filter((k) => !program(k)).map((k) => shotCard(S, k, ui)).join('')}${fund(S)}${over ? `<h3>${t('dm_t')}</h3><p class="hintt">${t('dm_d')}</p>${decom()}` : ''}${visit}`;
  if (siteFree(S)) return `${landBox(S)}${S.decom.high >= 1 || S.decom.road || S.decom.low >= 1 ? wasteBox(S) : ''}${visit}`;
  return `${hugo(S)}${staffBox(S)}${decom()}${wasteBox(S)}${fund(S)}${visit}`;
}
/** Bilan d'un tir. */
export function shotEnd(S, id, r, stars) {
  const hand = stars == null ? '' : `<p class="hintt">${t('re_hand')}</p><span class="stars">${[1, 2, 3].map((i) => `<i class="${i <= stars ? 'on' : ''}">${ic('etoile')}</i>`).join('')}</span>`; const fx = (icon, v, cls = 'up') => `<span class="fx ${cls}">${ic(icon)}${v}</span>`; const help = r.won && r.first && SHOTS[id].help;
  const body = r.won ? `<div class="fxs mid">${fx('credits', `+${num(r.cr)}`)}${fx('pr', `+${num(r.pr)}`)}${fx('trash', `${t('sh_fund')} +${num(r.fund)}`)}</div>${help ? `<p>${t(`re_${help}`)}</p>` : ''}${r.first && SHOTS[id].pick ? `<p>${t('re_mur')}</p>` : ''}${r.opens ? `<p>${t('re_open', { x: perkText(PROJECTS[r.opens].perk) })}</p>` : ''}${r.opens === 'derniere' ? `<h3>${t('re_end')}</h3><p>${t('re_end_d')}</p>` : ''}` : `<p>${t(`re_${r.why}`)}</p><p>${t('re_learn')}</p><div class="fxs mid">${fx('pr', `+${num(r.pr)}`)}${fx('entretien', `${t('sh_wear')} +${r.worn}`, 'dn')}</div>`;
  return `<h2 class="gend">${t(r.won ? 're_win' : 're_lose')}</h2><p><b>${t(`q_${id}`)}</b></p>${hand}${body}<button type="button" class="btn main wide" data-a="closemodal">${t('re_go')}</button>`;
}
export const FACTS = 8;
/** Musée : pièces gardées, anecdote vraie, et l'histoire de cette partie. */
const told = (S, k) => S.folk?.[k]?.n || (S.folk?.[k]?.done ? 1 : 0); const lea = (S) => told(S, 'lea') >= 3; const hugo = (S) => (told(S, 'hugo') ? `<div class="box folk"><div class="lhead who1"><span class="cf">${whoFace('hugo')}</span><div><small>${t('hu_sign')}</small></div></div></div>` : '');
export function museum(S, n = 0) {
  const parts = SHOT_KEYS.filter((k) => S.iter?.done[k]); if (S.done.includes('d_aimants') && S.ways.d_aimants === 'b') parts.push('bobine'); const clock = (s) => `${Math.floor(s / 3600)} ${t('h')} ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`;
  const name = (k, id) => (k === 'jalon' ? t(`s_${id}`) : k === 'projet' ? t(`x_${id}`) : k === 'parc' ? '' : k === 'expo' ? t(id) : t(`q_${id}`)); const story = [...(S.diary || [])].reverse();
  return `<h2 class="ih">${ic('musee')}<span>${t('mu_t')}</span></h2><div class="why good"><p><b>${t('mu_true')}</b><br>${t(`fa_${n % FACTS}`)}</p></div><button type="button" class="btn soft small" data-a="museum" data-v="${n + 1}">${t('mu_more')}</button>${S.land ? '' : btn('goplace', t('it_mu'), { v: 'iter', cls: 'main small', icon: 'eye' })}<h3>${t('mu_parts')}</h3>${parts.length ? `<div class="gains">${parts.map((k) => `<span>${ic(k === 'bobine' ? 'bobine' : ICON[k])}${t(`mp_${k}`)}</span>`).join('')}</div>` : `<p>${t('mu_none')}</p>`}${lea(S) ? `<h3>${t('mu_echo')}</h3><div class="box folk"><div class="lhead who1"><span class="cf">${whoFace('lea')}</span><div><b>${t('mu_lea')}</b><small>${t('mu_lea_d')}</small></div></div></div>` : ''}<h3>${t('mu_story')}</h3>${S.programs?.works?.e_fusee?.st === 'fini' ? `<p>${t('la_t')}</p><button type="button" class="btn soft" data-a="grandfilm">${ic('espace')}<span>${t('la_again')}</span></button>` : ''}${S.iter?.shots ? `<p>${t('mu_shots', { a: num(S.iter.shots), b: num(S.iter.wins) })}</p>` : ''}${story.length ? `<ul class="rows diary">${story.map(([at, k, id]) => `<li><span>${t(`dy_${k}`, { x: name(k, id) })}</span><b>${clock(at)}</b></li>`).join('')}</ul>` : `<p>${t('mu_first')}</p>`}<button type="button" class="btn main wide" data-a="closemodal">${t('close')}</button>`;
}
