/* Service Worker v6: Network-First для всей оболочки (HTML + JS + CSS) — иначе новый index.html мог
   запуститься со старым закэшированным app.js. При плохой сети через 4 с отдаём кеш. */
const CACHE = "fin-shell-v6";
const ASSETS = ["./", "./index.html", "./style.css", "./app.js", "./config.js"];
const NET_TIMEOUT_MS = 4000;

self.addEventListener("install", (ev) => {
  ev.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function networkFirst(req, cacheKey) {
  return new Promise((resolve) => {
    let settled = false;
    const fromCache = () => caches.match(cacheKey, { ignoreSearch: true });
    const timer = setTimeout(() => {
      fromCache().then((c) => { if (c && !settled) { settled = true; resolve(c); } });
    }, NET_TIMEOUT_MS);

    fetch(req, { cache: "no-cache" }).then((res) => {
      clearTimeout(timer);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(cacheKey, copy));
      }
      if (!settled) { settled = true; resolve(res); }
    }).catch(() => {
      clearTimeout(timer);
      if (settled) return;
      fromCache().then((c) => { settled = true; resolve(c || Response.error()); });
    });
  });
}

self.addEventListener("fetch", (ev) => {
  const req = ev.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/")) return;

  const isDoc = req.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
  ev.respondWith(networkFirst(req, isDoc ? "./index.html" : req));
});
