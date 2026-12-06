/* IEM — Indica Electric Map · service worker (gerado por scripts/build-sw.mjs) */
const VERSION = '__VERSION__';
const BASE = '__BASE__';
const SHELL = `iem-app-${VERSION}`;
const DATA = 'iem-dados';
const PRECACHE = __PRECACHE__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('iem-app-') && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request, cacheName, timeoutMs) {
  const cache = await caches.open(cacheName);
  try {
    const res = await Promise.race([
      fetch(request),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), timeoutMs)),
    ]);
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    throw e;
  }
}

async function cacheFirst(request) {
  const hit = await caches.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) (await caches.open(SHELL)).put(request, res.clone());
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE + '/')) return;
  if (url.pathname.startsWith(BASE + '/api/')) return;

  // Páginas: tenta a rede rapidamente; sem sinal, abre a cópia salva
  if (req.mode === 'navigate') {
    event.respondWith(
      networkFirst(req, SHELL, 3500).catch(async () => (await caches.match(BASE + '/')) || Response.error())
    );
    return;
  }
  // Dados dos ativos e da rede: sempre a versão mais nova quando há internet
  if (url.pathname.startsWith(BASE + '/data/')) {
    event.respondWith(networkFirst(req, DATA, 15000));
    return;
  }
  // Demais arquivos do app (JS, CSS, fontes, ícones)
  event.respondWith(cacheFirst(req));
});
