# Couverture de l'aide

Fichier produit par `node tools/couverture.mjs`. Ne pas le corriger à la main.

## Mécaniques

| Identifiant | Décision du joueur | Écran du « ? » | Présentation | Public | Explication | Geste | Tests |
|---|---|---|---|---|---|---|---|
| `pcecran` | L’écran sur ordinateur | build | dans l’aide | toutes les villes | règle | pc-visit | start, help |
| `pccopie` | Copier un bloc | build | dans l’aide | toutes les villes | règle | pc-tool copy | start, help |
| `pctouches` | Raccourcis clavier | build | dans l’aide | toutes les villes | règle | sets reglages | start, help |
| `habitants` | Faire venir des habitants | Gérer, Ville, Population et emplois | à la première occasion | toutes les villes | exemple de la ville | quarter | start, help |
| `terrain` | Pas encore de chantier | Chantier, Étape en cours | à la première occasion | toutes les villes | règle | open etape | start, help |
| `construire` | Construire par produit | build | à la première occasion | toutes les villes | règle | tab build | start, help |
| `defricher` | Défricher la forêt | build | à la première occasion | toutes les villes | règle | shelf rues | start, help |
| `routes` | Les routes | build | à la première occasion | toutes les villes | règle | shelf rues | start, help |
| `quartier` | Les quartiers | build | à la première occasion | toutes les villes | règle | shelf rues | start, help |
| `alerte` | Les alertes | Gérer, Journal, Alertes | à la première occasion | toutes les villes | règle | open alertes | start, help |
| `boucle` | Comment vit ta ville | Gérer, Ville, Population et emplois | à la première occasion | toutes les villes | règle | open habitants | start, help |
| `types` | Les quatre types d’habitants | Gérer, Ville, Population et emplois | à la première occasion | toutes les villes | règle | open habitants | town, services, life |
| `tech` | Des quartiers pour chaque type | Gérer, Ville, Population et emplois | à la première occasion | toutes les villes | règle | quarter | town, services, life |
| `bonheur` | Le bonheur | Gérer, Ville, Population et emplois | à la première occasion | toutes les villes | règle | open habitants | town, services, life |
| `conseil` | Le conseil | Gérer, Ville, Conseil et lois | à la première occasion | toutes les villes | règle | open conseil | town, services, life |
| `air` | L’air | Gérer, Ville, Réseaux et services ; Gérer, Ville, Population et emplois | à la première occasion | toutes les villes | règle | layers | town, services, life |
| `fumee` | Un bâtiment qui pollue | build | à la première occasion | toutes les villes | règle | layers | town, services, life |
| `transport` | Bouger en ville | Gérer, Ville, Mobilité | à la première occasion | toutes les villes | règle | open transports | town, services, life |
| `ligne` | À toi de tracer | Gérer, Ville, Mobilité | à la première occasion | toutes les villes | règle | open transports | town, services, life |
| `mission` | Les missions | Gérer, Journal, Missions | à la première occasion | toutes les villes | règle | open defis | town, services, life |
| `event` | Les évènements | Gérer, Journal, Missions | à la première occasion | toutes les villes | règle | open defis | town, services, life |
| `ressources` | Trouver les matières | build ; Gérer, Économie, Stocks et flux | à la première occasion | toutes les villes | règle | layers | economy, boost, regions |
| `massifs` | Les gisements et le signe + | build | à la première occasion | toutes les villes | règle | layers | economy, boost, regions |
| `usine` | Lire une usine | building ; Gérer, Bâtiments, Tous les bâtiments ; res | à la première occasion | toutes les villes | exemple de la ville | open batiments | economy, boost, regions |
| `solde` | Stock et solde par minute | res ; Gérer, Économie, Stocks et flux | dans l’aide | toutes les villes | exemple de la ville | res repas | economy, boost, regions |
| `store` | Le surplus et l’entrepôt | Gérer, Économie, Stocks et flux | à la première occasion | toutes les villes | règle | open stocks | economy, boost, regions |
| `reserve` | La réserve | Gérer, Économie, Acheter et vendre ; res ; Gérer, Économie, Stocks et flux | dans l’aide | toutes les villes | règle | open commerce | economy, boost, regions |
| `spec` | Les spécialités | building | à la première occasion | toutes les villes | règle | open batiments | economy, boost, regions |
| `directeur` | Confier une filière | Gérer, Bâtiments, Directeurs de filière ; Gérer, Bâtiments, Responsables | à la première occasion | toutes les villes | règle | open equipe | economy, boost, regions |
| `labo` | La recherche | research | à la première occasion | toutes les villes | règle | tab research | economy, boost, regions |
| `arbre` | Les arbres de recherche | research | à la première occasion | toutes les villes | règle | tab research | economy, boost, regions |
| `eau` | L’eau | Gérer, Ville, Réseaux et services | à la première occasion | toutes les villes | règle | open services | power, services |
| `courant` | Le courant | Gérer, Ville, Réseaux et services ; Gérer, Ville, Électricité | à la première occasion | toutes les villes | règle | open courant | power, services |
| `soir` | Le soir | Gérer, Ville, Électricité | à la première occasion | toutes les villes | règle | open courant | power, services |
| `vent` | Le vent | Gérer, Ville, Électricité | à la première occasion | toutes les villes | règle | open courant | power, services |
| `coupure` | La coupure | Gérer, Ville, Électricité | à la première occasion | toutes les villes | règle | open courant | power, services |
| `dechets` | Les déchets | Gérer, Ville, Réseaux et services | à la première occasion | toutes les villes | règle | open services | power, services |
| `entretien` | L’entretien | Gérer, Ville, Réseaux et services ; building | à la première occasion | toutes les villes | règle | open services | power, services |
| `net` | L’argent | Gérer, Économie, Budget | à la première occasion | toutes les villes | exemple de la ville | open bilan | market, economy |
| `vente` | Le commerce | Gérer, Économie, Acheter et vendre | à la première occasion | toutes les villes | règle | open commerce | market, economy |
| `prix` | Le marché | Gérer, Économie, Acheter et vendre | à la première occasion | toutes les villes | règle | open commerce | market, economy |
| `contrat` | Les contrats | Gérer, Économie, Commandes clients | à la première occasion | toutes les villes | règle | open contrats | market, economy |
| `chantier` | Le chantier | Chantier, Étape en cours ; Chantier, Étapes d’ITER | à la première occasion | toutes les villes | règle | open etape | iter, watch, after |
| `placement` | Relier ITER à la région | Chantier, Étape en cours | à la première occasion | toutes les villes | règle | open etape | iter, watch, after |
| `recu` | Livré, arrivé, reçu | Chantier, Étape en cours | à la première occasion | toutes les villes | règle | open etape | iter, watch, after |
| `pays` | Les pays partenaires | Chantier, Partenaires ; Monde, Partenaires | à la première occasion | toutes les villes | règle | open pays | iter, watch, after |
| `fretligne` | Une ligne, deux sens | Monde, Fret ; line ; cargo ; Chantier, Partenaires ; Monde, Partenaires | dans l’aide | toutes les villes | règle | open fret | market, watch, nations |
| `carte` | Toute la région | build | à la première occasion | toutes les villes | règle | shelf rues | market, watch, nations |
| `voisins` | Les maires voisins | Monde, Villes voisines | à la première occasion | toutes les villes | règle | open voisins | market, watch, nations |
| `besoins` | Besoin, souhait, condition | Gérer, Ville, Population et emplois ; lots | dans l’aide | toutes les villes | règle | open habitants | town, services, life |
| `emplois` | Emplois et métiers | Gérer, Ville, Population et emplois ; building | à la première occasion | dès que la ville en a | exemple de la ville | open habitants | town, services, life |
| `immeubles` | Les immeubles | lots ; Gérer, Ville, Population et emplois | à la première occasion | dès que la ville en a | exemple de la ville | open habitants | town, services, life |
| `confort` | Souhaits et rues commerçantes | lots ; shops ; Gérer, Ville, Population et emplois | à la première occasion | dès que la ville en a | exemple de la ville | shelf rues | town, services, life |
| `voies` | Rue, avenue, rue piétonne | build ; Gérer, Ville, Mobilité | à la première occasion | toutes les villes | exemple de la ville | shelf rues | town, services, life |
| `foret` | La forêt repousse | build ; building | à la première occasion | dès que la ville en a | exemple de la ville | layers | economy, boost, regions |
| `distance` | Distance aux entrepôts | Gérer, Économie, Stocks et flux ; building | à la première occasion | dès que la ville en a | exemple de la ville | open stocks | economy, boost, regions |
| `accords` | Trois engagements différents | Gérer, Économie, Commandes clients ; Chantier, Partenaires | dans l’aide | toutes les villes | règle | open contrats | market, economy |
| `essais` | Les essais d’ITER | Chantier, Exploitation d’ITER | à la première occasion | dès que la ville en a | exemple de la ville | open iter | iter, watch, after |
| `demonter` | Démonter ITER | Chantier, Exploitation d’ITER | à la première occasion | toutes les villes | règle | open iter | iter, watch, after |
| `reconvertir` | Former les équipes du chantier | Chantier, Exploitation d’ITER | à la première occasion | dès que la ville en a | exemple de la ville | open iter | iter, watch, after |
| `centrales` | Centrales des pays | Chantier, Projets | à la première occasion | dès que la ville en a | exemple de la ville | open projets | nations, grands (lot-e à lot-g) |
| `entreprises` | Jeunes entreprises | Chantier, Entreprises | à la première occasion | toutes les villes | règle | open starts | nations, grands (lot-e à lot-g) |
| `programmes` | Partager entre les programmes | Chantier, Grands programmes ; grand | à la première occasion | dès que la ville en a | exemple de la ville | open grands | nations, grands (lot-e à lot-g) |
| `lunaire` | L’autonomie de la base | Chantier, Grands programmes ; grand | à la première occasion | dès que la ville en a | exemple de la ville | open grands | nations, grands (lot-e à lot-g) |

