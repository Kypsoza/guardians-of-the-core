// Scènes du chantier. Scène de fin : premier plasma, fête avec les pays partenaires, puis film de la partie. Chaque partie peut être passée.
import { ic } from './icons.js';
import { t, num } from './../core/i18n.js';
import { fmtTime } from './panels.js';
import { LANDS } from '../core/data.js';


const COUNT = 5; const PARTY = 9; const LINE = 2.3;
/** `facts` : chiffres de la partie. `cues` : sons. `done` : appelé après la dernière image. */
export function createFinale({ view, box, facts, cues, calm, done }) {
  const cam = view.cam; const yaw = cam.tyaw; const tall = innerWidth < innerHeight; const lines = [
    ['fast', t('fin_time'), fmtTime(facts.time)], ['pop', t('fin_pop'), num(facts.pop), t('fin_from', { n: num(facts.start) })], ['build', t('fin_build'), num(facts.buildings), t(facts.open ? 'fin_sect' : 'fin_zones', { n: facts.zones })], ['stock', t('fin_made'), num(facts.made)], ['monde', t('fin_lands'), `${facts.lands} / ${Object.keys(LANDS).length}`],
  ].map(([icon, name, v, more]) => `<li>${ic(icon)}<span>${name}${more ? `<small>${more}</small>` : ''}</span><b>${v}</b></li>`);
  let scene = -1; let at = 0; let shown = -1; const film = { heat: 0, night: 0, tilt: null, crowd: false, fire: false };
  const say = (html) => { box.innerHTML = `${html}<button type="button" class="btn soft" data-a="filmskip">${ic('skip')}${t('fin_skip')}</button>`; };
  const SCENES = [
    { // Compte à rebours, puis le plasma s'allume
      start() { view.lookSite(tall ? 34 : 28); film.night = 1; say(`<div class="fcap"><h2>${t('fin_ready')}</h2><p>${t('fin_ready_d')}</p></div>`); },
      tick(s) {
        const n = COUNT - Math.floor(s - 2.4); if (s > 2.4 && n > 0 && n !== shown) { shown = n; view.lookSite((tall ? 30 : 22) - (COUNT - n) * 1.6); film.tilt = 1.12; say(`<div class="fnum">${n}</div>`); cues.beep(); }
        if (n <= 0 && shown !== 0) { shown = 0; film.heat = 1; cues.light(); if (!tall) view.inset(-innerWidth * 0.26, 0); view.lookSite(tall ? 25 : 18); say(`${calm ? '' : '<div class="flash"></div>'}<div class="fcap"><h2>${t('fin_plasma')}</h2><p>${t('sf_tokamak')}</p></div>`); }
        return s > 2.4 + COUNT + 7;
      },
    },
    { // Fête : drapeaux, habitants, feux d'artifice
      start() { film.heat = 1; film.night = 1; film.tilt = null; film.crowd = true; film.fire = !calm; view.lookSite(tall ? 48 : 38); cues.party(); say(`<div class="fcap"><h2>${t('fin_party')}</h2><p>${t('fin_party_d')}</p><div class="fflags">${['france', ...Object.keys(LANDS)].map(ic).join('')}</div></div>`); },
      tick: (s) => s > PARTY,
    },
    { // Survol de la ville avec les chiffres de la partie
      start() { Object.assign(film, { heat: 1, night: 0, tilt: null, fire: false }); shown = -1; if (tall) view.inset(0, innerHeight * 0.34); else view.inset(-innerWidth * 0.3, 0); view.lookSite(tall ? 82 : 64); },
      tick(s) { const n = Math.min(lines.length, 1 + Math.floor(s / LINE)); if (n !== shown) { shown = n; say(`<div class="fcap"><h2>${t('fin_you')}</h2><ul>${lines.slice(0, n).join('')}</ul></div>`); cues.beep(); if (n === 3) view.overview(); } return s > LINE * (lines.length + 1); },
    },
  ];
  function next() { scene += 1; at = 0; shown = -1; if (scene < SCENES.length) return SCENES[scene].start(); stop(); done(lines); }
  function stop() { view.film(null); view.inset(0, 0); cam.tyaw = yaw; box.hidden = true; box.innerHTML = ''; document.body.classList.remove('film'); }
  document.body.classList.add('film'); box.hidden = false; view.film(film); next();
  return { tick(dt) { at += dt; if (!calm) cam.tyaw += dt * (scene === 2 ? 0.1 : 0.07); if (SCENES[scene].tick(at)) next(); }, skip: next };
}

/** Petite scène d'une étape ou d'un projet terminé : la caméra tourne autour du chantier au crépuscule. Un toucher la passe. */
export function createMoment({ view, box, icon, small, title, text, next, pic = '', calm, done }) {
  const cam = view.cam; const yaw = cam.tyaw; const tall = innerWidth < innerHeight; let at = 0; const LENGTH = 7.5; const film = { heat: 1, night: 0.55, tilt: null, crowd: true, fire: !calm };
  document.body.classList.add('film'); box.hidden = false; view.film(film); if (!tall) view.inset(-innerWidth * 0.26, 0); view.lookSite(tall ? 40 : 30);
  box.innerHTML = `<div class="fcap"><small>${small}</small><h2 class="ih">${ic(icon)}<span>${title}</span></h2>${pic}<p>${text}</p><p class="next">${next}</p></div><button type="button" class="btn soft" data-a="filmskip">${ic('skip')}${t('fin_skip')}</button>`;
  function stop() { view.film(null); view.inset(0, 0); cam.tyaw = yaw; box.hidden = true; box.innerHTML = ''; document.body.classList.remove('film'); done(); }
  return { tick(dt) { at += dt; if (!calm) cam.tyaw += dt * 0.12; if (at > LENGTH - 2) film.fire = false; if (at > LENGTH) stop(); }, skip: stop };
}
