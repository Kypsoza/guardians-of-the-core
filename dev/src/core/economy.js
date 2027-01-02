// Simulation économique déterministe, par pas d'une seconde simulée.
// 1. compute() remonte la demande dans les recettes, partage les équipes, puis calcule les débits réels.
// 2. step() applique le résultat : une quantité produite est créditée une seule fois, dans le même pas.
//    Les camions affichés ne font qu'illustrer ce transfert et ne peuvent donc jamais le bloquer.
import { equip } from './family.js';
import { turn, took } from './calm.js';
import {
  RES, RES_KEYS, BUILDINGS, BASE_STORE, LEVEL, storeOut, PEOPLE, NEEDS, MODES, MONEY, TAX, QUALITY, LEAVE, STAGES, PREP, CAMP, SERVICES, SERVICE_KEYS, WASTE_LOSS, WEAR, AIR, N, SITE_RATE, ORDER_RATE, TECHS, BUY_FACTOR,
  JOBS, WANTS, SHIP, BUY_RATE, MERCHANT, LANDS, PROGRAMS, EVENTS, EVENT, SCIENTISTS, stageAt, DIRECTOR_KEEPS, LAND_TAX,
} from './data.js';
import { growTown, canClimb } from './town.js';
import { richAt, wideOf, tallOf, sizeOf, farms, plotRich, treesAt, woodRich } from './world.js';
import { digOf, cyclePerks, cycles, cyclesWait } from './cycles.js';
import { gains, outOf, spec, EXTRA, EXTRA_RATE } from './levels.js';
import { dispatch, storageOf, sourceNow, sourceMean, homeCurve, hourOf, windOf, sunAt, powerPrice, lineCap, groupOf, newGrid, GROUPS, SELL_PART, LOSS } from './power.js';
import { relink } from './commands.js';
import { levelOf, fameGain, market } from './market.js';
import { joyPerk, mood } from './mood.js';
import { lawPerks, lawMoney, lawStops } from './laws.js';
import { coursePerks, politics, politicsWait } from './politics.js';
import { study, techPerks } from './research.js';
import { boostPerks, moments, solarCut } from './choices.js';
import { CLIENTS, dealAsks, deliver } from './exports.js';
import { works } from './works.js';
import { lend } from './remap.js';
import { settleHaul } from './depots.js';
import { mapPerks } from './maps.js';
import { movePerk, riders } from './transit.js';
import { mayors, mayorPerks } from './mayors.js';
import { chiefs } from './chiefs.js';
import { rng } from './world.js';
import { PROJECTS, SITES, ALTS, NEAR, crewGain, seasonOf } from './chapters.js';
import { wantCharge, openIter, note, CELL_MAX } from './shots.js';
import { natStage, natTrait, natPace, natCost, natCut, natHome, natPerks, natOf, nationTick } from './nations.js';
import { startPerks, startupsTick, centreNeed } from './startups.js';
import { wasteStep, wasteOk, haul, PARK_PERK, soilOk, robotsOn, ROBOTS } from './decom.js';
import { gapPerks } from './gaps.js';
import { groveTick } from './forest.js';
import { civilAsks, civilNeed, civilTick, civilPower, shopJobs, worth } from './civil.js';
import { paceNow, pilotGain, tradePerks } from './crews.js';
import { grandAsks, grandTick, grandCost, grandEarn, grandPerks, grandPower, shareOut } from './grand.js';
import { rehearsalTick } from './horizon.js';
import { pactsTick, pactCost, pactPower } from './pacts.js';
import { fretAsks, fretTick, fretCost, fretEarn, installed } from './fret.js';

const ALT = Object.fromEntries(Object.entries(ALTS).map(([k, a]) => [k, { ...BUILDINGS[k], ...a }]));
/** Fiche d'un bâtiment, avec la recette choisie par le joueur. */
export const def = (b) => (b.alt && ALT[b.type]) || BUILDINGS[b.type];
export const has = (S, tech) => S.techs.includes(tech);
const DOWN = [...RES_KEYS].reverse();
const EPS = 1e-9;
export const FINE = 0.3; // ce que vaut en plus un produit de qualité

const trait = (S, k) => (S.land ? (LANDS[S.land].trait[k] ?? 1) * natTrait(S, k) : 1); // particularité d'un territoire partenaire
const best = (S, k) => (S.land && LANDS[S.land].best === k ? 1.25 : 1); // et son point fort
const program = (S, k) => 1 + (S.prog?.[k] || 0) * PROGRAMS[k];
/** Avantages durables : projets finis, reconversion, monuments. Recalculés à chaque bilan. */
export const perkOf = (S, id) => { const d = PROJECTS[id]; return d.ways ? d.ways[S.ways?.[id] || 'a'].perk : d.perk; };
/** Plafond des économies : lois, pactes, contrats et cap s'ajoutent, mais une usine fume et consomme toujours un peu. */
export const PERK_MAX = { air: 0.8, conso: 0.7, charges: 0.6 };
export function perksOf(S) {
  const p = {}; const add = (o, k = 1) => { for (const [n, v] of Object.entries(o || {})) p[n] = (p[n] || 0) + v * k; };
  for (const id of S.done || []) add(perkOf(S, id)); for (const [k, u] of Object.entries(S.sites || {})) add(SITES[k][u]); for (const b of S.buildings) if (BUILDINGS[b.type].perk && !b.far && !b.paused && !b.susp && !b.raw) add(BUILDINGS[b.type].perk); for (const k of S.deals?.gifts || []) add(CLIENTS[k].gift); if (S.decom?.park) add(PARK_PERK);
  for (const o of [...techPerks(S), ...lawPerks(S), ...boostPerks(S), joyPerk(S), ...mapPerks(S), movePerk(S), ...mayorPerks(S), ...natPerks(S), ...startPerks(S), ...gapPerks(S), ...tradePerks(S), ...cyclePerks(S), ...coursePerks(S), ...grandPerks(S)]) add(o);
  for (const [k, m] of Object.entries(PERK_MAX)) if (p[k] > m) p[k] = m; return p;
}
export const perk = (S, k) => (S.root || S).perk?.[k] || 0;
/** Coup de pouce propre à un bâtiment : voisins de la même chaîne et responsable. */
export const localGain = (S, b) => (1 - (b.haul || 0)) * (1 + (b.near || 0) * NEAR.gain) * (1 + (b.fret || 0)) * (1 + (b.who && S.crew?.[b.who] ? crewGain(S.crew[b.who].lvl) : 0));
export const eventNow = (S) => (S.event && S.time >= S.event.at ? EVENTS[S.event.id] : null);
/** Cadence d'un bâtiment par rapport au niveau 1. Les intrants suivent la même cadence. */
/** Un impôt élevé sur les entreprises ralentit les usines, un impôt bas les encourage. */
export const taxDrag = (S) => { const d = (S.tax?.e ?? TAX.base) - TAX.base; return 1 - d * (d > 0 ? TAX.drag : TAX.push); };
/** Rendement du sol sous un bâtiment. `ground` : bâti avant la 0.6.3, il ne perd rien. */
export const richOf = (S, b) => (b.c == null || b.id === 'x' ? 1 : digOf(S, b) * (farms(b) ? plotRich(S, b) : b.trees != null ? b.trees : Math.max(b.ground || 0, richAt(S.seed, b.type, b.c, b.r, wideOf(b), tallOf(b)))));
export function pace(S, b) {
  const c = def(b).cat; const k = c === 'extraction' || c === 'vivres' ? 'extraction' : 'usines'; const more = c === 'vivres' ? 1 : program(S, k) * best(S, k) * (1 + perk(S, k));
  return outOf(b) * richOf(S, b) * MODES[S.mode].yield * (b.boost || 1) * more * localGain(S, b) * (b.boost || def(b).partner ? 1 : taxDrag(S)) * natPace(S, b);
}
export function capOf(S, b) { const [q] = Object.values(def(b).out || {}); return q ? q * pace(S, b) : 0; }
/** Usines des pays confiées à leur directeur : elles comptent comme des ateliers de Cadarache, sans personnel ni parcelle. */
export function partnersOf(S) {
  const out = []; if (S.land) return out;
  for (const [land, P] of Object.entries(S.partners || {})) if (P.mode === 'dir' && !P.off && !P.fret) for (const r of LANDS[land].lines) { const b = { id: `p_${r}`, type: `p_${r}`, lvl: P.lvl }; const own = (P.keep?.[r] || 0) * DIRECTOR_KEEPS; const base = capOf(S, b); if (own > base) b.boost = own / base; out.push(b); }
  return out;
}
/** Pièces encore attendues par le chantier, étapes futures comprises. */
export function awaited(S, r) { if (S.land) return 0; let n = 0; for (let i = S.stage; i < STAGES.length; i += 1) n += stageAt(S, i).need[r] || 0; return Math.max(0, n - (S.site[r] || 0)); }

