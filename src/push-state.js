// Always-on buddy, app side: keeps the server's nudge state fresh and asks for notification permission once.
// Imported once from main.js. The server decides what to push (server/nudges.js); this only reports facts.
import * as store from "./store.js";
import { buddyEnabled, notificationsSupported, pushPrefs, pushState, pushSupported, setBuddyNotification, syncSubscription } from "./notify.js";
import { cachedHealth } from "./health/client.js";
import { listPromises } from "./state/promises.js";
import { mealsOn } from "./state/meals.js";

const ASKED_KEY = "fitbuddy:notify-asked";
const SYNC_EVERY_MS = 3 * 60 * 1000;

/** Pure: the facts the server needs, from plain inputs. */
export function buildPushState({ day, dayKey, lastMoveAt, steps, meals, promises, prefs, now = Date.now() }) {
  const timeline = day?.timeline ?? [];
  const lastOf = (kind) => timeline.filter((e) => e.kind === kind).reduce((m, e) => Math.max(m, e.t), 0) || null;
  const due = (promises ?? [])
    .filter((p) => p.status === "open" || (p.status === "broken" && now - Date.parse(p.due) < 3600000))
    .map((p) => Date.parse(p.due))
    .filter(Number.isFinite)
    .sort((a, b) => a - b)[0];
  return {
    day: dayKey,
    water: day?.logs?.water ?? 0,
    lastWaterAt: lastOf("water"),
    lastMoveAt: lastMoveAt ?? null,
    lastActivityAt: timeline.reduce((m, e) => Math.max(m, e.t), 0) || null,
    steps: steps ?? null,
    meals: (day?.logs?.meal ?? 0) + (meals ?? 0),
    promiseDueAt: due ?? null,
    ...prefs,
  };
}

export function currentState() {
  const s = store.get();
  return buildPushState({
    day: store.progress.dayStats(s),
    dayKey: store.progress.dayKey(),
    lastMoveAt: store.runtime.lastMoveAt,
    steps: cachedHealth()?.today?.steps,
    meals: mealsOn(new Date()).length,
    promises: listPromises(),
    prefs: pushPrefs(),
  });
}

let last = "";
let timer = 0;
export function syncPushState({ force = false } = {}) {
  if (!buddyEnabled() || !pushSupported()) return;
  const state = currentState();
  const key = JSON.stringify(state);
  if (!force && key === last) return;
  last = key;
  pushState(state);
}

// One-line explanation, then the browser prompt (needs a tap). Shown once, on the first Today visit.
function askSheet() {
  const overlay = document.getElementById("overlay");
  if (!overlay || overlay.firstElementChild) return;
  const el = document.createElement("div");
  el.dataset.notifyAsk = "";
  el.className = "fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-2xl border-2 border-b-4 border-outline-variant bg-surface-container-lowest p-4 shadow-lg flex flex-col gap-3";
  el.innerHTML = `<p class="font-body font-bold text-base text-on-surface">Let your buddy stay in your notifications? 🔔</p>
<p class="font-body font-medium text-sm text-on-surface-variant">He nudges you to stand up and drink water, and comes back if you swipe him away.</p>
<div class="flex gap-2"><button data-notify-yes class="flex-1 rounded-xl bg-primary text-on-primary border-b-4 border-primary-dim font-label font-bold py-3 active:translate-y-0.5" type="button">Allow notifications</button><button data-notify-no class="rounded-xl border-2 border-b-4 border-outline-variant px-4 font-label font-bold text-on-surface-variant" type="button">Not now</button></div>`;
  overlay.append(el);
  const close = () => el.remove();
  el.querySelector("[data-notify-no]").onclick = close;
  el.querySelector("[data-notify-yes]").onclick = async () => {
    close();
    if (Notification.permission === "default") await Notification.requestPermission();
    if (Notification.permission === "granted") await setBuddyNotification(true);
  };
}

function maybeAsk() {
  if (!notificationsSupported() || !pushSupported() || !store.get().profile) return;
  if (Notification.permission !== "default" || localStorage.getItem(ASKED_KEY)) return;
  if (!/^#\/today/.test(location.hash) && location.hash !== "") return;
  const tourOpen = document.querySelector(".tour") || (localStorage.getItem("fitbuddy:tour-pending") && !localStorage.getItem("fitbuddy:tour-done"));
  if (tourOpen) return; // let the tour finish first
  localStorage.setItem(ASKED_KEY, "1");
  askSheet();
}

/** Permission already granted: the always-on buddy is on unless the user turned it off. */
function defaultOn() {
  if (!notificationsSupported() || Notification.permission !== "granted") return;
  if (store.get().settings?.buddyNotify === undefined && store.get().profile) {
    store.update((s) => ({ ...s, settings: { ...s.settings, buddyNotify: true } }));
  }
}

export function initPushState() {
  if (!notificationsSupported()) return;
  defaultOn();
  if (buddyEnabled() && pushSupported()) syncSubscription().then(() => syncPushState({ force: true }));
  store.subscribe(() => {
    clearTimeout(timer);
    timer = setTimeout(() => syncPushState(), 1500);
  });
  setInterval(() => document.visibilityState === "visible" && syncPushState({ force: true }), SYNC_EVERY_MS);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && syncPushState({ force: true }));
  window.addEventListener("hashchange", () => setTimeout(maybeAsk, 1500));
  setTimeout(maybeAsk, 2500);
}

initPushState();
