// Joueur automatique : vérifie le rythme de la campagne (temps simulé à chaque étape). Usage : npm run bot
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { BUILDINGS } from '../src/core/data.js';
import { suggest } from '../src/core/world.js';

const PLAN = ['ferme', 'cuisine', 'residence', 'residence', 'scierie', 'pompe', 'cuisine', 'marche', 'residence', 'mine_fer', 'labo', 'centrale', 'menuiserie', 'residence', 'residence', 'cimenterie', 'tri', 'residence', 'maintenance', 'acierie', 'residence', 'cuisine', 'ferme', 'marche', 'residence', 'atelier'];
export function play(seed, mode = 'normal', log = false) {
  const S = C.newGame({ seed, mode }); let i = 0; const short = { eau: 0, courant: 0, dechets: 0, entretien: 0 }; let minNet = 0; let susp = 0; const marks = {};
  while (S.stage < 4 && S.time < 90 * 60) {
    for (const e of E.step(S, 1)) { if (e.type === 'jalon') marks[e.id] = Math.round(S.time / 60); if (e.type === 'veille') susp += 1; if (log) console.log(`${(S.time / 60).toFixed(1)} min`, e.type, e.id ?? e.res ?? ''); }
    minNet = Math.min(minNet, S.flow.net);
    for (const k of Object.keys(short)) if (S.flow.serv[k].need > S.flow.serv[k].cap + 0.05) short[k] += 1;
    if (S.time % 5) continue;
    for (const o of S.orders) if (!o.on && !['fer', 'beton', 'acier'].includes(o.res)) C.acceptOrder(S, o.id); C.refreshOrders(S);
    for (const t of ['ind1', 'aut1', 'env1', 'sci1', 'env2', 'ind2']) if (C.techState(S, t) === 'prete') C.research(S, t);
    if (S.credits > 200) for (const b of S.buildings) if (b.susp) C.setPaused(S, b.id, false);
    const type = PLAN[i]; if (!type) continue; const p = suggest(S, type); if (!p) { i += 1; continue; }
    const r = C.build(S, type, p.c, p.r); if (r.ok) { C.pave(S, r.b); if (log) console.log(`${(S.time / 60).toFixed(1)} min  + ${type}  solde ${S.flow.net.toFixed(0)}  hab ${S.flow.pop}  o ${S.flow.jobs.o.used.toFixed(0)}/${S.flow.jobs.o.have} t ${S.flow.jobs.t.used.toFixed(0)}/${S.flow.jobs.t.have}`); i += 1; }
    else if (r.error === 'matiere') C.buy(S, r.res, Math.min(20, r.lack));
    if (C.redressReady(S)) C.startRedress(S);
  }
  const out = { seed, mode, marks, end: Math.round(S.time / 60), credits: Math.round(S.credits), net: Math.round(S.flow.net), minNet: Math.round(minNet), susp, pop: S.flow.pop, hp: Math.min(...S.buildings.map((b) => b.hp ?? 1)).toFixed(2), air: `${S.flow.airHomes} ${S.flow.airLost.toFixed(1)}`, short, serv: Object.fromEntries(Object.entries(S.flow.serv).map(([k, v]) => [k, `${Math.round(v.need)}/${Math.round(v.cap)}`])), techs: S.techs }; Object.defineProperty(out, 'S', { value: S }); return out;
}
if (globalThis.process?.argv[1]?.endsWith('bot.mjs')) {
  if (process.argv[2] === 'log') console.log(play(7, 'normal', true));
  else for (const mode of ['detente', 'normal', 'expert']) for (const seed of [7, 42, 99]) console.log(JSON.stringify(play(seed, mode)));
}
