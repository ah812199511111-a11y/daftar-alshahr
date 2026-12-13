/* دفتر الشهر — نسخة المسار الجديد: HTML من الشبكة الأول، الأصول من الكاش */
var CACHE = 'daftar-v8';
var FILES = [
  './', 'index.html', 'manifest.webmanifest', 'version.json',
  'assets/config.js', 'assets/store.js', 'assets/ui.js', 'assets/screens1.js', 'assets/screens2.js',
  'assets/app.css', 'assets/fonts.css',
  'assets/fonts/cairo-arabic-93eb79.woff2', 'assets/fonts/cairo-latin-e06377.woff2', 'assets/fonts/cairo-latin-ext-39475a.woff2',
  'icons/icon-192-v2.png', 'icons/icon-512-v2.png', 'icons/apple-touch-icon-v2.png', 'icons/favicon-v2.svg'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES).catch(function () { });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) {
  if (e.data === 'skip-waiting') self.skipWaiting();
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.url.indexOf('http') !== 0) return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  if (/\/version\.json$/.test(url.pathname)) return; /* من الشبكة على طول */

  /* التنقل (HTML): الشبكة الأول عشان أي تحديث يبان، والكاش لو مفيش نت */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) { return hit || caches.match('index.html') || caches.match('./'); });
      })
    );
    return;
  }

  /* الأصول: الكاش الأول (سريع وأوفلاين)، وبنحدّثها في الخلفية */
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) {
        fetch(req).then(function (res) {
          if (res && res.status === 200 && res.type === 'basic') caches.open(CACHE).then(function (c) { c.put(req, res); });
        }).catch(function () { });
        return hit;
      }
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return caches.match('index.html'); });
    })
  );
});
