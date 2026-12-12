const CACHE_NAME = 'ride-organizer-pwa-v4';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json'
];
const QR_LIBRARIES = [
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js',
  'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(ASSETS_TO_CACHE.map((url) => new Request(url, { cache: 'reload' })));
      await self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key.startsWith('ride-organizer-pwa-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(new Request(event.request, { cache: 'no-cache' }))
        .catch(() => caches.open(CACHE_NAME).then((cache) => cache.match('./index.html')))
    );
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(event.request);
    if (cachedResponse) return cachedResponse;

    const response = await fetch(event.request);
    const isQrLibrary = QR_LIBRARIES.includes(event.request.url);
    if ((response.status === 200 || (isQrLibrary && response.type === 'opaque')) &&
        (event.request.url.startsWith(self.location.origin + '/') || isQrLibrary)) {
      try {
        await cache.put(event.request, response.clone());
      } catch (err) {
        console.warn('Could not cache resource:', err);
      }
    }
    return response;
  })());
});
