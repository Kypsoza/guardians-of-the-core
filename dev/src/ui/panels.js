// Contenu des fiches, en HTML. Aucune décision de jeu ici : on lit l'état et on propose des actions (data-a).
import { ON_DEV } from '../core/base.js';
import * as Land from './land.js';
import { siteFreeToMove } from '../core/site.js';
import { openMap } from '../core/ten.js';
import { BUILDINGS, CATS, RES, RES_KEYS, STAGES, stageAt, TECHS, BRANCHES, MODES, MONEY, NEEDS, AIR, PEOPLE, SERVICES, SERVICE_KEYS, VERSION, TAX, QUALITY, JOBS, LEVEL, BASE_STORE, MAX_LEVEL, SCIENTISTS, LANDS, LAND_KEYS, PROGRAMS, PROGRAMS_FROM, PREP, lookOf, EVENTS } from '../core/data.js';
import { VIEW, REST, SHAPES } from './worldmap.js';
import { soilOf, roleOf, zoneContent, ZONES, zoneOpen } from '../core/world.js';
import * as E from '../core/economy.js';
import * as C from '../core/commands.js';
import { t, num, short, signed, getLang } from '../core/i18n.js';
import { bottleneck, serviceFix, makerOf, hasLand, groundOf, fullOf, prereqs, chainOf, linkState } from '../core/goals.js';
import { missions } from '../core/missions.js';
import { signals, hint, shelf } from './advice.js';
import { guidePage } from './guide.js';
import { fretCard, convertBox, worldLines, worldConvoys, worldFret, sharesBox, terminalBox } from './fret.js';
import { ic } from './icons.js';
import { TRIALS } from '../core/trials.js';
import { PROJECTS } from '../core/chapters.js';
import { iterPage } from './iter.js';
import { desk, keyList } from './keys.js';
import * as A from './after.js';
import { powerPage, PLANT_ICON, fuelText } from './power.js';
import { specBox, listPage } from './levels.js';
import { storageOf } from '../core/power.js';
import { choices } from '../core/levels.js';
import { OLD_FUELS, REPAIR } from '../core/commands.js';
import { moodBox, councilPage, gamesPage } from './life.js';
import { lawsOpen } from '../core/laws.js';
export { researchPanel } from './tree.js';
import { tradePage, dealsPage } from './market.js';
import { shopPanel, shopsPanel, crewBox, civicBox, baptiste, needHint } from './quarter.js';
import { linesPage, linesOpen, mayorsPage, chiefsBox } from './around.js';
import { mayorsOn } from '../core/mayors.js';
import { byThePort } from '../core/maps.js';
import { grandsPage } from './grand.js';
import { grandsOpen, workOf, WORKS, WORK_KEYS } from '../core/grand.js';
import { placeOpen } from '../core/places.js';
import { horizonSeg, nowBox, tips, nextBox, cityBox, matFacts, etaText } from './horizon.js';
import { matInfo } from '../core/horizon.js';
import { nationCard, nationPage, startsPage, gridLines, nameOf, flagOf } from './nations.js';
import { nationsOpen, nationState, natOf } from '../core/nations.js';
import { NATIONS } from '../core/atlas.js';
import * as Gap from './gaps.js';
import { sheet, soilText, sizeText } from './build.js';
import * as X from '../core/exports.js';
import { mapOf } from '../core/maps.js';
import { touched } from '../core/layers.js';
import { housePanel, peoplePage, moneyPage, counter } from './city.js';

export const fmtTime = (s) => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} ${t('h')} ${String(m % 60).padStart(2, '0')}`; };
const GLOGO = '<svg class="glogo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
/** Résumé d'une partie enregistrée. */
export const sumText = (s) => t('two_sum', { a: Math.min(12, s.stage + 1), b: num(s.pop), c: fmtTime(s.time) });
/** Copie en ligne : se connecter, voir quand elle date, reprendre après une coupure. */
function googleBox(ui) {
  const g = ui.google; if (!ui.can.google) return `<div class="box"><b>${t('google')}</b><p>${t('google_no')}</p></div>`;
  const gbtn = (k) => `<button type="button" class="btn gbtn wide" data-a="g-in" ${g.busy ? 'aria-disabled="true"' : ''}>${GLOGO}<span>${t(k)}</span></button>`;
  const text = g.busy ? t('google_run') : !g.on ? t('google_d') : g.paused ? t('google_pause') : g.at ? t('google_ok', { t: new Date(g.at).toLocaleString(getLang() === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) }) : t('google_on');
  return `<div class="box"><b>${t('google')}</b><p>${text}</p>${g.err ? `<p class="gerr">${t(`gx_${g.err}`)}</p>` : ''}${!g.on ? gbtn('google_in') : `<div class="acts">${g.paused ? btn('g-in', t('google_back'), { cls: 'main', off: g.busy }) : btn('g-sync', t('google_now'), { cls: 'main', icon: 'refresh', off: g.busy })}${btn('g-out', t(ui.sure === 'gout' ? 'google_out2' : 'google_out'), { cls: 'soft' })}</div>`}<small><a href="infos/confidentialite.html" target="_blank" rel="noopener">${t('google_priv')}</a></small></div>`;
}
export const btn = (a, label, o = {}) => `<button type="button" class="btn ${o.cls || ''}" data-a="${a}" ${o.v != null ? `data-v="${o.v}"` : ''} ${o.w != null ? `data-w="${o.w}"` : ''} ${o.off ? 'aria-disabled="true"' : ''}>${o.icon ? ic(o.icon) : ''}<span>${label}</span></button>`;
export const sw = (a, on, label, sub = '', v = '') => `<button type="button" class="switch" role="switch" aria-checked="${on}" data-a="${a}" data-v="${v}"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span><i></i></button>`;
export const bar = (x, cls = '') => `<span class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, x * 100)).toFixed(0)}%"></i></span>`;
/** Débit toujours entier : « 12 /min », ou « 1 toutes les 3 min » quand c'est plus lent. */
export const flowOf = (n) => { const g = Math.round(n) >= 1 ? 1 : n > 0.004 ? Math.round(1 / n) : 0; return g < 2 ? `${num(n)} ${t('permin')}` : t('every', { n: num(g) }); };
/** Temps restant avant la fin d'une livraison, en mots. Rien ne rentre : on le dit. */
export const etaOf = (left, rate) => (left <= 0.01 ? '' : rate > 0.004 ? t('eta', { x: fmtTime(Math.max(60, (left / rate) * 60)) }) : t('eta_none'));
const rootOf = (S) => (S.land ? S.root : S); // partie de Cadarache, même vue depuis un pays
const tone = (n) => (n < -0.05 ? 'neg' : n > 0.05 ? 'pos' : '');
const price = (S, d) => `<span class="price"><span class="${S.credits < d.cost ? 'neg' : ''}">${ic('credits')}${num(d.cost)}</span>${Object.entries(d.mats || {}).map(([r, q]) => `<span class="${S.stock[r] < q ? 'neg' : ''}">${ic(r)}${S.stock[r] < q ? `${num(Math.floor(S.stock[r]))} / ${q}` : q}</span>`).join('')}</span>`;
/** Prix en crédits et en matières, sur une ligne. */
export const fmtMats = (S, p) => `<span class="meta cost"><span>${ic('credits')}${num(p.cost)}</span>${Object.entries(p.mats).map(([r, q]) => `<span class="${S.stock[r] < q ? 'neg' : ''}">${ic(r)}${q}</span>`).join('')}</span>`;
/** Une fois les centrales ouvertes, l'Allemagne porte tout le chantier européen. */
export const landName = (S) => (nationsOpen(rootOf(S)) ? nameOf(S.land) : t(S.land));
const jobText = (jobs) => Object.entries(jobs).filter(([, n]) => n).map(([k, n]) => `<span>${ic(k)}${num(Math.max(1, n))}</span>`).join('');
const perMin = (q) => (q >= 1 ? num(q) : `1 / ${num(1 / q)} min`);
const flowText = (d) => `${Object.entries({ ...d.in, ...d.fuel }).map(([r, q]) => `<span>${ic(r)}${perMin(q)}</span>`).join('')}${d.in || d.fuel ? `<em>${ic('chevron')}</em>` : ''}${d.cell ? `<span>${ic('batterie')}${t('cell_c', { n: d.cell.size })}</span>` : ''}${Object.entries({ ...d.out, ...d.serv }).map(([r, q]) => `<span>${d.serv ? '+' : ''}${ic(r)}${perMin(q)}</span>`).join('')}`;
const useText = (d) => (d.use ? `<span class="uses">${t('uses')} ${Object.entries(d.use).map(([k, q]) => `${ic(k)}${q}`).join(' ')}</span>` : '');
export const failText = (e) => (e.error === 'credits' ? t('e_credits', { n: num(e.lack) }) : e.error === 'matiere' && e.need > e.top ? t('e_place_max', { n: num(e.need), m: num(e.top), x: t(`r_${e.res}`).toLowerCase() }) : e.error === 'matiere' ? t('e_matiere', { n: num(e.lack), x: t(`r_${e.res}`).toLowerCase() }) : e.error === 'recherche' ? t('e_recherche', { x: t(e.tech) }) : e.error === 'type_ferme' ? t('e_type_ferme', { x: t(`jobs_${JOBS[e.kind - 2]}`).toLowerCase() }) : e.error === 'points' ? t('e_points', { n: num(e.lack) }) : e.error === 'fret_equip' ? t('e_fret_equip', { x: t(e.type).toLowerCase() }) : t(`e_${e.error}`));
const SOIL = { champ: 'so_champ', nappe: 'so_nappe', foret: 'so_foret' };
export { soilText };
export const whyText = (w) => (w.startsWith('contre:') ? t('p_contre', { x: w.slice(7).split(',').map((k) => t(k)).join(', ') }) : w.startsWith('sol:') ? t(`p_sol_${w.slice(4)}`) : w.startsWith('espace:') ? t('p_espace') : w.startsWith('terrain:') ? t('p_terrain', { x: t(`z_${w.slice(8)}`) }) : t(`p_${w}`));
/** Un manque expliqué. Le « ? » donne un conseil écrit, seulement si le joueur le demande : aucun menu ne s'ouvre à sa place. */
export const tip = { on: '' };
export const why = (S, key, text, fix, cls = 'warn') => { const h = fix ? hint(S, fix) : ''; const on = h && tip.on === key; return `<div class="why ${cls}">${/warn|big/.test(cls) ? ic('souci') : ''}<p>${text}${on ? `<small class="tipt">${h}</small>` : ''}</p>${h && !on ? `<button type="button" class="ask" data-a="tip" data-v="${key}" aria-label="${t('tip')}">?</button>` : ''}</div>`; };
export const iconOf = (b) => { const d = E.def(b); if (b.type === 'residence' && b.size > 4) return 'tour'; if (d.shop) return 'boutique'; if (d.team) return 'regie'; if (b.type === 'residence') return ['home', 'home2', 'home3', 'home4'][(b.act || 1) - 1]; if (d.expo) return 'monument'; if (d.cup) return 'trophy'; if (d.item) return 'souvenir'; if (d.monument) return d.monument; if (PLANT_ICON[b.type]) return PLANT_ICON[b.type]; if (d.out) return Object.keys(d.out)[0]; if (d.serv) return Object.keys(d.serv)[0]; if (d.start) return 'atome'; return { quai: 'port', hangar: 'stock', piste: 'aeroport', cuve: 'gaz', logistique: 'convoi', maison_pays: 'monde', musee: 'musee', cinema: 'cinema', plage: 'plage', stade: 'stade', decoupe: 'decoupe', promenade: 'tree', civil: 'outils', campus: 'pr', universite: 'savoirs', caserne: 'caserne', quantique: 'quantique', mairie: 'hall', marche: 'shop', parc: 'tree', labo: 'pr', institut: 'pr', entrepot: 'stock', depot: 'coffre', comptoir: 'credits', clinique: 'sante', ecole: 'savoirs', bus: 'bus', tramway: 'tramway', gare: 'gare', port: 'port', aeroport: 'aeroport' }[b.type]; };
/** Tableaux des bulles du haut : ressources, services, vitesse du temps. */
/** Gain par minute, entier. Un écart trop faible pour être compté s'affiche « stable ». */
/** Ce qu'il faudrait produire en plus, quand la demande n'est pas couverte. */
const missOf = (S, r) => { const f = S.flow.r[r]; const n = Math.round(f.demand - f.made); return n > 0 ? t('sv_lack', { n: num(n) }) : ''; };
const gainOf = (S, r) => { const d = S.flow.r[r].made - S.flow.r[r].used; return { d, cls: Math.round(d) ? tone(d) : '', text: Math.round(d) ? signed(d) : t('steady') }; };
/** Ressources que la ville a déjà vues passer. */
export const knownRes = (S, extra = '') => RES_KEYS.filter((r) => S.stock[r] >= 1 || S.flow.r[r].made > 0 || S.flow.r[r].demand > 0.05 || r === extra);
export const resTable = (S, list, lack) => `<table class="tb"><thead><tr><th>${t('h_res')}</th><th>${t('h_stock')}</th><th>${t('h_gain')}</th></tr></thead><tbody>${list.map((r) => { const g = gainOf(S, r); const low = lack(r); return `<tr class="${low ? 'need' : ''}" data-a="res" data-v="${r}" tabindex="0"><td>${ic(r)}<span><b>${t(`r_${r}`)}</b>${low ? `<small>${t('st_lack')}</small>` : ''}</span></td><td><b>${short(S.stock[r])}</b></td><td class="${g.cls}"><b>${low && g.text === t('steady') ? missOf(S, r) : g.text}</b></td></tr>`; }).join('')}</tbody></table>`;
export const servTable = (load) => `<div class="sv">${load.map((o) => { const left = o.v.cap - o.v.need; return `<button type="button" data-a="open" data-v="${o.k === 'courant' ? 'courant' : 'services'}">${ic(o.k)}<span><b>${t(`v_${o.k}`)}</b><em class="${o.cls}"><u style="width:${Math.min(100, o.x * 100).toFixed(0)}%"></u></em></span><span class="n"><b class="${o.cls === 'neg' ? 'neg' : ''}">${left < -0.05 ? t('sv_lack', { n: num(Math.ceil(-left)) }) : t('sv_left', { n: num(left) })}</b></span></button>`; }).join('')}</div>`;
export const clockMenu = (S) => `<div class="ck">${[[0, 'pause', t('pause')], [1, 'play', '×1'], [3, 'fast', '×3']].map(([v, i, n]) => `<button type="button" data-a="speed" data-v="${v}" aria-pressed="${S.speed === v}">${ic(i)}<span>${n}</span></button>`).join('')}<button type="button" data-a="skip">${ic('skip')}<span>${t('skip_s')}</span></button></div>`;
export const alertRows = (S) => signals(S).map((a) => why(S, a.id, `<b>${a.title}</b> ${a.why}`, a.fix, a.big ? 'warn big' : 'warn')).join('');

