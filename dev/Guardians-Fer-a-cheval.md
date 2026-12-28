> Cahier des charges de Bastien, 28/12/2026, en deux parties. La seconde, reçue le même jour, remplace seulement les consignes de la première sur la conservation systématique de l'ancienne géographie.

# Guardians of the Core — Le fer à cheval

## Mandat pour Claude Code

Implémente cette évolution dans le dépôt Kypsoza/guardians-of-the-core. Le choix est arrêté sur le **fer à cheval**. Le document est autonome. Si le PDF Guardians-Atlas-ITER.pdf est fourni, utilise la page 2 pour le paysage, la page 6 pour les mines et la page 7 pour ITER. Les trois autres paysages du PDF ne sont pas à réaliser.

Trois résultats jouables sont attendus ensemble.

1. Une nouvelle campagne en Provence propose par défaut une grande plaine ouverte au sud, bordée de massifs à l’ouest, au nord et à l’est. Les gisements n’encombrent plus le centre.
2. Une exploitation remplace le repère du filon. Pendant la pose d’un autre extracteur, le jeu montre où il peut réellement tenir.
3. Le joueur peut réserver un terrain pour ITER avant de tracer la moindre route d’accès. Le jeu explique pourquoi le site est inactif et comment le raccorder.

La disposition des nouveaux terrains concerne les nouvelles parties. Les améliorations d’affichage et de pose s’appliquent aussi aux anciennes parties lorsqu’elles sont encore au stade concerné. Ne jamais déplacer un chantier verrouillé ou un bâtiment existant.

## 1. Cadre d’intervention et contrôle initial

- Dépôt public de référence, révision 97a71bb, DEV 0.10.6. Travaille à partir de la révision actuelle et protège les modifications déjà présentes. Relis les consignes du projet. Identifie les changements déjà intégrés avant toute modification.
- Limite les fichiers suivis modifiés à dev/. La production à la racine doit rester identique. Ne lance jamais dev/tools/publier.sh ni une synchronisation DEV vers PROD. N’écrase jamais le dossier courant avec une archive antérieure.
- Si Guardians-ITER-DEV.zip est fourni, examine iter.patch et son fichier de lecture. Il s’agit d’un prototype partiel appliqué à une ancienne copie DEV. Il traite les repères et le raccordement. Le générateur du fer à cheval reste à créer. Vérifie la compatibilité avec git apply --check depuis la racine. Si une partie est déjà présente ou si la version a changé, adapte les différences à la main. Aucun doublon. Le ZIP reste facultatif.
- Avant modification, lance les tests du dépôt et conserve le résultat. Prépare des copies de sauvegardes de référence, notamment une ville ancienne avec une mine et un chantier déplacé. Ne travaille jamais sur une sauvegarde personnelle originale.
- Consigne les lots et leur validation dans dev/SUIVI-FER-A-CHEVAL.md. Pour chaque lot, indique les fichiers, tests, résultats, points à vérifier et prochaine action. Réalise les modifications réelles, les tests et les vérifications visuelles accessibles.

## 2. Paysage et génération

### 2.1 Intention de jeu

Le joueur doit pouvoir dessiner une avenue, un grand quartier et une zone de services dans la plaine sans recouvrir une source de fer. À la périphérie, il voit le relief derrière la mine, la plateforme de travail au pied du versant et la route qui rejoint la ville. Il choisit de concentrer les usines dans un secteur ou de les répartir. Les trajets supplémentaires restent raisonnables en début de partie.

Conserve le caractère provençal, la lumière, la végétation et le style 3D existants. Les crêtes doivent être irrégulières et discontinues. Adoucis les transitions entre falaise, terrasse, prairie, champ et forêt. Préserve les lignes de vue en caméra basse et après rotation. Les reliefs décoratifs ne doivent jamais masquer les empreintes des bâtiments ou créer un obstacle invisible.

### 2.2 Repères du plan choisi

Grille actuelle de 72 × 72 cases. Origine au nord-ouest, x croît vers l’est, y vers le sud. Les coordonnées suivantes sont des centres visuels indicatifs relevés sur le schéma de conception. Elles ne désignent ni la case de pose exacte d’un bâtiment ni une position imposée au joueur. Les déplacer à l’intérieur de leur secteur si la géométrie réelle ou le cours d’eau l’exige.

| N° | Gisement | Centre indicatif x, y | Rôle dans le paysage |
|---|---|---|---|
| 1 | Pierre | 15, 19 | Premier accès au versant nord-ouest |
| 2 | Fer | 52, 15 | Deuxième accès, versant nord-est |
| 3 | Cuivre | 9, 34 | Terrasse occidentale |
| 4 | Charbon | 11, 48 | Fin du massif ouest |
| 5 | Bauxite | 60, 27 | Épaulement oriental |
| 6 | Gaz | 61, 48 | Bassin périphérique sud-est |
| 7 | Sable | 47, 61 | Plaine alluviale près de l’eau, sur terre ferme |
| 8 | Lithium | 27, 9 | Crête nord, côté ouest |
| 9 | Uranium | 42, 8 | Crête nord, côté est |
| 10 | Niobium | 60, 39 | Versant est |
| 11 | Tungstène | 19, 10 | Nord-ouest, au-dessus de la carrière |

Ces onze repères définissent les grandes zones d’extraction. Conserve les quantités, les filons secondaires et la richesse nécessaires au jeu. N’impose pas exactement un gisement par ressource si l’économie en exige plusieurs. Vérifie également les ressources plus récentes du dépôt.

- **Centre** — réserve au minimum le carré x = 24 à 47 et y = 24 à 47 sans aucune case de minerai, de pierre, de gaz ou de sable extractible. Vise au moins une parcelle plane libre continue de 12 × 12 pour un grand quartier, hors route fixe et terrain initial d’ITER. Ces critères sont des cibles de conception à tester. Documente tout ajustement indispensable.
- **Nord et côtés** — rapproche les métaux et carrières du pied des massifs. Place le minerai sur du terrain exploitable à proximité immédiate du relief. Garde une façade ouverte sur la plaine avec au moins une bande routière libre. Évite les filons purement décoratifs sur une pente inaccessible.
- **Sud** — garde deux passages vers la partie basse de la carte. Pas de mur rocheux continu. La rivière longe de préférence le côté sud-est. Maintiens un accès à l’eau, aux franchissements et aux équipements riverains.
- **Ville et campagne** — distribue des bosquets et deux grands secteurs fertiles, avec une exploitation de bois et une chaîne alimentaire accessibles dès le départ. Préserve la place des champs et de leur extension. Les repères de forêt suivent leur fonctionnement propre.
- **Axes** — les routes claires du PDF illustrent une expansion possible. Conserve les routes de départ nécessaires au jeu et laisse le joueur construire les autres. Aucun boulevard ni entrepôt gratuit ajouté pour compenser une mauvaise carte.

