## Mandat graphique complémentaire

Pour la mission graphique, lis PROMPT-GRAPHISMES-CLAUDE.md en entier et utilise SUIVI-GRAPHISMES.md en complément des 50 contrôles fonctionnels. Pour cette mission, commence après l’audit par la navigation et le parcours spatial décrits en section 13 du prompt. Le mandat de refonte globale ci-dessous reste la référence pour les mécanismes.

# Guardians of the Core • Mission d’intégration

À partir de ce dépôt 0.8.8, implémente la cible de GDD-Guardians-1.0-R3.md. Commence par lire ce document en entier et ouvrir SUIVI.md. Le GDD R3 est le cahier des charges du projet. Les 50 lignes du suivi sont des contrôles de recette, pas une réduction du périmètre. Les anciennes notes sont historiques. Ne repars pas de zéro.

## Exécution

1. Inspecte la branche de travail, les modifications existantes et la structure. Protège les données et le travail de l’auteur. Travaille localement sans publication, modification de compte ni envoi de données.
2. Relève les résultats avant changements avec Node et npm test. La copie de référence a donné 246 réussites sur 247 sous Node 24.24.0. tests/cloud.test.mjs dépend de server/sauvegarde.js absent. Garde cet écart visible. Pour isoler le reste sous Bash, utilise aussi la commande ci-dessous.
3. Vérifie les neuf enveloppes dans reference/sauvegardes avec open du module de sauvegarde. Génère des cas complémentaires sur la base historique, notamment gestion manuelle active avant la conversion. Garde les originaux intacts. Compare le catalogue avec reference/inventaire-088.json.
4. Avance par lots A à H, avec des changements jouables et testables. Commence la partie visible par B, une rue transformable en avenue à emprise strictement constante. Ne réserve aucune bande latérale. Conserve les cas historiques même si un menu disparaît des nouvelles parties. Les dépendances peuvent justifier de traiter plusieurs lots ensemble.
5. Implémente aussi la simulation, la représentation 3D, le tactile, les aides, les textes français et anglais, la sauvegarde, le mode hors connexion et les tests. Conserve la pile JavaScript et Three.js actuelle. Utilise les modules et assets existants quand ils conviennent. Un décor seul ne valide pas une mécanique.
6. Ajoute les tests de chaque lot, exécute les tests ciblés puis la suite complète, compare au bilan initial. Ne modifie pas une assertion historique pour dissimuler une régression. Si une règle est volontairement remplacée, teste la nouvelle règle et la compatibilité des parties historiques.
7. Actualise SUIVI.md au fil du travail. Pour chaque lot, consigne le comportement obtenu, les fichiers, les commandes réellement exécutées, les résultats, les valeurs à ajuster et les limites. Un contrôle nécessitant un appareil réel reste à vérifier tant que la mesure manque.
8. En cas de reprise, lis d’abord le suivi, inspecte le travail présent et poursuis les lignes incomplètes. Si la session se termine avant la fin, écris la prochaine action exacte et les tests restants. Ne déclare la cible complète qu’après couverture du document et vérification du parcours de bout en bout.

## Commandes locales depuis la racine du jeu

```bash
node --version
npm test
node --test $(find tests -maxdepth 1 -name '*.test.mjs' ! -name 'cloud.test.mjs' | sort)
node --test tests/world.test.mjs tests/town.test.mjs tests/save.test.mjs tests/around.test.mjs
python3 -m http.server 8080 --bind 127.0.0.1
```

Le serveur local est à lancer séparément. Lire tools/bot.mjs et son usage, adapter le joueur automatique à la carte ouverte et aux routes commerciales, puis mesurer le temps simulé par étape. Ne pas exécuter d’outil de publication. Les captures ou les chronométrages absents ne sont pas des résultats acquis.

# Faire vivre l'aide à chaque version

Demande de Bastien du 28/12/2026. Toute nouveauté, règle modifiée, menu déplacé ou retiré est expliquée dans la même version que son code. Une version sans cela n'est pas finie.

