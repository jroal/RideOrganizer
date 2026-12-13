const CACHE_NAME = 'ride-organizer-pwa-v12';
const CACHE_PREFIX = 'ride-organizer-pwa-';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './vendor/qrcode.min.js',
  './vendor/html5-qrcode.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(ASSETS_TO_CACHE.map(url => new Request(url, { cache: 'reload' })));
      await self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  if (event.request.mode === 'navigate') {
    const requestUrl = new URL(event.request.url);
    const appPath = new URL('./', self.location.href).pathname;
    if (requestUrl.pathname !== appPath && requestUrl.pathname !== `${appPath}index.html`) return;

    event.respondWith(
      fetch(new Request(event.request, { cache: 'no-cache' })).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)));
        }
        return response;
      }).catch(() => caches.open(CACHE_NAME).then(cache => cache.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cachedResponse = await cache.match(event.request);
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request)
        .then(async (networkResponse) => {
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            event.request.url.startsWith(self.location.origin + '/')
          ) {
            try {
              await cache.put(event.request, networkResponse.clone());
            } catch (err) {
              console.warn('Could not cache resource:', err);
            }
          }
          return networkResponse;
        });
    })
  );
});
