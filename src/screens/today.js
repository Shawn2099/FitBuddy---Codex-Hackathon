// Today: Desk/Home switch, buddy with a kind nudge, sitting ring, the personalised next session, today's stats.
import { html, icon, mount, $, $$ } from "../ui/html.js";
import { buddyHtml } from "../ui/buddy.js";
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

    mount(
      app,
      html`<main class="screen">
        ${topBar()}
        <div class="card grid grid-cols-2 gap-1 p-1" role="tablist" aria-label="Workout mode">
          ${[
            ["desk", "Desk", "laptop_mac"],
            ["home", "Home", "home"],
          ].map(
            ([id, label, ic]) =>
              html`<button role="tab" aria-selected="${mode === id}" data-mode="${id}" class="flex h-12 items-center justify-center gap-2 rounded-2xl font-bold ${mode === id ? "border-b-4 border-teal-dark bg-teal text-white" : "text-muted"}">${icon(ic)}${label}</button>`,
          )}
        </div>

        <section class="mt-5 flex items-center gap-3">
          <div data-buddy-wrap>${buddyHtml({ size: 84 })}</div>
          <div class="flex-1">
            <p class="speech">${greeting}</p>
            <p class="mt-1 text-xs font-semibold text-muted">Tap me to log water, chai or a snack</p>
          </div>
          ${mode === "desk"
            ? html`<div class="relative grid size-20 shrink-0 place-items-center" title="Minutes sitting">
                <svg viewBox="0 0 36 36" class="absolute inset-0 -rotate-90"><circle cx="18" cy="18" r="15.5" fill="none" stroke="#e5e1d8" stroke-width="4"/><circle cx="18" cy="18" r="15.5" fill="none" stroke="${ring >= 1 ? "#ff8a1f" : "#0fb5a3"}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(ring * 97.4).toFixed(1)} 97.4"/></svg>
                <div class="text-center leading-tight"><b class="text-xl">${minutes}</b><br /><span class="text-[10px] font-semibold text-muted">min sitting</span></div>
              </div>`
            : ""}
        </section>

        <section class="card mt-5 p-5">
          <p class="text-xs font-bold tracking-widest text-marigold-dark uppercase">${mode === "desk" ? "Your next desk snack" : "Your home workout"} · ${Math.max(1, Math.round(plan.seconds / 60))} min</p>
          <h2 class="mt-1 text-2xl font-extrabold">${plan.title}</h2>
          <ul class="mt-3 flex flex-col gap-2">
            ${plan.exercises.map(
              (e) => html`<li class="flex items-center gap-3 rounded-2xl bg-cream px-3 py-2">${icon(EXERCISES[e.id].icon, "text-teal")}<span class="flex-1 font-semibold">${e.label}</span><span class="text-sm font-bold text-muted">x${e.target}</span></li>`,
            )}
          </ul>
          <p class="mt-3 flex items-start gap-1 text-sm text-muted">${icon("auto_awesome", "text-base text-gold-dark")} ${plan.reason}</p>
          ${plan.safetyNote ? html`<p class="mt-2 rounded-xl bg-marigold-soft p-2 text-xs text-marigold-dark">${plan.safetyNote}</p>` : ""}
          <button class="btn-primary mt-4" data-start>${icon("play_arrow")} Start ${mode === "desk" ? "desk snack" : "workout"}</button>
        </section>

        <h3 class="mt-6 mb-2 font-bold">Today</h3>
        <section class="grid grid-cols-3 gap-2">
          ${stat("water_drop", `${day.logs.water ?? 0}/8`, "Water")}
          ${stat("directions_run", day.sessions, "Moves")}
          ${stat("cookie", day.logs.snack ?? 0, "Snacks")}
        </section>

        ${mode === "desk"
          ? html`<section class="mt-4 grid grid-cols-2 gap-2">
              ${floatSupported() ? html`<button class="btn-ghost h-12 text-xs" data-float>${icon("picture_in_picture_alt")} Float buddy</button>` : ""}
              ${notificationsSupported() && Notification.permission !== "granted" ? html`<button class="btn-ghost h-12 text-xs" data-notify>${icon("notifications")} Nudge me</button>` : ""}
            </section>`
          : ""}
      </main>
      ${tabBar(params.log ? "log" : "today")}`,
    );

    $$("[data-mode]", app).forEach(
      (b) =>
        (b.onclick = () => {
          mode = b.dataset.mode;
          localStorage.setItem(MODE_KEY, mode);
          draw();
        }),
    );
    $("[data-buddy]", app).onclick = () => openQuickLog(() => draw());
    $("[data-start]", app).onclick = () => (location.hash = `#/setup?mode=${mode}`);
    $("[data-float]", app)?.addEventListener("click", async () => {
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

function stat(ic, value, label) {
  return html`<div class="card flex flex-col items-center py-3">${icon(ic, "text-2xl text-teal")}<b class="text-lg">${value}</b><span class="text-xs text-muted">${label}</span></div>`;
}
