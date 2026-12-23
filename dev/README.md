# Guardians of the Core V5 (version de développement)

Nouvelle base du jeu selon le GDD V5.1. Ce dossier est autonome : il n'utilise aucun fichier du jeu actuel et peut être déplacé tel quel dans un autre dépôt.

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
| `src/main.js` | Relie le tout : boucle, gestes, enregistrement |
| `tests` | Tests automatiques |
| `tools` | Préparation des modèles 3D et joueur automatique |

Règles à garder : le calcul avance par pas fixes d'une seconde et ne dépend pas de l'affichage ; les camions sont décoratifs, la production est livrée par le calcul ; tout changement de format de sauvegarde passe par `migrate` dans `save.js`.

Les données du joueur utilisent leurs propres noms (`gotc5_`, base `gotc-v5`). La sauvegarde du jeu actuel n'est jamais ouverte ni modifiée : on regarde seulement si elle existe, pour offrir le cadeau de départ.

## Contenus tiers

- Modèles 3D : Kenney et KayKit (CC0), regroupés par `tools/pack-models.py`. Les autres pièces sont dessinées par le code.
- Sons : Kenney (CC0). Musique : composition originale jouée en direct par `src/ui/music.js`.
- Police Nunito : SIL Open Font License 1.1.
- Three.js 0.170 : MIT, voir `vendor/LICENSE-three`.
