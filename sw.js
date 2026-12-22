// App shell: network first, cache fallback (fresh when online, opens offline). Supabase calls are never cached.
const VERSION = '1.8.0';
const CACHE = 'hamitbach-' + VERSION;
const SHELL = ['./', 'index.html', 'app.js', 'config.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'vendor/supabase.js', 'vendor/marked.js', 'vendor/purify.js', 'vendor/html2canvas.min.js', 'vendor/jspdf.min.js'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const fromCache = () => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()));
  const net = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; });
  // opening the app on a weak signal: after 3 seconds show the saved copy (the fresh one still lands in the cache)
  const slow = e.request.mode === 'navigate' ? new Promise((ok) => setTimeout(() => fromCache().then((r) => (r && r.ok ? ok(r) : null)), 3000)) : new Promise(() => {});
  e.respondWith(Promise.race([net, slow]).catch(fromCache));
});
