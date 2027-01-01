const VERSION = 'v3.2';
const CACHE = `pipal-${VERSION}`;
const ASSETS = [
  '/', '/manifest.json', '/icon.svg', '/app.js',
  '/core/plugin.js', '/core/registry.js', '/core/keys.js', '/core/store.js', '/core/dom.js', '/core/settings.js', '/core/editor.js',
  '/plugins/spotify.js', '/plugins/plejd.js', '/plugins/facetime.js',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS.map(url => new Request(url, { cache: 'no-cache' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data?.type === 'GET_VERSION') {
    event.source.postMessage({ type: 'VERSION', version: VERSION });
  }
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cached => cached ?? fetch(event.request))
  );
});
