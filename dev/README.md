# Guardians of the Core V5 (version de développement)

Nouvelle base du jeu selon le GDD V5.1. Ce dossier est autonome : il n'utilise aucun fichier de la racine ni de l'ancien jeu (`ancien/`) et peut être déplacé tel quel dans un autre dépôt.

## Lancer

```
cd dev
npm start        # affiche l’adresse locale à ouvrir
npm test         # règles du jeu et sauvegarde
npm run bot      # joue des parties complètes et mesure le rythme
```

Aucune installation ni compilation : des modules JavaScript servis tels quels.

## Organisation

| Dossier | Rôle |
| --- | --- |
| `src/core` | Règles du jeu, sans affichage : données, économie, commandes, objectifs, sauvegarde, textes |
| `src/view` | Scène 3D. Elle lit l'état du jeu et ne le modifie jamais |
| `src/ui` | Fiches et icônes |
| `src/update.js` | Mise à jour : lit `version.json`, vérifie chaque fichier d'après `fichiers.json`, puis relance la page une seule fois |
| `src/main.js` | Relie le tout : boucle, gestes, enregistrement |
| `tests` | Tests automatiques |
| `tools` | Préparation des modèles 3D et joueur automatique |

Règles à garder : le calcul avance par pas fixes d'une seconde et ne dépend pas de l'affichage ; les camions sont décoratifs, la production est livrée par le calcul ; tout changement de format de sauvegarde passe par `migrate` dans `save.js`.

À chaque version : changer `VERSION` dans `src/core/data.js` (c'est elle que l'annonce de mise à jour compare), le numéro de cache et la liste `FILES` dans `sw.js`, puis lancer `node tools/version.mjs` en tout dernier.

Carte (0.11.0) : la Provence est un fer à cheval (`core/shoe.js`), dessiné d'après la graine. Les parties d'avant y passent toutes seules au chargement (`core/region.js`), dans une transaction qui garde la partie d'origine (`core/passage.js`). Suivi et limites : `SUIVI-FER-A-CHEVAL.md`.

Services (eau, courant, déchets) : capacités globales du territoire, partagées dans `services()` de `economy.js`. Foyers et vivres passent avant les usines ; les déchets ne freinent jamais la production.

Entretien et pollution : l'usure (`wear()`) suit la production réelle et ralentit une machine au plus de moitié ; l'atelier répare tout seul. La pollution (`airOf()`) dépend de la distance et ne réduit que le revenu des résidences proches.

Ville (version 8, `town.js`) : le joueur peint des quartiers (`S.lots`), les maisons s'y construisent, grandissent et changent de métier seules. `growthBlock()` et `promotionBlock()` disent ce qui manque. Une maison de plus n'est posée que si les repas, l'eau, le marché et le courant suivent.

Argent : deux taux (`S.tax`), un comptoir (`S.autosell`, `S.autobuy`), un marchand de passage (`S.merchant`) et une flotte (`S.ships`). La faillite n'existe qu'en mode Exigeant. Une partie d'avant la version 8 est rangée dans l'emplacement `ancienne-v7`.

Affichage : jamais de virgule. Une usine montre ce qu'elle produit et ce que la ville demande ; le reste est derrière « Détails et réglages ».

Carte : 4 × 4 zones de 12 cases (`world.js`). Les quatre du centre sont offertes, les autres s'achètent. Le terrain est recalculé depuis la graine : ne jamais changer l'ordre des tirages existants, seulement ajouter à la fin.

Pays partenaires : confié à un directeur, un pays est une usine de plus dans le calcul (`partnersOf()`). Dirigé par le joueur, c'est un territoire complet (`S.lands[id]`) simulé par le même `step()`, avec une caisse et une recherche communes (`attach()`). Dans `main.js`, `R` est la partie de Cadarache, `S` le territoire affiché.

Scène de fin : `src/ui/finale.js` enchaîne plasma, fête et bilan ; `view.film()` règle la nuit, le plasma, la foule et les feux d'artifice. Elle se lance une fois (`flags.film`) et se revoit depuis le chantier.

