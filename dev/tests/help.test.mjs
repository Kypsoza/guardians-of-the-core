// Aide permanente (0.10.2) : chaque sujet est complet, atteignable et trouvable.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as H from '../src/core/help.js'; import * as C from '../src/core/commands.js'; import * as E from '../src/core/economy.js'; import * as St from '../src/core/save.js'; import { SERVICE_KEYS } from '../src/core/data.js'; import { TEXTS, setLang, t } from '../src/core/i18n.js'; import { hasIcon } from '../src/ui/icons.js'; import { FACES } from '../src/ui/faces.js'; import { search } from '../src/core/find.js'; import { LESSON_IDS } from '../src/ui/guide.js';
const load = (e) => (e.format ? St.open(e) : St.migrate(e.state || e));
const game = () => { const S = C.newGame({ seed: 7, open: true }); S.flow = E.compute(S); return S; };

test('chaque sujet a un titre, un texte, un dessin, une rubrique et un visage', () => {
  for (const k of H.TOPIC_IDS) { const T = H.TOPICS[k]; for (const x of [`lt_${k}`, `le_${k}`]) assert.ok(TEXTS[x]?.[0] && TEXTS[x]?.[1], x); assert.ok(hasIcon(T.icon), `${k} ${T.icon}`); assert.ok(H.THEMES[T.in], k); assert.ok(FACES[T.who], k); assert.ok(T.pages.length && T.go.length === 2, k); }
  for (const k in H.THEMES) { assert.ok(hasIcon(H.THEMES[k]), k); assert.ok(TEXTS[`hc_${k}`]?.[1], k); assert.ok(H.TOPIC_IDS.some((x) => H.TOPICS[x].in === k) || k === 'loin', k); }
});
test('les exemples viennent de la partie, et aucun trou ne reste dans la phrase', () => {
  const list = [game(), ...fs.readdirSync(new URL('./parties/', import.meta.url)).filter((x) => x.endsWith('.json') && !x.startsWith('terrain')).map((f) => { const S = load(JSON.parse(fs.readFileSync(new URL(`./parties/${f}`, import.meta.url)))); S.flow = E.compute(S); return S; })];
  for (const S of list) { const was = JSON.stringify({ ...S, flow: 0 }); for (const l of ['fr', 'en']) { setLang(l); for (const k of H.TOPIC_IDS) if (H.TOPICS[k].fact) { const s = t(...H.TOPICS[k].fact(S)); assert.ok(!/\{|NaN|undefined|Infinity/.test(s), `${k} ${s}`); } } assert.equal(JSON.stringify({ ...S, flow: 0 }), was); } setLang('fr');
});
test('une leçon qui se présente seule est un sujet de l’aide, avec son moment', () => { const src = fs.readFileSync(new URL('../src/ui/guide.js', import.meta.url), 'utf8'); for (const k of LESSON_IDS) { assert.ok(H.TOPICS[k], k); if (!SERVICE_KEYS.includes(k)) assert.match(src, new RegExp(`\\b${k}: \\{ when`), k); } });
test('une question de joueur trouve son sujet', () => {
  const S = game(); for (const l of ['fr', 'en']) { setLang(l); for (const [ask, k] of l === 'fr' ? [['bateau vide', 'fretligne'], ['chômage', 'boucle'], ['combien de temps reste', 'solde']] : [['ship empty', 'fretligne']]) assert.ok(search(S, ask, H.helpEntries()).some((x) => x.id === `help:${k}`), ask); } setLang('fr');
});
