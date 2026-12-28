# Guardians of the Core

**GDD 1.0 • Révision 3 • Spécification pour Claude Code**  
28 décembre 2026 • Base de migration 0.8.8 • Jeu solo, français et anglais, tactile et ordinateur

> **Mandat.** Faire évoluer le jeu fourni en conservant ses systèmes, son identité graphique, ses parties et son fonctionnement hors connexion. Cette révision rassemble les décisions validées. Elle remplace les propositions antérieures. Le code livré avec ce dossier est la base de départ. Le contenu cible décrit ici reste à développer et à tester.

## 0. Mode d’emploi et priorité des règles

Lire ce document entier, puis le code et les tests concernés. Les sections 1 à 10 fixent le jeu cible. Les sections suivantes précisent les transitions, la réalisation et les contrôles. Les exigences numérotées en fin de document sont à suivre une par une. La révision 3 prime en cas de divergence avec une ancienne note. Pour les règles non modifiées, conserver le comportement de la version fournie. Documenter les incompatibilités rencontrées et leurs résolutions.

**Périmètre ferme.** Une seule ville directement aménagée, toutes les voies sur une case, implantation d’ITER choisie, quatre métiers, quartiers commerciaux automatiques, douze filières civiles, fret réel, sept contrats de centrales et quatre programmes de mégaprojets. Le premier programme va jusqu’aux destinations après la Lune. Les lots sont des étapes de réalisation du périmètre complet.

**Paramètres à tester.** Tous les nouveaux coûts, cadences, seuils et délais indicatifs sont des réglages de départ centralisés. Les exemples chiffrés servent de cas de test. Conserver les quantités d’ITER existantes au premier passage. Justifier ensuite toute modification d’équilibrage avec des mesures. L’emprise des avenues, les décisions de contrôle du joueur et la préservation des parties sont impératives.

**Règles transversales.** Conserver pause constructible, ×1, ×3, simulation déterministe, absence protégée de huit heures, trois modes, bac à sable, épreuves, langues, sauvegardes locales avec export et import, gratuité, cloche et raccourcis directs. Ne pas interrompre la carte pour ouvrir un menu automatiquement. Une nouveauté guidée à la fois. Montrer les effets et le coût complet avant validation. Les familles et commerces occupent les zones que le joueur a dessinées. Aucune route ajoutée automatiquement par les outils de planification.

## 1. La promesse

Le joueur construit une métropole scientifique en Provence. Il décide où placer ITER, quelles vallées préserver, comment faire vivre ses quartiers et quels projets internationaux soutenir. Lorsque le tokamak disparaît, ses infrastructures, ses habitants et ses partenaires permettent de choisir la prochaine grande ambition de la région.

**Test de conception.** Si l’on masque la barre de progression d’ITER pendant vingt minutes, une personne qui aime construire doit encore pouvoir choisir entre plusieurs projets qui changent durablement sa ville.

### Arbitrages

| Sujet | Proposition retenue pour le prototype |
|---|---|
| Pays | Une région directement constructible. Sept partenaires industriels avec des sites visibles et des capacités propres. Les sept centrales se pilotent par contrat depuis Cadarache. |
| Population | Quatre professions. Le joueur dessine les quartiers et décide des changements de catégorie. Les maisons apparaissent automatiquement. |
| Stocks | Un stock commun à Cadarache, avec une influence légère de la distance routière aux entrepôts. Une réserve industrielle distincte chez chaque partenaire. |
| Carte | Planification complète dès le début, relief, plusieurs ponts, routes en pente, tunnels, implantation libre d’ITER sur terrain valide. |
| Ressources | Gisements inépuisables. Les bois exploités se régénèrent. Aucun blocage définitif. |
| Fin de partie | Premier plasma, essais, démontage, reconversion et grands projets au choix. Les fins existantes restent des célébrations. La ville continue. |

## 2. Une carte à aménager pour plusieurs générations

**Avant la première rue.** Le joueur voit la région entière. Trois emplacements conseillés montrent une prévisualisation du tokamak terminé, les voies d’accès et le terrain qui sera libéré après le démontage. Il peut aussi déplacer le gabarit sur toute autre surface valide. Les critères sont une plateforme plane de 6 × 6, le dégagement de chantier, un accès routier possible et la conservation d’au moins un emplacement exploitable pour chaque ressource indispensable. Aucun critère caché.

**Le choix change la partie.** Au centre, la ville s’organise autour du hall et récupère plus tard un grand terrain urbain. En périphérie industrielle, on garde le centre pour les logements, mais il faut desservir le site. Près d’une rive, le futur parc profiterait de l’eau, tandis que le chantier occuperait une partie du front de rivière. Le plan est déplaçable gratuitement jusqu’au premier terrassement. Confirmer l’emplacement une fois juste avant ces travaux.

**Relief.** Construire par plateaux reliés par des pentes praticables. Montrer les passages disponibles, le coût des ouvrages et le profil d’une route avant validation. Un pont court peut libérer une plaine. Un tunnel peut donner accès à un bassin minier. Conserver un franchissement initial gratuit et un trajet sans ouvrage avancé vers les premières ressources. Les terrains rares doivent être testés avec l’emprise réelle des mines et un accès possible.

**Forêts.** Une exploitation désigne des parcelles de coupe. Les arbres passent par les états mature, coupé, jeune puis mature. Le forestier replante automatiquement les parcelles exploitées. Une coupe intensive donne davantage de bois tout de suite et réduit la prochaine récolte. Une parcelle protégée reste hors coupe. Si la dernière exploitation ferme, les parcelles en régénération continuent de pousser. Conserver une solution de replantation gratuite et lente. Afficher la production soutenable et le prochain retour à maturité.

**Technique.** Dans la 0.8.8, SITE sert aussi au point d’ancrage du réseau routier, à la route du pont, aux zones interdites et à la scène 3D. Séparer le point d’entrée régional fixe du chantier choisi, enregistré dans chaque partie. Tester notamment un site dont la ligne et la colonne diffèrent. Sur les anciennes parties, conserver le site actuel, le relief d’origine et les accès. Le générateur des nouvelles cartes doit être versionné.

## 3. Faire évoluer les maisons sans changer leurs habitants

Chaque maison possède trois attributs indépendants. La profession détermine les compétences. La capacité détermine le nombre de logements. L’aspect reflète le quartier et les équipements obtenus. Un immeuble ouvrier peut devenir prestigieux et rester ouvrier. Il garde ses emplois, ses besoins essentiels, ses impôts de catégorie et sa capacité. Un changement de profession reste une action explicite du joueur.

**Exemple.** Un quartier de 80 ouvriers reçoit des façades rénovées grâce à l’ébénisterie, puis une place fleurie et un cinéma. Il reste à 80 habitants et 40 travailleurs potentiels si sa capacité est verrouillée. Une rupture de fleurs retire les étals saisonniers. Les façades acquises restent en place. Aucun déménagement lié au confort.

**Besoins.** Les besoins essentiels actuels continuent d’assurer l’installation. Les habitants expriment ensuite des souhaits par thème. Un quartier peut accueillir deux projets de confort en parallèle dans le premier prototype. Le joueur peut changer le projet suivi sans démolir ce qu’il a gagné. Aucun ménage ne réclame les douze produits à la fois.

### 3.1 La hauteur appartient au quartier, la construction aux habitants

Deux outils de zonage pour la ville ordinaire, résidentiel et commercial. Les usines, les entrepôts et les équipements publics restent placés directement. Dans un quartier résidentiel, choisir une des quatre professions. Dans les deux types de zone, un réglage facultatif limite la hauteur à « bas », « moyen » ou « libre ». Par défaut, la croissance est libre. L’option actuelle « Garder cette taille » prime sur la densification.

