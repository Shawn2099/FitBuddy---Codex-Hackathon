// Notifications with action buttons (Water +1, Snack +1, Start, Later) via the service worker.
// Action pattern follows mad-bax-dev/Monitor-board sw.js (MIT). A web app cannot pin a notification,
// so nudges are re-sent while the app is open (see desk/sitting.js).
import * as store from "./store.js";
import { toast } from "./ui/shell.js";
import { nudgeTitle, queueSummary } from "./notify-text.js";
import { cachedHealth } from "./health/client.js";

// On the local-network address (https://<laptop-ip>:3443) the certificate is self-signed and Chrome
// refuses service workers there; the app works without one (no offline cache, nudges show as toasts).
function swAllowed() {
  if (!("serviceWorker" in navigator)) return false;
  return !(/^\d+\.\d+\.\d+\.\d+$/.test(location.hostname) && location.hostname !== "127.0.0.1");
}

// --- IndexedDB shared with the service worker (see public/sw.js) ---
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
async function kvSet(key, value) {
  const db = await idb();
  await new Promise((resolve) => {
    const tx = db.transaction("kv", "readwrite");
    tx.objectStore("kv").put(value, key);
    tx.oncomplete = tx.onerror = () => resolve();
  });
}
/** Take every tap the service worker queued while the app was closed. */
async function takeQueue() {
  const db = await idb();
  return new Promise((resolve) => {
    const tx = db.transaction("queue", "readwrite");
    const q = tx.objectStore("queue");
    const all = q.getAll();
    q.clear();
    tx.oncomplete = () => resolve(all.result ?? []);
    tx.onerror = () => resolve([]);
  });
}

/** Log taps queued by the service worker, then show one toast. */
export async function drainQueuedLogs() {
  if (!swAllowed()) return;
  try {
    const done = [];
    for (const e of await takeQueue()) {
      if (e?.item === "moved") {
        store.markMoved(e.at);
        done.push("moved");
      } else if (e?.item in store.progress.LOG_ITEMS) {
        store.logItem(e.item);
        done.push(e.item);
      }
    }
    const logged = done.filter((d) => d !== "moved");
    if (logged.length) toast(queueSummary(logged), { iconName: store.progress.LOG_ITEMS[logged[0]].icon });
  } catch (err) {
    console.warn("[buddy] drain failed", err);
  }
}

// --- Buddy in the notification shade ---
export function buddyEnabled() {
  return !!store.get().settings?.buddyNotify && notificationsSupported() && Notification.permission === "granted";
}

export const INTENSITIES = ["gentle", "normal", "coach"];
export const DEFAULT_QUIET = { start: "22:30", end: "07:00" };
/** Push prefs from Settings: how often to push, quiet hours, buddy tone. */
export function pushPrefs() {
  const st = store.get().settings ?? {};
  return {
    intensity: INTENSITIES.includes(st.pushIntensity) ? st.pushIntensity : "normal",
    quiet: { start: st.quietStart || DEFAULT_QUIET.start, end: st.quietEnd || DEFAULT_QUIET.end },
    tone: st.tone || "chill",
  };
}

let lastSnap = "";
/** Mirror today's counts + the on/off flag into IndexedDB and ask the worker to (re)show the buddy. */
export async function syncBuddy({ force = false } = {}) {
  if (!notificationsSupported()) return;
  const on = buddyEnabled();
  const logs = store.progress.dayStats(store.get()).logs ?? {};
  const steps = cachedHealth()?.today?.steps ?? null;
  const snap = { water: logs.water ?? 0, chai: logs.chai ?? 0, snack: logs.snack ?? 0, day: store.progress.dayKey(), steps, sitStart: store.runtime.lastMoveAt };
  const key = JSON.stringify([on, snap]);
  if (!force && key === lastSnap) return;
  lastSnap = key;
  try {
    await kvSet("enabled", on);
    await kvSet("snapshot", snap);
    const reg = await navigator.serviceWorker.ready;
    if (on) reg.active?.postMessage({ type: "buddy-refresh" });
    else for (const n of await reg.getNotifications({ tag: "fitbuddy-buddy" })) n.close();
  } catch (err) {
    console.warn("[buddy] sync failed", err);
  }
}

/** Turn the buddy notification on or off. Needs a user gesture the first time (permission prompt). */
export async function setBuddyNotification(on) {
  if (on) {
    if (!notificationsSupported()) return false;
    if (Notification.permission === "default") await Notification.requestPermission();
    if (Notification.permission !== "granted") return false;
  }
  store.update((s) => ({ ...s, settings: { ...s.settings, buddyNotify: on } }));
  await syncBuddy({ force: true });
  await syncSubscription();
  return true;
}

