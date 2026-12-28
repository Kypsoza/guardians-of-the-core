# Guardians of the Core — Mission graphique intégrale pour Claude Code

## 1. Ta mission

Tu interviens dans le dépôt existant de Guardians of the Core, un city-builder scientifique solo en JavaScript et Three.js. Agis comme directeur artistique, concepteur d’interface, artiste 3D, animateur et développeur chargé de l’intégration. Fais évoluer concrètement le jeu. Lis ce prompt en entier, puis CLAUDE.md, GDD-Guardians-1.0-R3.md et SUIVI.md s’ils sont fournis. Inspecte le dépôt réel et respecte les changements déjà réalisés depuis la version 0.8.8. Ne réinitialise jamais un projet plus avancé avec cette ancienne version.

**Le résultat central attendu** est de pouvoir construire une ville en Provence, suivre les convois vers un centre spatial extérieur, voir la fusée assemblée puis décoller, franchir les nuages, découvrir la Terre depuis l’orbite, y revenir librement avec la caméra, sélectionner la Lune, observer les robots installer les habitats et suivre le développement de la colonie. Le joueur doit pouvoir revenir à sa rue de Cadarache, exactement au cadrage précédent, sans perdre une livraison. Chaque autre mégaprojet bénéficie du même soin.

Le GDD régit les mécanismes et la progression. Ce mandat précise leur représentation, leurs interactions et les environnements dédiés. La nouvelle exigence explicite est une **véritable orbite 3D persistante et explorée par le joueur**, accessible après la cinématique. Les noms techniques, palettes secondaires, durées et budgets proposés ici sont des points de départ à ajuster aux mesures. Préserve toutes les fonctions existantes qui ne sont pas explicitement remplacées.

Commence par dresser un état des lieux court, puis implémente et vérifie. Évite de consacrer la session entière à un plan. N’annonce aucun modèle, environnement, test, capture ou niveau de performance que tu n’as pas effectivement réalisé ou observé. Ne publie rien et ne modifie aucun compte. Travaille dans la copie locale de développement.

## 2. Critères artistiques

Imagine une maquette scientifique vivante que l’on peut observer du ciel puis examiner rue par rue. Une lumière chaude sur des façades claires, les ombres d’une avenue, un convoi orange traversant la Durance et un hall d’assemblage dont le toit s’ouvre doivent permettre de comprendre le lieu avant de lire l’interface.

- Garde la personnalité colorée, compacte, stylisée et accueillante du jeu. Pousse la qualité des silhouettes, des volumes, des matériaux et des ombres. Crée des formes originales cohérentes entre elles. N’importe aucun élément protégé d’un jeu de référence.
- Trois niveaux de lecture. De loin, reconnaître les grandes zones et les ouvrages par leur masse. À distance de jeu, identifier la fonction et l’activité de chaque bâtiment. De près, découvrir des détails qui expliquent ce qu’il fait. Si une décoration ne sert aucune de ces lectures, la réserver au zoom rapproché.
- Définis une échelle en unités de jeu par case. Prépare une planche interne de comparaison avec personne, maison, véhicule, atelier, grue et tour. Dans l’espace, adopte une échelle locale par scène. Annonce la compression des distances sur les vues de navigation. Ne mélange pas les dimensions d’une rue et celles d’une planète dans un même repère de précision.
- Utilise des chanfreins légers, soubassements, décrochés de toiture, ouvertures en retrait, auvents, escaliers, passerelles et ombres de contact. Écarte les boîtes uniformes, les arêtes filaires permanentes, les surfaces plastiques identiques et les effets néon généralisés.
- Crée un vocabulaire de matériaux partagé. Pierre claire et terre cuite pour la Provence, acier peint et aluminium brossé pour les usines, verre bleuté et céramique pour les sciences, panneaux thermiques clairs et or mat pour l’espace. Les surfaces brillantes ne doivent pas éblouir ni effacer les contours.
- Conserve Nunito et les couleurs UI du dépôt comme ancrages. Bleu profond #12284A, encre #16294A, papier #F1F6FA, action #FFB61B, état positif #0B7D73, alerte critique #C8321F. En 3D, garde la terre, la végétation et l’eau assez sobres pour distinguer l’ambre d’une sélection. Vérifie le contraste réel de chaque paire de couleurs. Accompagne chaque état important d’un pictogramme ou d’un libellé.
- La nuit transforme la scène. Fenêtres chaudes, éclairages de quai dirigés vers le sol, bandes discrètes sur les axes, balisage limité aux structures actives. Conserve les contours en mode nuit claire. Ne mets pas une lumière dynamique par fenêtre.
- Les mouvements doivent avoir une cause. Une charge suit un crochet, les véhicules prennent les courbes, les roues restent au sol, les pas alternent et les personnes changent de direction sans glisser. Les bras articulés pivotent autour de leurs axes, les voiles solaires s’ouvrent autour de charnières. Évite les objets flottants, les traversées de murs et les transformations d’une texture plate qui simuleraient un objet 3D.

## 3. Audit du moteur avant modification

Localise ces points dans la copie réelle. Leur présence a été constatée dans la base 0.8.8.

