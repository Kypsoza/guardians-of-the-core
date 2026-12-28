# Suivi de la refonte de l'expérience joueur

Demande de Bastien du 28/12/2026. Références : `PROMPT-CLAUDE-CLARTE-CHANTIER.md` (parties A à D) et `Guardians-parcours-joueur-V2.pdf` (18 pages). Ce fichier dit où en est chaque exigence. Une ligne n'est « Vérifié » que si le code est fait ET le contrôle exécuté.

États : `À faire`, `En cours`, `Codé` (fait, contrôle incomplet), `Vérifié`, `Écart` (choix différent, expliqué), `Humain` (demande un vrai joueur ou un vrai téléphone).

## Règles de publication

- La refonte se publie sur `dev/` seulement, lot par lot, sans redemander.
- La racine (jeu officiel) est figée en 0.9.2 depuis le 28/12, 15h31 UTC, mise en ligne à la demande de Bastien (PR 57). Elle ne change plus sans une demande explicite.
- Avant chaque fusion : `git diff --name-only origin/main...HEAD` ne contient que `dev/`. Après : l'arbre de la racine, sans `dev/`, a la même empreinte `daf499ea1008`.
- DEV a ses propres données (`core/base.js`). Il copie une partie officielle à la demande, il ne l'écrit jamais.

## Avancement

| Lot | Contenu | État | Version DEV | Commit |
|---|---|---|---|---|
| 0 | Données séparées, audit, ce fichier | Vérifié | 0.9.2 | 7b9ce59 |
| 1 | Navigation, vocabulaire, catalogue, recherche | Vérifié | 0.10.0 | voir journal |
| 2 | Diagnostic du chantier, accords, fret, carte du monde | Vérifié | 0.10.1 | voir journal |
| 3 | Didacticiel en six missions, aide permanente | Vérifié | 0.10.2 | PR 60 |
| 4 | Fiches des bâtiments, des ressources et de l'argent, mécaniques avancées | Vérifié | 0.10.3 | voir journal |
| 5 | Registre des nouveautés, reprise, règles durables | Vérifié | 0.10.4 | voir journal |
| 6 | Validation finale | Vérifié | 0.10.6 | voir journal |

**Prochaine action :** observer de vrais joueurs (OBSERVATION-JOUEURS.md), mesurer la fluidité sur un vrai téléphone.

## Décisions

1. Le jeu tutoie le joueur. Les maquettes disent « vous » : le tutoiement existant est gardé partout.
2. Les clés internes des pages (`bilan`, `defis`, `commerce`…) restent : les anciens liens, les notifications et les sauvegardes continuent de marcher. Seuls leur place et leur nom affiché changent.
3. Une seule table décrit les destinations : `core/nav.js`. Menus, fil d'Ariane, recherche, aide, nouveautés et tests la lisent.
4. Le jeu explique et mène au bon écran quand le joueur le demande. Il ne pose, ne signe et n'achète jamais à sa place.
5. Les nouveaux textes sont dans `core/texts30.js` et suivants, chargés en dernier.

## Audit du code (0.9.2)

Problèmes constatés en lisant le code et en exécutant les fonctions, au-delà de ceux des documents :

| Id | Constat | Lot |
|---|---|---|
| X01 | Une page de Gestion pas encore ouverte affichait Argent sans rien dire (`managePanel` retombe sur `bilan`). | 1 |
| X02 | Retour depuis une fiche : la page, le rayon et le défilement n'étaient pas rétablis, et les liens `open`, `pays`, `world`, `tech` ne gardaient aucun retour. | 1 |
| X03 | Le bouton « +3 » des alertes ouvrait Argent, sans rapport avec les alertes. | 1 |
| X04 | La clé `transport` nomme deux choses : rayon de Construire et page des voyageurs. | 1 |
| X05 | Les conseils écrits citent des chemins de menus en toutes lettres : ils deviennent faux à chaque déplacement. | 1 |
| X06 | « En route » additionne les pièces à quai chez le partenaire et celles en voyage (`matInfo`). | 2 |
| X07 | Une fois l'accord signé, seule une notification passagère propose d'ouvrir la ligne. | 2 |
| X08 | Un groupe de convois sur la carte n'ouvre que le premier. | 2 |
| X09 | Le didacticiel rend le reste de l'écran inerte pendant toute une leçon (`veil`). | 3 |
| X10 | Les leçons ne s'affichent que dans l'emplacement `campagne` : parties 2 et 3 sans aide. | 3 |
| X11 | Les annonces de version sont une cascade de drapeaux dans `news()` ; une seule s'affiche, les autres se perdent. | 5 |
| X12 | `act()` avait deux `case 'line'` : « Tracer » une ligne de tram ou de train (Mobilité) ouvrait une ligne de fret inexistante. Corrigé dans DEV (action `track`). Présent dans la version officielle 0.9.2. | 1 |

