// Mégaprojets d'après ITER (GDD R3, lot G) : quatre programmes, plusieurs chantiers à la fois, partage du surplus, puis une exploitation durable.
// Le projet unique d'autrefois (S.project) garde sa place : rien ici ne l'écrase. Aucun texte : ui/grand.js raconte.
// État, dans S.programs : works { id: { k, got, load, hold, st, opt, at } }, trips, moon, study, scrap, watts, links. Commandes dans S.allocations, réussites dans S.milestones.
import { LANDS, STAGES, RES } from './data.js';
import { NATION_KEYS } from './atlas.js';
import { siteFree } from './decom.js';
import { MODULES, moonAsks, moonTick, moonPerks, landMoon, newMoon, SITES4 } from './moon.js';

const EPS = 1e-9; const no = (error, data) => ({ error, ...data }); const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
export const PROGS = { espace: { flow: 45, trip: 90 }, oceans: { flow: 40, trip: 60 }, deserts: { flow: 35, trip: 120 }, energie: { flow: 35, trip: 90 } }; export const PROG_KEYS = Object.keys(PROGS);
export const GRAND = { depart: 60, wages: 60, plant: 100, link: 60, study: 600, studyPr: 200, studyCut: 0.85, extra: 1.5, crew: 0.1 };
const L = (id, need, more = {}) => ({ id, need, time: 0, mw: 0, ...more });
/** Un ouvrage : des lots livrés dans l'ordre, chacun avec un résultat visible. `time` : essais après livraison, avec `mw` de courant. `launch` : le joueur déclenche la fin.
 *  `opts` : décision prise au départ. `mats`, `flow`, `fast` : facteurs. `buys` : biens achetés à la ville une fois l'ouvrage en service, par minute. */
