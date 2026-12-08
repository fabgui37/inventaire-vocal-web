/* Inventaire Sylva GF : garde l'appli dans le téléphone pour qu'elle s'ouvre sans réseau */
var CACHE = "inventaire-sgf-web-1.3";
var FICHIERS = ["./", "./index.html", "./chaude.js", "./core.js", "./xlsx.js", "./ui.js", "./manifest.webmanifest", "./icone-192.png", "./icone-512.png"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FICHIERS); })); self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== CACHE; }).map(function (x) { return caches.delete(x); })); }));
  self.clients.claim();
});
/* la copie gardée d'abord (rapide, même avec un réseau faible), mise à jour en arrière-plan pour la fois suivante */
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (garde) {
    var reseau = fetch(e.request).then(function (r) {
      if (r && r.ok) { var copie = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copie); }); }
      return r;
    }).catch(function () { return garde; });
    return garde || reseau;
  }));
});
