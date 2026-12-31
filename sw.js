const cacheName = 'meinzoo-v214-0e9d9f4d8f701753';
const files = ['./', './index.html', './app.js', './game.js', './genetics.js', './routes.js', './identity.js', './balance.js', './tours.js', './trading.js', './wildlife.js', './zoo-view.js', './pixel-zoo.js', './habitat-motion.js', './animal-animation.js', './habitat-layouts.js', './visitors.js', './visitor-motion.js', './style.css', './office-ux.css', './wiki-ux.css', './enclosure-ux.css', './manifest.webmanifest',
  './species.css', './species-data.js', './species-rules.js', './species-images.js', './image-versions.js',
  './species-catalog.js', './wiki-page.js', './office-page.js', './finance-page.js', './gastronomy-page.js', './view-helpers.js',
  './assets/ui-statistik.webp', './detail-icons.js', './details.css', './pen-details.css', './office-details.css',
  ...['breeding', 'clock', 'release', 'lock', 'saved', 'death'].map(name => './assets/ui-detail-' + name + '.webp'),
  './tutorial.js', './tutorial-ux.css', './assets/ui-task-book.webp',
  './app-check.js', './cloud-status.js', './cloud-status.css', './cloud-client.js', './account-page.js', './test-grant.js', './account-session.js', './firebase-auth.js', './firebase-config.js',
  './assets/pixel-visitor-atlas.webp',
  './zoo-directory.js', './zoo-directory.css', './zoo-layout.js', './zoo-layout.css', './nursery.css',
  './assets/ui-map-chevron.webp', './assets/ui-checkbox-off.webp', './assets/ui-checkbox-on.webp', './assets/ui-jump-start.webp',
  ...['climate-forest', 'climate-dry', 'climate-savanna', 'status-lc', 'status-vu', 'status-en', 'status-invasive']
    .map(name => './assets/ui-' + name + '.webp'),
  ...['grip', 'food', 'drinks', 'merch'].map(name => './assets/ui-placement-' + name + '.webp'),
  './wood-signs.css', './assets/ui-placement-oak.webp', './assets/ui-placement-birch.webp', './assets/ui-hud-sign-square.webp',
  ...['woman-red', 'woman-green', 'man-green', 'man-blue', 'man-rust', 'child-berry', 'child-mint', 'child-blue', 'child-gold']
    .map(look => './assets/pixel-visitor-' + look + '.webp'),
  './assets/fonts/bree-serif.woff2', './assets/fonts/pixelify-sans.woff2',
  './assets/icon.png', './assets/icon-512.png',
  ...['zoo', 'wiki', 'office', 'back', 'coin', 'token', 'star', 'guests', 'calendar', 'verwaltung', 'tiere', 'forschung', 'automatik', 'info'].map(name => './assets/ui-' + name + '.webp'),
  './assets/ui-shop-design.webp', './assets/ui-shop-area.webp', './assets/ui-action-button.webp', './assets/ui-zoo-layout.webp', './assets/ui-build-enclosure.webp',
  './assets/ui-portrait-frame.webp', './assets/ui-genes.webp', './assets/ui-albino.webp', './assets/ui-settings.webp',
  './assets/ui-diary.webp',
  './assets/ui-animal-market.webp', './assets/ui-animal-holding.webp', './assets/ui-animal-place.webp',
  ...['nursery', 'pens', 'animals', 'stands', 'stand-build', 'finances', 'faq'].map(name => './assets/ui-office-' + name + '.webp'),
  ...['juvenile', 'adult', 'senior', 'pregnant', 'ready', 'recovering'].map(name => './assets/ui-' + name + '.webp'),
  ...['entrance-lion', 'entrance-fox', 'entrance-meerkat', 'empty', 'path', 'grass', 'horizon', 'midground'].map(name => './assets/pixel-' + name + '.webp'),
  './assets/pixel-stand-vendor.webp',
  ...['plush', 'balloons', 'lemonade', 'coffee', 'bakery', 'grill']
    .map(design => './assets/pixel-stand-european-' + design + '.webp'),
  ...[0, 1, 2].map(frame => './assets/pixel-cashier-' + frame + '.webp')];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('meinzoo-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
const authModules=['firebase-app','firebase-auth','firebase-app-check'].map(
  name=>'https://www.gstatic.com/firebasejs/12.5.0/'+name+'.js');
// Nur angeforderte Tierbilder ablegen. Ein voller Cache darf die Anzeige
// des gerade geladenen Bildes nicht verhindern.
async function speciesArtwork(request) {
  const cache = await caches.open(cacheName).catch(() => null);
  const hit = await cache?.match(request).catch(() => null);
  if (hit) return hit;
  const response = await fetch(request);
  if (cache && response.status === 200 && response.headers.get('content-type')?.startsWith('image/')) {
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', event => {
  if(!self.navigator.onLine&&event.request.method==='GET'&&authModules.includes(event.request.url)){
    event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)));
    return;
  }
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (/\/species\/[a-z][a-z0-9_-]*\/images\/[a-z0-9_-]+\.webp$/.test(new URL(event.request.url).pathname)) {
    event.respondWith(speciesArtwork(event.request));
    return;
  }
  event.respondWith(fetch(event.request).catch(async () => {
    const cached = await caches.match(event.request);
    if (cached) return cached;
    if (event.request.mode === 'navigate') return caches.match('./index.html');
    return Response.error();
  }));
});

self.addEventListener('message', event => {
  if(event.data==='CACHE_AUTH_SDK')event.waitUntil(caches.open(cacheName).then(cache=>
    Promise.allSettled(authModules.map(async url=>{if(!await cache.match(url))await cache.add(url)}))));
  if (event.data === 'ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});