/** Carte d'un bâtiment à construire. `own` : combien le joueur en possède déjà. */
function buildCard(S, ui, thumb, k, step = '') {
  const d = BUILDINGS[k]; const f = ui.fore?.[k]; const none = groundOf(k) && !hasLand(S, groundOf(k)); const own = S.buildings.filter((b) => b.type === k).length; const open = C.available(S, k);
  const mark = own ? `<span class="own">${ic('check')}${t('bp_own', { n: own })}</span>` : step ? `<span class="own no">${t(open ? 'bp_miss' : 'pr_later')}</span>` : ''; const name = `<b>${ic(iconOf({ type: k, act: 1, lvl: 1 }))}${step ? `${step}. ` : ''}${t(k)}</b>`;
  if (!open) { const id = A.techNeed(S, k); const text = `${name}${mark}<small>${A.laterText(S, k)}</small>`; return id ? `<button type="button" class="card shut" data-a="tech" data-v="${id}">${text}</button>` : `<div class="card shut">${text}</div>`; }
  return `<button type="button" class="card" data-a="${none ? 'zones' : 'build'}" data-v="${none ? groundOf(k) : k}"><img alt="" src="${thumb(k)}" width="96" height="84"><span class="ct">${name}${mark}<small>${none ? t('zone_need', { x: t(`z_${groundOf(k)}`) }) : t(`d_${k}`)}</small><span class="meta">${d.perk && !d.item ? `<span class="pk">${A.perkText(d.perk)}</span>` : ''}${flowText(d)}${d.item ? '' : `<span>${sizeText(d)}</span>`}${d.shore ? `<span>${ic('riviere')}${t('shore_c')}</span>` : ''}${jobText(d.jobs)}${useText(d)}${d.poll > 0 ? `<span>${ic('air')}${smokeText(k, d.poll)}</span>` : ''}${f != null ? `<span class="${tone(f)}">${ic('credits')}${signed(f)}${t('permin')}</span>` : ''}</span>${d.item ? '' : price(S, d)}</span></button>`;
}
const GOODS = { bp_goods: ['repas', 'mobilier', 'vetements', 'electronique', 'medicaments'], bp_works: ['beton', 'acier', 'poutre', 'outils', 'pieces', 'silicium', 'alliage', 'aluminium', 'plastique', 'verre', 'helium', 'module'], bp_power: ['gaz', 'uranium', 'combustible', 'hydrogene'], bp_danger: ['deuterium', 'tritium'], bp_food: ['pain', 'fromage', 'jus', 'farine', 'lait', 'fruits'], bp_culture: ['bouquets', 'livres', 'ensembles', 'decor', 'fleurs', 'papier'], bp_daily: ['tenues', 'soins', 'velos', 'appareils', 'ordis', 'tissu', 'coton', 'aromates', 'caoutchouc'], bp_raw: ['ble', 'pierre', 'bois', 'fer', 'fibres', 'sable', 'cuivre', 'charbon', 'bauxite', 'lithium', 'niobium', 'tungstene', 'liege', 'terres'] };
/** Autres façons de fabriquer le même produit. */
const others = (S, r, l) => Object.keys(BUILDINGS).filter((k) => { const d = BUILDINGS[k]; return d.out?.[r] && !l.includes(k) && !d.partner && (!d.land || d.land === S.land) && !d.nation && (C.available(S, k) || (d.from && !d.start && !S.land)); });
/** Bâtiments montrés par un onglet de Construire, ou par la chaîne du produit choisi. */
export function buildTypes(S, ui) {
  if (ui.cat === 'produits') { if (!ui.prod) return []; const l = chainOf(S, ui.prod).map((x) => x.type).filter((k) => !BUILDINGS[k].partner); return [...l, ...others(S, ui.prod, l)]; }
  return Object.keys(BUILDINGS).filter((k) => { const d = BUILDINGS[k]; const s = shelf(k); return (d.cat === 'pays' ? ui.cat === 'pays' : s.cat === ui.cat || (ui.cat === 'energie' && k === 'biogaz')) && k !== 'residence' && !d.auto && !d.fixed && !d.partner && !(d.item && !C.available(S, k)) && !(d.sea && mapOf(S.seed) !== 'ile') && (!(d.start || d.decom) || C.available(S, k)) && (!d.land || d.land === S.land) && (d.nation ? !!natOf(S) || S.buildings.some((b) => b.type === k) : d.cat !== 'pays' || !natOf(S)) && !(d.unique && S.buildings.some((b) => b.type === k)); });
}
function goodsPage(S, ui, thumb) {
  if (ui.prod) return `<div class="prodh"><button type="button" class="round" data-a="prod" data-v="" aria-label="${t('bp_all')}">${ic('back')}</button><h3>${ic(ui.prod)}<span>${t(`r_${ui.prod}`)}<small>${t('bp_chain')}</small></span></h3></div><div class="cards steps1">${buildTypes(S, ui).map((k, i) => buildCard(S, ui, thumb, k, i + 1)).join('')}</div>`;
  const st = !S.land && E.stageOf(S); const now = st ? new Set(Object.keys(st.need).filter((r) => E.stageLeft(S, r) > 0).flatMap((r) => (RES[r].part ? [] : [r]))) : new Set();
  return Object.entries(S.land && natOf(S) ? { bp_nation: [NATIONS[S.land].res], ...GOODS } : GOODS).map(([g, l]) => `<h3>${t(g)}</h3><div class="goods">${l.map((r) => { const k = makerOf(S, r); const links = chainOf(S, r).filter((x) => !BUILDINGS[x.type].partner); const open = C.available(S, k); const all = links.every((x) => S.buildings.some((b) => b.type === x.type)); const f = S.flow.r[r];
    return open ? `<button type="button" class="good ${all ? 'ok' : ''}" data-a="prod" data-v="${r}">${ic(r)}<span><b>${t(`r_${r}`)}</b><small class="${all && f.demand > f.made + 0.5 ? 'neg' : ''}">${all ? flowOf(f.made) : now.has(r) ? t('bp_site') : t('bp_none')}</small></span>${all ? ic('check') : ''}</button>` : A.techNeed(S, k) ? `<button type="button" class="good shut" data-a="tech" data-v="${A.techNeed(S, k)}">${ic(r)}<span><b>${t(`r_${r}`)}</b><small>${A.laterText(S, k)}</small></span></button>` : `<div class="good shut">${ic(r)}<span><b>${t(`r_${r}`)}</b><small>${A.laterText(S, k)}</small></span></div>`; }).join('')}</div>`).join('');
}
/** Mot d'introduction des monuments d'exposition et des souvenirs gagnés. */
const shelfNote = (S, cat, open) => (cat === 'expos' ? `<p class="hintt">${X.expoLeft(S) > 0 ? `${t('ex_left', { n: X.expoLeft(S) })}. ${t('ex_plan')}` : t('ex_why')}</p>` : `<p class="hintt">${t(open.length ? 'ob_d' : 'ob_none')}</p>`);
const canPlan = (S) => !S.land && (S.slot === 'campagne' || S.slot === 'test');
export function buildPanel(S, ui, thumb) {
  const more = !openMap(S) && Array.from({ length: ZONES }, (_, z) => z).some((z) => zoneOpen(S, z)); const cats = S.land ? ['pays', 'produits', 'energie', 'services', 'ville'] : ['produits', 'energie', 'services', 'ville', ...(S.stage >= 1 ? ['artisanat'] : []), ...(linesOpen(S) || byThePort(S) ? ['transport'] : []), 'monuments', ...(S.stage >= X.CLIENTS.expo.from ? ['expos'] : []), ...(S.items?.length ? ['objets'] : [])]; const list = buildTypes(S, ui).sort((a, b) => (ui.cat === 'energie' ? (a === 'biogaz') - (b === 'biogaz') : 0)); const open = list.filter((k) => C.available(S, k)); const later = list.filter((k) => !C.available(S, k));
  const tools = `<div class="tools"><button type="button" class="card" data-a="quarter">${ic('home')}<span><b>${t('quarter')}</b><small>${t('free')}</small></span></button>${!S.land && S.prep == null && S.stage >= 1 ? `<button type="button" class="card" data-a="shopzone">${ic('boutique')}<span><b>${t('bq_t')}</b><small>${t('free')}</small></span></button>` : ''}<button type="button" class="card" data-a="roads">${ic('route')}<span><b>${t('roads')}</b><small>${t('free')}</small></span></button>${more ? `<button type="button" class="card" data-a="zones">${ic('map')}<span><b>${t('zones')}</b><small>${ic('credits')}${num(C.nextZonePrice(S))}</small></span></button>` : ''}</div>`;
  return { title: t('build'), tabs: cats.map((c) => ['cat', c, t(c === 'pays' && natOf(S) ? 'bp_nation' : `cat_${c}`)]), tab: ui.cat, body: ui.cat === 'produits' ? (ui.prod ? '' : tools) + goodsPage(S, ui, thumb) : `${['expos', 'objets'].includes(ui.cat) ? shelfNote(S, ui.cat, open) : tools}<div class="cards">${open.map((k) => buildCard(S, ui, thumb, k)).join('')}</div>${later.length ? `<h3>${t('soon')}</h3><ul class="rows soon">${later.map((k) => `<li${A.techNeed(S, k) ? ` data-a="tech" data-v="${A.techNeed(S, k)}" tabindex="0" role="button"` : ''}>${ic(iconOf({ type: k, act: 1, lvl: 1 }))}<span>${t(k)}</span><small>${A.laterText(S, k)}</small>${canPlan(S) ? `<button type="button" class="btn soft small" data-a="plan" data-v="${k}">${t('pn_do')}</button>` : A.techNeed(S, k) ? ic('chevron') : ''}</li>`).join('')}</ul>` : ''}` };
}