// --- Territoires partenaires : même simulation que Cadarache, avec une caisse et une recherche communes
const SHARED = ['credits', 'pr', 'techs', 'seenTech', 'mode', 'stage', 'prog', 'done', 'sites', 'ways', 'tax'];
/** Rattache un territoire à la partie : ces champs sont lus et écrits chez elle, et ne sont donc pas sauvegardés deux fois. */
export function attach(S, L) { const p = { root: S }; for (const k of SHARED) Object.defineProperty(p, k, { get: () => S[k], set: (v) => { S[k] = v; } }); return Object.setPrototypeOf(L, p); }
export const attachAll = (S) => { for (const L of Object.values(S.lands || {})) attach(S, L); return S; };
export const fork = (S, over) => Object.assign(Object.create(Object.getPrototypeOf(S)), S, over);
/** Copie indépendante, pour prévoir l'effet d'une action sans toucher à la partie. */
export function clone(S) { const T = JSON.parse(JSON.stringify({ ...S, flow: undefined, undo: undefined, lands: undefined, hist: [] })); if (S.land) { for (const k of SHARED) T[k] = structuredClone(S[k]); T.root = S.root; } else T.lands = {}; return T; }
/** Valeurs d'un bâtiment déjà trouvées pendant le calcul en cours : postes, services rendus et consommés ne bougent pas d'une passe à l'autre. Vide en dehors d'un calcul. */
let memo = null; const kept4 = (b) => { let x = memo.get(b); if (!x) memo.set(b, x = { use: {} }); return x; };
export const jobsOf = (S, b) => { if (!memo) return jobsNow(S, b); const x = kept4(b); return (x.jobs ||= jobsNow(S, b)); };
function jobsNow(S, b) {
  if (def(b).shop || def(b).team) return { o: def(b).jobs.o * (def(b).shop ? shopJobs(b) : (b.team ?? def(b).team) / def(b).team) }; // postes choisis, aucun allègement
  const out = {}; const less = gains(b).jobs; const auto1 = has(S, 'aut1') && def(b).cat === 'industrie'; const auto2 = has(S, 'aut2') && def(b).cat === 'industrie'; const all = ((has(S, 'aut3') ? 0.8 : 1) * (1 - perk(S, 'equipe'))) / best(S, 'jobs');
  for (const [k, n] of Object.entries(def(b).jobs)) out[k] = n * LEVEL.jobs(b.lvl) * less * all * (k === 't' ? trait(S, 'equipe') : 1) * (k === 'o' && auto1 ? 0.75 : 1) * (k === 't' && auto2 ? 0.75 : 1);
  return out;
}
export function upkeepOf(S, b) {
  const m = LEVEL.upkeep(b.lvl) * gains(b).upkeep * MODES[S.mode].cost * (has(S, 'env1') ? 0.85 : 1) * (1 - perk(S, 'charges')) * natCost(S);
  const [fix, vari] = def(b).upkeep; const k = m * (b.k || 1) * (def(b).team ? 0.3 + 0.07 * (b.team ?? 10) : 1); return [fix * k * trait(S, 'fixe'), vari * k];
}
/** Consommation d'un service à plein régime. La recherche réduit celle du courant puis celle de l'eau. */
export const useOf = (S, b, k) => { if (!def(b).use?.[k]) return 0; if (!memo) return useNow(S, b, k); const x = kept4(b).use; return (x[k] ??= useNow(S, b, k)); };
const useNow = (S, b, k) => (def(b).use?.[k] || 0) * LEVEL.out(b.lvl) * gains(b).use * (k === 'courant' || k === 'entretien' ? trait(S, k) : 1) * (k === 'courant' ? (has(S, 'env1') ? 0.85 : 1) * (1 - perk(S, 'conso')) : k === 'entretien' ? 1 + perk(S, 'usure') : 1) * (k === 'eau' && has(S, 'env2') ? 0.7 : 1);
export const servOf = (S, b) => { if (!def(b).serv) return null; if (!memo) return servNow(S, b); const x = kept4(b); return x.serv === undefined ? (x.serv = servNow(S, b)) : x.serv; };
const servNow = (S, b) => { const [k, q] = Object.entries(def(b).serv || {})[0] || []; return k ? { k, q: q * outOf(b) * richOf(S, b) * localGain(S, b) * (1 + perk(S, k)) * best(S, 'services') * (k === 'eau' ? trait(S, k) : 1) } : null; };
/** Combustible brûlé par minute à pleine puissance : { r, q }, ou null. Une ancienne centrale tourne sans rien pendant `free` secondes. */
export const fuelOf = (S, b) => { const [r, q] = Object.entries(def(b).fuel || {})[0] || []; return r && !(b.free > 0) ? { r, q: q * LEVEL.out(b.lvl) * gains(b).fuel } : null; };
/** Part de la cadence permise par l'état de la machine. */
export const wearOf = (b) => { const hp = b.hp ?? 1; return hp >= WEAR.ok ? 1 : WEAR.floor + (hp / WEAR.ok) * (1 - WEAR.floor); };
/** Pollution (0 à 1) de chaque case. `extra` : bâtiment en cours de pose. */
/** Portée d'un parc ou d'une fumée, en cases. Un parc de haut niveau nettoie plus loin. */
export const reachOf = (b) => (def(b).poll < 0 ? AIR.reach + (b.k > 1 ? 1 : b.k < 1 ? -1 : 0) + Math.floor((b.lvl || 1) / 3) + (spec(b, 'allees') ? 2 : 0) : smokeOf(b.type) + Math.max(wideOf(b), tallOf(b)) / 2);
/** Cases que la fumée atteint à partir du bord du bâtiment. */
export const smokeOf = (type) => BUILDINGS[type].smoke ?? AIR.mine;
/** Force d'une pollution en un mot : 'soft', 'mid' ou 'hard'. */
export const dirtOf = (p) => (p < AIR.soft ? 'soft' : p < AIR.hard ? 'mid' : 'hard');
/** Pollution d'un bâtiment posé, filtres et recherches compris. */
export const pollOf = (S, b) => def(b).poll * gains(b).poll * (def(b).poll > 0 ? calmOf(S) : 1);
/** Ajoute à `m` la fumée d'un bâtiment, ou l'air propre d'un parc : fort à côté, nul à la limite de sa portée. */
function puff(b, m, calm) {
  const park = def(b).poll < 0; const p = b.paused || b.susp ? 0 : def(b).poll * gains(b).poll * (park ? (1 + 0.12 * ((b.lvl || 1) - 1)) * Math.sqrt(b.k || 1) : calm); if (!p) return; const R = reachOf(b); const E = Math.ceil(R); const w = wideOf(b); const h = tallOf(b);
  for (let r = Math.max(0, b.r - E); r < Math.min(N, b.r + h + E); r += 1) for (let c = Math.max(0, b.c - E); c < Math.min(N, b.c + w + E); c += 1) { const d = Math.hypot(c + 0.5 - b.c - w / 2, r + 0.5 - b.r - h / 2); if (d < R) m[r * N + c] += p * (1 - d / R); }
}
const calmOf = (S) => (has(S, 'env3') ? 0.6 : 1) * (1 - perk(S, 'air'));
/** Ce que ce seul bâtiment change dans l'air, case par case : positif s'il pollue, négatif s'il nettoie. */
export function trailOf(S, b) { const m = new Float32Array(N * N); if (def(b).poll && !b.far) puff(b, m, calmOf(S)); return m; }
let airKey = ''; let airMap = null;
export function airOf(S, extra = null) {
  const list = S.buildings.filter((b) => def(b).poll && !b.far && (!extra?.id || b.id !== extra.id)); if (extra && BUILDINGS[extra.type].poll) list.push(extra); const calm = calmOf(S);
  const k = calm + list.map((b) => `${b.type}${b.c},${b.r},${b.alt ? 1 : 0}${gains(b).poll}${def(b).poll < 0 ? `${b.lvl}${b.k || ''}` : ''}${b.paused || b.susp ? 'z' : ''}`).join('|'); if (k === airKey) return airMap; const m = new Float32Array(N * N);
  for (const b of list) puff(b, m, calm);
  for (let i = 0; i < m.length; i += 1) m[i] = Math.min(1, Math.max(0, m[i])); airKey = k; airMap = m; return m;
}
export const AIR_LOSS = AIR.loss;
export const airAt = (m, b) => { const w = wideOf(b); let n = 0; for (let r = 0; r < w; r += 1) for (let c = 0; c < w; c += 1) n += m[(b.r + r) * N + b.c + c] || 0; return n / (w * w); };
export const homesOf = (b) => (def(b).homes && !b.far ? Math.max(b.fill || def(b).homes[(b.size || 1) - 1], b.room || 0) : 0); // `room` : place acquise avant la 0.6.3
/** Part des habitants d'un métier encore là : elle baisse quand il est trop taxé ou trop longtemps sans travail. */
export const keepOf = (S, i) => S.keep?.[JOBS[i]] ?? 1;
export const liveIn = (S, b) => homesOf(b) * S.occ * keepOf(S, (b.act || 1) - 1);
/** Ce que paie un habitant, bien par bien, par minute : un bien qui manque ne rapporte rien. */
export function payList(S, i) { const rate = S.tax[JOBS[i]] / TAX.base; return PEOPLE.give.slice(0, i + 1).flatMap((g) => Object.entries(g)).map(([k, v]) => ({ k, top: v * rate, v: v * rate * Math.min(1, S.sat[k]) })); }
export const payOf = (S, i) => payList(S, i).reduce((n, x) => n + x.v, 0);
/** Habitants sans poste, par métier. On compte les postes, pas l'activité : une usine au stock plein garde son équipe. */
export function idleOf(S, own, posts) { let open = 0; return JOBS.map((k, i) => { const x = own[i] - posts[i]; if (x <= 0) { open -= x; return 0; } const y = Math.min(open, x); open -= y; return x - y; }); }
/** Place pour chaque matière, l'une après l'autre : un produit en trop ne bloque jamais les autres. */
/** Place qu'un bâtiment ajoute, selon sa taille, son niveau et ses spécialités. */
export const storeOf = (b) => (def(b).store || def(b).safe || 0) * (b.k || 1) * storeOut(b.lvl) * gains(b).out;
export const storeCap = (S) => BASE_STORE * (S.land ? 3 : 1) + S.buildings.reduce((n, b) => n + (b.far || !def(b).store ? 0 : storeOf(b)), 0);
/** Place pour chaque matière dangereuse : rien sans dépôt sécurisé. */
export const safeCap = (S) => S.buildings.reduce((n, b) => n + (b.far || !def(b).safe ? 0 : storeOf(b)), 0);
/** Réservoirs de gaz : ils ajoutent de la place pour le gaz, et permettent d'en acheter. */
export const tankCap = (S) => S.buildings.reduce((n, b) => n + (BUILDINGS[b.type].tank && !b.far ? BUILDINGS[b.type].tank * storeOut(b.lvl) : 0), 0);
export const gasOk = (S) => !!(S.root || S).flags?.gaz_libre || S.buildings.some((b) => BUILDINGS[b.type].tank && !b.far);
export const capFor = (S, r) => (RES[r].part ? Infinity : RES[r].danger ? safeCap(S) : storeCap(S) + (r === 'gaz' ? tankCap(S) : 0));
export const roomFor = (S, r) => Math.max(0, capFor(S, r) - S.stock[r]);
/** Vendre et acheter demande un comptoir, avec ou sans entrepôt. Les parties d'avant la 0.6.4 le gardent ouvert. */
export const tradeOpen = (S) => !!S.land || !!S.flags?.comptoir || S.buildings.some((b) => def(b).trade && running(b));
export const stockTotal = (S) => RES_KEYS.reduce((n, r) => n + (RES[r].part ? 0 : S.stock[r]), 0); // les pièces d'ITER ont leur propre hall
export const saleGain = (S, r) => RES[r].price * (S.flow?.fine?.[r] || 1) * fameGain(S, r) * (eventNow(S)?.sale && S.event.res === r ? eventNow(S).sale : 1); // qualité, renommée, jour de marché
export const priceOf = (S, r) => saleGain(S, r) * levelOf(S, r);
export const buyPrice = (S, r) => RES[r].price * BUY_FACTOR * levelOf(S, r);
/** Étape du chantier, ou projet choisi une fois le tokamak terminé. */
export const stageOf = (S) => { if (S.land) return natStage(S); if (S.prep != null) return S.paid ? PREP[S.prep] : null; const st = stageAt(S); if (st) return st; const p = PROJECTS[S.project]; return p ? (p.ways ? { ...p, ...p.ways[S.ways?.[p.id] || 'a'] } : p) : null; };
/** Un service sur la durée : pour le courant, la moyenne de la journée, sans l'achat aux voisins. */
export const steady = (F, k) => (k === 'courant' ? { cap: F.power.mean, need: F.power.meanNeed } : F.serv[k]);
/** Territoire où se mesure un projet : le pays concerné si le joueur le dirige, sinon Cadarache. */
export const placeOf = (S, p) => (p.land && S.partners[p.land]?.mode === 'self' ? S.lands[p.land] : S);
/** État de chaque condition d'un projet : valeur, but, et réussite. */
export function meets(S, p) {
  const L = placeOf(S, p); const F = L.flow; if (!F) return []; return (p.cond || []).map((c) => { let v = 0; let to = c.v;
    if (c.k === 'serv') { const s = steady(F, c.s); v = s.need > 0.01 ? Math.min(9, s.cap / s.need) : 9; } else if (c.k === 'margin') { const s = steady(F, c.s); v = s.cap - s.need; } else if (c.k === 'net') v = L.land ? F.net * 3 : F.net; else if (c.k === 'job') v = (S.flow || F).jobs.s.have; else if (c.k === 'cov') v = F.cov[c.n]; else if (c.k === 'sol') return { ...c, ok: soilOk(S) }; else if (c.k === 'dech') return { ...c, ok: !S.decom || wasteOk(S) }; else if (c.k === 'clean') { v = L.buildings.filter((b) => def(b).serv?.courant && def(b).poll > 0 && running(b)).length; to = 0; return { ...c, v, to, ok: v === 0 }; }
    return { ...c, now: v, v, to, ok: v >= to - 1e-6 }; });
}
/** Unités par minute que le chantier peut recevoir de chaque matière. */
export const siteRate = (S) => SITE_RATE * (eventNow(S)?.site || 1) * Math.max(0.2, 1 + perk(S, 'chantier')) * Math.max(0.1, S.siteCut ?? 1) * natCut(S);
export const stageLeft = (S, r) => Math.max(0, (stageOf(S)?.need[r] || 0) - (S.site[r] || 0));
/** Certaines étapes demandent aussi un service : au moins une installation en marche. */
export const serviceReady = (S, st) => S.waive === S.stage || (!st.service || S.buildings.some((b) => def(b).serv?.[st.service] && running(b))) && (st.cond !== 's' || (S.flow?.hab[3] || 0) >= SCIENTISTS);
export const running = (b) => !b.paused && !b.susp && !b.far && !b.trip && !b.hurt && !b.dry && !b.raw; // `trip` : réacteur arrêté par sécurité ; `hurt` : abîmé par un séisme ou une crue