export const WORKS = {
  // De Cadarache à la Lune
  e_controle: { p: 'espace', light: true, lots: [L('salle', { electronique: 150, mobilier: 100 }), L('equipes', { ordis: 0, outils: 60 }, { time: 240 })], opts: { hall: { hall: true, mats: 1.4 }, centre: { build: 'centre_mission' } }, cr: 8000, pr: 150, perk: { savoir: 0.05 } },
  e_centre: { p: 'espace', after: ['e_controle'], lots: [L('terminal', { beton: 700, acier: 400 }), L('halle', { acier: 1000, poutre: 200 }), L('pas', { beton: 900, acier: 500 }, { time: 120 })], opts: { lourd: { gain: 'lourd' }, double: { gain: 'double' } }, cr: 20000, pr: 200 },
  e_fusee: { p: 'espace', after: ['e_centre'], launch: true, lots: [L('structures', { acier: 500, aluminium: 300 }), L('etage1', { alliage: 400, pieces: 120 }), L('etage2', { alliage: 200, pieces: 80 }), L('avionique', { electronique: 350 }), L('transport', { aluminium: 200, plastique: 150 }), L('satellite', { electronique: 150, silicium: 200 }), L('controles', { outils: 60 }, { time: 240, mw: 60 }), L('transfert', {}, { time: 90 })], cr: 30000, pr: 400, perk: { savoir: 0.05 } },
  e_relais: { p: 'espace', after: ['e_fusee'], site: true, lots: [L('robots', { electronique: 200, pieces: 100 }), L('relais', { silicium: 200, conducteur: 100 }), L('plateforme', { outils: 150 }, { time: 180 })], opts: { robots: { fast: 1.3 }, relais: { flow: 1.25 } }, cr: 20000, pr: 300 },
  e_base: { p: 'espace', after: ['e_relais'], launch: true, lots: [L('habitat', { aluminium: 500, plastique: 250 }), L('energie', { silicium: 300, conducteur: 120 }), L('provisions', { repas: 300, vetements: 100 }), L('secours', { medicaments: 0, repas: 200, pieces: 60 }, { time: 180, mw: 40 })], cr: 40000, pr: 500 },
  e_lanceur2: { p: 'espace', after: ['e_base'], lots: [L('lanceur', { alliage: 600, aluminium: 600, pieces: 200 }), L('equipage', { vetements: 150, electronique: 250 }, { time: 180, mw: 40 })], cr: 10000, pr: 200 },
  e_implant2: { p: 'espace', after: ['e_autonome'], site: true, second: true, lots: [L('robots', { electronique: 250, pieces: 150 }), L('habitat', { aluminium: 500, verre: 300 }, { time: 180 })], cr: 20000, pr: 300 },
  e_orbite: { p: 'espace', after: ['e_autonome'], lots: [L('poutrelles', { acier: 1200, aluminium: 600 }), L('lunaire', { lune: 120 }), L('bras', { electronique: 500, pieces: 250 }), L('station', { module: 20, conducteur: 200 }, { time: 300, mw: 80 })], cr: 60000, pr: 600, perk: { usines: 0.05 } },
  e_mars: { p: 'espace', after: ['e_orbite'], launch: true, lots: [L('vaisseau', { aluminium: 900, alliage: 500 }), L('sonde', { electronique: 500, silicium: 300 }, { time: 240, mw: 60 })], cr: 40000, pr: 600 },
  e_mars2: { p: 'espace', after: ['e_mars'], lots: [L('avantposte', { aluminium: 700, verre: 500 }), L('serres', { plastique: 500, conducteur: 200 }, { time: 300, mw: 60 })], cr: 40000, pr: 500 },
  e_mars3: { p: 'espace', after: ['e_mars2'], launch: true, lots: [L('colons', { repas: 600, vetements: 400, mobilier: 300 }), L('domes', { verre: 900, acier: 900 }, { time: 300, mw: 80 })], buys: { livres: 0.6, tenues: 0.4, soins: 0.5 }, cr: 60000, pr: 700 },
  e_mars4: { p: 'espace', after: ['e_mars3'], lots: [L('poles', { module: 30, electronique: 800 }), L('robots', { pieces: 400, outils: 500 }, { time: 300, mw: 80 })], buys: { appareils: 0.3, velos: 0.3, mobilier: 0.5 }, cr: 80000, pr: 900, perk: { usines: 0.08 } },
  e_station: { p: 'espace', after: ['e_orbite'], lots: [L('anneau', { aluminium: 1200, acier: 800 }), L('habitats', { mobilier: 400, verre: 500, plastique: 400 }, { time: 300, mw: 80 })], buys: { livres: 0.8, bouquets: 0.5, tenues: 0.5, ordis: 0.2 }, cr: 60000, pr: 600, perk: { foyers: 0.06 } },
  e_observatoire: { p: 'espace', after: ['e_orbite'], lots: [L('miroirs', { verre: 900, aluminium: 400 }), L('instruments', { electronique: 700, helium: 150 }, { time: 240, mw: 40 })], opts: { recherche: { gives: { savoir: 0.25 } }, prevision: { gives: { ventes: 0.12, courant: 0.05 } } }, cr: 40000, pr: 900 },
  e_ascenseur: { p: 'espace', after: ['e_orbite', 'n_orbite'], plants: 7, lots: [L('terminal', { beton: 2500, acier: 2000 }), L('cable', { lune: 300, plastique: 1200, alliage: 1000 }), L('cabines', { module: 40, electronique: 900 }, { time: 420, mw: 100 })], gain: 'ascenseur', cr: 150000, pr: 1500, perk: { ventes: 0.15 } },
  // La cité des océans
  o_chantier: { p: 'oceans', lots: [L('cales', { beton: 900, acier: 800 }), L('portiques', { poutre: 200, acier: 600 }), L('remorqueur', { acier: 500, pieces: 120 }, { time: 120 })], opts: { une: {}, deux: { mats: 1.6, gain: 'cale' } }, office: 'institut_ocean', cr: 20000, pr: 250 },
  o_archipel: { p: 'oceans', after: ['o_chantier'], lots: Array.from({ length: 6 }, (_, i) => L(`plate${i + 1}`, { acier: 350, beton: 250 }, i === 5 ? { time: 120 } : {})), decks: true, buys: { fromage: 0.5, pain: 0.8 }, cr: 40000, pr: 350, perk: { ventes: 0.05 } },
  o_ville: { p: 'oceans', after: ['o_archipel'], lots: [L('quartier1', { acier: 700, verre: 300, mobilier: 150 }), L('eau', { aluminium: 400, pieces: 120 }, { mw: 50, time: 120 }), L('quartier2', { plastique: 500, verre: 300, mobilier: 150 }), L('fermes', { outils: 200, plastique: 300 }, { time: 180, mw: 50 })], buys: { livres: 0.8, mobilier: 0.6, appareils: 0.25 }, cr: 60000, pr: 500, perk: { foyers: 0.06 } },
  o_abysses: { p: 'oceans', after: ['o_ville'], lots: [L('stations', { alliage: 700, verre: 400 }), L('ceinture', { conducteur: 300, electronique: 400 }), L('observatoire', { electronique: 350, helium: 80 }, { time: 300, mw: 60 })], buys: { ordis: 0.15, soins: 0.5 }, cr: 80000, pr: 900, perk: { savoir: 0.15, eau: 0.1 } },
  // La ceinture verte
  v_dessal: { p: 'deserts', lots: [L('prises', { beton: 600, aluminium: 250 }), L('membranes', { plastique: 500, pieces: 120 }), L('essais', { outils: 80 }, { time: 240, mw: 70 })], office: 'jardin_sols', cr: 20000, pr: 250, perk: { eau: 0.1 } },
  v_aqueduc: { p: 'deserts', after: ['v_dessal'], valleys: true, lots: Array.from({ length: 4 }, (_, i) => L(`vallee${i + 1}`, { beton: 500, acier: 250 })), opts: { court: {}, vallees: { more: 2 } }, buys: { velos: 0.2, tenues: 0.3 }, cr: 40000, pr: 350 },
  v_mer: { p: 'deserts', after: ['v_aqueduc'], lots: [L('digues', { pierre: 1500, beton: 900 }), L('rives', { bois: 600, terres: 0, fibres: 400 }), L('cultures', { outils: 250, verre: 400 }, { time: 240, mw: 60, skip: 'serres' })], water: true, cr: 60000, pr: 500 },
  v_metropoles: { p: 'deserts', after: ['v_mer'], lots: [L('pole1', { beton: 1200, verre: 500 }), L('pole2', { acier: 1200, mobilier: 400 }), L('pole3', { electronique: 500, aluminium: 600 }, { time: 300, mw: 80 })], buys: { mobilier: 1, livres: 0.8, appareils: 0.4, velos: 0.4 }, cr: 90000, pr: 800, perk: { ventes: 0.1, foyers: 0.05 } },
  // Le réseau mondial de la fusion
  n_lien1: { p: 'energie', plants: 3, pair: true, lots: [L('cables', { conducteur: 350, helium: 80 }), L('postes', { electronique: 200, acier: 400 }, { time: 180 })], cr: 25000, pr: 300 },
  n_lien2: { p: 'energie', plants: 3, after: ['n_lien1'], pair: true, lots: [L('cables', { conducteur: 350, helium: 80 }), L('postes', { electronique: 200, acier: 400 }, { time: 180 })], cr: 25000, pr: 300 },
  n_lien3: { p: 'energie', plants: 4, after: ['n_lien2'], pair: true, lots: [L('cables', { conducteur: 350, helium: 80 }), L('postes', { electronique: 200, acier: 400 }, { time: 180 })], cr: 25000, pr: 300 },
  n_anneau: { p: 'energie', plants: 7, after: ['n_lien1'], lots: [L('arc1', { conducteur: 500, acier: 600 }), L('arc2', { conducteur: 500, helium: 150 }), L('arc3', { conducteur: 500, electronique: 400 }), L('synchro', { outils: 200 }, { time: 300 })], ring: true, cr: 90000, pr: 900, perk: { courant: 0.1 } },
  n_orbite: { p: 'energie', after: ['n_lien1', 'e_orbite'], lots: [L('panneaux', { silicium: 900, aluminium: 700 }), L('emetteur', { conducteur: 400, electronique: 500 }), L('stations', { beton: 900, conducteur: 200 }, { time: 300, mw: 80 })], cr: 90000, pr: 900, perk: { courant: 0.15 } },
};
for (const w of Object.values(WORKS)) for (const l of w.lots) for (const r in l.need) if (!l.need[r]) delete l.need[r];
export const WORK_KEYS = Object.keys(WORKS); export const DECKS = ['port', 'energie', 'ferme', 'stock', 'port', 'energie']; export const DECK_KEYS = ['port', 'energie', 'ferme', 'stock']; export const WATER = ['villes', 'nature', 'cultures'];
/** Départ et arrivée des convois, par programme. */
const box = (S) => S.programs; const on = (S) => !S.land && !!S.programs?.works;
export const grandsOpen = (S) => !S.land && S.stage >= STAGES.length && S.slot !== undefined;
export const openGrands = (S) => { const P = (S.programs ||= {}); P.works ||= {}; P.trips ||= []; P.scrap ||= {}; P.watts ||= {}; P.links ||= []; return P; };
export const workOf = (S, id) => S.programs?.works?.[id] || null; export const isDone = (S, id) => (id === 'e_autonome' ? !!S.programs?.moon?.free : workOf(S, id)?.st === 'fini');
export const plantsOf = (S) => (S.nat?.done || []).filter((k) => NATION_KEYS.includes(k));
/** Ce qui manque avant de lancer : [] si tout est prêt. */
export function lacks(S, id) {
  const w = WORKS[id]; const l = []; if (!grandsOpen(S)) l.push({ k: 'plasma' }); if (!w.light && !siteFree(S) && !S.done.includes('releve')) l.push({ k: 'terrain' }); for (const a of w.after || []) if (!isDone(S, a)) l.push({ k: 'apres', id: a }); if (w.plants && plantsOf(S).length < w.plants) l.push({ k: 'centrales', n: w.plants, have: plantsOf(S).length }); if (w.office && !S.buildings.some((b) => b.type === w.office && !b.far)) l.push({ k: 'batir', type: w.office }); return l;
}
/** 'fini', 'pret' (attend ton signal), 'cours', 'libre' (peut commencer) ou 'ferme'. */
export const workState = (S, id) => { const x = workOf(S, id); return x ? x.st : lacks(S, id).length ? 'ferme' : 'libre'; };
export const optOpen = (S, id, k) => { const o = WORKS[id].opts?.[k]; return !!o && (!o.hall || S.done.includes('d_batiments') || siteFree(S) || !!S.sites?.hall) && (!o.build || S.buildings.some((b) => b.type === o.build && !b.far)); };
const optOf = (S, id, x = workOf(S, id)) => WORKS[id].opts?.[x?.opt] || {}; export const gainOn = (S, g) => WORK_KEYS.some((id) => isDone(S, id) && (WORKS[id].gain === g || optOf(S, id).gain === g));
/** Raccourcis entre programmes : une matière d'un lot remplacée par ce qu'un autre programme a appris. */
export const SHORT = { serres: (S) => !!S.programs?.moon?.has?.serre, recyclage: (S) => isDone(S, 'o_abysses') };
export const lotsOf = (S, id, x = workOf(S, id)) => { const w = WORKS[id]; const more = optOf(S, id, x).more || 0; return more ? [...w.lots, ...Array.from({ length: more }, (_, i) => ({ ...w.lots[0], id: `vallee${w.lots.length + i + 1}` }))] : w.lots; };
/** Matières d'un lot, avec le choix du départ, l'étude préalable et les raccourcis. */
export function needOf(S, id, k = workOf(S, id)?.k || 0, x = workOf(S, id)) {
  const l = lotsOf(S, id, x)[k]; if (!l) return {}; const o = optOf(S, id, x); let f = o.mats || 1; if ((x?.studied ?? S.programs?.studied?.includes(WORKS[id].p)) && !(WORKS[id].after || []).length) f *= GRAND.studyCut; if (l.skip && SHORT[l.skip](S)) f *= 0.5; return Object.fromEntries(Object.entries(l.need).map(([r, q]) => [r, Math.max(1, Math.round(q * f))]));
}
const away4 = (S, id, r) => S.programs.trips.reduce((n, t) => n + (t.w === id ? t.goods[r] || 0 : 0), 0);
/** Reste à charger pour le lot en cours. */
export const leftOf = (S, id, r) => { const x = workOf(S, id); return Math.max(0, (needOf(S, id)[r] || 0) - (x.got[r] || 0) - (x.load[r] || 0) - away4(S, id, r)); };
const perkOfAll = (S, k) => S.perk?.[k] || 0;
/** Pièces de pays partenaire que les programmes en cours attendent encore, étapes suivantes comprises : le site étranger reprend sa fabrication pour elles. */
export const owed = (S, r) => (on(S) ? activeWorks(S).filter((id) => orderOf(S, id) !== 'suspendu').reduce((n, id) => { const k = workOf(S, id).k; let q = leftOf(S, id, r); for (let i = k + 1; i < lotsOf(S, id).length; i += 1) q += needOf(S, id, i)[r] || 0; return n + q; }, 0) : 0);
/** Places par minute à l'entrée du site. */
export function flowOf(S, id) {
  const w = WORKS[id]; const x = workOf(S, id); let f = PROGS[w.p].flow * (optOf(S, id).flow || 1) * (1 + perkOfAll(S, 'grands')); if (w.p === 'espace') { if (gainOn(S, 'lourd')) f *= ['acier', 'aluminium', 'alliage', 'beton'].some((r) => needOf(S, id)[r]) ? 1.6 : 1; if (gainOn(S, 'double')) f *= 1.3; if (gainOn(S, 'ascenseur')) f *= 2; } if (w.p === 'oceans') { const n = decksOf(S).stock || 0; f *= 1 + 0.1 * n; if (gainOn(S, 'cale')) f *= 1.5; } return x && S.allocations?.[id] === 'suspendu' ? 0 : f;
}
export const decksOf = (S) => { const l = S.programs?.decks || DECKS; const n = workOf(S, 'o_archipel'); const k = !n ? 0 : n.st === 'fini' ? 6 : n.k; const o = {}; for (const d of l.slice(0, k)) o[d] = (o[d] || 0) + 1; return o; };
export const orderOf = (S, id) => S.allocations?.[id] || 'normal'; export const activeWorks = (S) => (on(S) ? WORK_KEYS.filter((id) => workOf(S, id)?.st === 'cours') : []);

