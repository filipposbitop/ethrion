var CACHE = "ethrion-v5";
var FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./firebase-config.js", "./cloud.js"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var u = new URL(e.request.url);
  var sameOrigin = u.origin === self.location.origin;
  var fonts = u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
  // Firebase and other Google APIs must always go straight to the network.
  if (!sameOrigin && !fonts) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(e.request).then(function (r) {
        if (r && (r.ok || r.type === "opaque")) {
          var copy = r.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return r;
      }).catch(function () { return null; });
      e.waitUntil(net);
      return hit || net.then(function (r) { return r || caches.match("./index.html"); });
    })
  );
});
