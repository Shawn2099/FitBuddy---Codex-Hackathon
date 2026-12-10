// Shared chrome: top stats bar, bottom tab bar, toasts.
import { html, icon, mount } from "./html.js";
import * as store from "../store.js";

const { hearts, levelFor } = store.progress;

export function topBar() {
  const s = store.get();
  return html`<header class="mb-4 flex items-center justify-between">
    <a href="#/today" class="flex items-center gap-1 text-xl font-extrabold text-teal-deep">${icon("fitness_center")} FitBuddy</a>
    <div class="flex items-center gap-2 text-sm font-bold">
      <span class="chip bg-marigold-soft text-marigold-dark" title="Day streak">${icon("local_fire_department", "text-base")} ${s.streak}</span>
      <span class="chip bg-teal-soft text-teal-deep" title="XP, level ${levelFor(s.xp)}">${icon("diamond", "text-base")} ${s.xp}</span>
      <span class="chip bg-[#ffe3e3] text-heart" title="Health points">${icon("favorite", "text-base")} ${hearts(s.hp)}/5</span>
    </div>
  </header>`;
}

const TABS = [
  ["today", "Today", "today"],
  ["log", "Log", "add_circle"],
  ["day", "My day", "insights"],
  ["profile", "Profile", "person"],
];

export function tabBar(active) {
  return html`<nav class="fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-white pb-[env(safe-area-inset-bottom)]">
    <div class="mx-auto flex max-w-md justify-around px-2 py-2">
      ${TABS.map(
        ([id, label, ic]) => html`<a href="${id === "log" ? "#/today?log=1" : `#/${id}`}" class="flex min-w-16 flex-col items-center rounded-2xl px-3 py-1 text-xs font-semibold ${active === id ? "bg-teal-soft text-teal-deep" : "text-muted"}" ${active === id ? html`aria-current="page"` : ""}>
          ${icon(ic, "text-2xl")}${label}
        </a>`,
      )}
    </div>
  </nav>`;
}

let toastTimer;
export function toast(text, { iconName = "celebration", sub = "" } = {}) {
  const el = document.getElementById("toast");
  mount(
    el,
    html`<div class="pop-in fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border-2 border-b-4 border-teal-dark bg-white px-4 py-3 shadow-lg">
      ${icon(iconName, "text-3xl text-teal")}
      <div class="flex-1"><p class="font-bold">${text}</p>${sub ? html`<p class="text-sm text-muted">${sub}</p>` : ""}</div>
    </div>`,
  );
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.innerHTML = ""), 2600);
}
