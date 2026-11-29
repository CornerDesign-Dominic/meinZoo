const cacheName = 'meinzoo-v31';
const files = ['./', './index.html', './app.js', './game.js', './wildlife.js', './zoo-view.js', './animal-poses.js', './park.js', './style.css', './manifest.webmanifest',
  './assets/icon.png', ...['forest', 'dry', 'savanna', 'booth', 'trees', 'rocks', 'entrance', 'paving',
    'woodland', 'desert', 'acacia', 'guest-rust', 'guest-teal', 'guest-ochre', 'habitat-log', 'habitat-den', 'habitat-acacia'].map(kind => './assets/park-' + kind + '.webp'), './assets/icon-512.png', './assets/forest-scene.webp', './assets/dry-scene.webp', './assets/savanna-scene.webp', './assets/forest-overhead.webp', './assets/dry-overhead.webp', './assets/savanna-overhead.webp', './assets/forest-overhead-mobile.webp', './assets/dry-overhead-mobile.webp', './assets/savanna-overhead-mobile.webp',
  ...['small', 'medium', 'large', 'stand'].map(size => './assets/park-row-' + size + '.webp'),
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