function causeRows(S, b, f) {
  if (b.far) return `<div class="why warn"><p>${t('c_route')}</p></div>`;
  if (b.susp) return `<div class="why warn"><p>${t('c_susp')}</p></div>`; if (b.paused) return `<div class="why"><p>${t('c_pause')}</p></div>`; if (!f) return '';
  const rows = f.causes.filter((c) => c.k !== 'demande'); const only = f.causes.find((c) => c.k === 'demande');
  if (!rows.filter((c) => c.k !== 'place').length && rows.length) return `<div class="why ${fullOf(S).includes(f.res) ? 'warn' : 'good'}"><p>${t(fullOf(S).includes(f.res) ? 'c_full' : 'c_even', { x: t(`r_${f.res}`).toLowerCase() })}</p></div>`;
  if (!rows.length) return `<div class="why good"><p>${only ? (f.x < 0.01 ? t('c_nodemand') : t('c_demande', { n: num(f.x * 100) })) : t('c_ok')}</p></div>`;
  if (b.trip) return '';
  return (rows.some((c) => c.k === 'coffre') ? rows.filter((c) => c.k === 'coffre') : rows).map((c) => { let text = t(c.k === 'coffre' ? 'c_coffre' : 'c_place'); let fix = { build: c.k === 'coffre' || RES[f.res]?.danger ? 'depot' : 'entrepot' };
    if (c.k === 'travail') { const k = Object.keys(f.jobs)[0]; const load = Math.max(c.v, f.want && f.cap ? f.want / f.cap : 1); text = t('c_travail', { n: num(Math.max(1, Math.ceil(f.jobs[k] * (load - c.v)))), x: t(`jobs_${k}`).toLowerCase() }); fix = k === 'o' ? { build: 'residence' } : { open: 'habitants' }; }
    if (c.k === 'usure') { text = t('c_usure', { n: num(c.v * 100) }); fix = serviceFix(S, 'entretien'); }
    if (SERVICES[c.k]) { text = t(`c_${c.k}`, { n: num(c.v * 100) }); fix = serviceFix(S, c.k); }
    if (c.k === 'fuel') { text = t('c_fuel', { x: t(`r_${c.res}`).toLowerCase() }); fix = bottleneck(S, c.res); } if (c.k === 'reprise') { text = t('c_reprise'); fix = null; } if (c.k === 'surplus') { text = t('c_surplus'); fix = null; }
    if (c.k === 'intrant') { text = t('c_intrant', { x: t(`r_${c.res}`).toLowerCase() }); fix = bottleneck(S, c.res); }
    return why(S, `c${c.k}`, text, fix); }).join('');
}
const fact = (label, value, sub = '') => `<div class="fact"><small>${label}</small><b>${value}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;

/** Ce que le bâtiment peut fournir au plus, avant et après l'amélioration. */
function maxGain(S, b, r) {
  const next = { ...b, lvl: b.lvl + 1 }; if (r) return t('f_out', { a: flowOf(E.capOf(S, b)), n: flowOf(E.capOf(S, next)) });
  const cell = E.def(b).cell; if (cell) return t('f_store', { a: num(storageOf(b).size), n: num(storageOf(next).size) }); const s = E.servOf(S, b); const k = E.def(b).store || E.def(b).safe; if (k) return t('f_store', { a: num(E.storeOf(b)), n: num(E.storeOf(next)) }); return s ? t('f_out', { a: num(s.q), n: num(E.servOf(S, next).q) }) : '';
}
/** Amélioration : ce qu'elle apporte, ce qu'elle demande, et le remède s'il manque quelque chose. */
function grow(S, b, ui, id, gain, word = 'upgrade') {
  const can = C.canUpgrade(S, b); if (can.error === 'max' || can.error === 'type') return { html: C.levelOf(b) >= MAX_LEVEL ? `<div class="lvl">${pips(b)}<small>${t('e_max')}</small></div>` : '', acts: [] };
  const mats = Object.entries(C.upgradeMats(b)); const next = C.levelOf(b) + 1; const look = [3, 6, 10].find((n) => n >= next); const pick = choices(b.type, 3); const p = ui.upg;
  let html = `<div class="lvl">${pips(b)}<small>${gain || (p ? t('f_net', { a: signed(S.flow.net), b: signed(p.after) }) : '')}</small></div>`;
  if (pick && look) html += `<p class="hintt">${t(look === 10 ? 'lv_ten' : 'lv_next', { n: look })}</p>`;
  if (mats.length) html += `<p class="meta mats"><span>${t('needs_mats')}</span>${mats.map(([r, q]) => `<button type="button" class="${S.stock[r] < q ? 'neg' : ''}" data-a="res" data-v="${r}">${ic(r)}${num(Math.min(q, Math.floor(S.stock[r])))} / ${q}</button>`).join('')}</p>`;
  const miss = mats.filter(([r, q]) => S.stock[r] < q); const held = miss.length && miss.every(([r, q]) => (S.aside?.[r] || 0) >= q); const acts = [];
  if (can.error === 'recherche') html += `<p class="lack">${failText(can)}</p>`; if (held) html += `<p class="hintt">${t('aside_on', { x: miss.map(([r]) => t(`r_${r}`).toLowerCase()).join(', ') })}. ${t('aside_ok')}.</p>`;
  if (can.error === 'recherche') acts.push(btn('tech', t('research'), { v: can.tech, cls: 'main', icon: 'research' })); else if (miss.length && !held) acts.push(btn('aside', t('aside'), { v: id, cls: 'main', icon: 'stock' }));
  acts.push(btn('upgrade', `${t(word)} · ${num(C.upgradePrice(b))}`, { v: id, cls: can.error ? 'soft' : 'main', icon: 'up', off: !!can.error })); const all = C.canUpgradeAll(S, b.type); if (all.plan) acts.push(btn('upall', `${t('lv_all', { n: all.plan.list.length })} · ${num(all.plan.cost)}`, { v: b.type, cls: 'soft', icon: 'up', off: !!all.error })); return { html, acts };
}
const pips = (b) => `<span class="pips l${lookOf(C.levelOf(b))}" aria-hidden="true">${Array.from({ length: MAX_LEVEL }, (_, i) => `<i class="${i < C.levelOf(b) ? 'on' : ''}"></i>`).join('')}</span>`;

/** Force et portée d'une pollution : « Pollution forte, 6 cases ». */
export const smokeText = (type, p) => t(E.smokeOf(type) === 1 ? 'pl_soft1' : `pl_${E.dirtOf(p)}`, { n: E.smokeOf(type) });
/** Ce que le bâtiment fait à l'air autour de lui : sa zone est en couleur sur la carte tant que la fiche est ouverte. */
function airRow(S, b) {
  const p = BUILDINGS[b.type].poll; if (!p) return ''; if (!E.running(b)) return p > 0 ? `<p class="hintt">${t('pl_off')}</p>` : ''; const n = touched(S, b); const how = p > 0 ? `${smokeText(b.type, E.pollOf(S, b))}. ` : '';
  if (p > 0 && n) return why(S, 'smoke', how + t(n > 1 ? 'pl_bad' : 'pl_bad1', { n: num(n) }), { text: 'h_smoke' }); return `<p class="hintt">${how}${t(p > 0 ? 'pl_ok' : n > 1 ? 'pl_park' : n ? 'pl_park1' : 'pl_park0', { n: num(n) })}</p>`;
}
export function buildingPanel(S, id, ui) {
  const b = C.find(S, id); if (!b) return null; const d = E.def(b); const f = S.flow.b.get(id); const F = S.flow; let h = ''; const acts = [];
  if (b.trip) h += `<div class="why warn big"><p>${t('c_trip')}</p></div><div class="acts">${btn('repair', `${t('repair')} · ${num(REPAIR.cost)}`, { v: id, cls: 'main', icon: 'entretien', off: !!C.canPay(S, REPAIR.cost, REPAIR.mats).error })}</div><p class="meta">${Object.entries(REPAIR.mats).map(([r, q]) => `<span class="${S.stock[r] < q ? 'neg' : ''}">${ic(r)}${q}</span>`).join('')}</p>`;
  if (b.hurt) h += `<div class="why warn"><p>${t('c_hurt', { x: fmtTime(Math.max(60, b.hurt - S.time)) })}</p></div><div class="acts">${btn('natheal', t('jp_heal'), { cls: 'main', icon: 'entretien' })}</div>`; if (b.firm) h += `<p class="lockt good">${ic('check')}${t('firm_ok')}</p>`;
  if (b.old) h += `<div class="box spec new"><b>${t('old_t')}</b><p>${t('c_old', { n: num(Math.ceil((b.free || 0) / 60)) })}</p>${Object.entries(OLD_FUELS).map(([k, r]) => `<div class="way"><b>${ic(r)}${t(k)}</b><p>${t('old_have', { a: num(Math.floor(S.stock[r])), b: flowOf(F.r[r].made) })}</p>${btn('fuel', t('sp_go'), { v: id, w: k, cls: 'main small', icon: 'check' })}</div>`).join('')}</div>`;
  if (b.far) { h += causeRows(S, b, f); if (b.plots) h += sheet(S, b); acts.push(btn('roads', t('road_go'), { v: id, cls: 'main', icon: 'route' })); }
  else if (d.homes) h += housePanel(S, b); else if (d.shop) h += shopPanel(S, b); else if (d.expo || d.item) h += sheet(S, b);
  else {
    h += sheet(S, b) + Land.groveBox(S, b) + Land.haulBox(S, b);
    const jobs = f?.jobs || E.jobsOf(S, b); const k = Object.keys(jobs)[0]; const r = Object.keys(d.out || {})[0]; const cost = f ? f.cost : 0;
    if (d.monument) h += A.extras(S, b, ui);
    if (r) { const want = Math.min(RES[r].part ? F.r[r].want : F.r[r].ask, 9999); const all = F.r[r].made; const ok = all >= want * 0.98 || want < 0.05; h += `<div class="duo"><div><small>${t('h_made')}</small><b>${ic(r)}${flowOf(all)}</b></div><div class="${ok ? 'good' : 'bad'}"><small>${t('demand')}</small><b>${ic(ok ? 'check' : 'alert')}${flowOf(want)}</b></div></div>`; if (!RES[r].part) h += `<div class="facts">${fact(t('this_one'), flowOf(f?.rate || 0))}${fact(t('h_stock'), `${num(Math.floor(S.stock[r]))} / ${num(E.capFor(S, r))}`)}${soilOf(b.type) ? fact(t(SOIL[soilOf(b.type)] || 'so_mine'), `${num(E.richOf(S, b) * 100)} %`) : ''}</div>`; }
    else if (d.cell) { const c = storageOf(b); const all = F.power; h += `<div class="facts">${fact(t('b_held'), num(all.size ? (all.held * c.size) / all.size : 0))}${fact(t('b_full'), num(c.size))}${fact(t('b_rate'), num(c.rate))}</div>`; }
    else if (d.serv?.courant) { const s = E.servOf(S, b); h += `<div class="facts two">${fact(t('b_now'), num(f?.rate || 0))}${fact(t('b_max'), num(s.q))}</div>${fuelText(S, b) ? `<p class="hintt">${fuelText(S, b)}</p>` : ''}`; }
    else if (d.service || d.serv || d.pr || d.store || d.safe) { h += '<div class="facts">'; if (d.service) h += fact(t('serves'), num(f?.rate || 0), t('pop').toLowerCase()); else if (d.serv) { const o = E.servOf(S, b); const v = F.serv[o.k]; h += `${fact(t('v_gives'), num(f?.rate || 0))}<div class="fact ${v.need > v.cap + 0.05 ? 'warn' : ''}"><small>${t('v_town')}</small><b>${v.need > v.cap + 0.05 ? t('sv_lack', { n: num(Math.ceil(v.need - v.cap)) }) : t('sv_left', { n: num(v.cap - v.need) })}</b></div>`; } else if (d.pr) h += fact(t('research'), signed(f?.rate || 0), t('permin')); else h += fact(t('store_add'), `+${num(E.storeOf(b))}`) + fact(t('store_all'), num(d.safe ? E.safeCap(S) : E.storeCap(S))); h += '</div>'; }
    if (d.team) h += crewBox(S, b); if (d.civil && needHint(S, b.type)) h += `<p class="hintt">${needHint(S, b.type)}</p>`; h += causeRows(S, b, f) + airRow(S, b);
    if (r && !d.partner && S.tax.e > TAX.base) h += why(S, 'taxe', t('c_taxe', { n: num((1 - E.taxDrag(S)) * 100) }), { text: 'h_taxe' });
    h += specBox(S, b, ui); const g = grow(S, b, ui, id, maxGain(S, b, r)); if (g.html) h += `<div class="box up">${g.html}${g.acts.length ? `<div class="acts">${g.acts.join('')}</div>` : ''}</div>`;
    if (!d.monument) {
      const lines = []; if (k) lines.push([t(`jobs_${k}`), `${num(f?.staff[k] || 0)} / ${num(Math.max(1, jobs[k]))}`]); for (const [x] of Object.entries(d.in || {})) lines.push([t('h_eats', { x: t(`r_${x}`).toLowerCase() }), flowOf((d.in[x] / Object.values(d.out)[0]) * (f?.rate || 0))]); if (cost >= 0.5) lines.push([t('upkeep'), `−${num(cost)} ${t('permin')}`]); for (const x of Object.keys(d.use || {})) if (x !== 'entretien') lines.push([t(`v_${x}`), num(Math.ceil(E.useOf(S, b, x) * (f?.x || 0)))]); if (d.use?.entretien) lines.push([t('state'), `${num((b.hp ?? 1) * 100)} %`]);
      h += btn('more', t(ui.more ? 'less' : 'more'), { cls: 'soft', icon: ui.more ? 'up' : 'gear' }); if (ui.more) h += `<ul class="rows">${lines.map(([n, v]) => `<li><span>${n}</span><b>${v}</b></li>`).join('')}</ul>${d.poll ? `<p class="hintt">${d.poll > 0 ? t('poll_d', { n: E.smokeOf(b.type) }) : t('park_d', { n: num(Math.round(E.reachOf(b))) })}</p>` : ''}${A.extras(S, b, ui)}${r ? `<h3>${t('chain')}</h3><div class="chain">${chain(S, r)}</div>` : ''}`;
    }
    if (!d.monument) acts.push(E.running(b) ? btn('pause', t('pauseb'), { v: id, cls: 'soft', icon: 'pause' }) : btn('pause', t('resume'), { v: id, cls: 'main', icon: 'play' }));
  }
  h += terminalBox(S, b);
  if (b.type === 'musee' && !S.land) acts.unshift(btn('museum', t('mu_go'), { cls: 'main', icon: 'musee' }));
  if (!d.fixed) acts.push(...(d.homes ? [] : [btn('move', t('move'), { v: id, cls: 'soft', icon: 'move' })]), btn('demolish', ui.sure === `d${id}` ? t('demolish2', { n: num(C.scrapOf(b)) }) : t('demolish'), { v: id, cls: 'danger', icon: 'trash' }));
  return { title: b.type === 'residence' && b.size > 4 ? t(`home${b.size}`) : t(b.type), icon: iconOf(b), sub: d.fixed || b.type === 'residence' ? (b.type === 'residence' ? '' : S.land ? landName(S) : 'Cadarache') : d.poll < 0 || d.monument || d.expo || d.item ? '' : t('level10', { n: C.levelOf(b) }), body: `${h}<div class="acts">${acts.join('')}</div>` };
}

/** Chaîne illustrée d'une ressource, du gisement à l'usage, avec l'écart de chaque maillon. */
function chain(S, r, depth = 0) {
  const maker = makerOf(S, r); const n = RES[r].part && !S.land ? Number(!!S.partners[BUILDINGS[maker].partner]) : S.buildings.filter((b) => b.type === maker).length; const g = gainOf(S, r);
  const up = Object.keys(BUILDINGS[maker].in || {}).map((i) => chain(S, i, depth + 1)).join('');
  return `${up}<button type="button" class="link ${n ? '' : 'miss'}" data-a="res" data-v="${r}">${ic(r)}<b>${t(`r_${r}`)}</b><small class="${n ? g.cls : ''}">${n ? g.text : `0 ${t(maker).toLowerCase()}`}</small></button>${depth ? `<em>${ic('chevron')}</em>` : ''}`;
}

export function resourcePanel(S, r) {
  const f = S.flow.r[r]; const maker = makerOf(S, r); const part = RES[r].part && !S.land; const land = BUILDINGS[maker].partner;
  const users = [...S.buildings.concat(E.partnersOf(S)).reduce((m, b) => { const q = E.def(b).in?.[r]; const x = S.flow.b.get(b.id); if (q && x) { const u = (q / Object.values(E.def(b).out)[0]) * x.rate; m.set(b.type, (m.get(b.type) || 0) + u); } return m; }, new Map())].map(([k, q]) => [BUILDINGS[k].partner ? t(BUILDINGS[k].partner) : t(k), q]).concat(Object.entries(f.use).map(([k, q]) => [t(`u_${k}`), q])).filter(([, q]) => q > 0.05);
  return { title: t(`r_${r}`), icon: r, body: `<div class="facts">${fact(t('h_stock'), RES[r].part ? num(S.stock[r]) : `${num(Math.floor(S.stock[r]))} / ${num(E.capFor(S, r))}`)}${fact(t('h_made'), flowOf(f.made))}${fact(t('demand'), `<span class="${f.made < f.ask * 0.98 ? 'neg' : 'pos'}">${flowOf(Math.min(RES[r].part ? f.want : f.ask, 9999))}</span>`)}</div>
    ${part ? '' : `<p class="hintt">${t(RES[r].danger ? 'q_danger' : 'q_d', { x: t(`q_${Math.min(3, RES[r].rank)}`), n: num(QUALITY[RES[r].rank] * 100) })}</p>`}
    ${S.land ? '' : baptiste(S, r)}${sharesBox(S, r)}<h3>${t('chain')}</h3><div class="chain">${chain(S, r)}</div><h3>${t('usedby')}</h3>${users.length ? `<ul class="rows">${users.map(([k, q]) => `<li><span>${k}</span><b>${flowOf(q)}</b></li>`).join('')}</ul>` : `<p class="hintt">${t('nothing')}</p>`}
    ${part ? `<div class="acts">${btn('pays', t('page_pays'), { v: land, cls: 'main', icon: land })}</div>` : RES[r].danger ? '' : `${S.aside?.[r] ? `<div class="why"><p>${t('aside_on', { x: num(S.aside[r]) })}</p>${btn('unaside', t('cancel'), { v: r, cls: 'soft small' })}</div>` : ''}${S.land ? '' : `<div class="box"><b>${t('counter')}</b>${counter(S, r)}</div>`}
    ${E.tradeOpen(S) ? `<div class="acts">${btn('sell', `${t('sell', { n: 10 })} · +${num(E.priceOf(S, r) * Math.min(10, Math.max(1, Math.floor(S.stock[r]))))}`, { v: r, cls: 'soft', off: S.stock[r] < 1 })}${btn('buy', `${t('buy', { n: 10 })} · −${num(E.buyPrice(S, r) * 10)}`, { v: r, cls: 'soft', off: S.credits < E.buyPrice(S, r) })}</div>` : ''}`}` };
}

export const PAGES = {
  bilan: (S) => moneyPage(S), habitants: (S) => moodBox(S) + Gap.folkBox(S) + peoplePage(S), conseil: (S, ui) => councilPage(S, ui), jeux: (S) => gamesPage(S), commerce: (S, ui) => tradePage(S, ui), contrats: (S, ui) => dealsPage(S, ui),
  stocks(S) {
    const cap = E.storeCap(S);
    return `${S.land ? '' : Land.haulPage(S)}<div class="storage"><span>${t('storage', { b: num(cap) })}</span></div>${E.storeCap(S) > BASE_STORE * (S.land ? 3 : 1) ? '' : `<p class="hintt">${t('store_no')}</p>`}<table class="grid"><thead><tr><th>${t('h_res')}</th><th>${t('h_stock')}</th><th>${t('h_gain')}</th></tr></thead><tbody>${knownRes(S).map((r) => { const g = gainOf(S, r); return `<tr data-a="res" data-v="${r}" tabindex="0"><td>${ic(r)}<b>${t(`r_${r}`)}</b></td><td>${num(Math.floor(S.stock[r]))}${RES[r].part ? '' : ` / ${num(E.capFor(S, r))}${bar(S.stock[r] / Math.max(1, E.capFor(S, r)), S.stock[r] >= E.capFor(S, r) - 0.5 ? 'warn' : '')}`}</td><td class="${g.cls}">${g.text}</td></tr>`; }).join('')}</tbody></table>`;
  },
  equipe: (S) => chiefsBox(S) + A.crewPage(S), transports: (S) => linesPage(S), voisins: (S, ui) => mayorsPage(S, ui), courant: (S) => powerPage(S), batiments: (S, ui) => listPage(S, ui),
  defis(S) {
    const list = C.challenges(S).sort((a, b) => b.ready - a.ready || (a.at >= a.all) - (b.at >= b.all)); const M = missions(S); const rank = (m) => (m.ready ? 0 : 1); const end = M.filter((m) => m.done);
    return `<p class="hintt">${t('defis_d')}</p>${eventCard(S)}${civicBox(S)}${M.filter((m) => !m.done).sort((a, b) => rank(a) - rank(b)).map((m) => `<div class="order chal ${m.ready ? 'ready' : ''}">${ic(m.icon)}<div><b>${t(m.k === 'carte' && openMap(S) ? 'mi_carte2' : `mi_${m.k}`)}</b>${m.n > 1 ? bar(m.v / m.n) : ''}<small>${m.n > 1 ? `${num(Math.floor(m.v))} / ${num(m.n)} · ` : ''}${ic('credits')}${num(m.pay[0])}${m.pay[1] ? ` ${ic('pr')}${m.pay[1]}` : ''}</small></div>${m.ready ? btn('mission', t('claim'), { v: m.k, cls: 'main' }) : ''}</div>`).join('')}${end.length ? `<p class="hintt">${t('mi_done', { n: end.length })} : ${end.map((m) => t(`mi_${m.k}`)).join(', ')}</p>` : ''}<h3>${t('mi_long')}</h3>${list.map((c) => `<div class="order chal ${c.ready ? 'ready' : ''}">${ic(c.at >= c.all ? 'check' : 'trophy')}<div><b>${t(c.k === 'zones' && openMap(S) ? 'c_zones2' : `c_${c.k}`)}</b>${c.goal == null ? `<small>${t('c_done')}</small>` : `${bar(c.v / c.goal)}<small>${num(Math.min(Math.floor(c.v), c.goal))} / ${num(c.goal)} · ${ic('credits')}${num(c.pay[0])} ${ic('pr')}${c.pay[1]}</small>`}</div>${c.ready ? btn('claim', t('claim'), { v: c.k, cls: 'main' }) : `<em>${c.at} / ${c.all}</em>`}</div>`).join('')}`;
  },
  services(S) {
    const F = S.flow; const tight = S.relief > 0 && S.relief < 1e6;
    return `${tight ? `<div class="why warn"><p>${t('relief', { n: num(Math.ceil(S.relief / 60)) })}</p></div>` : ''}<p class="hintt">${t('serv_d')}</p>${SERVICE_KEYS.filter((k) => k !== 'courant').map((k) => {
      const v = F.serv[k]; const lack = v.need - v.cap; const makers = S.buildings.filter((b) => E.def(b).serv?.[k]); const f = serviceFix(S, k);
      const users = [...S.buildings.reduce((m, b) => { const x = F.b.get(b.id); if (x && E.def(b).use?.[k]) m.set(b.type, (m.get(b.type) || 0) + E.useOf(S, b, k) * x.x); return m; }, new Map())].map(([b, q]) => [t(b), q]).concat([[t('m_homes'), v.home]]).filter(([, q]) => q > 0.05).sort((a, b) => b[1] - a[1]).slice(0, 4);
      return `<div class="box serv ${lack > 0.05 ? 'short' : ''}"><div class="sline">${ic(k)}<b>${t(`v_${k}`)}</b><em>${num(v.need)} / ${num(v.cap)}</em></div>${bar(v.need / Math.max(1, v.cap), lack > 0.05 ? 'warn' : '')}<p>${lack > 0.05 ? t(`v_${k}_lack`, { n: num(Math.ceil(lack)) }) : t('v_left', { n: num(-lack) })}</p><small>${t('usedby')} : ${users.map(([n, q]) => `${n} ${num(q)}`).join(', ')}</small>${lack > 0.05 ? why(S, `s${k}`, t(`y_${k}`), f) : ''}${makers.length ? `<div class="acts">${btn('select', `${t('x_open')} : ${t(makers[makers.length - 1].type)}`, { v: makers[makers.length - 1].id, cls: 'soft' })}</div>` : ''}</div>`; }).join('')}`;
  },
};
export const EVENT_ICON = { canicule: 'canicule', froid: 'froid', fete: 'fete', visite: 'visite', mistral: 'mistral', marche: 'marche_haut', route: 'convoi' };
/** Évènement annoncé ou en cours : son nom, son délai, ce qu'il demande. */
export function eventText(S) { const e = S.event; if (!e) return null; const on = S.time >= e.at; const n = Math.max(1, Math.ceil(((on ? e.end : e.at) - S.time) / 60)); return { on, need: EVENTS[e.id].need, icon: EVENT_ICON[e.id], title: t(on ? 'ev_now' : 'ev_soon', { x: t(`ev_${e.id}`), n }), text: t(`ev_${e.id}_d`, { x: e.res ? t(`r_${e.res}`).toLowerCase() : '' }) }; }
const eventCard = (S) => { const e = eventText(S); return e ? `<div class="box evt">${ic(e.icon)}<div><b>${e.title}</b><p>${e.text}</p></div></div>` : ''; };
/** Gestion : quatre groupes, cinq pages au plus dans chacun. Une page n'apparaît que lorsqu'elle sert. */
const GROUPS = { ville: ['home', 'bilan', 'habitants', 'courant', 'services'], usines: ['usine', 'batiments', 'stocks', 'equipe'], echanges: ['credits', 'commerce', 'contrats', 'transports'], vie: ['trophy', 'defis', 'conseil', 'voisins', 'jeux'] };
const pageOpen = (S, k) => (S.land ? !['equipe', 'defis', 'commerce', 'contrats', 'transports', 'conseil', 'voisins', 'jeux'].includes(k) : ({ contrats: S.stage >= 2, jeux: S.stage >= 2, transports: linesOpen(S), voisins: mayorsOn(S), conseil: lawsOpen(S) }[k] ?? true));
const pagesOf = (S, g) => GROUPS[g].slice(1).filter((k) => pageOpen(S, k)); const groupOf = (k) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(k));
/** Page à montrer en touchant un groupe : la dernière vue, sinon la première. */
export const pageIn = (S, g, last = {}) => { const l = pagesOf(S, g); return l.includes(last[g]) ? last[g] : l[0]; };
export const managePanel = (S, ui) => {
  const page = groupOf(ui.page) && pageOpen(S, ui.page) ? ui.page : 'bilan'; const g = groupOf(page); (ui.last ??= {})[g] = page; const l = pagesOf(S, g);
  const dot = (k) => k === 'vie' && (C.challenges(S).some((c) => c.ready) || missions(S).some((m) => m.ready)); const all = Object.keys(GROUPS).filter((k) => pagesOf(S, k).length);
  return { tall: ['conseil', 'jeux', 'voisins'].includes(page), title: t('manage'), groups: all.map((k) => [k, GROUPS[k][0], k === g, dot(k)]), tabs: l.length > 1 ? l.map((k) => ['page', k, t(k === 'courant' ? 'page_courant' : k)]) : null, tab: page, body: PAGES[page](S, ui) };
};

// --- Paramètres --------------------------------------------------------------------------------------------------
const seg = (a, list, cur) => `<div class="seg">${list.map(([v, n]) => `<button type="button" data-a="${a}" data-v="${v}" aria-pressed="${cur === v}">${n}</button>`).join('')}</div>`;
const slider = (k, v, label) => `<label class="range"><span><b>${label}</b><output>${v ? `${v} %` : t('off')}</output></span><input type="range" data-p="${k}" min="0" max="100" step="10" value="${v}" style="--v:${v}%"></label>`;
const SETS = {
  reglages(S, ui) {
    const p = ui.prefs; const q = ui.quality; const u = ui.update;
    return `<h3>${t('sound')}</h3>${slider('mus', p.mus, t('music'))}${slider('sfx', p.sfx, t('sfx'))}${ui.can.vib ? sw('pref', p.vib, t('vib'), '', 'vib') : ''}
      <h3>${t('lands_t')}</h3>${sw('pref', p.still, t('still'), t(p.still ? 'still_on' : 'still_off'), 'still')}<h3>${t('image')}</h3>${seg('quality', ['auto', 'belle', 'fluide'].map((k) => [k, t(`q_${k}`)]), p.quality)}<p class="hintt">${t(`q_${p.quality}_d`)}</p><b>${t('night_t')}</b>${seg('night', ['normale', 'claire', 'jour'].map((k) => [k, t(`night_${k}`)]), p.night)}<p class="hintt">${t('night_d')}</p>${sw('pref', p.saver, t('saver'), t('saver_d'), 'saver')}${sw('pref', p.calm, t('calm'), t('calm_d'), 'calm')}${sw('pref', p.decor, t('decor'), t('decor_d'), 'decor')}${sw('pref', p.scenes, t('scenes'), t('scenes_d'), 'scenes')}
      <h3>${t('screen')}</h3>${ui.can.full ? sw('full', ui.full, t('full')) : ''}${ui.can.awake ? sw('pref', p.awake, t('awake'), '', 'awake') : ''}${ui.can.install ? btn('install', t('install'), { cls: 'soft wide' }) : ''}
      <h3>${t('language')}</h3>${seg('lang', [['fr', 'Français'], ['en', 'English']], getLang())}
      <h3>${t('version')}</h3><div class="box"><b>${t('version_n', { x: VERSION })}</b><p>${t(`up_${u.state}`, { x: u.found })}</p>${ui.can.update ? btn('update', t(u.state === 'run' ? 'up_run' : 'up_go'), { cls: u.state === 'new' ? 'main' : 'soft', icon: 'refresh', off: u.state === 'run' }) : ''}<small>${t('up_safe')}</small></div>
      ${desk() ? keyList() : ''}${btn('resetprefs', t('resetprefs'), { cls: 'soft wide' })}<p class="hintt">${t('diag')} : ${t('diag_d', { f: num(q.fps), c: num(q.calls || 0), q: num(q.steps[q.i], 2) })}</p>`;
  },
  sauvegarde(S, ui) {
    return `${googleBox(ui)}<div class="box"><b>${t('save')}</b><p>${ui.saveText || t('saved_never')}</p><small>${t('save_auto')}</small><div class="acts">${btn('savenow', t('savenow'), { cls: 'main', icon: 'check' })}${btn('export', t('export'), { cls: 'soft' })}${btn('import', t('import'), { cls: 'soft' })}</div>${ui.importing ? `<textarea id="paste" rows="3" placeholder="${t('import_d')}" aria-label="${t('import_d')}"></textarea><div class="acts">${btn('import-go', t('import'), { cls: 'main' })}</div>` : ''}</div>${ON_DEV && S.slot === 'campagne' ? `<div class="box"><b>${t('of_t')}</b><p>${t('of_d')}</p>${btn('official', t(ui.sure === 'official' ? 'of_go2' : 'of_go'), { cls: 'soft' })}</div>` : ''}
      ${ui.hasPrev ? `<div class="box"><b>${t('restore')}</b><p>${t('restore_d')}</p>${btn('restore', t(ui.sure === 'restore' ? 'restore2' : 'restore'), { cls: 'soft' })}</div>` : ''}${ui.hasOrigin ? `<div class="box"><b>${t('origin_t')}</b><p>${t('origin_d')}</p>${btn('origin', t(ui.sure === 'origin' ? 'origin_go2' : 'origin_go'), { cls: 'soft' })}</div>` : ''}${ui.hasFret ? `<div class="box"><b>${t('cf_prev')}</b><p>${t('cf_prev_d')}</p>${btn('origin', t(ui.sure === 'originfret' ? 'origin_go2' : 'origin_go'), { v: 'fret', cls: 'soft' })}</div>` : ''}`;
  },
  guide: () => guidePage(),
  test: (S, ui) => A.testPage(S, ui),
  partie(S, ui) {
    const main = S.slot === 'campagne';
    return `${main ? '' : btn('campaign', t('back_campaign'), { cls: 'main wide', icon: 'back' })}<h3>${t('places')}</h3><div class="trials">${ui.places.map((p) => `<button type="button" class="card row" data-a="myplace" data-v="${p.n}" aria-pressed="${p.on}"><span class="ct"><b>${t('place_n', { n: p.n })}${p.on ? ` · ${t('place_on')}` : ''}</b><small>${p.sum ? sumText(p.sum) : t('place_no')}</small></span>${ic(p.on ? 'check' : 'chevron')}</button>`).join('')}</div><label class="tname"><b>${t('town')}</b><input type="text" maxlength="24" data-name value="${String(S.name || 'Cadarache').replace(/[&<>"]/g, '')}"></label><h3>${t('mode')}</h3>${seg('mode', Object.keys(MODES).map((m) => [m, t(m)]), S.mode)}<p class="hintt">${t(`mode_d_${S.mode}`)}</p>
      <h3>${t('trials')}</h3><p class="hintt">${t('trials_d')}</p><div class="trials">${Object.keys(TRIALS).map((k) => `<button type="button" class="card row" data-a="trial" data-v="${k}"><span class="ct"><b>${t(`t_${k}`)}</b><small>${t(`t_${k}_d`)}</small></span>${ic('chevron')}</button>`).join('')}</div>
      <h3>${t('libre')}</h3><p class="hintt">${t('libre_d')}</p>${btn('libre', t('libre'), { cls: 'soft wide', icon: 'build' })}
      ${main ? `<h3>${t('newgame')}</h3>${btn('newgame', t(ui.sure === 'new' ? 'newgame2' : 'newgame'), { cls: 'danger wide' })}` : ''}`;
  },
  credits() {
    const link = (u, n) => `<a href="https://${u}" target="_blank" rel="noopener noreferrer">${n}</a>`; const row = (k, v) => `<li><span>${t(k)}</span><b>${v}</b></li>`;
    return `<div class="who"><h2>Guardians of the Core</h2><p>${t('version_n', { x: VERSION })}</p></div><ul class="rows credits">${row('cr_idea', 'Kypsoza')}${row('cr_code', t('cr_code_v'))}${row('cr_music', t('cr_music_v'))}</ul>
      <h3>${t('cr_art')}</h3><ul class="rows credits"><li><span>${link('kenney.nl', 'Kenney')}<small>${t('cr_kenney')}</small></span><b>CC0</b></li><li><span>${link('kaylousberg.com', 'KayKit, Kay Lousberg')}<small>${t('cr_kaykit')}</small></span><b>CC0</b></li></ul>
      <h3>${t('cr_tech')}</h3><ul class="rows credits"><li><span>${link('threejs.org', 'Three.js 0.170')}<small>${t('cr_three')}</small></span><b>MIT</b></li><li><span>${link('github.com/googlefonts/nunito', 'Nunito')}<small>${t('cr_font')}</small></span><b>OFL 1.1</b></li></ul>
      <div class="box"><b>${t('cr_iter')}</b><p>${t('cr_iter_d')}</p></div><div class="box"><b>${t('cr_priv')}</b><p>${t('cr_priv_d')}</p></div><p class="hintt">${t('cr_thanks')}</p>`;
  },
};
export const settingsPanel = (S, ui) => ({ title: t('settings'), icon: 'gear', tabs: Object.keys(SETS).map((k) => ['set', k, t(`set_${k}`)]), tab: ui.set, body: SETS[ui.set](S, ui) });

/** Chaîne d'un matériau, bâtiment par bâtiment : coché si le joueur l'a, rouge sinon. */
export const chainTiles = (S, chain) => `<div class="nts">${chain.map((l) => `<span class="nt ${l.state === 'ok' ? 'ok' : l.state === 'later' ? 'wait' : 'no'}">${ic(l.land || iconOf({ type: l.type, act: 1, lvl: 1 }))}<b>${t(l.land || l.type)}${l.n > 1 ? ` ×${l.n}` : ''}${l.state === 'ok' ? '' : l.state === 'no' ? '' : ` (${t(`pr_${l.state}`)})`}</b>${ic(l.state === 'ok' ? 'check' : 'close')}</span>`).join('')}</div>`;
/** Un matériau attendu : livré, temps restant, et la chaîne qu'il demande. Toucher la ligne ouvre sa fiche. */
export const matRow = (S, r, q, got, info = null) => { const done = q - got <= 0.01; const rate = S.flow.r[r].use.chantier || 0; const chain = done ? [] : chainOf(S, r).map((l) => ({ ...l, ...linkState(S, l.type) })); return `<li class="${done ? 'ok' : ''}"><button type="button" data-a="res" data-v="${r}">${ic(r)}<span><b>${t(`r_${r}`)}</b>${bar(got / q)}<small>${t('delivered', { a: num(Math.floor(got + 1e-6)), b: num(q) })}${done ? '' : ` · ${info ? etaText(S, info) : rate > 0.004 ? etaOf(q - got, rate) : `<i class="neg">${t('pr_none')}</i>`}`}</small>${info && !done ? matFacts(info) : ''}</span>${ic(done ? 'check' : 'chevron')}</button>${chain.length ? chainTiles(S, chain) : ''}</li>`; };
/** Prérequis comptés : habitants et services. */
const reqRow = (icon, label, c) => `<li class="${c.ok ? 'ok' : 'no'}">${ic(icon)}<span>${label}</span><b>${t('pr_have', { a: num(c.have), b: num(c.need) })}</b>${ic(c.ok ? 'check' : 'close')}</li>`;
export const reqLists = (S, p) => `${p.jobs.length ? `<h3>${t('pr_jobs')}</h3><ul class="conds card2">${p.jobs.map((c) => reqRow(c.k, t(`jobs_${c.k}`), c)).join('')}</ul>` : ''}${p.serv.length ? `<h3>${t('pr_serv')}</h3><ul class="conds card2">${p.serv.map((c) => reqRow(c.k, t(`v_${c.k}`), c)).join('')}</ul>` : ''}`;
/** Avant l'ouverture : acheter le terrain, puis quatre travaux, l'un après l'autre. */
/** Le chantier coupé de la route ne reçoit rien : on le dit avant tout le reste. */
const far = (S) => (S.siteFar ? `<div class="why warn"><p>${t('si_road')}</p>${btn('roads', t('road_go'), { cls: 'main small', icon: 'route' })}</div>` : '');
function prepPage(S, ui) {
  const p = PREP[S.prep]; const can = C.canPrep(S); const list = `<h3>${t('pp_plan')}</h3><ol class="steps">${PREP.map((x, i) => `<li class="${i < S.prep ? 'done' : i === S.prep ? 'now' : ''}">${i < S.prep ? ic('check') : `<i>${i + 1}</i>`}<span>${t(`pp_${x.id}`)}</span></li>`).join('')}</ol>`;
  const head = `<small>${t('pp_n', { n: S.prep + 1, m: PREP.length })}</small><h2>${t(`pp_${p.id}`)}</h2>`; const need = Object.entries(p.need);
  if (S.paid) { const q = prereqs(S, p); return `<div class="stage">${head}${far(S)}<div class="hold">${bar(q.part)}<b>${num(Math.floor(q.part * 100))} %</b></div><h3>${t('pr_mats')}</h3><ul class="need">${q.mats.map((m) => matRow(S, m.r, m.q, m.got)).join('')}</ul>${reqLists(S, q)}${sw('feed', S.feedSite, t('feed'), t('feed_d'))}${list}</div>`; }
  const rows = [p.pop ? reqRow('pop', t('pop'), { ok: S.flow.pop >= p.pop, have: S.flow.pop, need: p.pop }) : '', reqRow('credits', t('credits'), { ok: S.credits >= p.cost, have: Math.floor(S.credits), need: p.cost })].join('');
  return `<div class="stage">${head}<p>${t(`ppd_${p.id}`)}</p><h3>${t('pp_cond')}</h3><ul class="conds card2">${rows}</ul>${need.length ? `<h3>${t('pp_mats')}</h3><p class="meta">${need.map(([r, q]) => `<span>${ic(r)}${num(q)} ${t(`r_${r}`).toLowerCase()}</span>`).join('')}</p>` : ''}${siteFreeToMove(S) ? `<div class="why"><p>${t('si_can')}</p>${btn('siteplace', t('si_move'), { cls: 'soft small', icon: 'move' })}</div>` : ''}<div class="acts">${btn('prep', ui.sure === 'prep' ? t('si_lock2') : `${t(S.prep ? 'pp_go' : 'pp_buy')} · ${num(p.cost)}`, { cls: 'main wide', icon: 'check', off: !!can.error })}</div>${list}</div>`;
}
function stagePage(S, ui) {
  if (S.prep != null) return prepPage(S, ui);
  if (S.stage >= STAGES.length) return A.projectsPage(S); const st = E.stageOf(S); const p = prereqs(S, st);
  const cond = p.cond.map((c) => `<li class="${c.ok ? 'ok' : 'no'}">${ic(c.k)}<span>${c.k === 's' ? t('jobs_s') : t(c.ok ? `st_${c.k}_ok` : `st_${c.k}`)}</span>${c.need ? `<b>${t('pr_have', { a: num(c.have), b: num(c.need) })}</b>` : ''}${ic(c.ok ? 'check' : 'close')}</li>`).join('');
  const seg = horizonSeg(ui); if (ui.horizon === 'next') return `${seg}<div class="stage">${nextBox(S)}</div>`; if (ui.horizon === 'city') return `${seg}<div class="stage">${cityBox(S)}</div>`;
  return `${seg}<div class="stage"><small>${t('stage_n', { n: S.stage + 1 })}</small><h2>${t(`s_${st.id}`)}</h2><div class="hold">${bar(p.part)}<b>${num(Math.floor(p.part * 100))} %</b></div>${placeOpen(S, 'iter') ? btn('goplace', t('it_go'), { v: 'iter', cls: 'soft small', icon: 'eye' }) : ''}${far(S)}${nowBox(S)}${Gap.wayBox(S)}<h3>${t('pr_mats')}</h3><ul class="need">${p.mats.map((m) => matRow(S, m.r, m.q, m.got, matInfo(S, m.r, m.q))).join('')}</ul>${p.mats.every((m) => m.ok) ? '' : `<p class="hintt">${t('pr_key')}</p>`}${cond ? `<h3>${t('pr_cond')}</h3><ul class="conds card2">${cond}</ul>` : ''}${reqLists(S, p)}${tips(S)}<p class="fore">${t('reward', { a: num(st.credits), b: st.pr })}</p>${sw('feed', S.feedSite, t('feed'), t('feed_d'))}<p class="fun"><b>${t('fact')}</b>${t(`sf_${st.id}`)}</p></div>`;
}
const landDone = (S, id) => LANDS[id].lines.every((r) => E.awaited(S, r) - S.stock[r] <= 0.01);
/** Carte d'un pays partenaire : ce qu'il fabrique, ce qu'il reçoit, qui le dirige. */
function landCard(S, id, ui) {
  const play = ui.panel?.k === 'world'; // sur la carte du monde, jouer le pays passe avant le reste
  const L = LANDS[id]; const st = C.landState(S, id); const P = S.partners[id]; const goods = L.lines.map((r) => `<span>${ic(r)}${t(`r_${r}`)}</span>`).join(''); const head = (sub, list = '') => `<div class="lhead">${ic(id)}<div><b>${t(id)}</b><small>${sub}</small></div></div>${list}`;
  if (st === 'plus_tard') return `<div class="box land off">${head(t('pays_locked', { n: L.from }), `<p class="meta">${goods}</p>`)}</div>`;
  const ins = [...new Set(L.lines.flatMap((r) => Object.keys(BUILDINGS[`p_${r}`].in)))]; const sends = `<p class="meta"><span>${t('land_send')}</span>${ins.map((r) => `<button type="button" class="${S.stock[r] < 1 && S.flow.r[r].made < 0.1 ? 'neg' : ''}" data-a="res" data-v="${r}">${ic(r)}${t(`r_${r}`)}</button>`).join('')}</p>`;
  if (st === 'pret') return `<div class="box land ${ui.hint === id ? 'hint' : ''}">${head(t('land_makes'), `<p class="meta">${goods}</p>`)}${sends}<div class="acts">${btn('signland', `${t('sign')} · ${num(L.fee)}`, { v: id, cls: 'main', icon: 'check', off: S.credits < L.fee })}</div></div>`;
  if (P.fret) return fretCard(S, id, ui, head);
  if (P.mode === 'dir' && landDone(S, id)) return `<div class="box land ${ui.hint === id ? 'hint' : ''}">${head(t('land_done'), `<p class="meta">${goods}</p>`)}${A.missionLine(S, id)}${play ? `<div class="acts">${btn('take', t('play_land'), { v: id, cls: 'soft', icon: 'play' })}</div>` : ''}</div>`;
  const rows = L.lines.map((r) => { const f = P.mode === 'self' ? null : S.flow.b.get(`p_${r}`); const rate = P.mode === 'self' ? S.lands[id].flow?.r[r].made || 0 : f?.rate || 0; const c = f?.causes.find((x) => x.k === 'intrant'); const left = E.awaited(S, r) - S.stock[r]; return `<li><span>${ic(r)}${t(`r_${r}`)}</span><b>${flowOf(rate)}</b><small class="${c ? 'neg' : ''}">${left <= 0.01 ? t('c_done') : c ? t('land_missing', { x: t(`r_${c.res}`).toLowerCase() }) : rate < 0.004 ? t('land_idle') : P.mode === 'self' || f.x > 0.98 ? '' : ''}</small></li>`; }).join('');
  if (P.mode === 'self') return `<div class="box land self ${ui.hint === id ? 'hint' : ''}">${head(t('self'))}<ul class="lines">${rows}</ul>${sends}${A.missionLine(S, id)}${convertBox(S, id, ui)}<div class="acts">${btn('visit', t(play ? 'play_land' : 'visit'), { v: id, cls: 'main', icon: play ? 'play' : 'chevron' })}${btn('leave', t('leave_land'), { v: id, cls: 'soft' })}</div></div>`;
  const can = C.canRaiseDirector(S, id); const mats = can.error === 'max' ? [] : Object.entries(C.directorMats(S, id));
  return `<div class="box land ${ui.hint === id ? 'hint' : ''}">${head(P.off ? t('dir_off') : t('dir', { n: P.lvl }))}<ul class="lines">${rows}</ul>${sends}${mats.length ? `<p class="meta mats"><span>${t('needs_mats')}</span>${mats.map(([r, q]) => `<button type="button" class="${S.stock[r] < q ? 'neg' : ''}" data-a="res" data-v="${r}">${ic(r)}${num(Math.min(q, Math.floor(S.stock[r])))} / ${q}</button>`).join('')}</p>` : ''}<div class="acts">${play ? btn('take', t('play_land'), { v: id, cls: 'main', icon: 'play' }) : ''}${can.error === 'max' ? '' : btn('raise', `${t('dir_up')} · ${num(C.directorPrice(S, id))}`, { v: id, cls: can.error || play ? 'soft' : 'main', icon: 'up', off: !!can.error })}${play ? '' : btn('take', t('take_over'), { v: id, cls: 'soft' })}${btn('rest', t(P.off ? 'wake' : 'rest'), { v: id, cls: P.off ? 'main' : 'soft', icon: P.off ? 'play' : 'pause' })}</div>${convertBox(S, id, ui)}</div>`;
}
/** Vue du chantier depuis un territoire : ses pièces, ses particularités, et le retour au directeur. */
function dockPage(S, ui) {
  const L = LANDS[S.land]; const R = S.root;
  return `<div class="stage"><ul class="need">${L.lines.map((r) => { const u = `u_${r}`; const has = S.buildings.some((b) => b.type === u); const f = S.flow.r[r]; const left = Math.max(0, E.awaited(R, r) - R.stock[r]); const all = STAGES.reduce((n, x) => n + (x.need[r] || 0), 0); return `<li>${ic(r)}<div><b>${t(`r_${r}`)}</b>${bar(1 - left / all)}<small>${t('delivered', { a: num(Math.floor(all - left + 1e-6)), b: num(all) })}${left > 0.01 ? ` · ${etaOf(left, f.made)}` : ''}</small></div>${has ? btn('select', t('x_open'), { v: S.buildings.find((b) => b.type === u).id, cls: 'soft small' }) : ''}</li>${has || left <= 0.01 ? '' : `<li class="plain">${chainTiles(S, chainOf(S, r).map((l) => ({ ...l, ...linkState(S, l.type) })))}</li>`}`; }).join('')}</ul></div><h3>${t('land_trait')}</h3><p>${t(`tr_${S.land}`)}</p><p class="hintt">${t('land_share')}</p><div class="acts">${btn('visit', t('land_back'), { v: '', cls: 'main', icon: 'back' })}${btn('leave', t(ui.sure === 'leave' ? 'leave_ok' : 'leave_land'), { v: S.land, cls: 'soft' })}</div>`;
}
export function sitePanel(S, ui) {
  if (S.land) return { title: landName(S), icon: nationsOpen(S.root) ? flagOf(S.land) : S.land, body: nationPage(S) || dockPage(S, ui) }; const page = ui.site;
  const plan = () => `<ol class="steps">${STAGES.map((s, i) => `<li class="${i < S.stage ? 'done' : i === S.stage ? 'now' : ''}">${i < S.stage ? ic('check') : `<i>${i + 1}</i>`}<span>${t(`s_${s.id}`)}</span></li>`).join('')}</ol>`;
  const order = (k) => { const s = C.landState(S, k); return s === 'pret' ? 0 : s === 'plus_tard' ? 3 : landDone(S, k) && S.partners[k].mode === 'dir' ? 4 : LANDS[k].lines.some((r) => E.stageLeft(S, r) > 0) ? 1 : 2; }; // d'abord ceux qui comptent maintenant
  const lands = () => `<div class="acts">${btn('world', t('world_t'), { cls: 'soft', icon: 'monde' })}</div><p class="hintt">${t(S.stage < LANDS.inde.from ? 'pays_none' : 'pays_d')}</p>${[...LAND_KEYS].sort((a, b) => order(a) - order(b)).map((k) => landCard(S, k, ui)).join('')}`;
  return { title: t('site'), tabs: (S.stage >= STAGES.length ? ['iter', 'etape', ...(grandsOpen(S) ? ['grands'] : []), ...(S.starts ? ['starts'] : []), 'plan'] : ['etape', 'pays', 'plan']).map((k) => ['spage', k, t(k === 'etape' && S.stage >= STAGES.length ? 'page_projets' : `page_${k}`)]), tab: page, body: page === 'grands' && grandsOpen(S) ? grandsPage(S) : page === 'iter' && S.stage >= STAGES.length ? iterPage(S, ui) : page === 'starts' && S.starts ? startsPage(S, ui.thumb) : page === 'pays' ? lands() : page === 'plan' ? plan() : stagePage(S, ui) };
}
// Carte du monde. Position des pastilles (centre, unités de la carte) : écartées des pays trop serrés, reliées par un trait.
export const PINS = { usa: [90, 165, 90, 165], allemagne: [285, 78, 397, 116], cadarache: [285, 236, 385, 143], russie: [600, 72, 600, 72], chine: [650, 212, 650, 212], japon: [748, 315, 765, 169], coree: [618, 350, 736, 167], inde: [478, 345, 593, 213] };
/** Chantiers lointains des grands programmes. */
const PROG_PINS = { espace: [235, 385], oceans: [120, 330], deserts: [395, 350] };
/** Carte du monde : on touche un territoire pour voir où il en est, puis on le joue. R : partie de Cadarache, here : territoire affiché. */
export function worldPanel(R, ui, here) {
  const open = nationsOpen(R) || !!R.nat?.done.length; const cur = ui.world ?? here; const id = cur || 'cadarache'; const state = (k) => (k === 'cadarache' ? 'self' : open ? { fini: 'self lit', cours: 'self', pret: 'new', ferme: 'off' }[nationState(R, k)] : { plus_tard: 'off', pret: 'new', signe: R.partners[k]?.mode }[C.landState(R, k)]);
  const shapes = Object.entries(SHAPES).map(([k, d]) => `<path class="${state(k)}${k === id ? ' on' : ''}" d="${d}" data-a="wpick" data-v="${k}"/>`).join('');
  const links = Object.entries(PINS).map(([k, [x, y, a, b]]) => (Math.hypot(x - a, y - b) > 60 ? `<path class="link" d="M${x} ${y}L${a} ${b}"/><circle cx="${a}" cy="${b}" r="6"/>` : '')).join('');
  const pins = Object.entries(PINS).map(([k, [x, y]]) => { const st = state(k); return `<button type="button" class="pin ${st}" style="left:${(x / VIEW[0]) * 100}%;top:${(y / VIEW[1]) * 100}%" data-a="wpick" data-v="${k}" aria-pressed="${k === id}" aria-label="${open && k !== 'cadarache' ? nameOf(k) : t(k)}"><i>${ic(k === 'cadarache' ? 'france' : open ? flagOf(k) : k)}${st === 'off' ? `<em>${ic('cadenas')}</em>` : st === 'new' ? `<em>${ic('plus')}</em>` : k === (here || 'cadarache') ? `<em class="me">${ic('play')}</em>` : ''}</i><small>${open && k !== 'cadarache' ? nameOf(k) : t(k)}</small></button>`; }).join('');
  const sites = Object.entries(PROG_PINS).filter(([k]) => WORK_KEYS.some((w) => WORKS[w].p === k && workOf(R, w))).map(([k, [x, y]]) => `<button type="button" class="pin self gpin" style="left:${(x / VIEW[0]) * 100}%;top:${(y / VIEW[1]) * 100}%" data-a="grand" data-v="p_${k}" aria-label="${t(`gp_${k}`)}"><i>${ic(k)}</i></button>`).join('');
  const home = () => { const st = R.prep != null ? PREP[R.prep] : stageAt(R); const pj = !st && PROJECTS[R.project]; const need = st ? Object.values(st.need).reduce((a, b) => a + b, 0) || 1 : 1; const got = st ? Object.entries(st.need).reduce((a, [r, q]) => a + Math.min(q, R.site[r] || 0), 0) : 1; return `<div class="box land self"><div class="lhead">${ic('france')}<div><b>${t('cadarache')}</b><small>${R.prep != null ? t(`pp_${st.id}`) : st ? `${R.stage + 1} / ${STAGES.length} · ${t(`s_${st.id}`)}` : pj ? t(`x_${pj.id}`) : t('won_t')}</small></div></div>${bar(got / need)}<p class="meta"><span>${ic('pop')}${num(R.flow.pop)}</span><span>${ic('credits')}${signed(R.flow.net)} ${t('permin')}</span></p><div class="acts">${btn('visit', t('play_home'), { v: '', cls: 'main', icon: 'play' })}</div></div>`; };
  const card = id === (here || 'cadarache') ? `<p class="here">${ic('check')}${t('world_here')}</p>` : '';
  const wf = { goods: ui.mapf || '', land: id === 'cadarache' ? '' : id };
  return { title: t('world_t'), icon: 'monde', body: `<div class="wmap"><svg viewBox="0 0 ${VIEW.join(' ')}" aria-hidden="true"><path class="rest" d="${REST}"/>${shapes}${links}${worldLines(R, PINS, wf)}${open ? gridLines(R) : ''}</svg>${worldConvoys(R, PINS, VIEW, wf)}${pins}${sites}</div><div class="wside">${card}${id === 'cadarache' ? home() : open ? nationCard(R, id) : landCard(R, id, ui)}${worldFret(R, ui, wf.land)}<p class="hintt">${t(ui.prefs?.still ? 'world_still' : 'world_d')}</p></div>` };
}
/** Une icône par vocation de zone. */
export const ROLE = { mines: 'pierre', champs: 'ble', plaine: 'home' };
export const LODE = { champ: 'ble', foret: 'bois' };
export function zonePanel(S, z) {
  if (!zoneOpen(S, z)) return null; const has = Object.entries(zoneContent(S.seed, z)).filter(([k, n]) => k !== 'eau' && k !== 'roc' && n >= 4).sort((a, b) => b[1] - a[1]); const cost = C.nextZonePrice(S);
  return { title: `${t('zone_t')} · ${t(`ro_${roleOf(S.seed, z)}`).toLowerCase()}`, icon: ROLE[roleOf(S.seed, z)], body: `<p>${t(`rd_${roleOf(S.seed, z)}`)}</p><h3>${t('zone_in')}</h3>${has.length ? `<div class="gains">${has.map(([k]) => `<span>${ic(LODE[k] || k)}${t(`z_${k}`)}</span>`).join('')}</div>` : ''}<p class="fore">${t('m_net')} : ${signed(S.flow.net)}</p>${S.credits < cost ? `<p class="lack">${t('e_credits', { n: num(Math.ceil(cost - S.credits)) })}</p>` : ''}<div class="acts">${btn('buyzone', cost ? `${t('zone_buy')} · ${num(cost)}` : t(S.zfree > 1 ? 'zone_take_n' : 'zone_take', { n: num(S.zfree) }), { v: z, cls: 'main', icon: 'check', off: S.credits < cost })}</div>` };
}
export { short };

export { shopsPanel, needHint };
