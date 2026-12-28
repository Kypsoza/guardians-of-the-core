// Centrales des pays : un pays à la fois, cinq étapes, une règle propre et un produit que l'on ne fabrique que là.
// Le chantier du pays réutilise les livraisons de Cadarache : stageOf() (economy.js) renvoie natStage() pour un territoire.
// `R` : la partie de Cadarache. `L` : le territoire du pays, avec sa propre horloge L.time. `N` : l'état de la centrale.
import { NATIONS, NATION_KEYS, NAT_STEPS, NATIONS_FOR_END } from './atlas.js';
import { BUILDINGS, RES } from './data.js';
import { compute, capFor, meets, perksOf, stageLeft, running } from './economy.js';
import { canPay, chapterLock, takeLand } from './commands.js';
import { rng } from './world.js';
import { nudge, rivalNow } from './startups.js';
import { note } from './shots.js';

export const newNat = () => ({ now: null, at: {}, done: [], gifts: {}, convoy: null, trips: 0, first: 0 });
export const nationsOpen = (R) => !R.land && R.stage >= 12 && !chapterLock(R, 'projets');
/** État de la centrale du territoire affiché, seulement pendant son chantier. */
export const natOf = (L) => { const M = L.root?.nat; return L.land && M?.now === L.land ? M.at[L.land] : null; };
export const natDone = (R, land) => !!R.nat?.done.includes(land);
const clock = (L) => L.time;
const roll = (L, k) => { const R = rng((L.seed || 1) + 3571 * k + Math.floor(clock(L))); R(); return R; };

// --- Étapes
/** Un ancien projet déjà fini dans ce pays allège le chantier d'un quart. */
export const natHelp = (R, land) => (NATIONS[land].old.some((k) => R.done.includes(k)) ? 0.75 : 1);
const cache = new Map();
export function natNeed(R, land, n) {
  const d = NATIONS[land]; const k = natHelp(R, land); const id = `${land}${n}${k}`; if (!cache.has(id)) { const s = NAT_STEPS[n]; cache.set(id, { ...s, id: s.id, nat: land, n, need: Object.fromEntries(Object.entries(s.need).map(([r, q]) => [r === 'P' ? d.res : r, Math.max(5, Math.round((q * k * (d.more[r] || 1)) / 5) * 5)])) }); }
  return cache.get(id);
}
export function natStage(L) { const N = natOf(L); return N && N.step < NAT_STEPS.length ? natNeed(L.root, L.land, N.step) : null; }
/** Part faite de l'étape en cours, de 0 à 1 : sert au dessin et à la barre du haut. */
export function natPart(L) {
  const st = natStage(L); if (!st) return 0; const l = Object.entries(st.need); const m = l.reduce((n, [r, q]) => n + Math.min(1, (L.site[r] || 0) / q), 0) / l.length; return st.hold ? m * 0.7 + Math.min(1, (L.hold || 0) / st.hold) * 0.3 : m;
}

// --- Règles propres. `LIMIT` : délai chinois. Les durées sont en secondes.
export const LIMIT = 1800; export const QUAKE = { every: [540, 780], warn: 60, max: 3, heal: 240 }; export const FIRM = { cost: 250, mats: { beton: 4 } }; export const MEND = { cost: 200, mats: { beton: 3, outils: 1 } };
export const COLD = { mild: 420, hard: 180, warn: 60 }; export const HEAT = { bois: 30 }; export const WAGON = { every: 120, q: 12 };
export const WET = { dry: 360, rain: 240 }; export const GATES = { garder: { flow: 2, water: 0.75 }, doser: { flow: 8, water: 1 }, ouvrir: { flow: 24, water: 1.3 } }; const RAIN = 26;
export const INVEST = { calme: { cash: 6000, share: 8 }, presse: { cash: 15000, part: 0.25, time: 1500, back: 20000 }, inventeur: { cash: 3000, part: 0.15, pace: 1.3, nudge: 6 } };
export const TOWNS = ['lyon', 'munich', 'milan', 'seville']; export const MAJORITY = 3;
const WISHES = [['bois', 30], ['beton', 30], ['acier', 20], ['repas', 25], ['outils', 12], ['mobilier', 12]];