## Journal des lots

### Lot 1, version DEV 0.10.0 (28/12/2026)

- Nouveaux fichiers : `core/nav.js` (destinations, rayons, chemins), `core/find.js` (recherche), `core/novel.js` et `ui/novel.js` (premières entrées du registre), `core/texts30.js`, `ui/catalogue.js`, `ui/manage.js`, `VOCABULAIRE.md`, `tests/nav.test.mjs`.
- Modifiés : `main.js`, `panels.js`, `levels.js`, `fret.js`, `market.js`, `around.js`, `places.js`, `advice.js`, `after.js`, `icons.js`, `keys.js`, `tour.js`, `index.html`, `game.css`, `sw.js`, textes 8 à 29 (chemins de menu remplacés par `[[page]]`).
- Tests : suite entière 373 sur 373. Didacticiel joué en entier avec de vrais clics à 390×844 FR, jusqu'à la route de la ferme à 1366×768 EN (arrêt du script au bout du temps prévu, sans erreur). Captures relues à 320, 390, 768, 844×390 et 1366 px. Retour, filtre et Échap joués.
- Non vérifié : un vrai téléphone.

## Liste de contrôle

### S. Demande du 28/12

| Id | Exigence | Lot | État | Preuve |
|---|---|---|---|---|
| S01 | Lire les deux documents en entier et tout le code | 0 | Vérifié | mission et PDF lus, code d'interface et de fret relu |
| S02 | Audit complémentaire consigné | 0 | Vérifié | tableau X01 à X11 |
| S03 | Conserver toutes les nouveautés et fonctions existantes | 6 | Vérifié | aucune action du menu perdue par rapport à la 0.9.2, hors ancienne visite (replay, tour-help, tour-skip), remplacée par le guide |
| S04 | Ne pas modifier l'équilibrage ni le rythme | 6 | Vérifié | quatre villes simulées 15 min avec la 0.9.2 et DEV : états identiques ; `economy.js` et les nombres de `data.js` inchangés |
| S05 | Ne pas modifier en profondeur la 3D | 6 | Vérifié | `src/view` et `assets` inchangés depuis la 0.9.2 |
| S06 | Compatibilité des anciennes parties | 6 | Vérifié | suite entière sur les parties de référence ; bilan relisible ; import et restauration |
| S07 | FR et EN complets | 6 | Vérifié | tests/textes ; 1 200 écrans ouverts sur quatre villes et une partie neuve, à 320, 360, 390, 768, 844 et 1366 px, FR et EN |
| S08 | PC, tablette et téléphone | 6 | Vérifié | 1 200 écrans ouverts sur quatre villes et une partie neuve, à 320, 360, 390, 768, 844 et 1366 px, FR et EN ; interface agrandie à 120 % |
| S09 | Performances mobiles préservées | 6 | Vérifié | calcul d’une image comparable (1,5 à 6 ms selon la ville, comme la 0.9.2), 60 Mo dans les deux cas ; jamais mesuré sur un vrai téléphone |
| S10 | Aucun bouton sans effet, aucune rubrique inaccessible, aucune aide périmée | 6 | Vérifié | 107 puis 104 actions différentes cliquées sur deux villes : toutes agissent. Un défaut trouvé et corrigé (« ? » d’un conseil) |
| S11 | Suggestions d'amélioration avec conséquence estimée | 4 | Vérifié | `core/boost.js`, `ui/flows.js` ; tests/boost.test.mjs : l’estimation égale l’effet de l’action réelle |
| S12 | Aucun doublon de menu ou de calcul | 6 | Vérifié | une table pour les menus (`nav.js`), une pour l’aide (`help.js`), une pour les nouveautés (`novel.js`) |
| S13 | Règles durables écrites dans dev/CLAUDE.md | 5 | Vérifié | dev/CLAUDE.md, « Faire vivre l’aide à chaque version » |
| S14 | Racine strictement inchangée pendant la refonte | 6 | Vérifié | empreinte de la racine daf499ea1008 avant et après chaque fusion |
| S15 | Rapport final en dix points avec captures | 6 | Vérifié | rapport remis à Bastien avec captures |

