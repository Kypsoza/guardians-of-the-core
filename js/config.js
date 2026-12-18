// Valeurs PUBLIQUES uniquement (clé publiable / IDs de projet). Rien ici ne doit jamais
// être une clé secrète : la clé serveur Stack Auth (ssk_...) ne doit JAMAIS apparaître
// dans ce dépôt — elle vit uniquement dans les secrets du Worker Cloudflare, si/quand un
// jour une opération serveur en a besoin (actuellement non utilisée par le jeu).

export const CONFIG = Object.freeze({
  // Neon Data API (REST, compatible PostgREST) — lecture/écriture de la sauvegarde.
  NEON_DATA_API_URL: 'https://ep-fragrant-hall-bjjolwce.apirest.c-3.eu-west-2.aws.neon.tech/guardians/rest/v1',

  // Stack Auth (fournisseur Neon Auth) — authentification du joueur.
  STACK_PROJECT_ID: '910803fa-dff0-48d0-b9f9-2440a8c4739d',
  STACK_PUBLISHABLE_CLIENT_KEY: 'pck_h660155znx5pta99qasa78jtn7hhp081wm2b1z2986z6r',
  STACK_API_BASE: 'https://api.stack-auth.com/api/v1',

  // Renseigné une fois le Worker Cloudflare déployé (voir worker/README.md).
  // Tant que c'est vide, les fonctionnalités IA (musique/contenu généré) sont désactivées
  // sans bloquer le reste du jeu.
  GEMINI_PROXY_URL: 'https://guardians-of-the-core-gemini-proxy.bmercier-bm.workers.dev',

  // Clé locale utilisée pour stocker la session (access/refresh token) dans localStorage.
  AUTH_STORAGE_KEY: 'gotc_auth_session_v1',
  // Clé locale utilisée comme filet de sécurité hors-ligne / joueur non connecté.
  LOCAL_SAVE_KEY: 'gotc_local_save_v1',
});
