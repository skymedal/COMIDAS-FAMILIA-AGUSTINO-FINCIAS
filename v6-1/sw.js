/* Comidas Familia v6.1 · service worker: la app abre sin conexión.
   Sube CACHE_VERSION cada vez que publiques cambios para que los móviles cojan la versión nueva. */
const CACHE_VERSION = "cf-v6.1-2";
const SHELL = ["./","./index.html","./styles.css","./manifest.webmanifest","../icon.svg","../apple-touch-icon.png",
  "./js/data.js","./js/util.js","./js/store.js","./js/engine.js","./js/school.js","./js/pdf.js","./js/app.js"];
const CDN = /^https:\/\/(cdnjs\.cloudflare\.com|www\.gstatic\.com\/firebasejs|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("cf-v6.1") && k !== CACHE_VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request;
  if(req.method !== "GET") return;
  const url = new URL(req.url), same = url.origin === location.origin;
  if(!same && !CDN.test(req.url)) return;            // Firestore, login de Google, etc.: siempre a la red
  // Primero la red (para ver cambios al momento); si no hay conexión, la copia guardada.
  e.respondWith(fetch(req).then(res => {
    if(res && (res.ok || res.type === "opaque")){ const copy = res.clone(); caches.open(CACHE_VERSION).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: same }).then(r => r || (req.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
});
