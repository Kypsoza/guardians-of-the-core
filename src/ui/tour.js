// La fiche du guide : un objectif, sa raison, ce que la ville en montre. Le doigt ne vient que sur demande (« Montre-moi ») et ne bloque jamais rien : tout le jeu répond, dans l'ordre que le joueur veut.
import { BUILDINGS, N, OFF, PEOPLE, SIZE } from '../core/data.js';
import { terrain, connection, key, farms, plotError, shuts, occupancy, wideOf, tallOf, roadError, network } from '../core/world.js';
import { access, farLot, cellsOf } from '../core/town.js';
import * as M from '../core/start.js';
import { t, num, TEXTS } from '../core/i18n.js';
import { FACES } from './faces.js';
import { ic } from './icons.js';
import { hands, byMouse } from './hands.js';
import { tabOf } from './pc/data.js';

const q = (s) => [...document.querySelectorAll(s)].find((e) => e.getBoundingClientRect().width > 0) || null;
// L'interface PC range les mêmes commandes ailleurs : on les cherche là où elles sont, et la phrase le dit (clés pcg_…).
const onPc = () => document.body.classList.contains('pc');
const tab = (k) => q(`#tabs [data-v=${k}]`) || q(`#pc [data-a=tab][data-v=${k}]`); const card = (k) => q(`#pbody [data-a=build][data-v=${k}]`) || q(`#pcthumbs [data-k=${k}]`);
/** Sur ordinateur : le bouton Construire, puis l'onglet du catalogue, puis la sous-catégorie. */
const shelfAt = (tab, sub) => q(`#pcthumbs [data-a=pc-sub][data-v=${sub}][data-w=${tab}]`) || q(`#pcthumbs [data-a=pc-tab][data-v=${tab}]`) || q('#pcdock [data-a=pc-cat]');
export const forScreen = (k) => (onPc() && TEXTS[`pcg_${k}`] ? `pcg_${k}` : k);
const HAND = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="tap" cx="22" cy="12" r="10"/><g class="hand"><path d="M17 14a5 5 0 0 1 10 0v17l1-6a5 5 0 0 1 9 1l1 1a4.6 4.6 0 0 1 8 2l1 1a4.3 4.3 0 0 1 7 3v11c0 9-6 15-15 15h-5c-6 0-10-3-13-8L10 39c-2-4 3-8 6-4l1 2z" fill="#fff" stroke="#12284a" stroke-width="3" stroke-linejoin="round"/><path d="M27 31v6M37 28v8M46 31v6" stroke="#12284a" stroke-width="2.5" stroke-linecap="round" fill="none"/></g></svg>';
const PENS = ['move', 'draw', 'erase']; // boutons présentés avant le premier tracé, puis Annuler et Terminer
/** Partie visible d'un élément : une carte plus haute que la liste qui défile est coupée à ses bords. */
function seen(e) { const r = e.getBoundingClientRect(); const b = e.closest('#pbody, #ptabs')?.getBoundingClientRect() || { left: 0, top: 0, right: innerWidth, bottom: innerHeight }; const left = Math.max(r.left, b.left); const top = Math.max(r.top, b.top); return { left, top, width: Math.min(r.right, b.right) - left, height: Math.min(r.bottom, b.bottom) - top }; }

/** Bonne place pour un premier quartier : une bande d'herbe de deux cases, le long d'une route reliée. */
export function goodDistrict(S) {
  const land = terrain(S.seed); const net = network(S.roads); const occ = occupancy(S); const mine = new Set(S.lots); const roads = new Set(S.roads);
  const good = ([a, b, c, d]) => cellsOf([a, b, c, d]).every(([x, y]) => { const k = key(x, y); return land[k] === 'herbe' && !roads.has(k) && !mine.has(k) && !roadError(S, x, y, occ); });
  const c0 = S.lots.length ? S.lots[0] % N : OFF + 10; const r0 = S.lots.length ? Math.floor(S.lots[0] / N) : OFF + 6; // la suite d'un premier tracé reste à côté de lui
  for (const long of [10, 8, 6, 4, 2]) {
    let best = null;
    for (let r = OFF + 1; r < OFF + 24; r += 1) for (let c = OFF + 1; c < OFF + 24; c += 1) for (const box of [[c, r, c + long - 1, r + 1], [c, r, c + 1, r + long - 1]]) {
      const flat = box[3] - box[1] === 1; const side = (n) => Array.from({ length: long }, (_, i) => (flat ? key(c + i, n) : key(n, r + i))).every((k) => net.has(k)); if (!(flat ? side(r - 1) || side(r + 2) : side(c - 1) || side(c + 2)) || !good(box)) continue;
      const gap = Math.abs(r - r0) + Math.abs(c - c0) + (S.lots.length ? [[box[0], box[1]], [box[2], box[3]]].filter(([x, y]) => !shown(x + 0.5, y + 0.5)).length * 30 : 0); if (!best || gap < best.gap) best = { gap, box };
    }
    if (best) return best.box;
  }
  return null;
}

