/* MID Hub: offline mode for ONE app (scope = its own folder; GitHub Pages sends no Service-Worker-Allowed header).
   It keeps and serves only the locked page and public files (fonts, icons). It never sees a key or opened content;
   the app's own files are read and checked by the page itself (hub/bundle.js). PLAN §11.6. */
'use strict';
var CACHE = "mid-hub:mid/studio", HOME = self.registration.scope, WAIT = 4000;
var SHELL = ["../../assets/favicon.svg","../../assets/fonts/AeonikPro-Regular.otf","../../assets/fonts/AeonikPro-Medium.otf","../../assets/fonts/IBMPlexMono-400.woff2","../../assets/fonts/IBMPlexMono-500.woff2","app.webmanifest","icon-192.png","icon-180.png"].map(function (u) { return new URL(u, HOME).href; });

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

function kept(url) {
  return caches.open(CACHE).then(function (c) { return c.match(url); }).catch(function () { return undefined; });
}
// Network first, so a new release or a new password arrives at once; the kept page only when that fails or is slow.
// `?baru`: the kept page turned out to use an older password (see lockWatch in tools/lib/bundle.mjs), so wait longer.
function page(fresh) {
  var net = fetch(HOME, { cache: 'no-cache' });
  return kept(HOME).then(function (saved) {
    if (!saved) return net;
    return new Promise(function (done) {
      var t = setTimeout(function () { done(saved); }, fresh ? 60000 : WAIT);
      net.then(function (r) { clearTimeout(t); done(r.ok || r.status === 404 || r.status === 410 ? r : saved); },
        function () { clearTimeout(t); done(saved); });
    });
  });
}
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  if (r.mode === 'navigate') {
    var u = r.url.split(/[?#]/)[0];
    if (u === HOME || u === HOME + 'index.html') e.respondWith(page(/\?baru$/.test(r.url)));
    return;
  }
  if (SHELL.indexOf(r.url) !== -1) e.respondWith(kept(r.url).then(function (hit) { return hit || fetch(r); }));
});
