// Lois et conseil. Autant de lois que l'on veut : chacune a un avantage, un défaut, et des habitants qui l'aiment ou non.
// `tags` : ce que la loi défend. `perk` : ses effets. `not` : la loi contraire.
export const LAWS = {
  repas_ecole: { tags: { social: 2, argent: -1 }, perk: { joie: 9, table: 0.15 } },
  nuit_noire: { tags: { nature: 2, fete: -1 }, perk: { conso: 0.12, joie: -5 }, not: 'marche_nuit' },
  heures_sup: { tags: { travail: 2, social: -2, argent: 1 }, perk: { usines: 0.12, extraction: 0.12, joie: -9 }, not: 'quatre_jours' },
  sans_voiture: { tags: { nature: 2, argent: -1 }, perk: { air: 0.3, joie: 4, ventes: -0.08, chantier: -0.08 } },
  quatre_jours: { tags: { social: 2, travail: -2 }, perk: { joie: 13, usines: -0.12, extraction: -0.08 }, not: 'heures_sup' },
  energie_propre: { from: 5, tags: { nature: 2, science: 1, travail: -1 }, perk: { foyers: 0.08, joie: 3 }, stop: 'centrale' },
  portes_ouvertes: { from: 2, tags: { science: 2, fete: 1, travail: -1 }, perk: { savoir: 0.2, joie: 2, chantier: -0.15 } },
  taxe_air: { tags: { nature: 1, argent: 1, travail: -1 }, perk: { usines: -0.05, joie: 2 }, tax: 6 },
  marche_nuit: { tags: { fete: 2, argent: 1, nature: -1 }, perk: { ventes: 0.07, joie: 4, conso: -0.06 }, not: 'nuit_noire' },
  apprentis: { from: 4, tags: { science: 1, travail: 1, argent: -1 }, perk: { equipe: 0.08, charges: -0.08, joie: 2 } },
  logement: { from: 3, tags: { social: 2, argent: -2 }, perk: { joie: 10, foyers: -0.08 } },
  piece_locale: { from: 4, tags: { social: 1, argent: 1, travail: 1 }, perk: { usines: 0.06, foyers: 0.03, ventes: -0.12 } },
  service_civique: { from: 4, tags: { travail: 1, social: 1, science: -2 }, perk: { chantier: 0.14, savoir: -0.12 } },
  transports_gratuits: { from: 5, tags: { nature: 2, social: 1, argent: -2 }, perk: { air: 0.2, joie: 5, trajets: 0.1, charges: -0.06 } },
  budget_participatif: { from: 5, tags: { social: 2, fete: 1, argent: -1 }, perk: { joie: 6, charges: -0.04 } },
  sans_ecran: { from: 5, tags: { fete: 1, nature: 1, science: -2 }, perk: { joie: 7, conso: 0.05, savoir: -0.1 } },
  couvre_feu: { from: 4, tags: { social: 1, nature: 1, travail: -2 }, perk: { joie: 6, air: 0.05, chantier: -0.12 } },
};
export const LAW_KEYS = Object.keys(LAWS); export const LAWS_FROM = 2; export const WAIT = 180; export const FORCE = 12;
/** Cinq habitants, chacun avec son caractère. */
export const COUNCIL = { odile: { fete: 2, social: 1, argent: 1, travail: -1 }, yanis: { social: 2, travail: 1, science: -1 }, solange: { argent: 2, travail: 1, fete: -1, social: -1 }, lila: { nature: 2, fete: 1, travail: -1 }, amar: { science: 2, nature: 1, social: 1, argent: -1 } };
export const COUNCIL_KEYS = Object.keys(COUNCIL);
export const passed = (S, k) => !!S.laws?.includes(k);
export const lawsOpen = (S) => !S.land && S.prep == null && S.stage >= LAWS_FROM;
/** Équilibre politique : ce que défendent les lois déjà votées. Un camp trop servi lasse ceux qui aiment autre chose. */
export function balance(S) { const n = { social: 0, nature: 0, argent: 0, travail: 0, science: 0, fete: 0 }; for (const k of S.laws || []) for (const [g, v] of Object.entries(LAWS[k].tags)) n[g] += v; return n; }
export const trustOf = (S, who) => S.voices?.[who] || 0;
/** Une promesse non tenue : ce conseiller vote contre tout pendant un moment. */
export const angry = (S, who) => (S.grudge?.[who] || 0) > S.time;
/** Avis d'un conseiller : ce que la loi défend, sa confiance, et la lassitude quand un camp gagne tout le temps. */
export function opinion(S, who, k) {
  const like = COUNCIL[who]; const B = balance(S); let n = 0.2; for (const [g, v] of Object.entries(LAWS[k].tags)) { n += (like[g] || 0) * v; if (B[g] >= 3 && v > 0 && (like[g] || 0) <= 0) n -= 1; }
  if (angry(S, who)) return -9; const way = { verte: 'nature', savante: 'science', industrielle: 'travail', festive: 'fete' }[S.course?.k]; if (way && LAWS[k].tags[way] > 0) n += 0.6; // le cap de la ville aide les lois qui vont dans son sens
  return n + trustOf(S, who) * 0.7 + ((S.joy ?? 60) - 55) / 30;
}
export const votes = (S, k) => COUNCIL_KEYS.map((who) => ({ who, yes: opinion(S, who, k) > 0 }));
export const wins = (S, k) => votes(S, k).filter((v) => v.yes).length >= 3;
export function lawState(S, k) { const L = LAWS[k]; if (!L || !lawsOpen(S)) return 'ferme'; if (passed(S, k)) return 'votee'; if (S.stage < (L.from || 0)) return 'plus_tard'; if (L.not && passed(S, L.not)) return 'contraire'; if ((S.nextVote || 0) > S.time) return 'attente'; return 'pret'; }
export const shift = (S, who, n) => { S.voices = { ...S.voices, [who]: Math.max(-3, Math.min(3, trustOf(S, who) + n)) }; };
/** Vote du conseil. `force` : passer malgré un non. Cela coûte du bonheur et la confiance de ceux qui ont dit non. */
export function vote(S, k, force = false) {
  if (lawState(S, k) !== 'pret') return { error: 'type' }; const list = votes(S, k); const ok = wins(S, k); if (!ok && !force) return { error: 'vote', list };
  S.laws = [...(S.laws || []), k]; S.nextVote = S.time + WAIT; for (const v of list) if (v.yes) shift(S, v.who, 0.5); else shift(S, v.who, ok ? -0.5 : -1.5);
  if (!ok) { S.joy = Math.max(0, (S.joy ?? 60) - FORCE); (S.boosts ??= []).push({ id: 'force', perk: { joie: -FORCE }, end: S.time + 600 }); } return { ok: true, forced: !ok, list };
}
/** Retirer une loi est toujours possible. Ceux qui l'aimaient sont déçus. */
export function repeal(S, k) { if (!passed(S, k)) return { error: 'type' }; if ((S.nextVote || 0) > S.time) return { error: 'attente' }; for (const v of votes(S, k)) if (v.yes) shift(S, v.who, -0.5); S.laws = S.laws.filter((x) => x !== k); S.nextVote = S.time + WAIT; return { ok: true }; }
export const lawPerks = (S) => (S.laws || []).map((k) => LAWS[k].perk);
/** Argent de la taxe sur l'air, par minute : une petite somme par bâtiment qui salit. */
export const lawMoney = (S, B) => (S.laws || []).reduce((n, k) => n + (LAWS[k].tax ? LAWS[k].tax * S.buildings.filter((b) => (B[b.type]?.poll || 0) > 0 && !b.far && !b.paused).length : 0), 0);
export const lawStops = (S, type) => (S.laws || []).some((k) => LAWS[k].stop === type);
