// Raconte le diagnostic de core/watch.js : l'étape, une pièce à suivre, un accord avant et après signature, un pays et ses deux sens de transport.
import { t as say, num } from '../core/i18n.js';
import * as W from '../core/watch.js';
import * as F from '../core/fret.js';
import { LANDS, PARTS, RES, stageAt } from '../core/data.js';
import { canRaiseDirector } from '../core/commands.js';
import { btn, bar, fmtTime, chainTiles } from './panels.js';
import { chainOf, linkState } from '../core/goals.js';
import { spell, ringBox } from './horizon.js';
import { ic } from './icons.js';

/** Les États-Unis sont au pluriel : le verbe suit. */
const MANY = { fabrique: 'fabriquent', fournit: 'fournissent', attend: 'attendent', rejoint: 'rejoignent' }; const t = (k, v) => { const s = say(k, v); return s.includes('États-Unis ') ? s.replace(/États-Unis (fabrique|fournit|attend|rejoint)(?![a-zé])/g, (_, w) => `États-Unis ${MANY[w]}`) : s; };
const low = (r) => t(`r_${r}`).toLowerCase(); const la = (k) => t(`la_${k}`); const en = (k) => t(`en_${k}`); const up = (s) => s.charAt(0).toUpperCase() + s.slice(1); const from = (k) => t(`de_${k}`); const T = (s) => (s < 60 ? t('ws_soon') : fmtTime(s)); const rate = (v) => num(v, v < 1 ? 2 : v < 10 ? 1 : 0); const names = (l) => l.map(low).join(', ');
/** Quantités affichées dont la somme reste exacte : jamais un dernier reste arrondi à zéro. */
export function exact(list) {
  const unit = list.every((v) => Math.abs(v - Math.round(v)) < 0.005) ? 1 : list.some((v) => v > 0.004 && v < 0.1) ? 100 : list.some((v) => v > 0.004 && v < 1) || list.reduce((a, b) => a + b, 0) < 100 ? 10 : 1; const total = Math.round(list.reduce((a, b) => a + b, 0) * unit); const l = list.map((v, i) => ({ i, n: Math.floor(v * unit + 1e-6), f: v * unit - Math.floor(v * unit + 1e-6) })); let rest = total - l.reduce((a, x) => a + x.n, 0); for (const x of [...l].sort((a, b) => b.f - a.f)) if (rest > 0) { x.n += 1; rest -= 1; } return l.map((x) => num(x.n / unit, unit === 1 ? 0 : unit === 10 ? 1 : 2));
}
export const goodsText = (o) => Object.entries(o || {}).filter(([, q]) => q >= 0.5).map(([r, q]) => `${low(r)} ${num(Math.floor(q + 1e-6))}`).join(', ');

// --- Une cause, en une phrase
function homeText(h) { const v = { i: low(h.i), n: rate(h.k === 'reserve' ? h.held : Math.max(0.01, h.need - h.have)), s: rate(h.sold || 0), y: h.type ? t(h.type) : '', z: h.y ? low(h.y) : '' }; return t(h.k === 'production' && h.need <= 1 && h.have < 0.01 ? 'wh_production0' : `wh_${h.k}`, v); }
export function causeText(S, x, w = x.why) {
  if (['reserve', 'absent', 'arrete', 'vente', 'personnel', 'amont', 'production'].includes(w.k)) return homeText(w); if (w.k === 'matiere') return homeText(w.home); if (w.k === 'tarit') return `${t('wy_tarit', { t: T(w.at), i: low(w.i) })} ${w.home.k === 'production' ? '' : homeText(w.home)}`; if (w.k === 'chaine') return `${t('wy_chaine', { L: up(la(w.land)), i: low(w.i), f: la(w.from) })} ${causeText(S, { ...x, r: w.i }, w.root)}`;
  const land = w.land || x.land; const v = land ? { l: la(land), L: up(la(land)), e: en(land) } : {}; return t(`wy_${w.k}`, { ...v, x: low(x.r), i: w.i ? low(w.i) : '', t: w.at != null ? T(w.at) : '', n: w.k === 'accord_tard' ? w.n + 1 : num(w.cap ?? w.rate ?? w.n ?? 0, w.k === 'avance' && w.rate < 10 ? 1 : 0), a: rate(w.room || 0), b: rate(w.need || 0), y: w.type ? t(w.type).toLowerCase() : '', ins: land ? names([...new Set(LANDS[land].lines.flatMap((r) => Object.keys(PARTS[r].in)))]) : '' });
}
export const actBtn = (act, cls = 'main') => (act ? btn(act.a, t(act.t, { x: act.x ? (RES[act.x] ? low(act.x) : LANDS[act.x] ? '' : t(act.x).toLowerCase()) : '', l: LANDS[act.x] ? la(act.x) : '' }), { v: act.v, cls }) : '');
/** Ce qui va se passer ensuite, avec un délai de jeu. */
export function eventText(S, x) { const n = x.next; if (!n) return ''; const e = x.land ? en(x.land) : ''; return t(`nx_${n.k}`, { q: n.q ? num(n.q, n.q < 10 && n.q % 1 ? 1 : 0) : '', n: rate(n.q || 0), t: n.at != null ? T(n.at) : '', e }); }

