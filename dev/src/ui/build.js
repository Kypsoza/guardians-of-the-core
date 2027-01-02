// Pose et entretien des bâtiments de la 0.7 : taille, orientation, champs, arbres, gisements, forage, cuve, monuments d'exposition.
import { BUILDINGS, MAX_LEVEL } from '../core/data.js';
import * as C from '../core/commands.js';
import * as E from '../core/economy.js';
import { areaOf, turnsOf, farms, plotRich, PLOTS, treesAt, woodRich, soilOf, richAt } from '../core/world.js';
import { digs, digOf } from '../core/cycles.js';
import { t, num } from '../core/i18n.js';
import { ic } from './icons.js';
import { btn, bar, fmtTime } from './panels.js';
import { perkText } from './after.js';

const SOIL = { champ: 'so_champ', nappe: 'so_nappe', foret: 'so_foret' }; const pct = (x) => num(x * 100);
/** Emprise d'un bâtiment que l'on pose ou que l'on déplace. */
export const boxFor = (S, p) => areaOf(S, p.type, p.id, p.turn ?? null, p.size || 0);
/** Peut-on le tourner ? Seulement s'il n'est pas carré et si le terrain ne décide pas à sa place. */
export const canTurn = (S, p) => { const [w, h] = boxFor(S, p); return w !== h && turnsOf(p.type).length > 1; };
/** Boutons ajoutés sous la pose : trois tailles, et « Tourner ». */
export function placeTools(S, p) {
  const l = p.id ? [] : C.sizesOf(p.type); const now = p.size || BUILDINGS[p.type].size || 2; const turn = canTurn(S, p); if (!l.length && !turn) return '';
  return `<div class="popt">${l.length ? `<div class="seg">${l.map((n, i) => `<button type="button" data-a="sizeplace" data-v="${n}" aria-pressed="${n === now}">${t(`size_${i + 1}`)}<small>${n === 1 ? t('size_one') : t('size_cells', { a: n, b: n })}</small><em>${sizeGain(p.type, n)}</em></button>`).join('')}</div>` : ''}${turn ? btn('turnplace', t('turn_btn'), { cls: 'soft', icon: 'turnR' }) : ''}${l.length ? `<p class="psize">${sizeNote(S, p.type, now)}</p>` : ''}</div>`;
}
/** Le bâtiment neuf que donnerait cette taille, pour annoncer son effet avant la pose. */
const sample = (type, n, lvl = 1) => ({ type, lvl, w: n, k: C.scaleOf(type, n) });
/** Ce qu'apporte une taille, écrit dans son bouton. */
const sizeGain = (type, n) => (BUILDINGS[type].store ? t('size_store', { n: num(E.storeOf(sample(type, n))) }) : t('size_reach', { n: E.reachOf(sample(type, n)) }));
/** Ce que la taille choisie change pour la ville. */
const sizeNote = (S, type, n) => { if (!BUILDINGS[type].store) return t('size_park'); const top = E.storeCap(S); return t('size_room', { a: num(top), b: num(top + E.storeOf(sample(type, n))), m: num(E.storeOf(sample(type, n, MAX_LEVEL))) }); };
/** Ce que vaut l'endroit choisi : terre, arbres autour, gisement. */
export function soilText(S, p) {
  const k = soilOf(p.type); if (!k) return ''; const old = p.id && C.find(S, p.id); const [w, h] = boxFor(S, p);
  if (p.type === 'scierie' && (!old || old.trees != null)) return t('trees_line', { p: pct(woodRich(treesAt(S, p.c, p.r, p.id))) }); if (BUILDINGS[p.type].plots && (!old || farms(old))) return t('fields_tip');
  return `${t(SOIL[k] || 'so_mine')} : ${pct(richAt(S.seed, p.type, p.c, p.r, w, h))} %`;
}
/** Texte de la barre pendant le dessin des champs. */
export const fieldText = (S, b) => t('fields_d', { n: b.plots.length, m: PLOTS.max, p: pct(plotRich(S, b)) });
/** Taille au sol affichée sur la carte d'un bâtiment. */
export const sizeText = (d) => { const w = d.size || 2; const h = d.deep || w; const l = d.sizes && Object.keys(d.sizes); if (w === 1 && !l) return t('size_one'); return l ? `${t('size_c', { n: l[0] })} → ${t('size_c', { n: l.at(-1) })}` : t('size_cells', { a: w, b: h }); };

