// Missions facultatives : des idées avec une récompense, dans l'ordre que l'on veut. Aucune n'est nécessaire pour finir ITER.
// `from` : étape finie à partir de laquelle la mission apparaît. `pay` : crédits, points de recherche.
import { BUILDINGS, JOBS, NEEDS } from './data.js';
import { sectors } from './goals.js';

const count = (S, f) => S.buildings.filter((b) => !b.far && f(b)).length;
const type = (S, k) => count(S, (b) => b.type === k);
const folk = (i) => (S) => S.flow?.hab[i] || 0;
/** `v` lit l'avancée, `n` est le but à atteindre. */
export const MISSIONS = {
  arrivee: { from: 0, icon: 'pop', v: (S) => S.flow?.pop || 0, n: 40, pay: [100, 0] },
  pierre: { from: 0, icon: 'pierre', v: (S) => S.made.pierre || 0, n: 20, pay: [100, 0] },
  quartier: { from: 0, icon: 'home', v: (S) => type(S, 'residence'), n: 10, pay: [150, 0] },
  cuisine: { from: 0, icon: 'repas', v: (S) => S.made.repas || 0, n: 60, pay: [150, 0] },
  menuisier: { from: 1, icon: 'mobilier', v: (S) => S.made.mobilier || 0, n: 20, pay: [250, 4] },
  techniciens: { from: 1, icon: 't', v: folk(1), n: 15, pay: [300, 5] },
  savoir: { from: 2, icon: 'research', v: (S) => S.techs.length, n: 2, pay: [300, 10] },
  propre: { from: 2, icon: 'dechets', v: (S) => (count(S, (b) => BUILDINGS[b.type].serv?.dechets) && S.sat.dechets >= NEEDS.ok ? 1 : 0), n: 1, pay: [300, 5] },
  parc: { from: 2, icon: 'tree', v: (S) => type(S, 'parc'), n: 3, pay: [250, 5] },
  vente: { from: 3, icon: 'credits', v: (S) => Object.values(S.autosell).filter(Boolean).length, n: 2, pay: [400, 5] },
  niveau: { from: 3, icon: 'up', v: (S) => count(S, (b) => BUILDINGS[b.type].out && b.lvl >= 3), n: 2, pay: [500, 10] },
  equipe: { from: 3, icon: 'pop', v: (S) => Object.keys(S.crew || {}).length, n: 1, pay: [400, 10] },
  carte: { from: 4, icon: 'map', v: (S) => sectors(S), n: 1, pay: [500, 10] },
  sante: { from: 4, icon: 'sante', v: (S) => (type(S, 'clinique') && S.sat.sante >= NEEDS.ok ? 1 : 0), n: 1, pay: [600, 10] },
  habits: { from: 4, icon: 'vetements', v: (S) => S.made.vetements || 0, n: 60, pay: [600, 10] },
  emploi: { from: 4, icon: 'o', v: (S) => (S.flow && S.flow.pop >= 150 && JOBS.every((k) => S.flow.jobs[k].need <= S.flow.jobs[k].have + 0.05) ? 1 : 0), n: 1, pay: [700, 15] },
  navire: { from: 5, icon: 'convoi', v: (S) => S.ships.length, n: 1, pay: [800, 15] },
  ingenieurs: { from: 5, icon: 'i', v: folk(2), n: 25, pay: [1200, 25] },
  tresor: { from: 5, icon: 'credits', v: (S) => S.credits, n: 10000, pay: [1500, 25] },
  amis: { from: 5, icon: 'monde', v: (S) => Object.keys(S.partners).length, n: 2, pay: [1500, 30] },
  ecole: { from: 6, icon: 'savoirs', v: (S) => (type(S, 'ecole') && S.sat.savoirs >= NEEDS.ok ? 1 : 0), n: 1, pay: [1800, 40] },
  flotte: { from: 7, icon: 'convoi', v: (S) => S.ships.length, n: 3, pay: [3000, 50] },
  scientifiques: { from: 7, icon: 's', v: folk(3), n: 20, pay: [3000, 60] },
  monument: { from: 8, icon: 'france', v: (S) => count(S, (b) => BUILDINGS[b.type].monument), n: 2, pay: [4000, 80] },
  grandeville: { from: 8, icon: 'home4', v: (S) => S.flow?.pop || 0, n: 1000, pay: [6000, 100] },
};
export const MISSION_KEYS = Object.keys(MISSIONS);
/** Une mission réussie le reste, même si la ville change ensuite : 1 = récompense à prendre, 2 = récompense prise. */
export function missionState(S, k) { const m = MISSIONS[k]; const got = S.mis?.[k] || 0; const v = got ? m.n : Math.min(m.n, m.v(S)); return { k, v, n: m.n, icon: m.icon, pay: m.pay, ready: got === 1, done: got === 2, open: S.stage >= m.from }; }
export const missions = (S) => (S.land ? [] : MISSION_KEYS.map((k) => missionState(S, k)).filter((m) => m.open || m.done || m.ready));
/** Note les missions qui viennent d'être réussies et les renvoie. */
export function checkMissions(S) { const out = []; if (!S.flow || S.land) return out; S.mis ??= {}; for (const k of MISSION_KEYS) { const m = MISSIONS[k]; if (!S.mis[k] && S.stage >= m.from && m.v(S) >= m.n - 1e-6) { S.mis[k] = 1; out.push(k); } } return out; }
export function takeMission(S, k) { if (S.mis?.[k] !== 1) return { error: 'type' }; const [c, p] = MISSIONS[k].pay; S.mis[k] = 2; S.credits += c; S.pr += p; return { ok: true, credits: c, pr: p }; }