Après le tokamak : `src/core/chapters.js` décrit les 17 projets (expériences, reconversion, pays, villes de l'énergie, relève), les sites reconvertis, les monuments, les recettes au choix, les bonus de placement, les responsables et les saisons. `stageOf()` renvoie alors le projet en cours ; `perksOf()` recalcule les gains durables.

Mode test (Paramètres, onglet Test) : huit villes toutes prêtes (`assets/tests`, refaites par `node tools/make-towns.mjs`), des outils qui n'agissent que dans une partie de test, et le carnet de questions (`src/ui/notebook.js`). La partie principale n'est jamais modifiée.

Le joueur décide (version 9) : rien n'ouvre un menu ni ne pose un bâtiment à sa place. `src/ui/guide.js` donne la présentation en trois écrans puis une leçon par mécanique nouvelle (`LESSONS`, `WHEN`) ; `src/ui/advice.js` raconte la cause de chaque alerte (`signals`) et garde le remède pour le « ? » (`hint`) ; `prereqs` et `shortages` (goals.js) calculent les prérequis du chantier et les manques des usines ; `src/core/missions.js` contient les missions facultatives. `GOALS` ne sert plus qu'au joueur automatique.

Les données du joueur utilisent leurs propres noms (`gotc5_`, base `gotc-v5`). La sauvegarde de l'ancien jeu n'est jamais ouverte ni modifiée : on regarde seulement si elle existe, pour offrir le cadeau de départ.

## Contenus tiers

- Modèles 3D : Kenney et KayKit (CC0), regroupés par `tools/pack-models.py`. Les autres pièces sont dessinées par le code.
- Sons : Kenney (CC0). Musique : composition originale jouée en direct par `src/ui/music.js`.
- Police Nunito : SIL Open Font License 1.1.
- Carte du monde : contours Natural Earth (domaine public), préparés par `tools/make-worldmap.mjs`.
- Three.js 0.170 : MIT, voir `vendor/LICENSE-three`.

Départ (version 0.6.1) : une campagne commence sur un terrain vague, avec la seule route du pont, de l'argent (`EMPTY`) et aucune matière. Les 40 premiers habitants viennent dès qu'un quartier touche une route (`isNew()` dans `town.js`) et apportent leurs repas pour 15 minutes (`CAMP`, `S.camp`). `newGame({ village: true })` garde une petite ville avec son chantier pour les pays, les essais, le bac à sable et les tests.

Avant le chantier (`PREP` dans `data.js`) : le joueur achète le terrain quand la ville compte 100 habitants, puis lance quatre travaux (dégager, route, base, grue). `S.prep` donne le rang en cours, `S.paid` dit si le travail est lancé ; `S.prep` disparaît à l'ouverture, donc une partie plus ancienne a déjà son chantier. Le tour du terrain reste réservé tant que sa route n'existe pas.

Sauvegarde en ligne (version 9.2) : `src/cloud.js` garde une copie de chaque partie (trois au plus) dans le dossier privé du jeu sur le Google Drive du joueur. `decide()` compare avec la dernière synchronisation ; si deux appareils ont avancé, le joueur choisit. `server/sauvegarde.js` est le petit serveur Cloudflare qui renouvelle la connexion : son secret ne va jamais dans le dépôt. Sans lui, le jeu demande de reprendre la connexion environ chaque heure. `infos/` contient les pages publiques demandées par Google.

Premiers pas (version 0.6.2) : `src/ui/tour.js` montre avec un doigt où toucher, jusqu'à une petite ville qui tourne (quartier, ferme, cuisine, marché, routes), puis fait visiter les menus. Le joueur fait chaque geste lui-même. Pendant une étape, seul l'élément montré répond, avec le bouton « Passer ». `S.flags.tour` garde l'étape en cours, 99 quand c'est fini.

Quartiers, maisons et surplus (version 0.6.3) : tracer une route ou un quartier commence par « Déplacer » . Une maison a une taille (`size`, places) et un type d'habitants (`lvl`) séparés, avec un verrou chacun (`hold`, `lock`). Une usine produit à fond tant que son produit a de la place (`storeCap`, par produit) ; l'entrepôt ajoute de la place et ouvre le comptoir (`tradeOpen`). Travailleurs, courant, eau et matières servent d'abord ce que la ville demande (`must` dans `compute`), puis le surplus. Fertilité et nappe (`field`, `richAt`) sont en couleur seulement pendant la pose d'un bâtiment. Les textes sont dans `texts10.js`.

Entrepôts, impôts et chômage (version 0.6.4) : l'entrepôt (`store`) donne de la place à chaque produit et le comptoir (`trade`) ouvre le commerce, sans dépendre l'un de l'autre. Les matières dangereuses (`danger` : deutérium, tritium) vont dans le dépôt sécurisé (`safe`, `safeCap`) ; sans lui, leurs usines ne démarrent pas (cause `coffre`), et elles ne se vendent pas. Chaque métier paie pour les biens qu'il reçoit (`PEOPLE.give`, `payOf`) avec son propre taux (`S.tax`), et chaque usine selon le rang de son produit (`QUALITY`). `leaving` fait partir les habitants trop taxés (`TAX.flee`) ou trop longtemps sans travail (`LEAVE`, `wait` selon le mode) ; au-dessus de `TAX.base`, les usines produisent moins.

Chantier visible (version 0.6.5) : `drawSite` découpe chaque étape et chaque travail d'avant chantier en 20 paliers (`STEPS`), un tous les 5 %. `nth` et `span` donnent l'avancement de chaque pièce, et `Shape.rise` la coupe à la hauteur déjà montée.

Niveaux et électricité (version 0.6.6) : `core/levels.js` donne le prix d'un niveau (80 % d'un bâtiment neuf à production égale), les spécialités des niveaux 3 et 6 (`choices`, `spec`, `pending`) et leurs effets (`gains`) ; le niveau 10 donne les deux spécialités refusées. `core/power.js` tient la journée de 8 minutes, le soleil, le vent, la rivière, les réserves, la ligne vers les voisins et le partage (`dispatch`) : sources gratuites, combustible, réserves, puis achat ; quand il en manque, l'ordre `S.order` décide. Tout le courant passe par la route. La carte fait 72 cases, avec une couronne de zones autour de l'ancienne ; `migrate` décale les anciennes parties, rend la différence de prix des niveaux et laisse chaque ancienne centrale choisir son combustible (`old`, `free`, `chooseFuel`). `gains` est gardé en mémoire : ne pas modifier l'objet rendu.