/** Partage d'une quantité : les prioritaires d'abord, puis à parts égales. Une demande satisfaite libère aussitôt sa part. `list` : [{ id, q, first }]. */
export function shareOut(have, list) {
  const out = {}; let rest = have; for (const group of [list.filter((x) => x.first), list.filter((x) => !x.first)]) { let open = group.filter((x) => x.q > EPS); for (const x of group) out[x.id] = 0; while (open.length && rest > EPS) { const part = rest / open.length; const sated = open.filter((x) => x.q - out[x.id] <= part + EPS); if (!sated.length) { for (const x of open) out[x.id] += part; rest = 0; break; } for (const x of sated) { rest -= x.q - out[x.id]; out[x.id] = x.q; } open = open.filter((x) => !sated.includes(x)); } } return out;
}
/** Biens civils achetés par les ouvrages en service. */
export const buyers = (S) => (on(S) ? WORK_KEYS.filter((id) => WORKS[id].buys && isDone(S, id) && !S.programs.shut?.[id]) : []);
/** Demandes du pas : [{ id, r, rate, first }]. Une matière déjà en réserve de récupération ne sera pas demandée à la ville. */
export function grandAsks(S, m) {
  if (!on(S)) return []; const l = []; for (const id of activeWorks(S)) { const f = flowOf(S, id); if (!f) continue; const miss = Object.keys(needOf(S, id)).filter((r) => RES[r]).map((r) => [r, Math.max(0, leftOf(S, id, r) - (S.programs.scrap[r] || 0))]).filter(([, q]) => q > 1e-7); const all = miss.reduce((n, [, q]) => n + q, 0); for (const [r, q] of miss) l.push({ id, r, rate: Math.min(q / m, (f * q) / all), first: orderOf(S, id) === 'prioritaire' }); }
  for (const a of moonAsks(S, m)) l.push({ id: 'lune', first: true, ...a }); for (const id of buyers(S)) for (const [r, q] of Object.entries(WORKS[id].buys)) l.push({ id: `x:${id}`, r, rate: q }); return l;
}
export const grandCost = (S) => (on(S) ? activeWorks(S).filter((id) => orderOf(S, id) !== 'suspendu').length * GRAND.wages + (S.programs.moon?.on ? 80 * (isDone(S, 'e_lanceur2') ? 2 : 1) : 0) : 0);
/** Recettes par minute, d'après ce qui a vraiment été livré. */
export const grandEarn = (S, G) => { let n = 0; for (const [id, o] of Object.entries(G || {})) if (id.startsWith('x:')) for (const [r, q] of Object.entries(o)) n += q * RES[r].price * GRAND.extra; if (on(S)) { n += (decksOf(S).port || 0) * 120 + valleys(S) * 90 + (S.programs.water && isDone(S, 'v_mer') ? { villes: 300, nature: 100, cultures: 200 }[S.programs.water] : 0); } return n; };
export const valleys = (S) => { const x = workOf(S, 'v_aqueduc'); return !x ? 0 : x.st === 'fini' ? lotsOf(S, 'v_aqueduc').length : x.k; };
/** Avantages durables des ouvrages finis. */
export function grandPerks(S) {
  if (!on(S)) return []; const l = []; for (const id of WORK_KEYS) if (isDone(S, id)) { if (WORKS[id].perk) l.push(WORKS[id].perk); const o = optOf(S, id); if (o.gives) l.push(o.gives); } const D = decksOf(S); if (D.energie) l.push({ courant: 0.03 * D.energie }); if (D.ferme) l.push({ table: -0.03 * D.ferme }); if (isDone(S, 'v_mer')) l.push({ villes: { foyers: 0.05 }, nature: { joie: 5 }, cultures: { table: -0.1 } }[S.programs.water || 'nature']); if (isDone(S, 'n_anneau')) l.push({ pointe: { courant: 0.12 }, chantiers: { grands: 0.25 }, reserve: { conso: 0.1 } }[S.programs.ringUse || 'reserve']); l.push(...moonPerks(S)); return l;
}

