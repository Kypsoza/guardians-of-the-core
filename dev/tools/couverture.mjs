// Table de couverture : pour chaque mécanique, où elle s'apprend et ce qui le prouve. `node tools/couverture.mjs` réécrit COUVERTURE-AIDE.md ; tests/news.test.mjs refuse un oubli.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { BUILDINGS, RES_KEYS } from '../src/core/data.js'; import { shelf, PAGE_KEYS, pathOf } from '../src/core/nav.js'; import { TOPICS, TOPIC_IDS, FAMILY, titleOf, topicsFor } from '../src/core/help.js'; import { LESSON_IDS } from '../src/ui/guide.js'; import { t } from '../src/core/i18n.js';

/** Écrans sans sujet d'aide propre, et pourquoi. */
export const NO_TOPIC = { jeux: 'chaque jeu montre sa règle avant de commencer', nouveautes: 'l’écran est lui-même une explication', lieux: 'liste de villes à visiter, expliquée sur la page' };
/** Tests qui portent la règle de chaque rubrique de l'aide. */
const PROOF = { debut: 'start, help', ville: 'town, services, life', production: 'economy, boost, regions', reseaux: 'power, services', argent: 'market, economy', iter: 'iter, watch, after', monde: 'market, watch, nations', loin: 'nations, grands (lot-e à lot-g)' };
export function table() {
  const rows = TOPIC_IDS.map((k) => { const T = TOPICS[k]; return `| \`${k}\` | ${t(titleOf(k))} | ${T.pages.map((p) => (PAGE_KEYS.includes(p) ? pathOf(p) : p)).join(' ; ')} | ${LESSON_IDS.includes(k) ? 'à la première occasion' : 'dans l’aide'} | ${T.when ? 'dès que la ville en a' : 'toutes les villes'} | ${T.fact ? 'exemple de la ville' : 'règle'} | ${T.go.filter(Boolean).join(' ')} | ${PROOF[T.in]} |`; });
  const fam = Object.keys(FAMILY).map((s) => `| ${s} | ${Object.keys(BUILDINGS).filter((k) => shelf(k)?.sub === s).length} | ${FAMILY[s].map((k) => t(titleOf(k))).join(' ; ')} |`);
  const pages = PAGE_KEYS.map((p) => `| ${pathOf(p)} | ${topicsFor(p).map((k) => t(titleOf(k))).join(' ; ') || `aucun : ${NO_TOPIC[p] || 'À ÉCRIRE'}`} |`);
  return `# Couverture de l'aide\n\nFichier produit par \`node tools/couverture.mjs\`. Ne pas le corriger à la main.\n\n## Mécaniques\n\n| Identifiant | Décision du joueur | Écran du « ? » | Présentation | Public | Explication | Geste | Tests |\n|---|---|---|---|---|---|---|---|\n${rows.join('\n')}\n\n## Familles de bâtiments\n\nChaque fiche montre les nombres propres au bâtiment ; le « ? » ouvre les sujets de sa famille.\n\n| Famille | Bâtiments | Sujets |\n|---|---|---|\n${fam.join('\n')}\n\n## Écrans\n\n| Écran | Sujets |\n|---|---|\n${pages.join('\n')}\n\n## Matières\n\nLes ${RES_KEYS.length} matières partagent la même fiche : disponible, produit, utilisé, durée du stock, cause d'un manque, améliorations, chaîne.\n`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) fs.writeFileSync(new URL('../COUVERTURE-AIDE.md', import.meta.url), table());
