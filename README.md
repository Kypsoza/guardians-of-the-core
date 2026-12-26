# Guardians of the Core

Jeu de gestion en 3D : une ville provençale, son économie et la construction d'ITER, jusqu'au premier plasma et après.

| Adresse | Contenu |
| --- | --- |
| https://kypsoza.github.io/guardians-of-the-core/ | Le jeu, copie de `dev/` faite par `dev/tools/publier.sh` |
| https://kypsoza.github.io/guardians-of-the-core/dev/ | La version en développement |
| https://kypsoza.github.io/guardians-of-the-core/ancien/ | L'ancien jeu (PixiJS), archivé dans `ancien/` le 26/12/2026 |

Ne modifie jamais les fichiers du jeu à la racine : change `dev/`, teste, puis lance `sh dev/tools/publier.sh`. Le jeu et sa version dev partagent les mêmes parties enregistrées. Une partie avancée dans `dev/` doit donc toujours s'ouvrir à la racine : publie les deux ensemble quand le format des parties change.

Le détail technique est dans `dev/README.md`. Le design (GDD) : https://claude.ai/artifact/RvdVdpnFBJhAozai9XZKT5

`db/` et `worker/` servaient à l'ancien jeu. Un prototype plus ancien est dans `archive/v1/`.