### 2.3 Générateur déterministe

1. Dans la version de référence, examiner dev/src/core/maps.js, relief.js, world.js, ten.js, commands.js, renew.js et save.js. Vérifier les dépendances des fonctions seedFor, mapOf, genOf, baseOf, terrain, levels, riverEdge, planOf, roleOf, sculpt et startRoads ainsi que les caches de ressources, hauteurs et suggestions.
2. Distinguer une nouvelle génération de Provence des générations historiques. Conserver les identifiants des autres régions et leurs avantages. Sélection proposée « Provence — Le fer à cheval » par défaut en nouvelle campagne. Laisser accessibles Île, Montagne et Désert. Ne remplace pas leur géographie par le fer à cheval.
3. La version étudiée encode déjà carte et génération dans la graine. Ne réinterprète jamais les graines existantes. Si tu ajoutes une génération, vérifie les bornes, le décodage, les constantes, les cas où genOf renvoie 2 pour toute grande graine, les comparaisons strictes, les conversions vers un entier 32 bits et les clés de cache. Une nouvelle partie et le rechargement d’une ancienne doivent suivre des chemins distincts. Aucune migration automatique de relief vers le nouveau paysage.
4. Isole les règles historiques, y compris les deux amas fixes de fer et pierre générés dans la zone de départ. Sur le nouveau terrain, remplace ces amas dès la génération. Déplacer leurs étiquettes laisserait les anciennes contraintes de construction sur le sol.
5. Conçois d’abord les zones réservées, le lit de la rivière, les passages et les routes fixes. Génère ensuite l’arc montagneux, les terrasses exploitables puis les gisements, les champs et les forêts. Ajoute la variation par graine à chaque secteur sans casser la silhouette. Même graine, mêmes résultats après rechargement.
6. Synchronise les calculs des sols, les rôles des secteurs, les cartes de fertilité et richesse, les calques, la recherche d’un emplacement, les décors 3D et les conditions de pose. Une rivière déplacée doit être utilisée aux mêmes coordonnées par l’eau, les ponts, les pompes, les barrages, la simulation et les modèles.
7. Valide les terrains avec les véritables dimensions des bâtiments et les règles de connexion. Sur une carte neuve, la pierre et le fer doivent chacun offrir une première implantation et permettre une deuxième exploitation simultanée avec accès routier. Les matériaux nécessaires aux premières routes ne doivent pas dépendre d’un ouvrage inaccessible au départ.
8. En cas d’échec, chercher une autre terrasse dans le même secteur, puis un secteur périphérique compatible. Prévoir un nombre borné d’essais et un modèle de secours déterministe déjà testé. Interdire aux routines de secours de réintroduire du minerai au milieu de la plaine. Contrôler les performances sur mobile et éviter une regénération à chaque image.

### 2.4 Choix du terrain d’ITER

Conserve les trois suggestions et la pose manuelle. Les suggestions doivent utiliser des parcelles réelles, distinctes et valides sur la graine générée.

| Suggestion | Intention | Phrase possible |
|---|---|---|
| Près des mines | A, vers 28, 26 dans le dessin | « Les premiers matériaux sont proches. Le sud reste libre pour les logements. » |
| Près de la rive | B, vers 41, 41 | « Le chantier peut rejoindre la zone industrielle par une voie séparée. » |
| Centre | Point proche du réseau initial | « Les travaux peuvent démarrer plus vite si la route dessert déjà ce terrain. » |

Vérifier ces affirmations avant de les afficher. Les deux marqueurs A et B du PDF illustrent des possibilités. Aucune plateforme supplémentaire ne doit apparaître dans la partie. Le choix manuel reste possible sur tout le terrain compatible.

## 3. Affichage des gisements et des extracteurs

Examiner dev/src/view/scene.js, lodes.js, dev/src/main.js et les règles du monde. Dans la version étudiée, les rochers indicateurs sont produits par drawDecor, les étiquettes par lodeTag et l’icône du bâtiment par tagOf. Corriger les deux premières couches en préservant la troisième.

| État | Affichage attendu |
|---|---|
| Filon vierge | Un repère lisible par filon avec icône et nom selon le zoom. |
| Une ou plusieurs exploitations | Retirer rocher indicateur, étiquette et doublon de ressource au sol. Conserver l’icône de chaque bâtiment et ses alertes. |
| Exploitation arrêtée, en panne ou sans employés | Même comportement. Le bâtiment occupe toujours sa place. |
| Recherche d’un nouvel extracteur | Montrer uniquement les filons compatibles. Proposer un signe + et une empreinte sur une place réellement valide, y compris à côté d’une exploitation existante. |
| Filon saturé | Aucun + trompeur. Si le joueur le vise, préciser la raison de refus ou « Pas assez de place pour cette mine ». |
| Fin ou annulation du placement | Retirer immédiatement les propositions temporaires. |
| Dernière mine supprimée ou déplacée | Réafficher le repère du filon libéré s’il existe encore une ressource à signaler. |

- Identifier chaque filon séparément par identifiant de génération ou par composante continue de cases de même matière, avec voisinage sur quatre côtés. Deux filons de fer distincts conservent leurs propres états. Une route ne doit pas diviser artificiellement le filon logique.
- Déterminer l’exploitation par la matière réellement extraite et son recouvrement par l’emprise du bâtiment. Une construction ordinaire voisine n’est pas une mine. Gérer les emprises qui recouvrent plusieurs filons selon la règle de production réelle.
- Pour chaque proposition, tester dimensions, rotation, taille, cases du filon, pente, accès, occupation, routes, voies ferrées, chantier et restrictions du modèle via le même validateur que la pose. Distinguer constructibilité physique et capacité financière. Ne jamais annoncer une quantité de mines à partir du seul nombre de cases libres.
- Un + indique au moins une implantation valide pour ce modèle. Le toucher centre la prévisualisation exacte sans achat. Une zone colorée de richesse n’est pas une preuve de disponibilité. Le calque volontaire des ressources peut montrer les limites des filons exploités sans recréer les doubles étiquettes.
- Invalider les résultats après construction, déplacement sans variation du nombre de bâtiments, rotation, changement de modèle, démolition, route, rail, déplacement d’ITER, changement de ville et rechargement. Éviter les parcours complets de la carte pendant chaque mouvement du pointeur. Vérifier les performances et collisions d’étiquettes à plusieurs zooms.

## 4. ITER avant son raccordement

