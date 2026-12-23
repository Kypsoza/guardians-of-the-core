// Simulation économique déterministe, par pas d'une seconde simulée.
// 1. compute() remonte la demande dans les recettes, partage les équipes, puis calcule les débits réels.
// 2. step() applique le résultat : une quantité produite est créditée une seule fois, dans le même pas.
//    Les camions affichés ne font qu'illustrer ce transfert et ne peuvent donc jamais le bloquer.
import {
  RES, RES_KEYS, BUILDINGS, BASE_STORE, LEVEL, PEOPLE, NEEDS, MODES, MONEY, STAGES, SERVICES, SERVICE_KEYS, WASTE_LOSS, WEAR, AIR, N, SIZE, SITE_RATE, ORDER_RATE, TECHS, BUY_FACTOR,
} from './data.js';

export const def = (b) => BUILDINGS[b.type];
export const has = (S, tech) => S.techs.includes(tech);
const DOWN = [...RES_KEYS].reverse();
const EPS = 1e-9;

export function capOf(S, b) {
  const [q] = Object.values(def(b).out || {}); if (!q) return 0;
  return q * LEVEL.out[b.lvl - 1] * MODES[S.mode].yield;
}
export function jobsOf(S, b) {
  const out = {}; const auto1 = has(S, 'aut1') && def(b).cat === 'industrie'; const auto2 = has(S, 'aut2') && def(b).cat === 'industrie';
  for (const [k, n] of Object.entries(def(b).jobs)) out[k] = n * LEVEL.jobs[b.lvl - 1] * (k === 'o' && auto1 ? 0.75 : 1) * (k === 't' && auto2 ? 0.75 : 1);
  return out;
}
export function upkeepOf(S, b) {
  const m = LEVEL.upkeep[b.lvl - 1] * MODES[S.mode].cost * (has(S, 'env1') ? 0.85 : 1);
  return def(b).upkeep.map((v) => v * m);
}
/** Consommation d'un service à plein régime. La recherche réduit celle du courant puis celle de l'eau. */
export const useOf = (S, b, k) => (def(b).use?.[k] || 0) * LEVEL.out[b.lvl - 1] * (k === 'courant' && has(S, 'env1') ? 0.85 : 1) * (k === 'eau' && has(S, 'env2') ? 0.7 : 1);
export const servOf = (b) => { const [k, q] = Object.entries(def(b).serv || {})[0] || []; return k ? { k, q: q * LEVEL.out[b.lvl - 1] } : null; };
/** Part de la cadence permise par l'état de la machine. */
export const wearOf = (b) => { const hp = b.hp ?? 1; return hp >= WEAR.ok ? 1 : WEAR.floor + (hp / WEAR.ok) * (1 - WEAR.floor); };
/** Pollution (0 à 1) de chaque case. `extra` : bâtiment en cours de pose. */
let airKey = ''; let airMap = null;
export function airOf(S, extra = null) {
  const list = S.buildings.filter((b) => def(b).poll && !b.far && (!extra?.id || b.id !== extra.id)); if (extra && BUILDINGS[extra.type].poll) list.push(extra);
  const k = list.map((b) => `${b.type}${b.c},${b.r}${b.paused || b.susp ? 'z' : ''}`).join('|'); if (k === airKey) return airMap; const m = new Float32Array(N * N);
  for (const b of list) { const p = b.paused || b.susp ? 0 : BUILDINGS[b.type].poll; if (p) for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { const d = Math.hypot(c + 0.5 - b.c - SIZE / 2, r + 0.5 - b.r - SIZE / 2); if (d < AIR.reach) m[r * N + c] += p * (1 - d / AIR.reach); } }
  for (let i = 0; i < m.length; i += 1) m[i] = Math.min(1, Math.max(0, m[i])); airKey = k; airMap = m; return m;
}
export const AIR_LOSS = AIR.loss;
export const airAt = (m, b) => { let n = 0; for (let r = 0; r < SIZE; r += 1) for (let c = 0; c < SIZE; c += 1) n += m[(b.r + r) * N + b.c + c] || 0; return n / (SIZE * SIZE); };
export const homesOf = (b) => (def(b).homes && !b.far ? def(b).homes[(b.act || 1) - 1] : 0);
export const storeCap = (S) => BASE_STORE + S.buildings.reduce((n, b) => n + (def(b).store || 0) * LEVEL.out[b.lvl - 1], 0);
export const stockTotal = (S) => RES_KEYS.reduce((n, r) => n + S.stock[r], 0);
export const priceOf = (S, r) => { const i = RES_KEYS.indexOf(r); return RES[r].price * (1 + 0.15 * Math.sin(S.time / 420 + i * 1.7)); };
export const buyPrice = (S, r) => RES[r].price * BUY_FACTOR;
export const stageOf = (S) => STAGES[S.stage] || null;
export const stageLeft = (S, r) => Math.max(0, (stageOf(S)?.need[r] || 0) - (S.site[r] || 0));
/** Certaines étapes demandent aussi un service : au moins une installation en marche. */
export const serviceReady = (S, st) => !st.service || S.buildings.some((b) => def(b).serv?.[st.service] && running(b));
export const running = (b) => !b.paused && !b.susp && !b.far;

