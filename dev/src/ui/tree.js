// Page de recherche : dix arbres. On descend dans l'arbre, une découverte à la fois.
import { TECHS, BRANCHES, STAGES, PROGRAMS, PROGRAMS_FROM } from '../core/data.js';
import * as R from '../core/research.js';
import * as C from '../core/commands.js';
import { t, num } from '../core/i18n.js';
import { ic } from './icons.js';
import { btn, bar, fmtTime } from './panels.js';
import { FAMILIES } from '../core/family.js';
import { effects } from './life.js';
import { markLine } from './marks.js';

const ICON = { ind1: 'usine', ind2: 'usine', ind3: 'usine', aut1: 'convoi', aut2: 'convoi', aut3: 'gear', robots: 'gear', compagnons: 'o', alliages: 'alliage', en1: 'lune', en2: 'courant', en3: 'home', turbines: 'vent', sobriete: 'home2', supra: 'courant', env1: 'air', env2: 'eau', env3: 'air', filtres: 'air', tri2: 'dechets', foret2: 'tree', pluie: 'eau', hab1: 'pop', hab2: 'repas', hab3: 'shop', hab4: 'home4', familles: 'home3', affaires: 'credits', sci1: 'research', sci2: 'research', sci3: 'research', methode: 'livre', quantique1: 'quantique', ouverte: 'savoirs', com1: 'gift', com2: 'etoile', com3: 'stock', luxe: 'trophy', volume: 'stock', filon: 'fer', toits_sol: 'soleil', chaleur_terre: 'canicule', large: 'vent', eau_cycle: 'eau', recyclage: 'dechets', meteo: 'mistral', tr1: 'bus', tr2: 'convoi', tr3: 'credits', deux_contrats: 'gift', tr_elec: 'batterie', tr_vite: 'fast', tr4: 'gare', cu1: 'fete', cu2: 'musee', cu3: 'visite', festival: 'fete', patrimoine: 'hall', cu4: 'monde', sa1: 'sante', sa2: 'pop', biotechno: 'medicaments', sa3: 'sante', sa4: 'sante', bat1: 'livre', beton2: 'beton', bois_maisons: 'bois', toits_verts: 'tree', bat3: 'convoi', bat4: 'home3' };
const parents = (k) => [TECHS[k].after].flat().filter(Boolean); const depth = (k) => (parents(k).length ? 1 + Math.max(...parents(k).map(depth)) : 0);
/** Les découvertes d'une branche rangées par palier ; dans un palier, dans l'ordre de leurs parents pour éviter que les traits se croisent. */
const memo = {};
export function tiers(br) {
  if (memo[br]) return memo[br]; const keys = Object.keys(TECHS).filter((k) => TECHS[k].branch === br); const out = [];
  for (let d = 0; keys.some((k) => depth(k) === d); d += 1) { const above = (k) => (d ? out[d - 1].indexOf(parents(k)[0]) : 0); out.push(keys.filter((k) => depth(k) === d).sort((a, b) => above(a) - above(b) || TECHS[a].at - TECHS[b].at)); }
  return (memo[br] = out);
}
const CAT = { industrie: 'usine', energie: 'courant', environnement: 'tree', habitants: 'pop', sciences: 'research', commerce: 'credits', transports: 'bus', culture: 'fete', sante: 'sante', batiment: 'site' };
const rootOf = (S) => S.root || S; const names = (l) => l.map((k) => t(k)).join(', ');
function why(S, k, st) { const T = TECHS[k]; if (st === 'suite') return t('rt_need', { x: names(parents(k).filter((p) => !S.techs.includes(p))) }); if (st === 'condition') { const { stage, types } = T.if; return stage ? t('rt_stage', { n: stage, x: t(`s_${STAGES[stage - 1].id}`) }) : t('cond_r', { x: types ? types.map((x) => t(x)).join(', ') : t(`${k}_c`) }); } if (st === 'occupe') return t('rt_busy'); if (st === 'points') return t('rt_points', { n: num(Math.ceil(T.pr - S.pr)) }); return ''; }
function card(S, k, ui) {
  const T = TECHS[k]; const st = R.techState(S, k); const n = R.chanceOf(S, k); const sure = ui.sure === `sw${k}`;
  return `<div class="box tcard"><div class="sline">${ic(ICON[k] || 'research')}<b>${t(k)}</b></div><p>${t(`${k}_d`)}</p>${T.perk ? `<div class="fxs">${effects(T.perk)}</div>` : ''}<div class="rsee">${markLine(k, st === 'faite')}</div>${st === 'faite' ? `<p class="ok">${ic('check')}${t('learned')}</p>` : `<div class="tline"><span>${ic('pr')}${num(st === 'fermee' ? T.pr * R.REOPEN : T.pr)}</span><span>${t('rt_time', { n: num(Math.max(1, T.min / R.studySpeed(S))) })}</span>${n < 1 ? `<span class="risk">${t('rt_risk', { x: t(`rk_${R.wordOf(n)}`) })}</span>` : ''}</div>${n < 1 ? `<small>${t('rt_risk_d')}</small>` : ''}${T.x && st !== 'fermee' ? `<small>${t('rt_or', { x: t(T.x) })}</small>` : ''}${st === 'fermee' ? `<p class="lockt">${ic('cadenas')}${t('rt_shut', { x: t(T.x) })}</p>${sure ? `<small>${t('rt_switch_d')}</small>` : ''}${btn('switch', t('rt_switch'), { v: k, cls: 'soft', off: S.pr < T.pr * R.REOPEN || !!rootOf(S).study, icon: 'pr' })}` : st === 'cours' ? '' : st === 'prete' ? btn('learn', t('rt_go'), { v: k, cls: 'main wide' }) : `<p class="lockt">${ic('cadenas')}${why(S, k, st)}</p>`}`}</div>`;
}
function now(S) { const Q = rootOf(S).study; if (!Q) return ''; const left = Q.left / R.studySpeed(S); return `<div class="box study"><div class="sline">${ic(ICON[Q.id] || 'research')}<b>${t(Q.id)}</b><em>${t('rt_left', { x: left > 60 ? fmtTime(left) : `${num(Math.ceil(left))} s` })}</em></div>${bar(1 - Q.left / Q.all)}${rootOf(S).speed ? '' : `<p class="lockt">${ic('pause')}${t('rt_pause')}</p>${btn('speed', t('play'), { v: 1, cls: 'main wide', icon: 'play' })}`}${R.studySpeed(S) >= 2 ? `<small>${t('rt_fast')}</small>` : ''}${btn('dropstudy', t('rt_drop'), { cls: 'soft small' })}</div>`; }
/** Ce qui s'écrit sous le nom : l'état d'une découverte en un mot, ou son prix. */
function tag(S, k, st) {
  if (st === 'faite') return t('rn_done'); if (st === 'cours') return t('rn_run'); if (st === 'fermee') return t('rn_shut'); const x = TECHS[k].x;
  if (st === 'suite' || st === 'condition') return x && !S.techs.includes(x) ? t('rn_or', { x: t(x) }) : t('rn_locked');
  return `${t('rn_pts', { n: num(TECHS[k].pr) })}${x && !S.techs.includes(x) ? ` · ${t('rn_or', { x: t(x) })}` : ''}`;
}
/** Page de recherche : un onglet par branche, trois paliers de gauche à droite (de haut en bas sur un écran étroit). */
export function researchPanel(S, ui = {}) {
  const L = rootOf(S); const lab = L.buildings.some((b) => b.type === 'labo'); const known = (x) => BRANCHES.includes(x) || FAMILIES.some((f) => f.branch === x); const br = known(ui.tree) ? ui.tree : L.study && !ui.tree ? TECHS[L.study.id].branch : BRANCHES[0]; const jobs = !BRANCHES.includes(br); const cols = tiers(br); const keys = cols.flat();
  const ready = keys.filter((k) => R.techState(S, k) === 'prete'); const pick = keys.includes(ui.tech) ? ui.tech : keys.includes(L.study?.id) ? L.study.id : ready[0] || keys.find((k) => !S.techs.includes(k)) || keys[0];
  // Place de chaque carte en affichage large : une colonne par palier, centrée en hauteur.
  const STEP = 68; const HIGH = 58; const most = Math.max(...cols.map((c) => c.length), 3); const H = 30 + most * STEP; const at = {};
  cols.forEach((c, i) => c.forEach((k, j) => { at[k] = { c: i, y: Math.round(30 + ((most - c.length) * STEP) / 2 + j * STEP) }; }));
  const lines = keys.flatMap((k) => parents(k).map((p) => { const a = at[p]; const b = at[k]; const x1 = a.c * 100 + 91.5; const x2 = b.c * 100 + 9; const y1 = a.y + HIGH / 2; const y2 = b.y + HIGH / 2; const m = (x1 + x2) / 2; return `<path class="${S.techs.includes(p) ? 'on' : ''}" d="M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}"/>`; })).join('');
  const node = (k) => { const st = R.techState(S, k); return `<button type="button" class="rn ${st}" style="--c:${at[k].c};--y:${at[k].y}px" data-a="tech" data-v="${k}" aria-pressed="${k === pick}">${ic(ICON[k] || (TECHS[k].fam ? 'up' : 'research'))}<span><b>${t(k)}</b><small>${tag(S, k, st)}</small></span>${TECHS[k].risk && st !== 'faite' ? '<em>?</em>' : ''}</button>`; };
  const open = S.stage >= PROGRAMS_FROM && ui.tree === 'programmes';
  const progs = !open ? '' : `<h3>${t('progs')}</h3><p class="hintt">${t('progs_d')}</p>${Object.keys(PROGRAMS).map((k) => { const n = L.prog[k] || 0; const c = C.programCost(L, k); const g = (x) => num(x * PROGRAMS[k] * 100); return `<div class="tech ${S.pr >= c ? 'prete' : 'points'}"><div><b>${t(`g_${k}`, { n: g(n) })}</b><small>${t('prog_next', { n: n + 1, g: g(n + 1) })}</small></div>${btn('program', num(c), { v: k, cls: S.pr >= c ? 'main' : 'soft', off: S.pr < c, icon: 'pr' })}</div>`; }).join('')}`;
  const dot = (b) => tiers(b).flat().some((k) => R.techState(S, k) === 'prete');
  const tabs = jobs ? FAMILIES.map((f) => ['tree', f.branch, t(`b_${f.branch}`), f.icon, dot(f.branch)]) : BRANCHES.map((b) => ['tree', b, t(`b_${b}`), CAT[b], dot(b)]);
  const views = `<div class="seg rviews">${[[BRANCHES[0], 'rn_town', !jobs], [FAMILIES[0].branch, 'rn_jobs', jobs]].map(([v, name, on]) => `<button type="button" data-a="tree" data-v="${v}" aria-pressed="${on}">${t(name)}</button>`).join('')}</div>`;
  return { tall: true, title: t('research'), tabs, cols: jobs ? 4 : 5, tab: open ? '' : br, body: `<div class="rwrap${jobs ? ' jobs' : ''}">${views}<div class="lead"><span class="big">${ic('pr')}${num(Math.floor(S.pr))}</span><span>${t('rp_rate', { n: num(L.flow.pr + (S.land ? S.flow.pr : 0)) })}${L.study ? '' : ` · ${t('rt_none')}`}</span></div>${lab ? '' : `<div class="why"><p>${t('rp_none')}</p></div>`}${open ? progs : `<div class="rmain"><div class="rtree" style="--h:${H}px"><svg viewBox="0 0 300 ${H}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${cols.map((c, i) => `<div class="tier"><h4 style="--c:${i}">${t('rn_tier', { n: ['I', 'II', 'III', 'IV'][i] })}</h4>${c.map(node).join('')}</div>`).join('')}</div><div class="rside">${now(S)}${L.study?.id === pick ? '' : card(S, pick, ui)}</div></div>`}${S.stage < PROGRAMS_FROM ? '' : btn('tree', t(open ? 'rn_back' : 'progs'), { v: open ? br : 'programmes', cls: 'soft small' })}</div>` };
}
