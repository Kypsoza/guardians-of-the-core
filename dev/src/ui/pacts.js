// Centrale d'un pays sous contrat : une seule fiche avec le chantier au loin, ce qui le retient, sa décision propre, sa ligne et son directeur.
import { t, num } from '../core/i18n.js';
import * as Pa from '../core/pacts.js';
import * as F from '../core/fret.js';
import * as C from '../core/commands.js';
import { NATIONS, NAT_STEPS } from '../core/atlas.js';
import { meets } from '../core/economy.js';
import { natHelp, INVEST, MAJORITY, TOWNS } from '../core/nations.js';
import { btn, bar, fmtTime, chainTiles } from './panels.js';
import { MODE_ICON, afterBox, brakeText, convoys } from './fret.js';
import { picture } from './pics.js';
import { ic } from './icons.js';
import { terms } from './watch.js';

const low = (r) => t(`r_${r}`).toLowerCase(); const T = (s) => fmtTime(Math.max(1, s)); const name = (land) => t(`nn_${land}`); const whole = (n) => num(Math.floor(n + 1e-6));
export const PACT_ICON = { chine: 'fast', japon: 'alert', coree: 'courant', russie: 'froid', inde: 'eau', usa: 'credits', allemagne: 'maires' };
/** Le frein propre au pays, en une phrase, ou une chaîne vide. */
export function pactWhy(R, land) { const b = Pa.pactBrake(R, land); if (!b) return ''; return t(`pb_${b.k}`, { n: num(Math.round(b.v * 100)), x: b.part && b.part !== 'tout' ? t(`pb_${b.part}`) : t('pb_tout') }); }
const step = (P) => `${Math.min(5, P.step + 1)} / 5`;
export const pactSub = (R, land) => { const P = Pa.pactOf(R, land); return t('na_now', { a: P.step + 1, x: t(`ns_${NAT_STEPS[P.step].id}`) }); };