**Exemple de prototype.** Une maison passe de 10 à 20, 30 puis 40 places avec les règles existantes. Pour aller plus loin, quatre parcelles voisines compatibles arrivées à maturité peuvent former une résidence de 200 places, puis une tour de 240. Les quatre parcelles de 40 apportent déjà 160 places. Les deux opérations ajoutent donc 40 places chacune. Garder les 160 habitants d’origine et leur profession. Densifier seulement si la demande d’emplois, les services disponibles et le plafond choisi le permettent. Prévoir des emprises alternatives sur les rues où un carré de quatre parcelles est impossible.

Les habitants financent progressivement la construction privée. Le joueur voit le projet à venir et peut bloquer la hauteur. Si le chantier utilise des stocks municipaux, il exige un budget de matériaux explicitement autorisé et respecte les réserves. Une rupture d’approvisionnement suspend la transformation. Une tour achevée ne disparaît pas lors d’une baisse temporaire de bonheur.

### 3.2 Dessiner une rue commerçante

Le joueur peint une zone le long d’une voie. Le jeu sélectionne les commerces selon la demande locale non satisfaite, les biens accessibles et la main-d’œuvre. Si deux magasins se disputent la même clientèle, l’un peut rester petit ou changer d’activité après une période durable de faible demande. Une parcelle vide indique ce qui lui manque. Les marchés actuels conservent leur rôle essentiel de début de partie.

Distinguer fabrication et distribution. Une boulangerie de production alimente plusieurs points de vente. Une librairie vend les livres imprimés ailleurs. Un magasin de vélos équipe les habitants. Les produits sont débités une seule fois à la vente finale. Les marchandises vendues sur place ne peuvent pas aussi être exportées. Une enseigne qui grandit ouvre des postes réels mais ne génère pas d’argent sans clientèle. Les premiers commerces se limitent à l’activité nécessaire au quartier.

### 3.3 Trois gestes simples pour l’espace public

| Choix | Emprise proposée | Résultat |
|---|---|---|
| Rue | 1 case | Desserte ordinaire, urbanisation des deux côtés et passage du fret. |
| Avenue | 1 case | Arbres, éclairage, desserte automatique en bus si la fréquentation le justifie. Apparence de boulevard dans un secteur dense. |
| Rue piétonne | 1 case | Terrasses, bancs, plantations automatiques. Les livraisons commerciales passent par l’accès routier le plus proche. Aucun transit industriel. |

Un même geste trace les trois voies. Les croisements, angles et raccords se dessinent seuls. Pour transformer une rue en avenue, sélectionner son tracé existant et confirmer. La voie conserve strictement la même emprise. Les parcs et places restent des ensembles prêts à poser. Aucun arbre ou banc à installer individuellement. Les bus empruntent automatiquement les axes desservis. Aucun réglage d’horaires, de fréquences ou de véhicules urbains. Les lignes de fret internationales restent sous contrôle du joueur. Aucun système autonome de tourisme, de chambres ou de flux de visiteurs à gérer.

### 3.3.1 Transformer une rue en avenue sur place

**Invariant géométrique.** Une case de voie avant, une même case après. Conserver l’axe, les extrémités, la longueur, les altitudes, les raccordements et les coordonnées de toutes les entrées. Le changement est autorisé entre deux façades jointives et le long d’une limite de carte. Il ne demande ni bande libre, ni recul, ni déplacement, ni fusion de parcelles. Les maisons peuvent évoluer ultérieurement selon leur propre règle. La conversion elle-même ne déclenche aucun chantier immobilier.

**Geste.** Dans Voirie, choisir « Avenue ». Toucher une rue pour prévisualiser le tronçon entre les deux carrefours ou extrémités les plus proches. Faire glisser pour sélectionner une partie précise, y compris un virage. À une bifurcation, suivre la branche désignée par le geste. Sans direction explicite, sélectionner uniquement le carrefour. En boucle sans intersection, prendre la portion glissée ou demander la fin du tracé. Afficher coût, nombre de cases modifiées, compatibilité et accès préservés. Un seul bouton confirme. « Rue » rétrograde le tracé de la même façon. Permettre aussi de tracer une avenue neuve directement sur des cases libres.

**Aspect 3D original.** Réserver la même enveloppe horizontale de 1 × 1. Essayer une chaussée de rue occupant 52 % de sa largeur et une avenue occupant 78 %, avec lignes de séparation, bordures et éclairage plus urbains. Les marges restantes reçoivent le mobilier automatique. Sur les passages étroits, supprimer l’ornement qui dépasse. Conserver les rails, les barres de franchissement et la lisibilité des entrées. Raccorder les matériaux à l’intérieur des cases mixtes. Le boulevard est une variante visuelle de l’avenue. À fort recul, une différence de bande et de teinte doit rester visible.

**Fonction.** La rue assure les accès courants. L’avenue favorise les grands commerces, la desserte automatique en bus et la densification sur ses façades sans forcer une augmentation de hauteur. Ne pas multiplier les bonus si un immeuble touche plusieurs avenues. Une rue ordinaire continue de desservir toutes les constructions existantes. La rue piétonne reste une option de promenade et de commerce. Prévisualiser puis refuser une piétonnisation si elle supprime l’unique accès industriel, une voie ferrée incompatible ou l’accès du pont initial. Montrer les cases concernées. L’amélioration rue vers avenue garde toutes les fonctions routières du tronçon, y compris les ponts, tunnels, traversées, rampes, trams et arrêts existants. Un ouvrage protégé par le jeu reste indestructible.

**Coût et annulation.** Proposition de départ, 20 crédits par case réellement améliorée, rue simple gratuite, retour en rue gratuit sans revente. Repasser sur une avenue existante ne coûte rien. Un tracé de 12 cases dont 3 sont déjà en avenue coûte 180 crédits. En cas de fonds insuffisants, aucune conversion partielle. L’annulation immédiate rétablit les types et restitue exactement le débit effectué une fois. Les cases touchées plusieurs fois au cours d’un même geste ne sont comptées qu’une fois.

**Modèle conseillé.** Garder les clés de cases de `S.roads`. Stocker dans `roadKinds` seulement les exceptions `avenue` et `pedestrian`, indexées par clé numérique convertie en chaîne. Une clé présente dans les routes et absente du dictionnaire signifie rue. Une route supprimée perd son exception. Séparer conversion et démolition dans `commands.js`. Ne pas appeler la suppression puis la construction pour convertir. Valider le lot entier, mémoriser les anciennes valeurs, appliquer une transaction, invalider une seule fois les caches concernés, mettre à jour le rendu et les flux. Éviter les tables de distances et les maillages dans la sauvegarde.

### 3.4 Entrepôts et distance légère

Conserver un stock commun. Calculer le plus court chemin routier entre une entrée d’usine ou d’exploitation et un entrepôt actif, sans traverser une rue piétonne. Le dépôt de départ peut être assuré par la mairie. Pour le prototype, pleine efficacité jusqu’à 12 cases puis perte progressive de 1 point par deux cases supplémentaires, plafonnée à 10 % à 32 cases. Sans entrepôt accessible, appliquer le plafond et signaler la cause. Un bâtiment sans route garde la règle actuelle d’arrêt. Aucun malus sur les secours et besoins vitaux.

Appliquer le coefficient une seule fois à la cadence de l’atelier, en réduisant ses consommations proportionnellement. Aucun second malus sur les expéditions. Ne pas cumuler plusieurs bonus de proximité. À la pose, colorer les rues et indiquer les ateliers qui bénéficieraient du nouvel entrepôt. Un raccourci par pont peut donc avoir le même intérêt qu’un dépôt. Recalculer les distances quand le réseau ou les dépôts changent. Sur les anciennes villes, proposer une période de transition avec diagnostic avant activation.

## 4. Les douze filières civiles

