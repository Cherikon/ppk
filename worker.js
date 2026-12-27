// The generated file starts with the build version and its asset list.
const scope = self.registration.scope;
const prefix = "kay-offline:" + scope + ":";
const name = prefix + version;
const urls = new Set(files.map((path) => new URL(path, scope).href));
self.addEventListener("message", (event) => {
  if (event.data !== "apply-update") return;
  event.waitUntil((async () => {
    // Another tab may still need lazy chunks from the previous build.
    const tabs = (await self.clients.matchAll({
      type: "window", includeUncontrolled: true,
    })).filter((tab) => tab.url.startsWith(scope));
    if (tabs.length === 1 && tabs[0].id === event.source.id)
      await self.skipWaiting();
  })());
});
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      // Limit concurrent requests on a phone. An incomplete build never activates.
      const queue = [...urls];
      await Promise.all(
        Array.from({ length: 4 }, async () => {
          while (queue.length)
            await cache.add(new Request(queue.shift(), { cache: "reload" }));
        }),
      );
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(scope)) return;
  const url = new URL(req.url);
  if (
    req.mode === "navigate" &&
    [scope, scope + "index.html"].includes(url.origin + url.pathname)
  )
    url.href = scope + "index.html";
  if (!urls.has(url.href)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(name);
      const hit = await cache.match(url.href);
      if (hit) return hit;
      const response = await fetch(req);
      if (response.ok)
        await cache.put(url.href, response.clone()).catch(() => {});
      return response;
    })(),
  );
});
