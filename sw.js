// Lesezeit service worker: app shell offline, stories cached as they are read.
const V = "lz-shell-v1", RT = "lz-runtime";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "privacy.html"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== RT).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const put = (req, res) => { if (res && res.ok) { const c = res.clone(); caches.open(RT).then(x => x.put(req, c)); } return res; };
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    const fresh = req.mode === "navigate" || u.pathname.endsWith("/") || u.pathname.endsWith("index.html") || u.pathname.endsWith("stories/index.json") || u.pathname.endsWith("sw.js");
    if (fresh) { e.respondWith(fetch(req).then(r => put(req, r)).catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match("index.html")))); return; }
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => put(req, res)))); return;
  }
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => put(req, res))));
  }
});