## Familles de bâtiments

Chaque fiche montre les nombres propres au bâtiment ; le « ? » ouvre les sujets de sa famille.

| Famille | Bâtiments | Sujets |
|---|---|---|
| maisons | 2 | Faire venir des habitants ; Souhaits et rues commerçantes ; Les immeubles |
| vivres | 3 | Lire une usine ; Trouver les matières |
| extraction | 15 | Trouver les matières ; Lire une usine ; Un bâtiment qui pollue |
| industrie | 24 | Lire une usine ; Distance aux entrepôts ; Un bâtiment qui pollue |
| artisanat | 21 | Souhaits et rues commerçantes ; Lire une usine |
| courant | 12 | Le courant ; Le vent ; Le soir |
| reserve | 3 | Le courant ; L’eau |
| eau | 2 | L’eau |
| dechets | 1 | Les déchets |
| entretien | 1 | L’entretien |
| public | 7 | Faire venir des habitants ; Le bonheur |
| stockage | 2 | Le surplus et l’entrepôt ; Distance aux entrepôts |
| voyageurs | 2 | Bouger en ville ; À toi de tracer |
| fret | 8 | Une ligne, deux sens ; Le marché |
| recherche | 5 | La recherche ; Les arbres de recherche |
| installations | 4 | Partager entre les programmes ; Démonter ITER |
| loisirs | 7 | Le bonheur |
| monuments | 8 | Le bonheur ; L’air |
| expos | 12 | Les contrats ; Le bonheur |
| objets | 42 | Les contrats |
| pays | 23 | Les pays partenaires ; Une ligne, deux sens |

