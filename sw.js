var CACHE = 'mip-app-v13';
var V = '?v=13';
var SHELL = ['./', 'icon-192.png', 'manifest.webmanifest', 'css/styles.css' + V, 'css/tailwind.css' + V]
  .concat(['data', 'core', 'dashboard', 'overview', 'md-pages', 'events', 'auth', 'sync', 'admin', 'voice', 'init'].map(function (n) { return 'js/' + n + '.js' + V; }));
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Pages: always try the network first so a new version shows up at once;
// if the network is slow (3 s) or offline, open the saved copy.
// CSS / JS / icons: saved copy first, refreshed in the background. Their URLs carry ?v=N:
// on every release change N in index.html and here, and the cache name.
// Google Apps Script and CDN requests are never touched.
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  var isPage = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') > -1;
  if (isPage) {
    e.respondWith(new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(function () {
        caches.match('./').then(function (hit) { if (hit && !done) { done = true; resolve(hit); } });
      }, 3000);
      fetch(req).then(function (r) {
        clearTimeout(timer);
        if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('./', copy); }); }
        if (!done) { done = true; resolve(r); }
      }).catch(function () {
        clearTimeout(timer);
        caches.match('./').then(function (hit) { if (!done) { done = true; resolve(hit || Response.error()); } });
      });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req).then(function (hit) {
      var net = fetch(req).then(function (r) { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
