/* GlobalFix service worker.
   Strategy:
   - Never touch /api — auth cookies and live data must always hit the network.
   - App shell + images: cache-first with background refresh (stale-while-revalidate).
   - Page navigations: network-first, fall back to cache, then offline page.
   Bump CACHE_VERSION whenever the build changes meaningfully. */
const CACHE_VERSION = "gf-v1";
const OFFLINE_URL = "/offline.html";
const PRECACHE = [
  "/",
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/logo.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Same-origin only; never intercept the API
  if (url.origin !== location.origin || url.pathname.startsWith("/api")) return;

  // Page navigations → network first, cache second, offline last
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() =>
          caches.match(request).then((hit) => hit || caches.match(OFFLINE_URL))
        )
    );
    return;
  }

  // Static assets (images, fonts, css/js) → cache first, refresh in background
  if (["image", "style", "font", "script"].includes(request.destination)) {
    event.respondWith(
      caches.match(request).then((hit) => {
        const fetching = fetch(request)
          .then((res) => {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(request, copy));
            return res;
          })
          .catch(() => hit);
        return hit || fetching;
      })
    );
  }
});
