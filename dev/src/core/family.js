// Technologies de métier (0.16.0) : les anciennes spécialités des niveaux 3, 6 et 10 se découvrent une fois pour toute une famille de bâtiments.
// Une partie plus ancienne garde à chaque bâtiment ce qu'il avait (`b.kept`) ; la technologie découverte s'y ajoute (`b.got`), jamais deux fois.
import { BUILDINGS, TECHS, MAX_LEVEL } from './data.js';
import { choices, SPEC_AT, EXTRA } from './levels.js';

const cat = (...c) => (k) => c.includes(BUILDINGS[k].cat); const list = (s) => (k) => s.split(' ').includes(k);
/** La première famille qui accepte un type le prend : [id, icône, règle, français, anglais]. */
const RULES = [
  ['acieries', 'acier', list('acierie fonderie usine_alu'), 'Aciéries', 'Steel'],
  ['materiaux', 'beton', list('scierie cimenterie cimenterie_v atelier menuiserie verrerie vitrerie plasturgie'), 'Matériaux', 'Materials'],
  ['mines', 'fer', cat('extraction'), 'Mines', 'Mines'],
  ['chimie', 'medicaments', list('usine_he usine_d usine_t usine_comb electrolyseur biogaz biotech recyclerie elastomere'), 'Chimie', 'Chemistry'],
  ['technologie', 'gear', cat('industrie'), 'Technologie', 'Technology'],
  ['vivres', 'repas', list('ferme cuisine serre moulin boulangerie laiterie fromagerie verger pressoir pepiniere jardin_simples'), 'Alimentation', 'Food'],
  ['artisanat', 'shop', cat('artisanat'), 'Artisanat', 'Crafts'],
  ['energie', 'courant', cat('energie'), 'Électricité', 'Power'],
  ['services', 'sante', cat('services', 'ville'), 'Services', 'Services'],
  ['savoir', 'savoirs', cat('savoir'), 'Savoir', 'Knowledge'],
  ['transport', 'bus', cat('transport'), 'Transport', 'Transport'],
  ['divers', 'home', () => true, 'Autres', 'Other'],
];
const byType = {}; for (const k of Object.keys(BUILDINGS)) if (choices(k, 3) || choices(k, 6)) byType[k] = RULES.find((r) => r[2](k))[0];
export const familyOf = (type) => byType[type] || null;
export const FAMILIES = RULES.map(([id, icon, , fr, en]) => ({ id, icon, fr, en, branch: `m_${id}`, types: Object.keys(byType).filter((k) => byType[k] === id) })).filter((f) => f.types.length);
/** Les quatre découvertes d'une famille : deux voies de deux paliers. `at` : palier d'origine, `i` : lequel des deux anciens choix. */
const NODES = { a: { at: 3, i: 1, pr: 150, min: 3, col: 0 }, b: { at: 3, i: 0, pr: 150, min: 3, col: 1 }, a2: { at: 6, i: 0, pr: 300, min: 5, col: 0, after: 'a' }, b2: { at: 6, i: 1, pr: 300, min: 5, col: 1, after: 'b' } };
export const optionOf = (type, node) => choices(type, NODES[node].at)?.[NODES[node].i] || null;
for (const f of FAMILIES) {
  for (const [n, x] of Object.entries(NODES)) {
    if (!f.types.some((k) => optionOf(k, n))) continue; const id = `m_${f.id}_${n}`;
    TECHS[id] = { branch: f.branch, at: x.col, pr: x.pr, min: x.min, fam: f.id, node: n, if: () => true, ...(x.after ? { after: `m_${f.id}_${x.after}` } : {}) };
  }
}
/** Nom et effet de chaque découverte, tirés des textes des anciennes spécialités. */
export function familyTexts(T) {
  const LESS = ['Un cinquième de travailleurs en moins.', 'A fifth fewer workers.'];
  for (const f of FAMILIES) {
    T[`b_${f.branch}`] = [f.fr, f.en];
    for (const n of Object.keys(NODES)) {
      const id = `m_${f.id}_${n}`; if (!TECHS[id]) continue; const by = {}; for (const k of f.types) { const o = optionOf(k, n); if (o) (by[o] ||= []).push(k); }
      const l = Object.keys(by).sort((a, b) => by[b].length - by[a].length);
      const both = (make) => [0, 1].map(make);
      T[`${id}_c`] = ['Toujours ouverte.', 'Always open.'];
      T[id] = both((i) => `${T[`sp_${l[0]}`][i]}${l.length > 1 ? ' +' : ''}`);
      T[`${id}_d`] = both((i) => l.map((o) => {
        const what = (o === 'equipe' ? LESS[i] : T[`sq_${o}`][i]).replace('{x}', [...new Set(by[o].map((k) => EXTRA[k]).filter(Boolean))].map((r) => T[`r_${r}`][i].toLowerCase()).join(', '));
        const who = by[o].slice(0, 3).map((k) => T[k]?.[i] || k).join(', ');
        return `${what} (${who}${by[o].length > 3 ? '…' : ''})`;
      }).join(' '));
    }
  }
}
const known = new WeakMap();
/** Les effets que les découvertes de la ville donnent à ce type. */
export function granted(type, techs) {
  const fam = byType[type]; if (!fam) return []; let m = known.get(techs); if (!m || m.n !== techs.length) { m = { n: techs.length, of: new Map() }; known.set(techs, m); }
  let v = m.of.get(type); if (!v) { v = Object.keys(NODES).filter((n) => techs.includes(`m_${fam}_${n}`)).map((n) => optionOf(type, n)).filter(Boolean); m.of.set(type, v); }
  return v;
}
/** Pose sur chaque bâtiment ce que la recherche lui donne. Les pays partenaires ne profitent pas des découvertes de la ville. */
export function equip(S) {
  for (const b of S.buildings) {
    const g = !S.land && S.techs ? granted(b.type, S.techs) : null;
    if (g?.length) { if (b.got?.join() !== g.join()) b.got = [...g]; } else if (b.got) delete b.got;
  }
}
/** Ce qu'un bâtiment d'avant avait vraiment : ses choix faits, et les quatre au niveau 10. */
export function keptOf(b) {
  const had = (k) => SPEC_AT.some((at) => b.spec?.[at] === k || (b.lvl >= MAX_LEVEL && choices(b.type, at)?.includes(k)));
  return [...new Set(SPEC_AT.flatMap((at) => choices(b.type, at) || []))].filter(had);
}
/** Choix de niveau 3 ou 6 qui attendaient encore : ils sont rendus en points de recherche. */
export const unmade = (b) => (b.lvl >= MAX_LEVEL ? 0 : SPEC_AT.filter((at) => b.lvl >= at && !b.spec?.[at] && choices(b.type, at)).length);
export const REFUND = 40;
