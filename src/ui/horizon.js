// Trois horizons en tête de la page du chantier : maintenant, ensuite, ma ville. Une seule action conseillée, jamais de fenêtre forcée.
import { t, num } from '../core/i18n.js';
import * as H from '../core/horizon.js';
import * as F from '../core/fret.js';
import { LANDS, SCIENTISTS, STAGES, stageAt } from '../core/data.js';
import { landState } from '../core/commands.js';
import { btn, bar, fmtTime } from './panels.js';
import { hint } from './advice.js';
import { planName } from './land.js';
import { ic } from './icons.js';

const low = (r) => t(`r_${r}`).toLowerCase(); const T = (s) => fmtTime(Math.max(60, s)); const int = (n) => num(Math.floor(n + 1e-6));
export const HORIZONS = ['now', 'next', 'city'];
/** Temps de jeu, puis temps réel si la partie n'est pas à vitesse normale. */
export const spell = (S, s) => (!Number.isFinite(s) ? t('hz_never') : `${T(s)}${S.speed > 1 ? ` (${t('hz_real', { x: T(s / S.speed), v: S.speed })})` : ''}`);
const rateText = (m) => { const p = H.plainRate(m.net); return p ? t('hz_rate', { n: num(p.n), x: low(m.r), m: num(p.min) }) : ''; };
/** Pourquoi cette matière arrive en dernier. */
export function brakeWhy(S, m) {
  if (m.stop) return t(m.stop === 'route' ? 'si_road' : 'hz_off'); if (m.brake === 'reception') return t('hz_reception', { n: num(m.cap) }); if (m.brake === 'transit') return t('hz_transit', { n: int(m.transit), x: T(m.next ?? m.eta) }); if (m.brake === 'vide') return m.land && !S.partners[m.land] ? t('hz_sign', { x: t(m.land) }) : t(m.other > 0.05 && m.made > 0.05 ? 'hz_eaten' : 'hz_none', { x: low(m.r) }); return rateText(m) || t('hz_none', { x: low(m.r) });
}
const link = (S, f) => (!f ? '' : f.build ? '' : f.idle ? btn('select', t('show'), { v: f.idle, cls: 'main small' }) : f.open === 'pays' ? btn('pays', t('show'), { v: f.land, cls: 'main small' }) : f.open ? btn('open', t('show'), { v: f.open, cls: 'main small' }) : '');
/** Où trouver un bâtiment : le jeu l'explique, le joueur le pose. */
const how = (S, type) => `<p class="hintt">${hint(S, { build: type })}</p>`;
/** L'action qui rapproche vraiment la fin, avec la date avant et après. */
function best(S, x) {
  if (!x) return ''; const gain = Number.isFinite(x.before) ? `<span class="pos bl">${t('hz_gain', { a: T(x.before), b: T(x.after) })}</span>` : ''; const box = (text, b) => `<div class="why good"><p><b>${t('hz_act')}</b> ${text}${gain}</p>${b}</div>`;
  if (x.k === 'directeur') return box(t('hz_dir', { x: t(x.land) }), btn('pays', t('show'), { v: x.land, cls: 'main small', icon: 'up' })); if (x.k === 'vehicule') return box(t('hz_veh', { x: t(x.land) }), btn('line', t('fr_edit'), { v: x.line, cls: 'main small', icon: 'convoi' })); if (x.k === 'niveau') return box(t('hz_lvl', { x: t(x.type) }), btn('select', t('show'), { v: x.id, cls: 'main small', icon: 'up' }));
  if (x.k === 'signer') return box(t('hz_sign', { x: t(x.land) }), btn('pays', t('show'), { v: x.land, cls: 'main small' })); if (x.k === 'ligne') return box(t('br_ligne'), btn('linenew', t('fr_open'), { v: x.land, cls: 'main small', icon: 'convoi' })); if (x.k === 'maillon') return box(hint(S, x.fix), link(S, x.fix)); return x.miss ? box(t('br_matiere', { x: low(x.miss) }), btn('res', t('show'), { v: x.miss, cls: 'main small' })) : box(t('hz_land', { x: t(x.land) }), btn('pays', t('show'), { v: x.land, cls: 'main small' }));
}
/** Une matière attendue : tout ce qui compte, rangé, sous sa ligne. */
export function matFacts(m) { const l = [['hz_free', m.free], ['hz_kept', m.keep], ['hz_way', m.transit]].filter(([, v]) => v >= 1); const r = H.plainRate(m.net); return `<small class="mf">${l.map(([k, v]) => `<span>${t(k, { n: int(v) })}</span>`).join('')}${r ? `<span>${t('hz_made', { n: num(r.n), m: num(r.min) })}</span>` : ''}${m.other > 0.05 ? `<span>${t('hz_other', { n: num(m.other, m.other < 10 ? 1 : 0) })}</span>` : ''}</small>`; }
export const etaText = (S, m) => (m.left <= 0.01 ? '' : Number.isFinite(m.eta) ? `${t('eta', { x: T(m.eta) })}${m.unsure ? ` · ${t('hz_unsure', { x: low(m.unsure) })}` : ''}` : `<i class="neg">${t('pr_none')}</i>`);

