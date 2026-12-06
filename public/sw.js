const STATIC_CACHE = "excell-static-v3";
const CONTROL_CACHE = "excell-offline-control-v1";
const POINTER = "/__excell_active_pack__";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // Only remove EXCELL's known obsolete caches; never touch another app's data.
    for (const key of await caches.keys()) if (/^excell-(static|pages)-v[12]$/.test(key)) await caches.delete(key);
    await self.clients.claim();
  })());
});
async function fromPack(request, ignoreSearch = false) {
  const pointer = await (await caches.open(CONTROL_CACHE)).match(POINTER);
  if (!pointer) return null;
  const name = await pointer.text();
  const current = await (await caches.open(name)).match(request, { ignoreSearch });
  if (current || ignoreSearch) return current;
  // An already-open tab may still need an asset from the previous build.
  for (const previous of (await caches.keys()).filter((key) => key.startsWith("excell-pack-") && key !== name)) {
    const cached = await (await caches.open(previous)).match(request);
    if (cached) return cached;
  }
  return null;
}
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/auth/") || url.pathname.startsWith("/api/") || url.pathname === "/signin" || url.pathname === "/offline-manifest.json") return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(async () => {
      const cached = await fromPack(request, true);
      if (cached) return cached;
      return new Response('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>EXCELL · Offline</title><body style="font:16px system-ui;max-width:38rem;margin:12vh auto;padding:24px;line-height:1.6"><h1>This page is not downloaded yet</h1><p>Connect again, then download an offline study pack from Tools. Your saved study data stays on this browser.</p><a href="/tools">Open Tools</a></body></html>', {status:503,headers:{"Content-Type":"text/html; charset=utf-8"}});
    }));
    return;
  }
  // RSC responses are not documents. Never substitute HTML into an App Router fetch.
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/diagrams/") || url.pathname.startsWith("/icons/")) {
    event.respondWith((async () => {
      const cache = await caches.open(STATIC_CACHE);
      const cached = await cache.match(request) || await fromPack(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request,response.clone());
        return response;
      } catch { return new Response("Asset unavailable offline",{status:503}); }
    })());
  }
});