/** Abîme quelques bâtiments : ils s'arrêtent, puis sont réparés tout seuls ou plus vite en payant. */
function hurt(L, max, ev, why) {
  const R = roll(L, max + (L.buildings.length % 7)); const list = L.buildings.filter((b) => !BUILDINGS[b.type].homes && !BUILDINGS[b.type].fixed && !b.firm && !b.hurt && running(b)); const hit = [];
  for (let i = 0; i < max && list.length; i += 1) { const [b] = list.splice(Math.floor(R() * list.length), 1); if (i && R() < 0.35) continue; b.hurt = clock(L) + QUAKE.heal; hit.push(b.id); } ev.push({ type: 'nat_abime', why, n: hit.length, id: hit[0] }); return hit.length;
}
const RULES = {
  chine: { step(N, L) { N.due = clock(L) + LIMIT; N.told = false; }, tick(N, L, ev) { if (!N.told && clock(L) > N.due) { N.told = true; N.late = (N.late || 0) + 1; nudge(L.root, 8); ev.push({ type: 'nat_retard' }); } } },
  japon: {
    start(N, L) { N.next = clock(L) + 420; },
    tick(N, L, ev) { if (!N.warned && clock(L) > N.next - QUAKE.warn) { N.warned = true; ev.push({ type: 'nat_seisme_avant' }); } if (clock(L) > N.next) { const r = roll(L, 11)(); N.next = clock(L) + QUAKE.every[0] + r * (QUAKE.every[1] - QUAKE.every[0]); N.warned = false; ev.push({ type: 'nat_seisme' }); hurt(L, QUAKE.max, ev, 'seisme'); } },
  },
  coree: { tick(N, L, ev, dt) { const P = L.flow?.power; if (!P) return; N.q = qualityOf(L); const r = NATIONS.coree.res; if (P.short > 0.5 && L.stock[r] >= 1) { N.bad = (N.bad || 0) + dt; if (N.bad > 10 && clock(L) - (N.lost ?? -999) > 120) { N.lost = clock(L); N.bad = 0; const q = Math.min(3, Math.floor(L.stock[r])); L.stock[r] -= q; ev.push({ type: 'nat_lot', n: q }); } } else N.bad = 0; } },
  russie: {
    start(N, L) { N.cold = clock(L) + COLD.mild; N.wagon = clock(L) + 60; },
    tick(N, L, ev) {
      const t = clock(L); if (!N.on && !N.warned && t > N.cold - COLD.warn) { N.warned = true; ev.push({ type: 'nat_froid_avant' }); }
      if (!N.on && t > N.cold) { N.on = true; N.end = t + COLD.hard; ev.push({ type: 'nat_froid' }); } if (N.on && t > N.end) { N.on = false; N.warm = false; N.warned = false; N.cold = t + COLD.mild; ev.push({ type: 'nat_redoux' }); }
      N.frozen = !!N.on && (L.flow?.power?.groups.maisons.v ?? 1) < 0.95;
      if (t > N.wagon) { N.wagon = t + WAGON.every; const q = Math.min(WAGON.q, Math.max(0, capFor(L, 'usee') - L.stock.usee)); L.stock.usee += q; N.wait = q < 1; if (q >= 1 && !N.saw) { N.saw = true; ev.push({ type: 'nat_wagon' }); } }
    },
  },
  inde: {
    start(N, L) { N.level = 50; N.gate = 'doser'; N.turn = clock(L) + WET.dry; N.rain = false; },
    tick(N, L, ev, dt) {
      if (clock(L) > N.turn) { N.rain = !N.rain; N.turn = clock(L) + (N.rain ? WET.rain : WET.dry); ev.push({ type: N.rain ? 'nat_mousson' : 'nat_sec' }); }
      N.level = Math.max(0, N.level + ((N.rain ? RAIN : 0) - GATES[N.gate].flow) * dt / 60); if (N.level > 100) { N.level = 65; hurt(L, 2, ev, 'crue'); }
    },
  },
  usa: { step(N) { N.inv = null; }, end(N, L, ev) { const v = INVEST[N.inv]; if (N.inv === 'presse' && clock(L) > N.due) { const q = Math.min(v.back, Math.max(0, L.root.credits - 2000)); L.root.credits -= q; ev.push({ type: 'nat_rembourse', credits: q }); } if (v?.share) N.share = (N.share || 0) + v.share; } },
  allemagne: {
    step(N, L) {
      const R = roll(L, 40 + N.step); N.asks = {}; for (const k of TOWNS) { const kind = R(); const more = 1 + (N.sulk?.[k] || 0) * 0.3; if (kind < 0.62) { const [r, q] = WISHES[Math.floor(R() * WISHES.length)]; N.asks[k] = { r, q: Math.round((q * more * (1 + N.step * 0.15)) / 5) * 5 || 5 }; } else if (kind < 0.85) N.asks[k] = { cr: Math.round((1800 * more * (1 + N.step * 0.3)) / 100) * 100 }; else N.asks[k] = { pr: Math.round((45 * more) / 5) * 5 }; }
    },
    end(N, L, ev) { N.sulk ||= {}; const no = TOWNS.filter((k) => !N.asks[k].ok); for (const k of TOWNS) N.sulk[k] = N.asks[k].ok ? 0 : (N.sulk[k] || 0) + 1; if (!no.length) { L.root.pr += 60; ev.push({ type: 'nat_unanime' }); } },
  },
};
/** Qualité du courant pour les puces : pleine à partir de 20 % de marge. */
export function qualityOf(L) { const P = L.flow?.power; if (!P) return 1; const m = P.need > 0.1 ? P.ready / P.need : 2; return Math.min(1, Math.max(0.25, (m - 0.9) / 0.3)); }
export const votes = (N) => TOWNS.filter((k) => N.asks?.[k]?.ok).length;
/** Ce qui retient les livraisons au chantier du pays, ou ''. */
export function natWait(L) { const N = natOf(L); if (!N) return ''; if (L.land === 'usa' && !N.inv) return 'investisseur'; if (L.land === 'allemagne' && votes(N) < MAJORITY) return 'vote'; if (N.frozen) return 'gel'; return ''; }
export const natCut = (S) => (S.land && natWait(S) ? 0 : 1);
export function natPace(S, b) {
  if (!S.land) return 1; const N = natOf(S); const d = BUILDINGS[b.type]; let k = d.nation ? 1 + 0.1 * Object.values(S.root.nat?.gifts || {}).filter((g) => g === 'who').length : 1; if (!N) return k;
  if (N.night && d.out) k *= 1.2; if (d.nation && S.land === 'coree') k *= N.q ?? 1; if (d.nation && N.inv === 'inventeur') k *= INVEST.inventeur.pace; return k;
}
export const natCost = (S) => (S.land && natOf(S)?.night ? 1.3 : 1);
export function natTrait(S, k) { const N = S.land === 'inde' && k === 'eau' ? natOf(S) : null; return N ? (N.level <= 0.01 ? 0.55 : GATES[N.gate].water) : 1; }
/** Un coup de froid demande plus de courant aux maisons ; chauffer avant l'adoucit. */
export const natHome = (S) => { const N = S.land === 'russie' ? natOf(S) : null; return N?.on ? (N.warm ? 1.2 : 1.7) : 1; };

