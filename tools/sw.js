/* 讓詞典沒有網路時也打得開。只存詞典本身的檔案，不攔同步，也不攔 jw.org 的影片 */
const CACHE = 'signdict-{V}', FILES = ['./', 'style.css?v={V}', 'config.js?v={V}', 'jw.js?v={V}', 'cloud.js?v={V}', 'signs.js?v={V}', 'cat.js?v={V}', 'app.js?v={V}', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
// 同一個網址底下還有別的網站，只清掉自己的舊版本
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('signdict-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const save = (req, r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); } return r; };
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // 網頁和新詞清單：有網路就拿最新的，沒有才用存著的
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => save('./', r)).catch(() => caches.match('./', { cacheName: CACHE })));
  if (u.pathname.includes('/packs/')) return e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => save(e.request, r)).catch(() => caches.match(e.request)));
  e.respondWith(caches.match(e.request, { cacheName: CACHE }).then((hit) => hit || fetch(e.request).then((r) => save(e.request, r))));
});
