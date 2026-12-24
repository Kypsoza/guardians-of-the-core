// Petit serveur de connexion (Cloudflare Worker « guardians-sauvegarde »).
// Il échange le code donné par Google contre une connexion durable et la renouvelle. Il ne voit jamais les parties et n'enregistre rien :
// la clé durable est chiffrée puis rendue au navigateur, seul ce serveur sait la rouvrir.
// Un seul réglage : le secret GOOGLE_SECRET (code secret du client Google), à coller dans Cloudflare, jamais dans le dépôt.
const ORIGIN = 'https://kypsoza.github.io';
const CLIENT = '817431960820-bdsm2o0heo7si95ihipogql15eoafgef.apps.googleusercontent.com';
const HEAD = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store', Vary: 'Origin' };
const say = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...HEAD, 'Content-Type': 'application/json' } });
const b64 = (u) => btoa(String.fromCharCode(...u)); const raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function boxKey(secret) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`gotc-v5 boite ${secret}`)); return crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']); }
async function close(secret, text) { const iv = crypto.getRandomValues(new Uint8Array(12)); const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await boxKey(secret), new TextEncoder().encode(text)); return `${b64(iv)}.${b64(new Uint8Array(d))}`; }
async function open(secret, box) { const [iv, d] = box.split('.').map(raw); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await boxKey(secret), d)); }
const google = (env, fields) => fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: CLIENT, client_secret: env.GOOGLE_SECRET, ...fields }) });

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEAD });
    if (req.method === 'GET') return say(env.GOOGLE_SECRET ? 200 : 503, { ok: !!env.GOOGLE_SECRET });
    if (req.method !== 'POST' || req.headers.get('Origin') !== ORIGIN || !req.headers.get('Content-Type')?.startsWith('application/json')) return say(403, { error: 'origine' });
    if (!env.GOOGLE_SECRET) return say(503, { error: 'secret' });
    const text = await req.text(); if (text.length > 8000) return say(413, { error: 'taille' });
    let body; try { body = JSON.parse(text); } catch { return say(400, { error: 'format' }); }
    const path = new URL(req.url).pathname; let r;
    if (path === '/code' && typeof body?.code === 'string') r = await google(env, { grant_type: 'authorization_code', code: body.code, redirect_uri: ORIGIN });
    else if (path === '/renew' && typeof body?.box === 'string') { let key; try { key = await open(env.GOOGLE_SECRET, body.box); } catch { return say(401, { error: 'expire' }); } r = await google(env, { grant_type: 'refresh_token', refresh_token: key }); }
    else return say(404, { error: 'chemin' });
    if (r.status === 400) return say(401, { error: 'expire' }); if (!r.ok) return say(502, { error: 'google' });
    const j = await r.json(); return say(200, { access: j.access_token, expires: j.expires_in, box: j.refresh_token ? await close(env.GOOGLE_SECRET, j.refresh_token) : undefined });
  },
};