/** Réserves visées, ramenées à la place disponible pour que les entrepôts ne débordent jamais. */
export function reserveOf(S, r) {
  const sum = RES_KEYS.reduce((n, k) => n + S.reserve[k], 0);
  return S.reserve[r] * Math.min(1, (0.9 * storeCap(S)) / Math.max(1, sum));
}

export function compute(S, dt = 1, opts = {}) {
  const m = dt / 60; const mode = MODES[S.mode];
  const F = { b: new Map(), r: {}, jobs: { o: { have: 0, need: 0, used: 0 }, t: { have: 0, need: 0, used: 0 } }, pop: 0, popMax: 0, cov: {}, money: {} };
  const list = S.buildings.filter((b) => running(b) && !(opts.essentialOnly && !def(b).essential && !def(b).homes));

  // --- Habitants et effectifs, arrondis au niveau du territoire
  const hab = [0, 0];
  for (const b of S.buildings) if (def(b).homes) { hab[(b.act || 1) - 1] += homesOf(b) * S.occ; F.popMax += homesOf(b); }
  F.hab = hab; F.pop = Math.round(hab[0] + hab[1]);
  F.jobs.o.have = Math.floor(hab[0] * PEOPLE.work + EPS); F.jobs.t.have = Math.floor(hab[1] * PEOPLE.work + EPS);

  // --- Demande directe, par minute
  for (const r of RES_KEYS) F.r[r] = { want: 0, use: {}, made: 0, used: 0, cap: 0, demand: 0 };
  const direct = {};
  const ask = (r, who, rate) => { if (rate > EPS) { (direct[r] ||= []).push([who, rate]); } };
  ask('repas', 'habitants', (hab[0] + hab[1]) * PEOPLE.meals);
  if (S.feedSite && stageOf(S)) for (const r of Object.keys(stageOf(S).need)) ask(r, 'chantier', Math.min(SITE_RATE, stageLeft(S, r) / m));
  for (const o of S.orders) if (o.on) ask(o.res, 'commande', Math.min(ORDER_RATE, (o.qty - o.got) / m));
  if (hab[1] > 0) ask('mobilier', 'confort', hab[1] * PEOPLE.furniture);
  for (const r of RES_KEYS) if (S.autosell[r]) ask(r, 'vente', RES[r].sale);

  // --- Remontée de la demande, puis partage des équipes (deux passes : une usine freinée demande moins d'amont)
  const makers = {}; for (const b of list) for (const r of Object.keys(def(b).out || {})) (makers[r] ||= []).push(b);
  const staff = new Map();
  const serv = new Map(); const worn = (b) => (def(b).use?.entretien ? wearOf(b) : 1); const limit = (b) => Math.min(staff.get(b.id) ?? 1, serv.get(b.id)?.v ?? 1, worn(b));
  const regime = new Map(); const wish = new Map(); let ideal = null;
  for (let pass = 0; pass < 3; pass += 1) {
    const need = Object.fromEntries(RES_KEYS.map((r) => [r, (direct[r] || []).reduce((n, [, q]) => n + q, 0)]));
    for (const r of DOWN) {
      const gap = reserveOf(S, r) - S.stock[r];
      const want = Math.max(0, need[r] + gap / 2); // l'écart à la réserve est comblé en deux minutes environ
      F.r[r].want = want; F.r[r].demand = need[r];
      const cap = (makers[r] || []).reduce((n, b) => n + capOf(S, b), 0); F.r[r].cap = cap;
      // Une équipe incomplète est compensée par les autres usines du même produit.
      let left = want; let open = (makers[r] || []).slice(); const part = new Map();
      while (open.length && left > EPS) {
        const total = open.reduce((n, b) => n + capOf(S, b), 0); const k = left / total; const next = [];
        for (const b of open) { const top = limit(b); const now = part.get(b.id) || 0; const add = Math.min(k, top - now); part.set(b.id, now + add); left -= add * capOf(S, b); if (top - now - add > EPS) next.push(b); }
        if (next.length === open.length) break; open = next;
      }
      for (const b of makers[r] || []) {
        const x = part.get(b.id) || 0; regime.set(b.id, x); wish.set(b.id, Math.min(1, want / cap));
        const f = LEVEL.out[b.lvl - 1] * mode.yield; // les intrants suivent la production
        for (const [i, q] of Object.entries(def(b).in || {})) need[i] += q * f * x;
      }
    }
    if (pass === 0) { ideal = new Map(wish); for (const b of list) if (!def(b).out) ideal.set(b.id, 1); }
    if (pass === 2) break;
    share(S, F, list, (b) => (def(b).out ? wish.get(b.id) || 0 : 1), staff, pass);
    services(S, F, list, hab, (b) => (def(b).out ? Math.min(wish.get(b.id) || 0, staff.get(b.id) ?? 1) : staff.get(b.id) ?? 1), staff, serv, pass);
  }
  // --- Production réelle, de l'amont vers l'aval, dans la limite des stocks
  const stock = { ...S.stock }; const grant = new Map(); let free = storeCap(S) - stockTotal(S);
  const take = (r, q) => { const x = Math.min(q, Math.max(0, stock[r])); stock[r] -= x; free += x; F.r[r].used += x / m; return x; };
  for (const r of RES_KEYS) {
    for (const b of makers[r] || []) {
      let x = regime.get(b.id) || 0; const lim = staff.get(b.id) ?? 1; const sv = serv.get(b.id); const g = grant.get(b.id) ?? { ratio: 1, res: null };
      const f = LEVEL.out[b.lvl - 1] * mode.yield; const inputs = Object.entries(def(b).in || {});
      const eff = x * g.ratio; let q = capOf(S, b) * eff * m; const need = inputs.reduce((n, [, v]) => n + v, 0) * f * eff * m;
      let room = 1; if (q - need > free) { room = Math.max(0, free) / Math.max(EPS, q - need); q *= room; }
      for (const [i, v] of inputs) take(i, v * f * eff * room * m);
      stock[r] += q; free -= q; F.r[r].made += q / m; x = eff * room;
      const want = ideal.get(b.id) || 0; const causes = [];
      if (lim < want - 1e-6) causes.push({ k: 'travail', v: lim });
      if (sv && sv.v < Math.min(want, lim) - 1e-6) causes.unshift({ k: sv.k, v: sv.v });
      if (worn(b) < Math.min(want, lim, sv?.v ?? 1) - 1e-6) causes.unshift({ k: 'usure', v: worn(b) });
      if (g.ratio < 0.999 && x > 0 || g.ratio === 0) causes.push({ k: 'intrant', v: g.ratio, res: g.res });
      if (room < 0.999) causes.push({ k: 'place', v: room });
      if (want < 0.999) causes.push({ k: 'demande', v: want });
      F.b.set(b.id, { cap: capOf(S, b), rate: q / m, x, want: want * capOf(S, b), causes, res: r });
    }
    for (const who of ['habitants', 'recettes', 'chantier', 'commande', 'confort', 'vente']) {
      if (who === 'recettes') {
        const users = list.filter((b) => def(b).in?.[r]); let sum = 0;
        for (const b of users) sum += def(b).in[r] * LEVEL.out[b.lvl - 1] * mode.yield * (regime.get(b.id) || 0) * m;
        const ratio = sum > EPS ? Math.min(1, Math.max(0, stock[r]) / sum) : 1;
        for (const b of users) { const g = grant.get(b.id); if (!g || ratio < g.ratio) grant.set(b.id, { ratio, res: r }); }
        if (sum > EPS) { stock[r] -= sum * ratio; F.r[r].hold = sum * ratio; } // réservé aux usines, rendu juste après
        continue;
      }
      for (const [w, rate] of direct[r] || []) if (w === who) {
        const keep = who === 'vente' ? reserveOf(S, r) : 0;
        const q = Math.min(rate * m, Math.max(0, stock[r] - keep)); F.r[r].use[who] = (F.r[r].use[who] || 0) + take(r, q) / m;
        if (who === 'habitants') F.cov.repas = rate > EPS ? q / (rate * m) : 1;
      }
    }
    if (F.r[r].hold) stock[r] += F.r[r].hold;
  }
  F.stock = stock;

  // --- Services, laboratoires, argent
  let commerce = 0; F.pr = 0; let charges = 0;
  for (const b of list) {
    const d = def(b); let f = F.b.get(b.id);
    if (!f) {
      const w = staff.get(b.id) ?? 1; const x = limit(b); const sv = serv.get(b.id);
      f = { x, cap: 0, rate: 0, want: 0, causes: w < 0.999 ? [{ k: 'travail', v: w }] : [] }; if (sv && sv.v < w - 1e-6) f.causes.unshift({ k: sv.k, v: sv.v });
      const s = servOf(b); if (s) { const g = F.serv[s.k]; f.cap = s.q; f.rate = s.q * w; f.x = w * g.load; } // une centrale peu sollicitée coûte moins cher
      if (d.service) { f.cap = d.service.commerce * LEVEL.out[b.lvl - 1]; f.rate = f.cap * x; commerce += f.rate; }
      if (d.pr) { f.cap = d.pr * (has(S, 'sci1') ? 1.25 : 1) * LEVEL.out[b.lvl - 1]; f.rate = f.cap * x; F.pr += f.rate; }
      F.b.set(b.id, f);
    }
    const [fix, vari] = upkeepOf(S, b); f.cost = fix + vari * f.x; f.costMax = fix + vari; charges += f.cost;
    f.jobs = jobsOf(S, b); f.staff = {}; for (const k of Object.keys(f.jobs)) f.staff[k] = Math.min(f.jobs[k], f.jobs[k] * (staff.get(b.id) ?? 1));
  }
  F.cov.commerce = F.pop > 0 ? Math.min(1, commerce / F.pop) : 1; F.commerce = commerce; F.cov.repas ??= 1; for (const k of SERVICE_KEYS) F.cov[k] = F.serv[k].cov;
  const comfort = hab[1] > 0 ? Math.min(1, (F.r.mobilier.use.confort || 0) / (hab[1] * PEOPLE.furniture)) : 0; F.cov.mobilier = comfort;
  const vital = Math.min(S.sat.repas, S.sat.eau); const mood = (vital >= NEEDS.low ? 1 : 0.5 + 0.5 * (vital / NEEDS.low)) * (1 - WASTE_LOSS * (1 - S.sat.dechets));
  // L'air pollué ne touche que les foyers proches des usines : la perte dépend de l'emplacement de chacun.
  const map = airOf(S); let lost = 0; F.air = 0; let homes = 0;
  for (const b of S.buildings) if (def(b).homes && !b.far) { const a = airAt(map, b); const n = homesOf(b) * S.occ; lost += n * PEOPLE.income[(b.act || 1) - 1] * a * AIR.loss; F.air = Math.max(F.air, a); if (a > AIR.bad) homes += 1; }
  F.airHomes = homes; F.airLost = lost * mood;
  F.money.homes = (hab[0] * PEOPLE.income[0] + hab[1] * PEOPLE.income[1] * (1 + PEOPLE.comfortBonus * comfort * S.sat.dechets) - lost) * mood;
  F.money.sales = RES_KEYS.reduce((n, r) => n + (F.r[r].use.vente || 0) * priceOf(S, r), 0);
  F.money.charges = charges; F.net = F.money.homes + F.money.sales - charges;
  F.money.repay = S.advance > 0 && F.net > 0 ? F.net * MONEY.repay : 0; F.net -= F.money.repay;
  return F;
}