Règle centrale à implémenter dans la simulation et dans l’interface. Le terrain peut être choisi avant d’être desservi. L’absence de route ou l’échec du calcul d’un itinéraire simple ne doivent jamais suffire à interdire la pose.

| Aperçu | Conditions | Décision |
|---|---|---|
| Vert, « Terrain relié » | Terrain adapté et accès réel des camions au réseau régional | Choisir ici |
| Orange, « Route à tracer » | Terrain adapté sans accès effectif, avec ou sans chemin suggéré | Choisir ici |
| Rouge, motif précis | Hors carte, eau, roche, pente incompatible, emplacement occupé ou perte d’une ressource indispensable | Refuser et expliquer |

### Logique à respecter

- Dans core/site.js, dissocier la validité physique, la connexion effective et le chemin suggéré. Dans la version de référence, siteCheck utilise l’échec de accessPath comme motif de refus. Corriger ce couplage. Un chemin suggéré, même court, ne vaut pas raccordement.
- Tester l’empreinte réelle de la plateforme et de la bande de travail, y compris près des bords. Respecter les emprises existantes et les gisements indispensables. Éviter qu’un choix condamne la seule implantation possible d’une ressource essentielle. Afficher la raison si une règle physique empêche la pose.
- Utiliser le réseau de fret effectif, notamment siteLinked et freightNet dans core/roads.js, pour l’aperçu, la validation et la reprise. Un tronçon isolé ou une liaison uniquement piétonne ne permet pas la livraison. Éviter un itinéraire suggéré qui traverse une zone interdite. Si un pont ou tunnel est nécessaire, ne jamais promettre un tracé automatique gratuit.
- Après validation, conserver le site et recalculer immédiatement l’état siteFar, les flux et les objectifs. Ne construire aucune route automatiquement. L’achat du terrain reste possible selon les règles financières existantes. Empêcher la dépense et le verrouillage du premier terrassement tant que le site est isolé.
- Tant que le réseau manque, suspendre les livraisons au chantier et les travaux dépendants, y compris lors de la simulation d’absence. Ne pas supprimer les matières déjà reçues. L’économie de la ville continue. Le joueur peut déplacer gratuitement le site avant le premier terrassement selon les règles du jeu.
- Recalculer après création, suppression et conversion de route, après changement de site, annulation et chargement. Au retour du réseau, retirer le blocage routier et reprendre seulement ce qui était autorisé. Respecter la pause manuelle et les autres prérequis. Ne pas déclencher seul le paiement ou le premier terrassement.
- Si une route est coupée après verrouillage, préserver le chantier et sa progression. Proposer la réparation du réseau. Ne pas réautoriser le déplacement d’un chantier déjà fixé.

### Messages et gestes

| Moment | Texte français proposé |
|---|---|
| Aperçu orange | « Tu peux choisir cet emplacement. ITER restera inactif jusqu’au raccordement routier. » |
| Chemin simple introuvable | « Un détour, un pont ou un tunnel peut être nécessaire. Tu peux encore déplacer le chantier avant les travaux. » |
| Après la pose | « ITER inactif • Route requise » |
| Fiche du chantier | « Relie le chantier au réseau régional pour que les camions puissent livrer les matériaux. » |
| Retour de la connexion | « ITER est relié au réseau routier. » |

Garder l’état visible sur la carte et dans la fiche, même avant le paiement. Ajouter « Tracer une route » et, si permis, « Déplacer le chantier ». Le premier ouvre l’outil de tracé au bon endroit, sans obliger à suivre un trajet unique. Afficher un texte et un symbole en plus de la couleur. Vérifier les interactions tactiles, souris, clavier et modes de zoom. Adapter les formulations au registre déjà utilisé et fournir toutes les traductions anglaises.

## 5. Didacticiel, aide et mise à jour

- Au choix de la carte, montrer un aperçu fidèle à la graine retenue. Proposer une courte description de la plaine et des ressources périphériques. Si la graine change, actualiser l’aperçu. Le lancement reprend cette même graine.
- Au premier placement d’ITER, expliquer la distinction entre terrain réservé et chantier actif. Le guide peut proposer une première route. Ne pas bloquer la découverte de la ville et ne jamais exiger de déplacer un terrain valide pour poursuivre le tutoriel.
- À la première mine, expliquer en une phrase que le repère disparaît quand le filon est exploité. À la deuxième, expliquer le signe +. Aide accessible ultérieurement avec les recherches « mine », « filon », « gisement disparu », « route » et « ITER inactif ».
- Dans les nouveautés, indiquer que le fer à cheval est disponible en nouvelle partie. Pour une ancienne ville, préciser que son relief et ses ressources sont conservés. Une seule annonce utile, consultable plus tard. Mettre à jour le guide, les textes hérités et les liens déjà présents.
- Si un module est ajouté, l’inclure dans la liste des fichiers hors ligne de dev/sw.js et gérer la version du cache DEV indépendamment de PROD. Ne modifier aucun cache de production.

## 6. Vérifications et critères de livraison

| Test | Résultat à produire |
|---|---|
| Carte sur au moins 100 graines fixes de nouvelle Provence | Tableau avec graine, nombre de cases minérales dans le centre, espace plat libre, nombre de ressources exploitables, accès à la pierre et au fer, trois suggestions et éventuel recours au modèle de secours. Aucun cas bloquant. |
| Exploitations simultanées | Placer une première puis une deuxième carrière et mine de fer sur des parties de test. Vérifier accès et emprise après chaque pose. |
| Même graine | Aperçu, nouvelle partie, sauvegarde, rechargement et calques concordants. Deux graines différentes présentent des variations visibles. |
| Régions existantes | Île, Montagne et Désert conservent leurs particularités, ressources, départs et conditions de commerce. |
| Anciennes parties | Comparer cases de terrain, niveaux, ressources, positions des bâtiments, mines, routes, stocks et étape ITER avant et après. Ne pas modifier les originaux. |
| Filons | Deux filons identiques séparés, un saturé, un partiellement exploité, une mine en pause, une mine déplacée et une démolition. Aucun doublon ni + sur une emprise refusée. |
| ITER | Parcelle sans route, terrain au-delà d’un obstacle, voie isolée, voie piétonne, pont, vraie connexion, coupure, reconnexion, pause volontaire et reprise hors ligne. |
| Protection de la partie | Achat du terrain isolé conforme aux règles, aucun coût de terrassement ni verrouillage avant connexion. Tester les blocages physiques et le déplacement gratuit avant travaux. |
| Interface | Téléphone en portrait et paysage, ordinateur, FR/EN, grande et petite échelle. Vérifier que les libellés, états et gestes correspondent à la simulation. |
| Qualité | Exécuter les nouveaux tests, les contrôles de terrain et du cache, puis la suite complète après la dernière correction. Documenter les écarts avec le point de départ. |

