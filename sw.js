// v7: prefer fresh network responses; retain an offline copy.
const PREFIX = 'history150-' + self.registration.scope + '-';
const CACHE = PREFIX + 'v7';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const INDEX = new URL('./index.html', self.registration.scope).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(path => new Request(new URL(path, self.registration.scope), {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(req, {cache:'no-store'});
      if (response.ok) {
        try { await cache.put(req, response.clone()); } catch (_) {}
        return response;
      }
      if (response.status < 500) return response;
      throw new Error('Server unavailable');
    } catch (_) {
      return (await cache.match(req, {ignoreSearch:true})) || (req.mode === 'navigate' ? await cache.match(INDEX) : undefined) || Response.error();
    }
  })());
});
