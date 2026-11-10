/*
 * ROAD.rw Service Worker — Offline-first with network fallback.
 *
 * Strategy:
 * - Navigation requests: network-first (fallback to cached index.html for SPA)
 * - Static assets (JS/CSS/images): network-first, cache as offline fallback.
 *   Cache-first was used before, but it served a stale bundle after every
 *   rebuild and the UI never updated until the member cleared site data — the
 *   exact "new design does not appear" symptom. Network-first keeps updates
 *   immediate while still working offline.
 * - API requests: network-only (never cached — the backend owns that data)
 *
 * Version is bumped manually; the browser detects a new SW byte code and
 * triggers the install → activate lifecycle automatically.
 */
const CACHE_VERSION = 'v4';
const STATIC_CACHE = `roadnet-static-${CACHE_VERSION}`;
const NAV_CACHE = `roadnet-nav-${CACHE_VERSION}`;

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((n) => n !== STATIC_CACHE && n !== NAV_CACHE)
          .map((n) => caches.delete(n))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Never cache API / uploads / websocket traffic
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/uploads/') ||
    url.pathname.startsWith('/ws/') ||
    url.protocol === 'ws:' ||
    url.protocol === 'wss:' ||
    request.method !== 'GET' ||
    !url.origin.startsWith(self.location.origin)
  ) {
    return;
  }

  // SPA navigation: network-first, fallback to cached index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(NAV_CACHE).then((c) => c.put(request, clone));
          return response;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Static assets: network-first, cache as offline fallback. Serving the
  // cached copy first meant a rebuilt bundle never reached the member until
  // they cleared storage; network-first makes new builds appear immediately.
  event.respondWith(
    fetch(request)
      .then((response) => {
        const clone = response.clone();
        caches.open(STATIC_CACHE).then((c) => c.put(request, clone));
        return response;
      })
      .catch(() => caches.match(request))
  );
});