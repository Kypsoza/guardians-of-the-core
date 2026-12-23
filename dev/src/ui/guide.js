// Didacticiel : un personnage parle dans une bulle compacte, une main montre quoi toucher.
// La carte reste visible et rien n'est bloqué : si le joueur s'écarte, la main montre le chemin du retour.
import { BUILDINGS, SERVICE_KEYS, TECHS, LANDS, N, ZONE, OFF } from '../core/data.js';
import { connection, zoneBox, suggest } from '../core/world.js';
import { t, num } from '../core/i18n.js';
import { currentGoal, alerts, zoneFor } from '../core/goals.js';
import { canPay, techState, nextZonePrice, landState } from '../core/commands.js';
import { running as works, stageOf, stockTotal, storeCap, promotionBlock } from '../core/economy.js';
import { failText } from './panels.js';
import { ic } from './icons.js';
import { FACES } from './faces.js';

const q = (s) => document.querySelector(s);
const mid = (b) => ({ at: [b.c + 1, b.r + 1, 0.8] });

export function createGuide({ get, view, box, prefs }) {
  const S = () => get().S; const ui = () => get().ui; const find = (type) => S().buildings.filter((b) => b.type === type).pop();
  const TAB = { chantier: 'site', pays: 'site', recherche: 'research' }; const page = (p) => (ui().panel?.k === 'manage' ? q(`#ptabs [data-v=${p}]`) : q('#tabs [data-v=manage]'));
  /** Prochain geste pour poser un bâtiment, de l'ouverture du menu jusqu'à la route reliée : [texte, cible, valeur]. */
  function toBuild(type) {
    const u = ui(); const b = S().buildings.find((x) => x.type === type && x.far) || find(type); const cat = BUILDINGS[type].cat;
    if (u.road) return toRoad();
    if (u.place) return u.place.type === type ? [BUILDINGS[type].terrain ? 'field' : 'place', q('#placebar [data-a=place]')] : null;
    if (b?.far) return toRoad(b);
    if (u.panel?.k !== 'build') return ['open', q('#tabs [data-v=build]')];
    return u.cat === cat ? ['card', q(`#pbody [data-a=build][data-v=${type}]`), t(type)] : ['cat', q(`#ptabs [data-v=${cat}]`), t(`cat_${cat}`)];
  }
  /** Dessin d'un quartier, de l'ouverture du menu au bouton Terminer. */
  function toLots() {
    const u = ui(); if (u.road?.lots) return u.road.did ? ['lotsend', q('[data-a=endroad]')] : ['lots', { stroke: strip() }]; if (u.place || u.road) return null;
    return u.panel?.k === 'build' ? ['quarter', q('#pbody [data-a=quarter]')] : ['open', q('#tabs [data-v=build]')];
  }
  /** Bande de cases libres le long d'une route, pour montrer le geste. */
  function strip() { const s = S(); const p = suggest(s, 'residence', OFF + 9, OFF + 18); return p ? [[p.c, p.r + 1], [p.c + 4, p.r + 1]] : null; }
  function toRoad(b) {
    const u = ui(); if (u.road) { const f = S().buildings.find((x) => x.far); return f ? ['road', { path: f }] : ['roadend', q('[data-a=endroad]')]; } if (u.place || !b) return null;
    return ['far', u.panel?.k === 'building' && u.panel.id === b.id ? q('#pbody [data-a=roads]') : mid(b)];
  }
  /** Chemin vers le remède d'une alerte ou vers un objectif. `null` : rien à montrer, `['']` : on est arrivé. */
  function route(f) {
    const u = ui(); if (f.quarter || f.build === 'residence') return toLots(); if (u.road) return u.road.lots ? null : toRoad(); if (f.build) return toBuild(f.build); if (f.roads) return toRoad(S().buildings.find((b) => b.id === f.roads)) || ['']; if (u.place || u.road) return null;
    if (f.zone) { if (u.panel?.k === 'zone') return ['zonebuy', q('#pbody [data-a=buyzone]')]; const z = zoneFor(S(), f.zone); if (z < 0) return null; const [c, r] = zoneBox(z); return ['zone', { at: [c + ZONE / 2, r + ZONE / 2, 1], d: 70 }]; }
    if (f.idle || f.see) { const b = S().buildings.find((x) => (f.idle ? x.id === f.idle : x.type === f.see)); if (!b) return null; if (u.panel?.k !== 'building' || u.panel.id !== b.id) return ['tap', mid(b), t(b.type)]; if (f.up) { const x = q('#pbody [data-a=upgrade]:not([aria-disabled])'); return x ? ['up', x] : ['']; } return f.idle && !works(b) ? ['resume', q('#pbody [data-a=pause]')] : ['']; }
    const tab = TAB[f.open] || 'manage'; if (u.panel?.k !== tab) return ['tab', q(`#tabs [data-v=${tab}]`), t(tab)]; if (tab === 'manage' && u.page !== f.open) return ['tab', page(f.open), t(f.open)];
    if (tab === 'site' && !S().land) { const p = f.page || (f.open === 'pays' ? 'pays' : 'etape'); if (u.site !== p) return ['tab', q(`#ptabs [data-v=${p}]`), t(`page_${p}`)]; if (f.land) { const x = q(`#pbody [data-a=sign][data-v=${f.land}]:not([aria-disabled])`); if (x) return ['sign', x]; } }
    if (f.open === 'recherche') { const x = q('#pbody .tech.prete [data-a=learn]'); if (x) return ['learn', x]; } return [''];
  }
  let trail = null; let last = 0; let flow = false; // `trail` : parcours demandé par le joueur ; sinon la main attend qu'il hésite
  /** Étape de l'objectif en cours, ou ce qu'il faut attendre. */
  function goalStep() {
    const s = S(); const g = s.slot === 'campagne' ? currentGoal(s) : null; if (!g) return null; const u = ui(); const seenKey = `v_${g.id}`;
    if (g.build && !u.place && !u.road && !s.buildings.some((b) => b.type === g.build && b.far)) { const p = canPay(s, BUILDINGS[g.build].cost, BUILDINGS[g.build].mats); if (p.error) return { wait: failText(p) }; }
    if (g.zone && s.credits < nextZonePrice(s)) return { wait: failText({ error: 'credits', lack: nextZonePrice(s) - s.credits }) };
    if (g.land) { const p = landState(s, g.land) === 'pret' ? canPay(s, LANDS[g.land].fee) : {}; if (p.error) return { wait: failText(p) }; }
    if (g.open && !g.land && (s.flags[seenKey] || g.open === 'recherche')) {
      if (g.open === 'chantier') { const st = stageOf(s); if (st) { const e = Object.entries(st.need).map(([r, n]) => [r, Math.min(1, (s.site[r] || 0) / n)]); const low = [...e].sort((a, b) => a[1] - b[1])[0]; return { wait: t('f_stage', { n: num(Math.floor((e.reduce((a, x) => a + x[1], 0) / e.length) * 100)), x: t(`r_${low[0]}`).toLowerCase() }) }; } }
      else if (g.open === 'recherche') { if (!Object.keys(TECHS).some((k) => techState(s, k) === 'prete')) return { wait: t('f_points', { n: num(Math.floor(s.pr)) }) }; } else if (g.lvl > 2) { const homes = s.buildings.filter((b) => b.type === 'residence' && b.lvl === g.lvl - 1).map((b) => promotionBlock(s, b, s.flow)); const why = homes.length ? homes.find((w) => !w || w !== homes[0]) ?? homes[0] : null; return { wait: homes.length ? t(`w_${why || 'pret'}`) : t(`g_${g.lvl === 3 ? 'tech' : 'inge'}`) }; } else return { wait: g.id === 'equipe' ? t('f_team', { n: num(Math.floor(s.flow.jobs.t.have)) }) : g.open === 'commerce' ? t(`fw_${g.id}`) : t('f_tech') };
    }
    const r = route(g); if (r && !r[0]) { s.flags[seenKey] = true; if (trail?.goal) trail = null; return { wait: '' }; } return r && { step: r };
  }
  /** Ce que la main doit montrer hors didacticiel. */
  function lead() {
    if (get().modal || running()) return null; const s = S();
    if (trail && !trail.goal) { const live = trail.info || alerts(s).some((a) => a.id === trail.id); const r = live ? route(trail.fix) : ['']; if (r && !r[0]) { trail = null; return null; } return r && { step: r }; }
    return goalStep();
  }
  const say = (x) => (x?.wait != null ? x.wait : x?.step ? t(`f_${x.step[0]}`, { x: x.step[2] || '' }) : '');
  addEventListener('pointerdown', (e) => { const on = target; const hit = !hand.hidden && on && (on.at || on.path || on.contains?.(e.target)); flow = !!hit; if (!hit) last = performance.now(); }, true);
  let target = null;
  /** Étape du didacticiel : même chemin, mais c'est un personnage qui parle. */
  function placing(type, who, open) {
    const now = () => toBuild(type) || ['open', null];
    return { who, text: () => { const n = now(); return t(n[0] === 'open' ? open : `tu_${n[0]}`, { x: n[2] }); }, target: () => now()[1], done: () => { const b = find(type); return !!b && !b.far && !ui().place && !ui().road; } };
  }
  const STEPS = [
    { who: 'camille', key: 'tu_hello', next: true },
    { who: 'camille', key: 'tu_stats', next: true, target: () => q('#stats'), soft: true },
    { who: 'camille', key: 'tu_res', target: () => q('#res'), done: () => ui().drop === 'res' && !ui().panel },
    { who: 'camille', key: 'tu_res2', next: true, target: () => q('#drop'), soft: true },
    { who: 'marcel', key: 'tu_quarry', enter: () => { ui().drop = ''; const b = find('carriere'); if (b) view.lookAt(b); }, target: () => { const b = find('carriere'); return b && mid(b); }, done: () => ui().panel?.k === 'building' && S().buildings.find((b) => b.id === ui().panel.id)?.type === 'carriere' },
    { who: 'marcel', key: 'tu_sheet', next: true, target: () => q('#pbody .why'), soft: true },
    placing('ferme', 'camille', 'tu_food'), placing('cuisine', 'camille', 'tu_food2'),
    { who: 'marcel', text: () => { const n = toLots(); return t(!n || n[0] === 'open' ? 'tu_home' : `tu_${n[0]}`); }, target: () => toLots()?.[1], done: () => !ui().road && S().lots.length >= 16 },
    { who: 'marcel', key: 'tu_site', target: () => q('#tabs [data-v=site]'), done: () => ui().panel?.k === 'site' },
    { who: 'marcel', key: 'tu_stage', next: true, target: () => q('#pbody .need'), soft: true },
    { who: 'camille', key: 'tu_manage', target: () => q('#tabs [data-v=manage]'), done: () => ui().panel?.k === 'manage' },
    { who: 'camille', key: 'tu_stocks', target: () => page('stocks'), done: () => ui().panel?.k === 'manage' && ui().page === 'stocks' },
    { who: 'camille', key: 'tu_stocks2', next: true, target: () => q('#pbody .grid'), soft: true },
    { who: 'camille', key: 'tu_people', target: () => page('habitants'), done: () => ui().panel?.k === 'manage' && ui().page === 'habitants' },
    { who: 'camille', key: 'tu_people2', next: true, target: () => q('#pbody .facts'), soft: true },
    { who: 'ines', key: 'tu_lab', target: () => q('#tabs [data-v=research]'), done: () => ui().panel?.k === 'research' },
    { who: 'ines', key: 'tu_lab2', next: true, target: () => q('#pbody .lead'), soft: true },
    { who: 'camille', key: 'tu_time', target: () => q('#clock'), done: () => ui().drop === 'time' },
    { who: 'camille', key: 'tu_time2', next: true, target: () => q('#drop'), soft: true },
    { who: 'camille', key: 'tu_bye', next: true, end: true },
  ];
  // Conseils ponctuels, une seule fois par partie, quand la situation se présente.
  const LESSONS = [
    { id: 'site', who: 'marcel', target: () => q('#tabs [data-v=site]'), when: () => S().stage >= 1 },
    { id: 'labo', who: 'ines', target: () => q('#tabs [data-v=research]'), when: () => find('labo') && !find('labo').far },
    { id: 'tech', who: 'ines', target: () => q('#tabs [data-v=manage]'), when: () => S().flow.jobs.t.need > S().flow.jobs.t.have + 0.05 },
    ...SERVICE_KEYS.map((k) => ({ id: k, who: k === 'courant' ? 'ines' : 'marcel', target: () => q('#serv'), when: () => { const v = S().flow.serv[k]; return !(S().relief > 0) && v.need > v.cap * 0.85 && !S().buildings.some((b) => BUILDINGS[b.type].serv?.[k]); } })),
    { id: 'pays', who: 'marcel', target: () => q('#tabs [data-v=site]'), when: () => S().stage >= 5 && !Object.keys(S().partners).length }, { id: 'event', who: 'ines', target: () => q('#ping'), when: () => S().event && S().time < S().event.at },
    { id: 'net', who: 'camille', target: () => q('#stats'), when: () => S().flow.net < -1 },
    { id: 'store', who: 'camille', target: () => q('#tabs [data-v=build]'), when: () => stockTotal(S()) > storeCap(S()) * 0.92 },
  ];
  const hand = document.createElement('div'); hand.id = 'hand'; hand.innerHTML = ic('hand'); const spot = document.createElement('div'); spot.id = 'spot'; document.body.append(spot, hand);
  let step = null; let lesson = null; let html = ''; let quiet = 0; let seen = null;
  const running = () => S().slot === 'campagne' && Number.isInteger(S().flags.tuto) && S().flags.tuto < STEPS.length;
  const go = (n) => { S().flags.tuto = n >= STEPS.length ? 99 : n; step = null; if (n >= STEPS.length) { last = performance.now(); trail = null; } };
  function current() {
    if (get().modal) return null;
    if (running()) { lesson = null; while (S().flags.tuto < STEPS.length && STEPS[S().flags.tuto].done?.()) // une étape déjà faite se passe toute seule
        go(S().flags.tuto + 1); const s = STEPS[S().flags.tuto]; if (!s) return null; if (step !== s) { step = s; s.enter?.(); } return s; }
    if (lesson && S().flags[`le_${lesson.id}`]) lesson = null;
    if (!lesson && S().slot === 'campagne' && performance.now() > quiet && !ui().panel && !ui().place && !ui().road) lesson = LESSONS.find((l) => !S().flags[`le_${l.id}`] && l.when()) || null;
    return lesson;
  }
  return {
    get on() { return html !== ''; }, get trail() { return trail; },
    /** Lance la main : vers le remède d'une alerte, ou vers l'objectif si `a` est vide. */
    follow(a) { flow = false; ui().drop = ''; if (a) trail = { id: a.id, info: a.info, fix: a.fix }; else { trail = { goal: true }; const g = currentGoal(S()); if (g) delete S().flags[`v_${g.id}`]; } const x = lead()?.step?.[1]; if (x?.at) view.look((x.at[0] - N / 2) * 2, (x.at[1] - N / 2) * 2, x.d || Math.min(view.cam.td, 46)); },
    stop() { trail = null; }, hint() { return say(trail ? lead() : goalStep()); },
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
      let s = html ? step && running() ? step : lesson : null; let x = s?.target?.(); if (!html && S() && (trail || (prefs.hand && (flow || now - last > 4000)))) { const l = lead(); if (l?.step && (trail || flow || !ui().panel || ui().panel.k === 'build')) { s = { soft: false }; x = l.step[1]; } } target = x || null; if (!x) { hand.hidden = spot.hidden = true; seen = null; return; }
      if (x.stroke !== undefined) { if (!x.stroke) { hand.hidden = spot.hidden = true; return; } const [p, n] = x.stroke; const k = Math.min(1, (now % 2200) / 1700); const [a, c] = view.screenOf(p[0] + (n[0] - p[0]) * k, p[1] + (n[1] - p[1]) * k); spot.hidden = true; hand.hidden = false; hand.style.transform = `translate(${a.toFixed(0)}px,${c.toFixed(0)}px)`; return; }
      if (x.path) { // la main montre le trajet à dessiner
        const b = x.path; const cells = (connection(S(), b.c, b.r) || []).map((k) => [k % N + 0.5, Math.floor(k / N) + 0.5]); const p = [[b.c + 1, b.r + 1], ...cells]; const k = ((now % 2200) / 2200) * (p.length - 1 + 0.6); const i = Math.min(p.length - 1, Math.floor(k)); const n = p[Math.min(p.length - 1, i + 1)]; const f = Math.min(1, k - i); const [a, c] = view.screenOf(p[i][0] + (n[0] - p[i][0]) * f, p[i][1] + (n[1] - p[i][1]) * f); spot.hidden = true; hand.hidden = false; hand.style.transform = `translate(${a.toFixed(0)}px,${c.toFixed(0)}px)`; return;
      }
      if (x.at) { const [a, b] = view.screenOf(...x.at); spot.hidden = true; hand.hidden = false; hand.style.transform = `translate(${a.toFixed(0)}px,${(b + Math.sin(now / 160) * 5).toFixed(0)}px)`; return; }
      if (seen !== x) { seen = x; if (x.closest('#pbody,#ptabs')) x.scrollIntoView({ block: 'nearest', inline: 'center' }); }
      let r = x.getBoundingClientRect(); const zone = x.closest('#pbody,#drop')?.getBoundingClientRect(); if (zone && (r.bottom > zone.bottom || r.top < zone.top)) { const top = Math.max(r.top, zone.top); r = { left: r.left, width: r.width, top, height: Math.max(0, Math.min(r.bottom, zone.bottom) - top) }; } if (!r.width) { hand.hidden = spot.hidden = true; return; }
      spot.hidden = false; spot.style.cssText = `transform:translate(${(r.left - 5).toFixed(0)}px,${(r.top - 5).toFixed(0)}px);width:${(r.width + 10).toFixed(0)}px;height:${(r.height + 10).toFixed(0)}px`; hand.hidden = !!s.soft; hand.style.transform = `translate(${(r.left + r.width / 2).toFixed(0)}px,${(r.top + r.height * 0.6 + Math.sin(now / 160) * 5).toFixed(0)}px)`;
    },
  };
}
export const LESSON_IDS = ['site', 'labo', 'tech', 'pays', 'event', ...SERVICE_KEYS, 'net', 'store'];
