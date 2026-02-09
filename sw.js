const CACHE = 'dream-v1';
const ASSETS = ['./index.html', './style.css', './app.js', './manifest.json',
  'https://unpkg.com/dexie@3/dist/dexie.min.js'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(ASSETS))
));

self.addEventListener('fetch', e => e.respondWith(
  caches.match(e.request).then(r => r || fetch(e.request))
));