/** Les huit ensembles de l'anneau, ou le premier module. Lecture des livraisons, aucune validation à faire. */
export function ringBox(S) {
  const o = S.stage === 6 || S.stage === 7 ? H.ringOf(S) : null; if (!o) return ''; const row = (k, a, b) => `<li><span>${ic(k)}${t(`r_${k}`)}</span><b>${num(a)} / ${num(b)}</b></li>`; if (o.first) return `<div class="box ring"><b>${t('rg_first')}</b><ul class="rows">${row('secteur', o.sect, 1)}${row('bobine', o.coils, 2)}${row('ecran', o.screens, 48)}</ul></div>`;
  const miss = [['secteur', o.sect], ['bobine', o.pairs], ['ecran', o.lots]].filter(([, n]) => n === o.done && o.done < 8).map(([k]) => low(k)); return `<div class="box ring"><b>${t('rg_t', { n: o.done })}</b><div class="segs" role="img" aria-label="${t('rg_t', { n: o.done })}">${Array.from({ length: 8 }, (_, i) => `<i class="${i < o.done ? 'done' : ''}"><u class="${i < o.sect ? 'on' : ''}"></u><u class="${i < o.pairs ? 'on' : ''}"></u><u class="${i < o.lots ? 'on' : ''}"></u></i>`).join('')}</div><p class="meta">${[['secteur', o.sect, 8], ['bobine', o.coils, 16], ['ecran', o.screens, 392]].map(([k, a, b]) => `<span>${ic(k)}${num(a)} / ${b}</span>`).join('')}</p><small>${t('rg_d')}</small>${miss.length ? `<p class="hintt">${t('rg_miss', { x: miss.join(', ') })}</p>` : ''}</div>`;
}