Marché et contrats (version 0.6.7) : `core/market.js` fait bouger les prix (`S.market`) : trois villes voisines vendent ou cherchent des produits (`TOWNS`, `mood`), ce que le joueur vend pousse le prix (`push`, `slide`) et la renommée le relève (`fameOf`). `why` donne la cause affichée. `core/exports.js` tient les grands contrats (`CLIENTS`, trois livraisons, confiance, technologie propre à chaque client) ; la taille d'une commande suit celle de la ville et se fixe à la signature. Sept matières s'ajoutent, avec leurs gisements dans la couronne extérieure. Un bâtiment neuf occupe sa vraie taille (`size`, 2 à 4 cases) et garde la sienne (`b.w`) ; ceux des anciennes parties ne bougent pas. `S.skip` retient l'étape en cours au moment de la mise à jour : elle garde ses anciens besoins (`stageAt`).

Vie de la ville (version 0.6.8) : `core/research.js` fait étudier une découverte à la fois (`TECHS` dans `data.js` : branche, colonne `at`, durée `min`, parents `after`, voie contraire `x`, chance `risk`, avantage `perk`) ; un échec augmente la chance de l'essai suivant et une voie fermée se rouvre en payant quatre fois. `core/mood.js` tient le bonheur (`S.joy`, de 0 à 100, causes lisibles), les fêtes et la grève. `core/laws.js` : dix lois, cinq conseillers qui votent. `core/choices.js` : imprévus, dilemmes et petits moments du chantier (`ASKS`), jamais deux à la fois, avec un choix prudent si personne ne répond. Les 14 mini-jeux sont dans `ui/games/` (`kit.js` dessine, `hands.js` et `heads.js` jouent, `arcade.js` ouvre et chronomètre) ; `peek` sert au joueur automatique de `tests/games.test.mjs`. Pages : `ui/tree.js` et `ui/life.js`.