Les paliers indiquent le nombre d’étapes ITER terminées avant la première proposition. Débloquer une possibilité ne provoque aucune demande obligatoire. Les nombres sont des quantités par lot de fabrication destinées à comparer les chaînes. La cadence, les charges et les prix de vente restent à équilibrer. Les emplois indiqués concernent le dernier atelier au niveau 1, hors production amont.

| Palier | Filière | Recette de départ proposée | Emplois | Destination et effet concret |
|---|---|---|---|---|
| 1 | Pain | Moulin, 4 blés → 4 farines. Boulangerie, 2 farines → 4 pains | 4 ouvriers | Marché du matin. Le pain améliore la variété et ne remplace pas les repas essentiels. |
| 2 | Fromage | Ferme laitière, 3 blés + eau → 3 laits. Fromagerie, 3 laits → 2 fromages | 4 ouvriers | Halle alimentaire et commande des villes voisines. |
| 2 | Jus de fruits | Verger, eau et sol fertile → fruits. Pressoir, 4 fruits → 3 jus | 3 ouvriers | Kiosques dans les parcs et approvisionnement des fêtes. |
| 3 | Décorations florales | Pépinière → fleurs. Fleuriste, 3 fleurs → 2 compositions | 3 ouvriers | Balcons, parvis et expositions. Une place déjà créée reste acquise. |
| 3 | Livres | Papeterie, 3 bois + eau → 4 papiers. Imprimerie, 2 papiers → 3 livres | 4 techniciens | Bibliothèque, écoles puis salon du livre. |
| 4 | Vêtements de qualité | Coton cultivé comme variante des fibres → tissu fin. Couture, 3 tissus fins → 2 tenues | 5 ouvriers | Boutiques de quartier et costumes de spectacle. |
| 4 | Mobilier de qualité | Menuiserie existante → mobilier. Ébénisterie, 2 mobiliers + 1 bois → 2 ensembles | 4 ouvriers | Rénovation d’immeubles, commerces et bibliothèques. |
| 5 | Objets décoratifs | Sable → verre. Atelier d’art, 3 verres + 1 cuivre → 2 objets | 3 techniciens | Vitrines, luminaires, musée et œuvres de place. |
| 5 | Produits d’hygiène | Culture de plantes aromatiques. Laboratoire, 3 plantes + eau → 3 produits | 3 techniciens | Bains publics, établissements de santé et services de quartier. |
| 6 | Vélos | Caoutchouc importé ou élastomère local issu du plastique végétal. 2 aciers + 1 caoutchouc ou équivalent → 2 vélos | 5 techniciens | Stations de vélos et pistes vers les lieux de travail. |
| 6 | Appareils ménagers | 2 cuivres + 1 électronique + 1 acier → 2 appareils | 5 techniciens | Équipement durable des logements, avec demande électrique annoncée. |
| 7 | Ordinateurs | 2 électroniques + 1 verre + 1 aluminium → 2 ordinateurs | 4 ingénieurs | Médiathèque, enseignement, bureaux et centre de calcul. |

**Trois rythmes de demande.** Le pain, le fromage, les jus et les produits d’hygiène sont consommés régulièrement par les lieux ouverts. Les fleurs, les livres et les tenues alimentent les saisons, les collections et les manifestations. Le mobilier, les objets, les vélos, les appareils et les ordinateurs équipent un lieu par lots. La croissance, les commandes étrangères et les nouveaux bâtiments renouvellent la demande de biens durables. Éviter l’usure artificielle pour faire tourner une usine.

**Exemple de réglage.** Pour une place de marché desservant 100 habitants, tester 2 pains par minute et 1 fromage ou 1 jus par minute. Si 300 habitants choisissent cette formule, le besoin est de 6 pains et 3 accompagnements par minute. À un lot de boulangerie par minute, une boulangerie fournit 4 pains. Le joueur peut améliorer, doubler, importer ou desservir un quartier plus petit. Rendre ce calcul visible avant la pose.

**Chômage.** Indiquer les postes réellement ouverts par métier et ceux que le prochain projet créera. Une équipe de jardinage, une salle de spectacle et une imprimerie emploient des habitants et coûtent des salaires. Les fermetures réduisent l’activité visible sans supprimer les aménagements. Vérifier sur la ville de 820 habitants si les emplois répondent aux qualifications disponibles avant de modifier les seuils de départ.

## 5. Les partenaires étrangers comme sites industriels

Le directeur pilote la production. Un représentant du partenaire négocie une spécialisation ou une contribution locale. Les maires voisins restent les interlocuteurs du commerce régional. Chaque site étranger montre un atelier évolutif, ses réserves, les marchandises en route, sa capacité maximale et le frein actuel. Aucune gestion de logements, d’impôts ou de rues dans sept cartes supplémentaires.

| Partenaire | Production ITER conservée | Décision proposée | Activité après ITER |
|---|---|---|---|
| Inde | Parois du cryostat | Agrandir la chaudronnerie ou faire fabriquer une part de l’acier sur place | Cuves de stockage, équipements hydrauliques |
| Russie | Supraconducteurs | Renforcer la câblerie ou répartir ses sorties entre Japon, États-Unis et Cadarache | Réseaux électriques et aimants |
| Corée | Secteurs et écrans | Répartir les équipes entre les deux lignes selon les retards | Composants électroniques et capteurs |
| Japon | Bobines | Mettre en place une livraison directe russe ou constituer un stock de sécurité | Robotique et trains rapides |
| États-Unis | Modules du solénoïde | Financer un banc de contrôle ou réserver une capacité de fabrication | Instrumentation scientifique |
| Chine | Alimentations | Fournir l’électronique ou financer un atelier local en contrepartie d’un coût régulier | Convertisseurs et stockage |
| Europe | Cassettes du divertor | Importer les outils ou ouvrir un atelier de réemploi | Recyclage et systèmes thermiques |

Les spécialisations décrivent le scénario du jeu. Les marchandises des grands projets peuvent être des lots réservés à leur chantier afin de ne pas encombrer les stocks ordinaires.

### Investir à l’endroit qui limite la cadence

Pour chaque usine, afficher séparément capacité installée, intrants utilisables, débit des transports aller et retour et demande restante. La production durable est limitée par le plus faible des débits pertinents, après conversion dans la même unité. Les stocks amortissent temporairement la pénurie. Comparer les dates de livraison estimées avant de payer.

Conserver les dix niveaux de directeur et leurs coûts comme base de test. Aux niveaux 3 et 6, proposer un choix industriel concret. Exemple pour l’Inde, un fournisseur local assure 25 % de l’acier contre un prix convenu par unité, ou un quai supplémentaire accepte un véhicule simultané. Afficher la dépense et le gain mesurés. Une option inutile pour la situation actuelle doit être signalée. Ne jamais exiger les deux.

### Le cryostat, exemple complet

Au niveau 1 sans bonus, cinq minutes demandent 20 acier et 5 pièces pour 1,4 paroi en moyenne. Conserver les fractions à l’usine et ne transporter que les pièces achevées. Au niveau 5, il faut 40 acier et 10 pièces pour 2,8 parois. Une liaison de 30 places toutes les cinq minutes suffit au premier régime. Au second, elle livre seulement 60 % des besoins si le chargement respecte les proportions. La ligne nationale tourne alors à environ 0,336 paroi par minute au lieu de 0,56 après épuisement des réserves.

En approvisionnant 25 % de l’acier localement, le chargement nécessaire passe de 50 à 40 unités. Cela ne suffit toujours pas avec 30 places. Une rotation supplémentaire, un véhicule plus grand ou une autre affectation reste nécessaire. Montrer ce résultat au joueur avant signature. Au retour, réserver de la place aux parois. Après la dernière, arrêter les envois dédiés et proposer une reconversion de la ligne.

## 6. Les marchandises voyagent réellement