/** Avantages gagnés dans les pays finis : la technologie, ou le style de maisons qui plaît à tous. */
export function natPerks(R) { const M = R.nat; if (!M) return []; const out = M.done.map(() => ({ courant: 0.03 })); for (const [k, g] of Object.entries(M.gifts)) out.push(g === 'tech' ? NATIONS[k].tech : g === 'style' ? { joie: 4, foyers: 0.04 } : {}); return out; }

// --- Une seconde de chantier
export const PAY = { step: 4000, pr: 80, end: 30000, endPr: 500, first: 20000, medal: 5000 };
function open(L, N) { N.from = clock(L); L.site = {}; L.hold = 0; RULES[L.land].step?.(N, L); }
export function nationTick(L, dt, ev, away) {
  const R = L.root; const N = natOf(L); if (!N) return; for (const b of L.buildings) if (b.hurt && clock(L) > b.hurt) delete b.hurt;
  const C = R.nat.convoy; if (C && C.land === L.land && R.time >= C.at) { const room = Math.max(0, capFor(L, C.r) - L.stock[C.r]); const st0 = natStage(L); const site = Math.min(C.q, st0 ? stageLeft(L, C.r) : 0); if (site) L.site[C.r] = (L.site[C.r] || 0) + site; const x = Math.min(C.q - site, room); L.stock[C.r] += x; R.stock[C.r] += C.q - site - x; ev.push({ type: 'nat_convoi', r: C.r, q: site + x }); R.nat.convoy = null; R.nat.rest = R.time + CONVOY.rest; }
  if (away) { for (const k of ['due', 'next', 'cold', 'end', 'wagon', 'turn']) if (N[k]) N[k] += dt; } else RULES[L.land].tick?.(N, L, ev, dt); // pendant une absence, aucune règle ne frappe
  const st = natStage(L); if (!st) return; const full = Object.keys(st.need).every((r) => stageLeft(L, r) < 1e-6);
  if (st.hold && L.hold < st.hold && meets(L, st).every((c) => c.ok)) L.hold = Math.min(st.hold, L.hold + dt);
  if (!full || (st.hold && L.hold < st.hold)) return;
  RULES[L.land].end?.(N, L, ev); const good = L.land === 'chine' && clock(L) <= N.due; const credits = stepPay(R, good, N); N.step += 1; if (N.step < NAT_STEPS.length) { open(L, N); ev.push({ type: 'nation', n: N.step, id: st.id, credits, good }); return; }
  R.nat.now = null; N.end = R.time; N.spent = Math.round(clock(L) - N.t0); L.site = {}; L.hold = 0; delete L.event; for (const b of L.buildings) delete b.hurt; finishNation(R, L.land, N, ev);
}
/** Prime d'une phase, avec la médaille d'une livraison à temps. */
export function stepPay(R, good, N) { const credits = PAY.step + (good ? PAY.medal : 0); if (good) N.medals = (N.medals || 0) + 1; R.credits += credits; R.pr += PAY.pr; return credits; }
/** Centrale allumée, une seule fois par pays : prime, cadeau à choisir, et peut-être la fin du jeu. */
export function finishNation(R, land, N, ev) {
  if (natDone(R, land)) return; const first = !R.nat.beaten; const win = Math.round((PAY.end * (1 - (N.share || 0) / 100)) / 100) * 100 + (first ? PAY.first : 0); R.nat.beaten = false; R.credits += win; R.pr += PAY.endPr; R.nat.done.push(land); if (R.nat.pick) (R.nat.picks ||= []).push(land); else R.nat.pick = land; R.perk = perksOf(R); note(R, 'nation', land); ev.push({ type: 'centrale', at: land, credits: win, first, last: R.nat.done.length === NATIONS_FOR_END });
}