Tests de référence à adapter à la version actuelle, depuis dev/.

```sh
node --test tests/lot-c.test.mjs tests/lot-h.test.mjs
npm test
```

Ajouter les tests de la nouvelle carte et des repères aux tests automatiques. Si le prototype est repris, inclure tests/iter-markers.test.mjs. Conserver les tests historiques sur leurs graines historiques et créer des assertions distinctes pour le nouveau générateur. Ne pas affaiblir une assertion pour faire passer une régression.

## 7. Livraison DEV uniquement

- Préparer des captures de la carte complète et du centre, d’un filon libre, d’une mine posée, de la seconde implantation, du chantier orange et du chantier raccordé. Si la capture est impossible, signaler précisément les vérifications à faire. Ne jamais présenter le PDF comme une capture du jeu.
- Vérifier les fichiers modifiés et le processus de déploiement. La seule cible autorisée est https://kypsoza.github.io/guardians-of-the-core/dev/ . Ne pas modifier la production, ses données, sa configuration ni ses sauvegardes. Protéger les parties DEV et PROD sur la même origine, y compris la synchronisation distante. Utiliser des copies isolées si nécessaire.
- Si les droits et la configuration permettent une publication DEV isolée, publier la version testée sur DEV et vérifier son numéro ainsi que les fonctionnalités réellement chargées. Si le dépôt ne permet pas de publier DEV sans toucher à PROD, livrer la branche ou le correctif local et préciser le blocage. Ne jamais contourner la séparation.
- Retour attendu en français avec révision de départ et d’arrivée, liste des changements, mesures sur les graines, commandes et résultats des tests, captures disponibles, état de la publication et limites restantes. Distinguer les résultats vérifiés des propositions et des actions non exécutées.

## 8. Notification de mise à jour en pleine partie — exigence de cette livraison

**But.** Une personne qui laisse le jeu ouvert doit découvrir qu’une version plus récente est disponible sans aller dans les paramètres. Elle peut continuer à jouer et décider quand relancer le jeu. Cette notification précède l’installation. Le résumé des nouveautés de la section 5 intervient une fois la nouvelle version effectivement chargée.

### 8.1 Partir du fonctionnement réel

Dans la révision 97a71bb, dev/src/main.js déclenche déjà checkUpdate(true) environ quatre secondes après le démarrage normal, appelle inform si une autre version est trouvée et propose une vérification dans les paramètres. dev/src/update.js expose latest, isNew et refresh. Actuellement isNew compare seulement l’inégalité des versions. Réutilise les bons éléments, unifie l’état des paramètres et de l’écran de jeu, élimine les doubles messages. Vérifie les changements de la révision sur laquelle tu interviens.

### 8.2 Ce que voit le joueur

Prévoir une petite carte non bloquante près du bandeau de jeu, sous la barre sur mobile, sans masquer le chantier, la caméra, l’objectif ou les outils. Une icône et du texte, avec annonce accessible non urgente. Pas de compte à rebours, de rechargement imposé ni de prise de focus.

> **Mise à jour disponible • {nouvelleVersion}**
>
> Tu joues à la version {versionActuelle}. Ta partie sera sauvegardée avant le redémarrage.
>
> **Mettre à jour**   ·   **Plus tard**   ·   **Voir les nouveautés**

- « Mettre à jour » démarre la procédure sécurisée décrite plus bas. Désactiver les clics multiples et afficher « Sauvegarde en cours… » puis « Mise à jour en cours… ».
- « Plus tard », fermeture ou Échap replient la carte en un petit bouton permanent « Mise à jour disponible » jusqu’à l’installation ou au retrait de la version. Le bouton rouvre la carte. Ne pas répéter l’annonce pour la même version à chaque vérification, à chaque reprise ou après un rechargement. Conserver cette préférence par environnement et version. Une version suivante peut être annoncée une fois.
- « Voir les nouveautés » ouvre le résumé propre à la version distante si disponible, sans marquer les nouveautés post-installation comme lues. Masquer ce lien en l’absence de contenu fiable.
- Si le joueur trace une route, déplace ITER, place une mine, confirme un achat, suit une étape guidée ou joue à une activité, attendre le retour à un état sûr. Ne jamais fermer ni perdre un brouillon. Garder la vérification manuelle dans les paramètres.
- Prévoir FR et EN, les textes agrandis, le clavier, les petits écrans et le mode contemplation. Aucun effet sonore répétitif.

### 8.3 Détection légère et fiable

- Vérifier au démarrage puis toutes les 15 minutes tant que la page est visible et connectée. Vérifier également au retour de l’onglet, à la reprise de l’application installée et au retour du réseau. Regrouper les événements rapprochés, une seule requête en vol et au moins 60 secondes entre deux contrôles automatiques. Suspendre les contrôles en arrière-plan. Les intervalles sont des valeurs initiales réglables pour l’interface.
- Utiliser une source de version légère, par exemple un petit manifeste JSON généré à partir de la version du jeu lors de la livraison. Éviter les versions dupliquées et incohérentes. Conserver une détection compatible avec le mécanisme historique là où nécessaire. Ne jamais exécuter de code distant pour lire une version. Comparer les segments numériques et les éventuels suffixes selon le format réel du dépôt. Une version identique, plus ancienne, invalide ou appartenant à un autre canal ne doit pas déclencher de notification.
- Interroger uniquement l’environnement ouvert. DEV consulte DEV, PROD devra consulter PROD lors de sa propre publication future. Utiliser une URL relative au déploiement, sans cache pour le contrôle. Le service worker doit laisser cette requête atteindre le réseau. Une réponse de secours hors ligne n’est pas une preuve de nouvelle version. En cas d’échec, laisser le jeu fonctionner, conserver le cache utile et réessayer ultérieurement. Pas de fenêtre d’erreur lors d’un contrôle automatique.
- Associer la version à un déploiement complet. N’annoncer la disponibilité que lorsque les fichiers requis de cette version sont publiés et cohérents. Incrémenter l’identifiant de version à chaque livraison que les joueurs doivent détecter.

### 8.4 Protéger la sauvegarde et reprendre

