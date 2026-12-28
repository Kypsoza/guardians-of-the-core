#!/bin/sh
# Copie la version dev à l'adresse principale (racine du dépôt). Les fichiers de la racine ne se modifient jamais à la main.
set -e
cd "$(dirname "$0")/../.."
[ -f ancien/index.html ] || { echo "l'ancien jeu doit d'abord être dans ancien/"; exit 1; }
rm -rf version.json fichiers.json index.html sw.js manifest.webmanifest css src assets vendor infos
node dev/tools/version.mjs
cp -R dev/index.html dev/sw.js dev/manifest.webmanifest dev/css dev/src dev/assets dev/vendor dev/infos .
sed -i 's/<title>[^<]*<\/title>/<title>Guardians of the Core<\/title>/' index.html
# L'identifiant reprend celui de l'ancien jeu installé : son icône ouvre le nouveau.
sed -i 's/"Guardians of the Core V5 (dev)"/"Guardians of the Core"/; s/"Guardians dev"/"Guardians"/; s/"id": ".\/"/"id": ".\/index.html"/' manifest.webmanifest
grep -q '"short_name": "Guardians"' manifest.webmanifest && grep -q '<title>Guardians of the Core</title>' index.html
node dev/tools/version.mjs . # le manifeste de l'adresse principale : son canal n'est pas celui de DEV
echo "racine : $(sed -n "s/.*VERSION = '\([^']*\)'.*/\1/p" src/core/data.js)"
