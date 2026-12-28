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
| D01 | Professions | À faire | — | — |
| D02 | Hauteur | À faire | — | — |
| D03 | Commerce | À faire | — | — |
| D04 | Emploi | À faire | — | — |
| D05 | Identité | À faire | — | — |
| D06 | Filières | À faire | — | — |
| D07 | Confort | À faire | — | — |
| D08 | Vie locale | À faire | — | — |
| E01 | Fret | À faire | — | — |
| E02 | Modes | À faire | — | — |
| E03 | Réserves | À faire | — | — |
| E04 | Partenaires | À faire | — | — |
| E05 | Inde | À faire | — | — |
| E06 | Russie | À faire | — | — |
| E07 | Absence | À faire | — | — |
| F01 | Chantier | À faire | — | — |
| F02 | Anneau | À faire | — | — |
| F03 | Plasma | À faire | — | — |
| F04 | Centrales | À faire | — | — |
| G01 | Programmes | À faire | — | — |
| G02 | Espace | À faire | — | — |
| G03 | Lune | À faire | — | — |
| G04 | Orbite | À faire | — | — |
| G05 | Océans | À faire | — | — |
| G06 | Déserts | À faire | — | — |
| G07 | Énergie | À faire | — | — |
| H01 | Accessibilité | À faire | — | — |
| H02 | Performances | À faire | — | — |
| H03 | Distribution | À faire | — | — |
| H04 | Recette | À faire | — | — |
