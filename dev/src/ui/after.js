// Écrans de la suite du jeu : projets après le tokamak, reconversion, équipe, monuments, mode test.
import { nationsPart } from './nations.js';
import { nationsOpen } from '../core/nations.js';
import { BUILDINGS, RES, LANDS, STAGES } from '../core/data.js';
import { PROJECTS, PROJECT_KEYS, CHAPTERS, DECOM_KEYS, ALTS, NEAR, CREW, CREW_KEYS, CREW_MAX, crewGain, crewPrice } from '../core/chapters.js';
import { SHOT_KEYS } from '../core/shots.js';
import * as E from '../core/economy.js';
import * as C from '../core/commands.js';
import { makerOf } from '../core/goals.js';
import { t, num, signed } from '../core/i18n.js';
import { ic } from './icons.js';
import { soilBox, robotLine } from './gaps.js';
import { callsOpen } from '../core/tests.js';
import { paceLine } from './crews.js';
import { crewFace } from './faces.js';
import { btn, bar, matRow, sw } from './panels.js';

const minus = (k) => k === 'charges' || k === 'equipe'; // un gain qui se lit en moins
/** Avantage durable écrit en clair : « Recherche +20 % ». */
export const perkText = (p) => Object.entries(p || {}).map(([k, v]) => k === 'joie' ? `${t('k_joie')} ${v < 0 ? '−' : '+'}${num(Math.abs(v))}` : `${t(`k_${k}`)} ${minus(k) ? '−' : '+'}${num(v * 100)} %`).join(', ');
const gain = (p) => `<p class="perk">${ic('up')}<span>${perkText(p)}</span></p>`;
const ICON = { essais: 'research', projets: 'monde', villes: 'home4', releve: 'courant', demontage: 'site' };
const OWN = { d_vider: 'eau', d_coeur: 'atome', d_aimants: 'bobine', d_froid: 'froid', d_batiments: 'beton', d_terrain: 'tree', continuite: 'entretien', matiere: 'dechets', coordination: 's', derniere: 'pr', solaris: 'home3', ferrum: 'acier', verde: 'tree', nova: 'savoirs', releve: 'courant' };
export const projectIcon = (id) => PROJECTS[id].land || OWN[id] || ICON[PROJECTS[id].ch];
const goods = (need) => `<p class="meta">${Object.entries(need).map(([r, q]) => `<span>${ic(r)}${num(q)}</span>`).join('')}</p>`;
/** Une condition, en clair, avec où elle en est si on la mesure. */
function condRow(S, c, live) {
  const label = c.k === 'serv' ? t('cd_serv', { x: t(`v_${c.s}`), n: num(c.v * 100) }) : c.k === 'margin' ? t('cd_margin', { x: t(`v_${c.s}`), n: num(c.v) }) : c.k === 'net' ? t('cd_net', { n: num(c.v) }) : c.k === 'job' ? t('cd_job', { n: num(c.v) }) : c.k === 'cov' ? t('cd_cov', { n: num(c.v * 100) }) : c.k === 'dech' ? t('cd_dech') : c.k === 'sol' ? t('cd_sol') : t('cd_clean');
  const icon = c.s || { net: 'credits', job: 's', cov: 'savoirs', clean: 'air', dech: 'dechets', sol: 'tree' }[c.k]; if (!live) return `<li>${ic(icon)}<span>${label}</span></li>`;
  const pct = c.k === 'serv' || c.k === 'cov'; const now = c.k === 'sol' ? '' : c.k === 'dech' ? (c.ok ? '' : t('cd_dech_no')) : c.k === 'clean' ? (c.ok ? '' : t('cd_clean_v', { n: c.now })) : t('cd_now', { n: pct ? `${c.now > 8 ? '∞' : num(Math.floor(c.now * 100))} %` : num(Math.floor(c.now)) });
  const cure = { serv: { a: 'open', v: 'services' }, margin: { a: 'open', v: 'services' }, net: { a: 'open', v: 'bilan' }, job: { a: 'open', v: 'habitants' }, cov: { a: 'open', v: 'habitants' }, clean: { a: 'open', v: 'services' } }[c.k];
  return `<li class="${c.ok ? 'ok' : 'no'}">${ic(icon)}<span>${label}<small>${now}</small></span>${c.ok ? ic('check') : !cure ? ic('close') : btn(cure.a, t('x_open'), { v: cure.v, cls: 'soft small' })}</li>`;
}
export function currentProject(S) {
  const p = E.stageOf(S); if (!p?.ch) return ''; const id = p.id; const live = E.meets(S, p); const held = (S.hold || 0) / p.hold; const own = p.land && E.placeOf(S, p) !== S;
  const rows = Object.entries(p.need).map(([r, q]) => matRow(S, r, q, Math.min(q, S.site[r] || 0))).join('');
  return `<div class="stage">${soilBox(S)}<small>${t('pj_now')}</small><h2 class="ih">${ic(projectIcon(id))}<span>${t(`x_${id}`)}</span></h2><p>${t(`xd_${id}`)}</p>${p.ways ? `<p class="hintt">${t(`way_${id}_${S.ways[id] || 'a'}`)}</p>` : ''}<h3>${t('pj_mats')}</h3><ul class="need">${rows}</ul><h3>${t('pj_hold')}</h3><div class="hold">${bar(held, held >= 1 ? '' : live.every((c) => c.ok) ? '' : 'warn')}<b>${num(Math.floor((S.hold || 0) / 60))} / ${num(p.hold / 60)} min</b></div>${held >= 1 ? '' : `<ul class="conds">${live.map((c) => condRow(S, c, true)).join('')}</ul>`}<p class="hintt">${t('pj_hold_d', { n: num(p.hold / 60) })}${p.land && p.land !== 'france' ? ` ${t(own ? 'pj_self' : 'pj_dir')}` : ''}</p>${p.ch === 'demontage' ? `${paceLine(S)}${robotLine(S)}` : ''}${gain(p.perk)}<p class="fore">${p.credits ? t('reward', { a: num(p.credits), b: p.pr }) : `+${num(p.pr)} ${t('pr')}`}</p>${sw('feed', S.feedSite, t('feed'), t('feed_d'))}</div>`;
}
function projectCard(S, id) {
  const p = PROJECTS[id]; const st = C.projectState(S, id); const name = t(`x_${id}`);
  if (st === 'fini') return `<div class="tech faite"><span class="pi">${ic(projectIcon(id))}</span><div><b>${name}</b><small>${perkText(p.ways ? p.ways[S.ways[id] || 'a'].perk : p.perk)}</small></div><span class="ok">${ic('check')}${t('pj_done')}</span></div>`;
  if (st === 'ferme') return `<div class="tech condition"><span class="pi">${ic(projectIcon(id))}</span><div><b>${name}</b><em>${t(p.after ? 'lk_after' : 'lk_land')}</em></div></div>`; if (st === 'cours') return '';
  const kept = S.shelf?.[id]; const ways = p.ways && !kept ? `<p class="hintt">${t('pj_way')}</p>${Object.entries(p.ways).map(([w, o]) => `<div class="way"><b>${t(`way_${id}_${w}`)}</b>${goods(o.need)}${gain(o.perk)}${btn('project', t('pj_start'), { v: id, w, cls: 'main small', icon: 'play' })}</div>`).join('')}` : `${goods(p.ways ? p.ways[S.ways[id] || 'a'].need : p.need)}${gain(p.ways ? p.ways[S.ways[id] || 'a'].perk : p.perk)}<div class="acts">${btn('project', t(kept ? 'resume' : 'pj_start'), { v: id, w: 'a', cls: S.project ? 'soft' : 'main', icon: 'play' })}</div>`;
  return `<div class="box proj"><div class="lhead">${ic(projectIcon(id))}<div><b>${name}</b><small>${t(`xd_${id}`)}</small></div></div><ul class="conds">${p.cond.map((c) => condRow(S, c, false)).join('')}</ul>${ways}</div>`;
}
const lockText = (l) => t(`lk_${l.why}`, { n: l.n });
export function projectsPage(S) {
  const end = S.done.includes('releve'); const head = S.project && PROJECTS[S.project].ch !== 'demontage' ? currentProject(S) : end ? `<div class="why good"><p><b>${t('pj_all')}</b><br>${t('pj_all_d')}</p></div>` : `<div class="why"><p>${t('pj_pick')}</p></div>`;
  const far = nationsOpen(S); const list = far ? ['projets', ...CHAPTERS.filter((c) => c !== 'projets')] : CHAPTERS; return `${far && !S.project && !end ? '' : head}${list.map((ch) => { const lock = C.chapterLock(S, ch); const title = `<h3>${t(`ch_${ch}`)}</h3>`; if (lock) return `${title}<p class="lockt">${ic('cadenas')}${lockText(lock)}</p>`; if (ch === 'essais' || ch === 'demontage') { const all = ch === 'essais' ? SHOT_KEYS.length : DECOM_KEYS.length; const n = ch === 'essais' ? SHOT_KEYS.filter((k) => S.iter?.done[k]).length : DECOM_KEYS.filter((k) => S.done.includes(k)).length; return `${title}<div class="acts">${btn('spage', `${t('pg_iter')} · ${n} / ${all}`, { v: 'iter', cls: n === all ? 'soft' : 'main', icon: 'site' })}</div>`; } if (ch === 'projets') return title + nationsPart(S); const l = PROJECT_KEYS.filter((k) => PROJECTS[k].ch === ch); const rank = (k) => ({ pret: 0, cours: 0, ferme: 1, fini: 2 }[C.projectState(S, k)]); return title + l.sort((a, b) => rank(a) - rank(b)).map((k) => projectCard(S, k)).join(''); }).join('')}${S.decom ? '' : `<div class="acts">${btn('film', t('fin_again'), { cls: 'soft', icon: 'play' })}</div>`}`;
}
/** Ligne ajoutée à la fiche d'un pays une fois le tokamak terminé. */
export function missionLine(R, land) { if (R.stage < STAGES.length) return ''; const id = PROJECT_KEYS.find((k) => PROJECTS[k].land === land); const st = C.projectState(R, id); return `<p class="lockt">${ic(st === 'fini' ? 'check' : 'target')}${t(`x_${id}`)}${st === 'fini' ? ` · ${t('pj_done')}` : ''}</p>`; }