// --- Haut du chantier : état, une seule action, puis une ligne par matière
const gainText = (S, o) => (!o.c ? `<small>${t('wc_wait')}</small>` : !o.c.sure ? `<small>${t('wc_unsure')}</small>` : o.c.stage === Infinity ? `<small class="pos">${t('wc_date', { x: T(o.c.after) })}</small>` : o.c.stage >= 60 ? `<small class="pos">${t('wc_gain', { x: T(o.c.stage) })}</small>` : `<small>${t('wc_none')}</small>${o.c.piece >= 60 ? `<small>${t('wc_piece', { x: T(o.c.piece) })}</small>` : ''}`);
const optName = (o) => t(`wc_${o.k}`, { n: o.n, e: o.land ? en(o.land) : '', x: o.type ? t(o.type) : '' }); const optBtn = (S, o, cls = 'main small') => (o.k === 'directeur' ? btn('pays', t('wa_land', { l: la(o.land) }), { v: o.land, cls }) : o.k === 'vehicule' ? btn('line', t('wa_line_big'), { v: o.line, cls }) : btn('select', t('wa_see'), { v: o.id, cls }));
function levelLack(S, o) { if (o.k !== 'directeur') return ''; const l = W.levelNeeds(S, o.land).filter((x) => x.lack > 0.05 && !x.rich); return l.map((x) => `<small class="mid">${t('wc_lack', { n: rate(x.lack), i: low(x.r) })}</small>`).join(''); }
/** L'encadré d'action : la cause si elle demande un geste, sinon un vrai gain, sinon « rien à faire ». */
function todoBox(S, w) {
  const x = w.last; if (!x) return ''; const calm = W.CALM.includes(x.why.k); const best = calm || ['petite', 'plein'].includes(x.why.k) ? W.better(S, w) : null; const gain = best && !best.wait && !best.none;
  if (!calm) return `<div class="why warn todo"><p><b class="bl">${t('ws_todo')}</b>${causeText(S, x)}${gain && best.k === 'vehicule' ? gainText(S, best) : ''}</p>${actBtn(x.why.act)}</div>`;
  if (gain) return `<div class="why good todo"><p><b class="bl">${optName(best)}</b>${causeText(S, x)}${gainText(S, best)}${levelLack(S, best)}</p>${optBtn(S, best, 'main')}</div>`;
  const n = w.todo.map((y) => y.next).filter((y) => y?.k === 'ville').sort((a, b) => a.at - b.at)[0]; return `<div class="why good todo"><p><b class="bl">${t('ws_calm')}</b>${causeText(S, x)}${best?.wait ? `<small>${t('wc_wait')}</small>` : best?.none ? `<small>${t('wc_all')}</small>` : ''}</p>${n ? btn('cargo', t('wa_follow'), { v: n.id, cls: 'soft' }) : stageAt(S, S.stage + 1) ? btn('horizon', t('ws_next'), { v: 'next', cls: 'soft' }) : ''}</div>`;
}
export function siteTop(S, w) {
  if (!w) return ''; if (!w.todo.length) { const c = w.block; return `<div class="why ${c ? 'warn' : 'good'} todo"><p><b class="bl">${t(c ? 'ws_block' : 'ws_done')}</b>${c ? (c.k === 's' ? t('ws_cond_s', { a: num(c.need), b: num(c.have) }) : t(`st_${c.k}`)) : t('ws_done_d')}</p>${c ? btn('open', t(c.k === 's' ? 'ws_cond_go' : 'show'), { v: c.k === 's' ? 'habitants' : c.k === 'courant' ? 'courant' : 'services', cls: 'main' }) : ''}</div>`; }
  const x = w.last; const head = w.eta == null ? t('ws_wait') : w.eta === Infinity ? t('ws_no') : t('ws_end', { x: spell(S, w.eta) }); return `<p class="wsum"><b class="bl">${head}</b>${t('ws_last', { x: low(x.r), l: la(x.land || 'cadarache') })}${w.same.length ? ` ${t('ws_same', { x: names(w.same.map((y) => y.r)) })}` : ''}${w.eta === Infinity ? ` ${t('ws_no_d')}` : ''}</p>${todoBox(S, w)}`;
}
/** Une ligne par matière. Touchée, elle se déplie sur place : rien ne change autour. */
export function pieceRow(S, ui, x, w) {
  const done = x.left <= 0.01; const open = ui.piece === x.r; const [a] = exact([x.got, x.q - x.got]); const who = t(x.land || 'cadarache'); const ev = done ? '' : W.CALM.includes(x.why.k) || x.next?.k === 'ville' ? eventText(S, x) : causeText(S, x); const bad = !done && !W.CALM.includes(x.why.k);
  return `<li class="${done ? 'ok' : bad ? 'bad' : ''} ${open ? 'open' : ''}"><button type="button" data-a="piece" data-v="${x.r}" aria-expanded="${open}">${ic(x.r)}<span><b>${t(`r_${x.r}`)}</b><small>${t('ws_from', { l: who })}</small>${bar(x.got / x.q)}<small>${t('ws_got', { a, b: num(x.q) })}</small>${ev && !(open && bad) ? `<small class="${bad ? 'mid' : 'evt'}">${ev}</small>` : ''}</span>${ic(done ? 'check' : 'chevron')}</button>${open ? pieceMore(S, ui, x, w) : ''}</li>`;
}
function pieceMore(S, ui, x, w) {
  const l = exact([x.got, x.city, x.moving, x.ready, x.make]); const rows = [['wp_got', l[0]], ['wp_city', l[1]], ...(x.land ? [['wp_moving', l[2]], ['wp_ready', l[3]]] : []), ['wp_make', l[4]]].map(([k, v]) => `<li><span>${t(k, { e: x.land ? en(x.land) : '' })}${k === 'wp_make' && x.started > 0.05 ? `<small>${t('wp_part', { n: num(x.started, 1) })}</small>` : ''}</span><b>${v}</b></li>`).join('');
  const notes = `${x.shared.length ? `<p class="hintt">${t('wp_shared', { x: names(x.shared) })}</p>` : ''}${x.more >= 1 ? `<p class="hintt">${t('wp_more', { n: num(Math.floor(x.more)) })}</p>` : ''}`; const done = x.left <= 0.01; const other = !done && w?.last && w.last !== x && Number.isFinite(x.eta) ? `<p class="hintt">${t('wc_other', { x: low(w.last.r) })}</p>` : '';
  const why = done || x === w?.last ? '' : `<div class="why ${W.CALM.includes(x.why.k) ? 'good' : 'warn'}"><p>${causeText(S, x)}</p>${actBtn(x.why.act, 'main small')}</div>`; const opts = done || !w || x.why.k === 'accord' || !W.CALM.includes(x.why.k) && !['petite', 'plein'].includes(x.why.k) ? [] : W.options(S, x).map((o) => ({ ...o, c: W.compare(S, x, o.change) }));
  const speed = opts.length ? `<h4>${t('wc_t')}</h4>${opts.map((o) => `<div class="opt"><span><b>${optName(o)}</b>${gainText(S, o)}${levelLack(S, o)}</span>${optBtn(S, o, 'soft small')}</div>`).join('')}` : ''; const local = !x.land && !done ? `<h4>${t('wp_chain')}</h4>${chainTiles(S, chainOf(S, x.r).map((c) => ({ ...c, ...linkState(S, c.type) })))}` : '';
  return `<div class="more"><h4>${t('wp_where')}</h4><ul class="rows where">${rows}</ul>${notes}${why}${other}${x.land && S.partners[x.land]?.fret ? pathBox(S, x) : ''}${local}${speed}<div class="acts">${x.land ? btn('pays', t(S.partners[x.land] ? 'wp_plant' : 'wa_deal'), { v: x.land, cls: 'soft small', icon: x.land }) : ''}${x.land && F.mainLine(S, x.land) ? btn('world', t('wp_map'), { v: `${x.land}:${x.r}`, cls: 'soft small', icon: 'monde' }) : ''}${btn('res', t('wp_all'), { v: x.r, cls: 'soft small', icon: x.r })}</div></div>`;
}
/** Le trajet d'une pièce : qui fournit, qui fabrique, qui transporte, qui reçoit. Les matières de l'aller restent séparées des pièces. */
function pathBox(S, x) {
  const land = x.land; const P = S.partners[land]; const need = PARTS[x.r].in; const cap = F.installed(S, land, x.r); const real = P.rate?.[x.r] || 0; const ins = Object.keys(need).map((i) => { const at = PARTS[i]?.land; return `<button type="button" class="pcs" data-a="res" data-v="${i}">${ic(i)}<span>${low(i)}<small>${at ? t('dl_via', { f: from(at) }) : t('wp_rate', { n: rate((cap * need[i]) / PARTS[x.r].out) })}</small></span></button>`; }).join('');
  return `<h4>${t('wp_path')}</h4><ol class="path"><li><b>${t('wp_1', { l: Object.keys(need).every((i) => PARTS[i]) ? up(la(PARTS[Object.keys(need)[0]].land)) : up(la('cadarache')) })}</b><span class="tags">${ins}</span></li><li><b>${t('wp_2', { l: up(la(land)) })}</b><small>${t('wp_cap', { a: rate(real), b: rate(cap) })}</small></li><li><b>${t('wp_3')}</b><small>${eventText(S, x) || t('ld_none')}</small></li><li><b>${t('wp_4')}</b><small>${t('ws_got', { a: exact([x.got, x.q - x.got])[0], b: num(x.q) })}</small></li></ol>`;
}
export function siteView(S, ui) { const w = W.stageWatch(S); return { w, top: `${siteTop(S, w)}${ringBox(S)}`, rows: w ? `<h3>${t('ws_prev')}</h3><ul class="need pieces">${[...w.list].sort((a, b) => (a.left <= 0.01) - (b.left <= 0.01)).map((x) => pieceRow(S, ui, x, w)).join('')}</ul><p class="hintt">${t('ws_time')}</p>` : '' }; }

