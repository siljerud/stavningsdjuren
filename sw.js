// Service worker: cachar appen så att den fungerar offline.
// Höj VERSION när filer ändras, så hämtas den nya versionen.
const VERSION = 'v3';
const CACHE = 'ordquiz-' + VERSION;
const FILES = [
  './', 'index.html', 'style.css', 'app.js', 'engine.js', 'speech.js', 'animals.js', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...Array.from({ length: 10 }, (_, i) => `words/level${String(i + 1).padStart(2, '0')}.js`),
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Nätverk först (så uppdateringar syns direkt), cache som reserv offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