// Partage des travailleurs : l'alimentation et le marché d'abord, puis la priorité choisie, puis le reste à parts égales.
function share(S, F, list, load, staff, pass) {
  const siteChain = new Set(); const mark = (r) => { if (siteChain.has(r)) return; siteChain.add(r); for (const d of Object.values(BUILDINGS)) if (d.out?.[r]) Object.keys(d.in || {}).forEach(mark); };
  if (S.priority === 'chantier' && stageOf(S)) Object.keys(stageOf(S).need).filter((r) => stageLeft(S, r) > 0).forEach(mark);
  const tier = (b) => { const d = def(b); if (d.essential) return 0; if (S.priority === 'chantier' && Object.keys(d.out || {}).some((r) => siteChain.has(r))) return 1; if (S.priority === 'industrie' && d.cat === 'industrie') return 1; if (S.priority === 'population' && (d.out?.mobilier || d.out?.bois)) return 1; return 2; };
  for (const k of ['o', 't']) {
    let left = F.jobs[k].have; let need = 0; const rows = list.filter((b) => def(b).jobs[k]).map((b) => ({ b, t: tier(b), full: jobsOf(S, b)[k] }));
    for (const t of [0, 1, 2]) {
      const g = rows.filter((x) => x.t === t); const sum = g.reduce((n, x) => n + x.full * load(x.b), 0); need += sum;
      const ratio = sum > EPS ? Math.min(1, left / sum) : 1; left -= sum * ratio;
      for (const x of g) staff.set(x.b.id, ratio >= 1 ? 1 : ratio * load(x.b));
    }
    if (pass === 0) F.jobs[k].need = need;
    F.jobs[k].used = F.jobs[k].have - left;
  }
}