## Écrans

| Écran | Sujets |
|---|---|
| Gérer, Ville, Population et emplois | Faire venir des habitants ; Comment vit ta ville ; Les quatre types d’habitants ; Des quartiers pour chaque type ; Le bonheur ; L’air ; Besoin, souhait, condition ; Emplois et métiers ; Les immeubles ; Souhaits et rues commerçantes |
| Gérer, Ville, Réseaux et services | L’air ; L’eau ; Le courant ; Les déchets ; L’entretien |
| Gérer, Ville, Électricité | Le courant ; Le soir ; Le vent ; La coupure |
| Gérer, Ville, Mobilité | Bouger en ville ; À toi de tracer ; Rue, avenue, rue piétonne |
| Gérer, Ville, Conseil et lois | Le conseil |
| Gérer, Économie, Budget | L’argent |
| Gérer, Économie, Stocks et flux | Trouver les matières ; Stock et solde par minute ; Le surplus et l’entrepôt ; La réserve ; Distance aux entrepôts |
| Gérer, Économie, Acheter et vendre | La réserve ; Le commerce ; Le marché |
| Gérer, Économie, Commandes clients | Les contrats ; Trois engagements différents |
| Gérer, Bâtiments, Tous les bâtiments | Lire une usine |
| Gérer, Bâtiments, Directeurs de filière | Confier une filière |
| Gérer, Bâtiments, Responsables | Confier une filière |
| Gérer, Journal, Missions | Les missions ; Les évènements |
| Gérer, Journal, Mini-jeux | aucun : chaque jeu montre sa règle avant de commencer |
| Gérer, Journal, Alertes | Les alertes |
| Gérer, Journal, Nouveautés | aucun : l’écran est lui-même une explication |
| Chantier, Étape en cours | Pas encore de chantier ; Le chantier ; Relier ITER à la région ; Livré, arrivé, reçu |
| Chantier, Exploitation d’ITER | Les essais d’ITER ; Démonter ITER ; Former les équipes du chantier |
| Chantier, Projets | Centrales des pays |
| Chantier, Grands programmes | Partager entre les programmes ; L’autonomie de la base |
| Chantier, Entreprises | Jeunes entreprises |
| Chantier, Partenaires | Les pays partenaires ; Une ligne, deux sens ; Trois engagements différents |
| Chantier, Étapes d’ITER | Le chantier |
| Monde, Partenaires | Les pays partenaires ; Une ligne, deux sens |
| Monde, Fret | Une ligne, deux sens |
| Monde, Villes voisines | Les maires voisins |
| Monde, Lieux | aucun : liste de villes à visiter, expliquée sur la page |

## Matières

Les 74 matières partagent la même fiche : disponible, produit, utilisé, durée du stock, cause d'un manque, améliorations, chaîne.
