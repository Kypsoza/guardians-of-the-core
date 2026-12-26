// Une sollicitation à la fois : tout ce qui interpelle le joueur passe par la même file d'attente.
// Chaque système garde son propre rythme ; quand il est prêt, il attend son tour ici. Le plus ancien passe d'abord.
export const GAP = 300; // secondes de calme après chaque sollicitation
const FRESH = 3; // un système qui ne demande plus depuis trois secondes quitte la file

/** Est-ce le tour de `kind` ? À appeler à chaque pas tant que le système a quelque chose à dire. */
export function turn(S, kind) {
  const C = S.calm ??= { next: 0, line: {} }; const mine = C.line[kind]; C.line[kind] = { from: mine && S.time - mine.last <= FRESH ? mine.from : S.time, last: S.time };
  if (S.time < C.next || S.ask || S.play) return false;
  return !Object.entries(C.line).some(([k, w]) => k !== kind && S.time - w.last <= FRESH && w.from < C.line[kind].from);
}
/** La sollicitation est partie : le calme recommence. */
export function took(S, kind) { const C = S.calm ??= { next: 0, line: {} }; C.next = S.time + GAP; delete C.line[kind]; }
