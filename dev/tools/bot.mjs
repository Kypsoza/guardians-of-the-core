// Joueur automatique : vérifie le rythme de la campagne (temps simulé à chaque étape), une décision toutes les 15 secondes.
// Il ne suit que ce que le jeu affiche : objectifs, alertes et maillon faible de l'étape. Usage : npm run bot [heures] [log]
import { wayState, folkNow, folkState } from '../src/core/gaps.js';
import { ASKS, canPick } from '../src/core/choices.js';
import { lawState, wins } from '../src/core/laws.js';
import { causesOf } from '../src/core/mood.js';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { BUILDINGS, RES, RES_KEYS, TECHS, JOBS, STAGES, LAND_KEYS, PROGRAMS, SERVICES, SERVICE_KEYS } from '../src/core/data.js';
import { suggest, walled, terrain, footprint, key, zoneOpen, zoneContent, ZONES } from '../src/core/world.js';
import { pending, choices } from '../src/core/levels.js';
import { SHOT_KEYS, machineOn, shotOpen, toolOk, shotBlock, repairNeed } from '../src/core/shots.js';
import { HIGH_MAX } from '../src/core/decom.js';
import { prepOn, prepDone, prepState, PREP_KEYS, staffLeft, TRADE_KEYS } from '../src/core/crews.js';
import * as Nat from '../src/core/nations.js';
import * as Fr from '../src/core/fret.js';
import * as Pa from '../src/core/pacts.js';
import * as G from '../src/core/grand.js';
import { planModule } from '../src/core/moon.js';
import { openMap } from '../src/core/ten.js';
import { PROJECTS, PROJECT_KEYS, CREW, CREW_KEYS } from '../src/core/chapters.js';
import { drawDistrict, kindOpen, lotBlock, setTax, nextLot } from '../src/core/town.js';
import * as X from '../src/core/exports.js';
import { byThePort } from '../src/core/maps.js';
import { talk, wish, gift, sign as pact, TONES, MAYORS, MAYOR_KEYS, mayorsOn, waitOf, accept } from '../src/core/mayors.js';
import { lacking, wayTo } from '../src/core/remap.js';
import { CHIEFS, CHIEF_KEYS } from '../src/core/chiefs.js';
import { zoneFor, fullOf, groundOf, currentGoal, bottleneck, makerOf, hasLand, serviceFix, plantFor } from '../src/core/goals.js';