const mats = (S, need) => `<p class="meta mats">${Object.entries(need).map(([r, q]) => `<button type="button" class="${S.stock[r] < q ? 'neg' : ''}" data-a="res" data-v="${r}">${ic(r)}${num(Math.min(q, Math.floor(S.stock[r])))} / ${q}</button>`).join('')}</p>`;
/** Monument d'exposition : trois étapes, chacune avec ses matières puis ses travaux. */
function expoBox(S, b) {
  const d = BUILDINGS[b.type]; const gain = `<div class="fxs"><span class="fx up">${perkText(d.perk)}</span></div>`; if (!b.raw) return `<div class="why good"><p>${t('ex_done', { y: String(d.year) })}</p></div>${gain}`;
  const need = C.expoNeed(b); const left = b.work ? b.work - S.time : 0; const steps = `<div class="legs3">${d.parts.map((_, i) => `<i class="${i + 1 < b.raw ? 'on' : i + 1 === b.raw ? 'now' : ''}"></i>`).join('')}</div>`; const can = need && Object.entries(need).every(([r, q]) => S.stock[r] >= q);
  return `<div class="box expo1"><b>${t('ex_part', { n: b.raw })}</b>${steps}${need ? `<small>${t('ex_need')}</small>${mats(S, need)}${btn('feedexpo', t('ex_feed'), { v: b.id, cls: can ? 'main wide' : 'soft wide', icon: 'check', off: !can })}` : `${bar(1 - left / d.time)}<p>${t('ex_work', { x: left < 60 ? `${Math.ceil(left)} s` : fmtTime(left) })}</p>`}<small>${t('ex_plan')}</small></div>${gain}`;
}
/** Encadrés propres à certains bâtiments, en haut de leur fiche. */
export function sheet(S, b, part = '') {
  const dig = digs(b.type) ? digOf(S, b) : 1; const digBox = dig < 0.985 ? `<div class="box dig"><b class="ih">${ic(Object.keys(E.def(b).out)[0])}<span>${t('dig_line', { p: pct(dig) })}</span></b>${bar(dig, dig < 0.6 ? 'warn' : '')}<small>${t('dig_help')}</small></div>` : '';
  if (part === 'more') return digBox; // le gisement informe, il ne demande rien : il vit dans Détails
  const d = E.def(b); let h = ''; if (d.expo) return expoBox(S, b); if (d.item) return `<p>${t(`d_${b.type}`)}</p>`;
  if (farms(b)) h += `${b.plots.length ? `<p class="lockt good">${ic('ble')}${t('fields_line', { n: b.plots.length, p: pct(plotRich(S, b)) })}</p>` : `<div class="why warn"><p>${t('fields_none')}</p></div>`}${btn('fields', t('fields_btn'), { v: b.id, cls: `${b.far || b.plots.length >= PLOTS.full ? 'soft' : 'main'} wide`, icon: 'ble' })}`;
  if (b.trees != null) h += `<p class="lockt good">${ic('tree')}${t('trees_line', { p: pct(b.trees) })}</p>`; if (part !== 'main') h += digBox;
  if (b.dry) { const n = C.drillPrice(b); h += `<div class="box ask1"><b>${t('drill_dry')}</b><p>${t('drill_odds', { p: pct(C.drillOdds(S)) })}</p>${btn('drillagain', t('drill_again', { n: num(n) }), { v: b.id, cls: 'main', icon: 'credits', off: S.credits < n })}</div>`; }
  if (d.tank) { const top = E.capFor(S, 'gaz'); h += `<div class="box"><b class="ih">${ic('gaz')}<span>${t('tank_line', { n: num(Math.floor(S.stock.gaz)), m: num(top) })}</span></b>${bar(S.stock.gaz / Math.max(1, top))}</div>`; }
  return h;
}