**Créer une ligne.** Choisir départ, destination, produits, quantité par rotation, réserve minimale à l’origine et règle de retour. Un préréglage remplit les champs d’après le contrat. Le joueur valide une fois. Le directeur gère ensuite les départs, sans obligation de revenir au bon moment. Le transporteur public du comptoir ou du port permet de commencer avant la gare et l’aéroport.

**Voir ce qui voyage.** Un train visible dans la ville représente le trajet vers le terminal. Un navire ou un avion représente le tronçon international. La carte mondiale montre la même expédition au-delà de la zone visible. Toucher le véhicule donne la cargaison réelle, le destinataire et l’heure d’arrivée. La simulation fait foi même si les animations sont réduites. Les petits véhicules décoratifs restent distincts des convois sélectionnables.

**Inventaire.** Au chargement, débiter une seule fois les quantités disponibles au-dessus des réserves. Les conserver dans un manifeste de transit identifié. À l’arrivée, créditer une seule fois le destinataire. Si la destination est pleine, le reliquat reste à quai et bloque sa place jusqu’à déchargement. Une ligne suspendue termine son trajet en cours. Un produit alloué à une ligne ne peut pas être vendu dans le même pas de simulation.

**Compatibilité.** La version actuelle prélève déjà les intrants via partnersOf et les recettes locales, ou via les expéditions automatiques des territoires manuels. Désactiver l’ancien prélèvement pour chaque flux converti. Préserver les territoires existants sur les anciennes sauvegardes. Proposer une conversion facultative, avec aperçu de la cadence, du capital et des stocks repris. Conserver une copie antérieure. Ne retirer aucune ville déjà construite sans accord.

**Absence.** Continuer les rotations validées dans la limite de huit heures, sans nouvelle sanction. Les contrats à durée limitée ne démarrent pas seuls. À la reprise, rattacher chaque véhicule au trajet déjà enregistré. Afficher les marchandises livrées, les lignes saturées et un projet épinglé par le joueur.

## 7. Après ITER, ouvrir des programmes de plusieurs générations

**Direction retenue.** Les gares, hôpitaux et parcs redeviennent des équipements de ville. Un mégaprojet doit changer l’échelle de ce que le joueur peut entreprendre. Sa réalisation doit devenir un outil indispensable à la suite de son programme. Le centre spatial construit les lanceurs, les lanceurs installent la base, la base approvisionne à son tour les chantiers orbitaux.

**La carte régionale.** Chaque site distant possède une vue de chantier évolutive, des entrées logistiques, une production et une décision d’exploitation. À Cadarache, le joueur implante le bâtiment qui relie le projet à sa ville, par exemple un centre de mission, une gare de fret ou un institut océanographique. Les équipements existants compatibles peuvent être réutilisés. Aucun quartier étranger à administrer. La base lunaire elle-même évolue par modules visibles.

**Calendrier.** Dès les essais du plasma, choisir une étude et prévisualiser les sites régionaux. Pendant le démontage, réserver les équipes et les métaux récupérés. Après restitution du terrain, lancer les travaux lourds. Les sept centrales et les autres programmes peuvent avancer simultanément. Conserver la première fin au plasma et la seconde à trois partenaires raccordés. Le jeu reste ouvert après chaque célébration.

## 8. Programme principal • De Cadarache à la Lune

| Jalon | Ce que le joueur fait | Ce qu’il obtient et ce que cela rend possible |
|---|---|---|
| 1. Hériter d’ITER | Réaffecter le hall ou construire un centre de mission. Former les équipes et relier le site au fret. | La salle de contrôle affiche les futurs chantiers spatiaux. Le premier convoi peut partir. |
| 2. Bâtir un centre spatial | Sur le site extérieur, aménager le pas de tir, la halle d’intégration et le terminal. Choisir d’abord un quai lourd ou deux quais ordinaires. | La halle peut assembler un lanceur géant. Le terminal choisi définit la taille des convois entrants. |
| 3. Assembler la première fusée géante | Livrer les étages sous forme de lots industriels, les instruments, puis le satellite. Réserver du courant pour la répétition générale. | La fusée grandit dans la halle, rejoint le pas de tir puis décolle. Le satellite révèle les sites lunaires et leurs ressources. |
| 4. Préparer l’installation robotisée | Choisir le site lunaire et la cargaison prioritaire. Envoyer un relais et des robots de chantier. | Le panorama lunaire devient un site actif. Les robots préparent la plateforme du premier habitat. |
| 5. Installer la première base habitée | Livrer habitat, énergie, eau et provisions. Vérifier la desserte de secours. Déclencher volontairement le premier départ habité. | Une équipe s’installe. La base formule des commandes régulières et peut accueillir une nouvelle filière. |
| 6. Rendre la base autonome | Choisir l’ordre des serres, du recyclage, des ateliers et de la production d’énergie. | Chaque module supprime une partie du fret obligatoire. Réaffecter la place libérée à des instruments ou des machines. |
| 7. Fonder un chantier orbital | Réunir les structures de Cadarache et les matériaux produits sur la Lune. Construire une station d’assemblage en orbite. | Les modules volumineux peuvent être assemblés dans l’espace. La halle terrestre se spécialise dans les composants complexes. |
| 8. Choisir la prochaine destination | Utiliser le chantier orbital pour une expédition martienne, un observatoire géant ou une centrale énergétique orbitale. | Chaque destination devient le premier site d’un autre programme. Une première réussite donne droit à une rétrospective. |

### La première fusée doit se construire sous les yeux du joueur

Dans le hall extérieur, matérialiser dans l’ordre les structures, le premier étage, les étages supérieurs, l’électronique, le module de transport, la charge utile, les vérifications, le transfert vers le pas de tir, le compte à rebours et le décollage. Afficher les ressources et le travail en cours sans demander dix confirmations. Le premier lancement utilise une scène originale avec les modèles du jeu, compatible avec les modes animations réduites et scènes désactivées. Pouvoir revoir l’événement au musée. Le satellite doit rendre la sélection d’un site lunaire jouable même si la scène est passée.

### Le décollage doit changer la partie

Le premier lancement reste un moment choisi par le joueur. S’il quitte la partie quand le lanceur est prêt, la fusée l’attend et les autres activités continuent. Les vols de fret suivants peuvent être programmés et délégués. Les difficultés prennent la forme d’un report avec cause lisible et réutilisation des composants déjà livrés. Les quantités suivantes représentent des règles de jeu fictives, à équilibrer.

**Quatre implantations lunaires.** Le plateau lumineux dispose d’énergie et manque d’eau. Le bassin glacé dispose d’eau mais impose de développer le stockage électrique. La plaine minérale facilite les constructions mais éloigne les réserves hydriques. Le cratère protégé favorise les laboratoires et limite la place pour les extensions. Le choix reste réversible par une seconde implantation plus tard. Il change les commandes adressées à la ville dès les premières missions.

**Le dilemme du quatrième vol.** Un vol régulier transporte 100 unités de jeu. La colonie en demande 30 de vivres, 25 d’eau, 15 de pièces et 10 de produits d’hygiène. Il reste 20 unités pour les travaux. L’équipe a besoin d’un équipement scientifique de 60 unités, livrable en trois lots de 20.

- Envoyer les instruments tout de suite ouvre l’observatoire au bout de trois vols.
- Consacrer les deux premiers lots de 20 à un module de recyclage réduit la demande d’eau de 25 à 5. Dès le troisième vol, 40 places sont libres. Les instruments arrivent au quatrième vol et les missions ultérieures bénéficient de la capacité élargie.
- Financer un second lanceur préserve les deux calendriers si le joueur accepte de mobiliser les ateliers, les équipes et le budget de Cadarache.

Le premier choix privilégie une découverte rapide. Le deuxième prépare le chantier orbital. Le troisième détourne des moyens qui auraient pu servir à une centrale ou à l’océan. Si les trois choix produisent le même résultat à court et long terme, revoir les capacités.