| Point d’entrée | Ce qu’il faut vérifier et faire évoluer |
|---|---|
| src/main.js | Boucle principale, changement d’état, pause, entrées tactiles, langue, caméra, overlays et transitions de partie. |
| src/view/scene.js | loadModels, createScene, renderer WebGL, PerspectiveCamera, brouillard, lumières, matériaux, InstancedMesh, terrain, routes, voies, eau, grue, plasma, film et interactions. |
| src/view/geo.js, kit.js, buildings.js, own.js, own2.js, late.js | Inspecter les générateurs de géométrie, conventions de pivot, couleurs et modèles personnalisés. Réutiliser les briques compatibles. |
| src/view/plots.js, leisure.js, upgrades.js, lodes.js, nations.js, traffic.js, thumbs.js | Relier la progression aux illustrations, miniatures, équipements, mines, nations et mouvements. |
| src/ui/ et css/game.css | Panneaux, icônes, calques, guide, cloche, carte du monde, finale, menus, cibles tactiles et marges des appareils. |
| src/core/ | Lire les identifiants, phases, quantités, étapes, flux, sauvegarde et décisions réellement disponibles. |
| assets/models.json, assets/nunito.woff2, vendor/three.module.min.js, sw.js | Ressources locales, formats, qualité automatique, préchargement, mise à jour et mode hors connexion. |

Avant de remplacer un système, capture une partie neuve, la grande ville, le chantier ITER et la finale en qualité normale et fluide. Utilise les neuf sauvegardes fournies dans reference/sauvegardes quand elles sont présentes. Établis un inventaire automatique des identifiants de bâtiments et ressources, de leurs modèles, miniatures, variations, animations et états manquants. Vérifie le catalogue historique de 178 bâtiments et 53 matières ainsi que toutes les nouvelles entrées du GDD. Ne recrée pas ce qui est déjà satisfaisant.

**Quatre risques techniques précis à traiter.**

1. Dans la base, drawRoads se fonde sur la graine et les positions de S.roads. Une avenue change de type sans changer de case. Inclure les modifications de roadKinds, revêtements, ouvrages et voisinages dans l’invalidation. Vérifier aussi les voies, lumières et trajets. Éviter de recalculer la carte entière à chaque image.
2. Les fonctions de projection, ground, pick, screenOf, extrémités des routes, grille des fantômes et ancrage des étiquettes doivent respecter le relief, les tabliers et la hauteur des modèles. Une sélection ne doit pas traverser un pont ou viser la mauvaise case sur une pente.
3. Le site d’ITER est lié à SITE, siteAt, lookSite, au pont et à plusieurs décors. Rendre son ancrage dynamique dans toutes les vues, y compris les films, le démontage, les miniatures et les anciennes sauvegardes.
4. Le changement de partie ou de vue peut réinitialiser des entités. Séparer explicitement zone visuelle et territoire simulé. Ne jamais utiliser une commande de prise de contrôle de pays pour simplement regarder un site. Le changement de caméra ne doit pas couper la production ni déclencher un second moteur.

## 4. Architecture des zones

Un seul moteur de simulation reste responsable de l’économie. Une seule vue 3D détaillée est rendue à la fois sur mobile. Réutilise le renderer et le canvas si possible. Introduis un gestionnaire de vues modulaire, avec chargement, entrée, synchronisation d’état, mise à jour visuelle, sélection, cadrage, sortie et libération des ressources. Les noms de fichiers sont libres. Évite d’accumuler tout le nouveau code dans scene.js.

Chaque zone possède un identifiant stable, un état de déblocage, une caméra par défaut, des limites, une direction lumineuse, une ambiance, un ensemble de modèles et une liste d’objets sélectionnables. Conserve le dernier point de vue par zone et par sauvegarde. Sépare les plans de caméra, préférences et états visuels des données économiques. Ne sérialise aucun objet Three.js.

| Zone | Ouverture et interaction principale |
|---|---|
| Cadarache | Depuis le départ. Construction, sélection d’une rue, d’un quartier, d’un atelier ou d’un convoi. |
| Monde | Carte des flux, sept partenaires, itinéraires et accès aux sites. Rester lisible à l’échelle mondiale, y compris si la carte stratégique existante reste en SVG. |
| Sites étrangers | Vue rapprochée du complexe et de sa centrale, investissements et réserves. Aucune seconde ville à gérer dans une nouvelle partie. |
| Centre spatial | Dès l’étude retenue. Terrain puis chantier, halle, lanceur, terminal et départ. |
| Orbite terrestre | Au premier lancement réussi, disponible aussi après la scène. Inspecter le satellite, les cargos, la station et la Terre. |
| Lune | Reconnaissance, choix du site, inspection des modules, arrivées, serres, autonomie et départs. |
| Mars | Après la mission martienne. Explorer les sites, suivre les convois et l’évolution des avant-postes. |
| Océan | Dès le chantier naval. Suivre la construction, le remorquage, les plateformes et la cité. |
| Fonds marins | À la première station de profondeur. Inspecter le réseau, les robots et les habitats. |
| Désert | Dès l’étude hydraulique. Suivre le tracé, la mise en eau et la croissance des nouvelles villes. |
| Fusion mondiale | Vue réseau et accès aux sept centrales, échange de puissance, ouvrage orbital et terminal régional. |

### Navigation

