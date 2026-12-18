const CACHE_NAME = 'allpath-shell-v2';
const APP_SHELL = [
  './',
  './index.html',
  './accessibility.js',
  './backend-config.js',
  './manifest.webmanifest',
  './icons/allpath.svg'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Network-first so updates reach users; cache is only an offline fallback.
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok && /\.(html|js|webmanifest|svg)$|\/$/.test(url.pathname)) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') {
        return (await caches.match('./index.html')) || Response.error();
      }
      throw error;
    }
  })());
});