const SOFT = { dechets: 1, entretien: 1 }; // ces deux services n'arrêtent rien : l'un salit la ville, l'autre use les machines
// Partage des services, comme celui des équipes : foyers et vivres d'abord et à égalité, puis le reste à parts égales.
function services(S, F, list, hab, load, staff, serv, pass) {
  serv.clear(); F.serv ||= {}; const free = S.relief > 0;
  // Un foyer en recul garde le besoin de son niveau acquis, sinon il oscillerait entre deux niveaux.
  const folk = [0, 0]; for (const b of S.buildings) if (def(b).homes) folk[(b.lvl || 1) - 1] += homesOf({ ...b, act: b.lvl }) * S.occ;
  for (const k of SERVICE_KEYS) {
    const d = SERVICES[k]; let cap = d.base; for (const b of list) { const s = servOf(b); if (s?.k === k) cap += s.q * (staff.get(b.id) ?? 1); }
    const home = folk[0] * d.person[0] + folk[1] * d.person[1]; const users = list.filter((b) => def(b).use?.[k]); const sum = (g) => g.reduce((n, b) => n + useOf(S, b, k) * load(b), 0);
    const need = home + sum(users); const first = home + sum(users.filter((b) => def(b).essential)); let left = cap; const cov = free || first < EPS ? 1 : Math.min(1, cap / first);
    // Les déchets se partagent entre tous et ne freinent jamais une usine : ils salissent la ville.
    const out = { cap, need: pass ? F.serv[k].need : need, home, load: cap > EPS ? Math.min(1, need / cap) : 0, cov: SOFT[k] ? (free || need < EPS ? 1 : Math.min(1, cap / need)) : cov };
    F.serv[k] = out; if (SOFT[k] || free) continue;
    for (const vital of [true, false]) {
      const g = users.filter((b) => !!def(b).essential === vital); const q = sum(g) + (vital ? home : 0); const ratio = q > EPS ? Math.min(1, Math.max(0, left) / q) : 1; left -= q * ratio; if (ratio >= 1) continue;
      for (const b of g) { const v = ratio * load(b); if (!serv.has(b.id) || v < serv.get(b.id).v) serv.set(b.id, { v, k }); }
    }
  }
}