1. Au clic, vérifier de nouveau la disponibilité de la version ciblée, la connexion et l’absence de geste ou de transaction en cours. Si l’offre est devenue obsolète, actualiser la carte.
2. Préparer la nouvelle version en gardant la dernière copie fonctionnelle. Examiner refresh et le service worker. Ne pas effacer l’unique cache utilisable avant validation des nouveaux fichiers. Ne jamais effacer IndexedDB, les sauvegardes, les préférences ou les caches d’un autre environnement.
3. Stabiliser temporairement la simulation au dernier instant utile, mémoriser le mode, la partie, l’emplacement de sauvegarde et la vitesse précédente. Attendre la fin des écritures en cours et vérifier que la dernière version de la partie a été effectivement sauvegardée. Examiner la valeur de retour de queueSave et la gestion interne des erreurs. Une promesse résolue ne suffit pas si les erreurs sont absorbées. En cas d’échec, ne pas recharger. Restaurer l’état de jeu et proposer « Réessayer » ou « Continuer à jouer ».
4. Si plusieurs onglets sont ouverts, ne pas recharger les autres ni écraser leur progression. Respecter les mécanismes de verrouillage et de synchronisation existants. Préserver une sauvegarde récupérable en cas de migration.
5. Relancer une seule fois après succès. Rouvrir la même partie selon les règles de sauvegarde du jeu. Comparer la version effectivement chargée avec la cible avant d’annoncer « Mise à jour installée ». Le simple paramètre d’URL maj ne prouve pas une réussite. Si le navigateur renvoie encore l’ancienne version, éviter toute boucle, conserver la possibilité de jouer et proposer une nouvelle tentative manuelle.
6. Présenter ensuite le résumé des changements pertinents. Dans une ville ancienne, préciser que le terrain a été conservé. Ne jamais créer une nouvelle partie pour appliquer le nouveau paysage.

### 8.5 Tests et limite de diffusion

Simuler les horloges et les réponses réseau. Tester démarrage, session ouverte pendant une publication, onglet masqué puis repris, application installée, retour en ligne, absence de réseau, erreur serveur, version invalide, 0.10.9 vers 0.10.10, version plus ancienne, refus temporaire, nouvelle offre, double clic, placement en cours, sauvegarde refusée, téléchargement incomplet et ancien cache après relance. Vérifier la réouverture de la même ville et la séparation DEV/PROD. Fournir une capture de l’annonce et du bouton replié.

Pour la recette, ouvrir une première version DEV intégrant le mécanisme et mettre en ligne une deuxième version DEV avec un identifiant supérieur ou simuler ce changement sur une copie locale. Ne pas créer de fausse version visible en production. Une ancienne page ouverte avant l’ajout de la surveillance périodique ne peut pas exécuter ce nouveau code sans le charger. Indiquer cette limite dans le bilan. Garder la production intacte. La notification sera disponible en production seulement après autorisation et livraison ultérieures.


---

## Seconde demande : texte intégral

### MODIFICATION IMPORTANTE DU CAHIER DES CHARGES : MIGRATION AUTOMATIQUE DES PARTIES EXISTANTES VERS LA NOUVELLE CARTE EN FER À CHEVAL

Cette demande remplace les précédentes instructions indiquant que les anciennes parties doivent conserver leur géographie actuelle.

Je souhaite que les joueurs possédant déjà une partie en cours sur la carte Provence puissent également bénéficier de la nouvelle carte en fer à cheval, sans avoir à recommencer leur partie.

La migration doit être automatique, intelligente, sécurisée et entièrement gratuite pour le joueur.

Le joueur doit retrouver sa ville, ses infrastructures, ses ressources, son économie et sa progression dans les meilleures conditions possibles.

### 1. OBJECTIF DE LA MIGRATION

Lors du premier chargement d'une ancienne sauvegarde après la mise à jour, le jeu doit automatiquement :

- Détecter l'ancienne génération de terrain.
- Créer une sauvegarde de sécurité indépendante.
- Analyser l'intégralité de la ville existante.
- Générer une nouvelle carte en fer à cheval compatible avec cette ville.
- Repositionner les gisements.
- Déplacer les mines et les extracteurs concernés.
- Adapter les autres bâtiments si nécessaire.
- Reconstruire les accès routiers.
- Préserver les réseaux de transport.
- Recalculer les distances et les capacités.
- Vérifier le fonctionnement de l'économie.
- Valider la migration avant d'enregistrer définitivement la nouvelle partie.

Le joueur ne doit effectuer aucune opération manuelle obligatoire pour retrouver une ville fonctionnelle.

### 2. PRIORITÉ À LA CONSERVATION DE LA VILLE

La nouvelle carte doit autant que possible s'adapter à la ville existante.

Il faut éviter de déplacer les bâtiments simplement pour respecter la nouvelle génération de terrain.

Ordre de priorité :

1. Préserver le chantier ITER et son emplacement.
2. Préserver les habitations et les quartiers.
3. Préserver les bâtiments uniques et les mégaprojets.
4. Préserver les industries et les services publics.
5. Préserver les infrastructures de transport.
6. Préserver les aménagements et la décoration.
7. Adapter la géographie autour de ces éléments.
8. Déplacer principalement les bâtiments dépendants des ressources naturelles.

Si une montagne nouvellement générée entre en conflit avec un quartier existant, adapter la montagne.

Si un relief entre en conflit avec une usine, créer une terrasse naturelle ou modifier localement le relief.

Si une forêt apparaît sous un bâtiment, adapter la forêt.

Les nouveaux reliefs ne doivent jamais détruire une ville existante.

Si nécessaire, générer une variante personnalisée du fer à cheval adaptée à chaque ancienne sauvegarde.

Cette variante doit être déterministe et reproductible après chaque chargement.

### 3. DÉPLACEMENT AUTOMATIQUE DES MINES

Identifier toutes les infrastructures dépendantes d'un gisement.

Cela concerne notamment :

- Les carrières de pierre.
- Les mines de fer.
- Les mines de cuivre.
- Les mines de charbon.
- Les mines de bauxite.
- Les extracteurs de gaz.
- Les exploitations de sable.
- Les mines de lithium.
- Les mines d'uranium.
- Les mines de niobium.
- Les mines de tungstène.
- Toute autre exploitation ajoutée depuis la rédaction de cette demande.

Pour chaque exploitation existante :

- Identifier sa ressource.
- Trouver un nouveau gisement compatible.
- Chercher un emplacement réellement constructible.
- Orienter correctement le bâtiment.
- Prévoir son raccordement routier.
- Préserver sa capacité de production.
- Préserver son niveau d'amélioration.
- Préserver ses caractéristiques et spécialisations.
- Préserver ses employés et ses affectations.
- Préserver ses stocks internes éventuels.
- Préserver ses améliorations, équipements et bonus.
- Préserver son état d'entretien et son usure.
- Préserver son identifiant lorsque cela est possible.
- Préserver ses relations avec les autres systèmes du jeu.

