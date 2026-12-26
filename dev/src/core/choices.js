// Imprévus et dilemmes : un toutes les 10 à 15 minutes, jamais deux à la fois. Sans réponse, le choix prudent est pris.
import { turn, took } from './calm.js';
import { seasonOf } from './chapters.js';
import { BUILDINGS } from './data.js';
import { GAMES, GAME_KEYS } from './games.js';
import { shift, mayorsOn } from './mayors.js';
import { folkComes } from './gaps.js';
import { airOk } from './mood.js';
import { balance } from './laws.js';

export const PACE = { first: 420, every: [600, 900], remind: 180, wait: 420 };
const own = (type) => (S) => S.buildings.some((b) => b.type === type && !b.far && !b.paused); const from = (n) => (S) => S.stage >= n;
/** Chaque choix : `cr` en parts de caisse (voir `unit`), `pr` en paliers, `perk` pendant `min` minutes, `stock`, `risk` : chance, puis suites.
 *  `safe` : numéro de la réponse prudente. `who` : celui qui parle. */
export const ASKS = {
  // Imprévus
  eclipse: { who: 'ines', if: own('solaire'), safe: 0, opts: [{ perk: { soleil: -1, conso: 0.1, joie: -3 }, min: 4 }, { cr: -4, perk: { soleil: -1, joie: 9 }, min: 6 }] },
  fouille: { who: 'marcel', if: from(1), safe: 2, opts: [{ pr: 3, perk: { chantier: -0.3 }, min: 6 }, { cr: -5 }, { cr: -2, perk: { joie: 8, chantier: -0.1 }, min: 10 }] },
  convoi: { who: 'marcel', if: from(3), safe: 2, opts: [{ cr: -4 }, { cr: -8, perk: { chantier: 0.25 }, min: 10 }, { perk: { chantier: -0.5 }, min: 5 }] },
  internet: { who: 'ines', if: own('labo'), safe: 1, opts: [{ cr: -4 }, { perk: { savoir: -0.6 }, min: 5 }, { perk: { savoir: -0.3, joie: 4 }, min: 5 }] },
  riviere: { who: 'marcel', if: (S) => seasonOf(S) === 1 && S.stage >= 2, safe: 1, opts: [{ cr: -5 }, { perk: { eau: -0.15, joie: -3 }, min: 6 }, { perk: { eau: -0.08, extraction: -0.1 }, min: 6 }] },
  grue: { who: 'marcel', if: from(2), safe: 1, opts: [{ cr: -5, perk: { chantier: 0.15 }, min: 6 }, { perk: { chantier: -0.35 }, min: 5 }] },
  nid: { who: 'camille', if: from(1), safe: 1, opts: [{ perk: { chantier: 0.1, joie: -8 }, min: 6 }, { perk: { chantier: -0.15, joie: 7 }, min: 8 }] },
  orage: { who: 'ines', if: from(2), safe: 0, opts: [{ perk: { usines: -0.15 }, min: 4 }, { risk: 0.6, win: { cr: 5 }, lose: { cr: -6, perk: { joie: -4 }, min: 6 } }] },
  // `own` : il faut ce bâtiment ; `play` : le mini-jeu proposé ensuite ; `check` : la suite dépend de l'état de la ville, pas du hasard
  incendie: { who: 'marcel', big: true, if: (S) => S.stage >= 3 && S.buildings.filter((b) => BUILDINGS[b.type].cat === 'industrie').length >= 3, safe: 2, opts: [{ own: 'caserne', perk: { usines: -0.05, joie: 4 }, min: 4, play: 'pompiers' }, { cr: -6, perk: { usines: -0.1 }, min: 4 }, { perk: { usines: -0.3, joie: -4 }, min: 5 }] },
  abimee: { who: 'marcel', big: true, if: (S) => S.stage >= 6 && S.stage <= 11, safe: 0, opts: [{ perk: { chantier: -0.25 }, min: 6 }, { cr: -7, perk: { chantier: -0.05 }, min: 4 }, { risk: 0.5, win: { perk: { joie: 2 }, min: 5 }, lose: { cr: -5, perk: { chantier: -0.5 }, min: 6 } }] },
  inspection: { who: 'viviane', if: from(3), safe: 1, opts: [{ check: 'ordre', win: { cr: 9, perk: { joie: 6 }, min: 12 }, lose: { cr: -5, perk: { chantier: -0.2 }, min: 6 } }, { cr: -2, perk: { chantier: -0.05 }, min: 5 }] },
  retardp: { who: 'ines', if: (S) => S.stage >= 6 && S.stage <= 11 && Object.keys(S.partners || {}).length > 0, safe: 1, opts: [{ cr: -8, perk: { chantier: 0.05 }, min: 6 }, { perk: { chantier: -0.3 }, min: 6 }, { stock: { acier: -80 }, perk: { chantier: -0.1, savoir: 0.1 }, min: 8 }] },
  decouverte: { who: 'ines', if: own('labo'), safe: 0, opts: [{ pr: 6, perk: { joie: 3 }, min: 8 }, { cr: 10 }, { pr: 2, perk: { chantier: 0.2, usines: 0.05 }, min: 10 }] },
  // Dilemmes
  foret: { who: 'camille', if: from(1), safe: 1, opts: [{ stock: { bois: 120 }, perk: { joie: -9 }, min: 12 }, { cr: -3, perk: { joie: 6 }, min: 12 }] },
  offre: { who: 'marcel', if: from(2), safe: 1, opts: [{ cr: 14, perk: { air: -0.35, joie: -7 }, min: 12 }, { perk: { joie: 5 }, min: 10 }, { cr: 6, perk: { air: -0.1 }, min: 10 }] },
  savant: { who: 'ines', if: own('labo'), safe: 1, opts: [{ risk: 0.45, win: { pr: 8 }, lose: { perk: { savoir: -0.4 }, min: 6 } }, { pr: 2 }] },
  verite: { who: 'marcel', if: from(3), safe: 0, opts: [{ perk: { chantier: -0.12, joie: 7 }, min: 8 }, { risk: 0.5, win: { cr: 6 }, lose: { cr: -4, perk: { joie: -12, ventes: -0.1 }, min: 12 } }] },
  classe: { who: 'camille', if: from(1), safe: 1, opts: [{ perk: { chantier: -0.1, joie: 8 }, min: 6 }, {}, { cr: -2, pr: 2, perk: { joie: 5 }, min: 6 }] },
  film: { who: 'camille', if: from(3), safe: 1, opts: [{ cr: 9, perk: { chantier: -0.25 }, min: 6 }, {}, { cr: 3, perk: { joie: 8, chantier: -0.1 }, min: 6 }] },
  voisin: { who: 'camille', if: (S) => S.stage >= 2 && S.stock.repas >= 60, safe: 1, opts: [{ stock: { repas: -50 }, perk: { ventes: 0.12, joie: 5 }, min: 12 }, {}] },
  peintre: { who: 'camille', if: from(1), safe: 0, opts: [{ perk: { joie: 6 }, min: 12 }, { cr: -3, perk: { joie: 12 }, min: 12 }, {}] },
  salaire: { who: 'marcel', if: from(2), safe: 0, opts: [{ cr: -5, perk: { joie: 6 }, min: 12 }, { perk: { usines: -0.12, joie: -8 }, min: 8 }, { perk: { usines: -0.05, equipe: 0.05, joie: 4 }, min: 10 }] },
  champion: { who: 'camille', if: from(2), safe: 1, opts: [{ cr: -4, perk: { joie: 11 }, min: 10 }, {}, { risk: 0.5, win: { cr: 7, perk: { joie: 14 }, min: 10 }, lose: { cr: -3, perk: { joie: -3 }, min: 6 } }] },
  // Voisins : `rel` change l'avis d'un ou deux maires
  fumees: { who: 'rosalie', if: (S) => mayorsOn(S), safe: 1, opts: [{ cr: -5, rel: { valclair: 14 } }, { rel: { valclair: -4 } }, { rel: { valclair: -12, aurore: 5 }, perk: { usines: 0.08 }, min: 10 }] },
  dette: { who: 'baptiste', if: (S) => mayorsOn(S), safe: 2, opts: [{ cr: -7, rel: { montrude: 16 } }, { risk: 0.6, win: { cr: 6, rel: { montrude: 10 } }, lose: { cr: -7, rel: { montrude: 4 } } }, { rel: { montrude: -7 } }] },
  statue: { who: 'hector', if: (S) => mayorsOn(S), safe: 1, opts: [{ cr: -4, rel: { aurore: 16, belrive: -4 }, perk: { joie: -4 }, min: 10 }, { rel: { aurore: -7 }, perk: { joie: 4 }, min: 8 }, { rel: { aurore: -3, belrive: 9 }, perk: { joie: 5 }, min: 8 }] },
  tournee: { who: 'isadora', if: (S) => mayorsOn(S), safe: 2, opts: [{ cr: -5, rel: { belrive: 14 }, perk: { joie: 12 }, min: 12 }, { cr: 5, rel: { belrive: -8 } }, { rel: { belrive: -3 } }] },
  querelle: { who: 'baptiste', if: (S) => mayorsOn(S) && S.stage >= 5, safe: 2, opts: [{ rel: { montrude: 12, valclair: -10 } }, { rel: { montrude: -10, valclair: 12 } }, { cr: -6, rel: { montrude: 6, valclair: 6 } }] },
  // Imprévus de la 0.7. `big` : le jeu se met en pause jusqu'à la réponse. `back` : suite racontée une heure plus tard. `find` : le chat à retrouver dans la ville
  aurore: { who: 'ines', if: from(3), safe: 1, opts: [{ perk: { joie: 11, courant: -0.12 }, min: 5 }, { cr: -3, perk: { joie: 6 }, min: 6 }] },
  inventeur: { who: 'marcel', if: from(2), safe: 1, opts: [{ risk: 0.5, win: { pr: 5, perk: { usines: 0.1 }, min: 12 }, lose: { cr: -5, perk: { joie: 3 }, min: 5 } }, { cr: -2, pr: 1 }, {}] },
  chat: { who: 'camille', if: (S) => S.stage >= 1 && S.buildings.filter((b) => b.type === 'residence').length >= 4, safe: 1, opts: [{ find: true }, { cr: -2, perk: { joie: 3 }, min: 6 }, { perk: { joie: -3 }, min: 5 }] },
  panne: { who: 'rosalie', if: (S) => mayorsOn(S), safe: 1, opts: [{ perk: { conso: -0.08 }, min: 6, rel: { valclair: 16 }, back: { risk: 1, win: { stock: { repas: 60 }, cr: 3 } } }, { cr: -4, rel: { valclair: 8 } }, { rel: { valclair: -7 } }] },
  meteorite: { who: 'ines', if: from(4), safe: 0, opts: [{ pr: 7, perk: { joie: 3 }, min: 8 }, { stock: { terres: 40, niobium: 25 } }, { cr: 9 }] },
  maree: { who: 'marcel', if: (S) => S.stage >= 2 && S.buildings.some((b) => b.type === 'plage' || b.type === 'port'), safe: 0, opts: [{ stock: { acier: 60, cuivre: 40, bois: 50 }, perk: { chantier: -0.1 }, min: 4, play: 'fouilles' }, { cr: -3, pr: 3, perk: { joie: 7 }, min: 10 }, { perk: { joie: -5 }, min: 6 }] },
  manif: { who: 'odile', if: (S) => (S.laws || []).length >= 2 && forgotten(S), safe: 0, opts: [{ cr: -4, perk: { joie: 5 }, min: 10 }, { risk: 0.55, win: { perk: { joie: 8 }, min: 10 }, lose: { perk: { joie: -8 }, min: 8 } }, { perk: { joie: -7, usines: -0.05 }, min: 8 }] },
  // Dilemmes de la 0.7
  tempete50: { who: 'camille', big: true, if: from(3), safe: 1, opts: [{ stock: { repas: -40 }, perk: { joie: 6, foyers: -0.04 }, min: 10, back: { risk: 0.8, win: { cr: 8, perk: { joie: 6, usines: 0.04 }, min: 15 }, lose: { perk: { joie: -4 }, min: 8 } } }, { cr: -6, perk: { joie: 3 }, min: 8 }, { perk: { joie: -9 }, min: 10 }] },
  defaut: { who: 'marcel', big: true, if: from(4), safe: 0, opts: [{ perk: { chantier: -0.25 }, min: 6, back: { risk: 1, win: { perk: { joie: 5, chantier: 0.15 }, min: 12 } } }, { back: { risk: 0.45, win: { cr: 4 }, lose: { cr: -9, perk: { chantier: -0.4, joie: -6 }, min: 8 } } }] },
  partage: { who: 'ines', big: true, if: own('labo'), safe: 0, opts: [{ pr: 3, perk: { joie: 4 }, min: 10, back: { risk: 0.8, win: { pr: 8 }, lose: { pr: 1 } } }, { cr: 12, back: { risk: 0.5, win: { cr: 4 }, lose: { perk: { savoir: -0.15 }, min: 10 } } }] },
  gratuit: { who: 'camille', if: (S) => S.stage >= 3 && seasonOf(S) === 3, safe: 1, opts: [{ perk: { joie: 10, conso: -0.06, foyers: -0.05 }, min: 12, back: { risk: 1, win: { cr: 5, perk: { joie: 4 }, min: 10 } } }, { cr: -4, perk: { joie: 5 }, min: 10 }, { perk: { joie: -5 }, min: 8 }] },
  journal_genant: { who: 'camille', if: from(3), safe: 0, opts: [{ perk: { joie: 4, chantier: -0.05 }, min: 8, back: { risk: 0.75, win: { perk: { ventes: 0.08, joie: 3 }, min: 12 }, lose: { perk: { joie: -4 }, min: 6 } } }, { perk: { joie: -3 }, min: 6, back: { risk: 0.4, win: { perk: { joie: 1 }, min: 4 }, lose: { cr: -6, perk: { joie: -8 }, min: 10 } } }] },
  robot: { who: 'marcel', big: true, if: from(5), safe: 1, opts: [{ cr: -8, perk: { equipe: 0.08, joie: -6 }, min: 15, back: { risk: 0.5, win: { perk: { usines: 0.08 }, min: 12 }, lose: { perk: { joie: -5 }, min: 8 } } }, { perk: { joie: 5 }, min: 10 }, { cr: -11, perk: { equipe: 0.05, joie: 3 }, min: 15 }] },
  // Moments du chantier : ils arrivent quand l'étape atteint une part donnée
  cuve: { who: 'marcel', at: [5, 0.2], safe: 0, opts: [{ perk: { chantier: -0.1, joie: 4 }, min: 5 }, { risk: 0.6, win: { perk: { chantier: 0.4 }, min: 10 }, lose: { cr: -7, perk: { chantier: -0.3 }, min: 6 } }] },
  ministre: { who: 'camille', at: [5, 0.6], safe: 1, opts: [{ cr: -5, perk: { joie: 10, ventes: 0.1 }, min: 12 }, { perk: { joie: 2 }, min: 5 }, { pr: 4, perk: { chantier: -0.15 }, min: 6 }] },
  plan: { who: 'ines', at: [6, 0.5], safe: 0, opts: [{ cr: -4 }, { perk: { chantier: -0.25 }, min: 6 }, { risk: 0.5, win: { pr: 6 }, lose: { perk: { chantier: -0.4 }, min: 6 } }] },
  partenaires: { who: 'ines', at: [8, 0.5], safe: 1, opts: [{ cr: -8, perk: { chantier: 0.3 }, min: 12 }, { perk: { chantier: -0.1, joie: 4 }, min: 8 }] },
  nuits: { who: 'marcel', at: [10, 0.4], safe: 1, opts: [{ perk: { chantier: 0.4, joie: -10 }, min: 10 }, { perk: { joie: 6 }, min: 10 }] },
};
export const ASK_KEYS = Object.keys(ASKS); export const BACK = 3600; // une suite arrive une heure de jeu plus tard
/** Un camp dont les lois votées vont toujours contre lui. */
function forgotten(S) { const B = balance(S); return Object.values(B).some((v) => v <= -2); }
/** Une décision importante attend : la partie s'arrête jusqu'à la réponse. */
export const holding = (S) => !!(S.ask && ASKS[S.ask.id]?.big);
/** Une part : environ une minute de revenus d'une ville de cette taille. */
export const unit = (S) => Math.max(60, Math.round((S.flow?.pop || 0) * 1.1 / 10) * 10);
const prOf = (S, n) => n * (3 + 3 * S.stage);
/** Ce qu'une réponse coûte ou rapporte, en vraies quantités. */
export function gainsOf(S, o) { return { cr: Math.round((o.cr || 0) * unit(S)), pr: o.pr ? prOf(S, o.pr) : 0, stock: o.stock || {}, perk: o.perk || {}, min: o.min || 0, rel: o.rel || {} }; }
/** Vérifications faites par l'inspectrice : le joueur voit la réponse avant de choisir. */
export const CHECKS = { ordre: (S) => airOk(S) && !S.buildings.some((b) => b.trip) && (S.sat.dechets ?? 1) >= 0.95 };
export function canPick(S, o) { if (o.own && !S.buildings.some((b) => b.type === o.own && !b.far && !b.paused && !b.susp)) return { error: 'batiment', type: o.own }; const g = gainsOf(S, o); if (g.cr < 0 && S.credits < -g.cr) return { error: 'credits', lack: -g.cr - S.credits }; for (const [r, q] of Object.entries(g.stock)) if (q < 0 && S.stock[r] < -q) return { error: 'matiere', res: r }; return { ok: true }; }
export const boost = (S, id, perk, min) => { (S.boosts ??= []).push({ id, perk, end: S.time + min * 60 }); };
function apply(S, id, o) { const g = gainsOf(S, o); S.credits = Math.max(0, S.credits + g.cr); S.pr += g.pr; for (const [r, q] of Object.entries(g.stock)) S.stock[r] = Math.max(0, S.stock[r] + q); for (const [k, n] of Object.entries(g.rel)) shift(S, k, n); if (g.min) boost(S, id, g.perk, g.min); }
/** Le joueur répond. Renvoie la suite : `won` vaut null quand il n'y avait pas de risque. */
export function answer(S, n, rand, ev = null) {
  const A = S.ask; const o = A && ASKS[A.id].opts[n]; if (!o) return { error: 'type' }; const can = canPick(S, o); if (can.error) return can; let won = null;
  if (o.risk || o.check) { won = o.check ? CHECKS[o.check](S) : rand() < o.risk; apply(S, A.id, won ? o.win : o.lose); } else apply(S, A.id, o); if (o.back) (S.echoes ??= []).push({ id: A.id, n, at: S.time + BACK }); if (o.find) S.cat = { n: Math.floor(rand() * 1e6), end: S.time + CAT }; S.ask = null; if (o.play) { S.play = { id: o.play, end: S.time + 480 }; ev?.push({ type: 'jeu', id: o.play }); } S.asked = [...(S.asked || []), A.id].slice(-10); S.told = (S.told || 0) + 1; return { ok: true, id: A.id, n, won, got: gainsOf(S, o.risk || o.check ? (won ? o.win : o.lose) : o) };
}
export const CAT = 240; // secondes pour retrouver le chat
export function findCat(S) { if (!S.cat) return { error: 'type' }; S.cat = null; const cr = 3 * unit(S); S.credits += cr; boost(S, 'chat', { joie: 8 }, 10); return { ok: true, cr }; }
/** La suite d'un ancien choix. */
function echo(S, rand, ev) { const i = (S.echoes || []).findIndex((e) => e.at <= S.time); if (i < 0 || !turn(S, 'suite')) return false; took(S, 'suite'); const [e] = S.echoes.splice(i, 1); const b = ASKS[e.id]?.opts[e.n]?.back; if (!b) return false; const won = rand() < b.risk; const o = won ? b.win : b.lose; apply(S, `s_${e.id}`, o); ev.push({ type: 'suite', id: e.id, n: e.n, won, got: gainsOf(S, o) }); return true; }
export const boostPerks = (S) => (S.boosts || []).filter((b) => b.end > S.time).map((b) => b.perk);
/** Part livrée de l'étape en cours. */
const partOf = (S, need) => { const l = Object.entries(need || {}); return l.length ? l.reduce((n, [r, q]) => n + Math.min(1, (S.site[r] || 0) / q), 0) / l.length : 0; };
/** Fait venir le prochain moment. `need` : besoins de l'étape en cours, `rand` : hasard de la partie. */
export function moments(S, need, rand, ev) {
  if (S.boosts?.length) S.boosts = S.boosts.filter((b) => b.end > S.time); if (S.prep != null || !S.stage) return;
  const A = S.ask; if (A) { if (!A.told && S.time >= A.at + PACE.remind) { A.told = true; ev.push({ type: 'rappel', id: A.id }); } if (S.time >= A.at + PACE.wait) { const o = ASKS[A.id].safe; const r = answer(S, canPick(S, ASKS[A.id].opts[o]).error ? ASKS[A.id].opts.findIndex((x) => !canPick(S, x).error && !x.risk) : o, rand, ev); if (r.error) S.ask = null; ev.push({ type: 'prudent', id: A.id }); } return; }
  if (S.cat && S.time >= S.cat.end) { S.cat = null; ev.push({ type: 'chat_rentre' }); } if (echo(S, rand, ev)) return;
  if (S.play && S.time >= S.play.end) S.play = null; if (S.event || S.play) return; const part = partOf(S, need);
  const now = ASK_KEYS.find((k) => ASKS[k].at?.[0] === S.stage && part >= ASKS[k].at[1] && !(S.moments || []).includes(k)); if (now) { if (!turn(S, 'moment')) return; took(S, 'moment'); S.moments = [...(S.moments || []), now]; S.ask = { id: now, at: S.time }; ev.push({ type: 'demande', id: now }); return; }
  S.nextAsk ??= S.time + PACE.first; if (S.time < S.nextAsk || !turn(S, 'moment')) return; S.nextAsk = S.time + PACE.every[0] + rand() * (PACE.every[1] - PACE.every[0]); S.turns = (S.turns || 0) + 1; if (S.turns % 3 === 0) { const k = folkComes(S, rand); if (k) { took(S, 'moment'); ev.push({ type: 'habitant', id: k }); return; } }
  if (S.turns % 2 === 0) { const list = GAME_KEYS.filter((k) => GAMES[k].if(S) && !(S.played || []).includes(k)); const k = list[Math.floor(rand() * list.length)]; if (k) { took(S, 'moment'); S.play = { id: k, end: S.time + 480 }; S.played = [...(S.played || []), k].slice(-6); ev.push({ type: 'jeu', id: k }); return; } }
  const list = ASK_KEYS.filter((k) => !ASKS[k].at && ASKS[k].if(S) && !(S.asked || []).includes(k)); const id = list[Math.floor(rand() * list.length)]; if (!id) return; took(S, 'moment'); S.ask = { id, at: S.time }; ev.push({ type: 'demande', id });
}
export const solarCut = (S) => 1 + Math.max(-1, S.perk?.soleil || 0);
