// Shared chrome: top stats bar, bottom tab bar, toasts.
import { html, icon, mount, raw } from "./html.js";
import { renderTpl } from "./tpl.js";
import topbarTpl from "../templates/topbar.tpl?raw";
import tabbarTpl from "../templates/tabbar.tpl?raw";
import * as store from "../store.js";

const { hearts, levelFor } = store.progress;

export function topBar() {
  const s = store.get();
  return raw(renderTpl(topbarTpl, { streak: s.streak, xp: s.xp.toLocaleString("en-IN"), hearts: `${hearts(s.hp)}/5`, level: levelFor(s.xp) }));
}

const TABS = [
  ["today", "Today", "today", "#/today"],
  ["log", "Log", "edit_note", "#/today?log=1"],
  ["map", "Map", "map", "#/map"],
  ["day", "Progress", "monitoring", "#/day"],
  ["profile", "Profile", "person", "#/profile"],
];

export function tabBar(active) {
  return raw(renderTpl(tabbarTpl, { tabs: TABS.map(([id, label, icon, href]) => ({ label, icon, href, on: id === active })) }));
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