### D. Navigation et interface (à faire en premier)

| Id | Exigence | Lot | État | Preuve |
|---|---|---|---|---|
| D01 | Table des destinations : ancien identifiant, chemin actuel, chemin cible, alias, condition, test Retour | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D02 | Gérer : sommaire à quatre entrées, un fait utile sous chacune | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D03 | Gérer › Ville : Population et emplois, Réseaux et services, Mobilité, Conseil et lois | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D04 | Gérer › Économie : Budget, Stocks et flux, Acheter et vendre, Commandes clients | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D05 | Gérer › Bâtiments : Tous les bâtiments (filtres, arrêtés d'abord), Directeurs de filière | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D06 | Gérer › Journal : Missions, Mini-jeux, Alertes, lien depuis la cloche | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D07 | Dernier sous-écran gardé par rubrique, accès constant au sommaire | 1 | Vérifié | parcours joué : liste filtrée, fiche, retour, 25 pages ouvertes |
| D08 | Chantier : Étape en cours, Partenaires, Étapes d'ITER, Équipes du chantier | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D09 | Chantier après le plasma : Exploitation, Projets, Grands programmes, Entreprises, Étapes | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D10 | Équipe séparée : directeurs de filière et équipes du chantier, ancien lien vers un choix | 1 | Écart | « Équipe » du code = responsables des bâtiments de la ville : page dans Gérer, Bâtiments |
| D11 | Monde (M) : Partenaires, Fret, Villes voisines, Lieux ; condition expliquée si fermé | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D12 | Partenaires utiles à l'étape par défaut, tous les pays sur demande | 2 | Vérifié | `ui/panels.js`, bouton « Tous les pays partenaires » |
| D13 | Barre à cinq accès mesurée dans les deux langues, variante compacte sinon | 1 | Vérifié | captures 320, 390, 768, 844×390, 1366, FR et EN |
| D14 | Construire : sept rayons, un rangement par bâtiment | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D15 | Production : Par produit et Par bâtiment, Biens du quotidien | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D16 | Une seule rangée d'outils, accès direct aux routes | 1 | Vérifié | rayon Quartiers et rues, premier de la grille |
| D17 | Rayon vide masqué ou expliqué, états « à construire », « installé », « conditions », « objet obtenu » | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D18 | Recherche locale : accents, casse, apostrophes, synonymes, anciens noms | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D19 | « marché », « dépôt », « artisanat », « pas de repas », « bateau vide », « chômage » donnent la bonne réponse | 1 | Vérifié | tests/nav.test.mjs, parcours joué au clavier |
| D20 | Un résultat ouvre une fiche sans dépense, Échap ferme puis rend l'écran d'avant | 1 | Vérifié | tests/nav.test.mjs, parcours joué au clavier |
| D21 | Fil d'Ariane, retour avec sélection, filtre et défilement | 1 | Vérifié | parcours joué : liste filtrée, fiche, retour, 25 pages ouvertes |
| D22 | Grille de rubriques nommées à la place des longs onglets | 1 | Vérifié | captures 320, 390, 768, 844×390, 1366, FR et EN |
| D23 | Ordinateur : panneau à droite de 340 à 440 px, bâtiment centré dans la zone libre | 1 | Vérifié | 430 px à 1366 ; ville centrée dans la zone libre |
| D24 | Téléphone : fiche basse, bouton agrandir et réduire, une seule zone de défilement, action principale visible | 1 | Vérifié | captures 320, 390, 768, 844×390, 1366, FR et EN |
| D25 | Fiche métier uniforme : nom et lieu, état en mots, résultat, cause, action, détails dépliables | 4 | Vérifié | état en mots, cause, action, puis détails ; vu à 360, 390, 844, 1366 |
| D26 | Coût immédiat et coût par minute séparés | 4 | Vérifié | « Tout de suite » et « Chaque minute » |
| D27 | Mots d'action distincts : désactiver, démolir, annuler le tracé, annuler la dernière case, préparer, confirmer | 1 | Vérifié | Mettre en pause, Relancer, Démolir, Annuler la pose, Annuler, Terminer |
| D28 | Listes : vide, filtre vide, cible verrouillée, accès perdu, élément supprimé | 1 | Vérifié | liste vide, recherche sans résultat, page fermée, bâtiment démoli pendant la lecture |
| D29 | Alertes groupées par cause ; priorité, nouveauté et récompense distinguées par texte et symbole | 1 | Vérifié | « ! » pour une alerte, point jaune et texte pour nouveauté et récompense |
| D30 | Raccourcis 1 à 4, R, C, M, caméra, retour ; coupés dans les champs | 1 | Vérifié | 1 à 4, R, C, M, flèches, Échap ; sans effet dans un champ |
| D31 | Aide toujours accessible ; Paramètres › Guide ouvre la même aide | 3 | Vérifié | Paramètres › Aide et « ? » ouvrent la même page |
| D32 | « Auteurs » distingué du solde en crédits | 1 | Vérifié | set_credits = Auteurs |
| D33 | Consigne de la carte adaptée au mode réel du partenaire | 1 | Vérifié | `world_pick`, texte de la fiche selon le pays |
| D34 | Aucun raccourci n'ouvre une autre rubrique en silence | 1 | Vérifié | tests/nav.test.mjs et captures 320 à 1366 px |
| D35 | Largeurs 320, 390, 768, 1366 et paysage court ; texte agrandi ; clavier | 6 | Vérifié | 1 200 écrans ouverts sur quatre villes et une partie neuve, à 320, 360, 390, 768, 844 et 1366 px, FR et EN ; interface agrandie à 120 % |
| D36 | Captures avant et après sur partie neuve, cryostat et après plasma | 6 | Vérifié | planches neuf, cryostat, après plasma |
| D37 | Nombre d'ouvertures : une action depuis l'alerte, deux depuis l'étape | 2 | Vérifié | parcours joué : bandeau, alerte, accord, soit deux ouvertures |

### V. Vocabulaire (A4)

| Id | Exigence | Lot | État | Preuve |
|---|---|---|---|---|
| V01 | Table de correspondance FR et EN dans le dépôt | 1 | Vérifié | VOCABULAIRE.md |
| V02 | Habitants, actifs, postes vacants avec le métier | 4 | Vérifié | `jobsBox` : actifs, postes, pourvus, où sont les postes vacants |
| V03 | Besoin, souhait, prérequis distingués | 4 | Vérifié | sujet « Besoins » |
| V04 | Stock, réserve, disponible et lieu | 4 | Vérifié | fiche d’une ressource : disponible, réserve, produit, utilisé, demandé |
| V05 | Capacité, production, solde par minute | 4 | Vérifié | fiche d’une ressource : disponible, réserve, produit, utilisé, demandé |
| V06 | Marché de quartier et Acheter et vendre | 1 | Vérifié | texts30, tests/nav |
| V07 | Accord de fabrication, commande client, contrat de centrale | 2 | Vérifié | `terms()` dans marché, contrats et centrales ; fiche d’accord |
| V08 | Ligne, rotation, convoi, « Chargement » au lieu de « manifeste » | 2 | Vérifié | `core/texts31.js` |
| V09 | À quai, en route, arrivé en ville, reçu au chantier | 2 | Vérifié | tests/watch.test.mjs recette 3 ; `matFacts` sépare voyage et prêt |
| V10 | Directeur de filière et directeur partenaire | 1 | Vérifié | texts30, tests/nav |
| V11 | Maintenant, estimation, après modification | 4 | Vérifié | « Maintenant » et « Après, estimé » |
| V12 | Même mot partout : bandeau, boutons, guide, alertes, conseils | 1 | Vérifié | VOCABULAIRE.md, tests/nav, tests/textes |

### T. Didacticiel (A2)

| Id | Exigence | Lot | État | Preuve |
|---|---|---|---|---|
| T01 | Mission en deux phrases, « Commencer avec le guide » ou « Jouer librement » | 3 | Vérifié | `ui/guide.js` introPage ; vu à 360, 390, 1366 |
| T02 | Six objectifs vérifiables : repérer, loger, cultiver, nourrir, équilibrer, construire ITER | 3 | Vérifié | `core/start.js` ; tests/start.test.mjs ; guide joué en entier avec de vrais clics (390 FR, 360 EN) |
| T03 | Prochaine mission calculée d'après la ville, solutions existantes reconnues | 3 | Vérifié | test « construire dans un autre ordre compte aussi » |
| T04 | « Montre-moi » sur demande, aucune étape où un seul élément répond | 3 | Vérifié | `ui/tour.js` ; rien ne bloque les clics, doigt après « Montre-moi » |
| T05 | Échec d'une action expliqué avec une correction légale | 3 | Vérifié | « Place conseillée » à la pose, essayée avec de vrais touchers |
| T06 | Geste et effet distingués ; pause, attente, stock initial non comptés | 3 | Vérifié | tests « stock de départ », « effet attendu », « cause » |
| T07 | Réduire, Passer cette étape, Quitter, Reprendre, Revoir | 3 | Vérifié | joué avec de vrais clics (fr.mjs) et test « passer, quitter, reprendre, relire » |
| T08 | Reprise après rechargement ou plus de 60 secondes, anciennes parties à tuto 99 | 3 | Vérifié | page rechargée au milieu du guide, reprise à la même tâche ; tests anciennes parties |
| T09 | Modes libres et essais : aide à la demande, campagne jamais imposée | 3 | Vérifié | `adopt` : campagne neuve seulement ; test anciennes parties |
| T10 | Après les six : choix entre quartier, production et ITER | 3 | Vérifié | finale à trois directions, vue à 360 |
| T11 | Marché distingué de la production de repas | 3 | Vérifié | tâches `plat` et `marche` séparées, bilan avec provisions de départ |
| T12 | Gestes selon le support : doigt, souris, clavier | 3 | Vérifié | `ui/hands.js` ; vu à 1366 |
| T13 | Aucune flèche sur un bouton absent ; chemin écrit à la place | 3 | Vérifié | le doigt demande un bouton visible, sinon le chemin est écrit |

### H. Aide permanente (A3)

| Id | Exigence | Lot | État | Preuve |
|---|---|---|---|---|
| H01 | « ? » près des notions ambiguës : règle, exemple de la ville, lien vers la fiche | 3 | Vérifié | « ? » dans l’en-tête de chaque écran, exemples de la ville ; tests/help.test.mjs |
| H02 | « Pourquoi ? » sur blocage, taux réduit, action indisponible ; accessible même si le bouton est éteint | 3 | Vérifié | bouton éteint : raison dite ; conseil : bouton qui mène au lieu |
| H03 | Voir sélectionne, Comparer prévisualise, Confirmer engage | 4 | Vérifié | « Voir » ouvre la fiche, essai sur une copie, « Construire » engage |
| H04 | Une sollicitation à la fois, par priorité ; rien pendant un tracé ou une confirmation | 3 | Vérifié | `core/calm.js` et `tour.idle` |
| H05 | Aide : Reprendre le guide, Comprendre un problème, Parcourir les mécanismes, Nouveautés | 3 | Vérifié | `ui/help.js` |
| H06 | Recherche d'aide avec symptômes, aucun résultat expliqué | 3 | Vérifié | « Trouver une aide » ; test des questions de joueur |
| H07 | Les 39 leçons classées et toujours consultables, anciens liens valides | 3 | Vérifié | `core/help.js` : 42 sujets, une seule table |
| H08 | Lisible hors ligne | 6 | Vérifié | rechargé sans réseau : jeu, 58 sujets d’aide et nouveautés |
| H09 | Table des familles : identifiant, décision, signal, public, explication, preuve, aide, test | 3 | Vérifié | COUVERTURE-AIDE.md, produit par `tools/couverture.mjs` et contrôlé par tests/news.test.mjs |

### P. Parcours des mécaniques (A5)

| Id | Exigence | Lot | État | Preuve |
|---|---|---|---|---|
| P01 | Emplois et métiers | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (emplois) |
| P02 | Immeubles et hauteur | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (immeubles) |
| P03 | Confort, commerces, rue commerçante | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (confort) |
| P04 | Rues, avenue, piéton, transports urbains | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (voies, transport) |
| P05 | Forêt et relief | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (forêt) |
| P06 | Entrepôts et distance | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (distance) ; page Stocks |
| P07 | Eau, énergie, déchets | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (eau, courant, déchets) |
| P08 | Air et entretien | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (air, entretien) |
| P09 | Budget et réserves, autonomie d'un stock en minutes de jeu | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (solde, réserve) ; durée du stock vérifiée en faisant tourner la ville |
| P10 | Commerce, commandes et voisins | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (prix, accords, voisins) |
| P11 | Lois et responsables | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (conseil, directeur) |
| P12 | Recherche et choix exclusifs | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (tech, spec) |
| P13 | Essais d'ITER | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (essais) |
| P14 | Centrales partenaires et reconversion | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (centrales, reconvertir) |
| P15 | Entreprises et équipes | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (entreprises) |
| P16 | Démontage et fin d'exploitation | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (démonter) |
| P17 | Grands programmes | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (programmes) |
| P18 | Base lunaire | 4 | Vérifié | sujet d’aide, exemple tiré de la ville ; tests/help et tests/boost (lunaire) |
| P19 | Chaînes de production lisibles d'un bout à l'autre | 4 | Vérifié | chaîne en liste, de la source au produit, avec ce qui coince |

### B. Chantier, accords et fret

| Id | Exigence | Lot | État | Preuve |
|---|---|---|---|---|
| B01 | Premier écran : pièce déterminante, fabricant, action, une ligne par besoin | 2 | Vérifié | tests/watch.test.mjs ; captures 360, 390, 844, 1366 |
| B02 | Prochain événement réel par besoin, arrivée en ville distincte de la réception | 2 | Vérifié | tests/watch.test.mjs ; captures 360, 390, 844, 1366 |
| B03 | « Suivre cette pièce » : cinq emplacements dont la somme est exacte | 2 | Vérifié | tests/watch.test.mjs ; captures 360, 390, 844, 1366 |
| B04 | Autres conditions de l'étape, message principal si elles bloquent | 2 | Vérifié | `stageWatch.block`, recette 7 |
| B05 | Offre : qui paie, fournit, transforme, reçoit | 2 | Vérifié | `dealBox`, captures FR et EN |
| B06 | Avant signature : fournitures, fabrication, transport, après signature | 2 | Vérifié | `dealBox`, captures FR et EN |
| B07 | Carte « Accord signé, transport à configurer » persistante | 2 | Vérifié | joué avec double touche : un paiement, une ligne |
| B08 | Aucun double paiement ni double ligne | 2 | Vérifié | joué avec double touche : un paiement, une ligne |
| B09 | Carte du monde centrée sur la pièce, itinéraires atténués, « Tout afficher », liste | 2 | Vérifié | `ui/fret.js`, captures ; le groupe ouvre `cargosPanel` |
| B10 | Deux sens lisibles avec contenu, quantité, prochain événement | 2 | Vérifié | `ui/fret.js`, captures ; le groupe ouvre `cargosPanel` |
| B11 | Un groupe liste tous ses chargements | 2 | Vérifié | `ui/fret.js`, captures ; le groupe ouvre `cargosPanel` |
| B12 | Rôle concret de chaque cargaison, « Voir l'usine », retour à l'étape | 2 | Vérifié | `ui/fret.js`, captures ; le groupe ouvre `cargosPanel` |
| B13 | Chaînes indirectes (Russie et Japon) avec protection contre les cycles | 2 | Vérifié | recette 7, `chain` et `landWhy` avec garde |
| B14 | Pays : niveau, production constatée, capacité, stocks, pièces en attente | 2 | Vérifié | tests/watch.test.mjs recettes 5 et 6 |
| B15 | Douze situations de ralentissement, une cause prouvée et une action | 2 | Vérifié | tests/watch.test.mjs recettes 5 et 6 |
| B16 | Comparaison sur une copie, « Aucun temps gagné » si rien ne bouge | 2 | Vérifié | tests/watch.test.mjs recettes 5 et 6 |
| B17 | Diagnostic partagé en lecture seule dans core, sans calcul à chaque image | 2 | Vérifié | recette 8 ; calcul après l’affichage, gardé en mémoire |
| B18 | Trois moments du premier accord | 2 | Vérifié | tests/watch.test.mjs, trois moments dans l’ordre |
| B19 | Retour après absence : ce qui a changé, ce qui attend | 5 | Vérifié | `whereBox`, au retour et dans Gérer, Journal, Nouveautés |
| B20 | Recette 1 : accord signé, fermeture, reprise | 2 | Vérifié | tests/watch.test.mjs |
| B21 | Recette 2 : partie convertie | 2 | Vérifié | tests/watch.test.mjs |
| B22 | Recette 3 : trois prêtes, deux en voyage | 2 | Vérifié | tests/watch.test.mjs |
| B23 | Recette 4 : aller seul, retour vide ou partiel, superposés, à quai, fraction | 2 | Vérifié | tests/watch.test.mjs |
| B24 | Recette 5 : causes de couverture | 2 | Vérifié | tests/watch.test.mjs |
| B25 | Recette 6 : renforcer aide ou non | 2 | Vérifié | tests/watch.test.mjs |
| B26 | Recette 7 : Corée, Russie et Japon, fournisseur local, vente, centrale, étape complète | 2 | Vérifié | tests/watch.test.mjs |
| B27 | Recette 8 : aucune mutation, économie identique | 2 | Vérifié | tests/watch.test.mjs |

### C. Nouveautés et reprise

| Id | Exigence | Lot | État | Preuve |
|---|---|---|---|---|
| C01 | Registre structuré des nouveautés | 5 | Vérifié | `core/novel.js`, `core/news.js` ; tests/news.test.mjs |
| C02 | Bilan de conversion gardé avant d'effacer le drapeau | 5 | Vérifié | `keepRecap`, relu depuis le journal ; tests/news.test.mjs |
| C03 | Résumé de trois sujets au plus : À vérifier, Déjà adapté, À découvrir, le reste au journal | 5 | Vérifié | `novelModal` ; vu à 360, 390 et 844 ; tests/news.test.mjs |
| C04 | Versions sautées, sujets fusionnés, remplacements résolus | 5 | Vérifié | `live`, `finalOf` ; tests/news.test.mjs |
| C05 | Me montrer, Plus tard, Marquer comme lu, Revoir ; aucune action déclenchée | 5 | Vérifié | « Voir », « Plus tard », « Compris », « Tout marquer comme lu » ; tests/news.test.mjs |
| C06 | Nouveauté verrouillée différée avec son prérequis | 5 | Vérifié | état « Plus tard » avec la condition de l’écran ; tests/news.test.mjs |
| C07 | Menu déplacé : ancien nom, nouveau chemin | 5 | Vérifié | « Avant… Maintenant… » ; tests/news.test.mjs |
| C08 | « Où en étais-je ? » après une absence | 5 | Vérifié | `whereBox`, au retour et dans Gérer, Journal, Nouveautés |
| C09 | Progression propre à chaque partie, anciens indices convertis | 5 | Vérifié | lecture gardée dans chaque partie ; guide recalculé depuis la ville (lot 3) |
| C10 | Import, restauration, copie en ligne, hors ligne, changement de langue, plusieurs emplacements | 5 | Vérifié | import, restauration, langue : tests/news.test.mjs ; copie en ligne : tests/cloud (l’état voyage dans la partie) |
| C11 | Modèle de fiche « changement visible » et liste de vérification | 5 | Vérifié | dev/CLAUDE.md, « Faire vivre l’aide à chaque version » |
| C12 | Tests : doublons, traductions, liens, cycles, couverture des catalogues | 5 | Vérifié | tests/news.test.mjs |
| C13 | Exemple d'ajout sans fausse annonce | 5 | Vérifié | dev/CLAUDE.md, « Faire vivre l’aide à chaque version » |
| C14 | Onze scénarios de la recette C5 | 6 | Vérifié | scénarios couverts par tests/start, watch, news, calme et par le guide joué en entier |
| C15 | Protocole d'observation avec de vrais joueurs, écrit et non réalisé | 6 | Humain | OBSERVATION-JOUEURS.md, écrit, à faire passer |

### Q. Accessibilité

| Id | Exigence | Lot | État | Preuve |
|---|---|---|---|---|
| Q01 | Zones tactiles de 44 px, focus visible, ordre logique | 6 | Vérifié | aucun bouton de moins de 44 px, contour visible, retour du focus après Échap |
| Q02 | Rien d'essentiel au survol, en couleur seule ou en animation | 6 | Vérifié | états en mots et en forme ; aucun texte réservé au survol |
| Q03 | Lecteur d'écran : noms, états, pas d'annonce à chaque variation | 6 | Vérifié | chaque bouton a un nom ; annonces discrètes. Pas essayé avec un vrai lecteur d’écran |
| Q04 | Réduction des animations | 6 | Vérifié | réglage du jeu et réglage du système respectés |

### Lot 2, version 0.10.1 (28/12)

- Nouveaux modules : `core/ahead.js` (prévision jouée sur une copie), `core/watch.js` (diagnostic partagé, lecture seule), `ui/watch.js`, `core/texts31.js`. Refaits : page de l'étape, fiche pays, accord avant et après signature, cargaisons.
- Décision : la date vient d'une vraie simulation rapide (pas de 30 s, 9 h au plus), calculée après l'affichage et gardée une minute de jeu. Écart mesuré : 11 960 s prévues, 11 902 s réelles sur un cryostat neuf ; jusqu'à 17 % sur le solénoïde.
- Décision : `intervention`, `matInfo` et `stageView` restent dans `core/horizon.js` pour les tests historiques ; l'écran ne lit plus que `core/watch.js`.
- Tests : suite entière 385 sur 385 (4 min 06). Parcours de l'Inde joué à la main simulée (vrais clics, 390 × 844) : accord, fermeture, reprise, ligne, sans doublon.
- Reproduire le cas de l'Inde : étape 6, bandeau du chantier, « Voir l'accord », « Signer », fermer, rouvrir le chantier, « Préparer la ligne vers l'Inde », « Ouvrir la ligne ».
- Limite : la prévision ne connaît pas les évènements futurs ni les décisions du joueur.

### Lot 3, version 0.10.2 (28/12)

- Nouveaux modules : `core/start.js` (six objectifs lus dans la ville), `core/help.js` (sujets d'aide), `ui/help.js`, `ui/hands.js`, `core/texts32.js`. Réécrit : `ui/tour.js`. Retirés : 44 textes de l'ancienne visite, jamais plus affichés.
- Décision : le guide ne bloque plus aucun bouton. Le doigt vient sur demande.
- Décision : pendant les provisions de départ, l'objectif « Équilibrer » dit quand les familles commenceront à demander des repas, au lieu d'un « 0 demandé » trompeur.
- Corrigé en chemin : des textes récents en remplaçaient d'autres (titre des nouvelles du marché, spécialité à choisir, bouton Aider). Un test l'interdit désormais.
- Tests : suite entière 402 sur 402, puis 32 sur 32 sur les fichiers touchés par les dernières retouches de textes et de style.
- Reste : contrôle sur un vrai téléphone.

### Lot 4, version 0.10.3 (28/12)

- Nouveaux modules : `core/boost.js` (durée d'un stock, état d'un bâtiment, améliorations essayées sur une copie), `ui/flows.js` (fiches), `core/texts33.js`, `tests/boost.test.mjs`. 15 sujets d'aide de plus, rubrique « Voir plus loin » comprise.
- Les parties dépliées restent ouvertes quand la fiche se met à jour, et le bouton choisi au clavier garde sa place.
- Page Stocks : le tableau vient d'abord, la distance aux entrepôts se déplie ensuite.
- Corrigé en chemin : la prévision comparait à un débit déjà lissé, pas à sa propre base ; la durée d'un stock oublie les convois provisoires d'une ancienne partie ; la fiche d'une matière sans atelier pouvait échouer.
- Reste : contrôle sur un vrai téléphone.

### Lot 5, version 0.10.4 (28/12)

- Nouveaux : `core/news.js` (quoi montrer à cette ville), `core/texts34.js`, `tools/couverture.mjs`, `COUVERTURE-AIDE.md`, `tests/news.test.mjs`. Réécrits : `core/novel.js`, `ui/novel.js`.
- Page « Nouveautés » dans Gérer, Journal : « Où en étais-je ? », ce qui n'a pas été vu, chaque version.
- Le « ? » d'un bâtiment montre d'abord les sujets de sa famille.
- X11 : les annonces d'avant la 0.9 gardent leur déclenchement, mais se relisent toutes au journal.
- Décision : le résumé ne s'affiche qu'une fois par version et par partie ; ensuite, une pastille.

### Lot 6, version 0.10.5 (28/12) : validation

- Guide joué en entier avec de vrais clics, avec rechargement au milieu (390 px, français).
- Recette C5 : 1 et 2 (tests/start, guide joué), 3 (« Place conseillée »), 4 (tests/start et parcours libre du lot 3), 5 (sujets confort, distance, emplois), 6 et 7 (tests/news, tests/watch), 8 et 9 (tests/news), 10 (`checkMoment`, tests/calme), 11 (hors ligne, clavier, anglais).
- Corrigé : une scène ou le final pouvait fermer la fiche lue ou un tracé ; trois boutons sous 44 px ; « tout le monde travaille » dans une ville vide.
- 0.10.6 : une partie qui saute plusieurs versions voit un seul résumé, au lieu d'une ancienne annonce à chaque ouverture. Trouvé en rejouant le passage d'une partie de la 0.9.2 à la nouvelle version.
- Non vérifié : vrai téléphone, vrai lecteur d'écran, vrais joueurs.