**Vivre sur la Lune sans gérer une deuxième ville.** Les habitats, serres et laboratoires s’installent sur des emplacements prédéfinis du panorama. Le joueur choisit les modules et l’ordre des missions. Une interruption logistique ralentit les travaux scientifiques. Un stock de secours préserve la population. Aucune crise ou perte d’équipage pendant une absence. Présenter l’autonomie comme un débit durable plutôt que comme le remplissage ponctuel d’une jauge.

### Débouchés du chantier orbital

- **Mars.** Expédition de reconnaissance, livraison d’un avant-poste, première colonie, puis pôles urbains automatisés. Les échanges et les modules d’autonomie remplacent la gestion locale des rues.
- **Station habitée.** Des habitats raccordés au chantier orbital deviennent une ville orbitale. Elle importe les biens civils et assemble des structures qui dépassent la capacité d’un lanceur.
- **Observatoire.** Construire et assembler les instruments dans l’espace, puis choisir la priorité de recherche ou de prévision.
- **Centrale énergétique.** Croisement avec la fusion mondiale détaillé dans le programme C. Il s’agit du même ouvrage, avec une seule progression et une seule inauguration.
- **Horizon très lointain, ascenseur spatial.** Conserver la proposition comme aboutissement prospectif distinct des prérequis de victoire. Réunir matériaux lunaires, chantier orbital, énergie de fusion et sept partenaires. Un terminal régional, une station et la liaison ouvrent le transport régulier de charges lourdes. Les lanceurs restent utiles pour les missions indépendantes.

## 9. Trois autres programmes d’envergure

Ces propositions prospectives sont des directions de fiction. Pour une première version jouable, développer le premier programme jusqu’à la base autonome et une seconde branche jusqu’à son premier usage concret.

### A. La cité des océans

1. **Chantier naval géant.** Réunir des sections flottantes acheminées par rail et construire des navires capables de remorquer des plateformes.
2. **Archipel artificiel.** Choisir la répartition des plateformes entre port, énergie et agriculture marine. Une première ligne maritime permanente ouvre.
3. **Ville flottante autonome.** Les quartiers apparaissent au rythme des modules assemblés. Produire de l’eau et des vivres pour libérer du fret. Les habitants demandent aussi livres, meubles et équipements.
4. **Réseau des profondeurs.** Construire une ceinture de stations sous-marines et un observatoire des abysses. Les technologies de recyclage peuvent réduire la charge des premiers vols lunaires.

**Décision caractéristique.** Chaque plateforme affectée au stockage améliore la régularité des convois mais retarde l’ouverture d’un quartier. Une cale supplémentaire coûte beaucoup d’acier et de personnel au départ.

### B. La ceinture verte

1. **Complexe de dessalement côtier.** Une grande centrale partenaire peut y consacrer sa capacité disponible. Une alimentation classique reste possible.
2. **Aqueduc transcontinental.** Choisir les tronçons à ouvrir et les reliefs à franchir. Les tronçons achevés rendent déjà de nouvelles vallées exploitables.
3. **Mer intérieure aménagée et ceinture agricole.** Dans un scénario fictif, répartir l’eau entre les villes, la remise en végétation et les cultures. Les rives, les paysages et la production changent.
4. **Métropoles du désert.** Les nouveaux pôles apparaissent autour du réseau. Ils deviennent de grands partenaires commerciaux, importent des équipements et exportent des produits agricoles.

**Décision caractéristique.** Suivre le trajet le moins cher ou celui qui dessert davantage de vallées. Les fermes verticales et le recyclage développés pour la Lune trouvent ici une utilisation civile.

### C. Le réseau mondial de la fusion

1. **Sept centrales par contrat.** Chaque partenaire conserve sa règle propre. Choisir le pays, financer les ouvrages, livrer les composants et négocier sa capacité disponible. Les directeurs gèrent l’exploitation courante.
2. **Liaisons supraconductrices.** Avec trois centrales raccordées, choisir deux régions à relier et répartir leur surplus. Chaque liaison réduit la nécessité de réserver une centrale entière à un programme.
3. **Anneau énergétique mondial.** Relier progressivement les sept partenaires. Les contrats deviennent des choix de partage entre pointe de consommation, nouveaux chantiers et réserve.
4. **Industrie en orbite.** Avec le chantier orbital, assembler une centrale solaire spatiale expérimentale et équiper les stations de réception terrestres. Cette branche associe conquête spatiale et héritage d’ITER.

**Décision caractéristique.** Une même réserve de puissance ne peut pas être promise à deux chantiers simultanément. Une centrale éloignée peut aider si la liaison dispose encore de capacité.

| Partenaire | Décision propre au contrat de centrale |
|---|---|
| Inde | Investir dans une réserve d’eau ou étaler les phases les plus consommatrices. |
| Japon | Choisir les installations à renforcer en priorité. |
| Corée | Réserver la marge électrique des composants ou augmenter le stockage. |
| Russie | Constituer une réserve hivernale ou financer la protection des logements. |
| États-Unis | Sélectionner un investisseur selon les contreparties industrielles. |
| Chine | Renforcer les équipes pour obtenir une livraison anticipée ou maintenir le budget. |
| Europe | Répartir les contributions pour obtenir les accords des villes partenaires. |

**Raccourcis entre programmes.** La technologie des océans peut remplacer un lot de recherche lunaire. Le matériel lunaire améliore les serres du désert. Les centrales alimentent les chantiers lourds. Un programme reste toujours accessible par sa voie principale. Les croisements donnent une utilité supplémentaire aux réalisations précédentes sans imposer de tout terminer.

## 10. Plusieurs chantiers en même temps

Aucun plafond arbitraire de projets simultanés. Un tableau unique montre le prochain résultat visible, les ressources manquantes, le débit réel et la date indicative de chaque chantier. Les services essentiels et les réserves protégées passent avant les grands travaux. Par défaut, partager le surplus de chaque matière entre les chantiers demandeurs. Trois commandes suffisent, « prioritaire », « normal » et « suspendu ». Les demandes satisfaites libèrent immédiatement leur part. Une suspension conserve tout ce qui a été construit.

**Exemple.** Cadarache peut exporter 60 acier par minute après les besoins locaux. Le centre spatial en réclame 45 et le chantier naval 40. Au partage égal, chacun reçoit 30. Si le centre spatial passe en priorité, il reçoit 45 et les cales 15. Si les cales attendent aussi du verre, montrer le délai réel gagné avant de modifier les priorités.

Chaque programme doit rendre le premier tronçon utile. À chaque fin de phase, montrer ce que le joueur peut désormais construire ou desservir et proposer de reconvertir les anciennes lignes. Une décision majeure attend son retour. Les transports autorisés et les autres chantiers continuent selon les protections d’absence existantes.

## 11. Ordre de réalisation

1. Tester rues, zones commerciales et croissance automatique dans un seul quartier. Vérifier qu’aucune profession ne change et qu’un quartier bas le reste.
2. Mesurer la portée des entrepôts, la lisibilité des voies et le coût des recalculs sur téléphone. Comparer un dépôt neuf à un raccourci par pont.
3. Prototyper le contrat indien et les flux internationaux, puis la transformation des sept centrales en contrats. Conserver les parties existantes.
4. Introduire les douze filières civiles par vagues. Commencer par le pain, les fleurs et les livres. Réutiliser leurs débouchés dans les programmes extérieurs.
5. Prototyper ensemble le centre spatial, le premier lancement et le chantier naval. Tester s’il existe un véritable arbitrage entre programmes et si une nouvelle activité apparaît dès le décollage.
6. Poursuivre vers l’autonomie lunaire. Vérifier l’usage des ouvrages puis développer les destinations suivantes. Le premier lancement et l’autonomie lunaire sont des jalons intermédiaires.