- Garder les quatre grandes entrées de navigation actuelles. Ajouter un sélecteur compact « Lieux » accessible depuis la carte ou le chantier, sans empiler un second menu principal. Afficher zone actuelle, favoris, dernier lieu et un retour direct à Cadarache. Chaque zone verrouillée indique le prochain jalon nécessaire.
- Donner la priorité au geste de construction actif. Si un changement de lieu intervient, conserver le brouillon ou proposer de l’abandonner sans frais. Une touche retour ferme d’abord la fiche puis revient au lieu précédent. Aucune double validation par propagation des événements.
- Caméra de ville orientable avec glissement, pincement, rotation et recentrage. Conserver les quarts de tour utiles à la pose. Dans l’espace, orbiter autour de la cible, limiter le rapprochement et proposer « Vue générale », « Suivre » et « Recentrer ». Une manipulation interrompt le suivi. En très gros plan, couper ou estomper le premier plan gênant.
- Le passage d’une zone à une autre donne un repère spatial. Par exemple, recul au-dessus du centre spatial, passage par la courbure terrestre puis arrivée près de la station. En mode mouvements réduits, utiliser une coupe ou un fondu bref. Un accès fréquent doit être immédiat. Ne pas rejouer le film de départ à chaque visite.
- Charger en arrière-plan avec un indicateur discret. Si plusieurs lieux sont demandés rapidement, annuler ou ignorer les chargements périmés. Une erreur laisse la simulation et le retour à Cadarache disponibles. Aucun écran noir bloquant.

## 5. Cadarache et les villes de demain

### 5.1 Terrain et implantation

Donne à la Provence une identité chaude de vallée habitée. Crée des collines réellement volumétriques, des terrasses constructibles lisibles, des rives irrégulières et des bandes de végétation. L’eau suit le lit et les berges, avec écume limitée aux obstacles et reflets adaptés aux performances. Une île se distingue par le littoral et les ports, la montagne par les strates et passages, le désert par les teintes minérales et les zones irriguées. Garde des espaces calmes permettant de lire les grands ouvrages.

Rendre visibles les ressources par affleurements, carrières et motifs de surface. Une forêt indique ses états mature, coupé, jeune et protégé. Le relief doit rester compatible avec les accès réellement calculés. Afficher l’emprise du chantier, les obstacles et la silhouette finale au choix d’ITER. La zone libre, le chantier et le site rendu doivent être reconnaissables depuis le même angle.

En planification, représenter les volumes futurs en maquettes translucides, avec contour continu pour valide, hachures pour conflit, cadenas pour bâtiment verrouillé et ligne discontinue pour tracé futur. Montrer les accès, l’orientation et le coût complet. Un plan n’émet ni fumée ni lumière de production. Une validation transforme la maquette à sa position exacte.

### 5.2 Voirie, relief et ouvrages

**Règle absolue : une rue, une avenue, un boulevard et une voie piétonne occupent exactement une case de largeur.** L’avenue améliore la rue sur place. Conserver ses coordonnées, ses bâtiments mitoyens, les entrées, les lignes de tram, les pentes et les tabliers. Le boulevard est une variante visuelle dense de l’avenue. Aucune réservation latérale invisible.

| Voie | Détails à produire |
|---|---|
| Rue | Chaussée contenue, bordures sobres, trottoirs clairs. |
| Avenue | Chaussée élargie à l’intérieur de la case, marquage, alignement d’arbres, lampadaires et traversées plus lisibles. |
| Boulevard | Éclairage continu suggéré, façades plus urbaines, passages protégés et mobilier adapté au profil disponible. |
| Piétonne | Pavés, arbres et terrasses. Maintenir les accès nécessaires. Aucune circulation industrielle de transit. |

Génère les jonctions pour extrémités, lignes droites, angles, T, croix et transitions entre revêtements. Les ponts comportent rampes, parapets, appuis et espace libre sous le tablier. Les tunnels montrent des portails et un tracé fantôme au survol ou à la sélection. Aucun véhicule visible dans le terrain plein. Faire disparaître les ornements en conflit avec un arrêt, une entrée ou une voie ferrée. Le joueur ne pose jamais individuellement les bancs, luminaires ou arbres de rue.

### 5.3 Architecture, population et commerces

Les maisons progressent automatiquement dans les quartiers dessinés. Montrer l’évolution par étapes architecturales, depuis les maisons et jardins jusqu’aux petits immeubles, îlots denses et tours. Les plafonds bas, moyen et libre sont lisibles sur le calque. Respecter les bâtiments verrouillés. Procéder par échafaudages, apparition des volumes et retrait du chantier. Pas de changement du métier des habitants dû à la hauteur ou au prestige.

Utiliser plusieurs silhouettes déterministes par famille. Préserver la cohérence d’une rue par matériaux et hauteur de corniche. Distinguer les quatre professions par le contexte et les équipements du quartier, sans caricaturer le niveau de richesse. Une résidence ouvrière peut être prestigieuse. Interdire la superposition de deux modèles lors d’une fusion de parcelles. Les tours qui occultent une sélection passent temporairement en transparence avec leur empreinte encore lisible.

Les zones commerciales se peuplent selon la simulation. Une boutique commence avec vitrine et auvent, puis s’agrandit avec plusieurs travées et éventuellement des étages. Les bureaux et grands commerces apparaissent lorsque leurs conditions sont réellement remplies. Les étals, caisses et vitrines signalent ce qui se vend. Une cessation d’activité laisse le bâtiment en place selon la règle du GDD. Aucun système autonome d’hôtels, de tourisme ou de gestion manuelle des bus.

### 5.4 Douze filières civiles à illustrer

Pour chaque filière, vérifier la ressource, le modèle producteur, le détail animé, la miniature, la boutique ou le lieu qui la consomme et le chargement. Réutiliser les bâtiments existants si la fonction correspond. Une déclinaison doit avoir une silhouette ou un équipement distinctif visible.