/** Conseils propres à l'étape. Jamais un verrou. */
export function tips(S) {
  const n = S.stage; const st = stageAt(S); const box = (body, act = '') => `<div class="way"><p>${body}</p>${act}</div>`; const l = [];
  if ([3, 4, 10].includes(n)) { const x = H.steelOf(st.need); const print = S.buildings.some((b) => b.type === 'impression'); l.push(box(t(x.pieces ? 'tp_steel2' : 'tp_steel', { a: num(x.direct), b: num(x.poutres), c: num(x.pieces) }), n === 10 && !print ? how(S, 'impression') : '')); if (n === 4) l.push(box(t('tp_soon'), btn('open', t('tp_trade'), { v: 'commerce', cls: 'soft small', icon: 'commerce' }))); }
  if (n === 5) { const have = Math.min(40, Math.floor(S.stock.conducteur)); l.push(box(`${t('tp_coils')} <b>${num(have)} / 40</b>`, btn('pays', t('show'), { v: 'russie', cls: 'soft small', icon: 'russie' }))); }
  if (n === 7 || n === 8) { const x = H.cableChoice(S); if (x?.list.length) l.push(`<div class="way"><b>${t('tp_cable')}</b><p>${x.want > x.made * 1.02 ? t('tp_cable_d', { a: num(x.made * 5, 1), b: num(x.want * 5, 1) }) : t('tp_cable_ok')}</p>${x.list.map((o) => `<div class="vote ${x.now === o.k ? 'ok' : ''}"><span><b>${t('tp_first', { x: t(o.k) })}</b><small>${[o.bobine ? t('tp_coil', { x: T(o.bobine) }) : '', o.solenoide ? t('tp_sole', { x: Number.isFinite(o.solenoide) ? T(o.solenoide) : '–' }) : ''].filter(Boolean).join(' · ')}</small></span>${x.now === o.k ? `<em>${ic('check')}</em>` : btn('favour', t('us_pick'), { v: o.k, cls: 'soft small' })}</div>`).join('')}${x.now === 'japon' || x.now === 'usa' ? btn('favour', t('tp_even'), { v: '', cls: 'soft small' }) : ''}</div>`); if (n === 7 && S.stock.niobium < 300 && !S.buildings.some((b) => b.type === 'mine_niobium')) l.push(box(t('tp_niobium'), how(S, 'mine_niobium'))); }
  if (n === 9 || n === 8) { const u = H.chipUse(S); const g = H.chipGuard(S); if (u.length > 1) l.push(`<div class="way"><b>${t('tp_chips')}</b><ul class="rows">${u.map(([k, q]) => `<li><span>${t(k === 'habitants' ? 'pop' : k === 'chantier' ? 'site' : k)}</span><b>${num(q, 1)} ${t('permin')}</b></li>`).join('')}</ul><small>${t('tp_chips_d')}</small>${g.lines.length ? btn('chipguard', t(g.on ? 'tp_unguard' : 'tp_guard'), { v: g.on ? '' : '1', cls: 'soft small', icon: g.on ? 'check' : 'cadenas' }) : ''}</div>`); }
  if (n === 11) { const X = S.rehearsal; const live = X && X.end == null; l.push(`<div class="way"><b>${t('rp_t')}</b><p>${t('rp_d', { n: SCIENTISTS })}</p>${live ? `${bar((S.time - X.at) / 480)}<small>${t('rp_on', { x: T(480 - (S.time - X.at)) })}</small>` : `${X ? `<p class="${X.ok ? 'pos' : 'lack'}">${t(X.ok ? 'rp_ok' : X.low > 0.999 ? 'rp_team' : 'rp_low', { n: num(Math.floor(X.low * 100)) })}</p>` : ''}${btn('rehearse', t(X ? 'rp_again' : 'rp_go'), { cls: 'soft small', icon: 'play' })}`}</div>`); }
  return l.length ? `<h3>${t('tp_t')}</h3><div class="ways">${l.join('')}</div>` : '';
}
export function nowBox(S) {
  const V = H.stageView(S); if (!V) return ''; const m = V.last; if (!m) return '';
  return `<div class="why ${Number.isFinite(V.eta) ? '' : 'warn'}">${ic(m.r)}<p><b class="bl">${Number.isFinite(V.eta) ? t('hz_end', { x: spell(S, V.eta) }) : t('hz_stuck')}</b>${t('hz_last', { x: t(`r_${m.r}`) })} ${brakeWhy(S, m)}${m.unsure ? `<small class="bl">${t('hz_unsure', { x: low(m.unsure) })}</small>` : ''}</p></div>${best(S, H.intervention(S, V))}${ringBox(S)}`;
}
export function nextBox(S) {
  const V = H.nextNeeds(S); if (!V) return `<p class="hintt">${t(S.stage >= STAGES.length - 1 ? 'hz_final' : 'hz_none_next')}</p>`; const ready = V.list.filter((x) => x.ok).length;
  return `<small>${t('stage_n', { n: S.stage + 2 })}</small><h2>${t(`s_${V.st.id}`)}</h2><p class="hintt">${t('hz_next_d', { a: ready, b: V.list.length })}</p><ul class="need next">${V.list.map((x) => `<li class="${x.ok ? 'ok' : ''}"><button type="button" data-a="res" data-v="${x.r}">${ic(x.r)}<span><b>${t(`r_${x.r}`)}</b>${bar(x.have / x.q)}<small>${t('hz_have', { a: int(x.have), b: num(x.q) })}</small></span>${ic(x.ok ? 'check' : 'chevron')}</button>${x.in.length ? `<p class="meta mats"><span>${t('hz_in')}</span>${x.in.map((i) => `<span>${ic(i.r)}${num(i.q)}</span>`).join('')}</p>` : ''}${!x.ok && !x.signed ? (landState(S, x.land) === 'pret' ? btn('pays', t('hz_sign', { x: t(x.land) }), { v: x.land, cls: 'soft small', icon: x.land }) : `<p class="hintt">${t('hz_sign_later', { x: t(x.land), n: LANDS[x.land].from })}</p>`) : !x.ok && !x.built ? how(S, x.type) : ''}</li>`).join('')}</ul>`;
}
const pinKey = (p) => `${p.k}:${p.id}:${p.at ?? ''}`; export const pinName = (p) => (p.k === 'civic' ? t(`cv_n_${p.id}`) : p.k === 'wish' ? `${t(`w_${p.id}`)}${p.name ? ` · ${p.name}` : ''}` : p.k === 'grand' ? t(`mg_${p.id}`) : p.plan ? planName(p.plan) : t('pn_sub'));
const pinSee = (p, cls = 'soft small') => (p.k === 'civic' ? btn('open', t('show'), { v: 'defis', cls }) : p.k === 'wish' ? btn('hood', t('show'), { v: p.at, cls }) : p.k === 'plan' ? btn('planopen', t('show'), { v: p.id, cls }) : p.k === 'grand' ? btn('grand', t('show'), { v: p.id, cls }) : '');
export function cityBox(S) {
  const now = H.pinState(S); const l = H.pinChoices(S).filter((p) => !now || pinKey(p) !== pinKey(now)); const card = (p, on) => `<div class="way ${on ? 'on' : ''}"><b>${pinName(p)}</b>${p.k === 'plan' ? '' : bar(p.part)}<small>${p.done ? t('hz_pin_done') : p.gone ? t('hz_pin_gone') : p.k === 'plan' ? t(p.clash ? 'hz_plan_no' : 'hz_plan') : t('stage_pct', { n: num(Math.floor(p.part * 100)) })}</small><div class="acts">${p.gone ? '' : pinSee(p)}${btn('pin', t(on ? 'hz_unpin' : 'hz_pin'), { v: on ? '' : pinKey(p), cls: `${on ? 'soft' : 'main'} small`, icon: 'pin' })}</div></div>`;
  return `<p class="hintt">${t('hz_city_d')}</p><div class="ways">${now ? card(now, true) : ''}${l.map((p) => card(p, false)).join('')}</div>${!now && !l.length ? `<p>${t('hz_city_none')}</p>` : ''}`;
}
/** Sélecteur des trois horizons. */
export const horizonSeg = (ui) => `<div class="seg hz">${HORIZONS.map((k) => `<button type="button" data-a="horizon" data-v="${k}" aria-pressed="${(ui.horizon || 'now') === k}">${t(`hz_${k}`)}</button>`).join('')}</div>`;
export const pinParse = (v) => { if (!v) return null; const [k, id, at] = v.split(':'); return { k, id: k === 'plan' ? +id : id, ...(at ? { at: +at } : {}) }; };
/** Retour d'absence : le projet épinglé, en une ligne. */
export function awayPin(S) { const p = !S.land && H.pinState(S); return p && !p.gone ? `<p>${t('aw_pin', { x: pinName(p), n: num(Math.floor(p.part * 100)) })}</p>` : ''; }
