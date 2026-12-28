# Recette de Guardians of the Core

50 contrôles principaux. Détail en section 15 du GDD. Statuts possibles : à faire, en cours, codé, vérifié ou bloqué. Renseigner les éventuelles réserves sous la table.

| ID | Sujet | État | Fichiers | Test, résultat et preuve |
|---|---|---|---|---|
| A01 | Fondations | Vérifié | ten.js, save.js, main.js | tests/lot-a : 13 parties 0.8.8 (9 de référence, 4 cas rares) ouvertes, exportées et rouvertes deux fois à l'identique. Copie « origine » gardée, version future refusée sans rien écraser. |
| A02 | Historique | Vérifié | core/save.js, core/fret.js, ui/fret.js | Territoire manuel et directeur au niveau supérieur à 5 poursuivis à l'identique (tests/lot-a) ; conversion volontaire aux lignes de fret, sans perte, avec retour possible (tests/lot-e) |
| A03 | Catalogue | Vérifié | data.js | tests/lot-a compare les identifiants de reference/inventaire-088.json : aucun ne manque. Le défi « zones » sera adapté au lot C. |
| A04 | Simulation | Vérifié | economy.js | tests/lot-a : mêmes gestes, pas affichés par 1, 3 ou 12, état final identique au bit près. |
| A05 | Expérience | Vérifié | core/economy.js, main.js | Absence de 8 h testée et calculée par tranches ; partie ouverte sans réseau dans un navigateur, serveur coupé ; textes FR et EN contrôlés par tests/lot-h ; pause, modes, cloche et aide repris par la série complète |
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
| H01 | Accessibilité | Vérifié | css/game.css, ui/ | Écrans vus en portrait 390x844, paysage 844x390 et ordinateur 1366x800, en français et en anglais, sans erreur. Carte du monde fixe en paysage. Choix du terrain puis didacticiel vus sur une partie neuve. Navigateur émulé seulement : pas essayé sur un vrai téléphone |
| H02 | Performances | Vérifié | core/economy.js, main.js | Mesures dans le bilan ci-dessous. À ville égale, aussi rapide que la 0.8.8. Retour d'absence avec une barre, plus aucun gel |
| H03 | Distribution | Vérifié | sw.js, tests/lot-h.test.mjs | 163 fichiers gardés, chaque module contrôlé par le test ; jeu rouvert avec le serveur coupé ; trois emplacements séparés ; partie précédente relue ; aucune publication automatique |
| H04 | Recette | En cours | tools/bot.mjs, tests/ | Série complète et parcours automatisés faits, bilan ci-dessous. Reste la revue humaine, sur un vrai téléphone |

## Bilan du lot H (version 0.9.0)

### Numéro de version
La version livrée s'appelle 0.9.0, à la demande de l'auteur. Le 1.0 est gardé pour la vraie sortie.

### Mesures, même machine, mêmes parties (0.8.8 puis 0.9.0)

| Partie | Un pas de simulation | Absence de 8 h | Taille de la sauvegarde | Mémoire dans le navigateur | Lots dessinés |
|---|---|---|---|---|---|
| Territoire manuel, 153 bâtiments | 6,30 ms, 6,32 ms | 4,6 s, 4,6 s | 42 Ko, 44 Ko | 11,2 Mo, 12,3 Mo | 141, 141 |
| Directeurs, 153 bâtiments | 4,04 ms, 3,92 ms | 2,8 s, 2,9 s | 35 Ko, 37 Ko | non mesurée | non mesurés |
| Démontage, 242 bâtiments | 6,74 ms, 6,88 ms | 4,7 s, 4,9 s | 51 Ko, 53 Ko | 12,5 Mo, 13,7 Mo | 202, 202 |

Une très grande ville de carte ouverte (448 bâtiments, programmes en cours) demande 13 ms par pas, 99 Ko de sauvegarde et 217 lots dessinés. Ouvrir une partie prend 300 à 370 ms au lieu de 275 à 295 ms.

### Parcours du joueur automatique, carte ouverte, mode normal

| Graine | Module | Tokamak | Terrain rendu | Fin du parcours |
|---|---|---|---|---|
| 7 | 3,2 h | 9,3 h | 12,0 h | sept centrales et les quatre programmes entiers, ascenseur spatial compris, à 33,4 h |
| 11 | 3,4 h | 9,5 h | 12,2 h | cinq centrales, Mars et ville orbitale à 29,7 h |
| 23 | 4,4 h | 9,3 h | 11,9 h | six centrales, Mars et ville orbitale à 31,3 h |

La 0.8.8 demandait 10 à 13 h pour le tokamak : la carte ouverte est donc un peu plus rapide. Aucun prix n'a été changé pour cela.

Deux vrais blocages trouvés par ces parcours, corrigés et couverts par un test :
- la dernière fraction d'une pièce restait chez le partenaire et l'étape s'arrêtait à 15,19 sur 16 ;
- après ITER, la Russie ne fabriquait plus de supraconducteurs, donc les liaisons, le relais et les abysses ne pouvaient pas finir.

### Tests
Série complète de la version livrée : 348 tests, 348 réussis, en 3 min 40.

### Écarts et réserves
- Revue humaine à faire. Aucun essai sur un vrai téléphone : toutes les mesures viennent d'un navigateur sans carte graphique.
- La durée des grands programmes reste un réglage de départ, à ajuster après des essais.
- `tests/cloud.test.mjs` a besoin du fichier du serveur, absent de l'archive fournie. Il fonctionne dans le dépôt.
- Publiée le 28 décembre 2026 sur le lien dev et à l'adresse principale, à la demande de l'auteur.

## 0.9.1 : parties en cours (demande de Bastien, 28/12)

Le GDD laissait aux parties d'avant leur carte et leurs échanges. Bastien demande l'inverse : toute la 0.9 s'applique dans une partie en cours, ce qui ne sert plus est remboursé, et le joueur a du temps pour rééquilibrer. Codé dans `core/renew.js`, vérifié par `tests/renew.test.mjs` sur les quatre parties 0.8.8 : mêmes bâtiments, mêmes routes, mêmes habitants, revenus stables pendant et après le délai. Les anciens tests ne sont pas modifiés : ils contrôlent le format de sauvegarde, que la conversion suit.

## 0.9.2 : refonte graphique

Demande de Bastien du 28 décembre, d'après `PROMPT-GRAPHISMES-CLAUDE.md`. Le détail, les preuves et les mesures sont dans `SUIVI-GRAPHISMES.md`. Aucune règle du jeu ne change : les lieux lisent la partie et n'y écrivent rien (`tests/lieux.test.mjs`). La refonte s'applique dans toutes les parties en cours.
