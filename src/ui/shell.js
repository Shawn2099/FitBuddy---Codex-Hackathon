// Shared chrome: top stats bar, bottom tab bar, toasts.
import { html, icon, mount, raw } from "./html.js";
import { renderTpl } from "./tpl.js";
import topbarTpl from "../templates/topbar.tpl?raw";
import tabbarTpl from "../templates/tabbar.tpl?raw";
import * as store from "../store.js";
import { buddyPhoto } from "./buddy.js";

const { hearts, levelFor } = store.progress;

export function topBar() {
  const s = store.get();
  const h = hearts(s.hp);
  return raw(
    renderTpl(topbarTpl, {
      photo: buddyPhoto(),
      streak: s.streak,
      xp: s.xp.toLocaleString("en-IN"),
      hearts: `${h}/5`,
      streakTip: `${s.streak}-day streak: days in a row you moved`,
      xpTip: `${s.xp.toLocaleString("en-IN")} XP, level ${levelFor(s.xp)}: points you earn from reps`,
      heartsTip: `Energy ${h}/5: drops when you skip, refills when you move`,
    }),
  );
}

// Tap a stat chip to see what it means (one line under the top bar).
let tipTimer;
document.addEventListener("click", (e) => {
  const chip = e.target.closest?.("[data-stat]");
  if (!chip) return;
  const tip = chip.closest("header")?.querySelector("[data-stat-tip]");
  if (!tip) return;
  tip.textContent = chip.dataset.stat;
  tip.classList.remove("hidden");
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => tip.classList.add("hidden"), 3500);
});

const TABS = [
  ["today", "Today", "today", "#/today"],
  ["coach", "Coach", "sports", "#/coach-hub"],
  ["map", "Map", "map", "#/map"],
  ["buddy", "Buddy", "sentiment_satisfied", "#/buddy"],
  ["day", "Progress", "monitoring", "#/day"],
];

export function tabBar(active) {
  return raw(renderTpl(tabbarTpl, { tabs: TABS.map(([id, label, icon, href]) => ({ id, label, icon, href, on: id === active })) }));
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