| Filière | Producteur et signe d’activité | Résultat dans la ville |
|---|---|---|
| Pain | Moulin, trémie et boulangerie, chariots de farine | Paniers à l’étal du matin |
| Fromage | Ferme, citernes, fromagerie et claies | Meules dans la halle |
| Jus de fruits | Verger, caisses et pressoir | Kiosques dans les parcs |
| Fleurs | Rangées de pépinière et atelier | Balcons et places fleuries |
| Livres | Rouleaux de papier et imprimerie | Librairie, bibliothèque et salon du livre |
| Vêtements de qualité | Métier à tisser et rouleaux de tissu | Vitrines et costumes de spectacle |
| Mobilier | Planches et atelier d’ébénisterie | Façades restaurées et terrasses |
| Décoration | Verrerie et atelier d’art | Vitrines, luminaires et sculptures |
| Hygiène | Cultures aromatiques et laboratoire | Bains et établissements de santé |
| Vélos | Cadres en assemblage et atelier | Arceaux utilisés et cyclistes |
| Électroménager | Atelier de montage et caisses | Enseignes et équipements domestiques |
| Informatique | Ligne de composants et postes de test | Médiathèque, bureaux et centre de mission |

Éviter douze nouvelles icônes permanentes au-dessus des bâtiments. Les indices discrets d’activité suffisent en situation saine. Lors d’une pénurie, distinguer une machine ralentie d’une machine arrêtée. Un clic explique la cause. Les embellissements acquis ne disparaissent pas à la première rupture.

### 5.5 Quartiers mémorables

Réaliser la promenade du hall avec une identité choisie par le joueur, atelier, promenade plantée ou allée des savoirs. Les aménagements suivent le chemin désigné. Les habitants empruntent les rues, traversent aux passages et se réunissent sur les places actives. Faire réapparaître les souvenirs des personnages selon leurs vrais jalons, notamment la maquette de Léa, la signature d’Hugo et l’équipe de Nadia. Montrer le nom des quartiers à un zoom utile. Prévoir un mode contemplation sans marqueurs ordinaires et un retour immédiat à la gestion.

## 6. ITER, le premier grand spectacle

Réutiliser la construction existante et son modèle. À chaque phase, conserver les volumes déjà posés et introduire un élément visuellement distinct. Montrer les livraisons à l’entrée du hall et les composants sur les aires d’attente. Utiliser une vue en coupe temporaire pour les composants ensuite dissimulés. Les raccords doivent être lisibles et stables après rechargement.

| Étape du jeu | Repère visuel et mise en scène |
|---|---|
| Préparation | Zone réservée, terrain dégagé, base de chantier, vestiaires et grue selon les cinq préparatifs réels. |
| 1. Terrain | Plateforme stabilisée, limites et premiers engins. |
| 2. Excavation | Fosse et rampes. Garder les accès placés par le joueur. |
| 3. Fondations | Radier et appuis avec coffrages qui disparaissent au fur et à mesure. |
| 4. Structure | Charpente qui monte travée par travée. |
| 5. Hall | Ponts roulants et portes. Une ouverture de toit à la sélection révèle l’intérieur. |
| 6. Cryostat | Secteurs métalliques assemblés progressivement selon les 54 parois livrées. Rendre visibles les arrivées d’Inde. |
| 7. Premier module | Premier ensemble composé d’un secteur, deux bobines et 48 écrans. Animation de levage unique. |
| 8. Anneau | Huit ensembles supplémentaires, chacun pour un secteur, deux bobines et 49 écrans. Refermer le neuvième emplacement total à la fin. |
| 9. Solénoïde | Modules centraux alignés et descendus au cœur de l’anneau. |
| 10. Équipements | Introduire les composants internes, les cassettes et les raccordements. |
| 11. Fermeture | Enveloppe refermée, ponts roulants dégagés et finition du bâtiment. |
| 12. Premier plasma | Préparation lumineuse, contrôle, compte à rebours et plasma torique dans la coupe. Revenir au site réel. |

Si les phases arrivent en bloc après une absence, reconstruire directement leur état atteint. Autoriser une rétrospective courte, sans imposer de revoir tous les levages. Aucun effet ne double une livraison.

Pendant les essais, montrer la charge des batteries, la demande du réseau et les changements entre expériences. Pour le démontage, retirer réellement les sous-ensembles dans l’ordre des six phases, animer les robots et convois, puis matérialiser le contrôle du sol et le retour de la végétation. Garder une trace dans le musée et un cadrage comparable du terrain initial, du tokamak et de sa reconversion. Utiliser le site choisi dans les anciennes et nouvelles parties.

## 7. Le monde, les partenaires et les transports

Sur la carte mondiale, hiérarchiser les flux actifs et filtrer par produit, destination et incidence sur le prochain chantier. Regrouper les nombreux trajets à faible zoom. Montrer la direction par mouvement et flèches fixes. Un simple toucher affiche véhicule, chargement, capacité disponible, heure prévue, destination, retour et motif d’attente. En mode calme, le trajet reste lisible par sa position et ses flèches.

Un véhicule lié à un manifeste est sélectionnable, repérable et correspond exactement au voyage en cours. Les véhicules de décor ne se font pas passer pour une livraison réelle. Quand une cargaison quitte le port, elle apparaît sur le tronçon suivant de la carte mondiale, sans seconde marchandise. Afficher des wagons chargés et vides, camions à quai, navires avec sillage et avions sur leur segment. Distinguer « prêt », « en chargement », « en route », « à quai », « bloqué » et « retour ». Une trajectoire doit reprendre correctement après pause et sauvegarde. Aucun crédit de stock ne dépend d’une position graphique.

**Les sept sites étrangers.** Créer un socle industriel modulaire avec variantes originales et évolutions visibles aux investissements. Chaque vue met en évidence le composant produit, les réserves et la véritable contrainte. Les sept centrales progressent selon leurs cinq étapes réelles et sont pilotées à distance.

