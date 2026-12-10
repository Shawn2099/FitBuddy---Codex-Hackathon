// Profile: buddy, level, stat grid, this week's reps chart, badges.
import { html, icon, mount } from "../ui/html.js";
import { buddyHtml } from "../ui/buddy.js";
import { topBar, tabBar } from "../ui/shell.js";
import * as store from "../store.js";
import { BADGES, earnedBadges } from "../state/badges.js";

export function render(app) {
  const s = store.get();
  const p = s.profile;
  const level = store.progress.levelFor(s.xp);
  const earned = earnedBadges(s);
  const week = lastSevenDays(s);
  const maxReps = Math.max(10, ...week.map((d) => d.reps));
  const totalReps = Object.values(s.days).reduce((a, d) => a + d.reps, 0);

  mount(
    app,
    html`<main class="screen">
      ${topBar()}
      <section class="flex flex-col items-center text-center">
        ${buddyHtml({ size: 110 })}
        <h1 class="mt-2 text-2xl font-extrabold">${p.name}</h1>
        <p class="text-muted">Level ${level} · ${s.xp % store.progress.XP_PER_LEVEL}/${store.progress.XP_PER_LEVEL} XP to next</p>
      </section>
      <section class="mt-5 grid grid-cols-2 gap-2">
        ${tile("local_fire_department", `${s.streak} day`, "streak")}
        ${tile("diamond", s.xp, "XP")}
        ${tile("repeat", totalReps, "reps")}
        ${tile("favorite", `${store.progress.hearts(s.hp)}/5`, "hearts")}
      </section>
      <section class="card mt-4 p-4">
        <p class="font-bold">This week</p>
        <div class="mt-4 flex h-32 items-end justify-between gap-2">
          ${week.map(
            (d) => html`<div class="flex flex-1 flex-col items-center gap-1">
              <div class="w-full rounded-t-lg ${d.today ? "bg-teal" : "bg-teal-dark/70"}" style="height:${Math.max(4, (d.reps / maxReps) * 100)}px" title="${d.reps} reps"></div>
              <span class="text-xs font-semibold text-muted">${d.label}</span>
            </div>`,
          )}
        </div>
      </section>
      <section class="mt-4">
        <p class="mb-2 flex justify-between font-bold">Badges <span class="text-sm text-teal-deep">${earned.size} of ${BADGES.length}</span></p>
        <div class="grid grid-cols-3 gap-2">
          ${BADGES.map(
            (b) => html`<div class="card flex flex-col items-center p-3 text-center ${earned.has(b.id) ? "border-gold-dark bg-gold-soft" : "opacity-50"}" title="${b.hint}">
              ${icon(earned.has(b.id) ? b.icon : "lock", `text-3xl ${earned.has(b.id) ? "text-gold-dark" : "text-muted"}`)}
              <span class="mt-1 text-xs font-bold">${b.label}</span>
            </div>`,
          )}
        </div>
      </section>
      <a href="#/settings" class="btn-ghost mt-6">${icon("settings")} Settings</a>
    </main>
    ${tabBar("profile")}`,
  );
}

function tile(ic, value, label) {
  return html`<div class="card flex items-center gap-3 p-3">${icon(ic, "rounded-xl bg-marigold-soft p-2 text-marigold-dark")}<div><b class="text-lg">${value}</b><p class="text-xs text-muted">${label}</p></div></div>`;
}

function lastSevenDays(s) {
  const labels = ["S", "M", "T", "W", "T", "F", "S"];
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({ label: labels[d.getDay()], reps: s.days[store.progress.dayKey(d)]?.reps ?? 0, today: i === 0 });
  }
  return out;
}
