export const OFFLINE_CONTROL_CACHE = "excell-offline-control-v1";
export const OFFLINE_POINTER = "/__excell_active_pack__";
export interface OfflineManifest {
  buildId: string;
  assetBytes: number;
  assets: string[];
  routes: string[];
}
export async function getOfflinePackStatus(): Promise<string | null> {
  if (typeof caches === "undefined") return null;
  const control = await caches.open(OFFLINE_CONTROL_CACHE);
  const response = await control.match(OFFLINE_POINTER);
  return response ? response.text() : null;
}
export async function downloadOfflinePack(
  onProgress: (done: number, total: number) => void,
): Promise<void> {
  if (!navigator.onLine) throw new Error("Connect to download the study pack.");
  if (!("serviceWorker" in navigator) || typeof caches === "undefined")
    throw new Error("Offline downloads are unavailable in this browser.");
  await navigator.serviceWorker.register("/sw.js", {
    scope: "/",
    updateViaCache: "none",
  });
  const response = await fetch("/offline-manifest.json", { cache: "no-store" });
  if (!response.ok)
    throw new Error(
      "The study pack is available after a production build. Please try again later.",
    );
  const manifest = (await response.json()) as OfflineManifest;
  if (
    !/^[\w-]+$/.test(manifest.buildId) ||
    !Array.isArray(manifest.assets) ||
    !Array.isArray(manifest.routes)
  )
    throw new Error("Invalid study pack manifest.");
  const urls = [...new Set([...manifest.assets, ...manifest.routes])];
  if (
    urls.some(
      (url) =>
        !url.startsWith("/") || url.startsWith("//") || url.includes("\\"),
    )
  )
    throw new Error("Invalid study pack path.");
  const name = `excell-pack-${manifest.buildId}-${Date.now()}`;
  const cache = await caches.open(name);
  let done = 0;
  try {
    // Modest concurrency, so mobile connections are not saturated.
    for (let offset = 0; offset < urls.length; offset += 4) {
      const results = await Promise.allSettled(
        urls.slice(offset, offset + 4).map(async (url) => {
          const resource = await fetch(url, {
            cache: "reload",
            credentials: "omit",
          });
          if (!resource.ok || resource.redirected)
            throw new Error(
              `Could not download ${url}. Nothing has been marked ready.`,
            );
          if (
            manifest.routes.includes(url) &&
            !resource.headers.get("Content-Type")?.includes("text/html")
          )
            throw new Error("A page download was incomplete. Please retry.");
          await cache.put(url, resource);
          onProgress(++done, urls.length);
        }),
      );
      const failure = results.find((result) => result.status === "rejected");
      if (failure?.status === "rejected") throw failure.reason;
    }
    const control = await caches.open(OFFLINE_CONTROL_CACHE);
    await control.put(OFFLINE_POINTER, new Response(name));
    // Keep one previous pack so already-open pages can still load old chunks.
    const packs = (await caches.keys()).filter(
      (key) => key.startsWith("excell-pack-") && key !== name,
    );
    for (const old of packs.slice(0, -1)) await caches.delete(old);
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
}