Ville vivante et voisins (version 0.6.9) : `core/maps.js` range la carte (Provence, Île, Montagne, Désert) dans la graine et tient l'avantage de départ. `core/transit.js` lit les voies tracées par le joueur (`S.rails`, `S.trams`) et dit qui est servi ; `railKinds` (dans `world.js`) décide si une case passe au sol, sur un pont, en tunnel ou par un passage à niveau. `core/mayors.js` : quatre maires, leur avis sur la ville, les accords, les défis et les contrats convoités d'Hector. `core/chiefs.js` : des directeurs améliorent et réparent leur filière dans un budget, sans jamais construire. `view/traffic.js` dessine et anime trains, trams, bus, bateaux, avions et vélos. Page des voisins, des transports et des cartes : `ui/around.js`.

Mesure sur l'appareil : `ui/device.js` (Paramètres, Test) promène la caméra 34 secondes et résume la fluidité (`core/measure.js`). Rien ne part sans un appui. Dans la version hébergée sur le compte Claude, le résultat va dans sa base privée (`mesures`, et `parties` si l'envoi en jeu est actif) ; ailleurs, le joueur partage un fichier.

**0.6.11, essais et démontage d'ITER.** Une fois le tokamak fini, la page ITER (`ui/iter.js`) remplace les anciens essais et la reconversion. `core/shots.js` : batteries géantes remplies par le courant de la ville, neuf expériences, trois niveaux de risque annoncés d'un mot, usure, réparations, fonds de démontage. Le tir se pilote dans `ui/games/plasma.js` ou se confie à l'équipe. `core/decom.js` : six étapes de 20 minutes (des projets du chapitre `demontage`), trois sortes de déchets, convois, terrain rendu avec un anneau de pierre, puis un parc. `S.diary` garde l'histoire de la partie, montrée au musée. Une partie qui avait déjà choisi sa reconversion garde ses avantages et ses projets ouverts.

**0.6.12, centrales des pays, start-up et fin du jeu.** Une fois le terrain rendu, `core/atlas.js` (données) et `core/nations.js` (règles) ouvrent sept centrales, une à la fois, dans l'ordre choisi : cinq étapes, un produit fabriqué seulement dans le pays, et une règle propre (délai en Chine, séismes au Japon, qualité du courant en Corée, froid et recyclage en Russie, réservoir en Inde, investisseurs aux États-Unis, vote de quatre villes en Europe). Le chantier réutilise les livraisons de Cadarache : `stageOf()` renvoie `natStage()` pour un territoire. Chaque centrale finie donne un cadeau au choix (technologie, spécialiste, style de maisons). Les huit anciens projets de pays sont retirés : finis, ils gardent leur avantage et allègent la centrale du pays d'un quart ; commencés, ils sont remboursés. `core/startups.js` : quatre start-up (mise, vente, rachat, technologie en avance, course) et les contrats des centres de données. `ui/nations.js` : fiches et scène de fin, à la troisième centrale. `view/nations.js` : machine de chaque pays, montée tous les 5 %, et maisons par pays, fabriquées à la première demande. Petites primes à 25, 50 et 75 % des étapes 5 à 12 du chantier. Nouvelle ville de test « nations ». Fluidité : les produits en trop sont calculés une fois par seconde, et plus pour chaque bâtiment à chaque image.

**0.6.13, les huit manques des questionnaires.** `core/gaps.js` porte deux façons de bâtir chaque étape du chantier (à partir de la deuxième, avant un quart livré), les spécialités de quartier (industriel, étudiant, calme) et dix habitants avec une demande. S'ajoutent le stade, le cinéma et la plage, le mini-jeu `levage`, cinq imprévus dans `core/choices.js`, le contrôle du sol et l'atelier de découpe dans `core/decom.js`, et les machines des start-up à exposer. Dessins dans `view/leisure.js`, écrans dans `ui/gaps.js`, textes dans `texts17.js`, tests dans `gaps.test.mjs`.

Démontage et recettes (0.6.14, `core/crews.js`, `ui/crews.js`) : trois préparations avant d'ouvrir le cœur, une étape ralentie quand le fonds est trop petit (`paceFor`, la ville ne paie plus), quatre groupes de dix personnes à former en 20 minutes, quatre bâtiments débloqués un par étape (`after: 'd_…'`), et une deuxième recette pour chaque usine (`ALTS`).

