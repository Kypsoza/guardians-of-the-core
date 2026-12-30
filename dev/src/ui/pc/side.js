// Interface PC, panneau de droite : les objectifs quand rien n'est choisi, et ce que la fiche d'un bâtiment ou d'une ressource ajoute.
import * as C from '../../core/commands.js';
import * as E from '../../core/economy.js';
import { t, num } from '../../core/i18n.js';
import { missions } from '../../core/missions.js';
import { openMap } from '../../core/ten.js';
import { ic } from '../icons.js';
import { pi } from './icons.js';
import { hint } from '../advice.js';

const one = (n) => num(n, Math.abs(n) < 10 ? 1 : 0);

/** État d'un bâtiment en un mot, et sa part de la capacité. */
export function health(S, b) {
  const d = E.def(b); const f = S.flow.b.get(b.id); const r = Object.keys(d.out || {})[0];
  const cap = r ? E.capOf(S, b) : 0; const part = f && cap > 0 ? Math.min(1, f.rate / cap) : null;
  const demand = !!f && f.causes.length > 0 && f.causes.every((c) => c.k === 'demande');
  if (b.paused) return { cls: 'off', icon: 'pause', label: t('pc_h_pause'), part, cap, r };
  if (b.far) return { cls: 'bad', icon: 'route', label: t('pc_h_road'), part, cap, r };
  if (b.susp || b.trip || b.hurt) return { cls: 'bad', icon: 'alert', label: t('pc_h_stop'), part, cap, r };
  if (part === null || part >= 0.98 || demand) return { cls: 'ok', icon: 'check', label: t('pc_h_ok'), part, cap, r };
  if (part > 0.01) return { cls: 'warn', icon: 'alert', label: t('pc_h_slow'), part, cap, r };
  return { cls: 'bad', icon: 'alert', label: t('pc_h_stop'), part, cap, r };
}

/** En tête de fiche : état, bâtiment précédent et suivant du même type, épingle, puis la chaîne entrées → sorties. */
export function buildingTop(S, b, pinnedId) {
  const d = E.def(b); const h = health(S, b); const f = S.flow.b.get(b.id);
  const same = S.buildings.filter((x) => x.type === b.type); const i = same.findIndex((x) => x.id === b.id);
  const nav = same.length > 1 ? `<span class="pcnav"><button type="button" data-a="select" data-v="${same[(i - 1 + same.length) % same.length].id}" aria-label="${t('pc_prev')}">${pi('chevl')}</button><b>${num(i + 1)}/${num(same.length)}</b><button type="button" data-a="select" data-v="${same[(i + 1) % same.length].id}" aria-label="${t('pc_next')}">${pi('chev')}</button></span>` : '';
  const head = `<div class="pchead"><span class="pcstate ${h.cls}">${ic(h.icon)}${h.label}</span>${nav}<button type="button" class="pcpinb" data-a="pc-card" data-v="${b.id}" aria-pressed="${pinnedId === b.id}" aria-label="${t('pc_card')}" title="${t('pc_card')}">${pi('pin')}</button></div>`;
  if (!h.r) return { chain: false, html: head };
  const out = d.out[h.r]; const rate = f?.rate || 0;
  const flow = (r, got, need, kind) => {
    const stock = S.stock[r] || 0; const miss = kind === 'in' && stock < 1 && got < need - 0.05;
    return `<button type="button" class="pcflow ${miss ? 'miss' : ''}" data-a="res" data-v="${r}">${ic(r)}<span><b>${t(`r_${r}`)}</b><small>${t('pc_stock')} ${num(Math.floor(stock))}${miss ? ` · ${t('pc_miss')}` : ''}</small></span><em>${one(got)}<small> / ${one(need)} ${t('permin')}</small></em>${pi('chev')}</button>`;
  };
  const ins = Object.entries(d.in || {}).map(([r, q]) => flow(r, (q / out) * rate, (q / out) * h.cap, 'in'));
  const outs = Object.keys(d.out).map((r) => flow(r, (d.out[r] / out) * rate, (d.out[r] / out) * h.cap, 'out'));
  const facts = `<div class="pcfacts"><div><small>${t('pc_yield')}</small><b class="${h.cls}">${num(Math.round((h.part || 0) * 100))} %</b></div><div><small>${t('h_made')}</small><b>${one(rate)} <i>${t('permin')}</i></b></div><div><small>${t('pc_stock')}</small><b>${num(Math.floor(S.stock[h.r] || 0))}</b></div></div>`;
  return { chain: true, html: `${head}${facts}<div class="pcchain">${ins.join('')}${ins.length ? `<div class="pcarrow">${pi('chevd')}</div>` : ''}${outs.join('')}</div>` };
}