- Inde : grandes cuves et éléments de cryostat, bassin, quais, réserves adaptées aux saisons.
- Russie : câblerie, couronnes de conducteurs, réseau de chauffage et saison froide.
- Japon : atelier de grandes bobines, bras robotisés et renforts structurels acquis.
- Corée : deux halls identifiables pour les secteurs et les écrans, indicateur de stabilité électrique.
- États-Unis : hall vertical des modules centraux et banc d’essai, extension correspondant au contrat retenu.
- Chine : rangées de convertisseurs et hall d’alimentations, équipes de nuit quand elles sont engagées.
- Europe : atelier de cassettes, circuit de réemploi et contributions des quatre villes.

Différencier les territoires par leurs procédés industriels et leurs paysages. Préserver le rôle des maires et les vues des anciennes sauvegardes. Une visite ne modifie pas le directeur, la cadence ou les contrats.

## 8. Centre spatial et premier lancement

### 8.1 Une zone extérieure à part entière

Composer le centre autour d’un axe visuel lisible entre le terminal, le hall haut, le chemin du transporteur et le pas de tir. Montrer l’évolution du terrain nu vers un ensemble de routes de service, voies ferrées, installations énergétiques, entrepôts, portiques, salle de contrôle, tour et plateforme de lancement. Laisser de l’espace vide autour de la fusée afin de donner l’échelle. Ajouter véhicules de service et petites silhouettes pour le zoom proche. La vue doit conserver son intérêt avant le premier vol et après le décollage.

Dans la ville, le nouveau centre de mission ou le hall réaffecté indique l’état du chantier distant. Toucher un convoi permet de suivre le même chargement jusqu’au site. L’arrivée se traduit par une action visible, par exemple un déchargement, une nouvelle section dans le hall ou un lot installé sur son support.

### 8.2 Fusée originale en dix étapes

Une silhouette reconnaissable propre au jeu, avec marquage du programme, numéro de mission et accent ambre. Créer des objets 3D séparés, chacun avec son pivot et ses points d’accrochage. Le lanceur, la tour, la passerelle, le chariot, les portiques et les supports ont des volumes distincts. Aucune reproduction exacte d’un véhicule de marque.

1. Mise en place de la structure porteuse et du berceau.
2. Présentation du premier étage, levage puis verrouillage.
3. Assemblage des étages supérieurs et raccords de coques.
4. Intégration de l’électronique avec animation d’inspection.
5. Ajout du module de transport.
6. Mise en place de la charge utile et fermeture de la coiffe.
7. Vérifications, feux de contrôle et préparation de la plateforme.
8. Ouverture du hall et transfert à vitesse lente sur le transporteur.
9. Attente du joueur, vue d’ensemble, rétraction des passerelles et décompte.
10. Décollage et transition vers la première destination orbitale.

### 8.3 Découpage de la première séquence

Durée initiale indicative de 35 secondes, ajustable après test. Varier les plans pour expliquer la trajectoire, sans secousse forcée. Prévoir « Passer » immédiatement, la version calme et la relecture depuis le musée. Le déclenchement de la mission est volontaire.

| Temps indicatif | Plan et action |
|---|---|
| 0 à 4 s | Plan large au ras du terminal, travelling vers le lanceur. La hauteur du hall et les véhicules donnent l’échelle. |
| 4 à 9 s | Plan sur la tour. Éclairage de service, retrait visible des bras, décompte lisible sur l’interface. |
| 9 à 13 s | Base du lanceur. Éclairage réfléchi du panache et fumée qui se déploie au sol. Ne pas saturer tout l’écran de blanc. |
| 13 à 19 s | Plan latéral. La fusée quitte progressivement la tour et accélère. La caméra suit avec un retard amorti. |
| 19 à 24 s | Plan de poursuite depuis le côté. Traversée de couches nuageuses en volume, terrains qui s’éloignent. |
| 24 à 29 s | L’horizon se courbe, le ciel s’assombrit, l’atmosphère forme un liseré et la trajectoire quitte la verticale. |
| 29 à 33 s | Raccord vers la scène orbitale. La charge utile se sépare, reste sur une trajectoire cohérente et déploie ses panneaux. |
| 33 à 35 s | La caméra s’immobilise en vue contrôlable. Le HUD revient avec « Inspecter le satellite » et « Observer la Lune ». |

Utiliser une trajectoire 3D et des rotations continues. Réduire les effets atmosphériques avec l’altitude. Pas de fumée terrestre ni de vent dans le vide. Le changement d’échelle doit rester invisible au raccord. En cas d’arrivée tardive des ressources graphiques, garder le dernier plan stable et un retour possible. Une mission interrompue puis reprise ne duplique pas la charge utile. Passer, terminer, rejouer ou désactiver la scène produit le même progrès unique.

## 9. L’orbite, la Lune et Mars

### 9.1 Orbite terrestre jouable

**Critère décisif.** Après avoir quitté Cadarache, le joueur peut revenir en orbite sans relancer de fusée. Il peut tourner autour d’un satellite, dézoomer jusqu’à voir la Terre, suivre un cargo, sélectionner la station et passer à la Lune. Ne livre pas uniquement une vidéo, un fond étoilé, un menu ou une vignette.

