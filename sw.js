/* IEM — Indica Electric Map · service worker (gerado por scripts/build-sw.mjs) */
const VERSION = '3e7df738b13f';
const BASE = '/indica-electric-maps';
const SHELL = `iem-app-${VERSION}`;
const DATA = 'iem-dados';
const PRECACHE = ["/indica-electric-maps/404.html","/indica-electric-maps/404/","/indica-electric-maps/__next.__PAGE__.txt","/indica-electric-maps/__next._full.txt","/indica-electric-maps/__next._tree.txt","/indica-electric-maps/_next/static/QAQldgQ7CkBJUtiwJkAMV/_buildManifest.js","/indica-electric-maps/_next/static/QAQldgQ7CkBJUtiwJkAMV/_clientMiddlewareManifest.js","/indica-electric-maps/_next/static/QAQldgQ7CkBJUtiwJkAMV/_ssgManifest.js","/indica-electric-maps/_next/static/chunks/08ttfj81-47mu.js","/indica-electric-maps/_next/static/chunks/09lgyggnhjlha.js","/indica-electric-maps/_next/static/chunks/0cz1d0mv5g_q7.js","/indica-electric-maps/_next/static/chunks/0lts9xydxd0pg.js","/indica-electric-maps/_next/static/chunks/1-m0f0jv13r9u.css","/indica-electric-maps/_next/static/chunks/1h8b4hxpkl0gv.js","/indica-electric-maps/_next/static/chunks/1w6sh-r1qhfiy.js","/indica-electric-maps/_next/static/chunks/286kg0x8_0ddm.js","/indica-electric-maps/_next/static/chunks/2ajrq9u--kz3h.js","/indica-electric-maps/_next/static/chunks/2x7iss54qz7cy.css","/indica-electric-maps/_next/static/chunks/37ux7yg4q_1bo.js","/indica-electric-maps/_next/static/chunks/3bkzexv6-zc7f.js","/indica-electric-maps/_next/static/chunks/3fntmmi971322.js","/indica-electric-maps/_next/static/chunks/turbopack-2t3dlw7dcthz4.js","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-400-normal.1ob51yn_zh4f3.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-400-normal.2c9g56gofrre8.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-500-normal.2r3_h99a4p2o6.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-500-normal.3j8b5jptl4nhr.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-600-normal.0h3aaz4315ad-.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-600-normal.1bd0br_i69opa.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-700-normal.18feapymqwhbh.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-700-normal.2l5m2m6-3_1r7.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-ext-400-normal.3-2s2qyqt5syo.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-ext-400-normal.39u3dp1q8vt28.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-ext-500-normal.37y6j4asgn87a.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-ext-500-normal.42ydqmu-69p6e.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-ext-600-normal.0hanpnpn3ki-v.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-ext-600-normal.33q0gwxfwkcq9.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-ext-700-normal.1dpp22a693y_f.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-cyrillic-ext-700-normal.2j0n2wowgjqls.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-greek-400-normal.1d6bt9ufqnym6.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-greek-400-normal.20ztly1_og8qv.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-greek-500-normal.0k99vu2yejv84.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-greek-500-normal.2kq1zw7ns-90j.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-greek-600-normal.17-3491c_tfac.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-greek-600-normal.1mkps5wbbyo2a.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-greek-700-normal.0y4gpqeqws6yv.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-greek-700-normal.2nhbs3yj9gl6i.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-400-normal.19i24--p24z3r.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-400-normal.1xf5nwxyfigak.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-500-normal.14sc3d7sk_zzh.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-500-normal.2i4a1iuj6lbvw.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-600-normal.2ovda_azncp9b.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-600-normal.2wn5p1s7u3utm.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-700-normal.3cj1z__33gk9h.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-700-normal.43_h0be0oa3u4.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-ext-400-normal.1d956-ol9h5w9.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-ext-400-normal.2wkl6p2bjtdkj.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-ext-500-normal.1h2_ral94l6aj.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-ext-500-normal.1zyjrbr0w_u4w.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-ext-600-normal.00ca59z0uilzq.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-ext-600-normal.0a5-aslyj_wbq.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-ext-700-normal.14ri_qndij_e8.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-latin-ext-700-normal.22pgwkr6js0ec.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-vietnamese-400-normal.3nx5do2g1gg_d.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-vietnamese-400-normal.41bcgzntq2c9e.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-vietnamese-500-normal.14rtxflq2gk6f.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-vietnamese-500-normal.38exv3t7tju-g.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-vietnamese-600-normal.3hxpyk-en1__5.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-vietnamese-600-normal.3i-6fz_bx7yta.woff","/indica-electric-maps/_next/static/media/ibm-plex-sans-vietnamese-700-normal.18eestevoqzwv.woff2","/indica-electric-maps/_next/static/media/ibm-plex-sans-vietnamese-700-normal.1_rj7yg1pulj1.woff","/indica-electric-maps/_next/static/media/layers-2x.23wrxu3xxu9-i.png","/indica-electric-maps/_next/static/media/layers.3muxcl8sz6330.png","/indica-electric-maps/_next/static/media/marker-icon.1le94j_pe_ih1.png","/indica-electric-maps/_not-found/__next._full.txt","/indica-electric-maps/_not-found/__next._not-found.__PAGE__.txt","/indica-electric-maps/_not-found/__next._tree.txt","/indica-electric-maps/_not-found/","/indica-electric-maps/_not-found/index.txt","/indica-electric-maps/brand/apple-touch-icon.png","/indica-electric-maps/brand/icon-192.png","/indica-electric-maps/brand/icon-512.png","/indica-electric-maps/brand/iem-icon-white.svg","/indica-electric-maps/brand/iem-icon.svg","/indica-electric-maps/brand/iem-logo-white.svg","/indica-electric-maps/brand/iem-logo.svg","/indica-electric-maps/favicon.ico","/indica-electric-maps/","/indica-electric-maps/index.txt","/indica-electric-maps/manifest.webmanifest"];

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