Une mine volontairement désactivée avant la migration doit rester désactivée.

Une mine fonctionnelle avant la migration doit pouvoir continuer à fonctionner après celle-ci.

Si un joueur possède plusieurs mines exploitant la même ressource, la nouvelle carte doit pouvoir accueillir toutes ces mines simultanément.

Agrandir ou ajouter un gisement périphérique si nécessaire.

Ne jamais supprimer, fusionner ou remplacer automatiquement plusieurs mines par une seule exploitation.

Effectuer une recherche globale des emplacements pour éviter que le placement d'une première mine empêche celui des suivantes.

### 4. CONSERVATION DE LA RICHESSE DES GISEMENTS

Le déplacement des ressources ne doit pas provoquer une perte de rendement ou une exploitation abusive du système.

Préserver notamment :

- La richesse des gisements.
- Les réserves restantes.
- L'épuisement déjà effectué.
- Les rendements des exploitations.
- Les bonus de proximité.
- Les multiplicateurs de production.
- Les capacités d'extraction.

Une migration ne doit pas réinitialiser artificiellement une ressource déjà épuisée.

Elle ne doit pas non plus transformer une mine productive en exploitation peu rentable.

Si les nouvelles règles géographiques modifient ces paramètres, adapter les gisements de la carte migrée afin de conserver une situation économique équivalente.

### 5. RECONSTRUCTION AUTOMATIQUE DES ROUTES

Chaque bâtiment déplacé doit automatiquement bénéficier d'un accès fonctionnel au réseau routier.

Le jeu doit calculer et construire gratuitement les nouvelles routes nécessaires.

Le système doit :

- Rechercher le meilleur raccordement au réseau existant.
- Privilégier les routes déjà construites.
- Mutualiser les nouvelles routes entre plusieurs exploitations.
- Regrouper les accès industriels lorsque cela est pertinent.
- Éviter les détours inutiles.
- Éviter de traverser les quartiers résidentiels.
- Préserver les terrains constructibles du centre de la carte.
- Contourner les bâtiments existants.
- Respecter les reliefs.
- Construire automatiquement des ponts ou tunnels si nécessaire et compatible avec les règles du jeu.
- Respecter les dimensions et les conditions de construction des infrastructures.
- Garantir une connexion réelle au réseau régional.
- Garantir la circulation des camions.

Une route simplement adjacente à un bâtiment ne suffit pas si elle n'est pas connectée au réseau routier principal.

Les rues piétonnes ne doivent pas être considérées comme des accès logistiques valides.

La construction de ces nouvelles routes, ponts et tunnels doit être intégralement prise en charge par la migration.

Aucun argent, matériau, employé ou temps de construction ne doit être demandé au joueur.

Les infrastructures créées par la migration ne doivent pas provoquer de nouvelles dépenses d'entretien injustifiées.

### 6. GESTION DES ANCIENNES ROUTES

Les anciennes routes desservant les mines déplacées peuvent devenir inutiles.

Analyser leur utilisation avant toute suppression.

Ne jamais supprimer une route :

- Utilisée par un autre bâtiment.
- Nécessaire à un quartier.
- Utilisée par un transport en commun.
- Nécessaire à une ligne commerciale.
- Participant à un itinéraire logistique.
- Faisant partie d'un aménagement volontaire du joueur.
- Dont l'utilité ne peut pas être déterminée avec certitude.

Par défaut, conserver les routes construites par le joueur.

Si une ancienne route est manifestement inutile, proposer éventuellement un nettoyage facultatif après la migration.

Les anciens emplacements des mines doivent redevenir des terrains utilisables et constructibles lorsque leur géographie le permet.

### 7. ADAPTATION DES AUTRES INFRASTRUCTURES

La migration ne doit pas se limiter aux mines.

Analyser toutes les infrastructures dépendantes de la géographie.

AGRICULTURE

- Préserver les fermes.
- Préserver les champs.
- Préserver les surfaces cultivées.
- Préserver la fertilité nécessaire.
- Préserver les productions agricoles.
- Adapter les terres fertiles autour des exploitations existantes.

FORÊTS

- Préserver les exploitations forestières.
- Préserver les surfaces exploitables.
- Préserver la maturité des arbres.
- Préserver les cycles de repousse.
- Préserver les modes d'exploitation.
- Préserver les zones forestières protégées.

EAU

- Préserver les stations de pompage.
- Préserver les barrages.
- Préserver les installations dépendantes des rivières.
- Préserver les ports et installations côtières.
- Préserver les capacités de production d'eau.

Si nécessaire, adapter localement le cours d'eau à la ville existante.

ÉNERGIE

- Préserver les centrales.
- Préserver les rendements énergétiques.
- Préserver les bonus liés au terrain.
- Préserver les réseaux électriques et les capacités de stockage.

TRANSPORTS

- Préserver les gares.
- Préserver les voies ferrées.
- Préserver les tramways.
- Préserver les transports urbains.
- Préserver les ports et aéroports.
- Préserver les capacités de transport.
- Préserver les lignes commerciales internationales.

Vérifier également toutes les autres mécaniques dépendantes de la position des bâtiments présentes dans la version actuelle du jeu.

### 8. ENTREPÔTS ET DISTANCES LOGISTIQUES

Le déplacement des mines vers les montagnes peut augmenter considérablement leur distance aux entrepôts.

Il faut impérativement anticiper cette conséquence.

Pour chaque bâtiment déplacé, comparer :

- La distance routière avant migration.
- La distance routière après migration.
- La pénalité logistique avant migration.
- La pénalité logistique après migration.
- La production effective avant et après migration.

Si un déplacement provoque une perte de rendement, chercher successivement les solutions suivantes :

1. Trouver un meilleur emplacement.
2. Optimiser le réseau routier.
3. Créer un raccourci routier.
4. Ajouter un point logistique de compensation si nécessaire.
5. Adapter localement la géographie.

Toute infrastructure supplémentaire nécessaire pour compenser les conséquences directes de la migration doit être gratuite.

Elle ne doit pas provoquer de chômage, de pénurie de personnel, de consommation supplémentaire injustifiée ou de charges financières.

Éviter également de créer des bâtiments gratuits revendables permettant au joueur de générer artificiellement de l'argent.

Les éventuelles compensations doivent être ciblées, justifiées et compatibles avec l'équilibrage normal du jeu.

### 9. PROTECTION DE L'ÉCONOMIE

Avant la migration, enregistrer un état de référence de l'économie du joueur.

Comparer notamment :

