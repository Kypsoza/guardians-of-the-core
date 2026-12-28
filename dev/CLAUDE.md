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