const costText = (R, d) => { const l = [...(d.cost ? [['credits', d.cost, R.credits]] : []), ...Object.entries(d.mats || {}).map(([r, q]) => [r, q, R.stock[r]])]; return l.length ? `<p class="meta mats">${l.map(([r, q, have]) => `<span class="${have < q ? 'neg' : ''}">${ic(r)}${num(q)}${r === 'credits' ? '' : ` ${low(r)}`}</span>`).join('')}</p>` : ''; };
/** Décision du pays : ce que chaque option coûte et ce qu'elle change, avant de choisir. */
function choice(R, land, P) {
  const st = Pa.decideState(R, land); const head = `<h3 class="ih">${ic(PACT_ICON[land])}<span>${t(`nr_${land}`)}</span></h3><p>${t(`pd_${land}`)}</p>`;
  if (land === 'allemagne') { if (!st) return `${head}<p class="lockt good">${ic('check')}${t('pd_votes')}</p>`; const n = Pa.votesOf(P); return `${head}<div class="hold">${bar(n / MAJORITY)}<b>${t('eu_votes', { n })}</b></div>${TOWNS.map((k) => { const a = P.asks[k]; const [icon, q, have] = a.r ? [a.r, a.q, R.stock[a.r]] : a.cr ? ['credits', a.cr, R.credits] : ['pr', a.pr, R.pr]; return `<div class="vote ${a.ok ? 'ok' : ''}"><span><b>${t(`eu_${k}`)}</b></span>${a.ok ? `<em>${ic('check')}${t('eu_yes')}</em>` : btn('pactgive', `${num(q)}${a.r ? ` ${low(a.r)}` : ''}`, { v: k, cls: `${have >= q ? 'main' : 'soft'} small`, icon, off: have < q })}</div>`; }).join('')}<small>${t('pd_all')}</small>`; }
  if (st === 'fait') return `${head}<p class="lockt good">${ic('check')}${t(`po_${P.opt}`)}</p>${P.pay && P.opt === 'presse' ? `<p class="lack">${t('pd_pay', { n: num(INVEST.presse.back), x: T(P.pay - P.t) })}</p>` : ''}`;
  return `${head}<div class="ways">${Object.entries(Pa.DECIDE[land]).map(([k, d]) => `<div class="way"><b>${t(`po_${k}`)}</b><small>${t(`po_${k}_d`, { n: num(INVEST[k]?.cash || 0) })}</small>${costText(R, d)}${btn('pactpick', t('us_pick'), { v: land, w: k, cls: 'main small', icon: 'check', off: !!C.canPay(R, d.cost || 0, d.mats || {}).error })}</div>`).join('')}</div>`;
}
const away = (R, land, r) => R.manifests.reduce((n, x) => n + (x.to === land && x.leg !== 'retour' ? x.goods[r] || 0 : 0), 0) + F.linesTo(R, land).reduce((n, l) => n + (l.load[r] || 0), 0);
/** Matières de la phase : posé, sur place, en route. */
function needs(R, land, P, st) {
  const K = F.stockOf(R, land); const own = NATIONS[land].res; return `<ul class="need">${Object.entries(st.need).map(([r, q]) => { const got = P.site[r] || 0; const ok = q - got < 0.01; const here = K[r] || 0; const go = away(R, land, r); const more = r === own ? t('pc_own') : [here >= 1 ? t('pc_here', { n: whole(here) }) : '', go >= 1 ? t('pc_go', { n: whole(go) }) : ''].filter(Boolean).join(' · '); return `<li class="${ok ? 'ok' : ''}"><button type="button" data-a="res" data-v="${r}">${ic(r)}<span><b>${t(`r_${r}`)}</b>${bar(got / q)}<small>${t('delivered', { a: whole(got), b: num(q) })}${!ok && more ? ` · ${more}` : ''}</small></span>${ic(ok ? 'check' : 'chevron')}</button></li>`; }).join('')}</ul>`;
}
function director(R, land) {
  const can = C.canRaiseDirector(R, land); if (can.error === 'max') return ''; const mats = Object.entries(C.directorMats(R, land)); return `<h3>${t('fr_dir')}</h3><p class="meta mats"><span>${t('needs_mats')}</span>${mats.map(([r, q]) => `<button type="button" class="${R.stock[r] < q ? 'neg' : ''}" data-a="res" data-v="${r}">${ic(r)}${num(Math.min(q, Math.floor(R.stock[r])))} / ${q}</button>`).join('')}</p><small class="pos">${t('pc_dir', { x: low(NATIONS[land].res), n: num(Math.round((Pa.paceUp(R, land) - 1) * 100)) })}</small><div class="acts">${btn('raise', `${t('dir_up')} · ${num(C.directorPrice(R, land))}`, { v: land, cls: 'soft', icon: 'up', off: !!can.error })}</div>`;
}
/** Fiche complète d'un pays relié par le fret, avant, pendant et après sa centrale. */
export function pactCard(R, land, flag) {
  const st = Pa.pactState(R, land); const P = Pa.pactOf(R, land); const head = (sub, right = '') => `<div class="lhead">${ic(flag)}<div><b>${name(land)}</b><small>${sub}</small></div>${right}</div>`; const pic = (n, part) => picture('pays', land, n, part, t('pc_pic', { x: name(land) }));
  if (st === 'fini') return `<div class="box land nat lit">${head(t('na_done'), ic('check'))}${pic(5, 1)}${afterBox(R, land)}</div>`;
  if (st !== 'cours') return `<div class="box nat">${head(t('pc_start'), `<span class="hard h${NATIONS[land].hard}">${t(`na_h${NATIONS[land].hard}`)}</span>`)}<p class="rule">${ic(PACT_ICON[land])}<span><b>${t(`nr_${land}`)}</b>${t(`pd_${land}`)}</span></p><p class="only">${ic(NATIONS[land].res)}<span><small>${t('na_only')}</small><b>${t(`r_${NATIONS[land].res}`)}</b></span></p><p>${t('pc_d')}</p>${terms('plant')}${natHelp(R, land) < 1 ? `<p class="lockt good">${ic('check')}${t('na_help')}</p>` : ''}${st === 'pret' ? `<div class="acts">${btn('pactgo', t('pc_go2'), { v: land, cls: 'main', icon: 'site' })}</div>` : `<p class="lockt">${ic('cadenas')}${t('lk_starts')}</p>`}</div>`;
  const stage = Pa.pactStage(R, land); const part = Pa.pactPart(R, land); const l = F.mainLine(R, land); const f = F.forecast(R, land); const own = pactWhy(R, land); const wait = f.brake === 'atelier' ? '' : brakeText(R, land, f); const cond = stage.cond ? meets(R, { cond: stage.cond }) : []; const moving = R.manifests.filter((x) => x.to === land); const ask = Pa.decideState(R, land) === 'attend';
  const why = `${own ? `<div class="why warn"><p>${own}</p></div>` : ''}${wait ? `<div class="why warn"><p>${wait}</p>${f.brake === 'matiere' && f.miss ? btn('res', t('show'), { v: f.miss, cls: 'soft small' }) : ''}</div>` : ''}`; const box = choice(R, land, P);
  const due = land === 'chine' ? (P.due > P.t ? `<div class="hold">${bar((P.due - P.t) / Pa.PACT.limit)}<b>${t('ch_left', { x: T(P.due - P.t) })}</b></div>` : `<p class="lack">${t('ch_late')}</p>`) : '';
  return `<div class="box land nat now">${head(pactSub(R, land), `<b class="nw">${num(Math.floor(part * 100))} %</b>`)}${pic(P.step, part)}${bar(part)}${why}${due}${l ? '' : `<div class="acts">${btn('linenew', t('fr_open'), { v: land, cls: 'main', icon: 'convoi' })}</div>`}${ask ? box : ''}<h3>${t('pr_mats')}</h3>${needs(R, land, P, stage)}${cond.length ? `<h3>${t('pr_cond')}</h3><div class="hold">${bar(P.hold / stage.hold)}<b>${T(stage.hold - P.hold)}</b></div><p class="${cond.every((c) => c.ok) ? 'hintt' : 'lack'}">${t('pc_light')}</p>` : `<p class="hintt">${t(`nsd_${stage.id}`)}</p>`}${l ? `<div class="acts">${btn('line', `${t(`fr_${l.mode}`)} · ${num(F.vehicles(R, l))}`, { v: l.id, cls: f.brake === 'transport' ? 'main' : 'soft', icon: MODE_ICON[l.mode] })}</div>${convoys(R, moving)}` : ''}${ask ? '' : box}${director(R, land)}</div>`;
}
/** Ligne courte pour la liste des pays. */
export const pactRow = (R, land, flag) => { const st = Pa.pactState(R, land); const P = Pa.pactOf(R, land); return `<button type="button" class="box nat row" data-a="natsee" data-v="${land}"><div class="lhead">${ic(flag)}<div><b>${name(land)}</b><small>${st === 'cours' ? pactSub(R, land) : st === 'fini' ? t('na_done') : t(`nr_${land}`)}</small></div>${st === 'cours' ? `<b class="nw">${num(Math.floor(Pa.pactPart(R, land) * 100))} %</b>` : st === 'fini' ? ic('check') : `<span class="hard h${NATIONS[land].hard}">${t(`na_h${NATIONS[land].hard}`)}</span>`}</div>${st === 'cours' ? bar(Pa.pactPart(R, land)) : ''}</button>`; };
/** But affiché en haut : le contrat le plus proche de sa prochaine phase. */
export function pactGoal(R, flagOf) { const l = Pa.pactsOn(R); if (!l.length) return null; const k = [...l].sort((a, b) => Pa.pactPart(R, b) - Pa.pactPart(R, a))[0]; const ask = l.find((x) => Pa.decideState(R, x) === 'attend'); const P = Pa.pactOf(R, k); return { icon: flagOf(k), text: `${name(k)} · ${step(P)}`, part: Pa.pactPart(R, k), sub: ask ? t('pc_ask', { x: name(ask) }) : l.length > 1 ? t('pc_more', { n: l.length }) : t(`ns_${NAT_STEPS[P.step].id}`) }; }