- La population.
- Les emplois.
- Le chômage.
- Les différentes catégories d'habitants.
- Les crédits disponibles.
- Les revenus et dépenses.
- La production de chaque ressource.
- La consommation de chaque ressource.
- Les stocks.
- Les réserves.
- Les capacités de stockage.
- La production et la consommation électriques.
- La production et la consommation d'eau.
- Les déchets.
- Les services publics.
- La satisfaction des habitants.
- La pollution.
- Les distances logistiques.
- Les capacités de transport.
- Les livraisons du chantier.
- Les délais de production et de livraison.

Après la migration, recalculer tous ces éléments.

La migration ne doit pas provoquer de nouvelle pénurie, dégradation économique ou perte de population directement liée au changement de carte.

Une attention particulière doit être portée aux conséquences indirectes.

Exemple : déplacer une mine peut modifier sa distance à un entrepôt, ce qui réduit sa production de fer, ce qui réduit la production d'acier, ce qui ralentit la fabrication des pièces d'ITER.

Il faut vérifier l'intégralité de ces chaînes de conséquences.

Ne pas masquer les véritables problèmes économiques qui existaient déjà avant la migration.

Ne pas offrir arbitrairement de l'argent ou des ressources pour cacher un défaut de migration.

### 10. CONSERVATION DE LA PROGRESSION

Préserver intégralement :

- La progression du chantier ITER.
- Les matériaux déjà livrés.
- Les matériaux réservés.
- Les crédits déjà investis.
- Les travaux en cours.
- Les recherches.
- Les technologies débloquées.
- Les choix technologiques.
- Les spécialisations.
- Les lois.
- Les politiques municipales.
- Les missions.
- Les succès.
- Les contrats commerciaux.
- Les accords internationaux.
- Les directeurs étrangers et leurs améliorations.
- Les stocks des pays partenaires.
- Les marchandises en transit.
- Les véhicules affectés aux lignes.
- Les délais et échéances.
- Les centrales à fusion étrangères.
- Les mégaprojets.
- Les programmes spatiaux.
- Les bases lunaires et martiennes.
- Les bâtiments uniques.
- Les monuments.
- Les objets obtenus.
- Les plans de construction.
- Les paramètres et préférences.
- Le temps de jeu.
- Les événements et décisions en cours.

Aucune marchandise ne doit être perdue ou comptabilisée deux fois pendant la migration.

Aucune progression ne doit être réinitialisée.

Les identifiants des bâtiments et les références entre les différents systèmes doivent rester cohérents.

### 11. PROTECTION DU CHANTIER ITER

Pour une ancienne sauvegarde, conserver en priorité l'emplacement actuel du chantier ITER.

Adapter le terrain autour du chantier si nécessaire.

Préserver :

- Son emprise.
- Ses accès routiers.
- Ses installations.
- Sa progression.
- Ses livraisons.
- Son état de fonctionnement.
- Son éventuel verrouillage après le terrassement.

Un chantier fonctionnel avant la migration ne doit jamais devenir inactif à cause de la nouvelle carte.

Si une route est devenue incompatible avec le nouveau relief, reconstruire gratuitement un accès fonctionnel.

Pour les nouveaux joueurs, conserver la nouvelle mécanique de placement libre d'ITER sans obligation de raccordement immédiat.

### 12. PLANS ET CONSTRUCTIONS FUTURES

Préserver également les aménagements que le joueur a prévus sans encore les construire.

Cela comprend notamment :

- Les bâtiments fantômes.
- Les plans de routes.
- Les futurs quartiers.
- Les réservations de terrains.
- Les projets ferroviaires.
- Les autres éléments de planification existants.

Si un plan devient incompatible avec le nouveau relief, adapter le terrain lorsque cela est possible.

Dans le cas contraire, conserver le plan et signaler clairement le conflit au joueur.

Ne jamais supprimer silencieusement le travail de planification du joueur.

### 13. SÉCURITÉ DES SAUVEGARDES

Cette partie est prioritaire.

La migration doit être transactionnelle, récupérable et réalisée une seule fois par sauvegarde et par version de génération.

Procédure obligatoire :

1. Charger la sauvegarde originale en lecture seule.
2. Identifier sa version de terrain.
3. Créer une copie de sécurité complète et indépendante.
4. Vérifier que cette copie est lisible et restaurable.
5. Effectuer la migration sur une nouvelle copie de travail.
6. Suspendre temporairement la simulation et les écritures concurrentes pendant la conversion.
7. Générer et adapter la nouvelle carte.
8. Repositionner les infrastructures.
9. Reconnecter les réseaux.
10. Recalculer tous les systèmes.
11. Effectuer les contrôles d'intégrité.
12. Effectuer les contrôles économiques.
13. Enregistrer la nouvelle sauvegarde dans un emplacement temporaire.
14. Recharger cette sauvegarde et vérifier son intégrité.
15. Valider définitivement la migration uniquement si tous les contrôles critiques sont satisfaits.

Conserver la sauvegarde de sécurité originale après la migration.

Prévoir dans les paramètres une possibilité de restaurer la sauvegarde précédant la migration, avec une confirmation explicite et une protection de la progression réalisée depuis.

La migration doit résister aux situations suivantes :

- Fermeture du navigateur pendant la conversion.
- Actualisation de la page.
- Coupure de courant.
- Perte de connexion.
- Manque d'espace de stockage.
- Erreur JavaScript.
- Échec de génération.
- Sauvegarde partiellement corrompue.
- Conflit de synchronisation.
- Plusieurs onglets ouverts.
- Nouvelle mise à jour pendant la conversion.

Ne jamais écraser une sauvegarde valide par une sauvegarde incomplète.

Si la migration échoue, restaurer automatiquement le fonctionnement de l'ancienne partie sur son terrain d'origine.

Ne jamais imposer une nouvelle partie.

Ne jamais relancer indéfiniment une migration en échec.

### 14. CAS PARTICULIER DES VILLES TRÈS DÉVELOPPÉES

Certaines anciennes villes peuvent avoir occupé une grande partie de la carte.

Il faut prévoir plusieurs niveaux d'adaptation.

NIVEAU 1 : Génération normale du fer à cheval et déplacement des exploitations.

NIVEAU 2 : Adaptation locale des reliefs et des positions des gisements.

NIVEAU 3 : Création de terrasses supplémentaires, adaptation des massifs et extension des zones minières périphériques dans les limites de la carte.

NIVEAU 4 : Création d'une variante personnalisée de la carte en fer à cheval en conservant davantage de terrain historique.

NIVEAU 5 : Si aucune solution ne permet de garantir la conservation de la ville et de son fonctionnement, conserver temporairement la carte historique et proposer ultérieurement une nouvelle tentative de migration.