0.6.15 : les gestes à confirmer d'un deuxième toucher sont listés dans `CONFIRM` (`main.js`). Trois manquaient et ne marchaient jamais : se déconnecter de Google, rendre un pays, abandonner un contrat.

**0.7.2.** `GAP` passe à 600 : dix minutes de calme entre deux sollicitations, au choix de l'auteur. Les nouvelles des prix ne préviennent plus et ne passent plus par la file : elles se lisent dans Marché et le journal.

**0.7.1, vérification complète.** Toutes les sollicitations (décision, mini-jeu, habitant, promesse, défi, crise, client convoité, nouvelle, vague, évènement, marchand) passent par la même file, `turn()` et `took()` dans `core/calm.js` : une à la fois, `GAP` secondes de calme entre deux, la plus ancienne d'abord. Un nouveau système qui interpelle le joueur doit y passer. `forecast` garde les territoires, sinon Construire plante quand le joueur dirige un pays. `PERK_MAX` plafonne les économies cumulées. Gestion est rangée en quatre groupes (`GROUPS` dans `ui/panels.js`). `ui/keys.js` porte le clavier et le clic droit ; tailles propres à la tablette et au PC à la fin de `css/game.css`. Menu Test : `CALLS` dans `core/tests.js` fait venir chaque nouveauté tout de suite.

**0.7.0, tout le troisième questionnaire.** Tailles vraies des bâtiments (`size`, `deep`, `sizes`, `areaOf`, `fitTurn` dans `core/world.js`) : un bâtiment déjà posé garde la sienne (`w`, `h`). Une ferme neuve porte `plots`, les champs que le joueur peint autour ; une cabane de bûcheron porte `trees`, la forêt libre autour d'elle. Une ferme sans route garde toujours un passage (`shuts`).

- `core/cycles.js` : gisements qui faiblissent jusqu'à la moitié, saisons du marché, nouvelles, crises et essors annoncés, prix fixés pour une heure.
- `core/politics.js` : cap de la ville, promesses aux conseillers, élection toutes les deux heures, journal. `core/mayors.js` : demandes avec quatre arguments, crises des voisins à secourir.
- `core/choices.js` : `back` (suite une heure plus tard), `big` (la partie attend la réponse), `find` (le chat à retrouver sur la carte).
- `core/exports.js` : dix-sept clients, deux contrats à la fois après une recherche. `core/objects.js` : souvenirs, trophées et huit monuments des expositions universelles, montés en trois livraisons (`core/works.js`).
- `core/shots.js` : six expériences facultatives de plus et le choix de la paroi. `core/research.js` : dix arbres. `ui/games/more.js` : dix mini-jeux de plus, dont la difficulté suit le joueur.
- Écrans : `ui/build.js`, `ui/politics.js`. Dessins : `view/plots.js`, `view/late.js`. Textes : `texts19.js` à `texts21.js`. Tests : `rythmes.test.mjs`.
- Pendant une absence, les échéances reculent d'autant (`cyclesWait`, `politicsWait`) : rien ne se dégrade.

## Numéros de version

Le jeu reste en 0.x tant qu'il est en développement. Les anciens numéros (5.1 à 9.2) étaient des numéros d'essai : la 9.2.0 devient la base de la 0.6.

| Version | Contenu |
| --- | --- |
| 0.6 | Jeu entier jouable, corrections d'après les tests de l'auteur |
| 0.7 | Connexion Google confirmée, tout le troisième questionnaire |
| 0.8 | Équilibrage du rythme et de la difficulté, tests par d'autres joueurs |
| 0.9 | Fluidité sur téléphone, application Android, archive de l'ancien jeu |
| 1.0 | Sortie publique |

Le dernier chiffre monte à chaque correction (0.6.1, 0.6.2…).

0.12.0 (30/12/2026) : interface pour ordinateur, à la souris et au clavier (`src/ui/pc/`, `css/pc.css`, copie de blocs dans `core/blocks.js`). Téléphone et tablette inchangés.

0.12.1 (31/12/2026) : le didacticiel ne centre la vue qu’une fois par étape.