export async function registerServiceWorker() {
  if (!swAllowed()) return;
  try {
    await navigator.serviceWorker.register("/sw.js");
  } catch (err) {
    console.warn("[sw] register failed", err);
  }
  // The service worker forwards notification button taps here.
  navigator.serviceWorker.addEventListener("message", (e) => {
    const { action } = e.data ?? {};
    if (action === "quicklog") {
      location.hash = `#/today?log=1&n=${Date.now()}`;
    } else if (action === "water" || action === "snack") {
      const r = store.logItem(action);
      toast(r.reply, { iconName: store.progress.LOG_ITEMS[action].icon });
    } else if (action === "call") {
      location.hash = "#/call";
    } else if (action === "start") {
      location.hash = "#/setup?mode=desk&quick=1";
    } else if (action === "snap") {
      location.hash = "#/snap";
    }
  });
  // Buddy notification: pick up taps queued while closed, keep the counts fresh after every log.
  drainQueuedLogs().then(() => syncBuddy({ force: true }));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") drainQueuedLogs().then(() => syncBuddy({ force: true }));
  });
  store.subscribe(() => syncBuddy());
}

export function notificationsSupported() {
  return "Notification" in window && swAllowed();
}

export async function enableNotifications() {
  if (!notificationsSupported()) return "unsupported";
  const r = await Notification.requestPermission();
  if (r === "granted") await setBuddyNotification(true);
  return r;
}

/** Show a nudge as a system notification when allowed, otherwise as an in-app toast. */
export async function showNudge(nudge) {
  const actions =
    nudge.kind === "water"
      ? [
          { action: "water", title: "Water +1" },
          { action: "snack", title: "Snack +1" },
        ]
      : [
          { action: "start", title: "Start" },
          { action: "later", title: "Later" },
        ];
  if (notificationsSupported() && Notification.permission === "granted") {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(nudgeTitle(nudge.kind, Math.floor(Date.now() / 3600000)), {
      body: nudge.text,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: `fitbuddy-${nudge.kind}`,
      renotify: true,
      actions,
      data: { kind: nudge.kind },
    });
    return;
  }
  toast(nudge.text, { iconName: nudge.kind === "water" ? "water_drop" : "directions_run" });
}

// --- Buddy call: Web Push from the laptop server at the chosen time (server/push.js) ---
const b64ToBytes = (b64) => {
  const raw = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};
const post = (path, body) =>
  fetch(`/api/push/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const DEFAULT_CALL_TIME = "19:00";
export const pushSupported = () => notificationsSupported() && "PushManager" in window;

async function getSubscription({ create }) {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub && create) {
    const { key } = await (await fetch("/api/push/key")).json();
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
  }
  return sub;
}

/**
 * Make the server match this device's settings: buddy call (daily time) and the always-on buddy
 * (sticky heartbeat + nudges). Neither wanted: unsubscribe. Returns true when the server accepted it.
 */
export async function syncSubscription({ call: wantCall, callTime } = {}) {
  if (!pushSupported() || Notification.permission !== "granted") return false;
  const st = store.get().settings ?? {};
  const call = wantCall ?? !!st.buddyCall;
  const sticky = buddyEnabled();
  try {
    if (!call && !sticky) {
      await unsubscribeAll();
      return true;
    }
    const sub = await getSubscription({ create: true });
    const body = { subscription: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, sticky, call, prefs: pushPrefs() };
    if (call) body.time = callTime ?? st.callTime ?? DEFAULT_CALL_TIME;
    return (await post("subscribe", body)).ok;
  } catch (err) {
    console.warn("[push] subscribe failed", err);
    return false;
  }
}

async function unsubscribeAll() {
  const sub = await getSubscription({ create: false });
  if (!sub) return;
  await post("unsubscribe", { endpoint: sub.endpoint });
  await sub.unsubscribe();
}

/** Subscribe this device to the daily buddy call at `time` (HH:MM, device time zone). */
export async function subscribeCall(time = DEFAULT_CALL_TIME) {
  if (!pushSupported()) return false;
  if (Notification.permission === "default") await Notification.requestPermission();
  if (Notification.permission !== "granted") return false;
  return syncSubscription({ call: true, callTime: time });
}

/** Stop the daily call. The always-on buddy (if on) keeps its subscription. */
export async function unsubscribeCall() {
  try {
    await syncSubscription({ call: false });
  } catch (err) {
    console.warn("[call] unsubscribe failed", err);
  }
}

/** Send the nudge state (counts, last move/water, steps) to the server. */
export async function pushState(state) {
  try {
    const sub = await getSubscription({ create: false });
    if (!sub) return false;
    const r = await post("state", { endpoint: sub.endpoint, state });
    if (r.status === 404) return syncSubscription(); // server forgot us: re-register
    return r.ok;
  } catch {
    return false;
  }
}

/** Ring this device in 5 seconds (demo). */
export async function testCall() {
  try {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (!sub) return false;
    return (await post("test", { endpoint: sub.endpoint })).ok;
  } catch {
    return false;
  }
}