La protection de la partie du joueur reste prioritaire sur le respect esthétique parfait de la nouvelle carte.

### 15. EXPÉRIENCE DU JOUEUR AU PREMIER LANCEMENT

Lorsqu'un joueur ouvre une partie nécessitant une migration, afficher un écran de transition soigné.

Exemple :

« Votre région évolue ! »

Une nouvelle géographie fait son apparition autour de Cadarache.

Nous adaptons votre territoire afin de préserver votre ville, vos industries et votre progression.

Afficher une progression réelle avec les différentes opérations :

- Sécurisation de votre sauvegarde.
- Analyse de votre ville.
- Création des nouveaux reliefs.
- Repositionnement des ressources.
- Déplacement des exploitations.
- Reconstruction des routes.
- Vérification des réseaux.
- Vérification de votre économie.
- Finalisation de votre région.

Ne pas afficher de faux pourcentage.

Une fois la migration réussie, afficher un bilan personnalisé.

Exemple avec des données fictives :

« Bienvenue dans votre nouvelle région ! »

Votre ville a été adaptée à la nouvelle géographie de Cadarache.

✓ 820 habitants conservés
✓ 12 exploitations déplacées
✓ 46 cases de routes construites gratuitement
✓ 2 raccordements logistiques adaptés
✓ Progression d'ITER conservée
✓ Stocks et crédits conservés
✓ Sauvegarde de sécurité créée

Boutons :

[Découvrir ma nouvelle région]
[Voir les modifications]
[Continuer à jouer]

Les informations affichées doivent être calculées à partir de la migration réellement effectuée.

Ne jamais annoncer qu'un élément a été conservé ou qu'un contrôle a réussi sans l'avoir vérifié.

### 16. VISITE GUIDÉE FACULTATIVE

Proposer une courte visite guidée après la migration.

Elle doit permettre de découvrir :

- Les nouveaux reliefs.
- Les nouvelles positions des gisements.
- Les exploitations déplacées.
- Les routes automatiquement construites.
- Les terrains libérés au centre de la ville.
- Les nouvelles possibilités d'aménagement.

Permettre au joueur de sélectionner une mine déplacée depuis le bilan afin de centrer automatiquement la caméra sur sa nouvelle position.

Prévoir également un calque temporaire « Modifications de la région » permettant de visualiser les changements effectués.

Cette visite reste facultative et peut être relancée depuis le journal des nouveautés.

### 17. TESTS OBLIGATOIRES

Créer et tester plusieurs profils de sauvegarde :

- Partie venant de commencer.
- Petite ville de 100 habitants.
- Ville de 500 habitants.
- Ville de 820 habitants à l'étape du cryostat.
- Ville de 1 000 habitants.
- Grande métropole de plusieurs milliers d'habitants, si les règles le permettent.
- Ville possédant de nombreuses mines.
- Ville avec plusieurs mines sur un même gisement.
- Ville ayant occupé presque toute la carte.
- Ville avec de nombreuses routes et voies ferrées.
- Ville avec une économie fragile.
- Ville avec des marchandises en transit.
- Ville ayant terminé ITER.
- Ville avec des mégaprojets en cours.
- Ville comportant des bâtiments volontairement désactivés.
- Anciennes versions de sauvegardes encore prises en charge.

Utiliser également les véritables sauvegardes de référence disponibles dans le dépôt, sur des copies uniquement.

Pour chaque profil :

1. Relever les données avant migration.
2. Effectuer la migration.
3. Comparer les résultats immédiats.
4. Simuler 10 minutes de jeu.
5. Simuler 30 minutes de jeu.
6. Simuler 60 minutes de jeu.
7. Comparer avec une copie de la même partie restée sur son terrain historique, avec les mêmes conditions et événements.
8. Sauvegarder et recharger la partie migrée.
9. Vérifier qu'une deuxième migration ne se déclenche pas.
10. Tester la restauration de la sauvegarde originale.

Contrôler les différences de production, de revenus, de consommation, de satisfaction, de population et de progression.

Identifier et corriger toute régression provoquée par la migration.

Ajouter des tests automatisés pour les échecs de conversion et les interruptions de sauvegarde.

### 18. DÉVELOPPEMENT ET PUBLICATION SUR DEV

Conserve toutes les précédentes consignes concernant le développement exclusivement sur DEV.

Version DEV : https://kypsoza.github.io/guardians-of-the-core/dev/

Version PROD : https://kypsoza.github.io/guardians-of-the-core/

ATTENTION : la migration ne doit jamais altérer les sauvegardes de production pendant les essais de la version DEV.

Si les sauvegardes sont actuellement partagées entre DEV et PROD, mettre en place une séparation sécurisée avant toute migration.

La version DEV peut importer une copie d'une partie de production, mais ne doit jamais réécrire la sauvegarde originale de production.

Vérifier également les sauvegardes cloud et les synchronisations Google.

Une sauvegarde migrée sur DEV ne doit jamais remplacer automatiquement une sauvegarde de production.

Ne modifie aucun fichier de production.

Ne lance pas dev/tools/publier.sh.

Ne publie pas la nouvelle version en production.

### 19. INTÉGRATION AU CAHIER DES CHARGES EXISTANT

Ajoute l'intégralité de cette nouvelle demande au cahier des charges Guardians-Fer-a-cheval.md et au fichier dev/SUIVI-FER-A-CHEVAL.md.

Cette demande remplace uniquement les consignes précédentes concernant la conservation systématique de l'ancienne géographie.

Toutes les autres fonctionnalités demandées précédemment restent obligatoires, notamment :

- La carte en fer à cheval.
- La génération procédurale.
- Le positionnement périphérique des gisements.
- Les nouveaux repères intelligents des mines.
- Le placement libre d'ITER.
- Les indications de raccordement routier.
- Les notifications automatiques de mise à jour.
- Le didacticiel et les aides contextuelles.
- La compatibilité mobile et ordinateur.

Commence par analyser toutes les dépendances techniques du jeu et anticiper les conséquences auxquelles je n'aurais pas pensé.

Tu as la liberté de proposer et d'implémenter des solutions supplémentaires pour garantir la sécurité et la continuité des parties existantes.

Considère cette migration comme une fonctionnalité critique.

Ne publie pas une migration automatique sur DEV si les contrôles de sécurité essentiels ne sont pas satisfaits. Dans ce cas, conserve la fonctionnalité derrière une option de test désactivée par défaut et poursuis les validations.

À la fin, fournis-moi un rapport détaillé des migrations testées, des résultats économiques avant et après, des éventuelles limites et des mesures de protection mises en place.

Commence maintenant l'implémentation.
