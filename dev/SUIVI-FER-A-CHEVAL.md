# Suivi : la carte en fer à cheval et la migration des parties

Cahier des charges : `dev/Guardians-Fer-a-cheval.md` (les deux demandes). Règles : DEV seulement, rien hors de `dev/`, jamais `tools/publier.sh`.
État : ✓ fait et vérifié · ◐ fait, vérification incomplète · ○ à faire. Prochaine action : première ligne qui n'est pas ✓.

## Lots

| Lot | État | Fichiers |
| --- | --- | --- |
| 1. Générateur en fer à cheval, 120 graines | ✓ | `src/core/shoe.js`, `world.js`, `relief.js` |
| 2. Massifs, rivière et gisements en 3D | ✓ | `src/view/massif.js`, `scene.js` |
| 3. Migration d'une ville | ✓ | `src/core/region.js` |
| 4. Transaction, copie de secours, restauration | ✓ | `src/core/passage.js`, `save.js` |
| 5. Écran, bilan, visite, calque | ✓ | `src/ui/evolve.js` |
| 6. Repères de gisements et signes + | ✓ | `src/core/lodes.js` |
| 7. ITER libre et chantier inactif | ✓ | `src/core/site.js`, `src/ui/land.js` |
| 8. Annonce des mises à jour | ✓ | `src/core/maj.js`, `src/ui/maj.js`, `src/update.js`, `tools/version.mjs`, `version.json`, `fichiers.json` |
| 9. Aperçu de carte, guide, aide, journal, FR/EN | ✓ | `src/ui/around.js`, `src/ui/mapart.js`, `src/core/texts35.js` |
| 10. Essais, joueur automatique, captures | ✓ | `tests/` |
| 11. Publication DEV | ○ | |

## Ce qu'il faut savoir pour la suite

- Après tout changement de code, lancer `node tools/version.mjs` : il réécrit `version.json` et `fichiers.json`. Le jeu ouvert compare les empreintes avant de se relancer ; un test échoue si elles sont en retard. `tools/publier.sh` le fait pour l'adresse principale.
- Copies d'une partie : `place:region` (avant la nouvelle carte), `place:region-new` (après un retour en arrière), `place:maj` (avant une mise à jour). Aucune ne remplace la partie sans le geste du joueur.
- Deux échecs de conversion au plus, puis la partie garde sa carte ; le joueur peut relancer dans les paramètres, partie Sauvegarde.
- Joueur automatique : il a révélé un blocage ancien. Un chargement final sous une demi-tonne ne partait jamais, ITER attendait sa dernière pièce (`lastLoad`, `core/fret.js`).
- Limite : une page ouverte avant la 0.11.0 ne contient pas l'annonce des mises à jour. Elle l'a au prochain chargement.
- Jamais vérifié : fluidité sur un vrai téléphone, deux appareils réels qui convertissent la même partie en ligne.

---

## Seconde demande, texte intégral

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
