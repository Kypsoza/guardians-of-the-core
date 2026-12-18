/**
 * Worker Cloudflare — proxy sécurisé vers l'API Gemini.
 *
 * Rôle : garder la clé API Gemini côté serveur (jamais dans le code du jeu, qui est
 * public sur GitHub Pages). Le jeu appelle ce Worker, qui ajoute la clé et relaie la
 * requête à Google, puis renvoie la réponse telle quelle.
 *
 * Variable d'environnement attendue (jamais commitée — voir README.md de ce dossier) :
 *   GEMINI_API_KEY : clé API Gemini (https://aistudio.google.com/apikey)
 *
 * Origine(s) autorisée(s) à appeler ce Worker, à ajuster une fois le jeu déployé :
 *   ALLOWED_ORIGIN : ex. "https://kypsoza.github.io"
 */

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

function corsHeaders(origin, allowedOrigin) {
  const allow = !allowedOrigin || origin === allowedOrigin ? origin ?? '*' : 'null';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const headers = corsHeaders(origin, env.ALLOWED_ORIGIN);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers });
    }

    if (!env.GEMINI_API_KEY) {
      return new Response('GEMINI_API_KEY manquante côté Worker', { status: 500, headers });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response('JSON invalide', { status: 400, headers });
    }

    // Le jeu envoie { model, payload } ; payload est transmis tel quel au endpoint
    // generateContent de Gemini pour ce modèle.
    const model = typeof body.model === 'string' ? body.model : 'gemini-2.5-flash';
    const upstream = await fetch(
      `${GEMINI_API_BASE}/models/${encodeURIComponent(model)}:generateContent?key=${env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body.payload ?? {}),
      }
    );

    const responseBody = await upstream.text();
    return new Response(responseBody, {
      status: upstream.status,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  },
};