/** Réserve gardée avant de vendre, dans la limite de la place disponible. */
export const reserveOf = (S, r) => Math.min(S.reserve[r], capFor(S, r) * 0.9);
/** Matières que le chantier et les usines laissent : celles mises de côté par le joueur, plus de quoi agrandir la prochaine maison quand la ville manque de monde. */
function setApart(S) { const set = { ...S.aside }; for (const [r, q] of Object.entries(S.grow?.mats || {})) set[r] = (set[r] || 0) + q; return set; }

export function compute(S, dt = 1, opts = {}) {
  equip(S);
  const outer = memo; memo = null; if (!S.land) S.perk = perksOf(S); memo = new Map(); try { return computeNow(S, dt, opts); } finally { memo = outer; }
}
function computeNow(S, dt, opts) {
  const m = dt / 60; const ev = eventNow(S); const top1 = storeCap(S); const top2 = safeCap(S); const top3 = top1 + tankCap(S); const topOf = (r) => (RES[r].part ? Infinity : RES[r].danger ? top2 : r === 'gaz' ? top3 : top1); const open = tradeOpen(S); const set = setApart(S); const kept = (r) => Math.max(set[r] || 0, Math.min(S.reserve[r], topOf(r) * 0.9)); /* `aside` : matières gardées pour une amélioration choisie par le joueur */ const paces = new Map(); const paceOf = (b) => { let v = paces.get(b.id); if (v === undefined) paces.set(b.id, v = pace(S, b)); return v; };
  const capOf = (_, b) => { for (const r in def(b).out) return def(b).out[r] * paceOf(b); return 0; }; // même valeur, gardée en mémoire pour ce calcul
  const F = { b: new Map(), r: {}, jobs: Object.fromEntries(JOBS.map((k) => [k, { have: 0, need: 0, used: 0 }])), pop: 0, popMax: 0, cov: {}, money: {} };
  const list = S.buildings.filter((b) => running(b) && !(opts.essentialOnly && !def(b).essential && !def(b).homes)).concat(partnersOf(S));

  // --- Habitants et effectifs, arrondis au niveau du territoire
  const hab = [0, 0, 0, 0];
  for (const b of S.buildings) if (def(b).homes) { hab[(b.act || 1) - 1] += liveIn(S, b); F.popMax += homesOf(b); }
  F.hab = hab; const folk = hab[0] + hab[1] + hab[2] + hab[3]; const skilled = folk - hab[0]; F.pop = Math.round(folk);
  JOBS.forEach((k, i) => { F.jobs[k].own = F.jobs[k].have = Math.floor(hab[i] * PEOPLE.work + EPS); });

  // --- Demande directe, par minute
  for (const r of RES_KEYS) F.r[r] = { want: 0, use: {}, made: 0, used: 0, cap: 0, demand: 0 };
  const direct = {};
  const ask = (r, who, rate, land) => { if (rate > EPS) { (direct[r] ||= []).push([who, rate, land]); } };
  ask('repas', 'habitants', Math.max(0, folk - (S.camp > 0 ? CAMP.people : 0)) * PEOPLE.meals * (ev?.meals || 1) * (1 + perk(S, 'table'))); ask('vetements', 'habitants', (hab[2] + hab[3]) * PEOPLE.clothes); ask('electronique', 'habitants', hab[3] * PEOPLE.devices);
  if (S.feedSite && !S.siteFar && stageOf(S)) for (const r of Object.keys(stageOf(S).need)) ask(r, 'chantier', Math.min(siteRate(S), stageLeft(S, r) / m));
  F.ship = {}; if (!S.land && S.focus !== '') for (const [land, P] of Object.entries(S.partners || {})) if (P.mode === 'self') for (const [r, q] of Object.entries(shortOf(S.lands[land]))) ask(r, 'pays', Math.min(ORDER_RATE, q / m), land);
  F.load = {}; const lot = fretAsks(S, m); for (const x of lot) ask(x.r, 'fret', x.rate, x);
  for (const o of S.orders) if (o.on) ask(o.res, 'commande', Math.min(ORDER_RATE, (o.qty - o.got) / m));
  if (!S.land) for (const [r, q] of dealAsks(S, m, ORDER_RATE)) ask(r, 'contrat', q);
  F.civil = civilAsks(S, m); for (const [r, q] of civilNeed(F.civil)) ask(r, 'quartiers', q);
  F.grand = {}; for (const x of grandAsks(S, m)) ask(x.r, 'grands', x.rate, x);
  if (skilled > 0) ask('mobilier', 'habitants', skilled * PEOPLE.furniture);
  if (open) for (const r of RES_KEYS) if (S.autosell[r]) ask(r, 'vente', RES[r].sale); if (open && !S.land) for (const s of S.ships || []) if (s.res) ask(s.res, 'navire', SHIP.load * Math.max(1, RES[s.res].sale / 4));

  // --- Remontée de la demande, puis partage des équipes (deux passes : une usine freinée demande moins d'amont)
  const makers = {}; const eaters = {}; for (const b of list) { const d = def(b); for (const r in d.out) (makers[r] ||= []).push(b); for (const r in d.in) (eaters[r] ||= []).push(b); }
  const staff = new Map();
  const serv = new Map(); const worn = (b) => Math.min(b.cold > 0 ? 0.3 : 1, def(b).use?.entretien ? wearOf(b) : 1); const limit = (b) => Math.min(staff.get(b.id) ?? 1, serv.get(b.id)?.v ?? 1, worn(b));
  const regime = new Map(); const wish = new Map(); let ideal = null;
  // `core` : la part de la cadence que la ville demande vraiment. Elle passe avant le surplus pour tout ce qui se partage.
  const core = new Map(); const must = (b) => (def(b).civil || def(b).shop || def(b).team ? 0 : def(b).out ? Math.min(core.get(b.id) || 0, wish.get(b.id) || 0) : 1);
  F.power = null; const burn = () => { for (const r of RES_KEYS) if (direct[r]) direct[r] = direct[r].filter(([w]) => w !== 'centrales'); for (const [r, q] of Object.entries(F.power?.fuel || {})) ask(r, 'centrales', q); };
  for (let pass = 0; pass < 3; pass += 1) {
    const need = Object.fromEntries(RES_KEYS.map((r) => [r, (direct[r] || []).reduce((n, [, q]) => n + q, 0)])); const real = { ...need };
    for (const r of DOWN) {
      const gap = S.land && LANDS[S.land].lines.includes(r) ? 2 * (S.root.flow?.r[r].want || 0) : RES[r].part ? Math.min(1e6, awaited(S, r)) - S.stock[r] - need[r] * 2 : 0;
      const want = !topOf(r) ? 0 : Math.max(0, need[r] + (S.land && LANDS[S.land].lines.includes(r) || RES[r].part ? gap / 2 : (topOf(r) - S.stock[r]) / m)); // chaque usine tourne à fond tant qu'il reste de la place pour ce qu'elle fait
      const due = RES[r].part || S.land && LANDS[S.land].lines.includes(r) ? want : Math.min(want, real[r] + Math.max(0, kept(r) - S.stock[r]) / 2);
      F.r[r].want = want; F.r[r].demand = real[r]; F.r[r].ask = need[r];
      const cap = (makers[r] || []).reduce((n, b) => n + capOf(S, b), 0); F.r[r].cap = cap;
      // Une équipe incomplète est compensée par les autres usines du même produit.
      let left = want; let open = (makers[r] || []).slice(); const part = new Map();
      while (open.length && left > EPS) {
        const total = open.reduce((n, b) => n + capOf(S, b), 0); const k = left / total; const next = [];
        for (const b of open) { const top = limit(b); const now = part.get(b.id) || 0; const add = Math.min(k, top - now); part.set(b.id, now + add); left -= add * capOf(S, b); if (top - now - add > EPS) next.push(b); }
        if (next.length === open.length) break; open = next;
      }
      for (const b of makers[r] || []) {
        const x = part.get(b.id) || 0; regime.set(b.id, x); wish.set(b.id, Math.min(1, want / cap)); const y = Math.min(x, x * due / Math.max(EPS, want - left)); core.set(b.id, Math.min(1, due / cap));
        const f = paceOf(b); // les intrants suivent la production
        for (const [i, q] of Object.entries(def(b).in || {})) { need[i] += q * f * x; if (!def(b).civil) real[i] += q * f * y; }
      }
    }
    if (pass === 0) { ideal = new Map(wish); for (const b of list) if (!def(b).out) ideal.set(b.id, 1); }
    if (pass === 2) break;
    share(S, F, list, (b) => (def(b).out ? wish.get(b.id) || 0 : 1), staff, pass, must);
    services(S, F, list, hab, (b) => (def(b).out ? Math.min(wish.get(b.id) || 0, staff.get(b.id) ?? 1) : staff.get(b.id) ?? 1), staff, serv, pass, must, m); burn();
  }
  for (const k of JOBS) F.jobs[k].posts = 0; for (const b of list) for (const [k, n] of Object.entries(jobsOf(S, b))) F.jobs[k].posts += n; F.idle = idleOf(S, hab.map((n) => n * PEOPLE.work), JOBS.map((k) => F.jobs[k].posts)).reduce((a, b) => a + b, 0);
  if (stageOf(S)?.cond === 's') F.jobs.s.need = Math.max(F.jobs.s.need, SCIENTISTS * PEOPLE.work); // l'équipe du premier plasma
  // --- Production réelle, de l'amont vers l'aval, dans la limite des stocks
  const stock = { ...S.stock }; const grant = new Map(); 
  const take = (r, q) => { const x = Math.min(q, Math.max(0, stock[r])); stock[r] -= x; F.r[r].used += x / m; return x; };
  for (const r of RES_KEYS) {
    for (const b of makers[r] || []) {
      let x = regime.get(b.id) || 0; const lim = staff.get(b.id) ?? 1; const sv = serv.get(b.id); const g = grant.get(b.id) ?? { ratio: 1, res: null };
      const f = paceOf(b); const inputs = Object.entries(def(b).in || {});
      const eff = x * g.ratio; const q = capOf(S, b) * eff * m;
      for (const [i, v] of inputs) take(i, v * f * eff * m);
      stock[r] += q; F.r[r].made += q / m; x = eff;
      const want = ideal.get(b.id) || 0; const causes = [];
      if (lim < want - 1e-6) causes.push({ k: 'travail', v: lim });
      if (sv && sv.v < Math.min(want, lim) - 1e-6) causes.unshift({ k: sv.k, v: sv.v });
      if (b.cold > 0) causes.unshift({ k: 'reprise', v: 0.3 }); else if (worn(b) < Math.min(want, lim, sv?.v ?? 1) - 1e-6) causes.unshift({ k: 'usure', v: worn(b) });
      if (g.ratio < 0.999 && x > 0 || g.ratio === 0) causes.push({ k: 'intrant', v: g.ratio, res: g.res });
      if (want < 0.999) causes.push(RES[r].part ? { k: 'demande', v: want } : { k: topOf(r) ? 'place' : 'coffre', v: want });
      F.b.set(b.id, { cap: capOf(S, b), rate: q / m, x, want: want * capOf(S, b), causes, res: r });
    }
    for (const who of ['habitants', 'centrales', 'recettes', 'fret', 'chantier', 'quartiers', 'commande', 'contrat', 'pays', 'grands', 'navire', 'vente']) {
      if (!direct[r] && !eaters[r]) break; if (who === 'recettes') {
        const users = eaters[r]; if (!users) continue; let sum = 0; let sure = 0;
        for (const b of users) { const q = def(b).in[r] * paceOf(b) * m; const x = regime.get(b.id) || 0; sum += q * x; sure += q * Math.min(x, must(b)); }
        const have = Math.max(0, stock[r] - (set[r] || 0)); const others = (direct[r] || []).reduce((n, [w, q]) => n + (w === 'chantier' || w === 'fret' || w === 'commande' || w === 'contrat' || w === 'pays' || w === 'grands' ? q * m : 0), 0);
        const r1 = sure > EPS ? Math.min(1, have / sure) : 1; const extra = sum - sure; const r2 = extra > EPS ? Math.min(1, Math.max(0, have - sure - others) / extra) : 1; // le surplus ne prend que ce qui reste après le chantier
        for (const b of users) { const x = regime.get(b.id) || 0; const y = Math.min(x, must(b)); const ratio = x > EPS ? (y * r1 + (x - y) * r2) / x : Math.min(r1, r2); const g = grant.get(b.id); if (!g || ratio < g.ratio) grant.set(b.id, { ratio, res: r }); }
        const q = sure * r1 + extra * r2; if (sum > EPS) { stock[r] -= q; F.r[r].hold = q; } // réservé aux usines, rendu juste après
        continue;
      }
      if (!direct[r]) continue;
      if (who === 'grands') { const l = direct[r].filter(([w]) => w === who); if (!l.length) continue; const g = shareOut(Math.max(0, stock[r] - kept(r)), l.map(([, rate, x]) => ({ id: x.id, q: rate * m, first: x.first }))); for (const id in g) if (g[id] > 0) (F.grand[id] ||= {})[r] = take(r, g[id]) / m; F.r[r].use.grands = Object.values(g).reduce((n, q) => n + q, 0) / m; continue; } // le surplus se partage entre les grands chantiers, réserves protégées
      for (const [w, rate, land] of direct[r]) if (w === who) {
        const keep = who === 'vente' || who === 'navire' ? kept(r) : r === 'repas' || who === 'centrales' ? 0 : who === 'fret' ? Math.max(set[r] || 0, land.keep) : set[r] || 0; // vendre ne touche pas à la réserve
        const q = Math.min(rate * m, Math.max(0, stock[r] - keep)); F.r[r].use[who] = (F.r[r].use[who] || 0) + take(r, q) / m;
        if (who === 'fret') (F.load[land.line] ||= {})[r] = q; else if (land) (F.ship[land] ||= {})[r] = q; if (who === 'habitants') F.cov[r] = q / (rate * m);
      }
    }
    if (F.r[r].hold) stock[r] += F.r[r].hold;
  }
  // Spécialités : une matière en plus, et une meilleure qualité qui se vend plus cher.
  F.fine = {}; for (const b of list) { const f = F.b.get(b.id); if (!f || !f.rate) continue; if (spec(b, 'sous') && EXTRA[b.type]) { const r = EXTRA[b.type]; const q = f.rate * EXTRA_RATE * (RES[f.res].rank > 1 ? 2 : 1); if (stock[r] < topOf(r)) { stock[r] = Math.min(topOf(r), stock[r] + q * m); F.r[r].made += q; } } if (spec(b, 'qualite')) F.fine[f.res] = (F.fine[f.res] || 0) + f.rate; }
  for (const r of Object.keys(F.fine)) F.fine[r] = F.r[r].made > EPS ? 1 + FINE * Math.min(1, F.fine[r] / F.r[r].made) : 1;
  F.stock = stock; for (const x of lot) F.r[x.r].fret = (F.r[x.r].fret || 0) + x.rate;
  if (!S.land) for (const [land, P] of Object.entries(S.partners || {})) if (P.fret) for (const r of LANDS[land].lines) { F.r[r].made = P.rate?.[r] || 0; F.r[r].cap = P.off ? 0 : installed(S, land, r); F.r[r].abroad = true; } // fabriqué là-bas : le retour les ramène

  // --- Services, laboratoires, argent
  const care = { commerce: 0, sante: 0, savoirs: 0 }; F.pr = 0; let charges = 0;
  for (const b of list) {
    const d = def(b); let f = F.b.get(b.id);
    if (!f) {
      const w = staff.get(b.id) ?? 1; const x = limit(b); const sv = serv.get(b.id);
      f = { x, cap: 0, rate: 0, want: 0, causes: w < 0.999 ? [{ k: 'travail', v: w }] : [] }; if (sv && sv.v < w - 1e-6) f.causes.unshift({ k: sv.k, v: sv.v });
      const s = servOf(S, b); if (s?.k === 'courant') { f.cap = s.q; f.x = F.power.load.get(b.id) || 0; f.ready = F.power.avail.get(b.id) || 0; f.rate = f.ready * f.x; const u = fuelOf(S, b); if (u && F.power.dry[u.r]) f.causes.unshift({ k: 'fuel', v: F.power.dry[u.r].v, res: u.r }); if (d.waste && !(safeCap(S) - S.stock.usee > 0.01)) f.causes.unshift({ k: 'coffre', v: 0 }); f.x *= s.q > 0 ? f.ready / s.q : 0;
        for (const [r, q] of Object.entries(d.waste || {})) { const n = q * LEVEL.out(b.lvl) * gains(b).fuel * f.x * m; stock[r] = Math.min(Math.max(stock[r], safeCap(S)), stock[r] + n); F.r[r].made += n / m; } }
      else if (s) { const g = F.serv[s.k]; f.cap = s.q; f.rate = s.q * w; f.x = w * g.load; } // une centrale peu sollicitée coûte moins cher
      if (d.service) { const [c] = Object.keys(d.service); f.cap = d.service[c] * outOf(b) * localGain(S, b); f.rate = f.cap * x; care[c] += f.rate; }
      if (d.pr) { f.cap = d.pr * (has(S, 'sci1') ? 1.25 : 1) * (has(S, 'sci2') ? 1.25 : 1) * (has(S, 'sci3') ? 1.25 : 1) * program(S, 'savoir') * (1 + perk(S, 'savoir')) * localGain(S, b) * outOf(b); f.rate = f.cap * x; F.pr += f.rate; }
      F.b.set(b.id, f);
    }
    const [fix, vari] = upkeepOf(S, b); f.cost = fix + vari * f.x; f.costMax = fix + vari; charges += f.cost;
    f.jobs = jobsOf(S, b); f.staff = {}; for (const k of Object.keys(f.jobs)) f.staff[k] = Math.min(f.jobs[k], f.jobs[k] * (staff.get(b.id) ?? 1));
  }
  F.care = { commerce: { cap: care.commerce, need: F.pop }, sante: { cap: care.sante * (1 + perk(S, 'soins')), need: hab[2] + hab[3] }, savoirs: { cap: care.savoirs, need: hab[3] } };
  for (const [k, c] of Object.entries(F.care)) F.cov[k] = c.need > 0 ? Math.min(1, c.cap / c.need) : 1; for (const k of ['repas', 'mobilier', 'vetements', 'electronique']) F.cov[k] ??= 1; for (const k of SERVICE_KEYS) F.cov[k] = F.serv[k].cov;
  const mood = 1 - WASTE_LOSS * (1 - S.sat.dechets);
  // L'air pollué ne touche que les foyers proches des usines : la perte dépend de l'emplacement de chacun.
  const map = airOf(S); const pays = JOBS.map((k, i) => payOf(S, i)); let lost = 0; F.air = 0; let homes = 0;
  for (const b of S.buildings) if (def(b).homes && !b.far) { const a = airAt(map, b); const n = liveIn(S, b); lost += n * pays[(b.act || 1) - 1] * a * (ev?.clean ? 0 : AIR.loss); F.air = Math.max(F.air, a); if (a > AIR.bad) homes += 1; }
  F.airHomes = homes; F.airLost = lost * mood;
  F.money.homes = (hab.reduce((n, h, i) => n + h * pays[i], 0) - lost) * mood * (ev?.income || 1) * program(S, 'foyers') * (1 + perk(S, 'foyers')) * best(S, 'foyers') * (S.land ? LAND_TAX : 1);
  const gross = hab.reduce((n, h, i) => n + h * pays[i], 0); F.taxes = hab.map((h, i) => (gross > EPS ? F.money.homes * h * pays[i] / gross : 0)); // part de chaque métier
  // Impôt sur les entreprises : une part de ce que chaque usine produit, au prix courant.
  let turnover = 0; for (const b of list) { const d = def(b); const f = F.b.get(b.id); if (!d.out || d.partner || !f) continue; const [r] = Object.keys(d.out); turnover += f.rate * RES[r].price * QUALITY[RES[r].rank] * (F.fine[r] || 1); }
  F.money.firms = turnover * (S.tax.e / 100) * (S.land ? LAND_TAX : 1) + (S.land ? 0 : lawMoney(S, BUILDINGS));
  F.money.sales = RES_KEYS.reduce((n, r) => n + (F.r[r].use.vente || 0) * priceOf(S, r), 0) * (1 + perk(S, 'ventes'));
  F.money.shops = F.civil.length ? RES_KEYS.reduce((n, r) => n + (F.r[r].use.quartiers || 0) * worth(r), 0) : 0;
  F.money.ships = 0; if (open && !S.land && S.ships?.length) { F.money.ships = RES_KEYS.reduce((n, r) => n + (F.r[r].use.navire || 0) * priceOf(S, r) * SHIP.gain, 0) - S.ships.length * SHIP.upkeep; }
  // Achats automatiques : on remonte au seuil choisi, tant qu'il reste de l'argent et de la place.
  F.money.buys = 0; if (open && S.credits > 0 && !natOf(S)) for (const [r, min] of Object.entries(S.autobuy || {})) { if (r === 'gaz' && !gasOk(S)) continue; const q = Math.min(BUY_RATE * m, min - stock[r], topOf(r) - stock[r]); if (q > 0) { stock[r] += q; F.r[r].bought = q / m; F.money.buys += (q / m) * buyPrice(S, r); } }
  const P = F.power; F.money.power = P.sold * P.price * SELL_PART - P.bought * P.price; // courant vendu et acheté aux voisins
  F.money.fret = S.land ? 0 : fretCost(S) + pactCost(S); F.money.abroad = S.land ? 0 : fretEarn(S); F.money.grands = S.land ? 0 : grandEarn(S, F.grand) - grandCost(S);
  F.money.charges = charges; F.net = F.money.homes + F.money.firms + F.money.sales + F.money.shops + F.money.ships + F.money.power + F.money.abroad + F.money.grands - F.money.fret - F.money.buys - charges;
  F.money.repay = S.advance > 0 && F.net > 0 ? F.net * MONEY.repay : 0; F.net -= F.money.repay;
  return F;
}