// --- Courant : une centrale ne promet jamais deux fois la même puissance
export const lotNow = (S, id) => { const x = workOf(S, id); return x && x.st === 'cours' ? lotsOf(S, id)[x.k] : null; }; export const topWatts = (S, id) => Math.max(0, ...lotsOf(S, id).map((l) => l.mw));
export const promised = (S, land) => Object.entries(S.programs?.watts || {}).filter(([, o]) => o[land]).map(([id, o]) => ({ id, q: o[land] })); const linkedTo = (S, land) => (isDone(S, 'n_anneau') ? 9 : (S.programs?.links || []).filter((p) => p.includes(land)).length);
/** Puissance qu'une centrale peut encore promettre à ce chantier. Sans liaison, elle se réserve en entier. */
export function freeWatts(S, land, id = '') { if (!plantsOf(S).includes(land)) return 0; const l = promised(S, land).filter((x) => x.id !== id); if (!l.length) return GRAND.plant; const n = linkedTo(S, land); if (!n) return 0; const used = l.reduce((a, x) => a + x.q, 0); return Math.max(0, Math.min(GRAND.plant - used, n * GRAND.link - Math.max(0, used - Math.max(...l.map((x) => x.q))))); }
export const wattsOf = (S, id) => sum(S.programs?.watts?.[id]);
/** Réserve une centrale pour un chantier, ou la libère. */
export function promise(S, id, land) { const P = S.programs; if (!workOf(S, id) || workOf(S, id).st === 'fini') return no('type'); const mine = P.watts[id] || {}; if (mine[land]) { const o = { ...mine }; delete o[land]; if (sum(o)) P.watts[id] = o; else delete P.watts[id]; return { ok: true }; } const need = topWatts(S, id) - sum(mine); const q = Math.min(need, freeWatts(S, land, id)); if (!(q > 0)) return no(need > 0 ? 'watts' : 'type'); P.watts[id] = { ...mine, [land]: q }; return { ok: true, q }; }
/** Courant pris sur le réseau de la ville par les essais en cours, hors centrales promises. */
export const grandPower = (S) => (on(S) ? activeWorks(S).reduce((n, id) => { const l = lotNow(S, id); return n + (l?.mw && orderOf(S, id) !== 'suspendu' && fullLot(S, id) ? Math.max(0, l.mw - wattsOf(S, id)) : 0); }, 0) : 0);
export const fullLot = (S, id) => { const x = workOf(S, id); return Object.entries(needOf(S, id)).every(([r, q]) => (x.got[r] || 0) >= q - 1e-6); };
/** Ce qui retient un chantier : 'suspendu', 'courant', 'lune', 'transit', 'matiere', 'essais' ou ''. */
/** Le pays qui fabriquait cette pièce et dont le site est passé à une production civile. */
const awayLand = (S, r) => Object.keys(S.partners || {}).find((k) => S.partners[k].fret && S.partners[k].after && LANDS[k].lines.includes(r)) || '';
export function workBrake(S, id, F = S.flow) { const x = workOf(S, id); if (!x || x.st !== 'cours') return ''; if (orderOf(S, id) === 'suspendu') return { k: 'suspendu' }; if (fullLot(S, id)) return lotNow(S, id).mw > wattsOf(S, id) && (F?.power?.short || 0) > 0.05 ? { k: 'courant' } : { k: 'essais' }; const l = Object.keys(needOf(S, id)); if (l.includes('lune') && leftOf(S, id, 'lune') > 0.01 && l.length === 1) return { k: 'lune' }; const dry = l.filter((r) => RES[r] && leftOf(S, id, r) > 0.01 && (F?.grand?.[id]?.[r] || 0) < 0.05); const turned = dry.find((r) => awayLand(S, r)); if (turned) return { k: 'reconverti', r: turned, land: awayLand(S, turned) }; if (dry.length) return { k: 'matiere', r: dry[0], list: dry }; return l.every((r) => leftOf(S, id, r) <= 0.01) ? { k: 'transit' } : { k: 'flux' }; }