/** Sur la fiche d'une ressource : qui la produit et qui l'emploie, chacun à localiser. */
export function resourceExtra(S, r) {
  const group = (match) => S.buildings.filter((b) => match(E.def(b)));
  const list = (title, l) => `<h3>${title} · ${num(l.length)}</h3>${l.length ? `<ul class="pcwho">${l.slice(0, 12).map((b) => { const h = health(S, b); return `<li><button type="button" data-a="pc-locate" data-v="${b.id}">${ic(h.icon)}<span><b>${t(b.type)}</b><small class="${h.cls}">${h.label}${h.part !== null ? ` · ${num(Math.round(h.part * 100))} %` : ''}</small></span>${ic('eye')}</button></li>`; }).join('')}${l.length > 12 ? `<li class="more">${t('pc_others', { n: num(l.length - 12) })}</li>` : ''}</ul>` : `<p class="hintt">${t('nothing')}</p>`}`;
  return `${list(t('pc_makers'), group((d) => d.out?.[r]))}${list(t('pc_users'), group((d) => d.in?.[r]))}`;
}

// --- Cloche : ce qui freine des bâtiments en ce moment, regroupé par cause
const CAUSE = { travail: ['pc_c_staff', 'warn'], intrant: ['pc_c_input', 'warn'], courant: ['pc_c_power', 'warn'], eau: ['pc_c_water', 'warn'], entretien: ['pc_c_wear', 'warn'], usure: ['pc_c_wear', 'warn'], fuel: ['pc_c_fuel', 'warn'], place: ['pc_c_full', 'info'], coffre: ['pc_c_full', 'info'] };
export function troubles(S) {
  const out = new Map();
  for (const b of S.buildings) {
    if (b.paused || E.def(b).homes) continue;
    let key = null;
    if (b.far) key = ['pc_c_road', 'bad'];
    else if (b.hurt || b.trip || b.susp || b.dry) key = ['pc_c_stop', 'bad'];
    else { const f = S.flow.b.get(b.id); const c = f?.causes.find((x) => CAUSE[x.k]); if (c && health(S, b).cls !== 'ok') key = CAUSE[c.k]; }
    if (!key) continue;
    if (!out.has(key[0])) out.set(key[0], { key: key[0], cls: key[1], list: [] });
    out.get(key[0]).list.push(b);
  }
  const rank = { bad: 0, warn: 1, info: 2 };
  return [...out.values()].sort((a, b) => rank[a.cls] - rank[b.cls] || b.list.length - a.list.length);
}
export function bellTop(S) {
  const list = troubles(S); if (!list.length) return '';
  return `<div class="pcalerts"><h3>${t('pc_now')}</h3>${list.map((g) => `<details class="${g.cls}" data-f="${g.key}"><summary>${ic(TONE[g.cls][0])}<span><small>${t(TONE[g.cls][1])}</small><b>${t(g.key)}</b></span><em>${num(g.list.length)}</em>${pi('chevd')}</summary><ul>${g.list.slice(0, 15).map((b) => `<li><span>${t(b.type)}</span><button type="button" class="btn soft small" data-a="pc-goto" data-v="${b.id}">${t('pc_locate')}</button></li>`).join('')}${g.list.length > 15 ? `<li>${t('pc_others', { n: num(g.list.length - 15) })}</li>` : ''}</ul></details>`).join('')}</div>`;
}

// --- Objectifs
const chalName = (S, k) => t(k === 'zones' && openMap(S) ? 'c_zones2' : `c_${k}`);
/** Ce que le joueur peut épingler à côté d'ITER : les missions et les défis en cours. */
export function goalsToPin(S) {
  if (S.land) return [];
  const a = missions(S).filter((m) => m.open && !m.done && !m.ready).map((m) => ({ id: `m:${m.k}`, icon: m.icon, name: t(`mi_${m.k}`), v: m.v, n: m.n }));
  const b = C.challenges(S).filter((c) => c.goal != null && !c.ready).map((c) => ({ id: `c:${c.k}`, icon: 'trophy', name: chalName(S, c.k), v: c.v, n: c.goal }));
  return [...a, ...b];
}

