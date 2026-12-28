# Recette graphique • Guardians of the Core

Les contrôles V01 à V20 complètent le suivi du GDD R3. À actualiser après chaque lot.

| ID | Scénario | État | Fichiers et preuves | Limites et reprise |
|---|---|---|---|---|
| V01 | Catalogue des modèles, variations, icônes et miniatures. Liste vérifiée des entrées sans représentation. | Vérifié | `view/thumbs.js`, `tests/looks.test.mjs`. 196 types constructibles : 196 vignettes rendues, aucune vide, aucune en double. Toutes les ressources ont une icône. | Le dessin suit le type. Les usines `p_` et `u_` de même nom partagent le leur, avec un toit différent. |
| V02 | Les quatre régions ont des silhouettes distinctes et un relief sélectionnable. Vérifier les ponts, pentes et tunnels. | Vérifié | `view/scene.js`, `view/relief.js`. Provence (lavande, talus ocre), île (plages, calcaire, palmiers), montagne (strates grises, sapins, neige), désert (grès, palmeraies). Ponts et tunnels construits et regardés dans les quatre régions. | La sélection sur les paliers et les pentes est contrôlée par `tests/lot-c`. |
| V03 | Améliorer une rue occupée des deux côtés sans rechargement. Comparer les mêmes coordonnées et la conservation des rails et entrées après réouverture. | Vérifié | `tests/lot-b` (B02) et captures : huit cases bordées des deux côtés passent de rue à avenue, mêmes bâtiments, mêmes entrées, mêmes rails, sans rechargement. | Une rue qui dessert une usine refuse le piéton : c’est la règle B06. |
| V04 | Observer un quartier bas et une tour, une zone commerciale active et les douze filières sans changement de profession. | Vérifié | `view/own3.js`, `view/upgrades.js`. Les 21 bâtiments des douze filières regardés ensemble, chacun reconnaissable. Teintes de façade par rue. | `tests/lot-d` garantit que la densité ne change jamais un métier. |
| V05 | Vérifier planification, calques, contemplation et lisibilité des marqueurs dans une grande ville. | Vérifié | Calques, contemplation et sélection d’une boutique cachée par une tour : la tour se perce autour de la sélection. | — |
| V06 | Revoir les douze étapes d’ITER, dont un site excentré, le premier module et les huit sections supplémentaires. | Vérifié | `view/places/iter.js`, `core/machine.js`, `tests/lieux.test.mjs`. Les douze étapes dans le lieu « Au cœur d’ITER » ; site excentré regardé en ville. | — |
| V07 | Vérifier essais, démontage, parc et musée avec cadrage comparable à la ville initiale. | Vérifié | Essais, démontage, anneau de pierre, prairie et parc. Trois époques au même cadrage (Au départ, Tokamak, Aujourd’hui), depuis le musée. | — |
| V08 | Suivre une cargaison de l’usine au site distant, recharger en transit, vérifier arrivée et retour sans duplication. | Vérifié par tests | `tests/lot-e` (E01, E07) et `tests/lot-f` : chargement, trajet, rechargement et retour sans duplication. Véhicules et états sur la carte du monde (`ui/fret.js`). | La carte montre les convois réels. Aucun convoi décoratif n’y est ajouté. |
| V09 | Visiter les sept partenaires et contrôler les cinq phases des centrales avec leurs particularités. | Vérifié | `view/places/abroad.js`. Sept pays, cinq phases. | — |
| V10 | Inspecter le centre spatial avant travaux, à mi-parcours et en service. Les dix états du lanceur sont représentés. | Vérifié | `view/places/centre.js`. Avant travaux, mi-parcours, service, états du lanceur ; cadrage propre au téléphone. | — |
| V11 | Lancer, passer, désactiver et revoir le premier décollage. Même résultat économique, aucune récompense supplémentaire. | Vérifié | `view/places/journey.js`. Film vu, passé, coupé dans les réglages : partie identique au caractère près. Revu : aucune récompense. | — |
| V12 | Après le film, reprendre la caméra en orbite, inspecter un satellite, suivre un cargo, quitter puis revenir et retrouver la station. | Vérifié | Après le film, le joueur garde la caméra. Satellite, cargo, station ; quitter et revenir rend exactement la même caméra. | — |
| V13 | Vérifier les quatre paysages lunaires, l’arrivée des robots, la première équipe et la base autonome. | Vérifié | `view/places/moon.js`. Plateau, glace, plaine, cratère ; robots, première équipe, base autonome. | — |
| V14 | Observer un amarrage, la ville orbitale, Mars, les instruments, l’installation énergétique commune et le terminal de l’ascenseur. | Vérifié | `view/places/orbit.js`, `view/places/mars.js`. Amarrage, ville orbitale, instruments, centrale solaire, ascenseur, Mars. | — |
| V15 | Vérifier la cale, le remorquage, les différentes plateformes, la ville flottante et la plongée. | Vérifié | `view/places/ocean.js`, `view/places/depths.js`. | — |
| V16 | Comparer le désert avant et après irrigation. Un secteur non desservi reste sec. | Vérifié | `view/places/desert.js`. Vue Avant / Aujourd’hui. Un secteur non desservi reste sec. | — |
| V17 | Examiner le réseau mondial, le premier raccordement, les cérémonies et les flux de puissance après reprise. | Vérifié | `view/places/fusion.js`. Phases des centrales, liaisons et sens du courant lus dans la partie. Une fête au premier raccordement, à trois centrales et à l’anneau : une seule fois, partie inchangée. | Les réglages « sans scènes » la coupent. |
| V18 | Alterner vingt fois entre Cadarache, l’orbite et la Lune. Relever les compteurs WebGL, erreurs, écouteurs et mémoire après stabilisation. | Vérifié | 20 allers-retours Cadarache, orbite, Lune : 221 géométries, 2 textures, 14 programmes, 3789 nœuds de page, 92 Mo, constants. | Mesuré sans carte graphique. |
| V19 | Vérifier pause, ×1, ×3, absence, anciennes sauvegardes, perte de contexte, rotation écran et fonctionnement hors ligne. | Vérifié | Pause, ×1, ×3 dans un lieu ; neuf anciennes parties ouvertes, avec le lieu ITER ; perte de contexte réparée ; rotation ; dix lieux ouverts hors ligne. Absence : `tests/lot-h`. | — |
| V20 | Vérifier FR/EN, paramètres réduits, sans scènes, nuit claire, commandes tactiles, souris et clavier. | Vérifié | Français et anglais à 360 px, mouvement réduit, sans scènes, souris, clavier, gestes tactiles. | Gestes simulés. Reste un essai sur un vrai téléphone. |