// --- Actions du joueur
const no = (error, data) => ({ error, ...data }); const again = (L) => { L.flow = compute(L); L.root.flow = compute(L.root); return { ok: true }; };
export function nationState(R, land) { if (natDone(R, land)) return 'fini'; if (R.nat?.now === land || (R.nationalContracts?.[land] && !R.nationalContracts[land].done)) return 'cours'; return !nationsOpen(R) || (R.nat?.now && !R.partners[land]?.fret) ? 'ferme' : 'pret'; }
/** Commence la centrale d'un pays : on y trouve une petite ville déjà en marche, ou la sienne si on l'a déjà dirigée. */
export function startNation(R, land) {
  if (!NATIONS[land] || nationState(R, land) !== 'pret' || R.partners[land]?.fret || R.nat?.now) return no('type'); const M = (R.nat ||= newNat()); for (const k of M.done) if (R.partners[k]?.mode === 'self') R.partners[k].mode = 'dir'; // les villes finies continuent seules
  R.partners[land] ||= { mode: 'dir', lvl: 1 }; const r = takeLand(R, land); if (r.error) return r; const L = r.L; const N = { step: 0, t0: L.time }; M.at[land] = N; M.now = land; M.convoy = null; M.rest = 0; M.beaten = false; M.rival = rivalNow(R); L.feedSite = true; L.priority = 'chantier'; RULES[land].start?.(N, L); open(L, N); note(R, 'depart', land); again(L); return { ok: true, L };
}
/** Le pays donne une seule chose : une technologie, un spécialiste ou son style de maisons. */
export function pickGift(R, kind) { const M = R.nat; const land = M?.pick; if (!land || !['tech', 'who', 'style'].includes(kind)) return no('type'); M.gifts[land] = kind; M.pick = M.picks?.shift() || null; if (kind === 'who') R.crew[NATIONS[land].who] = { lvl: 3 }; if (kind === 'style') { (R.styles ||= []).push(land); R.style = land; } R.perk = perksOf(R); R.flow = compute(R); return { ok: true, land }; }
export function setStyle(R, k) { if (k && !R.styles?.includes(k)) return no('type'); R.style = k || ''; return { ok: true }; }

