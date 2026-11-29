const cacheName = 'meinzoo-v60';
const files = ['./', './index.html', './app.js', './game.js', './wildlife.js', './zoo-view.js', './pixel-zoo.js', './visitors.js', './visitor-poses.js', './style.css', './office-ux.css', './wiki-ux.css', './enclosure-ux.css', './manifest.webmanifest',
  './assets/pixel-visitor-up.webp', './assets/pixel-visitor-down.webp', './assets/pixel-visitor-back.webp',
  './assets/fonts/bree-serif.woff2', './assets/fonts/pixelify-sans.woff2',
  './assets/icon.png', './assets/icon-512.png', './assets/ui-walkway-sign.webp',
  ...['zoo', 'wiki', 'office', 'back', 'coin', 'token', 'star', 'guests', 'calendar'].map(name => './assets/ui-' + name + '.webp'),
  ...['entrance', 'stand', 'empty', 'lion', 'fox', 'meerkat', 'path', 'grass', 'horizon', 'midground'].map(name => './assets/pixel-' + name + '.webp'),
  ...['fox', 'meerkat', 'lion'].flatMap(kind => ['./assets/' + kind + '-wiki.webp', './assets/' + kind + '-range.webp',
    ...[0, 1, 2].map(frame => './assets/pixel-' + kind + '-pose-' + frame + '.webp')]),
  ...['lioness', 'lion-cub'].flatMap(kind => [0, 1, 2].map(frame => './assets/pixel-' + kind + '-pose-' + frame + '.webp')),
  ...[0, 1, 2].map(frame => './assets/pixel-cashier-' + frame + '.webp'),
  ...[0, 1, 2, 3].map(frame => './assets/pixel-visitor-' + frame + '.webp')];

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
