// Notifications with action buttons (Water +1, Snack +1, Start, Later) via the service worker.
// Action pattern follows mad-bax-dev/Monitor-board sw.js (MIT). A web app cannot pin a notification,
// so nudges are re-sent while the app is open (see desk/sitting.js).
import * as store from "./store.js";
import { toast } from "./ui/shell.js";

export async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  // On the local-network address (https://<laptop-ip>:3443) the certificate is self-signed and Chrome
  // refuses service workers there; the app works without one (no offline cache, nudges show as toasts).
  if (/^\d+\.\d+\.\d+\.\d+$/.test(location.hostname) && location.hostname !== "127.0.0.1") return;
  try {
    await navigator.serviceWorker.register("/sw.js");
  } catch (err) {
    console.warn("[sw] register failed", err);
  }
  // The service worker forwards notification button taps here.
  navigator.serviceWorker.addEventListener("message", (e) => {
    const { action } = e.data ?? {};
    if (action === "water" || action === "snack") {
      const r = store.logItem(action);
      toast(r.reply, { iconName: store.progress.LOG_ITEMS[action].icon });
    } else if (action === "start") {
      location.hash = "#/setup?mode=desk";
    }
  });
}

export function notificationsSupported() {
  return "Notification" in window && "serviceWorker" in navigator;
}

export async function enableNotifications() {
  if (!notificationsSupported()) return "unsupported";
  return Notification.requestPermission();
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
    await reg.showNotification(nudge.kind === "water" ? "Water break, eda?" : "Time to move!", {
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
