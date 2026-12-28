// Premiers pas : un doigt montre où toucher, une bulle dit pourquoi. Le joueur fait chaque geste lui-même ; tant que l'étape dure, seul l'élément montré répond (et « Passer »).
import { BUILDINGS, N, OFF, SIZE } from '../core/data.js';
import { terrain, connection, key, farms, plotError, shuts, occupancy, wideOf, tallOf, roadError, network } from '../core/world.js';
import { access, farLot, cellsOf } from '../core/town.js';
import { t } from '../core/i18n.js';
import { FACES } from './faces.js';
import { ic } from './icons.js';
import { JOBS, WANTS } from '../core/data.js';

const q = (s) => [...document.querySelectorAll(s)].find((e) => e.getBoundingClientRect().width > 0) || null;
const tab = (k) => q(`#tabs [data-v=${k}]`); const card = (k) => q(`#pbody [data-a=build][data-v=${k}]`);
const HAND = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="tap" cx="22" cy="12" r="10"/><g class="hand"><path d="M17 14a5 5 0 0 1 10 0v17l1-6a5 5 0 0 1 9 1l1 1a4.6 4.6 0 0 1 8 2l1 1a4.3 4.3 0 0 1 7 3v11c0 9-6 15-15 15h-5c-6 0-10-3-13-8L10 39c-2-4 3-8 6-4l1 2z" fill="#fff" stroke="#12284a" stroke-width="3" stroke-linejoin="round"/><path d="M27 31v6M37 28v8M46 31v6" stroke="#12284a" stroke-width="2.5" stroke-linecap="round" fill="none"/></g></svg>';
const homes = (S) => S.buildings.filter((b) => b.type === 'residence' && !b.far).length;
const housed = (S) => homes(S) >= 4 || homes(S) + access(S).n >= 4; // de quoi loger les 40 premiers, au bord d'une route
const PENS = ['move', 'draw', 'erase']; // boutons présentés avant le premier tracé, puis Annuler et Terminer
/** Partie visible d'un élément : une carte plus haute que la liste qui défile est coupée à ses bords. */
function seen(e) { const r = e.getBoundingClientRect(); const b = e.closest('#pbody, #ptabs')?.getBoundingClientRect() || { left: 0, top: 0, right: innerWidth, bottom: innerHeight }; const left = Math.max(r.left, b.left); const top = Math.max(r.top, b.top); return { left, top, width: Math.min(r.right, b.right) - left, height: Math.min(r.bottom, b.bottom) - top }; }
const has = (S, type) => S.buildings.some((b) => b.type === type);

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
function build(type, shelf) {
  return { id: type, who: type === 'marche' ? 'camille' : 'marcel', done: (S) => has(S, type), now(S, ui) {
    if (ui.place?.type === type) return { say: 'here', at: q('#placebar [data-a=place]') };
    if (ui.panel?.k !== 'build') return { say: 'open', at: tab('build') };
    if (card(type)) return { say: 'pick', at: card(type) };
    if (shelf.cat && ui.cat !== shelf.cat) return { say: 'pick', at: q(`#ptabs [data-v=${shelf.cat}]`) };
    if (shelf.prod && ui.cat !== 'production') return { say: 'pick', at: q('#ptabs [data-v=production]') };
    if (shelf.prod && ui.prod && ui.prod !== shelf.prod) return { say: 'pick', at: q('#pbody .prodh [data-a=prod]') };
    return { say: 'pick', at: q(`#pbody [data-a=prod][data-v=${shelf.prod}]`) };
  } };
}
/** Le meilleur bord de la ferme : une ligne de cases à semer d'un seul geste. */
function row(S, b) {
  const occ = occupancy(S); const w = wideOf(b); const h = tallOf(b); let best = []; const at = (n) => Array.from({ length: w + 2 }, (_, i) => [b.c - 1 + i, b.r - n]);
  const sides = [1, 2, 3].flatMap((n) => [at(n), Array.from({ length: w + 2 }, (_, i) => [b.c - 1 + i, b.r + h - 1 + n]), Array.from({ length: h + 2 }, (_, i) => [b.c - n, b.r - 1 + i]), Array.from({ length: h + 2 }, (_, i) => [b.c + w - 1 + n, b.r - 1 + i])]);
  for (const l of sides) { const set = new Set(b.plots); let run = []; const good = l.filter(([c, r]) => !set.has(key(c, r)) && shown(c + 0.5, r + 0.5)); for (let turn = 0; turn < 2; turn += 1) for (const [c, r] of good) if (!set.has(key(c, r)) && !plotError(S, b, c, r, occ, set)) { set.add(key(c, r)); run.push([c, r]); } run = run.sort((p, q2) => p[0] - q2[0] || p[1] - q2[1]); if (run.length > best.length) { const full = new Map(occ); for (const [c, r] of run) full.set(key(c, r), b.id); if (!shuts(S, b, full)) best = run; } }
  return best.length ? best.map(([c, r]) => [c + 0.5, r + 0.5]) : null;
}
const bare = (S) => S.buildings.find((b) => b.type === 'ferme' && farms(b) && b.plots.length < 4);
let shown = () => true; // cette case se voit-elle entre la bulle et la barre du bas ?
/** Dessiner les champs de la première ferme. */
const FIELDS = { id: 'champs', who: 'marcel', done: (S, ui) => !ui.road?.field && !bare(S), now(S, ui) {
  const b = ui.road?.field ? S.buildings.find((x) => x.id === ui.road.field) : bare(S); if (!b) return { say: 'end', at: q('#placebar [data-a=endroad]') };
  if (ui.road?.field) { const path = ui.road.mode === 'draw' && b.plots.length < 12 && row(S, b); return ui.road.mode !== 'draw' ? { say: 'pen', at: q('#placebar [data-a=pen][data-v=draw]') } : path ? { say: 'draw', path } : { say: 'end', at: q('#placebar [data-a=endroad]') }; }
  return ui.panel?.k === 'building' && ui.panel.id === b.id ? { say: 'pick', at: q('#pbody [data-a=fields]') } : { say: 'open', path: [[b.c + 1, b.r + 1], [b.c + 1, b.r + 1]] };
} };
/** Une suite d'images légendées, pour montrer une règle d'un coup d'œil. */
const PIC = { quartier: 'build', commerce: 'shop', emploi: 'outils' };
const flow = (...l) => `<div class="tflow">${l.map((k) => `<span>${ic(PIC[k] || k)}<small>${t(`tf_${k}`)}</small></span>`).join(ic('chevron'))}</div>`;
/** Les quatre types d'habitants, avec ce que chacun demande en plus du précédent. */
const TYPES = () => `<div class="ttypes">${JOBS.map((k, i) => `<span>${ic(k)}<small>${t(`jobs_${k}`)}</small><i>${WANTS[i].map((n) => ic(n)).join('')}</i></span>`).join('')}</div>`;
const shut = () => ({ say: 'shut', at: q('#phead [data-a=close]') });
/** Le joueur se débrouille : aucun doigt, tout répond. Le guidage ne revient que s'il le demande. */
const alone = (s) => ({ ...s, now: (S, ui) => (S.flags.help === s.id || ui.place?.type === s.id ? s.now(S, ui) : { say: 'solo', any: true, help: true }) });
/** Un calque à ouvrir, puis à lire. */
const layer = (id, k, face) => ({ id, who: face, menu: true, now: (S, ui) => (ui.panel ? shut() : ui.layer === k ? { say: 'in', ok: true, far: true } : ui.layer ? { say: 'chip', at: q(`#layerbar [data-v=${k}]`) } : { say: 'open', at: q('#layers') }) });
const house = (S) => S.buildings.find((b) => b.type === 'residence' && !b.far);
/** Visite d'un menu : on montre son bouton, puis on dit à quoi il sert une fois qu'il est ouvert. */
const menu = (k, face) => ({ id: `m_${k}`, who: face, menu: true, now: (S, ui) => (ui.panel?.k === k ? { say: 'in', ok: true } : { say: 'open', at: tab(k) }) });

