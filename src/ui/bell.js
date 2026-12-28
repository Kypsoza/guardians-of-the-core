// Cloche : garde les nouvelles de la ville au lieu de les afficher par-dessus la carte, et les récompenses à prendre.
import { missions } from '../core/missions.js';
import { challenges } from '../core/commands.js';
import { t, num } from '../core/i18n.js';
import { ic } from './icons.js';
import { openMap } from '../core/ten.js';

const MAX = 30; // au-delà, les plus anciennes nouvelles s'effacent
const SHOWN = 3; // récompenses montrées ; les autres sont dans la page des missions, pour laisser voir les nouvelles
/** Récompenses gagnées et pas encore prises : `a` est l'action du bouton qui les donne, dans la page des missions. */
export const rewards = (R) => [...missions(R).filter((m) => m.ready).map((m) => ({ a: 'mission', k: m.k, icon: m.icon, name: t(`mi_${m.k}`), pay: m.pay })), ...challenges(R).filter((c) => c.ready).map((c) => ({ a: 'claim', k: c.k, icon: 'trophy', name: t(c.k === 'zones' && openMap(R) ? 'c_zones2' : `c_${c.k}`), pay: c.pay }))];

export function createBell() {
  let list = []; let next = 1;
  const ago = (s) => (s < 60 ? t('be_now') : t('be_ago', { n: num(Math.floor(s / 60)) }));
  return {
    /** Range une nouvelle. La même phrase deux fois de suite ne prend qu'une ligne. */
    add(text, cls = '', action = null, at = 0) {
      const same = list.find((x) => x.text === text); if (same) list = list.filter((x) => x !== same);
      list.unshift({ id: next, text, cls, action, at, n: (same?.n || 0) + 1, fresh: true }); next += 1; list.length = Math.min(list.length, MAX);
    },
    clear() { list = []; },
    /** Tout est lu dès que la liste s'ouvre. */
    read() { for (const x of list) x.fresh = false; },
    action: (id) => list.find((x) => x.id === id)?.action?.[1],
    /** Ce que montre la bulle : un nombre, et le rouge si une mauvaise nouvelle attend. */
    state(R) { const fresh = list.filter((x) => x.fresh); const won = rewards(R).length; return { on: !!list.length || won > 0, n: fresh.length + won, bad: fresh.some((x) => x.cls === 'bad') }; },
    page(R, now) {
      const won = rewards(R); const pay = (p) => `${ic('credits')}${num(p[0])}${p[1] ? ` ${ic('pr')}${num(p[1])}` : ''}`;
      const gifts = won.length ? `<h3>${t('be_won')}</h3><ul class="news">${won.slice(0, SHOWN).map((g) => `<li class="gift">${ic(g.icon)}<span><b>${g.name}</b><small>${pay(g.pay)}</small></span><button type="button" class="btn main small" data-a="bellprize" data-v="${g.k}" data-w="${g.a}">${t('be_take')}</button></li>`).join('')}</ul>${won.length > SHOWN ? `<button type="button" class="btn soft wide" data-a="bellprize" data-v="${won[SHOWN].k}" data-w="${won[SHOWN].a}">${t('be_more', { n: num(won.length - SHOWN) })}</button>` : ''}` : '';
      const rows = list.map((x) => `<li class="${x.cls}${x.fresh ? ' fresh' : ''}"><i></i><span><b>${x.text}${x.n > 1 ? ` (${num(x.n)})` : ''}</b><small>${ago(now - x.at)}</small></span>${x.action ? `<button type="button" class="btn soft small" data-a="bellgo" data-v="${x.id}">${x.action[0]}</button>` : ''}</li>`).join('');
      return `<div class="bellh"><h2>${t('be_t')}</h2><button type="button" class="round" data-a="closemodal" aria-label="${t('close')}">${ic('close')}</button></div>${gifts}${rows ? `${won.length ? `<h3>${t('be_news')}</h3>` : ''}<ul class="news">${rows}</ul><button type="button" class="btn soft wide" data-a="bellclear">${t('be_clear')}</button>` : won.length ? '' : `<p>${t('be_none')}</p>`}`;
    },
  };
}