// --- Fiche d'un bâtiment : recette, voisinage, responsable, monument
const recipe = (d) => `${Object.entries(d.in || {}).map(([r, q]) => `${ic(r)}${q}`).join(' ')} ${ic('chevron')} ${Object.entries(d.out).map(([r, q]) => `${ic(r)}${q}`).join(' ')}<br>${Object.entries(d.use || {}).map(([k, q]) => `${ic(k)}${q}`).join(' ')} ${Object.entries(d.jobs).map(([k, q]) => `${ic(k)}${q}`).join(' ')}`;
export function extras(S, b, ui) {
  const d = BUILDINGS[b.type]; let h = ''; if (d.monument) return `<div class="box"><b>${t('mon_perk')}</b>${gain(d.perk)}</div>`; if (d.perk) h = `<div class="box"><b>${t('mon_perk')}</b>${gain(d.perk)}</div>`;
  if (ALTS[b.type]) {
    const a = ALTS[b.type]; const open = C.altOpen(S, b.type); if (!open) h += `<p class="lockt">${ic('cadenas')}${t('alt_lock', { x: t(a.tech) })}</p>`;
    else { const o = { ...d, ...a }; const f = ui.alt; h += `<div class="box"><b>${t('alt_t')}</b><div class="recipes">${[['0', t('alt_std'), d], ['1', t(`alt_${b.type}`), o]].map(([v, n, x]) => `<button type="button" data-a="alt" data-v="${b.id}" data-w="${v}" aria-pressed="${!!b.alt === (v === '1')}"><b>${n}</b><span>${recipe(x)}</span></button>`).join('')}</div>${f ? `<p>${t('alt_same', { a: signed(S.flow.net), b: signed(f.after ?? f.net) })}</p>` : ''}</div>`; }
  }
  if (d.out && !d.partner && d.cat !== 'pays') h += `<p class="lockt ${b.near ? 'good' : ''}">${ic(b.near ? 'check' : 'target')}<span>${b.near ? t('near_d', { n: num(b.near * NEAR.gain * 100) }) : t('near_no', { n: num(NEAR.gain * 100) })}</span></p>`;
  if (!S.land) {
    const able = CREW_KEYS.filter((k) => C.canLead(k, b)); const boss = b.who && S.crew[b.who] ? b.who : null; const free = able.filter((k) => S.crew[k] && k !== boss);
    if (able.length && (boss || free.length || able.some((k) => C.crewState(S, k) === 'pret'))) h += `<div class="box"><b>${t('crew_t')}</b>${boss ? `<div class="boss"><span class="cf">${crewFace(boss)}</span><span><b>${t(boss)}</b><small>+${num(crewGain(S.crew[boss].lvl) * 100)} %</small></span>${btn('assign', t('crew_leave'), { v: boss, w: 0, cls: 'soft small' })}</div>` : `<p>${t('crew_none', { n: num(crewGain(1) * 100) })}</p>`}${free.length ? `<div class="bosses">${free.map((k) => { const at = S.buildings.find((x) => x.who === k); return `<button type="button" data-a="assign" data-v="${k}" data-w="${b.id}"><span class="cf">${crewFace(k)}</span><span><b>${t(k).split(',')[0]}</b><small>+${num(crewGain(S.crew[k].lvl) * 100)} %${at ? ` · ${t(at.type)}` : ''}</small></span></button>`; }).join('')}</div>` : boss ? '' : btn('open', t('crew_go'), { v: 'responsables', cls: 'soft small' })}</div>`;
  }
  return h;
}
export function crewPage(S) {
  return `<p class="hintt">${t('crew_d')}</p>${CREW_KEYS.filter((k) => S.crew[k] || !CREW[k].expert).map((k) => {
    const st = C.crewState(S, k); const m = S.crew[k]; const at = S.buildings.find((b) => b.who === k); const field = t('crew_field', { x: CREW[k].cat.map((c) => t(`cat_${c}`)).join(', ') });
    return `<div class="order crew ${st}"><span class="cf">${crewFace(k)}</span><div><b>${t(k)}</b><small>${field}</small>${m ? `<small><b>${t('crew_lvl', { n: m.lvl })}</b> · ${t('crew_gain', { n: num(crewGain(m.lvl) * 100) })}</small><small>${at ? t('crew_at', { x: t(at.type) }) : t('crew_free')}</small>` : `<small>${st === 'pret' ? t('crew_gain', { n: num(crewGain(1) * 100) }) : t('crew_from', { n: CREW[k].from })}</small>`}</div><div class="cb">${m ? `${m.lvl < CREW_MAX ? btn('train', num(crewPrice(m.lvl)), { v: k, cls: 'soft small', icon: 'pr', off: S.pr < crewPrice(m.lvl) }) : ''}${at ? btn('select', t('show'), { v: at.id, cls: 'soft small' }) : ''}` : st === 'pret' ? btn('hire', num(CREW[k].cost), { v: k, cls: S.credits >= CREW[k].cost ? 'main small' : 'soft small', icon: 'credits', off: S.credits < CREW[k].cost }) : ic('cadenas')}</div></div>`;
  }).join('')}`;
}
/** La recherche qui ouvre ce bâtiment, quand c'est la seule chose qui manque : on peut alors y aller d'un toucher. */
export function techNeed(S, k) { const d = BUILDINGS[k]; return d.tech && !d.after && !(d.expo && S.stage >= d.from) && S.stage >= (d.from || 0) && !(S.root || S).techs.includes(d.tech) ? d.tech : ''; }
/** Pourquoi un bâtiment n'est pas encore au catalogue. */
export function laterText(S, k) { const d = BUILDINGS[k]; if (d.expo && S.stage >= d.from) return String(d.year); if (d.after) return t(d.after.startsWith('d_') ? 'pl_later' : 'mon_after'); if (S.stage < (d.from || 0)) return t('soon_n', { n: d.from }); if (d.tech && !(S.root || S).techs.includes(d.tech)) return t('e_recherche', { x: t(d.tech) }); return d.monument ? t('mon_with', { x: t(d.monument) }) : t('soon'); }
/** Aide pendant la pose : voisins utiles à cet endroit. */
export function nearHint(S, p) { const l = C.nearBy(S, { id: 0, ...p }); return l.length ? t('near_here', { n: num(Math.min(NEAR.max, l.length) * NEAR.gain * 100), x: [...new Set(l.map((b) => t(b.type).toLowerCase()))].slice(0, 2).join(', ') }) : ''; }

