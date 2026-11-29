const cacheName = 'meinzoo-v36';
const files = ['./', './index.html', './app.js', './game.js', './wildlife.js', './zoo-view.js', './animal-poses.js', './park.js', './style.css', './manifest.webmanifest',
  './assets/icon.png', './assets/icon-512.png',
  ...['rust', 'teal', 'ochre'].map(color => './assets/park-guest-' + color + '.webp'),
  ...['entrance', 'stand', 'empty', 'meerkat', 'fox', 'lion'].map(name => './assets/zoo-scene-' + name + '.webp'),
  ...['fox', 'meerkat', 'lion'].flatMap(kind => ['alert', 'curious', 'resting', 'withdrawn'].map(pose =>
    './assets/' + kind + '-pose-' + pose + '.webp')),
  ...['fox', 'meerkat', 'lion'].flatMap(kind => ['./assets/' + kind + '-game.webp', './assets/' + kind + '-wiki.webp', './assets/' + kind + '-range.webp', './assets/' + kind + '-sprite.webp'])];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('meinzoo-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).catch(async () => {
    const cached = await caches.match(event.request);
    if (cached) return cached;
    if (event.request.mode === 'navigate') return caches.match('./index.html');
    return Response.error();
  }));
});

self.addEventListener('message', event => {
  if (event.data === 'ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});