## Mesures (0.9.2, 28 décembre 2026)

Navigateur sans carte graphique : le temps d'image réel d'un téléphone n'a **pas** été mesuré. Le temps donné est celui du code par image (médiane, puis 95e centile), à 390×844, sur la partie la plus avancée.

| Vue | Code par image | Appels de dessin | Triangles | Ouverture |
|---|---|---|---|---|
| Ville, vue courante | 3,4 / 4,2 ms | 101 | 323 000 | — |
| Ville entière | 5,4 / 7,6 ms | 178 | 904 000 | — |
| Au cœur d'ITER | 1,2 / 1,4 ms | 12 | 155 000 | 1,3 s |
| Centre spatial | 1,5 / 7,5 ms | 43 | 120 000 | 1,3 s |
| Orbite | 1,1 / 1,3 ms | 31 | 49 000 | 1,3 s |
| Lune | 1,8 / 7,9 ms | 36 | 147 000 | 1,5 s |
| Mars | 1,4 / 10,5 ms | 27 | 140 000 | 1,6 s |
| Océan | 1,0 / 7,9 ms | 40 | 119 000 | 1,2 s |
| Profondeurs | 2,0 / 4,0 ms | 61 | 165 000 | 1,5 s |
| Ceinture verte | 1,7 / 8,4 ms | 33 | 169 000 | 1,4 s |
| Réseau de la fusion | 1,1 / 1,5 ms | 37 | 92 000 | 1,2 s |

En qualité Auto, le jeu baisse la finesse si l'image ralentit et la remonte après 40 secondes confortables, deux fois au plus.

## Reprise

- Fait : tous les lots graphiques, contrôles V01 à V20. Version préparée : 0.9.2, non publiée sans l'accord de Bastien.
- Reste : essai sur un vrai téléphone (fluidité, chaleur, gestes), retours de Bastien sur le style.
- Un nouveau lieu : un fichier dans `view/places/`, sa règle d'ouverture dans `core/places.js`, ses textes dans `texts28.js`, son nom dans `FILES` de `sw.js`.
