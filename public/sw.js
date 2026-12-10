// FitBuddy service worker: offline app shell + notification actions.
const CACHE = "fitbuddy-v1";
const SHELL = ["/", "/manifest.webmanifest", "/icon.svg", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

// Network first, cache fallback; never cache the API.
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.pathname.startsWith("/api/") || url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res.ok && (url.pathname.startsWith("/models/") || url.pathname.startsWith("/mediapipe-wasm/") || url.pathname.startsWith("/assets/"))) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((hit) => hit || caches.match("/"))),
  );
});

// Notification buttons: Water +1 / Snack +1 log without opening the app; Start opens a desk snack.
self.addEventListener("notificationclick", (event) => {
  const action = event.action || "open";
  event.notification.close();
  if (action === "later") return;
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const client = all[0];
      if (client) {
        client.postMessage({ action });
        if (action === "start" || action === "open") await client.focus();
        return;
      }
      const hash = action === "start" ? "#/setup?mode=desk" : action === "water" || action === "snack" ? `#/today?log=${action}` : "#/today";
      await self.clients.openWindow(`/${hash}`);
    })(),
  );
});
