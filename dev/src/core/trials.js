// Trois situations courtes du GDD (page 38), jouables à part de la campagne.
import * as C from './commands.js';
import { suggest, connection, areaOf } from './world.js';
import { compute } from './economy.js';

function put(S, type, extra = {}) {
  const p = suggest(S, type); if (!p) return null; S.roads.push(...connection(S, p.c, p.r, undefined, ...areaOf(S, type, 0, p.turn ?? null)));
  const b = Object.assign(C.make(S, type, p.c, p.r, p.turn ?? null), extra); S.buildings.push(b); C.relink(S); return C.pave(S, b);
}
const lockAll = (S) => S.buildings.forEach((b) => { if (b.type === 'residence' && b.lvl === 1) b.lock = true; });
const done = (S) => { S.relief = 1e9; /* un seul problème à la fois : les services sont offerts */ C.relink(S); S.flow = compute(S); C.refreshOrders(S); return S; };

export const TRIALS = {
  repas: {
    make() { const S = C.newGame({ village: true, seed: 21, slot: 'essai-repas' }); put(S, 'ferme'); put(S, 'cuisine'); for (let k = 0; k < 4; k += 1) put(S, 'residence'); put(S, 'marche'); S.stock.repas = 6; S.credits = 420; return done(S); },
    won: (S) => S.time > 30 && S.sat.repas >= 0.95 && S.flow.r.repas.made >= S.flow.r.repas.demand - 0.05,
  },
  techniciens: {
    make() { const S = C.newGame({ village: true, seed: 34, slot: 'essai-techniciens' }); for (const t of ['ferme', 'cuisine', 'cuisine', 'mine_fer', 'mine_fer', 'labo', 'marche']) put(S, t); for (let k = 0; k < 6; k += 1) put(S, 'residence', k < 1 ? { lvl: 2, act: 2 } : { lock: true }); put(S, 'acierie'); S.stage = 3; S.stock.fer = 40; S.reserve.acier = 60; S.credits = 500; lockAll(S); return done(S); },
    won: (S) => { const a = S.buildings.find((b) => b.type === 'acierie'); const f = a && S.flow.b.get(a.id); return S.time > 20 && !!f && !f.causes.some((c) => c.k === 'travail') && S.flow.jobs.t.have >= 9 && f.x > 0.9; },
  },
  deficit: {
    make() { const S = C.newGame({ village: true, seed: 55, slot: 'essai-deficit' }); for (const t of ['ferme', 'ferme', 'cuisine', 'cuisine', 'mine_fer', 'scierie', 'menuiserie', 'marche']) put(S, t); for (let k = 0; k < 3; k += 1) put(S, 'residence', k < 2 ? { lvl: 2, act: 2 } : { lock: true }); put(S, 'acierie'); S.stage = 3; S.feedSite = false; S.reserve.acier = 60; S.credits = 30; S.stock.fer = 60; lockAll(S); return done(S); },
    won: (S) => S.time > 30 && S.flow.net > 5 && S.credits > 0 && !S.buildings.some((b) => b.susp),
  },
};
