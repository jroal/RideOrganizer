const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function worker({ network, entries = {} }) {
  const handlers = {};
  const stores = new Map(Object.entries(entries).map(([name, values]) => [name, new Map(Object.entries(values))]));
  const installedUrls = [];
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    open: async (name) => {
      if (!stores.has(name)) stores.set(name, new Map());
      return {
        put: async (key, value) => stores.get(name).set(key, value),
        match: async (key) => stores.get(name).get(key),
        addAll: async (requests) => installedUrls.push(...requests.map(request => request.url))
      };
    },
    match: async (key) => {
      for (const store of stores.values()) {
        if (store.has(key)) return store.get(key);
      }
    }
  };
  const self = {
    location: { origin: 'https://example.test', href: 'https://example.test/RideOrganizer/sw.js' },
    clients: { claim() {} },
    skipWaiting() {},
    addEventListener: (name, handler) => { handlers[name] = handler; }
  };
  class Request {
    constructor(request, options) {
      if (typeof request === 'string') this.url = request;
      else Object.assign(this, request);
      Object.assign(this, options);
    }
  }
  vm.runInNewContext(fs.readFileSync('sw.js', 'utf8'), { self, caches, fetch: network, Promise, Request, URL, console });
  return { handlers, stores, installedUrls };
}

test('installation precaches the app shell and vendored QR libraries from this origin', async () => {
  const app = worker({ network: async () => { throw new Error('unavailable'); } });
  let installation;
  app.handlers.install({ waitUntil: (promise) => { installation = promise; } });
  await installation;
  assert.deepEqual(app.installedUrls, [
    './',
    './index.html',
    './manifest.json',
    './vendor/qrcode.min.js',
    './vendor/html5-qrcode.min.js'
  ]);
});

test('navigation uses the network and updates the offline page', async () => {
  const fresh = { ok: true, clone() { return this; } };
  const app = worker({
    network: async () => fresh,
    entries: { 'ride-organizer-pwa-v14': { './index.html': 'old page' } }
  });
  const pending = [];
  let response;
  app.handlers.fetch({
    request: { method: 'GET', mode: 'navigate', url: 'https://example.test/RideOrganizer/' },
    respondWith: (promise) => { response = promise; },
    waitUntil: (promise) => pending.push(promise)
  });
  assert.equal(await response, fresh);
  await Promise.all(pending);
  assert.equal(app.stores.get('ride-organizer-pwa-v14').get('./index.html'), fresh);
});

test('navigation falls back to the offline page when the network fails', async () => {
  const app = worker({
    network: async () => { throw new Error('offline'); },
    entries: { 'ride-organizer-pwa-v14': { './index.html': 'offline page' } }
  });
  let response;
  app.handlers.fetch({
    request: { method: 'GET', mode: 'navigate', url: 'https://example.test/RideOrganizer/' },
    respondWith: (promise) => { response = promise; },
    waitUntil() {}
  });
  assert.equal(await response, 'offline page');
});

test('non-app pages do not replace the offline app shell', () => {
  const app = worker({ network: async () => {} });
  let intercepted = false;
  app.handlers.fetch({
    request: { method: 'GET', mode: 'navigate', url: 'https://example.test/RideOrganizer/UsersManual.html' },
    respondWith: () => { intercepted = true; },
    waitUntil() {}
  });
  assert.equal(intercepted, false);
});

test('activation removes only obsolete RideOrganizer caches', async () => {
  const app = worker({
    network: async () => {},
    entries: { 'ride-organizer-pwa-v10': {}, 'ride-organizer-pwa-v11': {}, 'ride-organizer-pwa-v13': {}, 'ride-organizer-pwa-v14': {}, 'another-app': {} }
  });
  let activation;
  app.handlers.activate({ waitUntil: (promise) => { activation = promise; } });
  await activation;
  assert.deepEqual([...app.stores.keys()], ['ride-organizer-pwa-v14', 'another-app']);
});