/** Les prochaines actions réelles, trois au plus : d'abord ce qui bloque, puis ce qui attend le joueur. */
export function actions(S, R, { signs, rewards, research }) {
  const rank = (a) => (a.go ? 1 : a.big ? 0 : 2);
  const bad = signs.filter((a) => !a.info && (a.fix || a.go)).sort((a, b) => rank(a) - rank(b)).map((a) => ({ id: a.id, cls: a.go && a.go !== 'natpage' ? 'info' : a.big ? 'bad' : 'warn', icon: a.icon, title: a.title, why: a.why || '', tip: a.fix ? hint(S, a.fix) : '', go: a.go ? [a.go, a.id] : null }));
  const n = rewards.length; const extra = [];
  if (n) extra.push({ id: 'rewards', cls: 'good', icon: 'trophy', title: t(n > 1 ? 'pc_rewards' : 'pc_reward', { n: num(n) }), why: rewards[0].name, go: ['open', 'defis'] });
  if (research) extra.push({ id: 'research', cls: 'info', icon: 'pr', title: t('pc_research'), why: t('pc_research_d'), go: ['tab', 'research'] });
  return [...bad, ...extra].slice(0, 3);
}

const TONE = { bad: ['alert', 'pc_t_bad'], warn: ['souci', 'pc_t_warn'], info: ['loupe', 'pc_t_info'], good: ['check', 'pc_t_good'] };
export function objectives(S, { goal, list, open, picking, pins, iter, fold }) {
  const head = `<header><b>${t('pc_goals')}</b><button type="button" class="pcic" data-a="pc-fold" aria-expanded="${!fold}" aria-label="${t(fold ? 'pc_unfold' : 'pc_foldup')}">${pi(fold ? 'chevl' : 'chevd')}</button></header>`;
  if (fold) return `${head}`;
  const part = goal?.part != null ? Math.min(1, goal.part) : null;
  const bar = (p) => `<u><s style="width:${Math.round(p * 100)}%"></s></u><em>${Math.floor(p * 100)} %</em>`;
  const card = iter && goal ? `<button type="button" class="pccard" data-a="${goal.go ? 'goal' : 'tab'}" data-v="${goal.go ? '' : 'site'}">${pi('pin')}<b>${goal.text}</b>${part != null ? `<span class="pcbar">${bar(part)}</span>` : ''}</button>` : '';
  const all = goalsToPin(S); const mine = pins.map((id) => all.find((x) => x.id === id)).filter(Boolean);
  const pinned = mine.map((m) => `<div class="pccard other">${ic(m.icon)}<b>${m.name}</b><button type="button" class="pcic" data-a="pc-objpin" data-v="${m.id}" aria-label="${t('pc_unpin')}">${pi('x')}</button><span class="pcbar">${bar(Math.min(1, m.v / Math.max(1e-9, m.n)))}</span></div>`).join('');
  const rows = list.map((a) => `<li class="${a.cls}"><button type="button" data-a="pc-obj" data-v="${a.id}" aria-expanded="${open === a.id}">${ic(TONE[a.cls][0])}<span><small>${t(TONE[a.cls][1])}</small><b>${a.title}</b></span>${pi(open === a.id ? 'chevd' : 'chev')}</button>${open === a.id ? `<div class="more">${a.why ? `<p>${a.why}</p>` : ''}${a.tip ? `<p class="tipx">${a.tip}</p>` : ''}${a.go ? `<button type="button" class="pcgo" data-a="${a.go[0]}" data-v="${a.go[1]}">${t('show')}</button>` : ''}</div>` : ''}</li>`).join('');
  const picker = picking ? `<div class="pcpick"><label><button type="button" data-a="pc-iterpin" aria-pressed="${iter}">${iter ? ic('check') : ''}</button>${t('pc_iterpin')}</label>${all.filter((x) => !pins.includes(x.id)).slice(0, 14).map((x) => `<button type="button" data-a="pc-objpin" data-v="${x.id}">${ic(x.icon)}${x.name}</button>`).join('')}</div>` : '';
  return `${head}<div class="body">${card}${pinned}<h4>${t('pc_next_actions')}</h4>${rows ? `<ul>${rows}</ul>` : `<p class="pcwait">${t('pc_wait')}</p>`}<button type="button" class="pcadd" data-a="pc-objpick" aria-expanded="${picking}">${pi('pin')}${t('pc_pinmore')}</button>${picker}</div>`;
}