export const STEPS = [
  { id: 'quartier', who: 'camille', done: (S, ui) => housed(S) && !ui.road, now(S, ui, spot) {
    if (ui.road && housed(S)) return { say: 'end', at: q('#placebar [data-a=endroad]'), clear: true };
    if (ui.road?.lots) {
      const n = S.flags.pens || 0; if (n <= PENS.length) return { say: `b${n}`, ok: true, at: q(PENS[n] ? `#placebar [data-v=${PENS[n]}]` : '#placebar [data-a=undo]') };
      if (ui.road.mode === 'draw') return { say: S.lots.length ? 'more' : 'draw', path: spot() };
      return S.lots.length && farLot(S) ? { say: 'lost', at: q('#placebar [data-a=endroad]'), free: true, clear: true } : { say: S.lots.length ? 'again' : 'pen', at: q('#placebar [data-a=pen][data-v=draw]'), free: S.lots.length > 0, clear: S.lots.length > 0 };
    }
    if (!S.flags.idee && !S.lots.length) return { say: 'idee', ok: true, art: flow('quartier', 'pop', 'home') };
    return ui.panel?.k === 'build' ? { say: 'pick', at: q('#pbody [data-a=quarter]') || q('#ptabs [data-v=rues]') } : { say: S.lots.length ? 'wopen' : 'open', at: tab('build') };
  } },
  { id: 'arrivee', who: 'camille', menu: true, now: (S) => (house(S) ? { say: 'in', ok: true, look: house(S), art: flow('route', 'repas', 'eau', 'commerce', 'emploi').replace('tflow', 'tflow all') } : { say: 'wait' }) },
  { id: 'types', who: 'camille', menu: true, now: () => ({ say: 'in', ok: true, art: TYPES() }) },
  { id: 'maison', who: 'camille', menu: true, now(S, ui) {
    if (ui.panel) return S.buildings.find((b) => b.id === ui.panel.id)?.type === 'residence' ? { say: 'in', ok: true } : shut();
    const b = house(S); const p = b && [b.c + 1, b.r + 1]; return b ? { say: 'open', path: [p, p], look: b } : { say: 'in', ok: true };
  } },
  layer('ressources', 'mines', 'ines'), layer('terre', 'champ', 'ines'),
  build('ferme', { prod: 'repas' }), FIELDS, build('cuisine', { prod: 'repas' }), build('marche', { cat: 'services' }),
  { id: 'boucle', who: 'camille', menu: true, now: (S, ui) => (ui.panel ? shut() : { say: 'in', ok: true, art: flow('pop', 'usine', 'repas', 'credits', 'home') }) },
  alone(build('carriere', { prod: 'pierre' })),
  layer('air', 'air', 'ines'), { id: 'propre', who: 'ines', menu: true, now: () => ({ say: 'in', ok: true }) },
  menu('manage', 'camille'), menu('research', 'ines'), menu('site', 'marcel'),
  { id: 'haut', who: 'camille', menu: true, now: (S, ui) => (ui.panel ? shut() : { say: 'in', ok: true, at: q('#goal') }) },
  { id: 'fin', who: 'ines', menu: true, now: () => ({ say: 'in', ok: true }) },
];
/** Ce qui attend une route : un bâtiment, ou le premier quartier s'il ne touche rien. */
const cut = (S) => S.buildings.find((x) => x.far) || (S.flags.tour === 0 && !housed(S) ? farLot(S) : null);
/** Un bâtiment sans route passe avant tout : le doigt suit le chemin le plus court. */
const ROAD = { id: 'route', who: 'marcel', now(S, ui) {
  const b = cut(S); const l = S.flags.tour === 0 ? 'l' : ''; if (ui.road && !ui.road.lots && !b) return { say: `${l}end`, at: q('#placebar [data-a=endroad]') };
  if (ui.road && !ui.road.lots && ui.road.mode !== 'draw') return { say: 'pen', at: q('#placebar [data-a=pen][data-v=draw]') };
  if (ui.road && !ui.road.lots) { const way = connection(S, b.c, b.r); return { say: `${l}draw`, path: way?.length ? way.reverse().map((k) => [(k % N) + 0.5, Math.floor(k / N) + 0.5]) : null }; }
  return ui.panel?.k === 'build' ? { say: 'pick', at: q('#pbody [data-a=roads]') || q('#ptabs [data-v=rues]') } : { say: `${l}open`, at: tab('build') };
} };
const DONE = 99; const PARTS = ['quartier', 'ressources', 'boucle', 'm_manage']; // les habitants, les matières, la ville qui tourne, les menus
const at = (id) => STEPS.findIndex((s) => s.id === id);