// Partage des travailleurs : l'alimentation et le marché d'abord, puis la priorité choisie, puis le reste à parts égales.
function share(S, F, list, load, staff, pass, must) {
  const siteChain = new Set(); const mark = (r) => { if (siteChain.has(r)) return; siteChain.add(r); for (const d of Object.values(BUILDINGS)) if (d.out?.[r]) Object.keys(d.in || {}).forEach(mark); };
  if (S.priority === 'chantier' && stageOf(S)) Object.keys(stageOf(S).need).filter((r) => stageLeft(S, r) > 0).forEach(mark);
  const tier = (b) => { const d = def(b); if (d.essential) return 0; if (S.priority === 'chantier' && Object.keys(d.out || {}).some((r) => siteChain.has(r))) return 1; if (S.priority === 'industrie' && d.cat === 'industrie') return 1; if (S.priority === 'population' && (d.out?.mobilier || d.out?.bois)) return 1; return 2; };
  // Un habitant qualifié sait tout faire : ceux qui n'ont pas de poste à leur niveau aident au niveau en dessous.
  const free = JOBS.map((k) => F.jobs[k].own); const above = (i) => free.reduce((n, x, j) => (j >= i ? n + x : n), 0);
  const draw = (i, q) => { let left = q; for (let j = i; j < free.length && left > 0; j += 1) { const x = Math.min(free[j], left); free[j] -= x; left -= x; } };
  const posts = JOBS.map((k) => list.filter((b) => def(b).jobs[k]).map((b) => { const all = load(b); return { b, t: tier(b), full: jobsOf(S, b)[k], all, sure: Math.min(all, must(b)), got: 0 }; }));
  // Deux tours : d'abord ce que la ville demande, à tous les niveaux, ensuite le surplus.
  for (const of of [(x) => x.sure, (x) => x.all - x.sure]) for (let i = JOBS.length - 1; i >= 0; i -= 1) for (const t of [0, 1, 2]) {
    const g = posts[i].filter((x) => x.t === t); const sum = g.reduce((n, x) => n + x.full * of(x), 0); if (sum <= EPS) continue;
    const ratio = Math.min(1, above(i) / sum); draw(i, sum * ratio); for (const x of g) x.got += of(x) * ratio;
  }
  JOBS.forEach((k, i) => {
    const used = posts[i].reduce((n, x) => n + x.full * x.got, 0); if (pass === 0) F.jobs[k].need = posts[i].reduce((n, x) => n + x.full * x.all, 0);
    F.jobs[k].used = used; F.jobs[k].have = used + above(i); for (const x of posts[i]) staff.set(x.b.id, x.got >= x.all - 1e-9 ? 1 : x.got);
  });
}