/** Bâtiment à construire : du bouton Construire jusqu'à la confirmation, selon ce qui est déjà ouvert. */
const build = (type, shelf) => (S, ui) => {
  if (ui.place?.type === type) return { say: 'here', at: q('#placebar [data-a=place]') };
  if (onPc()) { const at = tabOf(type); return card(type) ? { say: 'pick', at: card(type) } : { say: 'open', at: shelfAt(at.tab, at.sub) }; }
  if (ui.panel?.k !== 'build') return { say: 'open', at: tab('build') };
  if (card(type)) return { say: 'pick', at: card(type) };
  if (shelf.cat && ui.cat !== shelf.cat) return { say: 'pick', at: q(`#ptabs [data-v=${shelf.cat}]`) };
  if (shelf.prod && ui.cat !== 'production') return { say: 'pick', at: q('#ptabs [data-v=production]') };
  if (shelf.prod && ui.prod && ui.prod !== shelf.prod) return { say: 'pick', at: q('#pbody .prodh [data-a=prod]') };
  return { say: 'pick', at: q(`#pbody [data-a=prod][data-v=${shelf.prod}]`) };
};
/** Le meilleur bord de la ferme : une ligne de cases à semer d'un seul geste. */
function row(S, b) {
  const occ = occupancy(S); const w = wideOf(b); const h = tallOf(b); let best = []; const at = (n) => Array.from({ length: w + 2 }, (_, i) => [b.c - 1 + i, b.r - n]);
  const sides = [1, 2, 3].flatMap((n) => [at(n), Array.from({ length: w + 2 }, (_, i) => [b.c - 1 + i, b.r + h - 1 + n]), Array.from({ length: h + 2 }, (_, i) => [b.c - n, b.r - 1 + i]), Array.from({ length: h + 2 }, (_, i) => [b.c + w - 1 + n, b.r - 1 + i])]);
  for (const l of sides) { const set = new Set(b.plots); let run = []; const good = l.filter(([c, r]) => !set.has(key(c, r)) && shown(c + 0.5, r + 0.5)); for (let turn = 0; turn < 2; turn += 1) for (const [c, r] of good) if (!set.has(key(c, r)) && !plotError(S, b, c, r, occ, set)) { set.add(key(c, r)); run.push([c, r]); } run = run.sort((p, q2) => p[0] - q2[0] || p[1] - q2[1]); if (run.length > best.length) { const full = new Map(occ); for (const [c, r] of run) full.set(key(c, r), b.id); if (!shuts(S, b, full)) best = run; } }
  return best.length ? best.map(([c, r]) => [c + 0.5, r + 0.5]) : null;
}
let shown = () => true; // cette case se voit-elle entre la bulle et la barre du bas ?
const shut = () => ({ say: 'shut', at: q('#phead [data-a=close]') });
const onMap = (b) => { const p = b && [b.c + 1, b.r + 1]; return p ? [p, p] : null; };
const first = (S, k) => S.buildings.find((b) => b.type === k && !b.far) || S.buildings.find((b) => b.type === k);
/** Dessiner les champs de la ferme. */
function fields(S, ui) {
  const b = ui.road?.field ? S.buildings.find((x) => x.id === ui.road.field) : M.bareFarm(S); if (!b) return { say: 'end', at: q('#placebar [data-a=endroad]') };
  if (ui.road?.field) { const path = ui.road.mode === 'draw' && b.plots.length < M.FULL_FIELD && row(S, b); return ui.road.mode !== 'draw' ? { say: 'pen', at: q('#placebar [data-a=pen][data-v=draw]') } : path ? { say: 'draw', path } : { say: 'end', at: q('#placebar [data-a=endroad]') }; }
  return ui.panel?.k === 'building' && ui.panel.id === b.id ? { say: 'pick', at: q('#pbody [data-a=fields]') } : ui.panel ? shut() : { say: 'open', path: onMap(b) };
}
/** Ouvrir la fiche d'un bâtiment, puis la lire. */
const sheet = (k) => (S, ui) => { const b = first(S, k); if (ui.panel) return S.buildings.find((x) => x.id === ui.panel.id)?.type === k ? { say: 'in' } : shut(); return b ? { say: 'open', path: onMap(b), look: b } : { say: 'in' }; };
/** Où en est la demande du joueur, et où poser le doigt. `say` choisit la phrase, `at` un bouton, `path` un geste sur la carte. */
const HOW = {
  geste: () => ({ say: 'open' }),
  quartier(S, ui, spot) {
    if (ui.road?.lots) {
      const n = S.flags.pens || 0; if (n <= PENS.length && !S.lots.length) return { say: `b${n}`, ok: true, at: q(PENS[n] ? `#placebar [data-v=${PENS[n]}]` : '#placebar [data-a=undo]') }; if (M.housed(S)) return { say: 'end', at: q('#placebar [data-a=endroad]') };
      if (ui.road.mode === 'draw') return { say: S.lots.length ? 'more' : 'draw', path: spot() }; return S.lots.length && farLot(S) ? { say: 'lost', at: q('#placebar [data-a=endroad]') } : { say: S.lots.length ? 'again' : 'pen', at: q('#placebar [data-a=pen][data-v=draw]') };
    }
    if (onPc()) { const x = q('#pcthumbs [data-a=quarter]'); return x ? { say: 'pick', at: x } : { say: 'open', at: shelfAt('habitat', '') }; }
    return ui.panel?.k === 'build' ? { say: 'pick', at: q('#pbody [data-a=quarter]') || q('#ptabs [data-v=rues]') } : { say: 'open', at: tab('build') };
  },
  maison: (S) => ({ say: 'wait', look: first(S, 'residence') }), lire: sheet('residence'),
  ferme: build('ferme', { prod: 'repas' }), champs: fields, recolte: sheet('ferme'), cuisine: build('cuisine', { prod: 'repas' }), plat: sheet('cuisine'), marche: build('marche', { cat: 'services' }),
  bilan: (S, ui) => (ui.panel?.k === 'res' && (ui.panel.r ?? ui.panel.id) === 'repas' ? { say: 'in' } : ui.panel ? shut() : onPc() ? { say: 'open', at: q('#pcres [data-a=res][data-v=repas]') || q('#pcres [data-a=pc-pick]') } : ui.drop === 'res' ? { say: 'open', at: q('#drop [data-a=res][data-v=repas]') } : { say: 'open', at: q('#res') }),
  carriere: build('carriere', { prod: 'pierre' }), pierre: sheet('carriere'), besoin: (S, ui) => (ui.panel?.k === 'site' ? { say: 'in' } : { say: 'open', at: tab('site') }),
};
/** Ce qui attend une route : un bâtiment, ou le premier quartier s'il ne touche rien. */
const cut = (S) => S.buildings.find((x) => x.far) || (!M.housed(S) ? farLot(S) : null);
/** Un bâtiment sans route passe avant tout : le doigt suit le chemin le plus court. */
function road(S, ui) {
  const b = cut(S); const l = S.buildings.some((x) => x.far) ? '' : 'l'; if (ui.road && !b) return { say: `${l}end`, at: q('#placebar [data-a=endroad]') };
  if (ui.road && ui.road.mode !== 'draw') return { say: 'pen', at: q('#placebar [data-a=pen][data-v=draw]') };
  if (ui.road) { const way = connection(S, b.c, b.r); return { say: `${l}draw`, path: way?.length ? way.reverse().map((k) => [(k % N) + 0.5, Math.floor(k / N) + 0.5]) : null }; }
  if (onPc()) return { say: `${l}open`, at: q('#pcdock [data-a=roads]') };
  return ui.panel?.k === 'build' ? { say: 'pick', at: q('#pbody [data-a=roads]') || q('#ptabs [data-v=rues]') } : { say: `${l}open`, at: tab('build') };
}
/** Une suite d'images légendées, pour montrer une règle d'un coup d'œil. */
const PIC = { cuisine: 'usine', quartier: 'build', commerce: 'shop', emploi: 'outils' };
const flow = (...l) => `<div class="tflow">${l.map((k) => `<span>${ic(PIC[k] || k)}<small>${t(`tf_${k}`)}</small></span>`).join(ic('chevron'))}</div>`;
const ART = { quartier: () => flow('quartier', 'pop', 'home'), ferme: () => flow('ble', 'cuisine', 'repas', 'pop'), marche: () => flow('commerce', 'pop') };
export function createTour({ get, view, say = () => {} }) {
  const el = document.createElement('div'); el.id = 'finger'; el.hidden = true; el.innerHTML = HAND; const veil = document.createElement('div'); veil.id = 'veil'; veil.hidden = true; document.body.append(veil, el);
  shown = (c, r) => { const [x, y] = view.screenOf(c, r); const g = document.querySelector('#guide')?.getBoundingClientRect(); const p = q('#placebar')?.getBoundingClientRect(); const over = (e) => e?.width && x > e.left - 18 && x < e.right + 18 && y > e.top - 26 && y < e.bottom + 18; return x > 12 && y > 12 && x < innerWidth - 12 && y < innerHeight - 12 && !over(g) && !over(p) && !over(q('#camera')?.getBoundingClientRect()); };
  let now = null; const eyed = new Set(); let eyedIn = null; let aimed = ''; /* `eyed` : les étapes déjà centrées, la vue n'est prise qu'une fois par étape */ let box = null; let boxOf = null; let last = null; let clock = 0; let stamp = 0; let cheer = null; let kept = '';
  const live = () => { const { S, modal } = get(); return !!S && !modal && !S.land && S.flags.tuto === 99 && !!S.guide?.on; };
  const spot = () => { const { S } = get(); if (boxOf !== S.lots) { boxOf = S.lots; box = goodDistrict(S); } if (!box) return null; const [a, b, c, d] = box; const flat = d - b === 1;
    const seen2 = Array.from({ length: flat ? c - a + 1 : d - b + 1 }, (_, i) => i).filter((i) => (flat ? shown(a + i + 0.5, b + 0.5) && shown(a + i + 0.5, d + 0.5) : shown(a + 0.5, b + i + 0.5) && shown(c + 0.5, b + i + 0.5))); // la partie de la bande que rien ne recouvre
    const [u, v] = seen2.length >= 2 ? [seen2[0], seen2.at(-1)] : [0, flat ? c - a : d - b]; return flat ? [[a + u + 0.5, b + 0.5], [a + v + 0.5, d + 0.5]] : [[a + 0.5, b + u + 0.5], [c + 0.5, b + v + 0.5]]; };
  /** Un tracé proposé doit se voir en entier : s'il passe sous une bulle ou sous les boutons, la caméra y va, une seule fois par tracé. */
  function aim(ui) {
    const l = now.path; if (!l?.length || !ui.road) { aimed = ''; return; } const id = `${l[0]}|${l[l.length - 1]}`; if (id === aimed) return; aimed = id;
    const top = q('#guide')?.getBoundingClientRect().bottom || 0; const foot = q('#placebar')?.getBoundingClientRect(); const low = foot?.height ? foot.top : innerHeight; const wide = innerWidth > innerHeight && innerHeight < 480; const side = wide ? q('#guide')?.getBoundingClientRect().right || 0 : 0;
    if (l.every(([c, r]) => { const [x, y] = view.screenOf(c, r); return x > side + 10 && x < innerWidth - 10 && (wide || y > top + 10) && y > 10 && y < low - 10; })) return;
    view.inset(wide ? -side : 0, innerHeight - low - (wide ? 0 : top)); const mid = (i) => (Math.min(...l.map((p) => p[i])) + Math.max(...l.map((p) => p[i]))) / 2; view.look((mid(0) - N / 2) * 2, (mid(1) - N / 2) * 2, view.cam.td);
  }
  const b1 = (v, key, cls = 'soft small') => `<button type="button" class="btn ${cls}" data-a="guidego" data-v="${v}">${t(key)}</button>`; const icon = (v, i, key) => `<button type="button" class="round" data-a="guidego" data-v="${v}" aria-label="${t(key)}">${ic(i)}</button>`;
  /** Chiffres vrais de la ville, pour les phrases du guide. */
  function facts(S) { const r = S.flow.r.repas; const b = first(S, 'ferme'); return { n: num(access(S).n), m: num(S.buildings.filter((x) => x.type === 'residence' && !x.far).length), p: num(S.flow.pop), f: num(b?.plots?.length || 0), g: num(M.FULL_FIELD), a: num(r.made, 1), b: num(r.demand, 1), s: num(Math.floor(S.stock.repas)), c: num(Math.max(1, Math.ceil((S.camp || 0) / 60))), d: num(S.flow.pop * PEOPLE.meals, 1) }; }
  const pill = (m, note) => `<button type="button" class="gpill" data-a="guidego" data-v="big">${ic('livre')}<span><b>${t('gud_n', { a: M.MISSION_KEYS.indexOf(m) + 1, b: 6 })} · ${t(`gut_${m}`)}</b>${note ? `<small>${note}</small>` : ''}</span>${ic('chevron')}</button>`;
  const dots = (S, m) => `<span class="gdots" aria-hidden="true">${M.MISSION_KEYS.map((x) => `<i class="${x === m ? 'on' : M.complete(S, x) ? 'done' : ''}"></i>`).join('')}</span>`;
  const frame = (S, m, text, extra, buttons, tools = true) => `<div class="face">${FACES[M.whoOf(m)]}</div><div class="say"><div class="gtop"><b>${t('gud_n', { a: M.MISSION_KEYS.indexOf(m) + 1, b: 6 })} · ${t(`gut_${m}`)}</b>${dots(S, m)}${tools ? `${icon('small', 'reduire', 'gud_small')}${icon('quit', 'close', 'gud_quit')}` : ''}</div>${text}${extra}<div class="row">${buttons}</div></div>`;
  /** Relecture : les objectifs défilent, la ville sert d'exemple et rien ne change. */
  const review = (S, m) => frame(S, m, `<p>${hands(t(forScreen(`gur_${m}`), facts(S)))}</p>`, M.complete(S, m) || S.prep != null ? `<p class="gfact">${ic(M.complete(S, m) ? 'check' : 'horloge')}${t(M.complete(S, m) ? `guf_${m}` : 'gud_todo', facts(S))}</p>` : '', b1('next', M.MISSION_KEYS.at(-1) === m ? 'gud_end' : 'in_next', 'main small'));
  /** Après les six objectifs : trois directions, aucune obligatoire. */
  const finale = (S) => `<div class="face">${FACES.ines}</div><div class="say"><div class="gtop"><b>${t(M.allMet(S) ? 'gud_fin' : 'gud_fin0')}</b></div><p>${t(M.allMet(S) ? 'gud_fin_d' : 'gud_fin0_d')}</p><div class="gways">${[['quartier', 'home'], ['production', 'usine'], ['iter', 'site']].map(([k, i]) => `<button type="button" class="btn soft" data-a="guidego" data-v="way:${k}">${ic(i)}<span>${t(`guw_${k}`)}</span></button>`).join('')}</div><div class="row">${b1('quit', 'gud_end', 'main small')}</div></div>`;
  return {
    get on() { return live(); },
    /** Rien n'est demandé au joueur en ce moment : les autres messages peuvent passer. */
    get busy() { return live() && !this.idle; },
    get idle() { const G = get().S?.guide; return !live() || !!G.small || !!now?.wait; },
    /** Avant le premier quartier : la barre de tracé reste simple. */
    get fresh() { return live() && !get().S.guide.view && !M.housed(get().S); },
    /** Un bouton utile plus tard n'apparaît pas avant le premier quartier. */
    sees() { return !this.fresh; },
    get spot() { return this.fresh ? spot() : null; },
    /** Où proposer ce bâtiment pendant les premiers pas : la cuisine près de la ferme, le marché près des maisons. */
    near(type) { const { S } = get(); const b = live() && S.buildings.find((x) => x.type === { cuisine: 'ferme', marche: 'residence' }[type]); return b ? [b.c, b.r] : null; },
    /** Premier quartier sans route : la parcelle à relier. */
    get lost() { return this.fresh ? cut(get().S) : null; },
    /** Centre et recul de caméra pour voir tout le chemin qui manque à un bâtiment. */
    way(b) { const { S } = get(); const w = live() && b?.far && connection(S, b.c, b.r); if (!w?.length) return null; const c = [b.c, ...w.map((k) => k % N)]; const r = [b.r, ...w.map((k) => Math.floor(k / N))]; const mid = (l) => (Math.min(...l) + Math.max(...l)) / 2; const far = Math.max(Math.max(...c) - Math.min(...c), Math.max(...r) - Math.min(...r)); return { c: mid(c), r: mid(r), d: (40 + far * 4) * (innerWidth < innerHeight ? Math.max(1, 844 / innerHeight) : 1) }; },
    /** Boutons de la fiche. Renvoie ce que l'écran doit faire ensuite, ou ''. */
    go(v) {
      const { S } = get(); const G = S.guide; if (v === 'small') G.small = true; else if (v === 'big') G.small = false; else if (v === 'show') { G.show = true; eyed.clear(); } else if (v === 'hide') G.show = false; else if (v === 'next') M.turnPage(S); else if (v === 'skip') { const k = now?.k; if (k) M.skip(S, k); } else if (v === 'quit') { M.quit(S); now = null; for (const k of ['construire', 'quartier', 'terrain']) S.flags[`le_${k}`] = true; return 'left'; } else if (v.startsWith('way:')) { M.quit(S); now = null; return v; }
      else if (v === 'ok') { if (/^b\d/.test(now?.say)) S.flags.pens = (S.flags.pens || 0) + 1; else if (now?.k && M.TASKS[now.k].read) M.read(S, now.k); } return '';
    },
    /** Contenu de la bulle, ou une chaîne vide quand le guide dort. */
    html() {
      if (!live()) { now = null; return ''; } const { S, ui } = get(); const G = S.guide; if (G.view) { now = { review: true }; return review(S, G.view); }
      const was = M.MISSION_KEYS.filter((m) => M.complete(S, m)).join(); for (const k of M.witness(S)) if (kept !== '') say(t(`m_g_${k}`)); if (kept !== '' && was !== kept) { const m = M.MISSION_KEYS.find((x) => was.includes(x) && !kept.includes(x)); if (m && m !== 'reperer' && !M.tasksOf(m).every((k) => G.skip[k])) cheer = { m, at: performance.now() }; } kept = was || '-';
      const c = ui.road?.lots && !ui.road.shops ? { m: 'loger', k: 'quartier', wait: false } : ui.road?.field ? { m: 'cultiver', k: 'champs', wait: false } : M.current(S); if (!c) { now = { end: true }; return G.small ? pill('iter', t(M.allMet(S) ? 'gud_fin' : 'gud_fin0')) : finale(S); }
      const lost = !ui.place && !ui.road?.lots && !ui.road?.field && !!cut(S); const roads = lost || (ui.road && !ui.road.lots && !ui.road.field && !ui.road.line && !ui.road.keep && !ui.road.plan && now?.lane); const x = roads ? { ...road(S, ui), lane: true } : HOW[c.k](S, ui, spot); const why = c.wait ? M.stall(S, c.k) : null; now = { ...x, ...c };
      const T = M.TASKS[c.k]; const show = !!G.show && !c.wait; const rest = x.say === 'open' && !roads; if (!show && !/^b\d/.test(x.say)) { now.at = null; now.path = null; } const f = facts(S); if (eyedIn !== S) { eyedIn = S; eyed.clear(); } if ((show || c.k === 'lire') && now.look && !eyed.has(c.k)) { eyed.add(c.k); view.lookAt(now.look, 46); }
      if (G.small) return pill(c.m, c.wait ? t(`gus_${why.k}`, { x: why.res ? t(`r_${why.res}`).toLowerCase() : '' }) : t(forScreen(`guk_${c.k}`))); if (ui.panel && rest && !show) return pill(c.m, t(forScreen(`guk_${c.k}`)));
      const key = roads ? `tu_route_${x.say}` : c.wait ? `guw_${c.k}` : x.say === 'shut' ? 'tu_haut_shut' : rest && !(show && now.at) ? `gum_${c.k}` : x.say === 'in' ? (c.k === 'bilan' && S.camp > 0 && S.flow.r.repas.demand < 0.05 ? 'gui_bilan0' : `gui_${c.k}`) : `tu_${c.k}_${x.say}`; const plain = forScreen(!show && /draw$/.test(x.say) ? `${key}0` : c.k === 'geste' && byMouse() ? 'gum_geste_m' : key);
      const text = `<p>${hands(t(plain, { ...f, n: BUILDINGS[c.k]?.cost ?? f.n }))}</p>`; const glad = rest && cheer && performance.now() - cheer.at < 30000 ? `<p class="gfact">${ic('check')}${t(`guf_${cheer.m}`, f)}</p>` : '';
      const state = c.wait ? `<p class="gfact ${['temps', 'familles', 'pause'].includes(why.k) ? '' : 'bad'}">${ic(why.k === 'pause' ? 'pause' : ['temps', 'familles'].includes(why.k) ? 'horloge' : 'souci')}${t(`gus_${why.k}`, { x: why.res ? t(`r_${why.res}`).toLowerCase() : '' })}</p>` : c.k === 'quartier' && S.lots.length ? `<p class="gfact">${ic('home')}${t('gud_lots', f)}</p>` : c.k === 'champs' && ui.road?.field ? `<p class="gfact">${ic('ble')}${t('gud_field', f)}</p>` : '';
      const can = !!HOW[c.k] && c.k !== 'geste' && !c.wait; const okay = x.ok || (T.read && (x.say === 'in' || c.k === 'geste')); if (now.at && now.at !== last && now.at.closest('#pbody, #ptabs, #drop')) now.at.scrollIntoView({ block: 'nearest', inline: 'nearest' }); last = now.at; aim(ui);
      return frame(S, c.m, glad + text, `${rest && !show && !glad && ART[c.k] ? ART[c.k]() : ''}${state}`, `${okay ? b1('ok', 'ok', 'main small') : ''}${can && !okay ? (show ? b1('hide', 'gud_hide') : b1('show', 'tour_help', 'main small')) : ''}${okay && !x.ok ? '' : b1('skip', 'gud_skip')}`);
    },
    /** Place le doigt à chaque image : sur un bouton, ou le long d'un tracé sur la carte. Un bouton absent n'a pas de doigt : la phrase donne le chemin. */
    frame(time) {
      const dt = Math.min(0.1, (time - stamp) / 1000 || 0); stamp = time; const on = now && live() && !get().S.guide.small; let x; let y;
      if (on && now.at?.isConnected) { const r = seen(now.at); if (r.width > 0 && r.height > 0) { x = r.left + r.width / 2; y = r.top + r.height * 0.6; } }
      else if (on && now.path) {
        clock = (clock + dt / 2.6) % 1; const k = Math.min(1, Math.max(0, clock * 1.4 - 0.15)) * (now.path.length - 1); const i = Math.min(now.path.length - 1, Math.floor(k)); const a = now.path[i]; const b = now.path[Math.min(now.path.length - 1, i + 1)];
        [x, y] = view.screenOf(a[0] + (b[0] - a[0]) * (k - i), a[1] + (b[1] - a[1]) * (k - i));
      }
      el.hidden = x == null; const ring = on && now.at?.isConnected && !el.hidden; veil.hidden = !ring; document.body.classList.toggle('touring', !!on && get().S.guide.show === true); document.body.classList.toggle('tracing', !!on && !!now.path);
      if (ring) { const r = seen(now.at); veil.style.cssText = `transform:translate(${(r.left - 5).toFixed(0)}px,${(r.top - 5).toFixed(0)}px);width:${(r.width + 10).toFixed(0)}px;height:${(r.height + 10).toFixed(0)}px`; }
      if (el.hidden) return; el.classList.toggle('drag', !now.at); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    },
  };
}
export const middle = ([a, b]) => ({ c: Math.round((a[0] + b[0]) / 2) - SIZE / 2, r: Math.round((a[1] + b[1]) / 2) - SIZE / 2 });