// --- Le temps qui passe
const finish = (S, id, ev) => {
  const x = workOf(S, id); const w = WORKS[id]; if (x.st === 'fini' || S.milestones[`g_${id}`]) return; x.st = 'fini'; x.end = S.time; x.load = {}; S.milestones = { ...S.milestones, [`g_${id}`]: S.time }; delete S.programs.watts[id]; delete S.allocations[id]; S.credits += w.cr; S.pr += w.pr; if (w.pair && x.pair) S.programs.links = [...S.programs.links, x.pair]; if (w.ring) S.programs.ringUse ||= 'reserve'; if (w.water) S.programs.water ||= 'nature'; if (id === 'e_relais') S.programs.moon = newMoon(x.site); if (id === 'e_implant2') landMoon(S, x.site); if (id === 'e_base') Object.assign(S.programs.moon, { on: true, next: S.time + 300 }); ev.push({ type: 'grand_fini', id, credits: w.cr, pr: w.pr });
};
export function grandTick(S, dt, got, ev, away) {
  if (!on(S)) return; const P = S.programs; const m = dt / 60; if (P.study && S.time >= P.study.end) { P.studied = [...new Set([...(P.studied || []), P.study.p])]; ev.push({ type: 'grand_etude', p: P.study.p }); P.study = null; }
  for (const t of P.trips.filter((y) => S.time >= y.end)) { const x = workOf(S, t.w); for (const [r, q] of Object.entries(t.goods)) x.got[r] = (x.got[r] || 0) + q; } P.trips = P.trips.filter((y) => S.time < y.end);
  for (const id of activeWorks(S)) {
    const x = workOf(S, id); for (const [r, q] of Object.entries(got?.[id] || {})) x.load[r] = (x.load[r] || 0) + q * m; if (orderOf(S, id) === 'suspendu') continue; const need = needOf(S, id);
    for (const r of Object.keys(need)) { const free = Math.min(leftOf(S, id, r), P.scrap[r] || 0, flowOf(S, id) * m); if (free > 0) { P.scrap[r] -= free; x.load[r] = (x.load[r] || 0) + free; } } if (need.lune && P.moon) { const q = Math.min(leftOf(S, id, 'lune'), P.moon.ore || 0); if (q > 0) { P.moon.ore -= q; x.got.lune = (x.got.lune || 0) + q; } }
    const load = sum(x.load); const last = Object.keys(need).every((r) => leftOf(S, id, r) < 1e-6); if (load > 1e-9 && (last || S.time >= (x.next || 0))) { x.next = S.time + GRAND.depart; P.trips = [...P.trips, { id: (P.tid = (P.tid || 0) + 1), w: id, goods: x.load, at: S.time, end: S.time + PROGS[WORKS[id].p].trip }]; x.load = {}; }
    if (!fullLot(S, id)) continue; const l = lotNow(S, id); const speed = (optOf(S, id).fast || 1) * (1 + (S.perk?.grands || 0)) * (id === 'o_ville' && l.id.startsWith('quartier') ? 1 / (1 + 0.15 * (decksOf(S).stock || 0)) : 1); if (x.hold < l.time) { if (l.mw > wattsOf(S, id) && (S.flow?.power?.short || 0) > 0.05) { if (!x.late && !away) { x.late = true; ev.push({ type: 'grand_report', id }); } continue; } x.hold += dt * speed; if (x.hold < l.time) continue; }
    x.k += 1; x.got = {}; x.hold = 0; delete x.late; const end = x.k >= lotsOf(S, id).length; if (!end) { ev.push({ type: 'grand_lot', id, k: x.k - 1, lot: l.id }); continue; } if (WORKS[id].launch) { x.st = 'pret'; ev.push({ type: 'grand_pret', id }); } else finish(S, id, ev);
  }
  moonTick(S, dt, got?.lune, ev, away);
}