export function createTour({ get, view }) {
  const el = document.createElement('div'); el.id = 'finger'; el.hidden = true; el.innerHTML = HAND; const veil = document.createElement('div'); veil.id = 'veil'; veil.hidden = true; document.body.append(veil, el);
  shown = (c, r) => { const [x, y] = view.screenOf(c, r); const g = document.querySelector('#guide')?.getBoundingClientRect(); const p = q('#placebar')?.getBoundingClientRect(); const over = (e) => e?.width && x > e.left - 18 && x < e.right + 18 && y > e.top - 26 && y < e.bottom + 18; return x > 12 && y > 12 && x < innerWidth - 12 && y < innerHeight - 12 && !over(g) && !over(p) && !over(q('#camera')?.getBoundingClientRect()); };
  let now = null; let eyed = ''; let aimed = ''; let box = null; let boxOf = null; let last = null; let clock = 0; let stamp = 0;
  const live = () => { const { S, modal } = get(); return !!S && !modal && S.slot === 'campagne' && !S.land && S.flags.tuto === DONE && S.flags.tour < DONE; };
  const spot = () => { const { S } = get(); if (boxOf !== S.lots) { boxOf = S.lots; box = goodDistrict(S); } if (!box) return null; const [a, b, c, d] = box; const flat = d - b === 1;
    const seen2 = Array.from({ length: flat ? c - a + 1 : d - b + 1 }, (_, i) => i).filter((i) => (flat ? shown(a + i + 0.5, b + 0.5) && shown(a + i + 0.5, d + 0.5) : shown(a + 0.5, b + i + 0.5) && shown(c + 0.5, b + i + 0.5))); // la partie de la bande que rien ne recouvre
    const [u, v] = seen2.length >= 2 ? [seen2[0], seen2.at(-1)] : [0, flat ? c - a : d - b]; return flat ? [[a + u + 0.5, b + 0.5], [a + v + 0.5, d + 0.5]] : [[a + 0.5, b + u + 0.5], [c + 0.5, b + v + 0.5]]; };
  function step() {
    const { S, ui } = get(); const f = S.flags; while (STEPS[f.tour]?.done?.(S, ui)) f.tour += 1; const s = STEPS[f.tour]; if (ui.road?.field) return FIELDS;
    const lost = !ui.road?.lots && (!!cut(S) || (ui.road && !ui.road.lots)); return lost && !ui.place ? ROAD : s;
  }
  /** La bulle est-elle recouverte ? Le joueur doit toujours pouvoir l'atteindre : sinon, rien n'est bloqué. */
  const sunk = () => { const b = q('#guide [data-a=guide-ok]') || q('#guide [data-a=tour-skip]'); if (!b) return true; const r = b.getBoundingClientRect(); return !document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('#guide'); };
  /** Ce qui répond pendant l'étape. La carte reste libre quand il faut y tracer ou y choisir une place. */
  function allowed(node) {
    if (!now || !live() || now.any || !(now.at || now.path || now.ok)) return true; if (!(node instanceof Element)) return true;
    if (node.closest('#guide, #modal, #film, [data-a=close]') || (now.free && node.closest('#placebar, #stage, #camera')) || sunk()) return true; if (now.at?.contains(node) && !now.ok) return true; return !!(now.path || now.say === 'here') && !!node.closest('#stage, #camera');
  }
  const stop = (e) => { if (allowed(e.target)) return; e.stopImmediatePropagation(); e.preventDefault(); };
  /** Un tracé proposé doit se voir en entier : s'il passe sous une bulle ou sous les boutons, la caméra y va, une seule fois par tracé. */
  function aim(ui) {
    const l = now.path; if (!l?.length || !ui.road) { aimed = ''; return; } const id = `${l[0]}|${l[l.length - 1]}`; if (id === aimed) return; aimed = id;
    const top = q('#guide')?.getBoundingClientRect().bottom || 0; const foot = q('#placebar')?.getBoundingClientRect(); const low = foot?.height ? foot.top : innerHeight; const wide = innerWidth > innerHeight && innerHeight < 480; const side = wide ? q('#guide')?.getBoundingClientRect().right || 0 : 0;
    if (l.every(([c, r]) => { const [x, y] = view.screenOf(c, r); return x > side + 10 && x < innerWidth - 10 && (wide || y > top + 10) && y > 10 && y < low - 10; })) return;
    if (!wide) view.inset(0, innerHeight - low - top); const mid = (i) => (Math.min(...l.map((p) => p[i])) + Math.max(...l.map((p) => p[i]))) / 2; view.look((mid(0) - N / 2) * 2, (mid(1) - N / 2) * 2, view.cam.td);
  }
  document.addEventListener('click', stop, true); document.addEventListener('pointerdown', (e) => { if (e.target.closest?.('#stage')) stop(e); }, true); document.addEventListener('wheel', (e) => { if (e.target.closest?.('#stage')) stop(e); }, { capture: true, passive: false });
  return {
    get on() { return live(); },
    /** Cette étape est-elle atteinte ? Un bouton présenté pendant la visite n'apparaît pas avant. */
    sees(id) { return !live() || get().S.flags.tour >= at(id); },
    /** Zone conseillée pour le premier quartier, tant qu'il n'est pas tracé. */
    get spot() { return live() && get().S.flags.tour === 0 && !housed(get().S) ? spot() : null; },
    /** Où proposer ce bâtiment pendant les premiers pas : la cuisine près de la ferme, le marché près des maisons. */
    near(type) { const { S } = get(); const b = live() && S.buildings.find((x) => x.type === { cuisine: 'ferme', marche: 'residence' }[type]); return b ? [b.c, b.r] : null; },
    /** Premier quartier sans route : la parcelle à relier. */
    get lost() { return live() && get().S.flags.tour === 0 ? cut(get().S) : null; },
    /** Centre et recul de caméra pour voir tout le chemin qui manque à un bâtiment. */
    way(b) { const { S } = get(); const w = live() && b?.far && connection(S, b.c, b.r); if (!w?.length) return null; const c = [b.c, ...w.map((k) => k % N)]; const r = [b.r, ...w.map((k) => Math.floor(k / N))]; const mid = (l) => (Math.min(...l) + Math.max(...l)) / 2; const far = Math.max(Math.max(...c) - Math.min(...c), Math.max(...r) - Math.min(...r)); return { c: mid(c), r: mid(r), d: (40 + far * 4) * (innerWidth < innerHeight ? Math.max(1, 844 / innerHeight) : 1) }; },
    skip() { const { S } = get(); S.flags.tour = DONE; for (const k of ['construire', 'quartier', 'terrain']) S.flags[`le_${k}`] = true; now = null; },
    help() { const { S } = get(); S.flags.help = STEPS[S.flags.tour]?.id; },
    ok() { const { S, ui } = get(); if (!live()) return; if (now?.say === 'idee') { S.flags.idee = true; return; } if (S.flags.tour === 0 && ui.road?.lots) { S.flags.pens = (S.flags.pens || 0) + 1; return; } if (!STEPS[S.flags.tour]?.menu) return; if (['terre', 'propre'].includes(STEPS[S.flags.tour].id)) ui.layer = ''; S.flags.tour += 1; if (S.flags.tour >= STEPS.length) this.skip(); },
    /** Texte de la bulle, ou une chaîne vide quand la visite est finie. */
    html() {
      if (!live()) { now = null; return ''; } const { S, ui } = get(); const s = step(); now = { s, ...s.now(S, ui, spot) }; const part = PARTS.filter((k) => at(k) <= S.flags.tour).length;
      const eye = now.far ? s.id : now.look ? `${s.id}${now.look.id}` : ''; if (eye && eye !== eyed) { if (now.far) view.overview(); else view.lookAt(now.look, 46); } eyed = eye;
      if (now.at && now.at !== last && now.at.closest('#pbody, #ptabs')) now.at.scrollIntoView({ block: 'nearest', inline: 'nearest' }); last = now.at; aim(ui);
      return `<div class="face">${FACES[s.who]}</div><div class="say"><b>${t(`tt_${s.id}`)}<i>${t('tour_part', { a: part, b: PARTS.length })}</i></b><p>${t(`tu_${s.id}_${now.say}`, { n: BUILDINGS[s.id]?.cost || 0 })}</p>${now.art || ''}<div class="row">${now.ok ? `<button type="button" class="btn main small" data-a="guide-ok">${t(s.id === 'fin' ? 'in_go' : 'ok')}</button>` : ''}${now.help ? `<button type="button" class="btn main small" data-a="tour-help">${t('tour_help')}</button>` : ''}${s.id === 'fin' ? '' : `<button type="button" class="btn soft small" data-a="tour-skip">${t('tour_skip')}</button>`}</div></div>`;
    },
    /** Place le doigt à chaque image : sur un bouton, ou le long d'un tracé sur la carte. */
    frame(time) {
      const dt = Math.min(0.1, (time - stamp) / 1000 || 0); stamp = time; const on = now && live(); document.body.classList.toggle('touring', !!on); let x; let y;
      if (on && now.at?.isConnected) { const r = seen(now.at); if (r.width > 0 && r.height > 0) { x = r.left + r.width / 2; y = r.top + r.height * 0.6; } }
      else if (on && now.path) {
        clock = (clock + dt / 2.6) % 1; const k = Math.min(1, Math.max(0, clock * 1.4 - 0.15)) * (now.path.length - 1); const i = Math.min(now.path.length - 1, Math.floor(k)); const a = now.path[i]; const b = now.path[Math.min(now.path.length - 1, i + 1)];
        [x, y] = view.screenOf(a[0] + (b[0] - a[0]) * (k - i), a[1] + (b[1] - a[1]) * (k - i));
      }
      el.hidden = x == null; const dark = on && now.at?.isConnected && now.say !== 'here' && !now.clear && !el.hidden; veil.hidden = !dark; document.body.classList.toggle('tracing', !!on && !!now.path); document.body.classList.toggle('dim', !!dark && !now.at.closest('#hud')); document.body.classList.toggle('dimtop', !!dark && !!now.at.closest('#hud'));
      if (dark) { const r = seen(now.at); veil.style.cssText = `transform:translate(${(r.left - 5).toFixed(0)}px,${(r.top - 5).toFixed(0)}px);width:${(r.width + 10).toFixed(0)}px;height:${(r.height + 10).toFixed(0)}px`; }
      if (el.hidden) return; el.classList.toggle('drag', !now.at); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    },
  };
}
export const middle = ([a, b]) => ({ c: Math.round((a[0] + b[0]) / 2) - SIZE / 2, r: Math.round((a[1] + b[1]) / 2) - SIZE / 2 });