const SOFT = { dechets: 1, entretien: 1 }; // ces deux services n'arrêtent rien : l'un salit la ville, l'autre use les machines
// Partage des services, comme celui des équipes : foyers et vivres d'abord et à égalité, puis le reste à parts égales.
/** Qui rend chaque service et qui s'en sert : la même liste pour toutes les passes d'un calcul. */
function servers(S, list) {
  const old = memo?.get(list); if (old) return old; const out = {}; for (const k of SERVICE_KEYS) out[k] = { users: [], vital: [], give: [] };
  for (const b of list) { const d = def(b); if (d.use) for (const k in d.use) if (d.use[k] && out[k]) { out[k].users.push(b); if (d.essential) out[k].vital.push(b); } const s = servOf(S, b); const wet = spec(b, 'irrigue'); if (s && out[s.k]) out[s.k].give.push([b, s.k === 'eau' && wet ? [s.q, 30 * outOf(b)] : [s.q]]); if (wet && s?.k !== 'eau') out.eau.give.push([b, [0, 30 * outOf(b)]]); }
  for (const k of SERVICE_KEYS) { out[k].rest = out[k].users.filter((b) => !def(b).essential); out[k].use = new Map(out[k].users.map((b) => [b, useOf(S, b, k)])); } memo?.set(list, out); return out;
}
function services(S, F, list, hab, load, staff, serv, pass, must, m) {
  serv.clear(); F.serv ||= {}; const free = S.relief > 0;
  // Un foyer en recul garde le besoin de son niveau acquis, sinon il oscillerait entre deux niveaux.
  const ev = eventNow(S); const folk = [0, 0, 0, 0]; for (const b of S.buildings) if (def(b).homes) folk[(b.lvl || 1) - 1] += homesOf(b) * S.occ * keepOf(S, (b.lvl || 1) - 1);
  const who = servers(S, list);
  for (const k of SERVICE_KEYS) {
    if (k === 'courant') { current(S, F, list, folk, load, staff, serv, pass, must, m, free); continue; }
    const d = SERVICES[k]; let cap = d.base * (k === 'eau' ? trait(S, k) : 1); const W = who[k]; for (const [b, [q, wet]] of W.give) { cap += q * (staff.get(b.id) ?? 1); if (wet) cap += wet; }
    const home = folk.reduce((n, h, i) => n + h * d.person[i], 0) * (k === 'eau' ? ev?.water || 1 : 1); const users = W.users; const full = new Map(); const firm = new Map(); for (const b of users) { const x = load(b); full.set(b, x); firm.set(b, Math.min(x, must(b))); } const all = (b) => full.get(b); const sure = (b) => firm.get(b); const part = SOFT[k] ? sure : all; const sum = (g, of = part) => { let n = 0; for (const b of g) n += W.use.get(b) * of(b); return n; };
    const need = home + sum(users); const first = home + sum(W.vital, sure); let left = cap; const cov = free || first < EPS ? 1 : Math.min(1, cap / first);
    // Les déchets se partagent entre tous et ne freinent jamais une usine : ils salissent la ville.
    const out = { cap, need: pass ? F.serv[k].need : need, home, load: cap > EPS ? Math.min(1, need / cap) : 0, cov: SOFT[k] ? (free || need < EPS ? 1 : Math.min(1, cap / need)) : cov };
    F.serv[k] = out; if (SOFT[k] || free) continue;
    const got = new Map();
    for (const of of [sure, (b) => all(b) - sure(b)]) for (const vital of [true, false]) {
      const g = vital ? W.vital : W.rest; const q = sum(g, of) + (vital && of === sure ? home : 0); const ratio = q > EPS ? Math.min(1, Math.max(0, left) / q) : 1; left -= q * ratio;
      for (const b of g) got.set(b, (got.get(b) || 0) + of(b) * ratio);
    }
    for (const [b, v] of got) if (v < all(b) - 1e-9 && (!serv.has(b.id) || v < serv.get(b.id).v)) serv.set(b.id, { v, k });
  }
}

