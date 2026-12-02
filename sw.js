/* Service worker sederhana: jaringan dulu, cadangan dari cache. Panggilan API tidak pernah di-cache. */
var CACHE = 'tebar-link-v2';
var SHELL = ['./', 'index.html', 'penyebar.html', 'admin.html', 'ketua.html', 'css/style.css', 'js/config.js', 'js/ui.js', 'js/kit.js', 'js/api.js', 'js/user.js', 'js/admin.js', 'js/ketua.js', 'js/mp4split.js', 'js/xlsx.js', 'icons/icon-192.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); })); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () { return caches.match(req).then(function (m) { return m || caches.match('index.html'); }); })
  );
});