- Terre sphérique en volume avec continents reconnaissables, relief visuel limité, océans, couche nuageuse distincte et liseré atmosphérique plus sensible au bord du globe. La séparation jour-nuit découle de la direction solaire. Réserver les points lumineux urbains au côté nocturne. Éviter les coutures et les halos de même intensité sur toute la sphère.
- Fond étoilé sobre, Soleil directionnel et Lune lointaine dans la bonne direction visuelle. Réduire l’intensité des étoiles lorsque la Terre occupe la majeure partie de l’image. Empêcher de voir les satellites à travers le globe. Les indicateurs hors champ restent discrets.
- Deux modes de caméra, globe et inspection rapprochée. Les objets minuscules sont identifiables par une balise sélectionnable. Quand la cible est proche, remplacer la balise par la géométrie détaillée. Aucun saut d’orientation lors du changement de cible.
- Montrer le trajet d’une mission active sur demande. Les distances et durées peuvent être comprimées pour la lisibilité. Une orbite dessinée est une aide de navigation liée à un objet réel. Éviter des dizaines de cercles permanents.
- Construire le chantier orbital en modules visibles. Noyau, poutres, quais, panneaux, bras, anneaux d’habitation et aires d’assemblage. Animer l’approche d’un cargo, son alignement, sa fixation, le transfert et le départ. Utiliser une inertie cohérente. Les modules installés restent visibles quand la zone est revisitée.

### 9.2 Lune

Quatre sites doivent être identifiables avant de lire leur nom. Plateau lumineux à ombres longues, bassin glacé avec reflets froids dans les dépressions, plaine minérale propice aux extensions, cratère protégé aux parois découpées. Mettre la Terre dans le ciel lorsqu’elle est visible depuis le cadrage choisi. Garder un ciel noir sans brume terrestre. Sol en plusieurs échelles de gris, cratères et rochers distribués selon la graine.

Montrer les opérations successives. Reconnaissance, relais, arrivée des robots, préparation du sol, premiers habitats, énergie, réserves, serres éclairées, recyclage, atelier et installation des équipes. Des traces localisées rendent les trajets lisibles. Les particules de sol retombent en arcs courts, sans nuage porté par le vent. Les astronautes équipés avancent avec des mouvements amortis et des appuis crédibles. Les véhicules restent alignés au relief.

Chaque site permet de sélectionner un module, de connaître son rôle et d’observer son effet sur les prochains vols. Une serre productive fait apparaître des cultures et libère effectivement du fret lorsque le moteur confirme l’autonomie. La base grandit par modules. Ne pas ajouter la gestion de rues d’une deuxième ville.

### 9.3 Mars et destinations lointaines

Mars possède un sol ocre stratifié, des falaises érodées, des ombres colorées, une atmosphère poussiéreuse et des horizons progressifs. Créer une scène distincte de la Lune. Les premières balises et sondes laissent place aux habitats, serres et pôles automatisés. Les opérations de poussière respectent les options météo et mouvements réduits.

Pour la ville orbitale, montrer l’habitat, les quais civils et les grands chantiers. Pour l’observatoire, animer la mise en place et l’orientation des instruments. Pour la centrale orbitale, matérialiser les collecteurs et la station de réception sur Terre. La centrale est l’ouvrage commun aux programmes spatial et énergétique, avec un seul état et une seule inauguration. Pour l’ascenseur spatial à très long terme, relier visuellement le terminal régional, le trajet ascendant et la station. Les trois cadrages partagent le même chargement.

## 10. Les trois autres programmes

### Océan et grandes profondeurs

Le chantier naval teste les dimensions de chaque section dans une cale. Montrer les portiques, l’ouverture du bassin, la mise à flot et le remorquage. Sur la mer, les plateformes s’assemblent autour d’une structure identifiable. Leurs grandes masses restent stables. Les petites embarcations suivent une houle plus marquée. L’écume et les sillages suivent la vitesse.

Distinguer logements, cultures, réserve, énergie, industrie et port par les superstructures. Quand une plateforme change d’usage, montrer ce qui est remplacé et garder le contour de la structure flottante. Prévoir vues au lever du jour et de nuit, avec reflets limités à la qualité appropriée.

La descente sous la surface est une transition volontaire. À faible profondeur, lumière filtrée, particules fines, caustiques sobres. Plus bas, lumière raréfiée, relief du fond, projecteurs des robots, câbles et habitats éclairés. Les stations restent sélectionnables même en basse qualité. Prévoir une commande « Remonter » et un geste pour suivre un véhicule jusqu’à son quai.

### Désert et ceinture verte

Le joueur doit pouvoir reconnaître le même paysage à chaque époque. Fixer un cadrage de comparaison. Afficher le complexe côtier, le chantier linéaire de l’aqueduc, les ouvrages de franchissement, les bassins, les terres irriguées puis les pôles de peuplement. Faire progresser l’eau et la végétation par secteurs desservis selon le débit réel. Les champs suivent le réseau, les arbres arrivent plus tard, les villages grandissent près des accès. Conserver les parties du désert hors desserte et les formations rocheuses. Ne pas appliquer un filtre vert uniforme au terrain.

Prévoir une comparaison « Avant / Aujourd’hui » avec même angle, même zoom et éclairage comparable. Reconstruire l’état de départ à partir de la graine et de la version de carte si possible. Cette comparaison ne doit jamais modifier la sauvegarde active.

### Fusion mondiale

Distinguer chantier, essais, raccordement et exploitation de chaque centrale. Une centrale terminée modifie le réseau mondial. Afficher les tronçons actifs, leur capacité et le sens des échanges. Les maillons non raccordés restent reconnaissables sans clignotements permanents. Une même puissance engagée ne peut pas éclairer deux projets incompatibles. Le passage à trois centrales puis à l’anneau mondial mérite deux cadrages distincts. Après la cérémonie, le réseau reste consultable et sélectionnable.