export const essentialWorkers = (S) => S.buildings.filter((b) => def(b).essential && running(b)).reduce((n, b) => n + (jobsOf(S, b).o || 0), 0);

/** Pourquoi une résidence ne passe pas au niveau 2 (null si tout est réuni). `forced` : demande du joueur. */
export function promotionBlock(S, b, F, forced = false) {
  if (b.type !== 'residence' || b.lvl > 1) return 'max';
  if (b.lock) return 'verrou';
  if (S.sat.repas < NEEDS.ok) return 'repas';
  if (S.sat.eau < NEEDS.ok) return 'eau';
  if (S.sat.commerce < NEEDS.ok) return 'commerce';
  if (!(S.relief > 0) && F.serv.courant.cap < F.serv.courant.home + def(b).homes[1] * SERVICES.courant.person[1]) return 'courant';
  if (F.jobs.o.have - 5 < essentialWorkers(S)) return 'ouvriers';
  if (!forced && F.jobs.t.need <= F.jobs.t.have + EPS) return 'inutile';
  return null;
}

const push = (ev, type, data = {}) => { ev.push({ type, ...data }); };

/** Fait avancer la partie de `dt` secondes simulées et renvoie les évènements marquants. */
export function step(S, dt = 1, opts = {}) {
  const ev = []; const away = !!opts.away; const m = dt / 60; const F = compute(S, dt, { essentialOnly: opts.essentialOnly });
  for (const r of RES_KEYS) S.stock[r] = Math.max(0, F.stock[r]);
  S.time += dt; S.pr += F.pr * m;
  const cash = away ? Math.max(0, F.net) : F.net;
  if (F.money.repay) S.advance = Math.max(0, S.advance - F.money.repay * m);
  S.credits = Math.max(0, S.credits + cash * m); // sous zéro, le fonds de continuité couvre les services vitaux

  // Chantier et commandes : ce qui a quitté le stock est reçu dans le même pas
  for (const r of RES_KEYS) {
    const c = (F.r[r].use.chantier || 0) * m; if (c > 0) S.site[r] = (S.site[r] || 0) + c;
    let q = (F.r[r].use.commande || 0) * m;
    for (const o of S.orders) if (q > 0 && o.on && o.res === r) { const x = Math.min(q, o.qty - o.got); o.got += x; q -= x; }
    S.made[r] = (S.made[r] || 0) + F.r[r].made * m;
  }
  const st = stageOf(S);
  if (st && Object.keys(st.need).every((r) => stageLeft(S, r) < 1e-6) && serviceReady(S, st)) {
    S.stage += 1; S.site = {}; S.credits += st.credits; S.pr += st.pr; push(ev, 'jalon', { id: st.id, credits: st.credits, pr: st.pr });
  }
  for (const o of S.orders.filter((x) => x.on && x.got >= x.qty - 1e-6)) { S.credits += o.credits; S.ordersDone += 1; push(ev, 'commande', { res: o.res, credits: o.credits }); S.orders.splice(S.orders.indexOf(o), 1); }
  if (S.redress > 0) { S.redress -= dt; if (S.redress <= 0) { S.redress = 0; S.credits += MODES[S.mode].redress; push(ev, 'redressement', { credits: MODES[S.mode].redress }); } }

  // Besoins : une baisse est progressive, une correction se voit tout de suite. Rien ne se dégrade pendant une absence.
  const k = Math.min(1, dt / NEEDS.smooth);
  for (const n of ['repas', 'commerce', ...SERVICE_KEYS]) { const v = S.sat[n] + (F.cov[n] - S.sat[n]) * k; S.sat[n] = away || F.cov[n] > S.sat[n] ? Math.max(S.sat[n], F.cov[n]) : v; }
  if (S.relief > 0 && !away) { S.relief = Math.max(0, S.relief - dt); if (!S.relief) push(ev, 'provisoire'); }
  const vital = Math.min(S.sat.repas, S.sat.eau); const goal = vital >= NEEDS.ok ? 1 : 0.6 + 0.4 * (vital / NEEDS.ok); const occ = S.occ + (goal - S.occ) * Math.min(1, dt / 90);
  S.occ = away ? Math.max(S.occ, occ) : occ; if (goal === 1 && S.occ > 0.995) S.occ = 1;
  if (!away) recover(S, F, ev);
  wear(S, F, m, away);
  if (!away) people(S, F, dt, ev);

  // Trésorerie vide et solde négatif : on met en veille l'activité non essentielle la plus coûteuse, une à la fois.
  if (!away && S.credits <= 0 && F.net < 0 && S.time - (S.lastSusp || 0) >= 3) {
    const b = S.buildings.filter((x) => running(x) && !def(x).essential && !def(x).homes).sort((a, z) => (F.b.get(z.id)?.cost || 0) - (F.b.get(a.id)?.cost || 0))[0];
    if (b) { b.susp = true; S.lastSusp = S.time; push(ev, 'veille', { id: b.id, building: b.type }); }
  }
  for (const id of Object.keys(TECHS)) if (!S.seenTech.includes(id) && !has(S, id) && TECHS[id].if(S) && (!TECHS[id].after || has(S, TECHS[id].after)) && S.pr >= TECHS[id].pr) { S.seenTech.push(id); push(ev, 'recherche', { id }); }
  if (S.time - (S.lastHist ?? -60) >= 30) { S.lastHist = S.time; S.hist.push([Math.round(S.time), Math.round(S.credits), Math.round(F.net), F.pop]); if (S.hist.length > 120) S.hist.shift(); }
  S.flow = F;
  return ev;
}

