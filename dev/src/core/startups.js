// Quatre jeunes entreprises inventées, chacune avec une machine à fusion différente : on investit, on leur vend des pièces,
// on les rachète, ou on fait la course contre elles. Un prototype raté apprend toujours quelque chose.
// Et les centres de données, qui paient cher un courant sans aucune coupure.

import { compute, perksOf } from './economy.js';
import { priceOf } from './economy.js';
import { rng } from './world.js';
import { nationsOpen } from './nations.js';

/** `speed` : avancée par minute. `odds` : chance du premier prototype. `perk` : ce que la réussite apporte à ceux qui y ont cru. */
export const STARTUPS = {
  petit: { speed: 0.8, odds: 55, wants: [['conducteur', 25], ['electronique', 20]], perk: { courant: 0.05 } },
  ruban: { speed: 0.5, odds: 72, wants: [['alliage', 40], ['outils', 30]], perk: { conso: 0.05 } },
  pistons: { speed: 0.9, odds: 34, wants: [['pieces', 15], ['acier', 50]], perk: { usines: 0.05 } },
  anneaux: { speed: 0.65, odds: 45, wants: [['electronique', 25], ['silicium', 40]], perk: { savoir: 0.1 } },
};
export const STARTUP_KEYS = Object.keys(STARTUPS);
export const STAKE = 10000; export const STAKES = 3; export const BACK = 2.5; export const BUYOUT = 60000; export const EARLY = { at: 50, pr: 300 }; const SELL = 1.6; const REST = 600;
export const newStarts = () => Object.fromEntries(STARTUP_KEYS.map((k, i) => [k, { prog: 6 + i * 7, stake: 0, tries: 0, own: false, on: false, early: false, sold: -REST }]));
export const ally = (s) => s.stake > 0 || s.own;
export const chanceOf = (S, k) => Math.min(92, STARTUPS[k].odds + S.starts[k].tries * 15 + (S.starts[k].own ? 8 : 0));
/** L'entreprise la plus avancée parmi celles qui ne sont pas tes alliées : c'est elle qui fait la course. */
export function rivalNow(S) { if (!S.starts) return null; return STARTUP_KEYS.filter((k) => !S.starts[k].on && !ally(S.starts[k])).sort((a, b) => S.starts[b].prog - S.starts[a].prog)[0] || null; }
export function nudge(S, n) { const k = rivalNow(S); if (k) S.starts[k].prog = Math.min(99, S.starts[k].prog + n); }
export function startPerks(S) { if (!S.starts) return []; return STARTUP_KEYS.flatMap((k) => { const s = S.starts[k]; const half = s.early ? [scale(STARTUPS[k].perk, 0.5)] : []; return s.on && ally(s) ? [scale(STARTUPS[k].perk, s.own ? 1.5 : 1)] : half; }); }
const scale = (o, n) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v * n]));
export function startupsTick(S, F, dt, ev, away) {
  centre(S, F, dt, ev, away); if (!nationsOpen(S)) return; S.starts ??= newStarts(); if (away) return;
  for (const k of STARTUP_KEYS) {
    const s = S.starts[k]; if (s.on) continue; s.prog += (STARTUPS[k].speed * dt * (s.own ? 1.4 : 1)) / 60; if (s.prog < 100) continue;
    const R = rng((S.seed || 1) + 911 * (STARTUP_KEYS.indexOf(k) + 1) + 37 * s.tries); R(); const won = R() * 100 < chanceOf(S, k); const mine = ally(s);
    if (won) { s.on = true; s.prog = 100; const credits = Math.round(s.stake * BACK); S.credits += credits; if (!mine && (S.nat?.now || Object.values(S.nationalContracts || {}).some((c) => !c.done))) S.nat.beaten = true; S.perk = perksOf(S); ev.push({ type: 'proto_ok', k, credits, mine }); } else { s.tries += 1; s.prog = 55; const lost = Math.round(s.stake / 2); s.stake -= lost; const pr = mine ? 120 : 40; S.pr += pr; ev.push({ type: 'proto_non', k, lost, pr, mine }); }
  }
}
const no = (error, data) => ({ error, ...data }); const done = (S) => { S.perk = perksOf(S); S.flow = compute(S); return { ok: true }; }; const short = (S, n) => no('credits', { lack: Math.ceil(n - S.credits) });
export function invest(S, k) { const s = S.starts?.[k]; if (!s || s.on || s.own || s.stake >= STAKE * STAKES) return no('type'); if (S.credits < STAKE) return short(S, STAKE); S.credits -= STAKE; s.stake += STAKE; s.prog = Math.min(99, s.prog + 8); return done(S); }
export function buyOut(S, k) { const s = S.starts?.[k]; if (!s || s.on || s.own) return no('type'); const cost = BUYOUT - s.stake; if (S.credits < cost) return short(S, cost); S.credits -= cost; s.own = true; s.stake = 0; return done(S); }
export function early(S, k) { const s = S.starts?.[k]; if (!s || s.early || s.on || !ally(s) || s.prog < EARLY.at) return no('type'); if (S.pr < EARLY.pr) return no('points', { lack: Math.ceil(EARLY.pr - S.pr) }); S.pr -= EARLY.pr; s.early = true; return done(S); }
/** Ce que l'entreprise achète en ce moment, à bon prix. Vendre la fait avancer un peu. */
export function wantOf(S, k) { const s = S.starts[k]; const l = STARTUPS[k].wants; const [r, q] = l[(s.sales || 0) % l.length]; return { r, q, credits: Math.round((q * priceOf(S, r) * SELL) / 50) * 50, wait: Math.max(0, s.sold + REST - S.time) }; }
export function sellTo(S, k) { const s = S.starts?.[k]; if (!s || s.on) return no('type'); const w = wantOf(S, k); if (w.wait > 0) return no('type'); if (S.stock[w.r] < w.q) return no('matiere', { res: w.r, lack: Math.ceil(w.q - S.stock[w.r]), need: w.q }); S.stock[w.r] -= w.q; S.credits += w.credits; s.sold = S.time; s.sales = (s.sales || 0) + 1; s.prog = Math.min(99, s.prog + 4); return { ...done(S), credits: w.credits }; }

