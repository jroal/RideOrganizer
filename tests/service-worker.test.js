const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

function worker() {
  const handlers = {};
  const stores = new Map();
  let fetchResponse = 'network page';
  let installed = false;
  let claimed = false;

  class Request {
    constructor(input, options = {}) {
      this.url = typeof input === 'string' ? input : input.url;
      this.mode = input.mode;
      this.method = input.method;
      this.cache = options.cache;
    }
  }

  const caches = {
    async open(name) {
      if (!stores.has(name)) {
        const entries = new Map();
        stores.set(name, {
          entries,
          async addAll(requests) {
            for (const request of requests) entries.set(request.url, 'cached shell');
          },
          async match(request) {
            return entries.get(typeof request === 'string' ? request : request.url);
          },
          async put(request, response) {
            entries.set(request.url, response);
          }
        });
      }
      return stores.get(name);
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); }
  };
  const self = {
    location: { origin: 'https://example.test' },
    clients: { async claim() { claimed = true; } },
    async skipWaiting() { installed = true; },
    addEventListener(type, handler) { handlers[type] = handler; }
  };
  const context = {
    self, caches, Request, console,
    fetch: async (request) => {
      if (fetchResponse instanceof Error) throw fetchResponse;
      return fetchResponse;
    }
  };
  vm.runInNewContext(readFileSync(join(__dirname, '../sw.js'), 'utf8'), context);

  async function dispatch(type, request) {
    let result;
    handlers[type]({
      request,
      waitUntil(promise) { result = promise; },
      respondWith(promise) { result = promise; }
    });
    return result;
  }

  return {
    caches, stores, dispatch,
    setFetchResponse(value) { fetchResponse = value; },
    get installed() { return installed; },
    get claimed() { return claimed; }
  };
}

test('installation only depends on the local app shell', async () => {
  const sw = worker();
  await sw.dispatch('install');
  const cache = await sw.caches.open('ride-organizer-pwa-v4');
  assert.deepEqual([...cache.entries.keys()], ['./', './index.html', './manifest.json']);
  assert.equal(sw.installed, true);
});

test('navigation prefers the network and falls back to the offline shell', async () => {
  const sw = worker();
  await sw.dispatch('install');
  const request = { method: 'GET', mode: 'navigate', url: 'https://example.test/' };
  assert.equal(await sw.dispatch('fetch', request), 'network page');
  sw.setFetchResponse(new Error('offline'));
  assert.equal(await sw.dispatch('fetch', request), 'cached shell');
});

test('activation removes only old RideOrganizer caches', async () => {
  const sw = worker();
  await sw.caches.open('ride-organizer-pwa-v3');
  await sw.caches.open('ride-organizer-pwa-v4');
  await sw.caches.open('another-app');
  await sw.dispatch('activate');
  assert.deepEqual(await sw.caches.keys(), ['ride-organizer-pwa-v4', 'another-app']);
  assert.equal(sw.claimed, true);
});

test('successfully loaded opaque QR scripts are cached for offline use', async () => {
  const sw = worker();
  const request = {
    method: 'GET',
    mode: 'no-cors',
    url: 'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js'
  };
  const response = { status: 0, type: 'opaque', clone() { return this; } };
  sw.setFetchResponse(response);
  assert.equal(await sw.dispatch('fetch', request), response);
  sw.setFetchResponse(new Error('offline'));
  assert.equal(await sw.dispatch('fetch', request), response);
});
