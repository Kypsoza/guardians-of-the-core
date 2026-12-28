// Conseiller : raconte la cause d'un manque, et donne un conseil écrit seulement si le joueur le demande.
// Rien ici n'ouvre un menu ni ne pose un bâtiment : c'est au joueur de décider.
import { BUILDINGS, JOBS, MODES, TAX, NEEDS, RES, SERVICES, WANTS } from '../core/data.js';
import { alerts, shortages, bottleneck } from '../core/goals.js';
import { growthBlock, jobless, kindOpen, helpFor, justShort } from '../core/town.js';
import * as E from '../core/economy.js';
import { lacking, wayTo } from '../core/remap.js';
import { t, num } from '../core/i18n.js';

export const LISTS = WANTS.map((l, i) => (i ? l : [...l, 'commerce']));
/** Le besoin `n` est-il couvert pour accueillir un habitant de plus ? */
export const ready = (S, n) => { const F = S.flow; const c = F.care[n]; if (c) return c.cap > c.need; if (SERVICES[n]) return F.serv[n].cap > F.serv[n].need; return S.stock[n] >= 4 || F.r[n].made > F.r[n].demand + 0.05; };
const low = (k) => t(k).toLowerCase(); const list = (l) => l.map((n) => low(`n_${n}`)).join(', ');
const pace = (n) => `${num(Math.max(1, Math.round(n)))} ${t('permin')}`;

/** Où trouver un bâtiment dans le menu Construire. */
export const shelf = (type) => { const d = BUILDINGS[type]; return d.out ? { product: Object.keys(d.out)[0] } : { cat: ['energie', 'services', 'transport', 'expos', 'objets'].includes(d.cat) ? d.cat : d.monument ? 'monuments' : 'ville' }; };
/** Conseil écrit, à partir du remède calculé par le jeu. */
export function hint(S, f) {
  if (!f) return ''; if (f.text) return t(f.text); if (f.roads) return t('h_roads'); if (f.quarter || f.build === 'residence') return t('h_quarter');
  if (f.build) { const s = shelf(f.build); const x = t(f.build); if (f.build !== 'parc' && S.buildings.some((b) => b.type === f.build)) return t('h_more', { x, p: t(s.product ? `r_${s.product}` : `cat_${s.cat}`) }); return s.product ? t('h_product', { x, p: t(`r_${s.product}`) }) : t('h_build', { x, p: t(`cat_${s.cat}`) }); }
  if (f.zone) return t('h_zone', { x: t(`z_${f.zone}`) }); if (f.idle) return t('h_idle', { x: t(S.buildings.find((b) => b.id === f.idle)?.type || 'x_open') });
  if (f.open === 'pays') return t('h_pays', { x: t(f.land) }); return t(`h_${f.open}`);
}

