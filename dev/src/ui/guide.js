// Présentation du début (deux écrans), puis une leçon à chaque nouvelle mécanique. On explique, on ne joue jamais à la place du joueur.
import { BUILDINGS, SERVICE_KEYS } from '../core/data.js';
import { t } from '../core/i18n.js';
import { fullOf, alerts } from '../core/goals.js';
import { def, tradeOpen } from '../core/economy.js';
import { hourOf } from '../core/power.js';
import { pending } from '../core/levels.js';
import { moodOn } from '../core/mood.js';
import { lawsOpen } from '../core/laws.js';
import { ic } from './icons.js';
import { FACES } from './faces.js';

const q = (s) => document.querySelector(s);
/** Écran `n` de la présentation (0 ou 1). Les gestes et les menus viennent après, avec le doigt (tour.js). */
export function introPage(n) {
  const who = ['ines', 'camille'][n]; const flow = (l) => `<div class="iflow">${l.map((i) => `<span>${ic(i)}</span>`).join(ic('chevron'))}</div>`;
  const body = n === 0 ? flow(['build', 'site', 'courant']) : flow(['ble', 'repas', 'pop', 'acier', 'site']);
  return `<div class="ihead"><div class="face">${FACES[who]}</div><div><small>${t(who)} · ${n + 1} / 2</small><h2>${t(`in_${n + 1}t`)}</h2></div></div><p>${t(`in_${n + 1}`)}</p>${body}<button type="button" class="btn main wide" data-a="intro" data-v="${n + 1}">${t(n === 1 ? 'in_go' : 'in_next')}</button>`;
}

// Ordre du guide. `who` : personnage qui parle. Le moment où la leçon arrive est décidé plus bas.
export const LESSONS = { habitants: 'camille', types: 'camille', ressources: 'ines', boucle: 'camille', terrain: 'marcel', chantier: 'marcel', construire: 'marcel', routes: 'marcel', quartier: 'camille', usine: 'marcel', alerte: 'camille', tech: 'camille', labo: 'ines', eau: 'marcel', courant: 'ines', dechets: 'marcel', entretien: 'marcel', fumee: 'ines', air: 'ines', net: 'camille', vente: 'camille', store: 'camille', carte: 'camille', mission: 'camille', pays: 'marcel', event: 'ines', soir: 'ines', vent: 'marcel', coupure: 'ines', spec: 'marcel', prix: 'camille', contrat: 'camille', bonheur: 'camille', conseil: 'camille', arbre: 'ines', transport: 'marcel', ligne: 'marcel', voisins: 'camille', directeur: 'ines' };
export const LESSON_IDS = Object.keys(LESSONS);
/** Page du guide, dans les paramètres : toutes les leçons, à relire quand on veut. */
export const guidePage = () => `<p class="hintt">${t('guide_d')}</p><button type="button" class="btn soft wide" data-a="replay">${t('in_again')}</button>${LESSON_IDS.map((k) => `<div class="box less"><div class="face">${FACES[LESSONS[k]]}</div><div><b>${t(`lt_${k}`)}</b><p>${t(`le_${k}`)}</p></div></div>`).join('')}`;