/** Matières qui nourrissent les centrales en place, et tout ce qu'il faut pour les faire. */
function feeding(rs) { const all = new Set(rs); for (const r of all) for (const d of Object.values(BUILDINGS)) if (d.out?.[r]) for (const x of Object.keys(d.in || {})) all.add(x); return all; }
/** Panneaux posés sur les toits : un peu de courant le jour, sans prendre de place. */
export const roofOf = (S) => (S.techs?.includes('toits_sol') ? S.buildings.reduce((n, b) => n + (b.type === 'residence' && !b.far ? 0.9 * (b.size || 1) : 0), 0) : 0);
/** Le courant : ce que chaque centrale peut donner à cet instant, combustible compris, puis le partage. */
function current(S, F, list, folk, load, staff, serv, pass, must, m, free) {
  S.grid ??= newGrid(); const d = SERVICES.courant; const ev = eventNow(S); const hour = hourOf(S); const plants = []; const cells = []; const roof = roofOf(S); const sunny = roof * sunAt(hour); const sky = (k) => 1 + (k === 'vent' || k === 'riviere' || k === 'soleil' ? Math.max(-0.9, k === 'soleil' && S.perk?.soleil < 0 ? 0 : S.perk?.[k] || 0) : 0); const fuels = {}; let mean = d.base + roof * 0.36; let warm = 0;
  for (const b of list) {
    const c = storageOf(b); if (c) { const w = staff.get(b.id) ?? 1; cells.push({ size: c.size, rate: c.rate * w }); } const s = servOf(S, b); if (s?.k !== 'courant' || lawStops(S, b.type)) continue;
    let q = s.q * (staff.get(b.id) ?? 1) * Math.min(1, serv.get(b.id)?.v ?? 1) * (def(b).use?.entretien ? wearOf(b) : 1); if (def(b).source === 'dechets') q *= Math.min(1, F.serv.dechets ? F.serv.dechets.need / 20 : 1); if (def(b).waste && !(safeCap(S) - S.stock.usee > 0.01)) q = 0;
    const u = fuelOf(S, b); if (u) { u.q *= q / s.q; (fuels[u.r] ||= { q: 0, list: [] }).q += u.q; } if (spec(b, 'chaleur')) warm += 60 * outOf(b);
    const p = { b, q: q * sourceNow(S, b) * (def(b).source === 'soleil' ? solarCut(S) : sky(def(b).source)), mean: q * sourceMean(b) * sky(def(b).source), u }; if (u) fuels[u.r].list.push(p); plants.push(p);
  }
  const dry = {}; for (const [r, f] of Object.entries(fuels)) { const v = f.q > EPS ? Math.min(1, (S.stock[r] / m + F.r[r].cap * 0.95) / f.q) : 1; if (v < 0.999) { dry[r] = { v }; for (const p of f.list) { p.q *= v; p.mean *= v; } } }
  for (const p of plants) mean += p.mean;
  const person = folk.reduce((n, h, i) => n + h * d.person[i], 0) + civilPower(S) + pactPower(S) + grandPower(S); const flat = Math.max(person * 0.4, person * (1 - perk(S, 'conso')) * trait(S, 'froid') * natHome(S) * (ev?.power || 1) - warm); const home = flat * homeCurve(hour); const users = list.filter((b) => def(b).use?.courant && !def(b).soft); const extra = list.filter((b) => def(b).soft);
  const asks = Object.fromEntries(GROUPS.map((g) => [g, [0, 0]])); asks.maisons[0] = home; asks.usines[0] = centreNeed(S); const sure = (b) => Math.min(load(b), must(b));
  // Une mine qui nourrit une centrale est servie avant tout le monde : sinon la panne s'entretient toute seule.
  const chain = feeding(Object.keys(fuels)); let first = 0; const feeds = new Set(users.filter((b) => Object.keys(def(b).out || {}).some((r) => chain.has(r)))); for (const b of feeds) first += useOf(S, b, 'courant') * load(b);
  for (const b of users) { if (feeds.has(b)) continue; const g = asks[groupOf(def(b))]; const u = useOf(S, b, 'courant'); g[0] += u * sure(b); g[1] += u * (load(b) - sure(b)); }
  if (!S.land && S.prep == null && S.feedSite && !S.siteFar && S.stage >= 3 && stageOf(S) && Object.keys(stageOf(S).need).some((r) => stageLeft(S, r) > 0.01)) asks.chantier[0] = SITE_POWER * Math.min(S.stage, 12);
  const cap = d.base + sunny + plants.reduce((n, p) => n + p.q, 0); const rest = GROUPS.reduce((n, g) => n + asks[g][0] + asks[g][1], first); const giant = wantCharge(S, cap - rest); asks.chantier[1] += giant; // batteries géantes d'ITER
  const P = dispatch(S, { plants, asks, first, soft: extra.reduce((n, b) => n + useOf(S, b, 'courant') * load(b), 0), base: d.base + sunny, m, cells });
  if (giant > EPS) { P.giant = P.got.chantier[1]; P.short = Math.max(0, P.short - (giant - P.giant)); } P.fuel = {}; for (const [r, f] of Object.entries(fuels)) { const q = f.list.reduce((n, p) => n + p.u.q * (dry[r]?.v ?? 1) * (P.load.get(p.b.id) || 0), 0); if (q > EPS) P.fuel[r] = q; }
  const flatNeed = P.need - giant - home + flat; Object.assign(P, { hour, sun: sunAt(hour), wind: windOf(S), price: powerPrice(S), mean, meanNeed: pass ? F.power.meanNeed : flatNeed, asks, dry, avail: new Map(plants.map((p) => [p.b.id, p.q])), line: lineCap(S), help: S.grid.buy ? lineCap(S) : 0 });
  asks.chantier[1] -= giant; P.got.chantier[1] -= P.giant || 0; P.groups = Object.fromEntries(GROUPS.map((g) => { const n = asks[g][0] + asks[g][1]; return [g, { need: n, got: P.got[g][0] + P.got[g][1], v: free || n < EPS ? 1 : (P.got[g][0] + P.got[g][1]) / n }]; })); F.power = P;
  F.serv.courant = { cap: P.ready, need: pass ? F.serv.courant.need : P.need, home, load: 1, cov: P.groups.maisons.v };
  if (!free && P.short > EPS) for (const b of users) { if (feeds.has(b)) { const v = load(b) * P.firstGot; if (v < load(b) - 1e-9) serv.set(b.id, { v, k: 'courant' }); continue; } const g = groupOf(def(b)); const x = sure(b); const y = load(b) - x; const r0 = asks[g][0] > EPS ? P.got[g][0] / asks[g][0] : 1; const r1 = asks[g][1] > EPS ? P.got[g][1] / asks[g][1] : 1; const v = x * r0 + y * r1; if (v < load(b) - 1e-9 && (!serv.has(b.id) || v < serv.get(b.id).v)) serv.set(b.id, { v, k: 'courant' }); }
  const w = P.soft > EPS ? P.softGot / P.soft : 1; if (w < 1 - 1e-9) for (const b of extra) { const v = load(b) * w; if (!serv.has(b.id) || v < serv.get(b.id).v) serv.set(b.id, { v, k: 'surplus' }); }
}
const SITE_POWER = 3; // courant du chantier, par étape déjà franchie

/** Ce qui manque à un territoire dirigé par le joueur pour nourrir ses usines de pièces (trois minutes d'avance). */
export function shortOf(L) {
  const goal = {}; for (const b of L.buildings) if (def(b).land && !def(b).nation && running(b)) for (const [r, q] of Object.entries(def(b).in)) goal[r] = (goal[r] || 0) + q * pace(L, b) * 3;
  return Object.fromEntries(Object.entries(goal).map(([r, q]) => [r, Math.min(roomFor(L, r), Math.max(0, q - L.stock[r]))]).filter(([, q]) => q > 0.05));
}

export const essentialWorkers = (S, k = 'o') => S.buildings.filter((b) => def(b).essential && running(b)).reduce((n, b) => n + (jobsOf(S, b)[k] || 0), 0);

/** Quelqu'un fournit-il ce bien ? Une fabrique en marche, ou l'achat automatique : un vieux stock ne suffit pas. */
const supplied = (S, F, r) => S.autobuy?.[r] > 0 || F.r[r].cap > 0;
/** Pourquoi une résidence ne passe pas au métier suivant (null si tout est réuni). `forced` : demande du joueur. */
export function promotionBlock(S, b, F) {
  const to = b.to || b.lvl + 1; if (b.type !== 'residence' || to > JOBS.length) return 'max';
  return b.act < b.lvl ? 'act' : jobBlock(S, F, b.lvl, to, homesOf(b));
}
/** Ce qui manque pour que `more` personnes vivent comme le type `to` (1 à 4). `from` : leur type actuel, 0 si elles arrivent en ville. */
export function jobBlock(S, F, from, to, more) {
  if (S.tax[JOBS[to - 1]] > TAX.flee) return 'impots'; for (const n of ['repas', 'eau', 'commerce']) if (S.sat[n] < NEEDS.ok) return n;
  const P = SERVICES.courant.person; if (!(S.relief > 0) && F.power.mean + F.power.help < F.power.meanNeed + more * (P[to - 1] - (from ? P[from - 1] : 0))) return 'courant';
  for (let i = 1; i < to; i += 1) for (const n of WANTS[i]) { if (n === 'courant') continue; if (!F.care[n] && !supplied(S, F, n)) return n; if (F.care[n] ? F.care[n].cap < F.care[n].need + (i >= from ? more : 0) - 1e-6 : S.sat[n] < NEEDS.ok || (S.stock[n] < 4 && F.r[n].made < F.r[n].demand + 0.05)) return n; }
  return null;
}
/** Satisfaction la plus basse parmi les besoins d'un métier (1 à 4). */
export const vitalOf = (S, cls) => Math.min(...WANTS.slice(0, cls).flat().map((n) => S.sat[n]));

/** Pendant une absence, ni défi ni client convoité n'avance. */
function wait(S, dt) { const M = S.mayors; if (!M) return; if (M.race?.end) M.race.end += dt; else if (M.race) M.race.till += dt; if (M.covet) M.covet.end += dt; if (M.crisis) M.crisis.end += dt; }
const push = (ev, type, data = {}) => { ev.push({ type, ...data }); };