/** Pourquoi une ressource n'arrive pas en quantité suffisante. */
function whyRes(S, r) {
  const F = S.flow; const own = S.buildings.filter((b) => E.def(b).out?.[r]); if (RES[r].part) return '';
  const f = F.r[r]; const head = f.demand > f.made + 0.5 && f.demand < 5000 ? `${t('y_flow', { a: f.made < 0.5 ? num(0) : pace(f.made), b: pace(f.demand) })} ` : ''; if (!own.length) return head + t('y_none');
  const run = own.filter((b) => E.running(b)); if (!run.length) return head + t('y_stop', { x: t(own[0].type) });
  for (const b of run) {
    const c = F.b.get(b.id)?.causes.find((x) => x.k !== 'demande' && x.v < 0.95); if (!c) continue; const x = t(b.type);
    return head + (c.k === 'travail' ? t('y_staff', { x }) : c.k === 'intrant' ? t('y_in', { x, y: low(`r_${c.res}`) }) : SERVICES[c.k] ? t('y_serv', { x, y: low(`v_${c.k}`) }) : c.k === 'usure' ? t('y_wear', { x }) : t('y_stock'));
  }
  return head + t('y_full');
}
/** Les logements d'un type ne peuvent plus grandir : pourquoi, et quoi faire. Vide si ce n'est pas eux qui bloquent. */
export function fullText(S, x) {
  if (!x || x.ok || x.why !== 'place' || !x.full || !x.kind) return ''; const n = { x: low(`jobs_${JOBS[x.kind - 1]}`) };
  if (x.full === 'matiere') return t('full_matiere', { ...n, y: low(`r_${x.res}`) }); return t(S.buildings.some((b) => b.type === 'residence' && (b.to || b.lvl) === x.kind) ? `full_${x.full}` : 'full_none', n);
}
/** Remède : la matière qui manque pour agrandir, sinon un quartier de plus. */
export const roomFix = (S, x) => (x.far ? { roads: true } : x.full === 'matiere' ? bottleneck(S, x.res) : x.kind > 1 ? { open: 'habitants' } : { quarter: true });
/** Pourquoi il manque des habitants de ce métier. */
function whyJob(S, k) {
  const i = JOBS.indexOf(k); const full = kindOpen(S, i + 1) && S.flow && fullText(S, helpFor(S, i + 1)); if (full) return full;
  if (k === 'o') { const g = growthBlock(S); return t(g?.ok || !g ? 'grow_ok' : g.kind > 1 ? 'h_quarter' : `grow_${g.why}`); }
  const head = t('y_evolve', { b: low(`jobs_${k}`), x: list(LISTS[i]) }); if (!kindOpen(S, i + 1)) return `${head} ${t('y_nobody', { a: low(`jobs_${JOBS[i - 1]}`) })}`;
  const miss = new Set([...LISTS.slice(0, i).flat().filter((n) => S.sat[n] < NEEDS.ok), ...LISTS[i].filter((n) => !ready(S, n))]); return `${head} ${miss.size ? t('y_lacks', { x: list([...miss]) }) : ''}`.trim();
}
const WORDS = new Set(['route', 'commerce', 'sante', 'savoirs', 'eau', 'courant', 'dechets', 'entretien', 'air', 'solde', 'veille', 'stock', 'coffre', 'reacteur']);
/** Ces travailleurs arrivent déjà : une maison se bâtit ou s'agrandit pour eux, le joueur n'a rien à faire. */
function comes(S, k) { const i = JOBS.indexOf(k) + 1; if (S.tax.o >= TAX.stop || !kindOpen(S, i)) return false; const x = helpFor(S, i); return x.ok || justShort(S, x); }
/** Tous les problèmes du moment, chacun avec son icône, son titre, sa cause et le remède gardé pour le conseil. */
export function signals(S) {
  const empty = !S.flow?.popMax; const A = alerts(S).filter((a) => !(empty && (a.id === 'solde' || a.id.startsWith('jobs_'))) && !(a.id.startsWith('jobs_') && comes(S, a.id.slice(5)))).map((a) => {
    const n = { n: num(a.n), m: num(a.min || 0), x: a.res ? low(`r_${a.res}`) : '' }; const title = t(a.soon ? `a_${a.id}_soon` : `a_${a.id}`, n) + (SERVICES[a.id] && S.relief > 0 && a.min ? ` ${t('relief_s', { n: num(a.min) })}` : '');
    const job = a.id.startsWith('jobs_') ? a.id.slice(5) : ''; const why = job ? whyJob(S, job) : a.id === 'commerce' && !S.buildings.some((b) => b.type === 'marche') ? t('y_commerce0') : a.id === 'stock' ? t('y_full_l', { x: a.list.slice(0, 4).map((r) => low(`r_${r}`)).join(', ') }) : a.id === 'fuel' ? `${t('y_fuel')} ${whyRes(S, a.res)}` : a.id === 'choix_centrale' ? t('y_choix_centrale', n) : WORDS.has(a.id) ? t(`y_${a.id}`) : RES[a.id] ? whyRes(S, a.id) : '';
    let fix = a.id === 'reacteur' || a.id === 'choix_centrale' ? { text: `h_${a.id}` } : a.fix; if (job === 'o') { const g = growthBlock(S); if (g && !g.ok) fix = g.far ? { roads: true } : g.why === 'place' ? { quarter: true } : g.why === 'impots' ? { text: 'h_impots' } : g.why === 'emploi' ? { text: 'h_emploi' } : cure(S, g.why); }
    if (job && kindOpen(S, JOBS.indexOf(job) + 1)) { const x = helpFor(S, JOBS.indexOf(job) + 1); if (x.full) fix = roomFix(S, x); }
    return { id: a.id, icon: a.id === 'fuel' ? a.res : ICONS[a.id] || (job || a.id), big: a.big, soon: a.soon, title, why, fix, at: a.at || a.id === 'air' ? a.at || sick(S) : fix?.roads || fix?.idle || 0 };
  });
  // Terrain vide : c'est le premier problème à comprendre. Une fois le quartier dessiné, les maisons arrivent en quelques secondes.
  const g = empty && growthBlock(S); if (g && !g.ok) A.push({ id: 'vide', icon: 'pop', big: true, title: t('a_vide'), why: t(S.lots.length ? 'y_vide2' : 'y_vide'), fix: g.why === 'impots' ? { text: 'h_impots' } : g.far ? { roads: true } : { text: 'h_vide' }, at: 0 });
  if (S.camp > 0 && S.camp < 420 && S.flow.r.repas.cap < S.flow.pop * 0.09) A.push({ id: 'camp', icon: 'repas', soon: true, title: t('a_camp', { n: num(Math.ceil(S.camp / 60)) }), why: t('y_camp'), fix: bottleneck(S, 'repas'), at: 0 });
  const need = lacking(S); if (need.length) A.push({ id: 'convois', icon: need[0], big: S.lend.left < 600, title: t('a_convois', { n: num(Math.ceil(S.lend.left / 60)) }), why: t('y_convois', { x: need.map((r) => low(`r_${r}`)).join(', ') }), fix: wayTo(S, need[0]), at: 0 });
  if (S.grace) A.push({ id: 'delai', icon: 'horloge', info: S.grace > 300, title: t('a_delai', { n: num(Math.ceil(S.grace / 60)) }), why: t('y_delai'), fix: null, at: 0 });
  const idle = jobless(S); const wait = Math.ceil((MODES[S.mode].wait - (S.idle || 0)) / 60); if (idle || S.fled) A.push({ id: 'emploi', icon: 'o', big: !!S.fled, title: t('a_emploi', { n: num(Math.max(1, idle)) }), why: t(S.fled ? 'y_emploi_out' : 'y_emploi', { m: num(Math.max(1, wait)) }), fix: { text: 'h_emploi' }, at: 0 });
  const flee = JOBS.filter((k, i) => S.tax[k] > TAX.flee && S.flow.hab[i] > 0.5); if (flee.length) A.push({ id: 'impots', icon: 'credits', big: true, title: t('a_impots', { x: flee.map((k) => low(`jobs_${k}`)).join(', ') }), why: t('y_impots', { n: TAX.flee }), fix: { text: 'h_impots' }, at: 0 });
  if (S.tax.e > TAX.warn && S.flow.money.firms > 0.5) A.push({ id: 'taxe', icon: 'credits', title: t('a_taxe', { n: num((1 - E.taxDrag(S)) * 100) }), why: t('y_taxe'), fix: { text: 'h_taxe' }, at: 0 });
  for (const x of shortages(S)) if (!A.some((a) => a.id === x.res)) A.push({ id: x.id, icon: x.res, title: t('y_res', { x: low(`r_${x.res}`) }), why: `${t('y_wait', { x: t(x.type) })} ${whyRes(S, x.res)}`, fix: x.fix, at: x.at });
  return A.sort((a, b) => !!b.big - !!a.big);
}
const ICONS = { commerce: 'shop', solde: 'credits', veille: 'zzz', reacteur: 'atome', choix_centrale: 'courant' };
const sick = (S) => { const m = E.airOf(S); return S.buildings.filter((b) => b.type === 'residence').sort((a, b) => E.airAt(m, b) - E.airAt(m, a))[0]?.id || 0; };
/** Remède d'un besoin des habitants. */
export function cure(S, n) { if (n === 'impots') return { text: 'h_impots' }; const a = alerts(S).find((x) => x.id === n); if (a) return a.fix; if (RES[n]) return bottleneck(S, n); const type = { sante: 'clinique', savoirs: 'ecole', commerce: 'marche' }[n] || SERVICES[n]?.maker; return type ? { build: type } : null; }
/** Ce qui manque à une maison, pour l'icône posée au-dessus d'elle. */
export const homeLack = (S, b) => (b.type === 'residence' ? LISTS.slice(0, b.act || 1).flat().find((n) => S.sat[n] < NEEDS.ok) : null) || '';
export const needIcon = (n) => (n === 'commerce' ? 'shop' : n);
