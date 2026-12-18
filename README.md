# Guardians of the Core

City-builder incrémental rogue-lite librement inspiré d'ITER. Chaque run ("génération")
fait grandir un complexe de fusion nucléaire autour d'un Noyau Toroïdal ; un collapse
remet le site à zéro mais transmet du savoir à la génération suivante. Le compte à
rebours méta ("Confinements") transforme la boucle en véritable incrémental sans fin.

Le design complet (GDD) vit dans le Claude Doc du projet :
https://claude.ai/artifact/SBoePKeYomYCXK5obMXZCX

## Stack

- **Frontend** : HTML/JS vanilla, rendu Canvas isométrique 2.5D, aucun framework/bundler
  (fidèle au choix du GDD : simple à maintenir en solo). Hébergé sur GitHub Pages.
- **Compte + sauvegarde cloud** : [Neon](https://neon.com) — Postgres serverless, avec
  Neon Auth (Stack Auth) pour les comptes et le Neon Data API (REST, type PostgREST)
  pour lire/écrire la sauvegarde directement depuis le navigateur, sécurisé par Row-Level
  Security.
- **Worker Cloudflare** : proxy qui sécurise l'appel à l'API Gemini (génération de
  musique/contenu IA) sans exposer la clé API côté client. Voir `worker/README.md`.

## Démarrer en local

Aucune compilation nécessaire. Sers le dossier avec n'importe quel serveur statique, par
exemple :

```bash
npx serve .
# ou
python3 -m http.server 8080
```

Puis ouvre `http://localhost:8080`.

## Infrastructure déjà provisionnée

- **Projet Neon** : `guardians-of-the-core` (région `aws-eu-west-2`, Londres — région la
  plus proche disponible de Toulouse, `eu-west-3` Paris n'étant pas proposée).
- **Neon Auth** (fournisseur Stack Auth) activé sur la base `guardians`.
- **Neon Data API** actif à l'URL présente dans `js/config.js` (valeurs publiques
  uniquement — la clé serveur secrète n'est jamais commitée et vit uniquement dans la
  config du Worker Cloudflare, en variable d'environnement chiffrée).
- Table `public.saves` (une ligne par joueur, état de jeu en JSONB) protégée par des
  politiques RLS qui n'autorisent chaque joueur qu'à lire/écrire sa propre sauvegarde.
  Schéma complet dans `db/schema.sql`.

## Structure du projet

```
index.html          Page principale (canvas + HUD + modale de connexion)
css/style.css        Palette bleu électrique/cyan + accents orange doré, UI mobile
js/config.js         Valeurs publiques Neon (Data API URL, clé publiable Stack Auth)
js/auth.js           Compte joueur (inscription/connexion/déconnexion via Stack Auth)
js/save.js           Chargement/sauvegarde du JSONB de partie via le Neon Data API
js/state.js          Modèle d'état de jeu (ressources, compteur de générations, etc.)
js/render.js         Rendu Canvas isométrique (grille circulaire, Noyau, bâtiments)
js/loop.js           Boucle de jeu (shifts, horloge de fusion, avantage de connexion)
js/main.js           Point d'entrée, câble le tout ensemble
db/schema.sql         SQL du schéma Neon (tables + RLS), pour reproductibilité
worker/gemini-proxy.js  Source du Worker Cloudflare (proxy sécurisé vers l'API Gemini)
worker/wrangler.toml    Config wrangler pour déployer le Worker
worker/README.md        Instructions de déploiement (2 minutes, à faire une fois)
```

## État actuel

Ceci est le squelette technique du projet (infrastructure + boucle de jeu minimale),
posé pour démarrer le développement. Les 20 mécaniques, 14 bâtiments, 17 événements et
systèmes complémentaires du GDD restent à implémenter itérativement par-dessus cette
base. L'intégration Stack Auth utilise directement son API REST (pas de SDK à
installer, cohérent avec le choix "vanilla sans bundler") ; si tu préfères utiliser leur
SDK JS plus tard, le fichier `js/auth.js` isole tout l'échange réseau à un seul endroit.

## Licence

Projet personnel de Bastien.
