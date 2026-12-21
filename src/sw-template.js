// Service worker GREENPATTES Scan — généré au build (voir vite.config.js).
const VERSION = '__VERSION__';
const CACHE = 'gp-scan-' + VERSION;
const PRECACHE = __PRECACHE__;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('gp-scan-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // API externes : pas de cache ici (cache applicatif dédié)
  if (req.mode === 'navigate') {
    // Page : réseau d'abord, cache si hors ligne
    event.respondWith(fetch(req).catch(() => caches.match('./', { ignoreVary: true })));
    return;
  }
  if (url.pathname.endsWith('/rappels.json') || url.pathname.endsWith('/greenpattes.json')) {
    // Rappels officiels et catalogue : réseau d'abord (mis à jour chaque nuit), cache si hors ligne
    event.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreVary: true })));
    return;
  }
  if (/\/classements\/.*\.json$/.test(url.pathname)) {
    // Classements : copie affichée aussitôt, mise à jour en arrière-plan pour la fois suivante
    event.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreVary: true }).then((hit) => {
      const reseau = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; });
      if (!hit) return reseau;
      event.waitUntil(reseau.catch(() => {}));
      return hit;
    })));
    return;
  }
  // Fichiers de l'appli : cache d'abord
  event.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
