# Déploiement du Worker — proxy Gemini

Je ne peux pas déployer ce Worker moi-même depuis cette session (pas d'outil de
déploiement Cloudflare disponible ici). Voici la procédure, environ 2 minutes, à faire
une seule fois.

## 1. Prérequis

- Un compte Cloudflare (gratuit) : https://dash.cloudflare.com/sign-up
- Une clé API Gemini : https://aistudio.google.com/apikey
- Node.js installé sur ta machine

## 2. Déployer

Depuis ce dossier (`worker/`) :

```bash
npx wrangler login          # ouvre le navigateur, connecte ton compte Cloudflare
npx wrangler secret put GEMINI_API_KEY   # colle ta clé Gemini quand demandé
npx wrangler deploy
```

`wrangler deploy` affiche à la fin l'URL du Worker, du type :
`https://guardians-of-the-core-gemini-proxy.<ton-sous-domaine>.workers.dev`

## 3. Brancher le jeu dessus

Ouvre `js/config.js` à la racine du dépôt et colle cette URL dans `GEMINI_PROXY_URL` :

```js
GEMINI_PROXY_URL: 'https://guardians-of-the-core-gemini-proxy.xxx.workers.dev',
```

Commit + push. Le jeu détecte automatiquement que l'URL n'est plus vide.

## 4. Si tu héberges ailleurs que GitHub Pages

Modifie `ALLOWED_ORIGIN` dans `wrangler.toml` pour qu'il corresponde à l'URL réelle du
jeu, puis relance `npx wrangler deploy`.

## Pourquoi un Worker et pas un appel direct depuis le jeu ?

Le jeu est un site statique public (code source visible par n'importe qui). Si la clé
API Gemini était écrite directement dans le JS du jeu, n'importe qui pourrait la copier
et l'utiliser à ta place, sur ton quota. Le Worker la garde côté serveur et ne laisse
passer que les requêtes venant du jeu lui-même (`ALLOWED_ORIGIN`).
