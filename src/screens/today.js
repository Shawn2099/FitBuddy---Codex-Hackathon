// Today: buddy greeting, ONE next-step card, a tiny progress strip, two workout rows and a call link.
import { $, $$ } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { buddyPhoto } from "../ui/buddy.js";
import tpl from "../templates/today.tpl?raw";
import { topBar, tabBar, toast } from "../ui/shell.js";
import { openQuickLog } from "../ui/quicklog.js";
import * as store from "../store.js";
import { buildPlan, nextNudge } from "../plan/plan.js";
import { openPromises } from "../state/promises.js";
import { nextStep } from "./next-step.js";
import { todaysCoachDrill } from "../state/coachPlan.js";
import { cachedHealth, refreshHealth } from "../health/client.js";

export function render(app, params) {
  function draw() {
    const s = store.get();
    const profile = s.profile;
    const minutes = Math.round(store.minutesSitting());
    const day = store.progress.dayStats(s);
    const plan = buildPlan(profile, { mode: "desk", energy: "okay", minutesSitting: minutes, history: s.history });
    const nudge = nextNudge({ hour: new Date().getHours(), minutesSitting: minutes, logs: day.logs, lastLog: store.runtime.lastLog });
    const step = nextStep({ minutesSitting: minutes, timeline: day.timeline, promises: openPromises(), coachDrill: todaysCoachDrill(store.progress.dayKey()), health: cachedHealth()?.today });

    view(app, tpl, {
      topbar: topBar(),
      tabbar: tabBar("today"),
      greeting: nudge?.text ?? `Hi ${profile.name}!`,
      photo: buddyPhoto(),
      step,
      deskLine: `${plan.exercises.length} moves · ${Math.max(1, Math.round(plan.seconds / 60))} min`,
      water: day.logs.water ?? 0,
      moves: day.sessions,
      snacks: day.logs.snack ?? 0,
    });

    const buddy = $("[data-buddy]", app);
    buddy.onclick = () => openQuickLog(() => draw());
    buddy.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && buddy.click();
    $("[data-stats]", app).onclick = () => openQuickLog(() => draw());
    $$("[data-go]", app).forEach((b) => (b.onclick = () => (location.hash = `#/setup?mode=${b.dataset.go}`)));
    $("[data-next-step-action]", app).onclick = () => {
      if (step.action === "water" || step.action === "walk") {
        const r = store.logItem(step.action);
        toast(r.reply, { iconName: step.action === "walk" ? "directions_walk" : "water_drop" });
        draw();
      } else if (step.action === "snap") location.hash = "#/snap";
      else if (step.action === "coach") location.hash = "#/coach?plan=today";
      else location.hash = `#/setup?mode=${step.action}`;
    };
  }

  draw();
  let alive = true;
  refreshHealth({ maxAge: 5 * 60000 }).then((h) => h && alive && draw()); // optional Google Health numbers for the steps nudge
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
    alive = false;
    unsub();
    clearInterval(timer);
  };
}
