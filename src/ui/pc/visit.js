// Visite de l'interface PC : facultative, on la quitte quand on veut, elle ne touche à rien. Chaque étape entoure la vraie commande.
import { t } from '../../core/i18n.js';

export const STEPS = [['gear', '#pctop .gear'], ['top', '#pcstats'], ['res', '#pcres'], ['map', '#pccity'], ['obj', '#pctop [data-a=pc-goals]'], ['dock', '#pcdock [data-a=pc-cat]'], ['col', '#pcdock [data-a=pc-gest]'], ['tools', '#pcdock']];

export function createVisit(root) {
  const el = document.createElement('div'); el.id = 'pcvisit'; el.hidden = true; el.innerHTML = '<div class="ring"></div><div class="vcard" role="dialog" aria-live="polite"></div>'; root.append(el);
  const [ring, card] = el.children; let i = -1; let list = []; let drawn = '';
  const seen = (s) => { const e = document.querySelector(s); return e && e.getBoundingClientRect().width ? e : null; };
  function show() {
    const e = i >= 0 && seen(list[i][1]); el.hidden = !e; if (!e) return;
    const r = e.getBoundingClientRect(); ring.style.cssText = `left:${r.left - 4}px;top:${r.top - 4}px;width:${r.width + 8}px;height:${r.height + 8}px`;
    const key = list[i][0]; const last = i === list.length - 1;
    const html = `<small>${i + 1} / ${list.length}</small><b>${t(`pc_v_${key}`)}</b><p>${t(`pc_v_${key}_d`)}</p><div><button type="button" data-a="pc-visit" data-v="quit">${t('pc_v_quit')}</button><button type="button" class="main" data-a="pc-visit" data-v="next">${t(last ? 'pc_v_end' : 'pc_v_next')}</button></div>`;
    if (html !== drawn) { drawn = html; card.innerHTML = html; }
    const w = card.offsetWidth; const h = card.offsetHeight; const x = r.right + 14 + w < innerWidth && r.height > r.width ? r.right + 14 : r.left - w - 14 > 0 && r.height > r.width ? r.left - w - 14 : Math.min(innerWidth - w - 12, Math.max(12, r.left + r.width / 2 - w / 2));
    const y = r.height > r.width ? Math.min(innerHeight - h - 12, Math.max(12, r.top)) : r.bottom + 14 + h < innerHeight ? r.bottom + 14 : Math.max(12, r.top - h - 14);
    card.style.left = `${x}px`; card.style.top = `${y}px`;
  }
  return {
    get on() { return i >= 0; },
    start() { list = STEPS.filter(([, s]) => seen(s)); i = list.length ? 0 : -1; show(); },
    next() { i = i + 1 < list.length ? i + 1 : -1; show(); },
    stop() { i = -1; show(); },
    draw() { if (i >= 0) show(); },
  };
}
