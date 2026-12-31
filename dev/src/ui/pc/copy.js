// Interface PC : copier un bloc. Tirer un rectangle, le promener en aperçu, lire ce qui passera et son prix, puis confirmer.
import { N } from '../../core/data.js';
import * as B from '../../core/blocks.js';
import { t, num } from '../../core/i18n.js';
import { ic } from '../icons.js';
import { pi } from './icons.js';
import { whyText } from '../panels.js';

const T = 2; const HALF = (N * T) / 2;
const WHY = ['bord', 'fixe', 'unique', 'special', 'plus_tard', 'hors', 'place'];
const reason = (w) => (WHY.includes(w) ? t(`pc_w_${w}`) : whyText(w) || t('pc_w_place'));

export function createCopy(g, root) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'pcsel';
  const card = document.createElement('div'); card.id = 'pccopy'; card.hidden = true; root.append(svg, card);
  const stage = document.getElementById('stage');
  let s = null; // { step: 'pick' | 'move' | 'set', a, b, block, at, p, seen }
  let memo = ''; let frame = 0; let down = null;
  const cellAt = (e) => { const [x, z] = g.view().ground(e.clientX, e.clientY); return [Math.max(0, Math.min(N - 1, Math.floor((x + HALF) / T))), Math.max(0, Math.min(N - 1, Math.floor((z + HALF) / T)))]; };
  const poly = (c0, r0, c1, r1, cls) => `<polygon class="${cls}" points="${[[c0, r0], [c1 + 1, r0], [c1 + 1, r1 + 1], [c0, r1 + 1]].map(([c, r]) => g.view().screenOf(c, r).slice(0, 2).join(',')).join(' ')}"/>`;
  const mark = (c, r, cls, sign) => { const [x, y] = g.view().screenOf(c, r); return `<text class="${cls}" x="${x}" y="${y}">${sign}</text>`; };
  function overlay() {
    if (!s) return; let h = '';
    if (s.step === 'pick') { if (s.a) h = poly(...B.boxOf(s.a, s.b), 'sel'); } else if (s.at) {
      const [c, r] = s.at; h = poly(c, r, c + s.block.w - 1, r + s.block.h - 1, s.p.count ? 'sel' : 'sel no');
      for (const x of s.p.roads.concat(s.p.lots, s.p.rails)) h += poly(x[0], x[1], x[0], x[1], 'cell');
      for (const b of s.p.buildings) h += poly(b.c, b.r, b.c + b.w - 1, b.r + b.h - 1, 'ok') + mark(b.c + b.w / 2, b.r + b.h / 2, 'ok', '✓');
      for (const x of s.p.skipped) if (x.what !== 'zone' && x.what !== 'route') h += poly(x.c, x.r, x.c, x.r, 'bad') + mark(x.c + 0.5, x.r + 0.5, 'bad', '✕');
    }
    svg.innerHTML = h; frame = requestAnimationFrame(overlay);
  }
  const group = (list, name) => { const m = new Map(); for (const x of list) { const k = `${name(x)}|${reason(x.why)}`; m.set(k, (m.get(k) || 0) + 1); } return [...m].map(([k, n]) => { const [a, b] = k.split('|'); return `<li>✕ <b>${a}${n > 1 ? ` ×${num(n)}` : ''}</b><small>${b}</small></li>`; }).join(''); };
  const nameOf = (w) => (w === 'route' ? t('road_t') : w === 'zone' ? t('pc_zone') : w === 'rails' || w === 'trams' ? t(`pc_${w}`) : w.startsWith('voie_') ? t(`rk_${w.slice(5)}`) : t(w));
  function show() {
    card.hidden = !s; if (!s) return;
    let h = `<header><b>${t('pc_copy')}</b><button type="button" class="pcic" data-a="pc-copy" data-v="stop" aria-label="${t('close')}">${pi('x')}</button></header>`;
    if (s.step === 'pick') h += `<p>${t('pc_cp_pick')}</p>`;
    else {
      const p = s.p; const omitted = group(s.block.omitted.map((x) => ({ what: x.type, why: x.why })).concat(p ? p.skipped : []), (x) => nameOf(x.what));
      h += `<p>${t(s.step === 'move' ? 'pc_cp_move' : 'pc_cp_set')}</p>`;
      if (p) {
        const mats = Object.entries(p.mats).map(([r, q]) => `<span class="${p.pay.error && p.pay.res === r ? 'neg' : ''}">${ic(r)}${num(q)}</span>`).join('');
        h += `<ul class="got"><li>✓ ${t('pc_cp_b', { n: num(p.buildings.length) })}</li><li>✓ ${t('pc_cp_r', { n: num(p.roads.length + p.rails.length) })}</li>${p.lots.length ? `<li>✓ ${t('pc_cp_z', { n: num(p.lots.length) })}</li>` : ''}</ul>`;
        h += `<div class="cost"><small>${t('pc_cp_cost')}</small><span class="${p.pay.error === 'credits' ? 'neg' : ''}">${ic('credits')}${num(p.cost)}</span>${mats}</div>`;
      }
      if (omitted) h += `<h4>${t('pc_cp_out')}</h4><ul class="out">${omitted}</ul>`;
      if (s.block.open) h += `<p class="warnx">${t('pc_cp_open', { n: num(s.block.open) })}</p>`;
      if (s.step === 'set') {
        const why = !p.count ? t('pc_cp_none') : p.pay.error ? t('pc_cp_poor') : '';
        h += `${why ? `<p class="warnx">${why}</p>` : ''}<div class="acts"><button type="button" class="go" data-a="pc-copy" data-v="ok" ${why ? 'disabled' : ''}>${t('pc_cp_ok')}</button><button type="button" data-a="pc-copy" data-v="move">${t('pc_cp_again')}</button><button type="button" data-a="pc-copy" data-v="pick">${t('pc_cp_pickagain')}</button><button type="button" data-a="pc-copy" data-v="stop">${t('cancel')}</button></div>`;
      }
    }
    if (h !== memo) { memo = h; card.innerHTML = h; }
  }
  const look = (cell) => { const c = Math.max(0, Math.min(N - s.block.w, cell[0] - Math.floor(s.block.w / 2))); const r = Math.max(0, Math.min(N - s.block.h, cell[1] - Math.floor(s.block.h / 2))); if (s.at && s.at[0] === c && s.at[1] === r) return; s.at = [c, r]; s.p = B.preview(g.S(), s.block, c, r); show(); };

  stage.addEventListener('pointerdown', (e) => { if (!s || e.button !== 0 || e.pointerType === 'touch') return; e.stopPropagation(); e.preventDefault(); down = cellAt(e); if (s.step === 'pick') { s.a = down; s.b = down; } }, true);
  stage.addEventListener('pointermove', (e) => { if (!s) return; if (s.step === 'pick' && down) { s.b = cellAt(e); e.stopPropagation(); } else if (s.step === 'move') look(cellAt(e)); }, true);
  stage.addEventListener('pointerup', (e) => {
    if (!s || e.button !== 0 || !down) return; e.stopPropagation(); down = null;
    if (s.step === 'pick') {
      const block = B.capture(g.S(), B.boxOf(s.a, cellAt(e)));
      if (B.isEmpty(block)) { s.a = null; g.toast(t('pc_cp_empty')); return; }
      s.block = block; s.step = 'move'; s.at = null; s.p = null; look(cellAt(e));
    } else if (s.step === 'move') { look(cellAt(e)); s.step = 'set'; show(); }
  }, true);
  // La ville évolue pendant qu'on hésite : l'aperçu est refait.
  setInterval(() => { if (s?.step === 'set' && g.S()) { s.p = B.preview(g.S(), s.block, ...s.at); show(); } }, 1500);

  const api = {
    get on() { return !!s; },
    start() { if (s) return; s = { step: 'pick' }; document.body.classList.add('pccopying'); show(); overlay(); },
    stop() { if (!s) return; s = null; memo = ''; cancelAnimationFrame(frame); svg.innerHTML = ''; document.body.classList.remove('pccopying'); show(); },
    act(v) {
      if (!s) return false;
      if (v === 'move') { s.step = 'move'; show(); }
      else if (v === 'pick') { s = { step: 'pick' }; svg.innerHTML = ''; show(); } // budget insuffisant : reprendre un rectangle plus petit
      else if (v === 'ok') return 'paste';
      return false;
    },
    paste() { const r = B.paste(g.S(), s.block, ...s.at); if (!r.error) { s.step = 'move'; s.at = null; s.p = null; show(); } return r; },
  };
  return api;
}