export function createGuide({ get, box, tour }) {
  const S = () => get().S; const ui = () => get().ui; const has = (type) => S().buildings.some((b) => b.type === type && !b.far);
  const panel = (k) => ui().panel?.k === k; const free = () => !ui().panel && !ui().place && !ui().road;
  // `when` : la mécanique vient d'apparaître. `spot` : l'endroit de l'écran dont on parle, simplement entouré.
  const WHEN = {
    ...Object.fromEntries(['habitants', 'types', 'ressources', 'boucle'].map((k) => [k, { when: () => false }])), // vues dans le didacticiel, à relire dans le guide
    terrain: { when: () => panel('site') && ui().site === 'etape' && S().prep != null }, chantier: { when: () => panel('site') && ui().site === 'etape' && !S().land && S().prep == null }, construire: { when: () => panel('build') }, quartier: { when: () => !!ui().road?.lots },
    usine: { when: () => panel('building') && !!def(S().buildings.find((b) => b.id === ui().panel.id) || S().buildings[0]).out, spot: () => q('#pbody .duo') },
    routes: { when: () => free() && S().buildings.some((b) => b.far) }, alerte: { when: () => free() && !!q('#signs button'), spot: () => q('#signs') },
    tech: { when: () => free() && S().flow.jobs.t.need > S().flow.jobs.t.have + 0.05 }, labo: { when: () => free() && has('labo') },
    ...Object.fromEntries(SERVICE_KEYS.map((k) => [k, { when: () => { const v = S().flow.serv[k]; return free() && !(S().relief > 0) && v.need > v.cap * 0.85 && !S().buildings.some((b) => BUILDINGS[b.type].serv?.[k]); }, spot: () => q('#serv') }])),
    fumee: { when: () => ui().place && BUILDINGS[ui().place.type].poll > 0 }, air: { when: () => free() && alerts(S()).some((a) => a.id === 'air') }, net: { when: () => free() && S().flow.net < -1, spot: () => q('#stats') }, vente: { when: () => free() && S().stage >= 3 }, store: { when: () => free() && fullOf(S()).length > 0 },
    carte: { when: () => free() && S().stage >= 4 }, mission: { when: () => free() && Object.values(S().mis || {}).includes(1) }, pays: { when: () => free() && S().stage >= 5 }, event: { when: () => free() && !!S().event && S().time < S().event.at },
    bonheur: { when: () => free() && !S().land && moodOn(S()), spot: () => q('#folk') }, conseil: { when: () => free() && !S().land && lawsOpen(S()) }, arbre: { when: () => panel('research'), spot: () => q('.tree') },
    transport: { when: () => free() && !S().land && S().stage >= 3 && S().time > 600 }, ligne: { when: () => panel('manage') && ui().page === 'transports' && S().stage >= 5 }, voisins: { when: () => panel('manage') && ui().page === 'voisins' }, directeur: { when: () => panel('manage') && ui().page === 'equipe' && S().stage >= 4 },
    prix: { when: () => panel('manage') && ui().page === 'commerce' && tradeOpen(S()) }, contrat: { when: () => free() && !S().land && S().stage >= 2 && tradeOpen(S()) && !S().deals?.run },
    soir: { when: () => free() && S().time > 300 && S().flow.power.need > 20 && hourOf(S()) > 19 && hourOf(S()) < 22 }, vent: { when: () => free() && has('eolienne'), spot: () => q('#sky') }, coupure: { when: () => free() && S().flow.power.short > 1 && S().time > 300 && !(S().relief > 0) }, spec: { when: () => panel('building') && S().buildings.some((b) => b.id === ui().panel.id && pending(b).length), spot: () => q('#pbody .spec.new') },
  };
  const spot = document.createElement('div'); spot.id = 'spot'; spot.hidden = true; document.body.append(spot);
  let lesson = ''; let html = ''; let foot = ''; let quiet = 0;
  function current() {
    const s = S(); if (get().modal || !s || s.slot !== 'campagne' || s.flags.tuto !== 99 || tour.on) return ''; const seen = (k) => s.flags[`le_${k}`];
    if (lesson && (seen(lesson) || !WHEN[lesson].when())) lesson = '';
    if (!lesson) { const inside = !free(); lesson = LESSON_IDS.find((k) => !seen(k) && (inside || performance.now() > quiet) && WHEN[k].when()) || ''; } return lesson;
  }
  return {
    get on() { return html !== ''; },
    /** Bulle de la leçon : à rafraîchir après chaque action et deux fois par seconde. */
    draw() {
      const k = current(); const h = tour.html() || (k ? `<div class="face">${FACES[LESSONS[k]]}</div><div class="say"><b>${t(`lt_${k}`)}</b><p>${t(`le_${k}`)}</p><button type="button" class="btn main small" data-a="guide-ok">${t('ok')}</button></div>` : '');
      if (h !== html) { html = h; box.innerHTML = h; box.hidden = !h; document.body.classList.toggle('guided', !!h); }
      if (h) { const at = `${Math.ceil(box.getBoundingClientRect().bottom)}px`; if (at !== foot) { foot = at; document.body.style.setProperty('--foot', at); } } // un menu ne monte jamais sur la bulle
    },
    ok() { if (tour.on) { tour.ok(); quiet = performance.now() + 20000; return; } if (lesson) S().flags[`le_${lesson}`] = true; lesson = ''; quiet = performance.now() + 20000; },
    /** Entoure ce dont parle la leçon, à chaque image. */
    frame() {
      const x = html && lesson ? WHEN[lesson].spot?.() : null; const r = x?.getBoundingClientRect(); if (!r?.width) { spot.hidden = true; return; }
      spot.hidden = false; spot.style.cssText = `transform:translate(${(r.left - 5).toFixed(0)}px,${(r.top - 5).toFixed(0)}px);width:${(r.width + 10).toFixed(0)}px;height:${(r.height + 10).toFixed(0)}px`;
    },
  };
}