## 11. Interface graphique et confort d’utilisation

- Sur téléphone portrait, garder la ville au centre, le statut en haut et les commandes principales accessibles au pouce. Les fiches se replient. Décaler le cadrage d’une cible selon l’espace réellement visible. Un bâtiment sélectionné ne doit pas disparaître derrière sa fiche.
- En paysage et sur ordinateur, ouvrir les panneaux latéraux sans recouvrir l’objet. Tester les ouvertures simultanées, le clavier, la touche retour, Échap, le pincement, les zones sûres et la rotation pendant une transition.
- Construire une bibliothèque d’icônes vectorielles homogènes. Associer pictogramme, nom localisé et valeur utile. Miniatures issues du vrai modèle si possible. Séparer contenu et texte. Pas de français gravé dans un modèle utilisé en anglais.
- Hiérarchiser les événements. Les alertes urgentes restent visibles. Grouper les problèmes identiques à distance. Les détails apparaissent à la sélection. Éviter les étiquettes qui se chevauchent. Conserver les raccourcis vers la correction exacte.
- Donner aux calques une légende et un bouton de retour évident. Priorité à la pollution, aux ressources, aux accès, à la portée des entrepôts, aux besoins, au commerce et au suivi d’un envoi. Un dépôt sélectionné montre les vrais temps ou distances routières et les ateliers concernés.
- Montrer l’avancement d’un mégaprojet par son apparence et son prochain résultat visible. L’interface de plusieurs projets conserve les commandes prioritaire, normal et suspendu. Un projet suspendu garde sa silhouette et ses ouvrages.
- Prévoir des cibles tactiles d’environ 44 pixels CSS, contraste du texte courant visant 4,5:1, focus visible, navigation clavier et libellés accessibles. Doubler les codes couleur de formes. Éviter flashs, secousses, rotations forcées et arrière-plans très mobiles sous les textes. Respecter les réglages du jeu, le mode animations réduites, les scènes désactivées et la préférence système.
- Prévoir le cas où l’interface est masquée pour admirer la ville ou faire une capture. Toujours permettre de revenir par un geste simple, y compris au milieu d’un suivi de convoi.

## 12. Performance et ressources

Prendre des mesures avant de décider des budgets. Cibles initiales de 30 images/seconde stables sur mobile de référence en qualité fluide et 60 sur ordinateur adapté. Publier la machine, le navigateur, la définition et les conditions réelles de chaque mesure. Une émulation de taille d’écran ne mesure pas un vrai téléphone.

| Réglage | Réalisation attendue |
|---|---|
| Fluide | Silhouettes, progression, sélection et convois réels conservés. Résolution interne limitée, eau simplifiée, ombres de contact, particules et foule réduites. |
| Belle | Détails rapprochés, ombres ciblées, meilleure eau, éclairage atmosphérique, animations secondaires et effets plus riches dans les limites mesurées. |
| Auto | Ajustements graduels avec délai entre changements pour éviter les oscillations. Conserver le choix manuel et le plafonnement volontaire à 30 images/seconde. |

- Réutiliser les géométries, matériaux et textures. Grouper par secteur ou famille. Instancier les objets répétés. Réduire les détails selon la taille à l’écran avec des seuils distincts d’entrée et de sortie. Garder la silhouette et le point d’ancrage à chaque niveau de détail.
- Éviter une reconstruction complète à chaque pas économique, une texture par entité ou une allocation par particule et par image. Limiter les zones animées à ce qui est visible. Réutiliser des groupes d’effets pour les panaches et les sillages.
- Conserver les ressources partagées tant qu’elles servent. Libérer les ressources propres à une vue lors de son retrait, y compris événements, animations, sélections, cibles de rendu et tâches asynchrones. Tester restauration du contexte WebGL et retour depuis l’arrière-plan.
- Séparer l’heure simulée, les animations décoratives et le temps cinématique. En pause, la caméra reste contrôlable et aucune cargaison n’avance. À ×3, la navigation et les transitions d’interface gardent une durée confortable. L’inactivité d’un onglet ne provoque pas de saut de caméra au retour.
- Créer les ressources originales dans le projet ou utiliser les ressources fournies et autorisées. Conserver les licences et signaler les nouvelles dépendances. Aucun CDN indispensable. Mettre à jour le manifeste de ressources locales et la stratégie de version de sw.js. Vérifier que les vues débloquées restent utilisables hors connexion après l’installation prévue.
- Ne pas remplacer un environnement entier par une image fixe. Une illustration peut servir de vignette de chargement. Les structures, mouvements et changements de perspective restent en 3D. Ne pas ajouter de musique à cette mission graphique.

## 13. Plan d’exécution

Commence par une tranche jouable et vérifiable. Réutilise les règles du GDD. Si une phase avancée n’est pas encore accessible, crée un état de test déterministe séparé des sauvegardes de campagne, puis branche la vue sur le vrai moteur quand le jalon existe. Identifie clairement les démonstrations. Une scène accessible uniquement par triche n’est pas une intégration terminée.

