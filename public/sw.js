const STATIC_CACHE = "excell-static-v2";
const PAGE_CACHE = "excell-pages-v2";

const PRECACHE_URLS = [
  "/",
  "/streams",
  "/resources",
  "/pyqs",
  "/flashcards",
  "/pinboard",
  "/practice",
  "/progress",
  "/tools",
  "/tools/calculators",
  "/manifest.json",
  "/manifest.webmanifest",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/apple-touch-icon.png",
  "/icons/icon.svg",
  "/diagrams/inverting-opamp.svg",
  "/diagrams/logic-gate-circuit.svg",
  "/diagrams/rc-lowpass-filter.svg",
  "/diagrams/voltage-divider.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            fetch(url, { cache: "no-cache" }).then((response) => {
              if (response.ok) {
                return cache.put(url, response);
              }
              return undefined;
            })
          )
        )
      )
      .finally(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  const allowedCaches = new Set([STATIC_CACHE, PAGE_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !allowedCaches.has(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isStaticAssetRequest(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/diagrams/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/manifest.json" ||
    pathname === "/manifest.webmanifest" ||
    /\.(?:css|js|woff2?|ttf|eot|svg|png|jpe?g|webp|ico)$/i.test(pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (
    url.pathname.startsWith("/auth/") ||
    url.pathname.startsWith("/api/") ||
    url.pathname.includes("webpack-hmr")
  ) {
    return;
  }

  // Network-First with Cache Fallback for HTML page navigations & App Router routes
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse.ok) {
            const copy = networkResponse.clone();
            event.waitUntil(
              caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy))
            );
          }
          return networkResponse;
        })
        .catch(async () => {
          const exactPage = await caches.match(request);
          if (exactPage) return exactPage;
          const baseRoutePage = await caches.match(request, {
            ignoreSearch: true,
          });
          if (baseRoutePage) return baseRoutePage;
          const cachedHome = await caches.match("/");
          if (cachedHome) return cachedHome;
          return new Response("Offline — local progress saved", {
            status: 503,
            statusText: "Offline",
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        })
    );
    return;
  }

  // Stale-While-Revalidate for static assets (_next/static, diagrams, icons, fonts, styles)
  if (isStaticAssetRequest(url.pathname)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkFetch = fetch(request)
          .then((response) => {
            if (response.ok) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => cached);

        if (cached) {
          event.waitUntil(networkFetch);
          return cached;
        }
        return networkFetch;
      })
    );
  }
});