// --- Actions du joueur
export function startWork(S, id, { opt = '', site = '', pair = null } = {}) {
  const w = WORKS[id]; if (!w || workOf(S, id) || lacks(S, id).length) return no('type'); if (w.opts && !optOpen(S, id, opt)) return no(w.opts[opt]?.build ? 'grand_batir' : 'choix', { type: w.opts[opt]?.build }); if (w.site && (!SITES4[site] || (w.second && S.programs?.moon?.sites.includes(site)))) return no('choix'); if (w.pair) { const ok = plantsOf(S); if (!pair || pair[0] === pair[1] || !pair.every((k) => ok.includes(k)) || (S.programs?.links || []).some((p) => p.includes(pair[0]) && p.includes(pair[1]))) return no('choix'); }
  const P = openGrands(S); P.works[id] = { k: 0, got: {}, load: {}, hold: 0, st: 'cours', at: S.time, ...(w.opts ? { opt } : {}), ...(w.site ? { site } : {}), ...(w.pair ? { pair: [...pair].sort() } : {}), ...(P.studied?.includes(w.p) ? { studied: true } : {}) }; return { ok: true };
}
export function setOrder(S, id, k) { if (!workOf(S, id) || !['prioritaire', 'normal', 'suspendu'].includes(k)) return no('type'); S.allocations = { ...S.allocations }; if (k === 'normal') delete S.allocations[id]; else S.allocations[id] = k; return { ok: true }; }
/** Le joueur donne le signal : le décollage attend toujours son retour. */
export function launch(S, id) { const x = workOf(S, id); if (x?.st !== 'pret') return no('type'); const ev = []; finish(S, id, ev); return { ok: true, ev }; }
export function startStudy(S, p) { if (!grandsOpen(S) || !PROGS[p] || S.programs?.study || S.programs?.studied?.includes(p)) return no('type'); if (S.pr < GRAND.studyPr) return no('points', { lack: Math.ceil(GRAND.studyPr - S.pr) }); const P = openGrands(S); S.pr -= GRAND.studyPr; P.study = { p, at: S.time, end: S.time + GRAND.study }; return { ok: true }; }
/** Pendant le démontage : garder les métaux récupérés pour les futurs chantiers. */
export function keepScrap(S, yes) { openGrands(S).keep = !!yes; return { ok: true }; }
export const SCRAP = ['acier', 'aluminium', 'cuivre', 'conducteur', 'beton', 'pierre']; export const scrapOn = (S) => !!S.programs?.keep;
export function pickDecks(S, i, k) { if (!DECK_KEYS.includes(k)) return no('type'); const x = workOf(S, 'o_archipel'); if (x && (x.st === 'fini' || i < x.k)) return no('type'); const P = openGrands(S); P.decks = [...(P.decks || DECKS)]; P.decks[i] = k; return { ok: true }; }
export function pickUse(S, k, v) { const P = S.programs; if (k === 'water' && isDone(S, 'v_mer') && WATER.includes(v)) P.water = v; else if (k === 'ringUse' && isDone(S, 'n_anneau') && ['pointe', 'chantiers', 'reserve'].includes(v)) P.ringUse = v; else if (k === 'shut' && WORKS[v]?.buys) { P.shut = { ...P.shut, [v]: !P.shut?.[v] }; if (!P.shut[v]) delete P.shut[v]; } else if (k === 'optique' && isDone(S, 'e_observatoire') && WORKS.e_observatoire.opts[v]) P.works.e_observatoire.opt = v; else return no('type'); return { ok: true }; }

