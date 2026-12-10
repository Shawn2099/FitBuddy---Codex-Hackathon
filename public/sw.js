// FitBuddy service worker: offline app shell + notification actions.
const CACHE = "fitbuddy-v4";
importScripts("/buddy-text.js");
const BUDDY_TAG = "fitbuddy-buddy";
const SHELL = ["/", "/manifest.webmanifest", "/buddy-text.js", "/icon.svg", "/icon-192.png", "/icon-512.png"];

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

// --- Persistent buddy notification -------------------------------------------------------------
// The service worker cannot read localStorage, so the app mirrors what it needs into IndexedDB:
// kv "enabled" (boolean), kv "snapshot" ({water, chai, snack, day}); taps made while no app window
// is visible are queued in "queue" ({item, at}) and drained by the app (src/notify.js).
function idb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("fitbuddy-sw", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("queue", { autoIncrement: true });
      req.result.createObjectStore("kv");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function kvGet(key) {
  const db = await idb();
  return new Promise((resolve) => {
    const r = db.transaction("kv").objectStore("kv").get(key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => resolve(undefined);
  });
}
async function kvSet(key, value) {
  const db = await idb();
  return new Promise((resolve) => {
    const tx = db.transaction("kv", "readwrite");
    tx.objectStore("kv").put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}
async function enqueue(item) {
  const db = await idb();
  return new Promise((resolve) => {
    const tx = db.transaction("queue", "readwrite");
    tx.objectStore("queue").add({ item, at: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

async function showBuddy({ quiet = true } = {}) {
  if ((await kvGet("enabled")) !== true) return;
  if (!self.Notification || Notification.permission !== "granted") return;
  const { title, body } = self.buddyText.buddyText(await kvGet("snapshot"), new Date());
  // Same tag every time: it replaces itself, without a buzz (renotify false + silent), and comes back
  // after a swipe because the server heartbeat (buddy-heartbeat push) calls this again.
  await self.registration.showNotification(title, {
    tag: BUDDY_TAG,
    renotify: false,
    requireInteraction: true,
    silent: quiet,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    body,
    actions: [
      { action: "water", title: "+ Water" },
      { action: "move", title: "1-min move" },
    ],
    data: { buddy: true },
  });
}

self.addEventListener("message", (event) => {
  if (event.data?.type === "buddy-refresh") event.waitUntil(showBuddy());
});

// Swiped away: bring it back while the feature is on.
self.addEventListener("notificationclose", (event) => {
  if (event.notification.tag === BUDDY_TAG) event.waitUntil(showBuddy());
});

async function buddyClick(action) {
  const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const visible = all.find((c) => c.visibilityState === "visible");
  if (action === "water" || action === "snack") {
    if (visible) {
      visible.postMessage({ action, from: "buddy" }); // the app logs it live and refreshes the counts
    } else {
      await enqueue(action);
      await kvSet("snapshot", self.buddyText.bump(await kvGet("snapshot"), action));
      if (action === "water") await ack("water");
    }
    await showBuddy();
    return;
  }
  if (action === "move") {
    await openApp("start");
    return;
  }
  // Body tap: open or focus the app on quick log.
  const target = all[0];
  if (target) {
    target.postMessage({ action: "quicklog" });
    await target.focus();
  } else {
    await self.clients.openWindow("/#/today?log=1");
  }
}

// Tell the server about a tap made with the app closed, so the next nudge decision is right.
async function ack(kind) {
  try {
    const sub = await self.registration.pushManager.getSubscription();
    if (!sub) return;
    await fetch("/api/push/ack", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint: sub.endpoint, kind }),
    });
  } catch {
    // Offline: the app syncs its own state next time it opens.
  }
}

// Open the app (or tell the open window) on a route. "start" = 1-minute desk snack.
async function openApp(action, hash) {
  const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const target = all[0];
  if (target) {
    target.postMessage({ action });
    await target.focus();
  } else {
    await self.clients.openWindow(hash || (action === "start" ? "/#/setup?mode=desk&quick=1" : "/#/today"));
  }
}

// --- Buddy call (Web Push from server/push.js) ---------------------------------------------------
const CALL_TAG = "fitbuddy-call";
const NUDGE_VIBRATE = [300, 150, 300];
self.addEventListener("push", (event) => {
  let data;
  try {
    data = event.data?.json() ?? {};
  } catch {
    data = {};
  }
  if (data.type === "buddy-heartbeat") {
    event.waitUntil(showBuddy({ quiet: true }));
    return;
  }
  if (data.type === "nudge") {
    // A real nudge buzzes (renotify true); the buddy is refreshed silently next to it.
    event.waitUntil(
      Promise.all([
        self.registration.showNotification(data.title || "FitBuddy", {
          tag: `fitbuddy-nudge-${data.kind || "x"}`,
          renotify: true,
          requireInteraction: true,
          icon: "/icon-192.png",
          badge: "/icon-192.png",
          body: data.body || "Time to move, machane",
          vibrate: NUDGE_VIBRATE,
          actions: Array.isArray(data.actions) ? data.actions.slice(0, 2) : [],
          data: { nudge: data.kind },
        }),
        showBuddy({ quiet: true }),
      ]),
    );
    return;
  }
  if (data.type !== "call") return;
  event.waitUntil(
    self.registration.showNotification(data.title || "📞 FitBuddy is calling", {
      tag: CALL_TAG,
      renotify: true,
      requireInteraction: true,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      body: data.body || "Time for your check-in",
      vibrate: [400, 200, 400, 200, 400, 200, 400],
      actions: [
        { action: "answer", title: "📞 Answer" },
        { action: "later", title: "⏰ Later" },
      ],
      data: { call: true },
    }),
  );
});

async function callClick(action) {
  if (action === "later") {
    const sub = await self.registration.pushManager.getSubscription();
    if (sub) {
      await fetch("/api/push/snooze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => {});
    }
    return;
  }
  const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const target = all[0];
  if (target) {
    target.postMessage({ action: "call" });
    await target.focus();
  } else {
    await self.clients.openWindow("/#/call");
  }
}

async function nudgeClick(kind, action) {
  if (action === "done") {
    // "Done": counts as moved. Queue it for the app and tell the server so the nudge stops.
    await enqueue("moved");
    await kvSet("snapshot", { ...((await kvGet("snapshot")) || {}), sitStart: Date.now() });
    await ack("done");
    await showBuddy();
    return;
  }
  if (action === "water") {
    await enqueue("water");
    await kvSet("snapshot", self.buddyText.bump(await kvGet("snapshot"), "water"));
    await ack("water");
    await showBuddy();
    return;
  }
  if (action === "snack1") return openApp("start");
  if (action === "snap" || kind === "meal") return openApp("snap", "/#/snap");
  return openApp("open", "/#/today");
}

// Notification buttons: Water +1 / Snack +1 log without opening the app; Start opens a desk snack.
self.addEventListener("notificationclick", (event) => {
  const action = event.action || "open";
  if (event.notification.tag === CALL_TAG) {
    event.notification.close();
    event.waitUntil(callClick(action));
    return;
  }
  if (event.notification.tag === BUDDY_TAG) {
    // The buddy stays: tapping a button must not dismiss it (it is re-shown with new counts).
    event.waitUntil(buddyClick(action));
    return;
  }
  if (event.notification.tag.startsWith("fitbuddy-nudge-")) {
    event.notification.close();
    event.waitUntil(nudgeClick(event.notification.data?.nudge, action));
    return;
  }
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
