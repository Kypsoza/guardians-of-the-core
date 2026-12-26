// Premiers pas : un doigt montre où toucher, une bulle dit pourquoi. Le joueur fait chaque geste lui-même ; tant que l'étape dure, seul l'élément montré répond (et « Passer »).
import { BUILDINGS, N, OFF, SIZE } from '../core/data.js';
import { terrain, connection, key, farms, plotError, shuts, occupancy, wideOf, tallOf } from '../core/world.js';
import { planDistrict } from '../core/town.js';
import { t } from '../core/i18n.js';
import { FACES } from './faces.js';

const q = (s) => [...document.querySelectorAll(s)].find((e) => e.getBoundingClientRect().width > 0) || null;
const tab = (k) => q(`#tabs [data-v=${k}]`); const card = (k) => q(`#pbody [data-a=build][data-v=${k}]`);
const HAND = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="tap" cx="22" cy="12" r="10"/><g class="hand"><path d="M17 14a5 5 0 0 1 10 0v17l1-6a5 5 0 0 1 9 1l1 1a4.6 4.6 0 0 1 8 2l1 1a4.3 4.3 0 0 1 7 3v11c0 9-6 15-15 15h-5c-6 0-10-3-13-8L10 39c-2-4 3-8 6-4l1 2z" fill="#fff" stroke="#12284a" stroke-width="3" stroke-linejoin="round"/><path d="M27 31v6M37 28v8M46 31v6" stroke="#12284a" stroke-width="2.5" stroke-linecap="round" fill="none"/></g></svg>';
const housed = (S) => S.lots.length >= 16 || S.buildings.filter((b) => b.type === 'residence').length >= 4; // de quoi loger les 40 premiers
/** Partie visible d'un élément : une carte plus haute que la liste qui défile est coupée à ses bords. */
function seen(e) { const r = e.getBoundingClientRect(); const b = e.closest('#pbody, #ptabs')?.getBoundingClientRect() || { left: 0, top: 0, right: innerWidth, bottom: innerHeight }; const left = Math.max(r.left, b.left); const top = Math.max(r.top, b.top); return { left, top, width: Math.min(r.right, b.right) - left, height: Math.min(r.bottom, b.bottom) - top }; }
const has = (S, type) => S.buildings.some((b) => b.type === type);

/** Bonne place pour un premier quartier : de l'herbe, au bord de la route du pont, sans couvrir champ ni gisement. */
export function goodDistrict(S) {
  const land = terrain(S.seed); let best = null;
  for (let r = OFF + 1; r <= OFF + 15; r += 1) for (let c = OFF + 1; c <= OFF + 16; c += 1) {
    const box = [c, r, c + 5, r + 5]; if (box[3] >= OFF + 24 || box[2] >= OFF + 24) continue; let grass = true;
    for (let y = r; y <= box[3] && grass; y += 1) for (let x = c; x <= box[2]; x += 1) if (land[key(x, y)] !== 'herbe') { grass = false; break; }
    if (!grass) continue; const gap = Math.abs(box[3] + 1 - (OFF + 8)) + Math.max(0, OFF + 8 - c); if (!best || gap < best.gap) { const p = planDistrict(S, box); if (p.ok && p.n >= 4) best = { gap, box }; }
  }
  return best?.box || null;
}

