# Recette de Guardians of the Core

50 contrôles principaux. Détail en section 15 du GDD. Statuts possibles : à faire, en cours, codé, vérifié ou bloqué. Renseigner les éventuelles réserves sous la table.

| ID | Sujet | État | Fichiers | Test, résultat et preuve |
|---|---|---|---|---|
| A01 | Fondations | Vérifié | ten.js, save.js, main.js | tests/lot-a : 13 parties 0.8.8 (9 de référence, 4 cas rares) ouvertes, exportées et rouvertes deux fois à l'identique. Copie « origine » gardée, version future refusée sans rien écraser. |
| A02 | Historique | En cours | save.js | Territoire manuel et directeur au niveau supérieur à 5 poursuivis à l'identique (tests/lot-a). La conversion volontaire vient avec le lot E. |
| A03 | Catalogue | Vérifié | data.js | tests/lot-a compare les identifiants de reference/inventaire-088.json : aucun ne manque. Le défi « zones » sera adapté au lot C. |
| A04 | Simulation | Vérifié | economy.js | tests/lot-a : mêmes gestes, pas affichés par 1, 3 ou 12, état final identique au bit près. |
| A05 | Expérience | En cours | economy.js, main.js | Absence de 8 h testée. Modes, langues, cloche et hors ligne seront repris en recette finale (H). |
| B01 | Réseau | Vérifié | roads.js, commands.js | tests/lot-b |
| B02 | Avenue | Vérifié | roads.js, commands.js | tests/lot-b : routes, emprises, entrées, occupation, habitants et emplois identiques à temps gelé. |
| B03 | Sélection | Vérifié | roads.js, main.js | tests/lot-b et essai dans le jeu (toucher, aperçu, confirmer, annuler). |
| B04 | Transaction | Vérifié | commands.js | tests/lot-b : 180 crédits, refus sans conversion partielle, remboursement unique. |
| B05 | Ouvrages | Vérifié | roads.js, relief.js, view/relief.js | tests/lot-b et tests/lot-c : pont, passages à niveau, trams, ponts, tunnels et rampes du joueur, rechargés à l'identique. |
| B06 | Piéton | Vérifié | roads.js | tests/lot-b : pont, train, accès unique d'une usine et du chantier refusés, cases montrées en rouge. |
| B07 | Rendu | Vérifié | view/streets.js, view/scene.js | Captures dans les quatre rotations et de loin, avenue et boulevard lisibles. Rue piétonne à revoir avec les commerces (lot D). |
| B08 | Bus | Vérifié | transit.js, roads.js, view/traffic.js | tests/lot-b : aucun passager compté deux fois, aucun réglage. |
| C01 | Planification | Vérifié | site.js, main.js, ui/land.js | tests/lot-c (plans de bâtiments, voies et quartiers, aucun coût, conflits, rechargement) et essai dans le jeu. |
| C02 | Foncier | Vérifié | ten.js, world.js, goals.js | tests/lot-c : toute la carte est constructible, le défi et la mission comptent les secteurs desservis, les anciennes zones restent à acheter dans les anciennes parties. |
| C03 | Site | Vérifié | site.js, view/scene.js, ui/land.js | tests/lot-c et captures : trois propositions, position libre, accès, gisements protégés, verrou au terrassement. |
| C04 | Relief | Vérifié | relief.js, roads.js, view/relief.js | tests/lot-c : quatre régions avec deux ponts, un tunnel et une pente au moins. Captures des quatre régions sans erreur. |
| C05 | Ressources | Vérifié | world.js, maps.js | tests/lot-c : graines 1 à 100 en Provence et 18 graines ailleurs, aucune récolte mal placée. |
| C06 | Forêt | Vérifié | forest.js, ui/land.js, view/scene.js | tests/lot-c : coupe durable, coupe intensive, repousse, protection, débit calculé à l'avance. |
| C07 | Entrepôt | Vérifié | depots.js, ui/land.js, view/scene.js | tests/lot-c : seuils 12 et 32 cases, un seul coefficient, piéton exclu, activation volontaire. Rues colorées pendant la pose d'un entrepôt. |
| D01 | Professions | Vérifié | civil.js, commands.js, ui/quarter.js | tests/lot-d (besoins des quartiers, dépannage, don sans mini-jeu) ; essai mobile de la fiche de quartier. |
| D02 | Hauteur | Vérifié | dense.js, view/own3.js, ui/quarter.js | tests/lot-d ; dans une partie réelle, quatre maisons de 40 deviennent une résidence de 200 puis une tour de 240 sans intervention. |
| D03 | Commerce | Vérifié | civil.js, economy.js, view/own3.js, ui/quarter.js | tests/lot-d ; 60 minutes de ville : 5 boutiques s'ouvrent seules et grandissent, économie stable. |
| D04 | Emploi | Vérifié | civil.js, economy.js, ui/quarter.js | tests/lot-d (postes fixes des équipes de ville, tableau de l'emploi). |
| D05 | Identité | Vérifié | civil.js, commands.js, ui/quarter.js, politics.js | tests/lot-d (nom de quartier, équipements, inauguration, gazette). |
| D06 | Filières | Vérifié | goods.js, chapters.js, view/own3.js | tests/lot-d et tests/looks (21 biens, 21 ateliers, un dessin chacun, chaînes complètes). |
| D07 | Confort | Vérifié | civil.js, economy.js, view/scene.js | tests/lot-d (confort facultatif, aucun malus, décor qui apparaît). |
| D08 | Vie locale | Vérifié | mayors.js, gaps.js, ui/quarter.js, index.html | tests/lot-d (envies, Rosalie, Baptiste, promenade contemplative). Suite complète : 306 essais sur 306. |
| E01 | Fret | Vérifié | fret.js, commands.js, ui/fret.js | tests/lot-e : ouvrir, suspendre et fermer une ligne, cargaison réelle suivie, retours crédités à l'arrivée seulement, site plein qui garde le convoi à quai. |
| E02 | Modes | Vérifié | fret.js, view/scene.js, ui/fret.js | tests/lot-e : transporteur public, camion, train, navire et avion, capacités et durées. Camions chargés vus dans la ville, convois vus sur la carte du monde. |
| E03 | Réserves | Vérifié | fret.js, economy.js | tests/lot-e : aucun double débit, réserve en ville et part protégée respectées, bilan matière exact (ville, quai, route, site). |
| E04 | Partenaires | Vérifié | fret.js, ui/fret.js | tests/lot-e : directeur, cadence, frein, stocks, investissements chiffrés, prévision et reconversion dans une seule fiche, sans autre ville. Écrans vus sur téléphone. |
| E05 | Inde | Vérifié | fret.js | tests/lot-e : paroi à 0.336 par minute au niveau 5 avec 30 places toutes les 5 minutes, 0.42 avec un quart d'acier local. |
| E06 | Russie | Vérifié | fret.js, save.js | tests/lot-e : 40 supraconducteurs des deux premières bobines préparables avant le Japon, livraison directe. Conversion volontaire en deux gestes, copie d'avant gardée. |
| E07 | Absence | Vérifié | fret.js, main.js | tests/lot-e : huit heures d'absence comparées au jeu simulé, chargement partiel en transit compris. |
| F01 | Chantier | Vérifié | horizon.js, ui/horizon.js, ui/panels.js | tests/lot-f : trois horizons, date par le plus long entre réception et fabrication, convois comptés à l'arrivée, aperçu avant et après, projet épinglé. Écrans vus sur téléphone. Préparatifs, étapes, choix et seuils inchangés. |
| F02 | Anneau | Vérifié | horizon.js, view/scene.js | tests/lot-f : 48 écrans puis huit lots de 49, arrivées désordonnées, reprise et absence, aucun double débit. Pièces posées une à une dans la scène. |
| F03 | Plasma | Vérifié | horizon.js, economy.js | Essais existants (iter, after, power) réussis, 30 scientifiques et finale inchangés. Répétition facultative de huit minutes ajoutée. |
| F04 | Centrales | Vérifié | pacts.js, nations.js, ui/pacts.js, view/sites.js | tests/lot-f : sept contrats, cinq phases, décision propre à chaque pays, primes uniques, fin à trois, ville de l'énergie et relève. Écrans vus sur téléphone avec l'image 3D de chaque phase. Série complète : 325 sur 325. |
| G01 | Programmes | Vérifié | core/grand.js, core/economy.js, ui/grand.js | tests/lot-g.test.mjs : 60 pour 45 et 40 donnent 30 et 30, puis 45 et 15 ; réserve protégée ; suspension et reprise sans perte ; bilan de matière ; dates avant et après |
| G02 | Espace | Vérifié | core/grand.js, view/grands.js, view/launch.js, ui/grand.js | Chaîne centre, fusée en 8 lots visibles, départ choisi qui attend après 2 h d'absence, 4 sites ; scène du décollage vue en portrait et en paysage, revue au musée |
| G03 | Lune | Vérifié | core/moon.js, ui/grand.js, view/grands.js | 4 sites différents, dilemme du 4e vol (3 vols, 4 vols et eau de 25 à 5, second lanceur), secours, autonomie sur 3 vols, aucune perte en 4 h d'absence |
| G04 | Orbite | Vérifié | core/grand.js, view/grands.js | Chantier orbital, Mars en 4 temps, ville orbitale, observatoire, centrale orbitale ; ascenseur bloqué sans centrale orbitale ni 7 pays |
| G05 | Océans | Vérifié | core/grand.js, view/grands.js | Chantier naval, 6 plateformes au choix, ville flottante, abysses ; commandes payées à la ville |
| G06 | Déserts | Vérifié | core/grand.js, view/grands.js | Dessalement, aqueduc (4 ou 6 vallées, utiles dès le premier tronçon), mer intérieure et partage de l'eau, métropoles |
| G07 | Énergie | Vérifié | core/grand.js, ui/grand.js | Puissance jamais promise deux fois, liaison qui en libère une part, anneau, centrale orbitale commune ; essais en attente sans courant |
| H01 | Accessibilité | À faire | — | — |
| H02 | Performances | À faire | — | — |
| H03 | Distribution | À faire | — | — |
| H04 | Recette | À faire | — | — |
