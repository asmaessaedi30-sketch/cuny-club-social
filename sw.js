// CUNY SPS Club Social Hub Service Worker (PWA Offline Support)
const CACHE_NAME = 'cuny-club-social-hub-v7';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './club-social-hub-mark.svg',
  './apple-touch-icon.png',
  './icons/pwa-192x192.png',
  './icons/pwa-512x512.png',
  './icons/maskable-icon-512x512.png'
];

// Install: Cache core assets and activate immediately
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS).catch(() => {
        // Continue even if some assets fail to pre-cache
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate: Clean up old cache versions and claim clients
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Network-first for fresh dynamic content, falling back to cache when offline
self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Authentication callbacks and API traffic must always reach the network.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') ||
      ['code', 'error', 'error_code'].some((key) => url.searchParams.has(key))) return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Cache successful static and document responses
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Offline fallback from cache
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          // If HTML page request and not in cache, fallback to root index
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html') || caches.match('./');
          }
        });
      })
  );
});
