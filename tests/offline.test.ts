import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import {
  downloadOfflinePack,
  OFFLINE_CONTROL_CACHE,
  OFFLINE_POINTER,
} from "../src/lib/offlinePack";
class Cache {
  entries = new Map<string, Response>();
  async put(key: string | Request, response: Response) {
    this.entries.set(typeof key === "string" ? key : key.url, response.clone());
  }
  async match(key: string | Request, options?: { ignoreSearch?: boolean }) {
    const address = typeof key === "string" ? key : key.url;
    const url = new URL(address, "https://excell.test");
    const path = options?.ignoreSearch
      ? url.pathname
      : url.pathname + url.search;
    const value = this.entries.get(address) || this.entries.get(path);
    return value?.clone();
  }
}
class CacheStore {
  entries = new Map<string, Cache>();
  async open(name: string) {
    if (!this.entries.has(name)) this.entries.set(name, new Cache());
    return this.entries.get(name)!;
  }
  async keys() {
    return [...this.entries.keys()];
  }
  async delete(name: string) {
    return this.entries.delete(name);
  }
}
let cachesMock: CacheStore;
beforeEach(() => {
  cachesMock = new CacheStore();
  Object.defineProperty(globalThis, "caches", {
    configurable: true,
    value: cachesMock,
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { onLine: true, serviceWorker: { register: async () => ({}) } },
  });
});
test("offline download switches packs only after every asset and document succeeds", async () => {
  const control = await cachesMock.open(OFFLINE_CONTROL_CACHE);
  await control.put(OFFLINE_POINTER, new Response("old-pack"));
  let fail = true;
  globalThis.fetch = (async (input: string) => {
    if (input === "/offline-manifest.json")
      return Response.json({
        buildId: "build123",
        assets: ["/_next/static/app.js"],
        routes: ["/resources"],
      });
    if (input === "/resources" && fail)
      return new Response("down", { status: 503 });
    return new Response("body", {
      headers: {
        "Content-Type":
          input === "/resources" ? "text/html" : "text/javascript",
      },
    });
  }) as typeof fetch;
  await assert.rejects(
    downloadOfflinePack(() => {}),
    /Could not download/,
  );
  assert.equal(
    await (await control.match(OFFLINE_POINTER))!.text(),
    "old-pack",
  );
  assert.deepEqual(await cachesMock.keys(), [OFFLINE_CONTROL_CACHE]);
  fail = false;
  await downloadOfflinePack(() => {});
  const pointer = await (await control.match(OFFLINE_POINTER))!.text();
  assert.match(pointer, /^excell-pack-build123-/);
  const cache = await cachesMock.open(pointer);
  assert.ok(await cache.match("/resources"));
  assert.ok(await cache.match("/_next/static/app.js"));
});
test("worker serves the requested offline document, leaves RSC alone, and never substitutes home", async () => {
  const control = await cachesMock.open(OFFLINE_CONTROL_CACHE);
  await control.put(OFFLINE_POINTER, new Response("pack"));
  const pack = await cachesMock.open("pack");
  await pack.put("/resources", new Response("notes document"));
  await pack.put("/", new Response("home document"));
  const listeners = new Map<string, (event: unknown) => void>();
  const context = {
    self: {
      location: { origin: "https://excell.test" },
      addEventListener: (name: string, listener: (event: unknown) => void) =>
        listeners.set(name, listener),
    },
    caches: cachesMock,
    URL,
    Response,
    fetch: async () => {
      throw new Error("offline");
    },
  };
  vm.runInNewContext(
    await readFile(new URL("../public/sw.js", import.meta.url), "utf8"),
    context,
  );
  async function fetchEvent(path: string, mode = "navigate", rsc = false) {
    let result: Promise<Response> | undefined;
    listeners.get("fetch")!({
      request: {
        method: "GET",
        url: `https://excell.test${path}`,
        mode,
        headers: new Headers(rsc ? { RSC: "1" } : {}),
      },
      respondWith: (response: Promise<Response>) => {
        result = response;
      },
    });
    return result;
  }
  assert.equal(
    await (await fetchEvent("/resources?note=rc"))!.text(),
    "notes document",
  );
  const missing = await fetchEvent("/missing");
  assert.equal(missing!.status, 503);
  assert.doesNotMatch(await missing!.text(), /home document/);
  assert.equal(await fetchEvent("/resources?_rsc=1", "cors", true), undefined);
});
