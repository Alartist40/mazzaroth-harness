// Mazzaroth Offline App-Shell Service Worker
const CACHE_NAME = 'mazzaroth-shell-v1';
const SHELL_ASSETS = [
    '/',
    '/index.html',
    '/css/app.css',
    '/js/app.js',
    '/js/api.js',
    '/js/sections.js',
    '/js/galaxy.js',
    '/js/i18n.js',
    '/js/hex_layers.js',
    '/assets/kids-taxonomy.json'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    // Never intercept API calls, PMTiles range requests, or cross-origin traffic
    if (url.origin !== self.location.origin) return;
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/maps/') || req.headers.has('range')) return;

    event.respondWith(
        fetch(req)
            .then((resp) => {
                if (resp && resp.status === 200 && resp.type === 'basic') {
                    const clone = resp.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
                }
                return resp;
            })
            .catch(() => caches.match(req))
    );
});