À faire à la sortie : déplacer le jeu à son adresse finale, puis changer dans Google (Branding) la page d'accueil, les règles de confidentialité et les conditions d'utilisation, ainsi que les origines autorisées du client et `ORIGIN` du petit serveur si le domaine change.

Quartiers (0.7.3) : le joueur trace un rectangle avec `drawDistrict()` (`town.js`), qui ne pose jamais de route. `access()` trie les parcelles : vertes si une route les touche, orange sinon. Une maison ne vient que sur une parcelle verte. Une maison démolie ou déplacée libère sa parcelle, pour laisser passer une rue. Toutes les routes sont tracées par le joueur.

**0.7.3, didacticiel débloqué.** Le menu Recherche recouvrait la bulle sur un téléphone et rien ne répondait plus : un menu s'arrête maintenant sous la bulle (`--foot`), sa croix répond toujours, et si la bulle est cachée rien n'est bloqué (`sunk`). Un marché posé loin d'une route ne bloque plus la visite des menus. Les boutons du dessin sont expliqués un par un avant le premier tracé (`S.flags.pens`).

**0.7.4, calques et alertes lisibles.** `core/layers.js` donne les cases colorées de six calques (air, champ, nappe, mines, maisons, routes), `ui/layers.js` leur barre, `scene.setLayer()` les peint. Toucher un pollueur ou un parc montre sa seule zone (`trailOf`). Le didacticiel a deux étapes de plus, `air` et `propre`. La bulle des alertes (`#ask`) a un bandeau rouge (urgent), orange (problème, à surveiller), vert (nouvelle) ; `mood()` et `LEVEL` dans `main.js` choisissent. Seuls les vrais problèmes portent un « ! ». Pendant un tracé guidé, la caméra va au tracé s'il est caché (`aim` dans `tour.js`).

**0.7.5, les bases expliquées.** Le didacticiel (`ui/tour.js`) a quatre parties : habitants, matières, ville qui tourne, menus. Nouvelles étapes : principe des quartiers (`idee`), `arrivee`, `types`, `maison`, `ressources`, `terre`, `boucle`, puis `carriere`, que le joueur pose seul (`alone()` : aucun doigt, bouton « Montre-moi »). `flow()` et `TYPES()` dessinent les règles en images. `S.flags.tour2` : une visite commencée avant la 0.7.5 est recalée dans `save.js`. Les quatre leçons de base se relisent dans Réglages, Guide. Gisements : un tas propre à chaque matière (`view/lodes.js`), une icône redessinée, et une étiquette avec son nom (`lodeTag`), ou l'icône seule dans une zone à vendre.

**0.7.9, droit à la bonne recherche.** Tout ce qui demande une recherche (amélioration, catalogue, message de refus, liste des niveaux) ouvre le bon onglet avec la recherche choisie et visible (`seeTech` dans main.js). La flèche ramène au panneau d'avant.

**0.8.0, un type d'habitants par quartier.** Le joueur choisit ouvriers, techniciens, ingénieurs ou scientifiques en dessinant (`S.kinds`, `drawDistrict` dans town.js) ; les familles arrivent directement avec ce type quand la ville a ce qu'il demande (`lotBlock`, `jobBlock`). Plus d'évolution automatique ni de verrou : `setQuarter` change tout un quartier, `b.to` marque une maison qui attend de quoi changer. Un type s'ouvre quand le précédent habite la ville (`kindOpen`). Une couleur par type sur la carte.

**0.7.8, de la place.** `STORE_OUT` (data.js) remplace la place proportionnelle au niveau : un entrepôt moyen garde 200 par produit au niveau 1, 1 600 au niveau 5, 5 200 au niveau 10 (100, 500 et 1 000 avant). Même courbe pour le dépôt sécurisé et la cuve. 50 par produit sans entrepôt. Les plus grosses demandes des étapes 9 à 12 baissent d'environ un cinquième (acier de la fermeture : 5 000 à 3 500). Joueur automatique : tokamak en 10,3 h et 13,4 h.