**Critère de réussite.** Après avoir terminé un ouvrage, le joueur doit pouvoir montrer une action nouvelle sur la carte, une ligne commerciale qui a changé de fonction et une décision qu’il a envie de prendre pour la suite.

## 12. Relier la campagne existante aux nouveaux systèmes

### 12.1 Faire disparaître les attentes sans supprimer la liberté

Dans le bandeau actuel, conserver une action principale et un accès compact à trois horizons. « Maintenant » montre ce qui arrive en dernier et pourquoi. « Ensuite » matérialise les besoins de l’étape suivante, y compris les composants indirects. « Ma ville » permet d’épingler un projet urbain personnel. Aucun nouvel objectif ne force l’ouverture d’une fenêtre. La dernière action épinglée revient après une absence.

Pour chaque matière, séparer quantité livrée, stock disponible hors réserve, transit, fabrication nette constatée, consommation concurrente, plafond de réception et estimation. Lorsque la livraison et la fabrication progressent en parallèle, estimer à débit constant le maximum entre temps de réception total et temps de production du manque. Pour une route discrète, tenir compte des départs, retours et dates d’arrivée au lieu de créditer tout le transit dès maintenant. Si le débit est nul, indiquer la cause et le lien direct. En cas de production instable, signaler l’incertitude. Afficher des nombres entiers sur une période adaptée, par exemple 7 parois en 25 minutes. Distinguer temps de jeu et temps réel à la vitesse courante. L’aperçu d’une amélioration compare la fin du chantier avant et après intervention.

| Étapes | Intervention à intégrer sans ajouter de verrou |
|---|---|
| Terrain et 1 à 3 | Prévisualiser le site rendu et les avenues. Préserver le tutoriel manuel, introduire séparément quartier, services et commerce. |
| 4 et 5 | Afficher l’acier des poutres. Montrer les emplois, le cuivre et les partenaires à venir. Proposer une première desserte régionale depuis le comptoir ou le port. |
| 6 | Conserver 54 parois et 600 béton de base. Fiche Inde chiffrée, stock protégé, amélioration du directeur et lien « Préparer les deux premières bobines ». La Russie peut fournir les 40 supraconducteurs nécessaires à ces bobines avant la signature japonaise. |
| 7 | Afficher les dates des 3 composants du premier module. Conserver 1 secteur, 2 bobines et 48 écrans. Ouvrir les nouveaux moyens de transport au bon palier. |
| 8 | Visualiser huit ensembles supplémentaires. Le nombre terminé vaut le minimum entre 8, les secteurs livrés, les paires de bobines livrées et les lots complets de 49 écrans livrés. Les totaux restent 8, 16 et 392. Aucun deuxième débit, aucune validation manuelle par segment. |
| 8 et 9 | Avec une câblerie de base et deux lignes clientes à plein régime, 10 supraconducteurs produits en cinq minutes pour 17 demandés. Proposer la priorité Japon, États-Unis ou stock de Cadarache, avec effet sur la prochaine date. Préparer le niobium. |
| 10 | Comparer les usages de l’électronique par les habitants, la Chine, l’Europe et le chantier. Permettre de protéger la demande locale. |
| 11 | Présenter les besoins en acier dans les recettes de base et la comparaison avec l’impression 3D. Si la réception seule limite le chantier, afficher le surplus disponible pour le client du train. |
| 12 | Conserver les 30 scientifiques et le courant fiable. Répétition facultative sur un cycle de huit minutes avec la pointe du soir. Conserver la finale du plasma. |
| Essais et démontage | Préserver expériences, batteries, fonds, déchets, contrôle du sol, reconversion, musée, projets existants et choix de seconde vie. Préparer les études extérieures et réemployer les équipes. Conserver les actions manuelles facultatives et permettre la délégation des trajets répétitifs déjà maîtrisés. |

### 12.2 Ville, personnages et politique

- Nommer les quartiers, afficher leur vocation, les emplois et l’état local de l’air. Une équipe municipale pilote de dix postes entretient la promenade du hall. Le joueur peut réduire les effectifs. Les animations diminuent, les aménagements restent.
- Distinguer travailleurs disponibles, postes par qualification et risque de départ. Continuer d’autoriser le remplacement par un métier supérieur. Afficher l’effet prévisionnel du prochain logement. Mesurer les départs avant de durcir les seuils. Récompenser la diversité par des ateliers et des apparences propres aux métiers.
- Utiliser les grands projets existants comme modèle de projets municipaux facultatifs. Exemples, quartier de 25 ingénieurs avec clinique et air acceptable, promenade du hall, liaison ferroviaire entre pôles. Reconnaître les constructions existantes. Ne jamais exiger de démolir pour reconstruire.
- Relier Rosalie à la réhabilitation d’un quartier, Baptiste aux difficultés d’approvisionnement, les lois au financement et les élections aux engagements tenus. Conserver les autres maires et leurs caractères. Rendre ces options accessibles depuis le problème concerné. Une même promesse déclenchée depuis deux écrans ne paie qu’une fois.
- Garder commandes simples, grands clients en trois convois et réalisations urbaines distincts. Afficher marge, quantité, échéance et impact sur ITER. Le contrat du train peut précéder la gare. Son prolongement urbain attend la gare. Ne pas rendre les projets illisibles par la multiplication de récompenses permanentes.
- Faire réapparaître la maquette de Léa au musée, la signature d’Hugo au démontage et l’équipe de Nadia dans le journal si leurs histoires ont été accomplies. Prévoir une voie sans mini-jeu pour les récits. Le carnet suit les objectifs, le journal raconte la ville, le musée conserve les traces. Ajouter une vue contemplation qui masque les marqueurs ordinaires.
- Maintenir les directeurs locaux sur budget, annoncer leur prochaine dépense et protéger les crédits réservés. Aucun directeur ne construit de route ou d’usine à la place du joueur. Conserver les logements et commerces privés automatiques à l’intérieur des zones dessinées.

### 12.3 Carte et logistique sans impasse

- Base initiale 72 × 72 entièrement visible et planifiable. Dans les nouvelles parties, supprimer l’achat successif obligatoire des carrés. Routes locales gratuites, grands ouvrages et terminaux payants. Les anciennes acquisitions restent enregistrées et les zones déjà payées ne sont jamais refacturées. Adapter les missions, suggestions de ressources et défis fondés sur l’achat des zones. Pour les nouvelles parties, compter les secteurs effectivement desservis. Conserver toute réussite déjà acquise.
- Prévoir plans fantômes déplaçables et supprimables des routes, voies ferrées, quartiers, jardins, écoles, gares et bâtiments verrouillés. Signaler emprise, conflit, coût futur, emplois, services et condition de déblocage. Pas de dépense, occupation physique, production ou validation de mission avant construction réelle. Sauvegarder ces projets. Tester 96 × 96 séparément sur mobile avant tout changement de dimension.
- Générer des plaines continues, bassins miniers, terres agricoles, massifs forestiers, berges aménageables et plateaux. Conserver Provence, île, montagne et désert. Vérifier les accès avec les fonctions de placement et de connexion, pas seulement le nombre de cases de minerai. Rejouer les graines de Provence 4, 12, 25, 35, 69, 71, 76, 87, 92, 95 et 97 où l’ancien achat de la seule zone 22 ne donnait pas accès aux deux mines.
- Le premier transport international est confirmé une fois. Le transporteur public du comptoir ou du port reste disponible avant la gare et l’aéroport. Camion régional, train de masse, navire de gros volume et avion de produits urgents ont des durées, capacités et coûts distincts. Autoriser les liaisons directes entre partenaires, dont Russie vers Japon. Les lignes civiles restent utilisables après la dernière pièce.
- Le stock minimum pour la ville protège les ventes et les exportations. Distinguer réserve commerciale, stock affecté à une amélioration et lot réservé à une destination. Expliquer le volume réellement exportable. Une affectation au Japon protège le produit des autres usages mais autorise bien le Japon à le consommer. Ne jamais prélever deux fois.
- Pour chaque centrale sous contrat, conserver les cinq étapes, les prérequis, les avantages des projets antérieurs, la condition finale de stabilité et les récompenses uniques. Transposer les règles locales en budgets, dates, réserves et décisions du directeur. Conserver le suivi des villes de l’énergie et la relève. Les grands programmes parallèles ne doivent pas écraser le projet historique unique en cours.

