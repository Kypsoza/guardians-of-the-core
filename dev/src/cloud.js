// Sauvegarde en ligne, facultative : une copie de chaque partie dans le dossier privé du jeu, sur le Google Drive du joueur.
// La partie locale reste la référence : une panne en ligne ne bloque jamais le jeu et n'efface rien.
import * as Store from './core/save.js';
import { HOME } from './core/base.js';

const CLIENT = '817431960820-bdsm2o0heo7si95ihipogql15eoafgef.apps.googleusercontent.com';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const API = 'https://www.googleapis.com/drive/v3/files'; const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
/** Petit serveur (server/sauvegarde.js) qui renouvelle la connexion. Sans lui, Google demande un geste au joueur chaque heure. */
const SERVER = 'https://guardians-sauvegarde.bmercier-bm.workers.dev';
const LIMIT = 20000; // une synchronisation plus longue est abandonnée : un téléphone en veille peut laisser une demande sans réponse
const NEW = 120; // secondes : une partie plus courte ne vaut pas une question

/** Que faire d'une partie, selon ce qui a changé depuis la dernière synchronisation : 'none', 'push', 'pull' ou 'ask'. */
export function decide(local, remote, md5, last) {
  if (!remote) return local ? 'push' : 'none'; if (!local) return 'pull'; if (local.sum === remote.sum) return 'none';
  if (last) { const here = local.sum !== last.sum; const there = md5 !== last.md5; if (!there) return here ? 'push' : 'none'; if (!here) return 'pull'; }
  const c = Store.compare(local, remote); if (c === 'left') return 'push'; if (c === 'right') return 'pull';
  if ((local.summary?.time || 0) < NEW) return 'pull'; if ((remote.summary?.time || 0) < NEW) return 'push'; return 'ask';
}
const merged = (a, b) => { const o = { ...a.seen }; for (const [k, n] of Object.entries(b.seen || {})) o[k] = Math.max(o[k] || 0, n); return o; };

