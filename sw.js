// 数学闯关 Service Worker：页面 network-first（保证拿到新版），静态资源 cache-first（离线可用）
var CACHE = 'mathqa-v1.0.15-4';
var CORE = ['./', './index.html', './manifest.json', './icons/icon-192.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // 页面导航用 network-first：在线时总是拿最新版并更新缓存，离线时回退缓存
  if (req.mode === 'navigate' || url.pathname.slice(-10) === 'index.html') {
    e.respondWith(fetch(req).then(function (r) {
      var cp = r.clone();
      caches.open(CACHE).then(function (c) { c.put('./index.html', cp); });
      return r;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  // 其余静态资源 cache-first
  e.respondWith(caches.match(req).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (r) {
      var cp = r.clone();
      caches.open(CACHE).then(function (c) { c.put(req, cp); });
      return r;
    });
  }));
});