## 13. Plan d’intégration dans le dépôt

Chemins relatifs à la racine contenant package.json. Le découpage interne proposé peut être adapté après lecture du dépôt. Réutiliser la simulation et les composants existants. Garder les règles déterministes hors du rendu.

| Domaine | Points d’entrée à contrôler |
|---|---|
| Données et déblocages | src/core/data.js, maps.js, levels.js, research.js, atlas.js et chapters.js. Toute référence de module sans préfixe dans cette table est relative au dernier dossier cité. |
| Voirie | src/core/world.js, commands.js, transit.js, save.js et remap.js. Vérifier editRoads, relink, annulation, fixedRoad, passages et trimTrams. |
| Affichage et gestes | src/main.js, src/ui/build.js, panels.js, layers.js, device.js, src/view/scene.js, traffic.js, buildings.js, plots.js et css/. Tester clic, glisser, rotation et annulation. |
| Ville et industrie | src/core/town.js, economy.js, mood.js, gaps.js, chiefs.js, power.js, src/ui/city.js et gaps.js. Contrôler les affectations, recettes, salaires et limites de stockage. |
| Marché et fret | src/core/market.js, exports.js, commands.js, economy.js, transit.js, src/ui/market.js, worldmap.js et panels.js. Examiner partnersOf, shortOf, trade, compute, step et catchUp. |
| ITER et suite | src/core/goals.js, works.js, shots.js, decom.js, crews.js, chapters.js, atlas.js et nations.js. Adapter src/ui/iter.js, after.js, nations.js, finale.js et src/view/nations.js. |
| Récits et aides | src/core/mayors.js, laws.js, politics.js, choices.js, missions.js, i18n.js et modules de textes, src/ui/advice.js, guide.js, tour.js, bell.js et notebook.js. |
| Livraison | src/core/save.js, remap.js, src/cloud.js, sw.js, src/update.js, index.html, tests/, tools/bot.mjs et tools/make-towns.mjs. Conserver le lancement local et le cache hors ligne. |

### Données persistantes et migration

L’enveloppe actuelle utilise gotc-v5, version 5. Conserver la lecture des anciennes enveloppes et leur contrôle d’intégrité. Séparer version du schéma, version du terrain et version commerciale. Ne pas perdre les trois emplacements locaux en renommant la base IndexedDB. Migrer une copie, conserver l’original, vérifier le rechargement puis valider. Une version future inconnue doit être signalée sans écraser la partie.

| Groupe de champs proposés | Règle de reprise |
|---|---|
| sitePlacement, terrainVersion, regionEntry, plans, forestState | Ancienne position d’ITER, terrain identique, ancrage historique, aucun chantier fictif. Ne pas réutiliser S.site qui compte déjà les livraisons. |
| roadKinds, structures, zonePolicies, commercialLots | Anciennes routes ordinaires sur une case. Conserver rails, trams, quartiers, maisons, capacité et métier. Aucune tour forcée à la migration. |
| civilDemand, civicProjects, pinnedGoal | Besoins de confort inactifs tant que les nouvelles activités ne sont pas ouvertes. Aucun déficit rétroactif. |
| partnerContracts, freightLines, manifests, partnerStocks | Identifiants stables, horodatage simulé et statut de chaque envoi. Une seule source de prélèvement par flux. Garder directeurs, niveaux, cadences acquises et états manuels historiques. |
| nationalContracts, programs, allocations, milestones | Convertir uniquement les états réellement transposables. Garder les centrales terminées, étapes, minuteries, bonus et films déjà déclenchés. Les objectifs nouveaux sont initialisés sans paiement rétroactif indu. |

Une partie contenant un territoire construit peut continuer en mode historique. Offrir une conversion volontaire avec prévisualisation et copie de secours. Masquer la prise de contrôle manuelle dans les nouvelles parties. Conserver les anciennes routes, stocks de territoires et bâtiments tant que la conversion n’est pas validée. Rendre la migration idempotente et tester deux ouvertures successives.

### Ordre de calcul et contrôle des flux

Prendre un instantané des disponibilités, traiter les arrivées dues, puis les besoins prioritaires et les réserves. Répartir uniquement le surplus non engagé, débiter chaque chargement une seule fois, exécuter la production et enregistrer les résultats. Toute étape terminée est marquée avant l’attribution d’une récompense unique. En absence, découper les pas aux dates de départ, d’arrivée et de fin de phase pertinentes. Un cycle de transport ne doit pas créer de marchandise par arrondi. Conserver les fractions dans le moteur et afficher des nombres entiers contextualisés.

Pour chaque ressource, comparer le stock total final, transit et quais compris, au stock initial plus production et achats moins consommation, ventes et livraisons définitives. Les transferts internes s’annulent. Les deux côtés doivent coïncider à la tolérance numérique déclarée. À la suppression d’une ligne, laisser les convois en cours terminer leur livraison ou retourner leur chargement par une règle documentée. Ne jamais supprimer leur contenu.


## 14. Inventaire de référence et limites

Table générée à partir des exports de la copie du code fournie. Ces nombres sont des repères avant changement. Une ligne peut recouper une autre. Le fichier inventaire-088.json du dossier conserve les références de chaque groupe. Garder les identifiants historiques et ajouter les nouvelles entrées sans réattribuer les anciennes clés.

| Module de src/core | Export | Entrées d’origine |
|---|---|---:|
| data.js | RES | 53 |
| data.js | BUILDINGS | 178 |
| data.js | TECHS | 70 |
| data.js | STAGES | 12 |
| data.js | PREP | 5 |
| data.js | CHALLENGES | 15 |
| data.js | LANDS | 7 |
| games.js | GAMES | 25 |
| choices.js | ASKS | 46 |
| missions.js | MISSIONS | 25 |
| shots.js | SHOTS | 15 |
| chapters.js | ALTS | 27 |
| chapters.js | PROJECTS | 23 |
| chapters.js | CREW | 15 |
| laws.js | LAWS | 17 |
| mayors.js | MAYORS | 4 |
| objects.js | CUPS | 25 |
| objects.js | GIFTS | 17 |
| objects.js | EXPOS | 8 |
| gaps.js | FOLK | 10 |
| exports.js | CLIENTS | 18 |
| atlas.js | NATIONS | 7 |

Les neuf exemples sont issus d’une seule partie automatisée et ne couvrent pas les décisions d’une partie humaine. Les ouvrir avec le lecteur du jeu. Avant toute migration, créer également des cas d’avant le cryostat, de gestion manuelle et d’ancienne partie proche du démontage. Avec les nouveaux systèmes, ajouter les cas en transit, en attente de lancement et de plusieurs mégaprojets simultanés.

**Limite de la base fournie.** Le test tests/cloud.test.mjs importe server/sauvegarde.js, absent de l’archive 0.8.8. Documenter cet échec initial indépendamment du travail de migration. Ne pas supprimer le test, masquer un échec ni présenter la synchronisation distante comme vérifiée. Le fonctionnement local doit pouvoir être testé séparément.

## 15. Registre de couverture pour Claude

Pour chaque ligne, indiquer dans le suivi du dépôt le statut, les fichiers modifiés, le test ou le scénario manuel et son résultat. Un écran vide, une valeur codée en dur ou un simple bouton sans effet ne valident pas la fonctionnalité. Les sections détaillées restent applicables même lorsque leur contrôle tient sur une ligne.


