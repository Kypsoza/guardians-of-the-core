# Ancien jeu (archivé le 26/12/2026)


Jeu incrémental de production en vue isométrique, façon tycoon mobile, dans l'univers
d'ITER (Cadarache). On exploite des gisements (fer, cuivre, sable, eau, niobium,
tungstène, lithium) avec des collecteurs qu'on améliore par niveaux, on relie mines et
usines par des véhicules (chariot, camionnette, camion) puis des convoyeurs (3 paliers),
et on livre acier, béton, bobines, divertors et combustibles pour assembler le tokamak
jusqu'au premier plasma. Contrats des 7 membres d'ITER, incidents aléatoires, carte
différente à chaque cycle, et prestige (Savoir de fusion) pour recommencer plus fort.

**Jouer** : https://kypsoza.github.io/guardians-of-the-core/ (GitHub Pages, avec le son).
Version de test sur Claude : https://claude.ai/artifact/8FKXcXcBAXDdUfBwmTb75f (sans son).
Code de cette version : branche
[`claude/project-thread-garv3f`](https://github.com/Kypsoza/guardians-of-the-core/tree/claude/project-thread-garv3f).

- Code du jeu : `js/main.js` (interface) et `js/game/` (données, carte, simulation,
  rendu PixiJS, tutoriel, son). PixiJS 8 est embarqué dans `vendor/`.
- Sprites : originaux dans `assets/img2/`, versions préparées (WebP, ancrages dans
  `manifest.json`, véhicules découpés par sens) dans `assets/v2/`.
- L'ancien prototype (city-builder rogue-lite, abandonné le 18/12/2026) est archivé
  dans `archive/v1/`.

Le design complet (GDD) vit dans le Claude Doc du projet :
https://claude.ai/artifact/SBoePKeYomYCXK5obMXZCX

## Stack

- **Frontend** : HTML/JS vanilla (modules ES), rendu WebGL avec PixiJS 8, aucun bundler.
  Hébergé sur GitHub Pages.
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

## État actuel : prototype jouable du Confinement I

- **Boucle** : Noyau Toroïdal + 8 bâtiments (Habitat, Anneaux, Tour de Refroidissement,
  Laboratoire, Silo, Serre, Mémorial, Atelier de Recyclage) débloqués par palier, sur des
  emplacements limités (anneau 1 : 12 cases, anneau 2 : 20 cases à acheter).
- **Énergie / Instabilité** : l'Instabilité dérive de plus en plus vite (horloge de fusion),
  Surcharge du Noyau (×2,5 Énergie, ×3 Instabilité), Dernier Recours une fois par génération.
- **Collapse → génération suivante** : flash « supernova douce », Testament scientifique,
  Ruines récupérables, arbre de Savoir Résiduel, compteur de 12 générations, Demande
  Mondiale à atteindre, Bilan de lignée et conversion en Éclats de Fusion.
- **Rogue-lite** : modificateurs de site, pioche de 3 plans, 7 événements aléatoires, shifts.
- **Difficultés** Facile / Difficile / Très difficile. Hors-ligne à 50 %, série de connexion.

Équilibrage dans `js/data.js`. Sprites détourés (fond magenta retiré) dans
`assets/sprites/` à partir des originaux de `assets/img/`. Ajoute `?debug` à l'URL pour
exposer `window.__gotc` (état, simulation, rendu) dans la console.

Didacticiel guidé au premier lancement (rejouable depuis le menu) et astuces contextuelles.

Pas encore fait : anglais, Objectifs du Site / défis quotidiens, spécialisations
d'ingénieurs, fusion de bâtiments, routes inter-générations, musique, Confinement II.

## Licence

Projet personnel de Bastien.