/** Fait avancer la partie de `dt` secondes simulées et renvoie les évènements marquants. */
export function step(S, dt = 1, opts = {}) {
  if (S.focus && S.lands?.[S.focus] && S.partners[S.focus]?.mode === 'self') return visitStep(S, S.focus, dt, opts);
  const ev = []; const away = !!opts.away; const m = dt / 60; const F = compute(S, dt, { essentialOnly: opts.essentialOnly });
  for (const r of RES_KEYS) S.stock[r] = Math.max(0, F.stock[r]);
  S.time += dt; S.pr += F.pr * m; if (S.flags?.vide && F.popMax) S.camp = Math.max(0, (S.camp ?? CAMP.time) - dt); // vivres des premiers habitants
  const cash = away ? Math.max(0, F.net) : F.net;
  if (F.money.repay) S.advance = Math.max(0, S.advance - F.money.repay * m);
  power(S, F, dt, m, away, ev);
  lend(S, m, dt, away, (type) => push(ev, type)); if (S.grace && !away && (S.grace -= dt) <= 0) { delete S.grace; settleHaul(S); push(ev, 'delai_fin'); }
  S.credits = Math.max(0, S.credits + cash * m); // sous zéro, le fonds de continuité couvre les services vitaux

  // Chantier et commandes : ce qui a quitté le stock est reçu dans le même pas
  for (const r of RES_KEYS) {
    const c = (F.r[r].use.chantier || 0) * m; if (c > 0) S.site[r] = (S.site[r] || 0) + Math.min(c * (1 + Math.max(0, perk(S, 'chantier'))), Math.max(c, stageLeft(S, r)));
    let q = (F.r[r].use.commande || 0) * m;
    for (const o of S.orders) if (q > 0 && o.on && o.res === r) { const x = Math.min(q, o.qty - o.got); o.got += x; q -= x; }
    if (!F.r[r].abroad) S.made[r] = (S.made[r] || 0) + F.r[r].made * m;
  }
  if (!S.land) { fretTick(S, dt, F.load, ev); pactsTick(S, dt, ev, away); grandTick(S, dt, F.grand, ev, away); if (!away) rehearsalTick(S, ev); market(S, F, dt); deliver(S, F, dt, m, away, ev); }
  if (!S.land) civilTick(S, F, dt, ev);
  const st = stageOf(S);
  if (S.land) nationTick(S, dt, ev, away);
  else if (st?.ch) { // projet : la condition doit être tenue pendant un certain temps ; diriger soi-même le pays va deux fois plus vite
    if ((S.hold || 0) < st.hold && !(st.ch === 'demontage' && S.siteFar)) { S.flow = F; if (meets(S, st).every((c) => c.ok)) { const quick = st.ch === 'demontage' ? (robotsOn(S) ? ROBOTS.speed : 1) * pilotGain(S) * paceNow(S) : 1; S.hold = Math.min(st.hold, (S.hold || 0) + dt * quick * (placeOf(S, st) === S ? 1 : 2)); if (st.ch === 'demontage') wasteStep(S, st.id, dt * quick, (r) => capFor(S, r) - S.stock[r]); } }
    if (S.hold >= st.hold && Object.keys(st.need).every((r) => stageLeft(S, r) < 1e-6)) { S.done.push(st.id); S.project = null; S.site = {}; S.hold = 0; S.credits += st.credits; S.pr += st.pr; S.perk = perksOf(S); push(ev, 'projet', { id: st.id, credits: st.credits, pr: st.pr }); note(S, 'projet', st.id); }
  } else if (S.prep != null) {
    if (st && Object.keys(st.need).every((r) => stageLeft(S, r) < 1e-6)) { S.site = {}; S.paid = false; if (S.prep + 1 < PREP.length) S.prep += 1; else { delete S.prep; delete S.paid; } push(ev, 'travaux', { id: st.id }); }
  } else if (st && Object.keys(st.need).every((r) => stageLeft(S, r) < 1e-6) && serviceReady(S, st)) {
    S.stage += 1; S.site = {}; S.credits += st.credits; S.pr += st.pr; push(ev, 'jalon', { id: st.id, credits: st.credits, pr: st.pr }); note(S, 'jalon', st.id); openIter(S);
  }
  if (st && !S.land && !st.ch && S.prep == null && S.stage >= 4 && stageOf(S) === st) quarter(S, st, ev);
  if (S.decom && !S.land) haul(S, dt, ev, away); if (!S.land) startupsTick(S, F, dt, ev, away);
  for (const o of S.orders.filter((x) => x.on && x.got >= x.qty - 1e-6)) { S.credits += o.credits; S.ordersDone += 1; push(ev, 'commande', { res: o.res, credits: o.credits }); S.orders.splice(S.orders.indexOf(o), 1); }
  if (S.redress > 0) { S.redress -= dt; if (S.redress <= 0) { S.redress = 0; S.credits += MODES[S.mode].redress; push(ev, 'redressement', { credits: MODES[S.mode].redress }); } }

  // Besoins : une baisse est progressive, une correction se voit tout de suite. Rien ne se dégrade pendant une absence.
  const k = Math.min(1, dt / NEEDS.smooth);
  for (const n of Object.keys(S.sat)) { const v = S.sat[n] + (F.cov[n] - S.sat[n]) * k; S.sat[n] = away || F.cov[n] > S.sat[n] ? Math.max(S.sat[n], F.cov[n]) : v; }
  if (S.relief > 0 && !away) { S.relief = Math.max(0, S.relief - dt); if (!S.relief) push(ev, 'provisoire'); }
  const vital = Math.min(S.sat.repas, S.sat.eau); const { stay, leave } = MODES[S.mode]; const goal = vital >= NEEDS.ok ? 1 : stay + (1 - stay) * (vital / NEEDS.ok); const occ = S.occ + (goal - S.occ) * Math.min(1, dt / leave);
  S.occ = away ? Math.max(S.occ, occ) : occ; if (goal === 1 && S.occ > 0.995) S.occ = 1; if (S.occ >= 0.98) S.going = false; else if (!away && !S.going && S.mode === 'expert' && S.occ < 0.85) { S.going = true; push(ev, 'depart', { res: S.sat.repas < S.sat.eau ? 'repas' : 'eau' }); }
  if (!away) { leaving(S, F, dt, ev); recover(S, F, ev); }
  wear(S, F, m, away); groveTick(S, m, (b) => (F.b.get(b.id)?.x || 0) * b.trees * 8);
  if (!away) { people(S, F, dt, ev); S.flow = F; if (!S.slot?.startsWith('essai')) growTown(S, dt, (type, data) => push(ev, type, data)); }
  if (!S.land) { S.flow ??= F; const rand = () => { S.dice = (S.dice || 0) + 1; return rng(S.seed + 7919 * S.dice)(); }; study(S, dt, rand, ev); if (away) { if (S.ask) S.ask.at += dt; if (S.play) S.play.end += dt; wait(S, dt); } else { S.flow = F; mood(S, F, dt, ev); if (!S.slot?.startsWith('essai')) moments(S, st?.need, rand, ev); mayors(S, dt, rand, ev); } chiefs(S, F, dt, ev); if (S.time - (S.moveAt ?? -99) >= 10) { S.moveAt = S.time; const v = S.buildings.some((b) => BUILDINGS[b.type].ride) || Object.keys(S.roadKinds || {}).length ? riders(S, liveIn, 1 + perk(S, 'trajets')).cov : 0; S.move = v; }
    if (!away) { seasons(S, F, ev); merchants(S, F, ev); } trade(S, F, dt, m, opts, ev); }

  // Trésorerie vide et solde négatif : on met en veille l'activité non essentielle la plus coûteuse, une à la fois.
  if (!away && S.credits <= 0 && F.net < 0 && S.time - (S.lastSusp || 0) >= 3) {
    const b = S.buildings.filter((x) => running(x) && !def(x).essential && !def(x).homes).sort((a, z) => (F.b.get(z.id)?.cost || 0) - (F.b.get(a.id)?.cost || 0))[0];
    if (b) { b.susp = true; S.lastSusp = S.time; push(ev, 'veille', { id: b.id, building: b.type }); }
  }
  // Mode Exigeant : une caisse vide trop longtemps finit en faillite, après deux avertissements.
  if (!S.land) { if (away) { cyclesWait(S, dt); politicsWait(S, dt); } else { const rand = () => { S.dice = (S.dice || 0) + 1; return rng(S.seed + 7919 * S.dice)(); }; cycles(S, F, dt, m, rand, ev); politics(S, F, dt, rand, ev); works(S, dt, ev); } }
  if (!away && !S.land && S.mode === 'expert') {
    const before = S.broke || 0; S.broke = S.credits <= 0 && F.net < 0 ? before + dt : Math.max(0, before - dt * 3);
    for (const at of [MONEY.broke * 0.3, MONEY.broke * 0.7]) if (before < at && S.broke >= at) push(ev, 'alerte_faillite', { min: Math.ceil((MONEY.broke - S.broke) / 60) }); if (before < MONEY.broke && S.broke >= MONEY.broke) push(ev, 'faillite');
  }
  if (!S.study) for (const id of Object.keys(TECHS)) if (!TECHS[id].fam && !S.seenTech.includes(id) && !has(S, id) && TECHS[id].if(S) && !(TECHS[id].x && has(S, TECHS[id].x)) && [TECHS[id].after].flat().every((a) => !a || has(S, a)) && S.pr >= TECHS[id].pr) { S.seenTech.push(id); push(ev, 'recherche', { id }); }
  if (S.time - (S.lastHist ?? -60) >= 30) { S.lastHist = S.time; S.hist.push([Math.round(S.time), Math.round(S.credits), Math.round(F.net), F.pop]); if (S.hist.length > 120) S.hist.shift(); }
  S.flow = F;
  return ev;
}

/** Petites étapes au milieu des longues : chaque quart livré paie un peu et se fête. */
function quarter(S, st, ev) {
  const l = Object.keys(st.need); const q = Math.floor((l.reduce((n, r) => n + 1 - stageLeft(S, r) / st.need[r], 0) / l.length) * 4 + 1e-6); if (S.quart?.[0] !== S.stage) S.quart = [S.stage, S.stage === S.skip ? q : 0]; if (q <= S.quart[1] || q > 3) return;
  S.quart[1] = q; const credits = Math.round((st.credits * 0.06) / 50) * 50; S.credits += credits; S.pr += Math.round(st.pr * 0.06); ev.push({ type: 'palier', q, credits });
}
/** Dès que la ville peut nourrir et servir tout le monde, les habitants et les niveaux perdus reviennent d'un coup.
 *  On le vérifie sur la ville pleine : sinon elle se remplirait puis se viderait sans fin. */
function recover(S, F, ev) {
  const lost = S.buildings.filter((b) => b.act && b.act < b.lvl); if ((S.occ >= 1 && !lost.length) || Math.min(F.cov.repas, F.cov.eau) < NEEDS.ok) return;
  const full = fork(S, { occ: 1, stock: { ...S.stock, repas: Math.min(S.stock.repas, reserveOf(S, 'repas')) }, buildings: S.buildings.map((b) => (lost.includes(b) ? { ...b, act: b.lvl } : b)) }); const T = compute(full);
  if (T.power.mean + T.power.help < T.power.meanNeed && lost.length || T.r.repas.made < T.r.repas.demand - 0.05 || Math.min(T.cov.repas, T.cov.eau) < NEEDS.ok || lost.some((b) => WANTS.slice(1, b.lvl).flat().some((n) => T.cov[n] < NEEDS.back || (T.r[n] && T.r[n].made < T.r[n].demand - 0.05)))) return;
  S.occ = 1; S.hunger = 0; S.restore = 0; for (const b of lost) { b.act = b.lvl; push(ev, 'retour', { id: b.id }); }
}
/** Après une décision du joueur : applique tout de suite ce qu'elle corrige, même en pause. */
export function settle(S) { const ev = []; S.flow = compute(S); for (const n of Object.keys(S.sat)) S.sat[n] = Math.max(S.sat[n], S.flow.cov[n] ?? 0); recover(S, S.flow, ev); S.flow = compute(S); return ev; }

