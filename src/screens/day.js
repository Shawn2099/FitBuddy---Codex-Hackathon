// My day: time sat, sitting breaks, reps, water, chai, snacks, a timeline, and one kind tip for tomorrow.
import { html, icon, mount } from "../ui/html.js";
import { buddyHtml } from "../ui/buddy.js";
import { topBar, tabBar } from "../ui/shell.js";
import * as store from "../store.js";

const { LOG_ITEMS, dayStats } = store.progress;

export function insightFor(day, hourNow = new Date().getHours()) {
  const water = day.logs.water ?? 0;
  if (water < 4 && hourNow >= 12) return "Tomorrow: 2 waters before 3 PM. Your body will thank you.";
  if (day.deskBreaks === 0 && day.sitMinutes >= 60) return "Tomorrow: one desk snack before lunch. Just 1 minute!";
  if (day.deskBreaks >= 3) return "Spine saved today! Same rhythm tomorrow, eda.";
  if (day.reps >= 50) return "Big rep day! Maybe a stretchy, easy day tomorrow.";
  return "Solid day. Keep the streak glowing!";
}

export function render(app) {
  const s = store.get();
  const day = dayStats(s);
  const sat = `${Math.floor(day.sitMinutes / 60)}h ${day.sitMinutes % 60}m`;
  const start = new Date();
  start.setHours(8, 0, 0, 0);
  const span = 12 * 3600000; // 8 AM - 8 PM

  mount(
    app,
    html`<main class="screen">
      ${topBar()}
      <h1 class="text-3xl font-extrabold">Your day with Buddy</h1>
      <p class="text-muted">${new Date().toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}</p>

      <section class="card mt-4 flex flex-col items-center p-5 text-center">
        ${buddyHtml({ size: 90, crown: day.xp >= 100 })}
        <p class="mt-3 text-lg font-bold">${day.sessions ? "Solid work today, machane. Zero guilt, full vibes." : "Every move counts. Even one counts!"}</p>
        <div class="mt-3 flex gap-2">
          <span class="chip bg-gold-soft text-gold-dark">${icon("diamond", "text-base")} XP +${day.xp} today</span>
          <span class="chip bg-marigold-soft text-marigold-dark">${icon("local_fire_department", "text-base")} ${s.streak}</span>
        </div>
      </section>

      <section class="mt-4 grid grid-cols-2 gap-2">
        ${tile("chair", sat, "Sat")}
        ${tile("self_improvement", day.deskBreaks, "Sitting breaks")}
        ${tile("repeat", day.reps, "Reps")}
        ${tile("water_drop", `${day.logs.water ?? 0}/8`, "Water")}
        ${tile("local_cafe", day.logs.chai ?? 0, "Chai")}
        ${tile("cookie", day.logs.snack ?? 0, "Snacks")}
        ${tile("nutrition", day.logs.fruit ?? 0, "Fruit")}
        ${tile("restaurant", day.logs.meal ?? 0, "Meals")}
      </section>

      <section class="card mt-4 p-4">
        <p class="font-bold">Timeline</p>
        <div class="relative mt-6 mb-2 h-10">
          <div class="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line"></div>
          ${day.timeline.map((e) => {
            const pct = Math.min(100, Math.max(0, ((e.t - start.getTime()) / span) * 100));
            const kind = e.kind.startsWith("session") ? "session" : e.kind;
            const ic = kind === "session" ? "directions_run" : (LOG_ITEMS[kind]?.icon ?? "circle");
            return html`<span class="absolute top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white ${kind === "session" ? "bg-marigold" : "bg-teal"} text-white" style="left:${pct.toFixed(1)}%" title="${kind}">${icon(ic, "text-base")}</span>`;
          })}
        </div>
        <div class="flex justify-between text-xs text-muted"><span>8 AM</span><span>2 PM</span><span>8 PM</span></div>
      </section>

      <section class="card mt-4 flex items-start gap-3 p-4">
        ${icon("auto_awesome", "text-2xl text-gold-dark")}
        <p class="font-semibold">${insightFor(day)}</p>
      </section>
    </main>
    ${tabBar("day")}`,
  );
}

function tile(ic, value, label) {
  return html`<div class="card flex items-center gap-3 p-3">${icon(ic, "rounded-xl bg-teal-soft p-2 text-teal-deep")}<div><b class="text-lg">${value}</b><p class="text-xs text-muted">${label}</p></div></div>`;
}
