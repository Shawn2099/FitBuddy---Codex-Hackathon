// Live events between FitBuddy windows (app, desktop buddy) on this device: reps, logs, level-ups.
const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("fitbuddy") : null;
const local = new Set();

/** Send to every other window and to listeners in this one. */
export function post(msg) {
  channel?.postMessage(msg);
  for (const fn of local) fn(msg);
}

export function on(fn) {
  const h = (e) => fn(e.data);
  channel?.addEventListener("message", h);
  local.add(fn);
  return () => {
    channel?.removeEventListener("message", h);
    local.delete(fn);
  };
}
