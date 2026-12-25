// Mode avion de la version de développement : réseau d'abord, copie locale en secours.
// Ne touche qu'à ses propres caches : le jeu actuel partage la même adresse d'origine.
const PREFIX = 'gotc-v5-dev-'; const CACHE = `${PREFIX}23`;
const FILES = ['./', 'index.html', 'css/game.css', 'manifest.webmanifest', 'vendor/three.module.min.js', 'assets/models.json', 'assets/nunito.woff2', 'assets/icon-192.png', ...['data', 'world', 'economy', 'commands', 'save', 'goals', 'i18n', 'trials', 'chapters', 'texts7', 'texts8', 'texts9', 'texts10', 'texts11', 'texts12', 'levels', 'power', 'market', 'exports', 'missions', 'town', 'tests'].map((f) => `src/core/${f}.js`), ...['geo', 'buildings', 'scene', 'thumbs'].map((f) => `src/view/${f}.js`), 'src/ui/icons.js', 'src/ui/panels.js', 'src/ui/city.js', 'src/ui/power.js', 'src/ui/levels.js', 'src/ui/market.js', 'src/ui/worldmap.js', 'src/ui/after.js', 'src/ui/notebook.js', 'src/ui/finale.js', 'src/ui/guide.js', 'src/ui/tour.js', 'src/ui/advice.js', 'src/ui/faces.js', 'src/ui/music.js', 'src/update.js', 'src/cloud.js', 'src/main.js', ...['debut', 'pays', 'anneau', 'plasma', 'apres', 'reconversion', 'villes', 'releve'].map((f) => `assets/tests/${f}.json`), ...['build', 'click', 'coin', 'done', 'error', 'ok'].map((f) => `assets/sfx/${f}.mp3`)];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith(PREFIX) && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.cache === 'no-store' || e.request.cache === 'reload') return; // vérification ou mise à jour demandée par le joueur
  // no-cache : chaque fichier est revalidé, une nouvelle version n'est donc jamais mélangée à l'ancienne
  e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then((r) => { if (r.ok && r.status === 200) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || Response.error())));
});
