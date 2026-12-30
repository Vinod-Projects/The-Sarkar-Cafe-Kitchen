/* Shows offline.html when a page cannot be reached. Nothing else is stored,
   so the menu, prices and orders always come fresh from the server. */
const CACHE = 'sarkar-offline-1', PAGE = '/offline', KEEP = [PAGE, '/css/style.css', '/js/config.js', '/js/common.js', '/images/wordmark.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(KEEP.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') return e.respondWith(fetch(r).catch(async () => await caches.match(PAGE) || Response.error()));
  if (!KEEP.includes(u.pathname)) return;
  e.respondWith(fetch(r).then(res => {      // keep the offline page's own files up to date
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(u.pathname, copy)).catch(() => {})); }
    return res;
  }).catch(async () => await caches.match(u.pathname) || Response.error()));
});