1. Audit et captures initiales. Vérifier les profils de qualité et le contrat de données entre simulation et rendu.
2. Implémenter la navigation de lieux, les transitions réversibles, la mémoire des caméras et le retour à Cadarache.
3. Priorité visuelle demandée par l’auteur. Construire le parcours centre spatial → lancement → orbite interactive → premier module lunaire → retour à la même rue. Le faire fonctionner en qualité fluide avant d’étendre le catalogue.
4. Finaliser Cadarache, le terrain, les voies, les architectures, l’économie civile, les calques et les mouvements.
5. Intégrer le chantier ITER complet, le plasma, la reconversion, les contrats et le fret mondial.
6. Achever l’orbite, les quatre sites lunaires, l’autonomie, Mars et les ouvrages orbitaux. Construire ensuite l’océan, les profondeurs, les déserts et l’interconnexion énergétique.
7. Terminer l’interface FR/EN, le musée, le mode contemplation, les transitions hors ligne, l’optimisation et la vérification des anciennes parties.

Les lots de cette mission graphique complètent les lots A à H du GDD. Avancer sur les aspects visuels indépendants quand la simulation d’un autre lot manque. N’écraser ni les nouvelles modifications du dépôt ni le suivi déjà renseigné.

## 14. Recette obligatoire

Crée ou actualise SUIVI-GRAPHISMES.md et conserve SUIVI.md. Pour chaque ligne, indiquer état, fichiers, moyen de reproduction, résultat, preuve et reste à faire. Séparer « codé », « testé automatiquement », « vérifié visuellement » et « mesuré sur appareil ». Ne coche aucune validation sur la seule présence de code.

| ID | Critère observable |
|---|---|
| V01 | Catalogue des modèles, variations, icônes et miniatures. Liste vérifiée des entrées sans représentation. |
| V02 | Les quatre régions ont des silhouettes distinctes et un relief sélectionnable. Vérifier les ponts, pentes et tunnels. |
| V03 | Améliorer une rue occupée des deux côtés sans rechargement. Comparer les mêmes coordonnées et la conservation des rails et entrées après réouverture. |
| V04 | Observer un quartier bas et une tour, une zone commerciale active et les douze filières sans changement de profession. |
| V05 | Vérifier planification, calques, contemplation et lisibilité des marqueurs dans une grande ville. |
| V06 | Revoir les douze étapes d’ITER, dont un site excentré, le premier module et les huit sections supplémentaires. |
| V07 | Vérifier essais, démontage, parc et musée avec cadrage comparable à la ville initiale. |
| V08 | Suivre une cargaison de l’usine au site distant, recharger en transit, vérifier arrivée et retour sans duplication. |
| V09 | Visiter les sept partenaires et contrôler les cinq phases des centrales avec leurs particularités. |
| V10 | Inspecter le centre spatial avant travaux, à mi-parcours et en service. Les dix états du lanceur sont représentés. |
| V11 | Lancer, passer, désactiver et revoir le premier décollage. Même résultat économique, aucune récompense supplémentaire. |
| V12 | Après le film, reprendre la caméra en orbite, inspecter un satellite, suivre un cargo, quitter puis revenir et retrouver la station. |
| V13 | Vérifier les quatre paysages lunaires, l’arrivée des robots, la première équipe et la base autonome. |
| V14 | Observer un amarrage, la ville orbitale, Mars, les instruments, l’installation énergétique commune et le terminal de l’ascenseur. |
| V15 | Vérifier la cale, le remorquage, les différentes plateformes, la ville flottante et la plongée. |
| V16 | Comparer le désert avant et après irrigation. Un secteur non desservi reste sec. |
| V17 | Examiner le réseau mondial, le premier raccordement, les cérémonies et les flux de puissance après reprise. |
| V18 | Alterner vingt fois entre Cadarache, l’orbite et la Lune. Relever les compteurs WebGL, erreurs, écouteurs et mémoire après stabilisation. |
| V19 | Vérifier pause, ×1, ×3, absence, anciennes sauvegardes, perte de contexte, rotation écran et fonctionnement hors ligne. |
| V20 | Vérifier FR/EN, paramètres réduits, sans scènes, nuit claire, commandes tactiles, souris et clavier. |

### Preuves à livrer

- Captures réelles avant et après à graine et caméra comparables. Vues minimales recommandées en 390 × 844, 844 × 390 et 1440 × 900. Tester aussi un petit écran de 360 pixels de large. Inspecter visuellement les images avant de conclure.
- Une planche montrant au moins la grande ville de jour et de nuit, l’avenue, le hall d’ITER, le centre spatial, le décollage, la Terre en orbite avec satellite sélectionné, la base lunaire, Mars, la cité flottante, les profondeurs et le désert transformé. Mentionner toute vue indisponible.
- Si l’environnement le permet, enregistrer une courte démonstration silencieuse du parcours Cadarache → centre spatial → orbite → Lune → Cadarache. Sinon produire une série de captures ordonnées et le scénario manuel exact.
- Mesures comparées de temps d’image médian et au 95e centile, appels de dessin, triangles, géométries, textures, temps de transition et poids des ressources. Préciser si l’appareil réel reste à tester.
- Résultat des tests existants et ajoutés. Le dépôt de référence a un échec connu sur tests/cloud.test.mjs lié au fichier server/sauvegarde.js absent. Vérifier si cela s’applique encore. Ne pas supprimer de test pour masquer un problème.
- Résumé des changements, procédure de lancement, limites, prochaines étapes et preuves associées aux contrôles. En cas d’interruption, conserver un point de reprise exact.

**Dernière vérification à effectuer toi-même.** Depuis une sauvegarde ayant réussi son premier lancement, ouvrir l’orbite sans rejouer le film, tourner autour d’un satellite, sélectionner une mission, observer la Terre en arrière-plan, rejoindre la Lune puis revenir à la ville. Si une seule de ces actions manque, le parcours spatial reste incomplet.