// --- Accord de fabrication
/** Avant de payer : ce que tu fournis, ce que le pays fabrique, comment ça voyage, ce qui se passe après. */
export function dealBox(S, land) {
  const d = W.dealOf(S, land); const way = F.preset(d.T, land); const m = way && F.MODES[way.mode]; const give = d.gives.map((g) => `<li><span>${ic(g.r)}<span>${t(`r_${g.r}`)}<small class="${g.ok || g.stock > g.q * 60 ? '' : 'mid'}">${g.from ? t('dl_via', { f: from(g.from) }) : g.ok ? t('dl_ok') : `${g.net < 0.05 ? t('dl_lack0') : t('dl_lack', { n: rate(g.net) })}, ${t('dl_stock', { n: num(Math.floor(g.stock)) })}`}</small></span></span><b>${rate(g.q)}</b></li>`).join('');
  return `<div class="deal"><p><b>${t('dl_t')}.</b> ${t('dl_once', { n: `${num(LANDS[land].fee)} ${t('credits').toLowerCase()}` })}</p><h4>${t('dl_give')}</h4><small>${t('dl_full')}</small><ul class="rows">${give}</ul><h4>${t('dl_make', { L: up(la(land)) })}</h4><ul class="rows">${d.makes.map((x) => `<li><span>${ic(x.r)}<span>${t(`r_${x.r}`)}<small>${t(x.all < 0.01 ? 'dl_dest_ok' : x.need ? 'dl_dest' : 'dl_dest0', { n: num(x.need), m: num(Math.ceil(x.all)) })}</small></span></span><b>${rateWords(x.q)}</b></li>`).join('')}</ul>${m ? `<h4>${t('dl_go')}</h4><p>${t('dl_way', { m: t(`fr_${way.mode}`), c: m.cap, t: fmtTime(m.every), f: num(way.fee) })}</p><p class="hintt">${t('dl_half')}</p>` : ''}<h4>${t('dl_after')}</h4><p>${t('dl_then')}</p></div>`;
}
const rateWords = (v) => { for (const min of [1, 5, 10, 25, 60]) { const n = v * min; if (n >= 1 && Math.abs(n - Math.round(n)) / n < 0.03) return min === 1 ? `${num(Math.round(n))} ${t('permin')}` : t('dl_in', { n: num(Math.round(n)), m: num(min) }); } return `${rate(v)} ${t('permin')}`; };
/** Signé, sans ligne : la carte reste tant que la ligne n'est pas ouverte. */
export const signedBox = (land) => `<div class="why warn todo"><p><b class="bl">${t('dl_signed')}</b>${t('dl_signed_d', { L: up(la(land)) })}</p>${btn('linenew', t('wa_prepare', { l: la(land) }), { v: land, cls: 'main', icon: 'convoi' })}</div>`;