### Lot A • Continuité

- **A01 · Fondations.** Importer les neuf exemples puis exporter et rouvrir deux fois. Comparer les stocks, temps, étapes, bâtiments, bonus, crédits et identifiants.
- **A02 · Historique.** Créer une partie 0.8.8 avec territoire manuel et une autre avec directeur amélioré. Vérifier la reprise sans perte et la conversion volontaire.
- **A03 · Catalogue.** Comparer les entrées de l’inventaire 0.8.8. Documenter chaque remplacement, sa correspondance et sa migration.
- **A04 · Simulation.** Rejouer les mêmes gestes avec la même graine à plusieurs vitesses. Comparer les états au même temps simulé.
- **A05 · Expérience.** Contrôler pause, absence, modes, langues, cloche, aide contextuelle et import hors connexion.

### Lot B • Voirie

- **B01 · Réseau.** Les trois types de voie occupent exactement une case. Construire, effacer et rétablir les exceptions persistantes.
- **B02 · Avenue.** Transformer une rue bordée de maisons et d’usines des deux côtés. Comparer les clés de routes, emprises, entrées et effectifs à temps gelé.
- **B03 · Sélection.** Tester toucher entre carrefours, glisser partiel, angle, boucle, intersection, impasse, bord de carte et changement d’avis.
- **B04 · Transaction.** 12 cases dont 3 avenues coûtent 180 au tarif proposé. Tester fonds insuffisants, repassage, annulation et remboursement unique.
- **B05 · Ouvrages.** Améliorer pont, tunnel, rampe, croisement ferré et tram sans aucune suppression, puis recharger.
- **B06 · Piéton.** Bloquer la conversion qui coupe un accès vital. Maintenir les livraisons commerciales par entrée de proximité.
- **B07 · Rendu.** Inspecter les trois voies dans les quatre rotations et au zoom éloigné. Aucune collision visuelle, aucun mobilier à poser.
- **B08 · Bus.** Vérifier la desserte urbaine automatique sans horaire, doublon de passagers ou réglage manuel.

### Lot C • Carte

- **C01 · Planification.** Placer puis retirer un plan hors secteur de départ, avec bâtiment verrouillé. Vérifier le coût nul et la persistance.
- **C02 · Foncier.** Accéder à la région entière sans chaîne d’achats obligatoire. Reprendre les anciens droits et adapter les objectifs dépendants.
- **C03 · Site.** Choisir un site non central avec coordonnées différentes. Tester déplacement avant travaux, verrouillage, finale et reconversion.
- **C04 · Relief.** Tracer deux ponts, une pente et un tunnel. Contrôler coûts, accès et rendu 3D dans les quatre régions.
- **C05 · Ressources.** Rejouer les graines 1 à 100 de Provence et un échantillon des autres cartes. Vérifier les vrais emplacements et les chemins.
- **C06 · Forêt.** Tester coupe durable, intensive, régénération, protection et fermeture. Garder les gisements minéraux exploitables.
- **C07 · Entrepôt.** Tester 12, 16, 20, 24, 28, 32 et 40 cases. Un pont ou un dépôt modifie le trajet. Plafond de perte de 10 %.

### Lot D • Ville civile

- **D01 · Professions.** Les quatre professions restent disponibles. La rénovation et la densité ne changent jamais automatiquement un métier.
- **D02 · Hauteur.** Tester bas, moyen, libre et taille bloquée. Quatre parcelles de 40 conservent 160 personnes lors de la transformation.
- **D03 · Commerce.** Une zone peinte attire des boutiques si demande, biens et personnel existent. Inspecter le motif d’une parcelle vide.
- **D04 · Emploi.** Comparer postes par métier, personnel de réserve, équipe municipale, chômage, risque de départ et bonheur.
- **D05 · Identité.** Tester les spécialités, façades et espaces publics, le mode contemplation et l’absence de gestion touristique.
- **D06 · Filières.** Chaque filière possède une source, une recette, un débouché, une fiche de construction, une traduction et un test de rupture.
- **D07 · Confort.** Tester consommation continue, saisonnière et durable. Aucune perte de profession ni départ pour défaut de confort.
- **D08 · Vie locale.** Vérifier lois, maires, promesses, clients, récits, journal, musée et reconnaissance des réalisations déjà présentes.

### Lot E • Échanges

- **E01 · Fret.** Créer et suspendre une ligne, suivre une cargaison réelle, les retours, une destination pleine et la fermeture du contrat.
- **E02 · Modes.** Transporteur public avant la gare, camion, train, navire et avion avec chargement réel, animations réduites et absence.
- **E03 · Réserves.** Interdire le double débit des lignes converties et les ventes de biens protégés. Rapprocher les bilans par produit.
- **E04 · Partenaires.** Les sept sites montrent directeur, capacité, frein, stocks, investissements, prévisions et reconversion sans ouvrir une autre ville.
- **E05 · Inde.** Tester directeur 1 et 5 avec 30 places pour 5 minutes. Comparer les débits avec réserve vide puis avec 25 % d’acier local.
- **E06 · Russie.** Les 40 supraconducteurs des deux premières bobines sont préparables avant le Japon. Tester livraison directe et arbitrage américain.
- **E07 · Absence.** Comparer trajets simulés et reprise sur huit heures à événements équivalents, y compris chargement partiel en transit.

### Lot F • ITER et centrales

- **F01 · Chantier.** Conserver les cinq préparatifs, les douze étapes, les choix et les seuils de déblocage. Tester les trois horizons et le délai réel.
- **F02 · Anneau.** Vérifier 48 écrans initiaux puis huit lots de 49. Arrivées désordonnées, reprise et absence sans double débit.
- **F03 · Plasma.** Vérifier services, 30 scientifiques, finale, essais, fonds, démontage, déchets, musée et seconde vie.
- **F04 · Centrales.** Sept contrats distants avec cinq phases, particularités, primes uniques, fin à trois, villes de l’énergie et relève.

### Lot G • Mégaprojets

- **G01 · Programmes.** Lancer plusieurs mégaprojets extérieurs à la fois. Tester le partage 30 et 30 puis 45 et 15. Suspendre et reprendre.
- **G02 · Espace.** Centre, assemblage visible de la fusée, premier lancement choisi, cartographie et mission robotisée ouvrent réellement la suite.
- **G03 · Lune.** Tester les quatre sites, l’habitat, la desserte de secours, le quatrième vol et l’autonomie réelle sans perte pendant une absence.
- **G04 · Orbite.** Le chantier orbital permet la suite martienne, l’observatoire, la ville orbitale, l’énergie orbitale et la suite de l’ascenseur. Distinguer technologies croisées et prérequis réels.
- **G05 · Océans.** Chantier naval, plateformes, ville flottante et stations profondes deviennent exploitables successivement.
- **G06 · Déserts.** Dessalement, aqueduc, ceinture verte et nouveaux partenaires transforment visuellement le territoire.
- **G07 · Énergie.** Relier les centrales, répartir la puissance disponible sans la compter deux fois et débloquer le projet orbital commun.

### Lot H • Livraison

- **H01 · Accessibilité.** Contrôler portrait, paysage, ordinateur, commandes tactiles, textes FR et EN, nombres lisibles et bons raccourcis.
- **H02 · Performances.** Comparer temps de simulation, affichage, mémoire, taille des sauvegardes et rattrapage sur la même machine avant et après.
- **H03 · Distribution.** Vérifier cache et mise à jour, reprise sans réseau, trois emplacements, retour à la sauvegarde précédente et absence de publication automatique.
- **H04 · Recette.** Exécuter tests, parcours automatisé et revue humaine. Livrer le bilan des écarts, mesures et preuves pour chaque exigence.