/** Bâtiment à construire : du bouton Construire jusqu'à la confirmation, selon ce qui est déjà ouvert. */
function build(type, shelf) {
  return { id: type, who: type === 'marche' ? 'camille' : 'marcel', done: (S) => has(S, type), now(S, ui) {
    if (ui.place?.type === type) return { say: 'here', at: q('#placebar [data-a=place]') };
    if (ui.panel?.k !== 'build') return { say: 'open', at: tab('build') };
    if (card(type)) return { say: 'pick', at: card(type) };
    if (shelf.cat && ui.cat !== shelf.cat) return { say: 'pick', at: q(`#ptabs [data-v=${shelf.cat}]`) };
    if (shelf.prod && ui.cat !== 'produits') return { say: 'pick', at: q('#ptabs [data-v=produits]') };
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
/** Visite d'un menu : on montre son bouton, puis on dit à quoi il sert une fois qu'il est ouvert. */
const menu = (k, face) => ({ id: `m_${k}`, who: face, menu: true, now: (S, ui) => (ui.panel?.k === k ? { say: 'in', ok: true } : { say: 'open', at: tab(k) }) });

export const STEPS = [
  { id: 'quartier', who: 'camille', done: (S, ui) => housed(S) && !ui.road, now(S, ui, spot) {
    if (ui.road && housed(S)) return { say: 'end', at: q('#placebar [data-a=endroad]') };
    if (ui.road?.lots) return ui.road.mode !== 'draw' ? { say: 'pen', at: q('#placebar [data-a=pen][data-v=draw]') } : { say: 'draw', path: spot() };
    return ui.panel?.k === 'build' ? { say: 'pick', at: q('#pbody [data-a=quarter]') } : { say: 'open', at: tab('build') };
  } },
  build('ferme', { prod: 'repas' }), FIELDS, build('cuisine', { prod: 'repas' }), build('marche', { cat: 'ville' }),
  menu('manage', 'camille'), menu('research', 'ines'), menu('site', 'marcel'),
  { id: 'haut', who: 'camille', menu: true, now: () => ({ say: 'in', ok: true, at: q('#goal') }) },
  { id: 'fin', who: 'ines', menu: true, now: () => ({ say: 'in', ok: true }) },
];
/** Un bâtiment sans route passe avant tout : le doigt suit le chemin le plus court. */
const ROAD = { id: 'route', who: 'marcel', now(S, ui) {
  const b = S.buildings.find((x) => x.far); if (ui.road && !ui.road.lots && !b) return { say: 'end', at: q('#placebar [data-a=endroad]') };
  if (ui.road && !ui.road.lots && ui.road.mode !== 'draw') return { say: 'pen', at: q('#placebar [data-a=pen][data-v=draw]') };
  if (ui.road && !ui.road.lots) { const way = connection(S, b.c, b.r); return { say: 'draw', path: way?.length ? way.reverse().map((k) => [(k % N) + 0.5, Math.floor(k / N) + 0.5]) : null }; }
  return ui.panel?.k === 'build' ? { say: 'pick', at: q('#pbody [data-a=roads]') } : { say: 'open', at: tab('build') };
} };
const DONE = 99;

export function createTour({ get, view }) {
  const el = document.createElement('div'); el.id = 'finger'; el.hidden = true; el.innerHTML = HAND; const veil = document.createElement('div'); veil.id = 'veil'; veil.hidden = true; document.body.append(veil, el);
  shown = (c, r) => { const [x, y] = view.screenOf(c, r); const g = document.querySelector('#guide')?.getBoundingClientRect(); const p = q('#placebar')?.getBoundingClientRect(); const over = (e) => e?.width && x > e.left - 18 && x < e.right + 18 && y > e.top - 26 && y < e.bottom + 18; return x > 12 && y > 12 && x < innerWidth - 12 && y < innerHeight - 12 && !over(g) && !over(p) && !over(q('#camera')?.getBoundingClientRect()); };
  let now = null; let box = null; let boxOf = null; let last = null; let clock = 0; let stamp = 0;
  const live = () => { const { S, modal } = get(); return !!S && !modal && S.slot === 'campagne' && !S.land && S.flags.tuto === DONE && S.flags.tour < DONE; };
  const spot = () => { const { S } = get(); if (boxOf !== S) { boxOf = S; box = goodDistrict(S); } if (!box) return null; const [a, b, c, d] = box.map((v) => v + 0.5);
    const wide = ([p, r]) => Math.abs(view.screenOf(...p)[0] - view.screenOf(...r)[0]); return [[[a, b], [c, d]], [[a, d], [c, b]]].sort((p, r) => wide(r) - wide(p))[0]; }; // la diagonale la plus couchée à l'écran : le geste évite la bulle
  function step() {
    const { S, ui } = get(); const f = S.flags; while (STEPS[f.tour]?.done?.(S, ui)) f.tour += 1; const s = STEPS[f.tour]; if (ui.road?.field) return FIELDS;
    const lost = !s.menu && f.tour > 0 && (S.buildings.some((b) => b.far) || (ui.road && !ui.road.lots)); return lost && !ui.place ? ROAD : s;
  }
  /** Ce qui répond pendant l'étape. La carte reste libre quand il faut y tracer ou y choisir une place. */
  function allowed(node) {
    if (!now || !live() || !(now.at || now.path || now.ok)) return true; if (!(node instanceof Element)) return true;
    if (node.closest('#guide, #modal, #film')) return true; if (now.at?.contains(node) && !now.ok) return true; return !!(now.path || now.say === 'here') && !!node.closest('#stage, #camera');
  }
  const stop = (e) => { if (allowed(e.target)) return; e.stopImmediatePropagation(); e.preventDefault(); };
  document.addEventListener('click', stop, true); document.addEventListener('pointerdown', (e) => { if (e.target.closest?.('#stage')) stop(e); }, true); document.addEventListener('wheel', (e) => { if (e.target.closest?.('#stage')) stop(e); }, { capture: true, passive: false });
  return {
    get on() { return live(); },
    /** Zone conseillée pour le premier quartier, tant qu'il n'est pas tracé. */
    get spot() { return live() && get().S.flags.tour === 0 && !housed(get().S) ? spot() : null; },
    /** Où proposer ce bâtiment pendant les premiers pas : la cuisine près de la ferme, le marché près des maisons. */
    near(type) { const { S } = get(); const b = live() && S.buildings.find((x) => x.type === { cuisine: 'ferme', marche: 'residence' }[type]); return b ? [b.c, b.r] : null; },
    /** Centre et recul de caméra pour voir tout le chemin qui manque à un bâtiment. */
    way(b) { const { S } = get(); const w = live() && b?.far && connection(S, b.c, b.r); if (!w?.length) return null; const c = [b.c, ...w.map((k) => k % N)]; const r = [b.r, ...w.map((k) => Math.floor(k / N))]; const mid = (l) => (Math.min(...l) + Math.max(...l)) / 2; const far = Math.max(Math.max(...c) - Math.min(...c), Math.max(...r) - Math.min(...r)); return { c: mid(c), r: mid(r), d: (40 + far * 4) * (innerWidth < innerHeight ? Math.max(1, 844 / innerHeight) : 1) }; },
    skip() { const { S } = get(); S.flags.tour = DONE; for (const k of ['construire', 'quartier', 'terrain']) S.flags[`le_${k}`] = true; now = null; },
    ok() { const { S } = get(); if (!live() || !STEPS[S.flags.tour]?.menu) return; S.flags.tour += 1; if (S.flags.tour >= STEPS.length) this.skip(); },
    /** Texte de la bulle, ou une chaîne vide quand la visite est finie. */
    html() {
      if (!live()) { now = null; return ''; } const { S, ui } = get(); const s = step(); now = { s, ...s.now(S, ui, spot) }; const list = STEPS.length;
      if (now.at && now.at !== last && now.at.closest('#pbody')) now.at.scrollIntoView({ block: 'nearest' }); last = now.at;
      return `<div class="face">${FACES[s.who]}</div><div class="say"><b>${t(`tt_${s.id}`)}<i>${Math.min(S.flags.tour + 1, list)} / ${list}</i></b><p>${t(`tu_${s.id}_${now.say}`, { n: BUILDINGS[s.id]?.cost || 0 })}</p><div class="row">${now.ok ? `<button type="button" class="btn main small" data-a="guide-ok">${t(s.id === 'fin' ? 'in_go' : 'ok')}</button>` : ''}${s.id === 'fin' ? '' : `<button type="button" class="btn soft small" data-a="tour-skip">${t('tour_skip')}</button>`}</div></div>`;
    },
    /** Place le doigt à chaque image : sur un bouton, ou le long d'un tracé sur la carte. */
    frame(time) {
      const dt = Math.min(0.1, (time - stamp) / 1000 || 0); stamp = time; const on = now && live(); document.body.classList.toggle('touring', !!on); let x; let y;
      if (on && now.at?.isConnected) { const r = seen(now.at); if (r.width > 0 && r.height > 0) { x = r.left + r.width / 2; y = r.top + r.height * 0.6; } }
      else if (on && now.path) {
        clock = (clock + dt / 2.6) % 1; const k = Math.min(1, Math.max(0, clock * 1.4 - 0.15)) * (now.path.length - 1); const i = Math.min(now.path.length - 1, Math.floor(k)); const a = now.path[i]; const b = now.path[Math.min(now.path.length - 1, i + 1)];
        [x, y] = view.screenOf(a[0] + (b[0] - a[0]) * (k - i), a[1] + (b[1] - a[1]) * (k - i));
      }
      el.hidden = x == null; const dark = on && now.at?.isConnected && now.say !== 'here' && !el.hidden; veil.hidden = !dark; document.body.classList.toggle('tracing', !!on && !!now.path); document.body.classList.toggle('dim', !!dark && !now.at.closest('#hud')); document.body.classList.toggle('dimtop', !!dark && !!now.at.closest('#hud'));
      if (dark) { const r = seen(now.at); veil.style.cssText = `transform:translate(${(r.left - 5).toFixed(0)}px,${(r.top - 5).toFixed(0)}px);width:${(r.width + 10).toFixed(0)}px;height:${(r.height + 10).toFixed(0)}px`; }
      if (el.hidden) return; el.classList.toggle('drag', !now.at); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    },
  };
}
export const middle = ([a, b]) => ({ c: Math.round((a[0] + b[0]) / 2) - SIZE / 2, r: Math.round((a[1] + b[1]) / 2) - SIZE / 2 });
