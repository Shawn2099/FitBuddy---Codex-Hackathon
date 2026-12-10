// Today: Desk/Home switch, buddy with a kind nudge, sitting ring, the personalised next session, today's stats.
import { $, $$ } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { buddyPhoto } from "../ui/buddy.js";
import tpl from "../templates/today.tpl?raw";
import { topBar, tabBar, toast } from "../ui/shell.js";
import { openQuickLog } from "../ui/quicklog.js";
import * as store from "../store.js";
import { buildPlan, nextNudge } from "../plan/plan.js";
import { EXERCISES } from "../reps/exercises.js";
import { floatSupported, openFloatingBuddy } from "../desk/float.js";
import { enableNotifications, notificationsSupported } from "../notify.js";

const MODE_KEY = "fitbuddy:mode";

export function render(app, params) {
  let mode = localStorage.getItem(MODE_KEY) ?? "desk";

  function draw() {
    const s = store.get();
    const profile = s.profile;
    const minutes = Math.round(store.minutesSitting());
    const day = store.progress.dayStats(s);
    const plan = buildPlan(profile, { mode, energy: "okay", minutesSitting: minutes, history: s.history });
    const nudge = nextNudge({ hour: new Date().getHours(), minutesSitting: minutes, logs: day.logs, lastLog: store.runtime.lastLog });
    const greeting =
      nudge?.text ??
      (mode === "desk" ? `Hi ${profile.name}! ${minutes} min sitting. Desk snack soon?` : `Ready to move, ${profile.name}?`);
    const ring = Math.min(1, minutes / 50);

    view(app, tpl, {
      topbar: topBar(),
      tabbar: tabBar(params.log ? "log" : "today"),
      deskOn: mode === "desk",
      homeOn: mode === "home",
      greeting,
      photo: buddyPhoto(),
      minutes,
      ringOffset: (264 * (1 - ring)).toFixed(1),
      planKicker: `${mode === "desk" ? "Your next desk snack" : "Your home workout"} · ${Math.max(1, Math.round(plan.seconds / 60))} min`,
      plan,
      exercises: plan.exercises.map((e) => ({ ...e, icon: EXERCISES[e.id].icon })),
      startLabel: mode === "desk" ? "START DESK SNACK" : "START WORKOUT",
      water: day.logs.water ?? 0,
      moves: day.sessions,
      snacks: day.logs.snack ?? 0,
      canFloat: Boolean(window.fitbuddyDesktop) || (floatSupported() && !window.matchMedia?.("(pointer: coarse)").matches),
      canNotify: notificationsSupported() && Notification.permission !== "granted",
    });

    $$("[data-mode]", app).forEach(
      (b) =>
        (b.onclick = () => {
          mode = b.dataset.mode;
          localStorage.setItem(MODE_KEY, mode);
          draw();
        }),
    );
    const buddy = $("[data-buddy]", app);
    buddy.onclick = () => openQuickLog(() => draw());
    buddy.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && buddy.click();
    $("[data-start]", app).onclick = () => (location.hash = `#/setup?mode=${mode}`);
    $("[data-float]", app)?.addEventListener("click", async () => {
      // Desktop app: show/hide the borderless buddy. Browser: Chrome's picture-in-picture window.
      if (window.fitbuddyDesktop) return window.fitbuddyDesktop.togglePet();
      const ok = await openFloatingBuddy().catch(() => false);
      if (!ok) toast("Floating buddy needs desktop Chrome", { iconName: "info" });
    });
    $("[data-notify]", app)?.addEventListener("click", async () => {
      const r = await enableNotifications();
      toast(r === "granted" ? "Nudges on! I'll ping you after long sits" : "Nudges stay in the app then", { iconName: "notifications" });
      draw();
    });
  }

  draw();
  if (params.log) {
    if (["water", "snack"].includes(params.log)) {
      const r = store.logItem(params.log);
      toast(r.reply, { iconName: store.progress.LOG_ITEMS[params.log].icon });
      draw();
    } else openQuickLog(() => draw());
  }
  const unsub = store.subscribe(() => {
    if (!document.getElementById("overlay").childElementCount) draw();
  });
  const timer = setInterval(draw, 60000);
  return () => {
    unsub();
    clearInterval(timer);
  };
}
