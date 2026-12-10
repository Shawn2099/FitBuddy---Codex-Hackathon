// Keeps the ChatGPT app (server/mcp.js) in step with this browser: pushes a compact snapshot of the day,
// and applies logs/promises made from ChatGPT (queued on the server) to the local store.
import * as store from "./store.js";
import { toast } from "./ui/shell.js";

const PROMISES_KEY = "fitbuddy:promises";
const POLL_MS = 20000;
let timer = null;
let lastBody = "";
let applied = []; // ids applied locally, reported with the next snapshot so the server can drop them

function readPromises() {
  try {
    const v = JSON.parse(localStorage.getItem(PROMISES_KEY));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Compact picture of the day for ChatGPT. Pure given the store state and promises. */
export function buildSnapshot(state, promises = [], now = new Date()) {
  const { progress } = store;
  const day = progress.dayStats(state, now);
  const logs = day.logs ?? {};
  const week = [];
  for (let i = 6; i >= 0; i--) {
    const k = progress.dayKey(new Date(now.getTime() - i * 86400000));
    const d = state.days?.[k];
    week.push({ day: k, xp: d?.xp ?? 0, reps: d?.reps ?? 0 });
  }
  return {
    name: state.profile?.name ?? "",
    streak: state.streak ?? 0,
    xp: state.xp ?? 0,
    level: progress.levelFor(state.xp ?? 0),
    day: progress.dayKey(now),
    lastActiveDay: state.lastActiveDay ?? null,
    today: { ...Object.fromEntries(Object.keys(progress.LOG_ITEMS).map((id) => [id, logs[id] ?? 0])), workouts: day.sessions ?? 0, reps: day.reps ?? 0 },
    week,
    promises: promises.slice(-30),
    updatedAt: now.getTime(),
  };
}

async function api(path, body) {
  const r = await fetch(`/api/sync/${path}`, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  if (!r.ok) throw new Error(`sync ${path} ${r.status}`);
  return r.json();
}

export async function pushSnapshot() {
  const state = store.get();
  if (!state.profile) return;
  const snapshot = buildSnapshot(state, readPromises());
  const ids = applied;
  const key = JSON.stringify({ ...snapshot, updatedAt: 0, ids });
  if (key === lastBody) return;
  try {
    await api("snapshot", { snapshot, applied: ids });
    lastBody = key;
    applied = applied.filter((id) => !ids.includes(id));
  } catch {
    // Server unreachable (offline or old server): try again on the next change.
  }
}

function schedulePush() {
  clearTimeout(timer);
  timer = setTimeout(pushSnapshot, 400);
}

/** Apply what ChatGPT queued: logs go through the normal store, promises into localStorage. */
export async function pollPending() {
  if (!store.get().profile) return;
  let pending;
  try {
    pending = (await api("pending")).pending ?? [];
  } catch {
    return;
  }
  if (!pending.length) return;
  const done = [];
  const ids = [];
  const known = new Set(readPromises().map((p) => p.id));
  const fresh = [];
  for (const e of pending) {
    if (e.type === "log" && e.item in store.progress.LOG_ITEMS) {
      for (let i = 0; i < Math.min(20, e.count ?? 1); i++) {
        store.logItem(e.item);
        done.push(e.item);
      }
    } else if (e.type === "promise" && e.promise?.id && !known.has(e.promise.id)) {
      fresh.push(e.promise);
    }
    ids.push(e.id);
  }
  if (fresh.length) {
    try {
      localStorage.setItem(PROMISES_KEY, JSON.stringify([...readPromises(), ...fresh]));
    } catch {
      // Storage full: the promise is dropped, not retried forever.
    }
  }
  applied = [...applied, ...ids];
  try {
    await api("ack", { ids });
    applied = applied.filter((id) => !ids.includes(id));
  } catch {
    // The next snapshot also reports these ids.
  }
  const parts = [];
  if (done.length) {
    const counts = {};
    for (const i of done) counts[i] = (counts[i] ?? 0) + 1;
    parts.push(Object.entries(counts).map(([k, n]) => `${n} ${k}`).join(", "));
  }
  if (fresh.length) parts.push(`promise: ${fresh[0].text}`);
  if (parts.length) toast(`Logged from ChatGPT: ${parts.join(", ")}`, { iconName: done.length ? store.progress.LOG_ITEMS[done[0]].icon : "check_circle" });
  pushSnapshot();
}

export function initSync() {
  store.subscribe(schedulePush);
  window.addEventListener("storage", (e) => e.key === PROMISES_KEY && schedulePush());
  const tick = () => document.visibilityState === "visible" && pollPending().then(pushSnapshot);
  document.addEventListener("visibilitychange", tick);
  setInterval(tick, POLL_MS);
  pushSnapshot().then(pollPending);
}
