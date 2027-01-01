// LFHS Academic Hub - Offline Service Worker (Network-first for pages/code/data, SWR for static assets, network-only for APIs & PDFs)
const CACHE_NAME = 'lfhs-cache-v62';
const APP_SHELL = [
  '/',
  '/antigravity',
  '/about',
  '/404',
  '/styles/tokens.css',
  '/styles/components.css',
  '/styles/motion.css',
  '/styles/about.css',
  '/styles/universe.css',
  '/styles/guides.css',
  '/styles/refresh.css',
  '/styles/ai.css',
  '/media/lfhs-ad-poster.jpg',
  '/lib/store.js',
  '/lib/a11y.js',
  '/lib/mockexam.js',
  '/data/exam-rules.json',
  '/js/hero.js',
  '/js/app.js',
  '/data/pdfs.js',
  '/data/study-data.json',
  '/egg.js',
  '/pictures/campus.webp',
  '/pictures/campus-icon-192.webp',
  '/pictures/campus-icon-512.webp',
  '/pictures/icon-512.png',
  '/pictures/campus-maskable-512.png',
  '/pictures/apple-touch-icon.png',
  '/pictures/favicon.svg',
  '/pictures/favicon-192.png',
  '/manifest.webmanifest'
];

// Easter-egg games are large (about 1.3 MB). They are NOT downloaded on install; they are cached the first time they are opened
// (see the navigate handler) or when the student taps "Prepare for offline".
const GAME_PAGES = ['/vanguard', '/hall-runner', '/aethervane', '/hall-runner-3d.js'];
const SHELL_PAGES = ['/', '/antigravity', '/about', '/404'];
const NAV_TIMEOUT_MS = 4000;   // on a very slow connection, show the cached copy of a page after this long
const HARD_TIMEOUT_MS = 15000; // abort stalled network fetches so sockets do not hang indefinitely

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_SHELL);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((k) => k.startsWith('lfhs-cache-') && k !== CACHE_NAME).map((k) => caches.delete(k))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const port = event.ports && event.ports[0];
  const reply = (data) => { if (port) port.postMessage(data); };

  if (event.data && event.data.type === 'PREPARE_OFFLINE') {
    event.waitUntil(
      caches.open(CACHE_NAME)
        .then((cache) => cache.addAll(APP_SHELL).then(() => Promise.all(GAME_PAGES.map((u) => cache.add(u).catch(() => {})))))
        .then(() => reply({ ok: true }))
        .catch((error) => reply({ ok: false, error: error && error.message ? error.message : 'Cache preparation failed.' }))
    );
    return;
  }

  if (event.data && event.data.type === 'CHECK_OFFLINE') {
    event.waitUntil(
      caches.open(CACHE_NAME)
        .then((cache) => Promise.all(APP_SHELL.map((url) => cache.match(url))))
        .then((entries) => reply({ ok: true, ready: entries.every(Boolean), cached: entries.filter(Boolean).length, total: APP_SHELL.length }))
        .catch((error) => reply({ ok: false, error: error && error.message ? error.message : 'Cache check failed.' }))
    );
  }
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Network-only for all /api/ calls, non-GET requests, Range requests, PDFs, and remote manifest.json
  if (
    url.pathname.startsWith('/api/') ||
    event.request.method !== 'GET' ||
    event.request.headers.has('range') ||
    url.pathname.toLowerCase().endsWith('.pdf') ||
    url.pathname.toLowerCase().endsWith('/manifest.json')
  ) {
    return;
  }

  // Network-first for HTML navigation. Successful responses refresh the cached copy; if the network is offline, or slower than
  // NAV_TIMEOUT_MS and a cached copy exists, the cached copy is shown instead.
  if (event.request.mode === 'navigate') {
    const path = url.pathname;
    const cacheable = path === '/' || SHELL_PAGES.indexOf(path) !== -1 || GAME_PAGES.indexOf(path) !== -1;
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const hardTimer = ctl ? setTimeout(() => ctl.abort(), HARD_TIMEOUT_MS) : null;
    const network = fetch(event.request, ctl ? { signal: ctl.signal } : undefined).then((res) => {
      if (hardTimer) clearTimeout(hardTimer);
      if (cacheable && res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        const putP = caches.open(CACHE_NAME).then((cache) => cache.put(path, copy)).catch(() => {});
        event.waitUntil(putP);
      }
      return res;
    }, (err) => {
      if (hardTimer) clearTimeout(hardTimer);
      throw err;
    });
    event.waitUntil(network.then(() => {}, () => {}));
    event.respondWith(
      new Promise((resolve, reject) => {
        let timer = null, settled = false;
        const done = (fn) => (val) => { if (timer) clearTimeout(timer); if (!settled) { settled = true; fn(val); } };
        network.then(done(resolve), done(reject));
        if (cacheable) {
          timer = setTimeout(() => {
            caches.open(CACHE_NAME).then((cache) => cache.match(path)).then((hit) => { if (hit && !settled) { settled = true; resolve(hit); } }).catch(() => {});
          }, NAV_TIMEOUT_MS);
        }
      }).catch(() => {
        return caches.open(CACHE_NAME).then((cache) =>
          cache.match(path).then((byPath) => byPath || cache.match(event.request).then((requestedPage) => requestedPage || cache.match('/') || new Response(
            'LFHS Academic Hub is unavailable offline. Reconnect and try again.',
            { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } }
          )))
        );
      })
    );
    return;
  }

  // First-party code and data (scripts, styles, catalog, egg.js) are network-first, so a new index.html is never paired with stale cached
  // scripts. Offline, or on a very slow connection (NAV_TIMEOUT_MS), the cached copy is used.
  if (url.origin === self.location.origin && (url.pathname === '/egg.js' || /^\/(js|styles|lib|data)\//.test(url.pathname))) {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const hardTimer = ctl ? setTimeout(() => ctl.abort(), HARD_TIMEOUT_MS) : null;
    const network = fetch(event.request, ctl ? { signal: ctl.signal } : undefined).then((res) => {
      if (hardTimer) clearTimeout(hardTimer);
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        const putP = caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        event.waitUntil(putP);
      }
      return res;
    }, (err) => {
      if (hardTimer) clearTimeout(hardTimer);
      throw err;
    });
    event.waitUntil(network.then(() => {}, () => {}));
    event.respondWith(
      new Promise((resolve, reject) => {
        let timer = null, settled = false;
        const done = (fn) => (val) => { if (timer) clearTimeout(timer); if (!settled) { settled = true; fn(val); } };
        network.then(done(resolve), done(reject));
        timer = setTimeout(() => { caches.match(event.request).then((hit) => { if (hit && !settled) { settled = true; resolve(hit); } }).catch(() => {}); }, NAV_TIMEOUT_MS);
      }).catch(() => caches.match(event.request).then((hit) => hit || Response.error()))
    );
    return;
  }

  // Stale-while-revalidate for successful same-origin and CORS static assets.
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request);
      const fetchPromise = fetch(event.request).then(async (networkRes) => {
        if (networkRes && networkRes.status === 200 && (networkRes.type === 'basic' || networkRes.type === 'cors')) {
          try { await cache.put(event.request, networkRes.clone()); } catch (err) {
            // A full/unsupported cache must not prevent the network response from loading.
          }
        }
        return networkRes;
      }).catch(() => cached || Response.error());
      event.waitUntil(fetchPromise.then(() => {}, () => {}));
      return cached || fetchPromise;
    })
  );
});