// --- Prévision : mêmes règles de partage, déroulées minute par minute à production constante
/** Fin du lot et de l'ouvrage pour chaque chantier, en secondes. `alloc` : et si on changeait les commandes ? */
export function ahead(S, alloc = S.allocations || {}, top = 900) {
  const ids = activeWorks(S).filter((id) => alloc[id] !== 'suspendu'); const T = { ...S, allocations: alloc }; const F = S.flow; const cur = Object.fromEntries(ids.map((id) => [id, { k: workOf(S, id).k, hold: workOf(S, id).hold, left: Object.fromEntries(Object.keys(needOf(S, id)).map((r) => [r, leftOf(S, id, r)])), trip: PROGS[WORKS[id].p].trip / 60, wait: 0, flow: flowOf(T, id), out: {} }])); const pool = {}; const net = {}; const seen = (r) => { if (pool[r] !== undefined) return; const f = F.r[r]; pool[r] = r === 'lune' ? S.programs.moon?.ore || 0 : (S.programs.scrap[r] || 0) + Math.max(0, S.stock[r] - Math.max(S.aside?.[r] || 0, S.reserve[r] || 0)); net[r] = r === 'lune' ? S.programs.moon?.rate || 0 : Math.max(0, f.made - (f.used - (f.use.grands || 0) - (f.use.vente || 0) - (f.use.navire || 0))); };
  for (let t = 1; t <= top && ids.some((id) => !cur[id].end); t += 1) {
    const asks = {}; for (const id of ids) { const c = cur[id]; if (c.end) continue; const miss = Object.entries(c.left).filter(([, q]) => q > 1e-6); if (!miss.length) { const l = lotsOf(S, id)[c.k]; if (c.wait < c.trip && Object.keys(needOf(S, id, c.k)).length) { c.wait += 1; continue; } c.hold += 60 * (optOf(S, id).fast || 1); if (c.hold < l.time) continue; c.lot ??= t * 60; c.k += 1; c.hold = 0; c.wait = 0; if (c.k >= lotsOf(S, id).length) { c.end = t * 60; continue; } c.left = needOf(S, id, c.k); continue; } const all = miss.reduce((n, [, q]) => n + q, 0); for (const [r, q] of miss) { seen(r); (asks[r] ||= []).push({ id, q: Math.min(q, (c.flow * q) / all), first: alloc[id] === 'prioritaire' }); } }
    for (const r in pool) pool[r] += net[r]; for (const [r, l] of Object.entries(asks)) { const g = shareOut(pool[r], l); for (const x of l) { cur[x.id].left[r] -= g[x.id]; pool[r] -= g[x.id]; } }
  }
  return Object.fromEntries(ids.map((id) => [id, { lot: cur[id].lot ?? Infinity, end: cur[id].end ?? Infinity }]));
}
/** Avancement d'un ouvrage, de 0 à 1, et celui du lot en cours. */
export function lotPart(S, id) { const x = workOf(S, id); if (!x || x.st !== 'cours') return x ? 1 : 0; const l = lotNow(S, id); const n = Object.entries(needOf(S, id)); const a = n.length ? n.reduce((v, [r, q]) => v + Math.min(1, (x.got[r] || 0) / q), 0) / n.length : 1; const b = l.time ? Math.min(1, x.hold / l.time) : 1; return l.time ? (n.length ? a * 0.7 + b * 0.3 : b) : a; }
export const workPart = (S, id) => { const x = workOf(S, id); return !x ? 0 : x.st !== 'cours' ? 1 : (x.k + lotPart(S, id)) / lotsOf(S, id).length; };
/** Toute la matière partie vers les ouvrages et pas encore posée, pour les bilans. */
export const grandHeld = (S, r) => (on(S) ? activeWorks(S).reduce((n, id) => n + (workOf(S, id).load[r] || 0), 0) + S.programs.trips.reduce((n, t) => n + (t.goods[r] || 0), 0) + (S.programs.scrap[r] || 0) + (S.programs.moon?.load?.[r] || 0) : 0);
export { MODULES };