## Où écrire

| Le changement | Où il s'écrit |
|---|---|
| Visible par le joueur, quel qu'il soit | Une entrée dans `src/core/novel.js`, ses deux textes `nw_…` et `nw_…_d` en français et en anglais |
| Nouvelle version | `VERSION` (`src/core/data.js`), dernière ligne de `RELEASES` (`novel.js`), numéro de `CACHE` et `FILES` (`sw.js`), puis `node tools/version.mjs` après la toute dernière modification |
| Nouvelle mécanique ou règle changée | Un sujet dans `src/core/help.js` : écran du « ? », geste, exemple lu dans la ville, mots pour la recherche. Son moment dans `WHEN` (`src/ui/guide.js`), ou une exception écrite dans `LESSON_IDS` |
| Utile aux dix premières minutes | Un objectif ou une étape de `src/core/start.js`. Sinon, ne pas allonger le guide |
| Nouveau bâtiment | Son rayon (`HAND` ou catégorie, `src/core/nav.js`). Il hérite des sujets de sa famille (`FAMILY`, `help.js`). Un dessin à lui |
| Nouvelle famille | Une ligne de `SUBS` et une ligne de `FAMILY` |
| Menu ajouté, déplacé, renommé | `PAGES` dans `nav.js`, avec l'ancien chemin dans `was`. L'ancienne clé reste comme alias. Dans les textes, écrire `[[page]]`, jamais le chemin |
| Nouveau mot | `VOCABULAIRE.md`, puis le même mot partout |
| Règle qui touche les parties en cours | La conversion, remboursée, avec un délai, dans son module. Son bilan est gardé par `keepRecap` avant d'effacer le drapeau, et une entrée `kind: 'migration'` le fait relire |
| Un geste est utile dans certaines villes | Une ligne de `CHECKS` dans `src/core/news.js`, en lecture seule |

Puis `node tools/couverture.mjs`, qui réécrit `COUVERTURE-AIDE.md`, et `npm test`.

## Modèle « changement visible »

À remplir dans la description de la version :

```
Identifiant stable :            Révision :          Version :
Nature : ajout, regle, equilibre, deplace, renomme, retrait, remplace, corrige, migration
Avant (règle ou nom) :
Maintenant :
Pourquoi c'est utile au joueur :
Qui est concerné, et à partir de quand :
Conséquence pour une ville en cours :
Geste à faire, ou aucun :
Sujet d'aide, lien « Voir », textes FR et EN :
Remplace quels sujets (over) :
Test qui le prouve :
```

## Règles

- `rev` ne change que si la règle expliquée change. Une faute corrigée dans un texte ne fait rien revenir.
- Un correctif sans effet pour le joueur ne s'annonce pas : la version entre dans `RELEASES`, sans entrée. Un petit correctif visible est `corrige` : il reste au journal, sans résumé ni pastille.
- Le résumé montre trois sujets au plus, une fois par partie, seulement s'il y a du neuf depuis le précédent. Une ville neuve ne voit rien.
- Lire n'accomplit rien. Aucun bouton d'annonce n'achète, ne signe, ne pose ni ne relance une conversion.
- Une estimation affichée est essayée sur une copie de la ville (`core/boost.js`, `forecast`). Jamais un nombre écrit à la main.
- Ne pas passer par une nouvelle fenêtre au démarrage : `core/calm.js` et `checkMoment` décident du tour.
- À vérifier à la main, aucun test ne le voit : une règle dont seul le nombre change dans `data.js` a-t-elle encore un texte juste ? Relire le sujet concerné.

## Exemple, sans fausse annonce

Pour essayer une nouveauté, passer une liste à soi aux fonctions de `core/news.js` : `unseen(S, [{ id: 'exemple.pont', rev: 1, release: VERSION, kind: 'ajout', icon: 'route', go: ['open', 'stocks'] }])`. Rien n'entre dans `NOVEL`, donc aucun joueur ne la voit. Voir `tests/news.test.mjs`.