/** Dès que la ville peut nourrir et servir tout le monde, les habitants et les niveaux perdus reviennent d'un coup.
 *  On le vérifie sur la ville pleine : sinon elle se remplirait puis se viderait sans fin. */
function recover(S, F, ev) {
  const lost = S.buildings.filter((b) => b.act && b.act < b.lvl); if ((S.occ >= 1 && !lost.length) || Math.min(F.cov.repas, F.cov.eau) < NEEDS.ok) return;
  const full = { ...S, occ: 1, buildings: S.buildings.map((b) => (lost.includes(b) ? { ...b, act: b.lvl } : b)) }; const T = compute(full);
  if (T.r.repas.made < T.r.repas.demand - 0.05 || Math.min(T.cov.repas, T.cov.eau) < NEEDS.ok || (lost.length && T.cov.courant < NEEDS.back)) return;
  S.occ = 1; S.hunger = 0; S.restore = 0; for (const b of lost) { b.act = b.lvl; push(ev, 'retour', { id: b.id }); }
}
/** Après une décision du joueur : applique tout de suite ce qu'elle corrige, même en pause. */
export function settle(S) { const ev = []; S.flow = compute(S); for (const n of Object.keys(S.sat)) S.sat[n] = Math.max(S.sat[n], S.flow.cov[n] ?? 0); recover(S, S.flow, ev); S.flow = compute(S); return ev; }