export const CONVOY = { q: 60, time: 90, rest: 210 };
export const convoyLeft = (R) => Math.max(0, (R.nat?.convoy ? R.nat.convoy.at : R.nat?.rest || 0) - R.time);
/** Matières que le convoi peut emporter : celles du chantier d'abord, puis ce que l'usine du pays consomme. */
export function convoyGoods(R) { const land = R.nat?.now; if (!land) return []; const L = R.lands[land]; const st = natStage(L); const asks = Object.values(natOf(L)?.asks || {}).filter((x) => x.r && !x.ok).map((x) => x.r); const l = [...asks, ...Object.keys(st?.need || {}).filter((r) => stageLeft(L, r) > 0.5), ...Object.keys(NATIONS[land].in), 'repas', 'outils', 'mobilier', 'vetements']; return [...new Set(l)].filter((r) => !RES[r].nation && !RES[r].danger).slice(0, 8); }
export function sendGoods(R, r) { const M = R.nat; if (!M?.now || M.convoy || convoyLeft(R) > 0 || !convoyGoods(R).includes(r)) return no('type'); const q = Math.min(CONVOY.q, Math.floor(R.stock[r])); if (q < 1) return no('matiere', { res: r, lack: 1, need: 1 }); R.stock[r] -= q; M.convoy = { land: M.now, r, q, at: R.time + CONVOY.time }; M.trips += 1; R.flow = compute(R); return { ok: true, q }; }

const pay = (L, p, n = 1) => { const mats = Object.fromEntries(Object.entries(p.mats).map(([r, q]) => [r, q * n])); const can = canPay(L, p.cost * n, mats); if (can.error) return can; L.credits -= p.cost * n; for (const [r, q] of Object.entries(mats)) L.stock[r] -= q; return { ok: true }; };
export const weak = (L) => L.buildings.filter((b) => !BUILDINGS[b.type].homes && !BUILDINGS[b.type].fixed && !b.firm);
/** Renforce un bâtiment, ou autant que la caisse et le béton le permettent (sans `id`). Les usines passent d'abord. */
export function reinforce(L, id = 0) {
  if (L.land !== 'japon' || !natOf(L)) return no('type'); const cat = (b) => (BUILDINGS[b.type].nation ? 0 : BUILDINGS[b.type].cat === 'industrie' ? 1 : 2); const list = id ? weak(L).filter((b) => b.id === id) : weak(L).sort((a, b) => cat(a) - cat(b)); if (!list.length) return no('max'); let n = 0; let bad = null;
  for (const b of list) { const r = pay(L, FIRM); if (r.error) { bad = r; break; } b.firm = true; n += 1; } if (!n) return bad; return { ...again(L), n };
}
export function healAll(L) { const list = L.buildings.filter((b) => b.hurt); if (!list.length) return no('type'); let n = 0; let bad = null; for (const b of list) { const r = pay(L, MEND); if (r.error) { bad = r; break; } delete b.hurt; n += 1; } return n ? { ...again(L), n } : bad; }
export function nightShift(L) { const N = natOf(L); if (L.land !== 'chine' || !N) return no('type'); N.night = !N.night; return again(L); }
export function warmUp(L) { const N = natOf(L); if (L.land !== 'russie' || !N || N.warm || !(N.on || N.warned)) return no('type'); const can = canPay(L, 0, HEAT); if (can.error) return can; for (const [r, q] of Object.entries(HEAT)) L.stock[r] -= q; N.warm = true; return again(L); }
export function setGate(L, k) { const N = natOf(L); if (L.land !== 'inde' || !N || !GATES[k]) return no('type'); N.gate = k; return again(L); }
export function takeInvestor(L, k) {
  const N = natOf(L); const v = INVEST[k]; if (L.land !== 'usa' || !N || N.inv || !v) return no('type'); N.inv = k; L.root.credits += v.cash; if (v.time) N.due = clock(L) + v.time; if (v.nudge) nudge(L.root, v.nudge);
  if (v.part) for (const [r, q] of Object.entries(natStage(L).need)) if (!RES[r].nation) L.site[r] = (L.site[r] || 0) + Math.round(q * v.part); return again(L);
}
export function convince(L, k) {
  const N = natOf(L); const a = L.land === 'allemagne' && N?.asks?.[k]; if (!a || a.ok) return no('type'); const R = L.root;
  if (a.r) { if (L.stock[a.r] < a.q) return no('matiere', { res: a.r, lack: Math.ceil(a.q - L.stock[a.r]), need: a.q }); L.stock[a.r] -= a.q; } else if (a.cr) { if (R.credits < a.cr) return no('credits', { lack: Math.ceil(a.cr - R.credits) }); R.credits -= a.cr; } else { if (R.pr < a.pr) return no('points', { lack: Math.ceil(a.pr - R.pr) }); R.pr -= a.pr; }
  a.ok = true; return { ...again(L), all: votes(N) === MAJORITY };
}
export { NATIONS, NATION_KEYS, NAT_STEPS, NATIONS_FOR_END };