// --- Un pays, une ligne, un chargement
export function landIntro(S, land) {
  const L = LANDS[land].lines; const ins = [...new Set(L.flatMap((r) => Object.keys(PARTS[r].in)))]; const direct = F.linesTo(S, land).filter((l) => l.from !== F.HOME && l.on && l.only); const own = ins.filter((i) => !direct.some((l) => l.only.includes(i))); const local = Object.values(F.picksOf(S, land)).includes('local') ? F.localGood(land) : '';
  return `<p class="lede"><b>${t('ld_t', { L: up(la(land)), x: names(L) })}</b> ${own.length ? t('ld_give', { x: names(own) }) : ''} ${direct.map((l) => t('ld_direct', { i: up(names(l.only)), f: from(l.from) })).join(' ')} ${local ? t('ld_local', { i: low(local) }) : ''}</p>`;
}
const trip = (S, x) => `<button type="button" class="tripr" data-a="cargo" data-v="${x.id}"><span>${goodsText(x.goods) || t(x.leg === 'retour' ? 'ld_empty_back' : 'ld_empty_go')}</span><b>${x.leg === 'quai' ? t('fr_dock') : T(x.end - S.time)}</b></button>`;
/** Les deux sens, en même temps et séparément : matières vers l'usine, pièces vers Cadarache. */
export function twoWays(S, land) {
  const l = F.mainLine(S, land); if (!l) return ''; const all = (S.manifests || []).filter((x) => x.to === land && x.from === F.HOME).sort((a, b) => a.end - b.end); const go = all.filter((x) => x.leg !== 'retour'); const back = all.filter((x) => x.leg === 'retour'); const dock = goodsText(l.load); const next = l.on && Number.isFinite(l.next) && dock ? `<p class="hintt">${t('nx_depart', { t: T(l.next - S.time) })}<br>${dock}</p>` : '';
  return `<div class="ways2"><div><h4>${ic('chevron')}${t('ld_go', { l: la(land) })}</h4>${go.map((x) => trip(S, x)).join('') || (next ? '' : `<p class="hintt">${t('ld_none')}</p>`)}${next}</div><div><h4>${ic('back')}${t('ld_back')}</h4>${back.map((x) => trip(S, x)).join('') || `<p class="hintt">${t('ld_none')}</p>`}</div></div>`;
}
/** Production constatée, matières sur place en minutes de travail, pièces prêtes. */
export function plantBox(S, land) {
  const K = F.stockOf(S, land); const need = F.eats(S, land); const P = S.partners[land]; const ins = Object.entries(need).map(([r, q]) => `<li><span>${ic(r)}<span>${t(`r_${r}`)}<small>${t('ld_min', { n: num(Math.floor((K[r] || 0) / q)) })}</small></span></span><b>${exact([K[r] || 0])[0]}</b></li>`).join(''); const out = LANDS[land].lines.map((r) => `<li><span>${ic(r)}<span>${t(`r_${r}`)}<small>${t('wp_cap', { a: rate(P.off ? 0 : P.rate?.[r] || 0), b: rate(F.installed(S, land, r)) })}</small><small>${t('ld_left', { n: num(Math.ceil(F.left(S, r) - 1e-6)) })}</small></span></span><b>${num(Math.floor((K[r] || 0) + 1e-6))}</b></li>`).join('');
  return `${ins ? `<h4>${t('ld_in')}</h4><ul class="rows">${ins}</ul>` : ''}<h4>${t('ld_ready')}</h4><ul class="rows">${out}</ul>`;
}
/** Ce que changerait un niveau de directeur, sur la pièce puis sur l'étape. */
export function raiseEffect(S, land) { const w = W.stageWatch(S); const x = w?.todo.find((y) => y.land === land); const can = canRaiseDirector(S, land); if (!x || can.error === 'max' || !F.mainLine(S, land)) return `<p class="hintt">${t('ld_dir')}</p>`; const o = W.options(S, x).find((y) => y.k === 'directeur'); return `<p class="hintt">${t('ld_dir')}</p>${o ? `<p class="eff">${gainText(S, { ...o, c: W.compare(S, x, o.change) })}${w.last !== x && w.eta != null ? `<small>${t('wc_other', { x: low(w.last.r) })}</small>` : ''}${levelLack(S, o)}</p>` : ''}`; }
/** Rôle concret d'un chargement. */
export function cargoRole(S, x) {
  if (x.leg === 'quai') return t('cg_quai'); const goods = Object.keys(x.goods).filter((r) => x.goods[r] >= 0.01); if (x.leg === 'aller') { if (!goods.length) return t('cg_empty_go'); const makes = (LANDS[x.to]?.lines || []).filter((r) => goods.some((i) => PARTS[r].in[i])); return makes.length ? t('cg_go', { x: names(makes) }) : ''; }
  if (!goods.length) return t('cg_empty_back'); const uses = [...new Set(goods.flatMap((r) => W.sharedWith(S, r)))]; return `${t('cg_back')}${uses.length ? ` ${t('cg_two', { x: names(uses) })}` : ''}`;
}
/** Ce qui retient ce pays, dit comme sur le chantier. */
export function landWhyBox(S, land) { const l = LANDS[land].lines.map((r) => W.pieceWatch(S, r, Math.max(1, stageAt(S)?.need[r] || 0, F.left(S, r)))).filter((x) => F.left(S, x.r) > 0.01); const x = l.find((y) => !W.CALM.includes(y.why.k)) || l[0]; if (!x || x.why.k === 'fait') return ''; const act = x.why.act; const same = act && ((act.a === 'pays' && act.v === land) || act.a === 'rest'); return `<div class="why todo ${W.CALM.includes(x.why.k) ? 'good' : 'warn'}"><p>${causeText(S, x)}</p>${same ? '' : actBtn(act, W.CALM.includes(x.why.k) ? 'soft small' : 'main small')}</div>`; }
/** Commande, vente, centrale : dit en une phrase qui paie, qui fournit et ce que cela change pour ITER. */
export const terms = (k) => `<details class="terms" data-f="tm_${k}"><summary>${t('tm_t')}</summary><p>${t(`tm_${k}`)}</p></details>`;