/** Usure selon la production réelle, puis réparations : les machines les plus abîmées d'abord, sans rien demander au joueur. */
function wear(S, F, m, away) {
  const list = S.buildings.filter((b) => def(b).use?.entretien); let pool = F.serv.entretien.cap * m;
  if (!away && !(S.relief > 0)) for (const b of list) b.hp = Math.max(0, (b.hp ?? 1) - useOf(S, b, 'entretien') * (F.b.get(b.id)?.x || 0) * m * WEAR.unit);
  for (const b of list.sort((a, z) => (a.hp ?? 1) - (z.hp ?? 1) || a.id - z.id)) { const miss = (1 - (b.hp ?? 1)) / WEAR.unit; const q = Math.min(miss, pool); if (q > 0) { b.hp = Math.min(1, b.hp + q * WEAR.unit); pool -= q; } }
}

function people(S, F, dt, ev) {
  const slow = MODES[S.mode].regress; const homes = S.buildings.filter((b) => b.type === 'residence');
  const vital = Math.min(S.sat.repas, S.sat.eau, homes.some((b) => b.lvl > 1) ? S.sat.courant : 1);
  if (vital < NEEDS.bad) {
    S.hunger += dt;
    if (S.hunger >= NEEDS.regressAfter * slow) { const b = homes.find((x) => x.act === 2); S.hunger = (NEEDS.regressAfter - NEEDS.regressNext) * slow; if (b) { b.act = 1; push(ev, 'recul', { id: b.id }); } }
  } else S.hunger = Math.max(0, S.hunger - dt * 2);
  if (vital > NEEDS.back) { S.restore += dt; if (S.restore >= NEEDS.restoreEvery) { S.restore = 0; const b = homes.find((x) => x.act < x.lvl); if (b) { b.act = b.lvl; push(ev, 'retour', { id: b.id }); } } } else S.restore = 0;
  const next = homes.find((b) => !promotionBlock(S, b, F));
  if (next) { S.promo += dt; if (S.promo >= 20) { S.promo = 0; next.lvl = 2; next.act = 2; push(ev, 'promotion', { id: next.id }); } } else S.promo = 0;
}