// --- Mode test
const CALL_ICON = { choix: 'i', jeu: 'jeu', habitant: 'o', chat: 'chat', marchand: 'port', prix: 'credits', vague: 'marche_haut', promesse: 'hand', election: 'hall', defi: 'trophy', crise: 'alert', evenement: 'fete', expo: 'monument' };
export const TOWNS = ['debut', 'pays', 'anneau', 'plasma', 'apres', 'reconversion', 'villes', 'nations', 'releve'];
export function testPage(S, ui) {
  const on = S.slot === 'test'; const card = (a, k, icon) => `<button type="button" class="card row" data-a="${a}" data-v="${k}"><span class="ct"><b>${t(`tw_${k}`)}</b><small>${t(`tw_${k}_d`)}</small></span>${ic(icon)}</button>`;
  return `<p class="hintt">${t('test_d')}</p>${btn('device', t('dv_t'), { cls: 'main wide', icon: 'play' })}<p class="hintt">${t('dv_d')}</p>${ui.probe?.hosted ? btn('devlive', t(ui.live ? 'dv_live_on' : 'dv_live'), { cls: `${ui.live ? 'main' : 'soft'} wide`, icon: ui.live ? 'check' : 'up' }) : ''}${btn('book', t('test_book'), { cls: 'soft wide', icon: 'check' })}${on ? `<h3>${t('test_tools')}</h3><div class="tools2">${btn('speed', t('test_fast'), { v: S.speed === 10 ? 1 : 10, cls: S.speed === 10 ? 'main' : 'soft', icon: 'fast' })}${[['cash', 'credits'], ['pr', 'pr'], ['mats', 'stock'], ['stage', 'check'], ['season', 'tree']].map(([k, i]) => btn('cheat', t(`test_${k}`), { v: k, cls: 'soft', icon: i })).join('')}</div>${callsOpen(S).length ? `<h3>${t('test_calls')}</h3><p class="hintt">${t('test_calls_d')}</p><div class="tools2">${callsOpen(S).map((k) => btn('callnow', t(`tc_${k}`), { v: k, cls: 'soft', icon: CALL_ICON[k] })).join('')}</div>` : ''}${btn('campaign', t('back_campaign'), { cls: 'soft wide', icon: 'back' })}` : ''}<h3>${t('test_towns')}</h3><p class="hintt">${t('test_towns_d')}</p>${!on && ui.hasTest ? btn('testresume', t('test_resume'), { cls: 'soft wide', icon: 'play' }) : ''}<div class="trials">${TOWNS.map((k) => card('town', k, 'chevron')).join('')}</div>`;
}
