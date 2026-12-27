const CACHE_NAME = 'basris-bar-v11';
const ASSETS = [
  './',
  './index.html',
  './stil.css',
  './icerik.js',
  './dil.js',
  './motor.js',
  './efekt.js',
  './zaman.js',
  './siparis.js',
  './bar.js',
  './manifest.json'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('basris-bar-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  const url = new URL(e.request.url);
  const appFile = e.request.mode === 'navigate' || /\.(js|css|html|json)$/.test(url.pathname);
  const get = async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(e.request);
    const network = async () => {
      const response = await fetch(e.request);
      if (response.ok) await cache.put(e.request, response.clone()).catch(() => {});
      return response;
    };
    if (appFile) {
      try { return await network(); } catch { return cached || (e.request.mode === 'navigate' ? await cache.match('./index.html') : null) || Response.error(); }
    }
    return cached || await network().catch(() => Response.error());
  };
  e.respondWith(get());
});