/** Absence : lots ordinaires seulement, sans crise ni dette. Les activités non couvertes par les recettes attendent. */
export function catchUp(S, seconds) {
  const total = Math.min(8 * 3600, Math.max(0, seconds)); const before = { credits: S.credits, pr: S.pr, stock: { ...S.stock }, stage: S.stage };
  const essentialOnly = compute(S, 5).net < 0; const ev = [];
  for (let t = 0; t < total; t += 5) ev.push(...step(S, 5, { away: true, essentialOnly }));
  S.flow = compute(S);
  return { seconds: total, essentialOnly, events: ev, credits: S.credits - before.credits, pr: S.pr - before.pr, stage: S.stage - before.stage, stock: Object.fromEntries(RES_KEYS.map((r) => [r, S.stock[r] - before.stock[r]]).filter(([, q]) => Math.abs(q) >= 1)) };
}

/** Avance jusqu'au prochain évènement utile (ou jusqu'à ce que `until` soit vrai), 30 minutes simulées au plus. */
export function advance(S, until = () => false, max = 1800) {
  const t0 = S.time;
  if (until(S)) return { seconds: 0, events: [], reached: true };
  while (S.time - t0 < max) { const ev = step(S, 1); if (ev.length) return { seconds: S.time - t0, events: ev }; if (until(S)) return { seconds: S.time - t0, events: [], reached: true }; }
  return { seconds: S.time - t0, events: [] };
}
