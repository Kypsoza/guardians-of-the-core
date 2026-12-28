// Ce qu'une mise à jour change pour cette ville : quoi montrer, dans quel ordre, et quand. Le registre est dans core/novel.js.
import { NOVEL, RELEASES, mark } from './novel.js';
import { PAGES, isOpen } from './nav.js';
import { mainLine } from './fret.js';
import { VERSION } from './data.js';

/** Un geste est-il utile dans cette ville ? Lecture seule. */
export const CHECKS = { 'fret.convois': (S) => Object.keys(S.partners || {}).some((k) => S.partners[k]?.fret && !mainLine(S, k)) };
const age = (n) => RELEASES.indexOf(n.release);
/** Sujets encore valables : un sujet remplacé disparaît, même remplacé plusieurs fois de suite. */
export const live = (list = NOVEL) => { const gone = new Set(list.flatMap((n) => n.over || [])); return list.filter((n) => !gone.has(n.id)); };
/** Où mène un ancien sujet aujourd'hui, en suivant les remplacements. */
export function finalOf(id, list = NOVEL) { let at = id; for (let i = 0; i <= list.length; i += 1) { const n = list.find((x) => x.over?.includes(at)); if (!n) break; at = n.id; } return list.find((x) => x.id === at) || null; }
const ready = (S, n) => (n.open ? n.open(S) : n.go?.[0] === 'open' && PAGES[n.go[1]] ? isOpen(S, n.go[1]) : true);
/** 'attente' : pas encore accessible · 'verifier' : un geste utile ici · 'adapte' : conversion déjà faite · 'decouvrir' : prêt à être essayé. */
export const stateOf = (S, n) => (!ready(S, n) ? 'attente' : CHECKS[n.id]?.(S) ? 'verifier' : n.kind === 'migration' ? 'adapte' : 'decouvrir');
const RANK = { verifier: 0, adapte: 1, decouvrir: 2, attente: 3 };
/** Ce que cette partie n'a pas encore vu : ce qui demande un geste d'abord, puis dans l'ordre des publications. */
export const unseen = (S, list = NOVEL) => { const seen = new Set(S.novel || []); return live(list).filter((n) => !seen.has(mark(n)) && (!n.only || n.only(S))).sort((a, b) => RANK[stateOf(S, a)] - RANK[stateOf(S, b)] || age(a) - age(b)); };
/** Sujets à signaler par la pastille : accessibles, et plus qu'une simple correction. */
export const fresh = (S, list = NOVEL) => unseen(S, list).filter((n) => n.kind !== 'corrige' && stateOf(S, n) !== 'attente');
/** Le résumé se montre une seule fois par partie, et seulement s'il y a du neuf depuis le précédent. Ensuite, la pastille suffit. */
export const due = (S, list = NOVEL) => fresh(S, list).some((n) => age(n) > RELEASES.indexOf(S.novelAt));
export const shown = (S) => { S.novelAt = VERSION; };
/** Garde le bilan d'une conversion pour pouvoir le relire. Le relire ne relance rien. */
export const keepRecap = (S, x) => { S.recap = structuredClone(x); };
