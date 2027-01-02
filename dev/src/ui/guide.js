// Première page, puis une leçon à chaque nouvelle mécanique. On explique, on ne joue jamais à la place du joueur.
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
import { TOPICS, TOPIC_IDS, bodyOf } from '../core/help.js';
import { ORES } from '../core/shoe.js';
import { openMap } from '../core/ten.js';
import { kindOpen, jobless } from '../core/town.js';
import { civilOn } from '../core/civil.js';
import { living } from '../core/forest.js';
import { haulOn } from '../core/depots.js';
import { machineOn } from '../core/shots.js';
import { staffLeft } from '../core/crews.js';
import { nationsOpen } from '../core/nations.js';
import { hands } from './hands.js';

const q = (s) => document.querySelector(s);
/** Première page : la mission en deux phrases, puis deux façons de commencer. */
export const introPage = () => `<div class="ihead"><div class="face">${FACES.camille}</div><h2>${t('im_t')}</h2></div><p>${t('im_1')}</p><ul class="imore"><li>${ic('home')}<span><b>${t('im_2')}</b>${t('im_2d')}</span></li><li>${ic('horloge')}<span><b>${t('im_3')}</b>${t('im_3d')}</span></li></ul><button type="button" class="btn main wide" data-a="intro" data-v="guide">${t('im_go')}</button><button type="button" class="btn soft wide" data-a="intro" data-v="libre">${t('im_free')}</button>`;

/** Leçons qui se présentent seules, à la première occasion. Le texte et le personnage viennent de core/help.js ; le moment est décidé plus bas. */
export const LESSON_IDS = TOPIC_IDS.filter((k) => !['solde', 'reserve', 'fretligne', 'besoins', 'accords', 'pcecran', 'pccopie', 'pctouches'].includes(k));

