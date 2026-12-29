// Passage d'une partie à la nouvelle région, sans jamais mettre la sauvegarde en danger.
// La partie d'origine reste en place jusqu'au dernier moment. Avant cela, tout se fait sur des copies ; une coupure à n'importe quel instant ne change rien.
//   place            la partie du joueur : remplacée d'un seul coup, à la fin
//   place:region     la partie d'avant, gardée ensuite pour pouvoir y revenir
//   place:region-ess la nouvelle partie, le temps d'être relue et vérifiée
//   place:region-new la partie de la nouvelle région, gardée quand le joueur revient à l'ancienne
import { oldLand, evolve, keepsake, REGION } from './region.js';
import { renew } from './renew.js';

export const TRIES = 2; // au-delà, la partie garde sa carte et le joueur peut relancer lui-même
export const BACKUP = (slot) => `${slot}:region`; export const TRIAL = (slot) => `${slot}:region-ess`; export const AFTER = (slot) => `${slot}:region-new`;
/** Mémoire des essais, par partie et par numéro de dessin : { n: essais commencés, off: refusée par le joueur, why }. */
const tag = (id) => `${id}@${REGION}`;
export const recordOf = (store, id) => (store.prefs.get('region') || {})[tag(id)] || { n: 0 };
export function record(store, id, x) { const all = store.prefs.get('region') || {}; if (x) all[tag(id)] = x; else delete all[tag(id)]; store.prefs.set('region', all); }
const same = (a, b) => !!a && !!b && a.sum === b.sum && a.gameId === b.gameId;

/** Cette enveloppe attend-elle la nouvelle région ? Lecture seule. Rend la partie ouverte, ou null. */
export function waiting(store, env) { let S; try { S = store.open(env); renew(S); } catch { return null; } return oldLand(S) ? S : null; }

/**
 * Convertit la partie rangée à cette place. `store` : { read, write, put, drop, open, pack, prefs }. `tell(étape)` avant chaque opération, `rest()` pour laisser l'écran vivre.
 * Rend { did: true, st, env, report }, ou { did: false, why } : la partie d'origine est alors intacte et jouable.
 */
export async function passage({ slot, env, store, device, tell = () => {}, rest = async () => {}, force = false }) {
  const mark0 = recordOf(store, env.gameId); if (!force && (mark0.off || mark0.n >= TRIES)) return { did: false, why: mark0.off ? 'refus' : 'essais' };
  const fail = async (why, more = {}) => { record(store, env.gameId, { ...recordOf(store, env.gameId), why }); await store.drop(TRIAL(slot)).catch(() => {}); return { did: false, why, ...more }; };
  let step = 'garde'; const at = async (k) => { step = k; tell(k); await rest(); };
  try {
    if (!waiting(store, env)) return { did: false, why: 'rien' };
    record(store, env.gameId, { ...mark0, off: false, n: (force ? 0 : mark0.n) + 1 }); // noté avant de commencer : une coupure compte comme un essai, rien ne tourne en rond
    await at('garde'); const now = await store.read(slot); if (!same(now, env)) return fail('conflit'); // un autre onglet, ou l'autre appareil, a déjà avancé
    const old = await store.read(BACKUP(slot)); if (old && old.gameId !== env.gameId) await store.put(`${BACKUP(slot)}:autre`, old);
    if (!same(old, env)) { const r = await store.put(BACKUP(slot), env); if (r?.error) return fail('place'); } const back = await store.read(BACKUP(slot)); if (!same(back, env)) return fail('copie'); if (!waiting(store, back)) return fail('copie');
    const S = store.open(env); renew(S); const run = evolve(S); let x; for (;;) { x = run.next(); if (x.done) break; await at(x.value); } const out = x.value; if (!out.ok) return fail('ville', { list: out.why });
    await at('fin'); const text = keepsake(S); const next = store.pack(S, device, env.seen, Date.parse(env.savedAt) || Date.now()); // l'heure ne bouge pas : l'absence sera comptée comme avant
    const w = await store.put(TRIAL(slot), next); if (w?.error) return fail('place'); const again = await store.read(TRIAL(slot)); if (!same(again, next)) return fail('relecture'); const Z = store.open(again); if (oldLand(Z) || keepsake(Z) !== text) return fail('relecture');
    const r = await store.write(slot, next, env.sum); if (r.newer || r.conflict) return fail('conflit'); if (r.error) return fail('place'); const kept = await store.read(slot); if (!same(kept, next)) { await store.write(slot, env); return fail('relecture'); }
    record(store, env.gameId, null); await store.drop(TRIAL(slot)); return { did: true, st: Z, env: next, report: out.report };
  } catch (e) { return fail('erreur', { step, error: String(e?.message || e) }); }
}
/** Revient à la partie d'avant la nouvelle région. Celle d'aujourd'hui est gardée à part, et relue avant tout. */
export async function goBack({ slot, now, store }) {
  const back = await store.read(BACKUP(slot)); if (!back) return { error: 'vide' }; let st; try { st = store.open(back); } catch { return { error: 'abime' }; } if (now && back.gameId !== now.gameId) return { error: 'autre' };
  if (now) { const r = await store.put(AFTER(slot), now); if (r?.error || !same(await store.read(AFTER(slot)), now)) return { error: 'place' }; }
  const seen = { ...back.seen }; for (const [k, v] of Object.entries(now?.seen || {})) seen[k] = Math.max(seen[k] || 0, v) + 1; const env = { ...back, seen }; // la copie en ligne doit reconnaître ce choix comme le plus récent
  record(store, back.gameId, { n: 0, off: true }); const r = await store.write(slot, env, now?.sum || null); if (!r.ok) { record(store, back.gameId, null); return { error: r.conflict ? 'conflit' : 'place' }; } return { ok: true, st, env };
}
/** Reprend la partie de la nouvelle région laissée de côté par un retour en arrière. */
export async function goForth({ slot, now, store }) {
  const next = await store.read(AFTER(slot)); if (!next) return { error: 'vide' }; let st; try { st = store.open(next); } catch { return { error: 'abime' }; } if (now && next.gameId !== now.gameId) return { error: 'autre' };
  if (now) { const r = await store.put(BACKUP(slot), now); if (r?.error || !same(await store.read(BACKUP(slot)), now)) return { error: 'place' }; } const seen = { ...next.seen }; for (const [k, v] of Object.entries(now?.seen || {})) seen[k] = Math.max(seen[k] || 0, v) + 1; const env = { ...next, seen };
  const r = await store.write(slot, env, now?.sum || null); if (!r.ok) return { error: r.conflict ? 'conflit' : 'place' }; record(store, next.gameId, null); return { ok: true, st, env };
}
