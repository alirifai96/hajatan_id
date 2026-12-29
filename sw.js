/* Hajatan.ID — Service Worker
   Aset statis: tampil dari cache dulu, diperbarui di latar (offline-ready).
   Navigasi: jaringan dulu (batas 3 dtk), cadangan index.html dari cache.
   API Google Apps Script TIDAK PERNAH di-cache.
   Naikkan VERSI setiap rilis (samakan dengan js/config.js). */
var VERSI = '1.2.0';
var CACHE = 'hajatan-' + VERSI, CACHE_FONT = 'hajatan-font';
var V = '?v=' + VERSI;
var ASET = ['./', 'index.html', 'css/style.css' + V, 'js/config.js' + V, 'js/inti.js' + V, 'js/toko.js' + V, 'js/router.js' + V,
  'js/hal-publik.js' + V, 'js/hal-tenant.js' + V, 'js/hal-admin.js' + V, 'js/app.js' + V, 'js/ekspor.js' + V, 'js/qris.js' + V,
  'manifest.webmanifest', 'ikon/logo-hajatan-480.webp', 'ikon/logo-hajatan-900.webp', 'ikon/logo-mark-96.webp', 'ikon/logo-mark-192.webp', 'ikon/favicon-32.png', 'ikon/favicon-64.png', 'ikon/ikon-192.png', 'ikon/ikon-512.png', 'ikon/ikon-maskable-512.png', 'ikon/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ASET.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () { }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('hajatan-') === 0 && k !== CACHE && k !== CACHE_FONT; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (/script\.google(usercontent)?\.com$/.test(url.hostname) || url.hostname.indexOf('googleusercontent.com') >= 0) return;   // API: selalu jaringan
  if (req.mode === 'navigate') {
    e.respondWith(new Promise(function (ok) {
      var selesai = false;
      var t = setTimeout(function () { caches.match('index.html').then(function (r) { if (r && !selesai) { selesai = true; ok(r); } }); }, 3000);
      fetch(req).then(function (r) {
        clearTimeout(t);
        if (r && r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put('index.html', cp); }); }
        if (!selesai) { selesai = true; ok(r); }
      }).catch(function () { clearTimeout(t); caches.match('index.html').then(function (r) { if (!selesai) { selesai = true; ok(r || Response.error()); } }); });
    }));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(CACHE_FONT).then(function (c) {
      return c.match(req).then(function (hit) {
        var jar = fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(function () { return hit; });
        return hit || jar;
      });
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req).then(function (hit) {
      var jar = fetch(req).then(function (r) { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(function () { return hit || c.match(req, { ignoreSearch: true }); });
      return hit || jar;
    });
  }));
});