const alive = (S, type) => S.buildings.filter((b) => b.type === type && E.running(b));
function buyLand(S, kind) {
  const z = zoneFor(S, kind || null); return z >= 0 ? C.buyZone(S, z) : { error: 'max' };
}
/** Achète une matière manquante plutôt que d'attendre sans fin. */
const afford = (S, r, again) => { if (r?.error !== 'matiere') return r; const q = Math.min(20, r.lack); if (S.credits > E.buyPrice(S, r.res) * q * 3 && !RES[r.res].part) { C.buy(S, r.res, q); if (!C.canPay(S, 0, { [r.res]: r.need || q }).error && again) return again(); } return r; };
const tried = new Set(); // gisements déjà dégagés pour rien : inutile de recommencer avant d'acheter une zone
let depth = 0; // deux matières qui s'attendent l'une l'autre : on arrête de tourner en rond
function place(S, type) { if (depth > 6) return { error: 'boucle' }; depth += 1; try { return put(S, type); } finally { depth -= 1; } }
function put(S, type) {
  if (!C.available(S, type)) return { error: 'plus_tard' }; const kind = groundOf(type); if (kind && !hasLand(S, kind)) return buyLand(S, kind);
  if (type !== 'entrepot' && Object.values(BUILDINGS[type].mats || {}).some((q) => q > E.storeCap(S))) { const q = grow(S, 'entrepot'); if (q.ok) return q; }
  const can = C.canPay(S, BUILDINGS[type].cost, BUILDINGS[type].mats); if (can.error) { afford(S, can); if (can.error === 'matiere' && S.flow.r[can.res].made < 0.5 && makerOf(S, can.res) !== type && !RES[can.res].part) { const f = bottleneck(S, can.res); if (f.build) { const q = grow(S, f.build); if (q.ok) return q; } } if (C.canPay(S, BUILDINGS[type].cost, BUILDINGS[type].mats).error) return can; }
  let p = suggest(S, type); if (!p && kind) { const t = terrain(S.seed); const on = (b) => footprint(b.c, b.r, b.w || 2, b.h || b.w || 2).filter(([c, r]) => t[key(c, r)] === kind).length; const sq = S.buildings.filter((b) => b.type !== type && !BUILDINGS[b.type].fixed && on(b) > 1).sort((a, b) => on(b) - on(a) || C.levelOf(a) - C.levelOf(b))[0]; if (sq && !tried.has(`${S.id}${kind}${S.zones.length}`)) { C.demolish(S, sq.id); p = suggest(S, type); if (!p) tried.add(`${S.id}${kind}${S.zones.length}`); } } // un gisement occupé : on libère la place
  if (!p) for (const id of walled(S, type)?.ids || []) { const b = S.buildings.find((x) => x.id === id); const q = b && !tried.has(`${S.id}m${id}`) && suggest(S, b.type, b.c, b.r, id); tried.add(`${S.id}m${id}`); if (q && C.move(S, id, q.c, q.r, q.turn).ok) C.pave(S, b); else if (b) C.demolish(S, id); p = suggest(S, type); if (p) break; } // la ville a fermé son propre passage
  if (!p) { const z = buyLand(S, kind); if (z.ok) return z; if (kind) { const [r] = Object.keys(BUILDINGS[type].out || {}); if (r && S.stage > 5 && E.tradeOpen(S) && S.stock[r] < 60 && S.credits > E.buyPrice(S, r) * 900) C.buy(S, r, 60); return z; } const many = (b) => S.buildings.filter((x) => x.type === b.type).length > 2; const load = (b) => S.flow.b.get(b.id)?.x ?? 1; // carte pleine : on libère la place la moins utile
    const old = S.stage < STAGES.length ? S.buildings.find((b) => b.type === 'residence' && b.lvl === 1) : alive(S, type).length < 2 ? S.buildings.filter((b) => BUILDINGS[b.type].out && many(b) && load(b) < 0.5).sort((a, b) => load(a) - load(b))[0] : null; if (!old || type === 'residence') { const w = !alive(S, type).length && !BUILDINGS[type].homes && !groundOf(type) ? S.buildings.filter((b) => !BUILDINGS[b.type].fixed && b.type !== type && many(b)).sort((a, b) => load(a) - load(b)) : []; for (const b of w.slice(0, 4)) C.demolish(S, b.id); const q = w.length && suggest(S, type); if (!q) return z; const r = C.build(S, type, q.c, q.r, q.turn); if (r.ok) C.pave(S, r.b); return r; } p = { c: old.c, r: old.r }; C.demolish(S, old.id); } const r = C.build(S, type, p.c, p.r, p.turn); if (r.ok) C.pave(S, r.b); return r;
}
/** Dessine de quoi loger quelques maisons de plus, au bord des routes. */
function quarter(S, n = 6, kind = 1) {
  let ok = false; for (let i = 0; i < n; i += 1) { const p = suggest(S, 'residence'); if (!p) { if (!ok) return buyLand(S); break; } const f = { ...p, id: -1, type: 'residence' }; S.buildings.push(f); C.pave(S, f); S.buildings.pop(); drawDistrict(S, [p.c, p.r, p.c + 1, p.r + 1], kind); ok = true; if (nextLot(S, kind)) break; } return { ok };
}
/** Renforce une production : améliorer d'abord, construire si tout est déjà haut. */
function grow(S, type) {
  if (type === 'residence') return nextLot(S, 1) ? { error: 'x' } : quarter(S); if (!type) return { error: 'type' }; const list = alive(S, type).filter((b) => !C.canUpgrade(S, b).error || C.canUpgrade(S, b).error !== 'max').sort((a, b) => C.levelOf(a) - C.levelOf(b));
  const b = list[0]; if (!b || C.canUpgrade(S, b).error === 'recherche' ) { const r = place(S, type); if (r.ok || !b) return r; }
  if (type !== 'entrepot' && Object.values(C.upgradeMats(b)).some((q) => q > E.storeCap(S))) { const q = grow(S, 'entrepot'); if (q.ok) return q; }
  const u = afford(S, C.upgrade(S, b.id)); if (u.error === 'matiere' && !Object.keys(S.aside || {}).length) for (const [r, q] of Object.entries(C.upgradeMats(b))) C.setAside(S, r, q); return u.error === 'matiere' ? place(S, type) : u;
}
/** Fait venir le type d'habitants qui manque : apporter ce qu'il demande, puis lui donner une maison ou un quartier. */
function climb(S, top = 3, kind = 0) {
  const F = S.flow; const homes = S.buildings.filter((b) => b.type === 'residence' && !b.far); kind ||= [2, 3, 4].find((k) => k <= top && F.jobs[JOBS[k - 1]].need > F.jobs[JOBS[k - 1]].have + 0.05) || 0; while (kind > 1 && !kindOpen(S, kind)) kind -= 1; if (kind < 2) return null;
  const wait = homes.find((b) => b.to === kind); const p = nextLot(S, kind); const why = wait ? E.promotionBlock(S, wait, F) || S.climb : p ? lotBlock(S, p) : E.jobBlock(S, F, kind - 1, kind, 10);
  if (!why && !wait && !p) { const low = homes.filter((b) => b.lvl === kind - 1 && !b.to).sort((a, b) => (a.size || 1) - (b.size || 1))[0]; const j = F.jobs[JOBS[kind - 2]]; if (low && j.have - E.homesOf(low) * 0.5 >= j.need) return drawDistrict(S, [low.c, low.r, low.c + 1, low.r + 1], kind); return quarter(S, 6, kind); }
  const type = { commerce: 'marche', eau: 'pompe', courant: plantFor(S), sante: 'clinique', savoirs: 'ecole' }[why];
  const f = type ? { build: type } : RES_KEYS.includes(why) ? bottleneck(S, why) : {}; const r = f.build ? grow(S, f.build) : f.zone ? buyLand(S, f.zone) : null; return r?.ok ? r : null;
}
/** Après le tokamak : reconversion, choix du projet, puis ce que sa condition réclame encore. */
function after(S) {
  if (machineOn(S) && !S.done.includes('derniere')) { // essais : tout remplir, réparer, tirer
    const I = S.iter; if (I.mode !== 'vite') C.fillMode(S, 'vite'); if (I.wear >= 50) for (const [r, q] of Object.entries(repairNeed(S))) if (S.stock[r] < q) { const u = C.buy(S, r, Math.ceil(q - S.stock[r])); if (u?.error) return grow(S, r === 'outils' ? 'outillage' : 'mecanique'); }
    if (I.wear >= 50) return C.mend(S); const id = SHOT_KEYS.find((k) => !I.done[k] && shotOpen(S, k) && toolOk(S, k)); return shotBlock(S, id) ? null : C.shoot(S, id, 'normal');
  }
  if (S.decom?.soil?.st === 'sale') C.soil(S, 'laver'); if (S.decom?.high >= HIGH_MAX * 0.7) C.convoy(S);
  if (S.decom && prepOn(S) && !prepDone(S)) for (const k of PREP_KEYS) if (prepState(S, k) === 'faire') { const r = C.prepare(S, k); if (r.ok) return r; if (r.error === 'matiere') { C.buy(S, r.res, r.lack); return null; } }
  if (staffLeft(S) > 0) C.retrain(S, TRADE_KEYS[staffLeft(S) - 1]);
  if (!S.project) { const id = PROJECT_KEYS.find((k) => C.projectState(S, k) === 'pret'); return id ? C.startProject(S, id, 'a') : null; }
  for (const c of E.meets(S, PROJECTS[S.project])) {
    if (c.ok) continue; let r = null;
    if (c.k === 'serv' || c.k === 'margin') r = grow(S, C.available(S, 'fusion') && c.s === 'courant' ? 'fusion' : c.s === 'courant' ? plantFor(S) : SERVICES[c.s].maker);
    if (c.k === 'cov') r = grow(S, 'ecole'); if (c.k === 'net') r = grow(S, 'residence');
    if (c.k === 'job') r = climb(S, 4) || grow(S, 'residence');
    if (c.k === 'clean') { const v = E.steady(S.flow, 'courant'); const old = S.buildings.filter((b) => E.def(b).serv?.courant && E.def(b).poll > 0 && E.running(b)); const gone = E.servOf(S, old[0]).q; r = v.cap - gone > v.need * 1.12 ? C.setPaused(S, old[0].id, true) : grow(S, 'fusion'); }
    if (r?.ok) return r;
  }
  return null;
}
/** Recrute un responsable quand la caisse le permet et lui confie le plus gros bâtiment de sa spécialité. */
function team(S) {
  for (const k of CREW_KEYS) { if (C.crewState(S, k) === 'pret' && S.credits > CREW[k].cost * 3) C.hire(S, k); if (S.crew[k] && !S.buildings.some((b) => b.who === k)) { const b = S.buildings.filter((x) => C.canLead(k, x) && !x.who && E.running(x)).sort((a, z) => C.levelOf(z) - C.levelOf(a))[0]; if (b) C.assign(S, k, b.id); } }
}
/** Centrale d'un pays : la règle propre d'abord, puis le convoi, puis la même façon de bâtir que pour Cadarache. */
function country(R) {
  const M = R.nat; if (M?.pick) Nat.pickGift(R, 'tech'); if (!M?.now) { const k = order.find((x) => Nat.nationState(R, x) === 'pret'); return k ? Nat.startNation(R, k) : null; }
  const L = R.lands[M.now]; const N = M.at[M.now]; const F = L.flow; const st = Nat.natStage(L); if (!st) return null; L.flags ??= {};
  if (L.land === 'usa' && !N.inv) Nat.takeInvestor(L, 'calme'); if (L.land === 'allemagne') for (const k of Nat.TOWNS) if (Nat.votes(N) < Nat.MAJORITY) Nat.convince(L, k);
  if (L.land === 'japon' && F.r.beton.made > 1 && L.stock.beton > 20) Nat.reinforce(L); if (L.land === 'russie' && N.warned) Nat.warmUp(L); if (L.land === 'inde') { const g = N.level > 75 ? 'ouvrir' : N.level < 25 && !N.rain ? 'garder' : 'doser'; if (g !== N.gate) Nat.setGate(L, g); } if (L.land === 'chine' && !N.night) Nat.nightShift(L);
  const want = Object.values(N.asks || {}).filter((a) => a.r && !a.ok && L.stock[a.r] < a.q).map((a) => a.r); const lack = Nat.votes(N) < Nat.MAJORITY && want.find((r) => R.stock[r] > 20) || Nat.convoyGoods(R).filter((r) => R.stock[r] > 20).sort((a, b) => (E.stageLeft(L, b) > 0) - (E.stageLeft(L, a) > 0) || F.r[a].made - F.r[b].made)[0]; if (lack) Nat.sendGoods(R, lack);
  const x = `x_${L.land}`; if (!alive(L, x).length) { const r = place(L, x); if (r.ok) return r; } if (L.land === 'russie' && !alive(L, 'depot').length) { const r = place(L, 'depot'); if (r.ok) return r; }
  return decide(L);
}
/** Fret de la carte ouverte : une ligne par pays signé, le bon nombre de véhicules, le directeur et ses choix. */
function freight(S) {
  for (const land of LAND_KEYS) {
    if (!Fr.onFret(S, land)) continue; const l = Fr.mainLine(S, land); const p = Fr.preset(S, land); if (!l) { if (p) Fr.openLine(S, { to: land, ...p }); continue; } if (p && (p.mode !== l.mode || p.n > l.n) && Fr.forecast(S, land).brake === 'transport') Fr.editLine(S, l.id, { mode: p.mode, n: p.n });
    for (const at of Fr.PICK_AT) if (Fr.pickState(S, land, at) === 'pret') Fr.pick(S, land, at, Fr.PICKS[land][at][0]); const f = Fr.forecast(S, land); if (f.brake === 'atelier' && S.credits > C.directorPrice(S, land) * 1.5) C.raiseDirector(S, land); if (f.brake === 'transport' && !alive(S, 'gare').length && C.available(S, 'gare')) place(S, 'gare');
    if (f.brake === 'matiere' && f.miss && !RES[f.miss].part) { const b = bottleneck(S, f.miss); if (b.build && grow(S, b.build).ok) return { ok: true }; }
  }
  return null;
}
const PACTS = { inde: 'eau', japon: 'usine', coree: 'stockage', russie: 'reserve', usa: 'calme', chine: 'budget' };
/** Après la dernière étape : tous les contrats de centrale à la fois, puis les grands programmes. */
function beyond(S) {
  for (const k of order) { if (Pa.pactState(S, k) === 'pret') Pa.startPact(S, k); if (Pa.decideState(S, k) === 'attend' && PACTS[k]) Pa.decide(S, k, PACTS[k]); } if (S.nationalContracts?.allemagne) for (const t of Nat.TOWNS) Pa.contribute(S, t); if (S.nat?.pick) Nat.pickGift(S, 'tech');
  if (!G.grandsOpen(S)) return null; for (const id of G.activeWorks(S)) { const b = G.workBrake(S, id); if (b.k === 'matiere' && !RES[b.r].part) { const n = bottleneck(S, b.r); if (n.build && grow(S, n.build).ok) return { ok: true }; } }
  for (const id of G.WORK_KEYS) { const w = G.WORKS[id]; const x = G.workOf(S, id); if (x?.st === 'pret') G.launch(S, id); if (x) continue; const miss = G.lacks(S, id); if (miss.length === 1 && miss[0].k === 'batir') { const r = place(S, miss[0].type); if (r.ok) return r; } if (miss.length || G.activeWorks(S).length > 3) continue; const l = G.plantsOf(S); const has = (a, b) => (S.programs?.links || []).some((p) => p.includes(a) && p.includes(b)); const pair = l.flatMap((a, i) => l.slice(i + 1).map((b) => [a, b])).find(([a, b]) => !has(a, b)); G.startWork(S, id, { opt: Object.keys(w.opts || {}).find((k) => G.optOpen(S, id, k)), site: w.second ? 'glace' : 'plaine', pair }); }
  if (S.programs?.moon?.on) for (const k of ['recyclage', 'serre', 'atelier', 'observatoire', 'energie', 'habitat']) if (!S.programs.moon.plan.includes(k)) planModule(S, k); return null;
}
const order = ['inde', 'chine', 'japon', 'coree', 'russie', 'usa', 'allemagne'];
function decide(S) {
  if (!S.land && S.stage >= STAGES.length && S.sat.repas > 0.95 && S.flow.r.repas.made >= S.flow.r.repas.demand - 0.05) { const r = after(S); if (r?.ok) return r; } if (!S.land && S.time % 300 === 0) team(S);
  if (!S.land && S.time % 60 === 0) { const r = freight(S); if (r?.ok) return r; }
  if (!S.land && wayState(S) === 'choix') C.pickWay(S, 'ab'[S.stage % 2]); const who = !S.land && folkNow(S); if (who && folkState(S, who) === 'pret') C.helpFolk(S, who);
  const F = S.flow; for (const b of S.buildings) if (b.susp && S.credits > 300) C.setPaused(S, b.id, false);
  if (!S.land && C.redressReady(S)) C.startRedress(S); for (const c of C.challenges(S)) if (c.ready) C.claim(S, c.k);
  if (!S.land) for (const o of S.orders) if (!o.on && RES[o.res].rank > 0 && F.r[o.res].made > 3 && S.stage !== 3) { C.acceptOrder(S, o.id); break; } if (!S.land) C.refreshOrders(S);
  if (!S.land && !S.deals?.run && S.stage !== 3) { const k = X.CLIENT_KEYS.find((x) => X.clientState(S, x) === 'pret' && !X.missing(S, x).length && (!X.CLIENTS[x].via || X.wayOpen(S, x))); if (k) X.startDeal(S, k); }
  for (const t of Object.keys(TECHS)) if (C.techState(S, t) === 'prete') return C.research(S, t);
  if (S.ask && S.time > S.ask.at + 20) { const o = ASKS[S.ask.id].opts; const n = [ASKS[S.ask.id].safe, ...o.keys()].find((i) => !o[i].risk && !canPick(S, o[i]).error); if (n != null) return C.reply(S, n); }
  if (!S.land && S.time % 60 === 0) { if (S.joy < 72 && C.feast(S).ok) return { ok: true }; for (const k of ['repas_ecole', 'apprentis', 'portes_ouvertes']) if (F.net > 100 && lawState(S, k) === 'pret' && wins(S, k)) return C.pass(S, k); }
  if (!S.land && S.time % 60 === 0 && mayorsOn(S)) { // voisins : le ton qui plaît, un cadeau si le stock déborde, l'accord dès qu'il est offert
    for (const k of MAYOR_KEYS) { if (!waitOf(S, k, 'talk')) talk(S, k, [...TONES].sort((a, b) => MAYORS[k].likes[b] - MAYORS[k].likes[a])[0]); const w = wish(S, k); if (S.stock[w.r] > w.q * 2 && !waitOf(S, k, 'gift')) gift(S, k); pact(S, k); } if (S.mayors?.race && !S.mayors.race.end) accept(S, true);
  }
  if (!S.land && S.time % 120 === 0 && F.net > 200) for (const k of ['bus', 'aeroport']) if (C.available(S, k) && !S.buildings.some((b) => b.type === k) && S.credits > BUILDINGS[k].cost * 2.5) { const r = place(S, k); if (r.ok) return r; }
  if (!S.land && S.time % 300 === 0) for (const k of CHIEF_KEYS) if (S.credits > CHIEFS[k].cost * 3 && F.net > 200) C.hireChief(S, k);
  if (!S.land && S.credits > 1500) for (const [k, why] of [['musee', 'loisirs'], ['cinema', 'loisirs'], ['caserne', 'securite']]) if (C.available(S, k) && causesOf(S)[why] < 0) { const r = place(S, k); if (r.ok) return r; }
  if (!Object.keys(TECHS).some((t) => !['faite', 'fermee'].includes(C.techState(S, t)))) for (const k of Object.keys(PROGRAMS)) if (S.pr > C.programCost(S, k)) return C.advanceProgram(S, k);
  // 1. ce qui manque aux habitants et aux services
  if (F.r.repas.made < F.r.repas.demand - 0.05 || S.sat.repas < 0.9) { const f = bottleneck(S, 'repas'); const r = f.build ? grow(S, f.build) : { error: 'x' }; if (r.ok) return r; }
  for (const k of ['mobilier', 'vetements', 'electronique']) if (F.r[k].demand > 0.05 && (S.sat[k] < 0.97 || (S.stock[k] < 4 && F.r[k].cap < F.r[k].demand))) { const f = bottleneck(S, k); const r = f.build ? grow(S, f.build) : f.zone ? buyLand(S, f.zone) : { error: 'x' }; if (r.ok) return r; }
  for (const b of S.buildings) { if (b.trip) C.repair(S, b.id); for (const at of pending(b)) C.setSpec(S, b.id, at, choices(b.type, at)[b.id % 2]); }
  for (const r0 of Object.keys(F.power.dry)) { const f = bottleneck(S, r0); const r = f.build ? grow(S, f.build) : { error: 'x' }; if (r.ok) return r; }
  if (S.stage >= 6 && !alive(S, 'usine_comb').length && F.net > 300) { const r = !hasLand(S, 'uranium') ? buyLand(S, 'uranium') : !alive(S, 'mine_uranium').length ? place(S, 'mine_uranium') : place(S, 'usine_comb'); if (r.ok) return r; }
  if (S.stage >= 7 && F.net > 300 && !alive(S, 'depot').length) { const r = place(S, 'depot'); if (r.ok) return r; } if (alive(S, 'depot').length && S.stock.usee > E.safeCap(S) * 0.8) { const r = grow(S, 'depot'); if (r.ok) return r; }
  for (const k of SERVICE_KEYS) if (E.steady(F, k).need * (k === 'courant' ? 1.15 : 1) > E.steady(F, k).cap * 0.95 && S.stage >= (k === 'eau' ? 0 : 1)) { const r = grow(S, k === 'courant' ? plantFor(S) : SERVICES[k].maker); if (r.ok) return r; }
  for (const [k, type] of [['commerce', 'marche'], ['sante', 'clinique'], ['savoirs', 'ecole']]) if (F.care[k].need > F.care[k].cap * 0.95) { const r = grow(S, type); if (r.ok) return r; }
  if (S.grow && S.time % 60 === 0) { const w = S.grow.why; const q = w === 'repas' ? grow(S, bottleneck(S, 'repas').build || 'cuisine') : w === 'eau' ? grow(S, 'pompe') : w === 'courant' ? grow(S, plantFor(S)) : w === 'commerce' ? grow(S, 'marche') : w === 'place' ? quarter(S) : null; if (q?.ok) return q; }
  for (const r0 of lacking(S)) { const f = wayTo(S, r0); const r = f.zone ? buyLand(S, f.zone) : grow(S, f.build); if (r.ok) return r; } // les convois ne durent pas
  if (S.prep != null && C.startPrep(S).ok) return { ok: true };
  // 2. l'objectif affiché
  if (S.prep == null && !alive(S, 'entrepot').length || S.flow.pop > 60 && !alive(S, 'entrepot').length) { const q = place(S, 'entrepot'); if (q.ok) return q; }
  const shop = byThePort(S) ? 'port' : 'comptoir'; if (S.flow.pop > 60 && !alive(S, shop).length) { const q = place(S, shop); if (q.ok) return q; }
  if (S.stage >= 9 && !alive(S, 'depot').length) { const q = place(S, 'depot'); if (q.ok) return q; }
  const g = S.land ? null : currentGoal(S); let r = null;
  if (g?.id === 'b_residence') r = nextLot(S) ? null : quarter(S); else if (g?.build) r = place(S, g.build); else if (g?.zone) r = buyLand(S, g.zone === true ? 'cuivre' : g.zone); else if (g?.land) r = C.sign(S, g.land); else if (g?.id === 'vente') { const k = ['mobilier', 'poutre', 'beton'].find((x) => F.r[x].made > 0); if (k) C.setAutosell(S, k, true); } else if (g?.id === 'navire') { r = C.buyShip(S); if (r.ok) C.loadShip(S, 0, 'mobilier'); } else if (g?.id === 'voir') S.flags.carriere = true; else if (g?.id === 'niveau') r = grow(S, 'acierie');
  if (r?.ok) return r; const saving = r && r.error === 'credits' && r.lack < F.net * 12;
  // 3. les équipes
  for (let i = 0; i < 4; i += 1) { const j = F.jobs[JOBS[i]]; if (j.need > j.have + 0.5) { const q = S.credits > 200 && !saving ? (i ? climb(S, 4, i + 1) : null) || grow(S, 'residence') : null; if (q?.ok) return q; break; } }
  // Les types du dessus paient bien plus d'impôt et savent tenir les postes simples : dès que la ville a de quoi, des maisons changent de type.
  if (!S.land && S.time % 30 === 0 && !S.buildings.some((b) => b.to) && !Object.values(S.sat).some((v) => v < 0.98)) for (const kind of [2, 3]) {
    const low = S.buildings.filter((x) => x.type === 'residence' && !x.far && x.lvl === kind - 1); if (!low.length || !kindOpen(S, kind)) continue;
    if (E.jobBlock(S, F, kind - 1, kind, 40)) { const q = S.time % 120 === 0 && S.credits > 800 ? climb(S, 3, kind) : null; if (q?.ok) return q; continue; }
    for (const b of low.slice(0, 2)) drawDistrict(S, [b.c, b.r, b.c + 1, b.r + 1], kind); return { ok: true };
  }
  if (saving) return r;
  const rich = 40 + S.stage * S.stage * 16; const spare = F.jobs.o.have - F.jobs.o.need; if (F.net < rich && S.stage > 0 && spare < 60) { const q = grow(S, 'residence'); if (q.ok) return q; }
  // 4. le maillon faible de l'étape, puis ce qui servira ensuite
  const st = E.stageOf(S); if (!st) return null; const left = Object.keys(st.need).filter((k) => E.stageLeft(S, k) > 0).map((k) => [k, E.stageLeft(S, k) / Math.max(0.01, F.r[k].made + S.stock[k] / 10)]).sort((a, b) => b[1] - a[1]);
  for (const [k] of left) { const f = bottleneck(S, k); if (f.open === 'pays') { const P = S.partners[f.land]; if (!P) continue; const b = E.partnersOf(S).find((x) => x.type === `p_${k}`); const c = b && F.b.get(b.id)?.causes.find((x) => x.k === 'intrant'); if (c) { const w = bottleneck(S, c.res); const q = w.open === 'habitants' ? climb(S) : w.open ? C.raiseDirector(S, w.land) : w.zone ? buyLand(S, w.zone) : w.build ? grow(S, w.build) : null; if (q?.ok) return q; } else { const q = afford(S, C.raiseDirector(S, f.land)); if (q.ok) return q; } continue; } if (f.zone) { const q = buyLand(S, f.zone); if (q.ok) return q; } if (f.open === 'habitants') { const q = climb(S); if (q) return q; if (S.time % 240) continue; f.build = makerOf(S, f.res); } if (f.build) { const q = grow(S, f.build); if (q.ok) return q; } }
  if (fullOf(S).length > 2 && S.time % 120 === 0 && E.storeCap(S) < 120 + S.stage * 40) { const q = grow(S, 'entrepot'); if (q.ok) return q; }
  if (!S.land) for (const id of LAND_KEYS) if (C.landState(S, id) === 'pret') { const q = C.sign(S, id); if (q.ok) return q; }
  if (S.credits > 1500 + F.net * 10 && spare < 120) { const q = grow(S, 'residence'); if (q.ok) return q; }
  if (RES_KEYS.some((k) => S.stock[k] > 12 && RES[k].rank && !RES[k].part && !S.autosell[k])) for (const k of ['mobilier', 'poutre', 'vetements', 'outils', 'acier', 'electronique', 'pieces']) if (!S.autosell[k] && F.r[k].made > 0) { C.setAutosell(S, k, true); break; }
  if (S.buildings.filter((b) => b.type === 'parc').length < Math.min(12, 1 + F.airLost / 20)) return place(S, 'parc');
  return null;
}
export function play(seed, mode = 'normal', { hours = 40, log = false, dt = 3, full = false, onStep = null, from = null, open = true, until = null } = {}) {
  const S = from || C.newGame({ seed, mode, open }); let susp = 0; const marks = {}; let minNet = 0; const spent = {}; let idle = 0; let n = 0;
  while ((until ? !until(S) : S.stage < STAGES.length || (full && !S.done.includes('releve'))) && S.time < hours * 3600) {
    for (const e of E.step(S, dt)) { if (e.type === 'jalon' || e.type === 'projet') onStep?.(S, e.id); if (e.type === 'nation' || e.type === 'centrale') onStep?.(S, `${e.land}${e.n || ' fini'}`, e); if (e.type === 'projet') marks[e.id] = +(S.time / 3600).toFixed(2); if (e.type === 'jalon') { marks[e.id] = +(S.time / 3600).toFixed(2); if (log) console.log(`${marks[e.id]} h  ${e.id}  hab ${S.flow.pop} ${JOBS.map((k) => `${k}${S.flow.jobs[k].need.toFixed(0)}/${S.flow.jobs[k].have}`).join(' ')}  crédits ${S.credits | 0}  solde ${S.flow.net | 0}  bât ${S.buildings.length}  zones ${S.zones.length}  pays ${Object.entries(S.partners).map(([k, p]) => k.slice(0, 2) + p.lvl).join(' ')}  rech ${S.techs.length}`); } if (e.type === 'veille') susp += 1; }
    minNet = Math.min(minNet, S.flow.net); if (S.time % 15) continue; n += 1; const r = decide(S); if (!r?.ok) idle += 1; if (Nat.nationsOpen(S)) { if (openMap(S)) { if (S.time % 60 === 0) beyond(S); } else country(S); }
    if (S.time % 1800 === 0) onStep?.(S, "");
    if (log && S.time % 1800 === 0) { const g = currentGoal(S); console.log(`   ${(S.time / 3600).toFixed(1)}  ${g?.id}  ¢${S.credits | 0} ${S.flow.net | 0}/min  pr ${S.pr | 0}  ${JOBS.map((k) => `${k}${S.flow.jobs[k].need.toFixed(0)}/${S.flow.jobs[k].have}`).join(' ')}  ${Object.entries(E.stageOf(S)?.need || {}).map(([k, q]) => `${k} ${(S.site[k] || 0).toFixed(0)}/${q}@${S.flow.r[k].made.toFixed(2)}`).join(' ')}  sat ${Object.entries(S.sat).filter(([, v]) => v < 0.95).map(([k, v]) => k + v.toFixed(2)).join(' ')} ${Object.entries(S.flow.serv).filter(([, v]) => v.need > v.cap).map(([k]) => k).join(' ')} ${r?.error || ''} ${r?.res || r?.tech || ''}`); }
  }
  const out = { seed, mode, hours: +(S.time / 3600).toFixed(1), stage: S.stage, marks, credits: Math.round(S.credits), net: Math.round(S.flow.net), minNet: Math.round(minNet), susp, idle: `${Math.round((idle / n) * 100)} %`, pop: S.flow.pop, bat: S.buildings.length, zones: S.zones.length, techs: S.techs.length }; Object.defineProperty(out, 'S', { value: S }); return out;
}
if (globalThis.process?.argv[1]?.endsWith('bot.mjs')) {
  const hours = Number(process.argv[2]) || 40;
  if (process.argv[3] === 'log') console.log(play(7, 'normal', { hours, log: true })); else for (const mode of ['detente', 'normal', 'expert']) console.log(JSON.stringify(play(7, mode, { hours })));
}
