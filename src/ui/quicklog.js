// Quick log: tap the buddy, a bubble menu fans out around it; one tap logs one item.
import { html, icon, mount, $$ } from "./html.js";
import { buddyHtml, bounce } from "./buddy.js";
import * as store from "../store.js";
import { toast } from "./shell.js";
import { sfx } from "../audio/sfx.js";

const { LOG_ITEMS, dayStats } = store.progress;
const ORDER = ["water", "chai", "snack", "fruit", "meal", "walk"];
const COLORS = {
  water: "bg-teal border-teal-dark text-white",
  chai: "bg-marigold border-marigold-dark text-white",
  snack: "bg-gold border-gold-dark text-ink",
  fruit: "bg-white border-line text-teal-deep",
  meal: "bg-white border-line text-marigold-dark",
  walk: "bg-teal border-teal-dark text-white",
};

export function openQuickLog(onLogged) {
  const overlay = document.getElementById("overlay");
  const logs = dayStats(store.get()).logs;
  const radius = 125;
  mount(
    overlay,
    html`<div class="fixed inset-0 z-40 flex flex-col items-center justify-center bg-ink/60 px-4 backdrop-blur-sm" data-ql-backdrop role="dialog" aria-modal="true" aria-label="Quick log">
      <div class="pop-in w-full max-w-md rounded-3xl bg-cream p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-bold tracking-widest text-teal-deep uppercase">Quick log</p>
            <h2 class="text-2xl font-extrabold">Tap what you just had</h2>
          </div>
          <button class="grid size-11 place-items-center rounded-full border-2 border-line bg-white" data-ql-close aria-label="Close">${icon("close")}</button>
        </div>
        <div class="mt-3 flex flex-wrap gap-2" data-ql-counts>${counts(logs)}</div>
        <div class="relative mx-auto mt-4 h-[320px] w-[320px]">
          <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" data-ql-buddy>${buddyHtml({ size: 84 })}</div>
          ${ORDER.map((id, i) => {
            const a = (i / ORDER.length) * Math.PI * 2 - Math.PI / 2;
            const x = Math.round(Math.cos(a) * radius);
            const y = Math.round(Math.sin(a) * radius);
            return html`<div class="absolute top-1/2 left-1/2" style="transform:translate(calc(-50% + ${x}px), calc(-50% + ${y}px))">
              <button class="pop-in flex size-[78px] flex-col items-center justify-center rounded-full border-2 border-b-4 text-xs font-bold active:translate-y-1 ${COLORS[id]}"
                style="animation-delay:${i * 40}ms" data-ql-item="${id}">
                ${icon(LOG_ITEMS[id].icon, "text-3xl")}${LOG_ITEMS[id].label}
              </button>
            </div>`;
          })}
        </div>
      </div>
    </div>`,
  );
  const close = () => (overlay.innerHTML = "");
  overlay.querySelector("[data-ql-close]").onclick = close;
  overlay.querySelector("[data-ql-backdrop]").onclick = (e) => {
    if (e.target.matches("[data-ql-backdrop]")) close();
  };
  for (const btn of $$("[data-ql-item]", overlay)) {
    btn.onclick = () => {
      const r = store.logItem(btn.dataset.qlItem);
      sfx.pop();
      bounce(overlay.querySelector("[data-ql-buddy]"), 1.2);
      mount(overlay.querySelector("[data-ql-counts]"), counts(dayStats(store.get()).logs));
      toast(r.reply, { iconName: LOG_ITEMS[btn.dataset.qlItem].icon, sub: r.hpGain ? `+${r.hpGain} HP` : "Logged" });
      onLogged?.(btn.dataset.qlItem, r);
    };
  }
  document.addEventListener(
    "keydown",
    function onKey(e) {
      if (e.key === "Escape") {
        close();
        document.removeEventListener("keydown", onKey);
      }
    },
  );
}

function counts(logs) {
  return html`${["water", "chai", "snack", "fruit"].map(
    (id) => html`<span class="chip border-2 border-line bg-white">${icon(LOG_ITEMS[id].icon, "text-base text-teal")} ${LOG_ITEMS[id].label} ${logs[id] ?? 0}${id === "water" ? "/8" : ""}</span>`,
  )}`;
}