/** Un métier trop taxé, ou sans travail trop longtemps, s'en va peu à peu. Il revient dès que la cause disparaît. */
function leaving(S, F, dt, ev) {
  const M = MODES[S.mode]; const full = [0, 0, 0, 0]; for (const b of S.buildings) if (def(b).homes) full[(b.act || 1) - 1] += homesOf(b);
  const own = full.map((n) => n * PEOPLE.work); const idle = idleOf(S, own, JOBS.map((k) => F.jobs[k].posts)); const all = idle.reduce((a, b) => a + b, 0); const over = Math.max(0, all - LEAVE.idle - LEAVE.share * own.reduce((a, b) => a + b, 0));
  S.idle = over > 0 && !S.land ? Math.min(M.wait, (S.idle || 0) + dt) : Math.max(0, (S.idle || 0) - dt * 3);
  if (over <= 0) S.fled = false; else if (S.idle >= M.wait) S.fled = true; const floor = F.popMax ? Math.min(1, LEAVE.floor / F.popMax) : 1;
  JOBS.forEach((k, i) => {
    const tax = S.tax[k] > TAX.flee ? 1 - (S.tax[k] - TAX.flee) * M.flee : 1; const work = S.fled && own[i] ? 1 - (over * idle[i]) / all / own[i] : 1; const goal = Math.max(floor, Math.min(tax, work)); const was = keepOf(S, i); if (was === 1 && goal === 1) return;
    let now = was + (goal - was) * Math.min(1, dt / LEAVE.time); if (goal === 1 && now > 0.995) now = 1; S.keep = { ...S.keep, [k]: now };
    if (was >= 0.98 && now < 0.98 && full[i]) push(ev, 'fuite', { job: k, why: tax < work ? 'impots' : 'emploi' });
  });
}
/** Réserves de courant, redémarrage après une coupure, sécurité des réacteurs. */
function power(S, F, dt, m, away, ev) {
  const P = F.power; S.charge = Math.min(P.size, Math.max(0, P.held + P.batt * m * (P.batt > 0 ? LOSS : 1))); S.siteCut = P.groups.chantier.v; if (P.giant) S.iter.charge = Math.min(CELL_MAX, S.iter.charge + P.giant * m);
  for (const b of S.buildings) {
    if (b.free > 0 && !away) { b.free = Math.max(0, b.free - dt); if (!b.free) push(ev, 'fin_libre', { id: b.id }); }
    if (!def(b).use?.courant || def(b).soft || def(b).essential) continue; const c = !away && running(b) && F.b.get(b.id)?.causes.find((x) => x.k === 'courant');
    if (c && c.v < 0.25) b.cold = COLD; else if (b.cold > 0) { b.cold -= dt; if (b.cold <= 0 || away) delete b.cold; }
  }
  const dark = P.groups.maisons.v < 0.5; if (!away && dark !== !!S.dark) { S.dark = dark; if (dark) push(ev, 'noir'); }
  // Sécurité : une fois par demi-heure environ, un réacteur usé ou malchanceux s'arrête tout seul. Il ne se passe rien de grave.
  const n = Math.floor(S.time / CHECK); if (!away && n !== S.checked) { const first = S.checked == null; S.checked = n; if (!first) for (const b of S.buildings) if (def(b).waste && running(b) && F.power.load.get(b.id) > 0) { const R = rng(S.seed + n * 131 + b.id); R(); if (R() < ((b.hp ?? 1) < WEAR.ok ? 0.5 : 0.12)) { b.trip = true; push(ev, 'arret_reacteur', { id: b.id }); } } }
}
const COLD = 20; const CHECK = 1500;
/** Usure selon la production réelle, puis réparations : les machines les plus abîmées d'abord, sans rien demander au joueur. */
function wear(S, F, m, away) {
  const list = S.buildings.filter((b) => def(b).use?.entretien); let pool = F.serv.entretien.cap * m;
  if (!away && !(S.relief > 0)) for (const b of list) b.hp = Math.max(0, (b.hp ?? 1) - useOf(S, b, 'entretien') * (F.b.get(b.id)?.x || 0) * m * WEAR.unit);
  for (const b of list.sort((a, z) => (a.hp ?? 1) - (z.hp ?? 1) || a.id - z.id)) { const miss = (1 - (b.hp ?? 1)) / WEAR.unit; const q = Math.min(miss, pool); if (q > 0) { b.hp = Math.min(1, b.hp + q * WEAR.unit); pool -= q; } }
}

function people(S, F, dt, ev) {
  const homes = S.buildings.filter((b) => b.type === 'residence');
  // Une maison garde toujours son type : si un besoin manque, ses habitants paient moins et sont moins heureux, sans changer de métier.
  for (const b of homes) if (b.act !== b.lvl) b.act = b.lvl;
  // Le type d'une maison ne change que si le joueur a repeint son quartier (`to`) : vers le bas tout de suite, vers le haut quand tout suit.
  for (const b of homes) if (b.to && b.to <= b.lvl) { const was = b.lvl; b.lvl = b.to; b.act = Math.min(b.act, b.lvl); delete b.to; if (was !== b.lvl) push(ev, 'promotion', { id: b.id, to: JOBS[b.lvl - 1] }); }
  const next = homes.find((b) => b.to && !promotionBlock(S, b, F));
  if (next) { S.promo += dt; if (S.promo >= 8) { S.promo = 0; S.flow = F; S.climb = canClimb(S, next); if (S.climb) return; next.lvl = next.to; next.act = next.lvl; delete next.to; push(ev, 'promotion', { id: next.id, to: JOBS[next.lvl - 1] }); } } else { S.promo = 0; S.climb = null; }
}

/** Un marchand accoste de temps en temps avec trois offres, meilleures que le comptoir. */
function merchants(S, F, ev) {
  if (S.stage < MERCHANT.from || !tradeOpen(S)) return; S.nextShop ??= S.time + 240; if (S.merchant) { if (S.time >= S.merchant.end) { S.merchant = null; push(ev, 'marchand_part'); } return; } if (S.time < S.nextShop || !turn(S, 'marchand')) return;
  S.shopCount = (S.shopCount || 0) + 1; const R = rng(S.seed + 977 * S.shopCount); const pick = (l) => l.splice(Math.floor(R() * l.length), 1)[0];
  const mine = RES_KEYS.filter((r) => RES[r].sale && RES[r].rank > 0 && F.r[r].made > 0.3); const lack = RES_KEYS.filter((r) => RES[r].sale && !mine.includes(r) && RES[r].rank <= 1 + Math.floor(S.stage / 4)); const offers = [];
  const add = (k, r) => { if (!r) return; const qty = Math.max(5, Math.round((Math.min(60, RES[r].sale * (3 + R() * 3))) / 5) * 5); offers.push({ k, res: r, qty, credits: Math.max(5, Math.round((qty * RES[r].price * (k === 'sell' ? MERCHANT.sell : MERCHANT.buy)) / 5) * 5) }); };
  add('sell', pick(mine)); add('sell', pick(mine)); add('buy', pick(lack.length ? lack : mine)); if (!offers.length) { S.nextShop = S.time + 300; return; }
  took(S, 'marchand'); S.merchant = { offers, end: S.time + MERCHANT.stay }; S.nextShop = S.merchant.end + MERCHANT.every[0] + R() * (MERCHANT.every[1] - MERCHANT.every[0]); push(ev, 'marchand');
}
/** Évènements doux : annoncés, limités dans le temps, récompensés si la ville a tenu. */
function seasons(S, F, ev) {
  if (S.stage < EVENT.from) return; S.nextEv ??= S.time + 900; const E = S.event;
  if (!E) {
    if (S.time < S.nextEv || !turn(S, 'saison')) return; took(S, 'saison'); const R = rng(S.seed + 131 * ((S.evCount || 0) + 1)); const mild = seasonOf(S); const ids = Object.keys(EVENTS).filter((k) => k !== S.lastEv && !(k === 'canicule' && mild !== 1 && mild !== 0) && !(k === 'froid' && mild !== 3 && mild !== 2)); const id = ids[Math.floor(R() * ids.length)];
    const notice = EVENT.notice * (has(S, 'meteo') ? 2 : 1); S.evCount = (S.evCount || 0) + 1; S.lastEv = id; S.event = { id, at: S.time + notice, end: S.time + notice + EVENT.length, ok: true };
    if (id === 'marche') { const made = RES_KEYS.filter((r) => RES[r].sale && F.r[r].made > 0.5 && RES[r].rank > 0); S.event.res = made[Math.floor(R() * made.length)] || 'mobilier'; } push(ev, 'annonce', { id, res: S.event.res }); return;
  }
  if (S.time < E.at) return; if (!E.on) { E.on = true; push(ev, 'debut', { id: E.id, res: E.res }); }
  const need = EVENTS[E.id].need; if (need && F.cov[need] < NEEDS.ok) E.ok = false;
  if (S.time >= E.end) { const win = !!need && E.ok; const credits = win ? Math.round((300 + F.pop * 8) / 50) * 50 : 0; const pr = win ? 5 + S.stage * 3 : 0; if (win) { S.credits += credits; S.pr += pr; S.held = (S.held || 0) + 1; } S.event = null; const R = rng(S.seed + 57 * S.evCount); S.nextEv = S.time + EVENT.every[0] + R() * (EVENT.every[1] - EVENT.every[0]); push(ev, 'fin', { id: E.id, need, win, credits, pr }); }
}

/** Réglage « pause des autres territoires » (`S.focus` : pays affiché, '' pour Cadarache, null si tout avance) : seul ce pays avance. */
function visitStep(S, land, dt, opts) {
  const ship = {}; for (const [r, q] of Object.entries(shortOf(S.lands[land]))) { const n = Math.min(q, (ORDER_RATE * dt) / 60, Math.max(0, S.stock[r] - (S.aside?.[r] || 0))); if (n > 0) { S.stock[r] -= n; ship[r] = n; } }
  const ev = []; trade(S, { ship: { [land]: ship } }, dt, dt / 60, opts, ev); return ev;
}

/** Échanges automatiques avec les territoires dirigés par le joueur : matières à l'aller, pièces d'ITER au retour. */
function trade(S, F, dt, m, opts, ev) {
  for (const [land, P] of Object.entries(S.partners || {})) {
    if (P.mode !== 'self' || (S.focus != null && S.focus !== land)) continue; const L = S.lands[land];
    for (const [r, q] of Object.entries(F.ship[land] || {})) L.stock[r] += q;
    for (const e of step(L, dt, opts)) if (e.type !== 'recherche') push(ev, e.type, { ...e, land });
    P.avg ||= {}; for (const r of LANDS[land].lines) { const made = L.flow.r[r].made; P.avg[r] = (P.avg[r] || 0) + (made - (P.avg[r] || 0)) * Math.min(1, dt / 300); S.stock[r] += L.stock[r]; S.made[r] = (S.made[r] || 0) + made * m; L.stock[r] = 0; }
  }
}

/** Absence : lots ordinaires seulement, sans crise ni dette. Les activités non couvertes par les recettes attendent. */
export function catchUp(S, seconds) { const run = catching(S, seconds); for (;;) { const x = run.next(); if (x.done) return x.value; } }
/** Le même calcul, morceau par morceau : `yield` donne la part déjà faite, pour que l'écran puisse vivre pendant ce temps. */
export function* catching(S, seconds) {
  const focus = S.focus; S.focus = null; // pendant une absence, tout le monde travaille
  const total = Math.min(8 * 3600, Math.max(0, seconds)); const before = { credits: S.credits, pr: S.pr, stock: { ...S.stock }, stage: S.stage };
  const essentialOnly = compute(S, 5).net < 0; const ev = [];
  const pas = Math.max(5, Math.ceil(total / 720)); // 720 pas au plus : rouvrir le jeu reste rapide, même avec une grande ville
  for (let t = 0; t < total; t += pas) { ev.push(...step(S, Math.min(pas, total - t), { away: true, essentialOnly })); yield Math.min(1, (t + pas) / total); }
  S.focus = focus; S.flow = compute(S);
  return { seconds: total, essentialOnly, events: ev, credits: S.credits - before.credits, pr: S.pr - before.pr, stage: S.stage - before.stage, stock: Object.fromEntries(RES_KEYS.map((r) => [r, S.stock[r] - before.stock[r]]).filter(([, q]) => Math.abs(q) >= 1)) };
}

/** Avance jusqu'au prochain évènement utile (ou jusqu'à ce que `until` soit vrai), 30 minutes simulées au plus. */
export function advance(S, until = () => false, max = 1800) {
  if (until(S)) return { seconds: 0, events: [], reached: true };
  for (let n = 1; n <= max; n += 1) { const ev = step(S, 1); if (ev.length) return { seconds: n, events: ev }; if (until(S)) return { seconds: n, events: [], reached: true }; }
  return { seconds: max, events: [] };
}