export function createCloud({ store = Store, get = Store.prefs.get, set = Store.prefs.set, net = (...a) => fetch(...a), now = Date.now, onChange = () => {}, beforePull = () => {}, limit = LIMIT, tag = HOME.cloud } = {}) {
  const mem = { on: false, token: '', until: 0, box: '', last: {}, ...(get('cloud') || {}) }; const state = { on: mem.on, busy: false, paused: false, err: '', at: mem.at || 0 };
  const keep = () => set('cloud', mem); const tell = (o) => { Object.assign(state, o); onChange(state); }; const oops = (code) => Object.assign(new Error(code), { code });
  let server = null; // le petit serveur répond-il ?

  // --- Connexion
  const script = () => (globalThis.google?.accounts?.oauth2 ? Promise.resolve() : (script.p ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = () => { script.p = null; no(oops('reseau')); }; document.head.append(s); })));
  /** À appeler dès que le bouton est visible : la fenêtre de Google doit s'ouvrir dans le même geste que le toucher. */
  async function prepare() { const up = server === null ? net(SERVER).then((r) => r.ok).catch(() => false).then((v) => { server = v; }) : null; await Promise.all([script().catch(() => {}), up]); }
  const post = async (path, body, signal) => { const r = await net(SERVER + path, { method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (r.status === 401) throw oops('expire'); if (!r.ok) throw oops('reseau'); return r.json(); };
  const accept = (r) => { mem.token = r.access; mem.until = now() + (r.expires - 60) * 1000; if (r.box) mem.box = r.box; mem.on = true; keep(); };
  function popup() {
    return new Promise((ok, no) => {
      const o = google.accounts.oauth2; const base = { client_id: CLIENT, scope: SCOPE, error_callback: (e) => no(oops(e.type === 'popup_closed' ? 'ferme' : 'fenetre')) }; const bad = (r) => r.error || !o.hasGrantedAllScopes(r, SCOPE);
      if (server) o.initCodeClient({ ...base, ux_mode: 'popup', callback: (r) => (bad(r) ? no(oops('refus')) : post('/code', { code: r.code }).then(ok, no)) }).requestCode();
      else o.initTokenClient({ ...base, prompt: mem.on ? '' : 'select_account', callback: (r) => (bad(r) ? no(oops('refus')) : ok({ access: r.access_token, expires: Number(r.expires_in) })) }).requestAccessToken();
    });
  }
  async function connect() { tell({ busy: true, err: '' }); try { if (!globalThis.google?.accounts?.oauth2) await prepare(); if (!globalThis.google?.accounts?.oauth2) throw oops('reseau'); accept(await popup()); tell({ on: true, busy: false, paused: false }); return true; } catch (e) { tell({ busy: false, err: e.code || 'reseau' }); return false; } }
  function disconnect() { Object.assign(mem, { on: false, token: '', until: 0, box: '', last: {}, at: 0 }); keep(); tell({ on: false, busy: false, paused: false, err: '', at: 0 }); }
  async function token(signal, fresh = false) {
    if (!fresh && mem.token && now() < mem.until) return mem.token; if (!mem.box) throw oops('expire'); if (signal?.aborted) throw oops('reseau');
    const r = await post('/renew', { box: mem.box }, signal); if (!mem.on) throw oops('expire'); accept(r); return mem.token; // déconnecté pendant l'attente : on n'y revient pas
  }

  // --- Google Drive
  async function call(url, opt = {}, signal, again = true) {
    const r = await net(url, { ...opt, signal, headers: { ...opt.headers, Authorization: `Bearer ${await token(signal)}` } });
    if (r.status === 401 && again) { mem.until = 0; return call(url, opt, signal, false); } if (r.status === 401) throw oops('expire'); if (r.status === 403) throw oops('refus'); if (!r.ok) throw oops('reseau'); return r;
  }
  const files = async (signal) => { const out = {}; const r = await (await call(`${API}?spaces=appDataFolder&pageSize=100&orderBy=modifiedTime&fields=files(id,name,md5Checksum)`, {}, signal)).json(); for (const f of r.files || []) if (f.name.startsWith(tag)) out[f.name.slice(tag.length).replace(/\.json$/, '')] = f; return out; };
  async function push(key, env, file, signal) {
    const body = JSON.stringify(env); let r;
    if (file) r = await call(`${UPLOAD}/${file.id}?uploadType=media&fields=id,md5Checksum`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body }, signal);
    else { const cut = 'gotc5partie'; r = await call(`${UPLOAD}?uploadType=multipart&fields=id,md5Checksum`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${cut}` }, body: `--${cut}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify({ name: `${tag}${key}.json`, parents: ['appDataFolder'] })}\r\n--${cut}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${cut}--` }, signal); }
    const { md5Checksum } = await r.json(); if (mem.on) mem.last[key] = { md5: md5Checksum, sum: env.sum };
  }
  async function pull(key, env, md5, signal) { if (signal?.aborted) throw oops('reseau'); beforePull(key); const r = await store.write(key, env); if (r.error) throw oops('place'); mem.last[key] = { md5, sum: env.sum }; }
  async function one(key, file, signal) {
    const local = await store.read(key); const last = mem.last[key]; if (!local && !file) return { key, did: 'none' };
    if (file && last && file.md5Checksum === last.md5 && local) { if (local.sum === last.sum) return { key, did: 'none' }; await push(key, local, file, signal); return { key, did: 'push' }; }
    const remote = file ? await (await call(`${API}/${file.id}?alt=media`, {}, signal)).json() : null; if (remote) try { store.open(remote); } catch (e) { throw oops(e.message === 'version' ? 'maj' : 'abime'); }
    const did = decide(local, remote, file?.md5Checksum, last); if (did === 'push') await push(key, local, file, signal); if (did === 'pull') await pull(key, remote, file.md5Checksum, signal);
    if (did === 'none' && remote) mem.last[key] = { md5: file.md5Checksum, sum: local.sum }; return { key, did, local, remote, file };
  }
  let chain = Promise.resolve(); const alone = (fn) => { const p = chain.then(fn); chain = p.catch(() => {}); return p; };
  /** Une demande sans réponse ne doit jamais retenir les suivantes : au bout de `limit`, elle est abandonnée. */
  async function timed(outer, fn) {
    const stop = new AbortController(); const cut = () => stop.abort(); if (outer?.aborted) cut(); outer?.addEventListener('abort', cut, { once: true });
    const timer = setTimeout(cut, limit); try { return await fn(stop.signal); } finally { clearTimeout(timer); outer?.removeEventListener('abort', cut); }
  }
  /** Synchronise ces parties. Renvoie ce qui a été fait pour chacune ; [] si la connexion manque. */
  const sync = (keys, outer) => alone(() => timed(outer, async (signal) => {
    if (!mem.on) return []; tell({ busy: true, err: '' }); const out = [];
    try { const all = await files(signal); for (const k of keys) { if (!mem.on) return out; out.push(await one(k, all[k], signal)); } if (!mem.on) return out; mem.at = now(); keep(); tell({ busy: false, paused: false, at: mem.at }); } catch (e) { if (!mem.on) return out; keep(); tell({ busy: false, paused: e.code === 'expire', err: e.code === 'expire' ? '' : e.code || 'reseau' }); }
    return out;
  }));
  /** Deux parties ont avancé chacune de leur côté : le joueur a choisi celle qu'il garde. L'autre reste dans la copie précédente de l'appareil. */
  const resolve = (ask, side) => alone(() => timed(null, async (signal) => {
    tell({ busy: true, err: '' });
    try { const seen = merged(ask.local, ask.remote); if (side === 'remote') await pull(ask.key, { ...ask.remote, seen }, ask.file.md5Checksum, signal); else { const local = (await store.read(ask.key)) || ask.local; await push(ask.key, { ...local, seen: merged(local, ask.remote) }, ask.file, signal); } mem.at = now(); keep(); tell({ busy: false, at: mem.at }); return true; } catch (e) { tell({ busy: false, paused: e.code === 'expire', err: e.code === 'expire' ? '' : e.code || 'reseau' }); return false; }
  }));
  return { state, prepare, connect, disconnect, sync, resolve };
}
