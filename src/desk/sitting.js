// Sitting reminder: a plain timer while the app is open (webcam "still at desk" detection is P1).
// Every minute: add to today's sitting time; at 50+ minutes, nudge once per sitting stretch.
import * as store from "../store.js";
import { nextNudge } from "../plan/plan.js";
import { showNudge } from "../notify.js";
import { updateFloatingBuddy } from "./float.js";

export const SIT_LIMIT_MIN = 50;
let nudgedAt = 0;
export const sittingState = { inWorkout: false };

function tick() {
  if (sittingState.inWorkout) return;
  store.update((s) => store.progress.addSitMinutes(s, 1));
  const minutes = store.minutesSitting();
  updateFloatingBuddy();
  if (!store.get().settings?.nudges) return;
  const nudge = nextNudge({
    hour: new Date().getHours(),
    minutesSitting: minutes,
    logs: store.progress.dayStats(store.get()).logs,
    lastLog: null,
  });
  if (!nudge) return;
  // Move nudges repeat every 10 min while still sitting (snooze); water nudges at most hourly.
  const since = Date.now() - nudgedAt;
  if (nudge.kind === "move" && since < 10 * 60000) return;
  if (nudge.kind === "water" && since < 60 * 60000) return;
  nudgedAt = Date.now();
  // In the desktop app the buddy on the desktop shows the nudge itself.
  if (window.fitbuddyDesktop) return;
  showNudge(nudge);
}

export function startSittingClock() {
  setInterval(tick, 60000);
}