// --- Centres de données : une puissance constante, payée selon le temps servi sans coupure
export const CENTRES = { petit: { need: 60, time: 480, pay: 5000 }, moyen: { need: 160, time: 600, pay: 14000 }, grand: { need: 380, time: 720, pay: 36000 } };
export const centresOpen = (S) => !S.land && S.stage >= 8;
export const centreNeed = (S) => (S.dc && !S.land ? CENTRES[S.dc.k].need : 0);
export function takeCentre(S, k) { if (!CENTRES[k] || S.dc || !centresOpen(S)) return no('type'); S.dc = { k, left: CENTRES[k].time, ok: 0, all: 0 }; S.flow = compute(S); return { ok: true }; }
export function dropCentre(S) { if (!S.dc) return no('type'); S.dc = null; S.flow = compute(S); return { ok: true }; }
function centre(S, F, dt, ev, away) {
  const D = S.dc; if (!D || away) return; const good = F.power.groups.usines.v > 0.97; D.left -= dt; D.all += dt; if (good) D.ok += dt; else if (!D.cut) { D.cut = true; ev.push({ type: 'centre_coupe' }); }
  if (D.left > 0) return; const part = D.ok / D.all; const credits = Math.round((CENTRES[D.k].pay * (part > 0.97 ? 1 : part * 0.5)) / 50) * 50; S.credits += credits; S.dc = null; S.centres = (S.centres || 0) + (part > 0.97 ? 1 : 0); ev.push({ type: 'centre_fin', credits, good: part > 0.97 });
}