**0.7.7, le temps ne se fige plus.** Avec la copie Google, une demande restée sans réponse (téléphone en veille) bloquait la file de `cloud.js`, et `pullFirst` gardait `holding` à vrai : la ville et les recherches s'arrêtaient jusqu'au rechargement. Chaque synchronisation a maintenant une limite (`LIMIT`, 20 s), `pullFirst` rend la main à l'heure et la boucle ne retient jamais le temps plus de `HOLD` secondes. Une recherche en cours dit aussi quand le jeu est en pause.

**0.7.6, le terrain d'ITER.** Plus aucune route automatique : l'anneau posé à la fin du travail `acces` n'existe plus. Le chantier prend sa place (`STRIP`, `inSite` dans `world.js`), jusqu'à une clôture dessinée par `yard()` dans `scene.js`. Le joueur trace ses routes autour. Pendant une pose ou un tracé, `drawNo()` couvre le terrain de rayures rouges et `iterTag` affiche « Réservé à ITER ». Parties d'avant (`S.yard`) : `clearRing()` retire de l'ancien anneau les cases inutiles ; celles qui desservent encore un bâtiment restent, et le joueur peut les effacer. Les pays gardent l'anneau de leur village.

**0.8.1, de vraies régions sur la carte.** Chaque zone hors du départ a une vocation (`roleOf` dans world.js) : 11 minières (deux gisements de 40 cases chacune), 10 agricoles, 11 à habiter, sans aucun gisement hors des minières (l'île garde ses plages de sable). Le joueur la voit sur la carte et dans le panneau avant d'acheter. Les quatre zones de départ gardent leur ancien tirage. Une mine ou une carrière salit 3 cases (`AIR.mine`), les usines et centrales 6. La pollution ne baisse pas les récoltes. `core/remap.js` reprend une fois les parties d'avant (`S.regions`) : bâtiment de récolte mal placé remboursé en entier, entrepôt rempli, convois pendant 45 minutes de jeu (`S.lend`), zones offertes si une matière n'a plus de place (`S.zfree`). En montagne, le sommet d'une zone minière reste dans un coin : au milieu, il coupait les gisements en bandes trop fines.

**0.8.2.** La barre de pose dit ce que change chaque taille d'entrepôt (place gagnée, total, niveau 10) et de parc (portée) : `sizeGain` et `sizeNote` dans ui/build.js.

**0.8.3, la cloche.** Les nouvelles de la ville ne s'affichent plus en barre : `tell` les range dans la cloche (`ui/bell.js`), avec les récompenses à prendre, lues dans la partie (`rewards`). « Récupérer » ouvre la page des missions sur la bonne ligne (`seePrize`). `toast` ne sert plus qu'à répondre à un geste. Pour une nouvelle venue d'ailleurs que `tell`, appeler `inform`. Les sujets déjà signalés à gauche (`SIGNED`) ne vont pas dans la cloche. La liste n'est pas enregistrée ; les récompenses, si, puisqu'elles viennent de la partie.

**0.8.4, une pollution propre à chaque bâtiment.** `poll` donne la force, `smoke` la portée en cases depuis le bord (`smokeOf`, 3 par défaut pour les mines). Légère (moins de 0,3, 1 ou 2 cases) : textile, menuiserie, atelier. Moyenne (3 ou 4 cases) : mines, mécanique, verrerie. Forte (0,6 et plus) : fonderie, aluminium (5 cases), cimenterie, aciérie, centrale à charbon (6 cases). `smokeText` l'écrit dans le menu, la pose et la fiche ; la carte colore toute la zone annoncée (`AIR.seen`).

**0.8.5, des logements qui grandissent selon le besoin.** Quand un type d'habitants manque aux bâtiments (`missing`), `helpFor` lui trouve une place : une parcelle libre de ses quartiers, sinon une de ses maisons qui s'agrandit, sinon une maison d'un type plus qualifié. Il passe avant les parcelles des autres types. La ville garde alors les matières de la prochaine maison (`grow.mats`, dans `setApart`), même si le chantier en demande. L'alerte « Il manque… » se tait tant qu'une maison arrive, et dit sinon ce qui bloque : tout est à la taille maximale, une matière manque, ou le joueur garde la taille.

**0.8.6, les choix se voient.** `core/marks.js` dit quelle découverte, loi ou spécialité montre quelle pièce, et sur quels bâtiments. `view/upgrades.js` dessine ces pièces (`TRIMS`) et les place seul : il relève les hauteurs du bâtiment (`relief`), puis cherche un coin libre au sol ou un toit plat (`spot`). Les maisons sont refaites avec leurs panneaux, leurs plantes ou leur bois (`homeShape`), sans pièce en plus. Chaque découverte faite est montrée par au moins un bâtiment s'il reste de la place. `ui/marks.js` écrit la ligne « Tu verras » et le bouton « Voir sur la ville ». Toute nouvelle découverte visible reçoit une ligne dans `MARKS` et un texte `pc_`.

**0.8.7, chaque zone garde son type.** Une maison naît du type de sa zone et ne change plus jamais seule : le recul d'un type quand un bien manquait est supprimé (`people` dans `economy.js`), `act` vaut toujours `lvl`. Une rue sépare deux quartiers (`quarterAt`) : changer l'un ne touche plus l'autre. La fiche d'une zone porte le nom de ses habitants.

**0.8.8, un dessin par métier.** `view/own.js` (mines, usines) et `view/own2.js` (usines des pays, trophées, souvenirs) donnent à chaque type son propre bâtiment, avec les petites pièces communes de `view/kit.js`. `OWN` dit la largeur du dessin (`at`) : un bâtiment posé plus petit autrefois garde ses cases, son dessin est réduit. Un seul modèle par type, étiré en hauteur avec le niveau (`v`), pour ne pas ajouter de lots à dessiner. `tests/looks.test.mjs` refuse un type sans pièce à lui, un dessin qui déborde ou une pièce absente : tout nouveau bâtiment doit donc avoir son dessin.

**0.9.2, la refonte graphique.** Recette et mesures dans `SUIVI-GRAPHISMES.md`. `core/places.js` dit quels lieux sont ouverts, `view/places.js` les ouvre dans le même moteur que la ville (un seul à la fois, tout est libéré en sortant), `view/places/*.js` les dessine : `iter`, `centre`, `orbit`, `moon`, `mars`, `ocean`, `depths`, `desert`, `fusion`, `abroad` (sept pays). `journey.js` est le film du décollage, joué dans ces mêmes lieux. `core/machine.js` traduit la partie en pièces du tokamak. `view/finish.js` donne à la ville son sol, ses nuages et ses feuillages. Un lieu ne modifie jamais la partie.

**0.9.1, les parties en cours.** `core/renew.js` fait passer une partie déjà commencée aux règles de la 0.9 dès son ouverture (appelé par `use` dans `main.js`) : région ouverte avec son relief, sauf sous les zones déjà prises (`flat`), fret réel vers chaque pays, centrale commencée reprise en contrat (`resumePact`). Zones achetées et bâtiments à l'étranger sont remboursés en entier. `grace` donne 45 minutes de jeu présent sans frais de fret ni perte de distance, `lend` complète les matières qui baissent. La copie d'avant va dans `:origine`. Les défis (`essai-`) ne changent pas.

**0.9.0, le GDD R3.** Le cahier des charges est `GDD-Guardians-1.0-R3.md`, la recette et les mesures sont dans `SUIVI.md`. Une partie neuve s'ouvre sur la carte entière (`core/ten.js`, `openMap`).
- Terrain et ville : `relief.js`, `site.js`, `forest.js`, `depots.js`, `roads.js`, `goods.js`, `civil.js`, `dense.js` dans `core/`, `streets.js`, `relief.js`, `own3.js` dans `view/`.
- Monde : `fret.js` (lignes, manifestes, sites partenaires), `pacts.js` (centrales sous contrat), `horizon.js` (jalons et préparation).
- Après ITER : `grand.js` et `moon.js`, avec `view/grands.js`, `view/sites.js` et `view/launch.js`. `owed` dit ce que les programmes attendent d'un site partenaire.
- `compute` garde en mémoire, le temps d'un calcul, les valeurs d'un bâtiment qui ne changent pas (`memo`). `catching` calcule une absence par tranches.
- `sw.js` : `tests/lot-h.test.mjs` refuse un module chargé par le jeu et absent de la copie locale. Changer le numéro de `CACHE` à chaque version.
