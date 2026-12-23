// Didacticiel : un personnage parle dans une bulle compacte, une main montre quoi toucher.
// La carte reste visible et rien n'est bloqué : si le joueur s'écarte, la main montre le chemin du retour.
import { BUILDINGS, SERVICE_KEYS } from '../core/data.js';
import { connection } from '../core/world.js';
import { stockTotal, storeCap } from '../core/economy.js';
import { t } from '../core/i18n.js';
import { ic } from './icons.js';
import { FACES } from './faces.js';

const q = (s) => document.querySelector(s);
const mid = (b) => ({ at: [b.c + 1, b.r + 1, 0.8] });

export function createGuide({ get, view, box }) {
  const S = () => get().S; const ui = () => get().ui; const find = (type) => S().buildings.filter((b) => b.type === type).pop();
  /** Pose guidée d'un bâtiment, de l'ouverture du menu jusqu'à la route reliée. */
  function placing(type, who, open) {
    const now = () => {
      const u = ui(); const b = find(type); const cat = BUILDINGS[type].cat;
      if (u.road) { const f = S().buildings.find((x) => x.far); return f ? ['tu_road', { path: f }] : ['tu_roadend', q('[data-a=endroad]')]; }
      if (u.place) return [BUILDINGS[type].terrain ? 'tu_field' : 'tu_place', q('#placebar [data-a=place]')];
      if (b?.far) return ['tu_far', u.panel?.k === 'building' && u.panel.id === b.id ? q('#pbody [data-a=roads]') : mid(b)];
      if (u.panel?.k !== 'build') return [open, q('#tabs [data-v=build]')];
      return u.cat === cat ? ['tu_card', q(`#pbody [data-a=build][data-v=${type}]`)] : ['tu_cat', q(`#ptabs [data-v=${cat}]`)];
    };
    return { who, text: () => t(now()[0], { x: t(ui().cat === BUILDINGS[type].cat ? type : `cat_${BUILDINGS[type].cat}`) }), target: () => now()[1], done: () => { const b = find(type); return !!b && !b.far && !ui().place && !ui().road; } };
  }
  const STEPS = [
    { who: 'camille', key: 'tu_hello', next: true },
    { who: 'camille', key: 'tu_stats', next: true, target: () => q('#stats'), soft: true },
    { who: 'camille', key: 'tu_res', shows: 'res', next: true, target: () => q('#res'), soft: true },
    { who: 'marcel', key: 'tu_quarry', enter: () => { const b = find('carriere'); if (b) view.lookAt(b); }, target: () => { const b = find('carriere'); return b && mid(b); }, done: () => ui().panel?.k === 'building' && S().buildings.find((b) => b.id === ui().panel.id)?.type === 'carriere' },
    { who: 'marcel', key: 'tu_sheet', next: true, target: () => q('#pbody .why'), soft: true },
    placing('ferme', 'camille', 'tu_food'), placing('cuisine', 'camille', 'tu_food2'),
    { who: 'marcel', key: 'tu_site', target: () => q('#tabs [data-v=site]'), done: () => ui().panel?.k === 'site' },
    { who: 'marcel', key: 'tu_stage', next: true, target: () => q('#pbody .need'), soft: true },
    { who: 'camille', key: 'tu_time', next: true, target: () => q('#time'), soft: true },
    { who: 'camille', key: 'tu_bye', next: true, end: true },
  ];
  // Conseils ponctuels, une seule fois par partie, quand la situation se présente.
  const LESSONS = [
    { id: 'site', who: 'marcel', target: () => q('#tabs [data-v=site]'), when: () => S().stage >= 1 },
    { id: 'labo', who: 'ines', target: () => q('#tabs [data-v=research]'), when: () => find('labo') && !find('labo').far },
    { id: 'tech', who: 'ines', target: () => q('#tabs [data-v=manage]'), when: () => S().flow.jobs.t.need > S().flow.jobs.t.have + 0.05 },
    ...SERVICE_KEYS.map((k) => ({ id: k, who: k === 'courant' ? 'ines' : 'marcel', target: () => q('#serv'), when: () => { const v = S().flow.serv[k]; return !(S().relief > 0) && v.need > v.cap * 0.85 && !S().buildings.some((b) => BUILDINGS[b.type].serv?.[k]); } })),
    { id: 'net', who: 'camille', target: () => q('#stats'), when: () => S().flow.net < -1 },
    { id: 'store', who: 'camille', target: () => q('#tabs [data-v=build]'), when: () => stockTotal(S()) > storeCap(S()) * 0.92 },
  ];
  const hand = document.createElement('div'); hand.id = 'hand'; hand.innerHTML = ic('hand'); const spot = document.createElement('div'); spot.id = 'spot'; document.body.append(spot, hand);
  let step = null; let lesson = null; let html = ''; let quiet = 0; let seen = null;
  const running = () => S().slot === 'campagne' && Number.isInteger(S().flags.tuto) && S().flags.tuto < STEPS.length;
  const go = (n) => { S().flags.tuto = n; step = null; };
  function current() {
    if (get().modal) return null;
    if (running()) { lesson = null; while (S().flags.tuto < STEPS.length && STEPS[S().flags.tuto].done?.()) go(S().flags.tuto + 1); const s = STEPS[S().flags.tuto]; if (!s) return null; if (step !== s) { step = s; s.enter?.(); } return s; }
    if (lesson && S().flags[`le_${lesson.id}`]) lesson = null;
    if (!lesson && S().slot === 'campagne' && performance.now() > quiet && !ui().panel && !ui().place && !ui().road) lesson = LESSONS.find((l) => !S().flags[`le_${l.id}`] && l.when()) || null;
    return lesson;
  }
  return {
    get on() { return html !== ''; }, get shows() { return html && running() ? step?.shows : ''; },
    /** Texte de la bulle : à rafraîchir après chaque action et deux fois par seconde. */
    draw() {
      const s = S() && current(); let h = '';
      if (s) { const text = s.id ? t(`le_${s.id}`) : s.text ? s.text() : t(s.key); const more = s.id ? `<button type="button" class="btn main small" data-a="guide-ok">${t('ok')}</button>` : s.next ? `<button type="button" class="btn main small" data-a="guide-next">${t(s.end ? 'tu_end' : 'tu_next')}</button>` : ''; h = `<div class="face">${FACES[s.who]}</div><div class="say"><b>${t(s.who)}</b><p>${text}</p></div><div class="gb">${more}${s.id || s.end ? '' : `<button type="button" class="skip" data-a="guide-skip">${t('tu_skip')}</button>`}</div>`; }
      if (h !== html) { html = h; box.innerHTML = h; box.hidden = !h; document.body.classList.toggle('guided', !!h); }
    },
    next() { if (running()) go(S().flags.tuto + 1); }, skip() { go(STEPS.length); quiet = performance.now() + 60000; },
    ok() { if (lesson) S().flags[`le_${lesson.id}`] = true; lesson = null; quiet = performance.now() + 25000; },
    restart() { go(0); },
    /** Position de la main, à chaque image. */
    frame(now) {
      const s = html ? step && running() ? step : lesson : null; const x = s?.target?.(); if (!x) { hand.hidden = spot.hidden = true; seen = null; return; }
      if (x.path) { // la main montre le trajet à dessiner
        const b = x.path; const cells = (connection(S(), b.c, b.r) || []).map((k) => [k % 24 + 0.5, Math.floor(k / 24) + 0.5]); const p = [[b.c + 1, b.r + 1], ...cells]; const k = ((now % 2200) / 2200) * (p.length - 1 + 0.6); const i = Math.min(p.length - 1, Math.floor(k)); const n = p[Math.min(p.length - 1, i + 1)]; const f = Math.min(1, k - i); const [a, c] = view.screenOf(p[i][0] + (n[0] - p[i][0]) * f, p[i][1] + (n[1] - p[i][1]) * f); spot.hidden = true; hand.hidden = false; hand.style.transform = `translate(${a.toFixed(0)}px,${c.toFixed(0)}px)`; return;
      }
      if (x.at) { const [a, b] = view.screenOf(...x.at); spot.hidden = true; hand.hidden = false; hand.style.transform = `translate(${a.toFixed(0)}px,${(b + Math.sin(now / 160) * 5).toFixed(0)}px)`; return; }
      if (seen !== x) { seen = x; if (x.closest('#pbody,#ptabs')) x.scrollIntoView({ block: 'nearest', inline: 'center' }); }
      const r = x.getBoundingClientRect(); if (!r.width) { hand.hidden = spot.hidden = true; return; }
      spot.hidden = false; spot.style.cssText = `transform:translate(${(r.left - 5).toFixed(0)}px,${(r.top - 5).toFixed(0)}px);width:${(r.width + 10).toFixed(0)}px;height:${(r.height + 10).toFixed(0)}px`; hand.hidden = !!s.soft; hand.style.transform = `translate(${(r.left + r.width / 2).toFixed(0)}px,${(r.top + r.height * 0.6 + Math.sin(now / 160) * 5).toFixed(0)}px)`;
    },
  };
}
export const LESSON_IDS = ['site', 'labo', 'tech', ...SERVICE_KEYS, 'net', 'store'];