export function createGuide({ get, box, tour }) {
  const S = () => get().S; const ui = () => get().ui; const has = (type) => S().buildings.some((b) => b.type === type && !b.far);
  const panel = (k) => ui().panel?.k === k; const free = () => !ui().panel && !ui().place && !ui().road;
  // `when` : la mécanique vient d'apparaître. `spot` : l'endroit de l'écran dont on parle, simplement entouré.
  const WHEN = {
    // Au moment de choisir une deuxième mine : à quoi sert le signe +. ITER posé loin de tout : il attend sa route.
    massifs: { when: () => panel('build') && !S().land && S().buildings.some((b) => ORES.includes(BUILDINGS[b.type].terrain)) }, placement: { when: () => free() && !S().land && !!S().siteFar },
    // Vues dans les six objectifs. Elles se présentent aussi à qui joue librement, au moment où elles servent.
    habitants: { when: () => free() && S().flags.vide && !S().lots.length && S().time > 45 }, types: { when: () => free() && !S().land && kindOpen(S(), 2) }, ressources: { when: () => panel('build') && ui().cat === 'production' && ['pierre', 'fer', 'cuivre', 'charbon', 'sable'].includes(ui().prod) }, boucle: { when: () => panel('manage') && ui().page === 'habitants' },
    recu: { when: () => panel('site') && ui().site === 'etape' && S().prep == null && Object.values(S().site).some((q) => q > 0) },
    terrain: { when: () => panel('site') && ui().site === 'etape' && S().prep != null }, chantier: { when: () => panel('site') && ui().site === 'etape' && !S().land && S().prep == null }, construire: { when: () => panel('build') }, quartier: { when: () => !!ui().road?.lots && ui().road.mode === 'move' },
    usine: { when: () => panel('building') && !!def(S().buildings.find((b) => b.id === ui().panel.id) || S().buildings[0]).out, spot: () => q('#pbody .duo') },
    routes: { when: () => free() && S().buildings.some((b) => b.far) }, alerte: { when: () => free() && !!q('#signs button'), spot: () => q('#signs') },
    defricher: { when: () => free() && !S().land && panel('build') && S().slot === 'campagne' && S().stage >= 2 },
    tech: { when: () => free() && S().flow.jobs.t.need > S().flow.jobs.t.have + 0.05 }, labo: { when: () => free() && has('labo') },
    ...Object.fromEntries(SERVICE_KEYS.map((k) => [k, { when: () => { const v = S().flow.serv[k]; return free() && !(S().relief > 0) && v.need > v.cap * 0.85 && !S().buildings.some((b) => BUILDINGS[b.type].serv?.[k]); }, spot: () => q('#serv') }])),
    fumee: { when: () => free() && S().buildings.some((b) => !b.far && BUILDINGS[b.type].poll > 0) }, air: { when: () => free() && alerts(S()).some((a) => a.id === 'air') }, net: { when: () => free() && S().flow.net < -1, spot: () => q('#stats') }, vente: { when: () => free() && S().stage >= 3 }, store: { when: () => free() && fullOf(S()).length > 0 },
    carte: { when: () => (openMap(S()) ? !!ui().road && !ui().road.lots && !ui().road.field && ui().road.mode === 'move' && S().stage >= 1 : free() && S().stage >= 4) }, mission: { when: () => free() && Object.values(S().mis || {}).includes(1) }, pays: { when: () => free() && S().stage >= 5 }, event: { when: () => free() && !!S().event && S().time < S().event.at },
emplois: { when: () => free() && !S().land && jobless(S()) > 0 && S().stage >= 1 }, immeubles: { when: () => free() && !!S().rise }, confort: { when: () => panel('lots') && civilOn(S()) }, voies: { when: () => !!ui().road && !ui().road.lots && !ui().road.field && !ui().road.line && S().stage >= 2 },
    foret: { when: () => panel('building') && living(S()) && S().buildings.find((b) => b.id === ui().panel.id)?.trees != null }, distance: { when: () => panel('manage') && ui().page === 'stocks' && haulOn(S()) },
    essais: { when: () => panel('site') && ui().site === 'iter' && machineOn(S()) }, demonter: { when: () => panel('site') && ui().site === 'iter' && !!S().iter && !machineOn(S()) }, reconvertir: { when: () => panel('site') && ui().site === 'iter' && staffLeft(S()) > 0 }, centrales: { when: () => panel('site') && ui().site === 'projets' && nationsOpen(S()) }, entreprises: { when: () => panel('site') && ui().site === 'starts' }, programmes: { when: () => panel('site') && ui().site === 'grands' }, lunaire: { when: () => panel('grand') && ui().panel.id === 'lune' },
    bonheur: { when: () => free() && !S().land && moodOn(S()), spot: () => q('#folk') }, conseil: { when: () => free() && !S().land && lawsOpen(S()) }, arbre: { when: () => panel('research'), spot: () => q('.rtree') },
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
    get on() { return html !== '' && !(tour.on && tour.idle); },
    /** Bulle de la leçon : à rafraîchir après chaque action et deux fois par seconde. */
    draw() {
      const k = current(); const h = tour.html() || (k ? `<div class="face">${FACES[TOPICS[k].who]}</div><div class="say"><b>${t(`lt_${k}`)}</b><p>${hands(t(bodyOf(S(), k), TOPICS[k].args || {}))}</p><button type="button" class="btn main small" data-a="guide-ok">${t('ok')}</button></div>` : '');
      if (h !== html) { html = h; box.innerHTML = h; box.hidden = !h; document.body.classList.toggle('guided', !!h); }
      if (h) { const at = `${Math.ceil(box.getBoundingClientRect().bottom)}px`; if (at !== foot) { foot = at; document.body.style.setProperty('--foot', at); } } // un menu ne monte jamais sur la bulle
    },
    ok() { if (lesson) S().flags[`le_${lesson}`] = true; lesson = ''; quiet = performance.now() + 20000; },
    /** Entoure ce dont parle la leçon, à chaque image. */
    frame() {
      const x = html && lesson ? WHEN[lesson].spot?.() : null; const r = x?.getBoundingClientRect(); if (!r?.width) { spot.hidden = true; return; }
      spot.hidden = false; spot.style.cssText = `transform:translate(${(r.left - 5).toFixed(0)}px,${(r.top - 5).toFixed(0)}px);width:${(r.width + 10).toFixed(0)}px;height:${(r.height + 10).toFixed(0)}px`;
    },
  };
}
