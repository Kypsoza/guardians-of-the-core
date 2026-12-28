// Attente avant la découpe, rythme selon le fonds, et équipes du chantier à former à un nouveau métier (0.6.14).
export const PREP_KEYS = ['robots', 'equipes', 'depots'];
/** Ce qu'il faut préparer avant d'ouvrir le cœur : matières, argent et durée en secondes. */
export const READY = {
  robots: { need: { electronique: 20, outils: 40 }, cost: 0, time: 300 }, equipes: { need: {}, cost: 4000, time: 300 }, depots: { need: { beton: 60 }, cost: 0, time: 240 },
};
export const DRILL = 75; // secondes de formation gagnées par étoile au mini-jeu
/** L'attente ne concerne que les villes qui n'ont pas encore ouvert le cœur. */
export const prepOn = (S) => !!S.decom && S.done.includes('d_vider') && !S.done.includes('d_coeur') && S.project !== 'd_coeur' && !S.shelf?.d_coeur;
/** 'faire', 'cours' ou 'fini'. */
export const prepState = (S, k) => { const e = S.decom?.prep?.[k]; return e == null ? 'faire' : S.time >= e ? 'fini' : 'cours'; };
export const prepDone = (S) => !prepOn(S) || PREP_KEYS.every((k) => prepState(S, k) === 'fini');
/** `fast` : l'atelier de découpe essaie ses robots deux fois plus vite. */
export const prepTime = (k, fast) => READY[k].time * (k === 'robots' && fast ? 0.5 : 1);
export function startPrep(S, k, fast) {
  const d = READY[k]; if (!d || !prepOn(S) || prepState(S, k) !== 'faire') return { error: 'type' }; for (const [r, q] of Object.entries(d.need)) if (S.stock[r] < q) return { error: 'matiere', res: r, lack: Math.ceil(q - S.stock[r]) }; if (S.credits < d.cost) return { error: 'credits', lack: Math.ceil(d.cost - S.credits) };
  for (const [r, q] of Object.entries(d.need)) S.stock[r] -= q; S.credits -= d.cost; S.decom.prep = { ...S.decom.prep, [k]: S.time + prepTime(k, fast) }; return { ok: true };
}
/** Exercice de découpe, facultatif, une seule fois : chaque étoile raccourcit la formation. */
export const drillOpen = (S) => prepOn(S) && prepState(S, 'equipes') === 'cours' && !S.decom.drill;
export function drill(S, stars) { if (!drillOpen(S)) return { error: 'type' }; S.decom.drill = true; S.decom.prep.equipes -= DRILL * stars; return { ok: true, saved: DRILL * stars }; }

/** Part de vitesse d'une étape selon ce que le fonds a pu payer : moitié moins vite sans rien, jamais d'arrêt. */
export const paceFor = (paid, price) => 0.5 + 0.5 * Math.min(1, paid / price);
export const paceNow = (S) => S.decom?.pace?.[S.project] ?? 1;

// Équipes du chantier : quatre groupes de dix personnes. Sans métier au bout du délai, elles quittent la ville.
export const GROUPS = 4; export const GROUP = 10; export const STAY = 1200; export const REMIND = 300; export const TRAIN = 1500;
export const TRADES = { pilote: { usines: 0.02 }, trieur: { entretien: 0.04 }, guide: { foyers: 0.03 }, export: { ventes: 0.03 }, grands: { grands: 0.1 } };
export const JOBS_FOR = Object.keys(TRADES); export const TRADE_KEYS = JOBS_FOR.filter((k) => k !== 'grands'); /* les quatre métiers de la ville ; les bâtisseurs partent sur les grands programmes */ export const PILOT = 0.05; // chaque groupe de pilotes accélère aussi le démontage
const taught = (T) => Object.values(T.got).reduce((n, v) => n + v, 0);
export const staffLeft = (S) => { const T = S.decom?.staff; return !T || T.gone != null ? 0 : GROUPS - taught(T); };
export function train(S, k) {
  if (!TRADES[k] || staffLeft(S) < 1) return { error: 'type' }; if (S.credits < TRAIN) return { error: 'credits', lack: Math.ceil(TRAIN - S.credits) }; const T = S.decom.staff; S.credits -= TRAIN; T.got = { ...T.got, [k]: (T.got[k] || 0) + 1 }; if (staffLeft(S) < 1) T.gone = 0; return { ok: true, end: T.gone === 0 };
}
export const pilotGain = (S) => 1 + PILOT * (S.decom?.staff?.got.pilote || 0);
export const tradePerks = (S) => Object.entries(S.decom?.staff?.got || {}).map(([k, n]) => Object.fromEntries(Object.entries(TRADES[k]).map(([p, v]) => [p, v * n])));
/** Le délai ne court pas pendant une absence. */
export function crewTick(S, dt, ev, away) {
  const D = S.decom; if (D.prep && !D.ready && PREP_KEYS.every((k) => prepState(S, k) === 'fini')) { D.ready = true; if (prepOn(S)) ev.push({ type: 'decoupe_prete' }); }
  if (!D.staff) { if (S.done.includes('d_coeur') && !S.done.includes('d_terrain')) { D.staff = { left: STAY, got: {} }; ev.push({ type: 'equipes_libres' }); } return; }
  const T = D.staff; if (T.gone != null || away) return; const was = T.left; T.left = Math.max(0, was - dt); if (was > REMIND && T.left <= REMIND) ev.push({ type: 'equipes_bientot', n: staffLeft(S) * GROUP }); if (T.left <= 0) { T.gone = staffLeft(S); ev.push({ type: 'equipes_parties', n: T.gone * GROUP }); }
}
