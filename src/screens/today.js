// Today: buddy greeting, ONE next-step card, a tiny progress strip, two workout rows and a call link.
import { $, $$ } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { buddyPhoto } from "../ui/buddy.js";
import tpl from "../templates/today.tpl?raw";
import { topBar, tabBar, toast } from "../ui/shell.js";
import { openQuickLog } from "../ui/quicklog.js";
import * as store from "../store.js";
import { nextNudge } from "../plan/plan.js";
import { openPromises } from "../state/promises.js";
import { nextStep } from "./next-step.js";
import { todaysCoachDrill } from "../state/coachPlan.js";
import { cachedHealth, refreshHealth } from "../health/client.js";

const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** Pure: the Move and Intake lines/bars and the sitting note for the Today panel. */
export const STEP_GOAL = 8000;

/** Pure: the "Your body today" tiles (steps, sleep, resting heart rate, active minutes). "" when there are no numbers. */
export function bodyStrip(health) {
  const t = health?.today;
  if (!t) return "";
  const n = (v) => (Number.isFinite(v) ? Number(v).toLocaleString("en-IN") : "-");
  const steps = Number.isFinite(t.steps) ? Math.round(t.steps) : null;
  const pct = steps == null ? 0 : Math.min(100, Math.round((steps / STEP_GOAL) * 100));
  const hr = t.restingHr ?? t.avgHr;
  const tile = (icon, value, label, extra = "") =>
    `<a class="min-w-0 bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl p-2.5 flex flex-col items-center text-center gap-0.5 active:translate-y-0.5" href="#/day" data-body-tile="${label}"><span class="text-xl leading-none" aria-hidden="true">${icon}</span><span class="font-title-md text-title-md text-on-surface leading-tight">${value}</span><span class="font-label-md text-label-md text-on-surface-variant">${label}</span>${extra}</a>`;
  const bar = `<span class="mt-1 h-1.5 w-full bg-surface-container rounded-full overflow-hidden" aria-label="${pct}% of ${STEP_GOAL.toLocaleString("en-IN")} steps"><span class="block h-full bg-primary-container rounded-full" style="width: ${pct}%;"></span></span>`;
  return `<section aria-label="Your body today" data-body-strip="">
<div class="flex items-baseline justify-between mb-2"><h2 class="font-title-lg text-title-lg text-on-surface">Your body today</h2><span class="font-label-md text-label-md text-on-surface-variant">Google Health${health.sample ? " · sample" : ""}</span></div>
<div class="grid grid-cols-2 min-[400px]:grid-cols-4 gap-2">${tile("🚶", n(steps), "steps", bar)}${tile("😴", Number.isFinite(t.sleepHours) ? `${t.sleepHours} h` : "-", "sleep")}${tile("❤️", Number.isFinite(hr) ? `${hr}` : "-", "resting bpm")}${tile("🔥", Number.isFinite(t.activeMinutes) ? `${t.activeMinutes}` : "-", "active min")}</div></section>`;
}

export function todayPanel(day, health, minutes) {
  const breaks = day.deskBreaks ?? 0;
  const workouts = day.sessions ?? 0;
  const steps = Number.isFinite(health?.steps) ? Math.round(health.steps) : null;
  const walks = day.logs?.walk ?? 0;
  const parts = [plural(breaks, "desk break"), plural(workouts, "workout")];
  if (walks) parts.push(plural(walks, "walk"));
  if (steps != null) parts.push(`${steps.toLocaleString("en-IN")} steps`);
  const l = day.logs ?? {};
  const meals = l.meal ?? 0;
  const bits = [];
  if (meals) bits.push(plural(meals, "meal"));
  if (l.snack) bits.push(plural(l.snack, "snack"));
  if (l.chai) bits.push(`${l.chai} chai`);
  if (l.fruit) bits.push(`${l.fruit} fruit`);
  return {
    moveLine: parts.join(" · "),
    movePct: Math.min(100, Math.max(Math.round(((breaks + workouts * 2 + walks) / 4) * 100), steps == null ? 0 : Math.round((steps / STEP_GOAL) * 100))),
    intakeLine: bits.length ? bits.join(" · ") : "Nothing logged yet. Tap the buddy or snap a meal.",
    intakePct: Math.min(100, Math.round((meals / 3) * 100)),
    sitMin: minutes,
    sitNote: minutes >= 45 ? "Time to stretch, machane." : "Stand up every 45 min.",
  };
}

export function render(app, params) {
  function draw() {
    const s = store.get();
    const profile = s.profile;
    const minutes = Math.round(store.minutesSitting());
    const day = store.progress.dayStats(s);
    const nudge = nextNudge({ hour: new Date().getHours(), minutesSitting: minutes, logs: day.logs, lastLog: store.runtime.lastLog });
    const step = nextStep({ minutesSitting: minutes, timeline: day.timeline, promises: openPromises(), coachDrill: todaysCoachDrill(store.progress.dayKey()), health: cachedHealth()?.today });

    view(app, tpl, {
      topbar: topBar(),
      tabbar: tabBar("today"),
      greeting: nudge?.text ?? (profile.name ? `Hi ${profile.name}!` : "Hi!"),
      photo: buddyPhoto(),
      step,
      water: day.logs.water ?? 0,
      waterPct: Math.min(100, Math.round(((day.logs.water ?? 0) / 8) * 100)),
      bodyStrip: bodyStrip(cachedHealth()),
      ...todayPanel(day, cachedHealth()?.today, minutes),
    });

    const buddy = $("[data-buddy]", app);
    buddy.onclick = () => openQuickLog(() => draw());
    buddy.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && buddy.click();
    $("[data-add-water]", app).onclick = () => {
      const r = store.logItem("water");
      toast(r.reply, { iconName: "water_drop" });
      draw();
    };
    $("[data-snap]", app).onclick = () => (location.hash = "#/snap");
    $$("[data-go]", app).forEach((b) => (b.onclick = () => (location.hash = `#/setup?mode=${b.dataset.go}&quick=1`)));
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
