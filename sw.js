const CACHE_NAME = 'aafb-v11';
const ASSETS = [
  '/Al-Ahmed-Fishing-Boat/',
  '/Al-Ahmed-Fishing-Boat/index.html',
  '/Al-Ahmed-Fishing-Boat/ui/anek-latin.woff2',
  '/Al-Ahmed-Fishing-Boat/ui/anek-latin-ext.woff2',
  '/Al-Ahmed-Fishing-Boat/tap.html',
  '/Al-Ahmed-Fishing-Boat/tap.webmanifest',
  '/Al-Ahmed-Fishing-Boat/tap-192.png',
  '/Al-Ahmed-Fishing-Boat/tap-512.png'
];

self.addEventListener('install', function(e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(ASSETS);
    })
  );
});

self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; })
            .map(function(k) { return caches.delete(k); })
      );
    }).then(function() { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Tap log: open at once from this device, even with weak or no signal, and update in the background
  if (new URL(e.request.url).pathname.endsWith('/tap.html')) {
    var fresh = fetch(e.request, { cache: 'no-cache' }).then(function(res) {
      if (!res.ok) return res;
      var copy = res.clone();
      return caches.open(CACHE_NAME).then(function(c) { return c.put('/Al-Ahmed-Fishing-Boat/tap.html', copy); }).then(function() { return res; });
    });
    e.waitUntil(fresh.catch(function() {}));
    e.respondWith(caches.match('/Al-Ahmed-Fishing-Boat/tap.html').then(function(hit) { return hit || fresh; }));
    return;
  }
  // Network-first for the app page itself (always get latest version)
  if (e.request.mode === 'navigate' || e.request.url.endsWith('index.html')) {
    e.respondWith(
      fetch(e.request).then(function(res) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function(c) { c.put(e.request, copy); });
        return res;
      }).catch(function() {
        return caches.match(e.request);
      })
    );
    return;
  }
  // Cache-first for everything else (fonts, icons)
  e.respondWith(
    caches.match(e.request).then(function(cached) {
      return cached || fetch(e.request);
    })
  );
});
