// Mini-jeux : quand ils se proposent, et ce qu'ils rapportent. Le jeu lui-même est dans ui/games/.
const own = (type) => (S) => S.buildings.some((b) => b.type === type && !b.far); const from = (n) => (S) => S.stage >= n;
export const GAMES = {
  degustation: { who: 'camille', if: own('marche') }, soudure: { who: 'marcel', if: from(2) }, reseau: { who: 'ines', if: (S) => S.stage >= 3 && (S.flow?.power?.need || 0) > 30 }, trieur: { who: 'marcel', if: own('tri') },
  pompiers: { who: 'marcel', if: from(2) }, train: { who: 'marcel', if: from(3) }, laser: { who: 'ines', if: from(4) }, convoi: { who: 'marcel', if: from(4) }, froid: { who: 'ines', if: from(5) },
  puzzle: { who: 'ines', if: from(6) }, bobinage: { who: 'ines', if: from(6) }, fusee: { who: 'camille', if: from(7) }, isotopes: { who: 'ines', if: from(8) }, decoupe: { who: 'marcel', if: from(5) }, levage: { who: 'marcel', if: from(3) },
  avions: { who: 'camille', if: own('aeroport') }, fouilles: { who: 'ines', if: from(2) }, tuyaux: { who: 'marcel', if: own('pompe') }, penalty: { who: 'camille', if: own('stade') }, artifice: { who: 'camille', if: from(3) },
  conteneurs: { who: 'marcel', if: own('port') }, memoire: { who: 'ines', if: own('labo') }, telescope: { who: 'ines', if: from(4) }, facteur: { who: 'camille', if: from(2) }, photo: { who: 'camille', if: from(3) },
};
export const GAME_KEYS = Object.keys(GAMES); export const PRIZES = ['chantier', 'argent', 'recherche'];
export const HARD = 5; /** Difficulté d'un mini-jeu : elle monte doucement avec les réussites, et redescend après un échec. */
export const levelOf = (S, k) => S.skill?.[k] || 0;
export const REST = 480; // secondes entre deux récompenses gagnées en rejouant
/** Récompense selon les étoiles (1 à 3). */
export function prizeOf(S, stars, kind) {
  if (kind === 'chantier') return { perk: { chantier: 0.5 }, min: 2 + stars * 2 }; if (kind === 'argent') return { cr: Math.max(60, Math.round((S.flow?.pop || 0) * 1.1 / 10) * 10) * (1 + stars * 2) }; return { pr: Math.round((2 + 2 * S.stage) * (1 + stars)) };
}
export const paid = (S, k) => S.play?.id === k || (S.nextPrize || 0) <= S.time;
export function record(S, k, stars, score) { const old = S.scores?.[k]; const best = !old || score > old[1]; if (stars >= 2) S.skill = { ...S.skill, [k]: Math.min(HARD, (S.skill?.[k] || 0) + 1) }; else if (!stars && S.skill?.[k]) S.skill = { ...S.skill, [k]: S.skill[k] - 1 }; if (old && best && stars) (S.items ||= []).includes(`c_${k}`) || S.items.push(`c_${k}`); S.scores = { ...S.scores, [k]: [Math.max(stars, old?.[0] || 0), Math.max(score, old?.[1] || 0)] }; return best; }
export function takePrize(S, k, stars, kind) {
  if (!stars || !paid(S, k)) return { error: 'type' }; const g = prizeOf(S, stars, kind); S.credits += g.cr || 0; S.pr += g.pr || 0; if (g.min) (S.boosts ??= []).push({ id: 'jeu', perk: g.perk, end: S.time + g.min * 60 }); if (S.play?.id === k) S.play = null; S.nextPrize = S.time + REST; return { ok: true, ...g };
}
