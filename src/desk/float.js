// Floating desk buddy: an always-on-top mini window (Chrome Document Picture-in-Picture).
// Pattern from kashav/chrome-ext-document-pip (MIT) and MDN: requestWindow, then copy styles in.
import * as store from "../store.js";
import { buddyHtml, bounce } from "../ui/buddy.js";
import { html, icon, mount } from "../ui/html.js";
import { sfx } from "../audio/sfx.js";

const { LOG_ITEMS } = store.progress;
let pip = null;

export const floatSupported = () => "documentPictureInPicture" in window;

export async function openFloatingBuddy() {
  if (!floatSupported()) return false;
  if (pip && !pip.closed) {
    pip.focus();
    return true;
  }
  pip = await window.documentPictureInPicture.requestWindow({ width: 300, height: 380 });
  for (const sheet of document.styleSheets) {
    try {
      const style = pip.document.createElement("style");
      style.textContent = [...sheet.cssRules].map((r) => r.cssText).join("\n");
      pip.document.head.append(style);
    } catch {
      if (sheet.href) {
        const link = pip.document.createElement("link");
        link.rel = "stylesheet";
        link.href = sheet.href;
        pip.document.head.append(link);
      }
    }
  }
  pip.document.body.className = "bg-cream p-3";
  pip.addEventListener("pagehide", () => (pip = null));
  updateFloatingBuddy();
  return true;
}

export function updateFloatingBuddy() {
  if (!pip || pip.closed) return;
  const minutes = Math.round(store.minutesSitting());
  const due = minutes >= 50;
  const body = pip.document.body;
  mount(
    body,
    html`<div class="flex h-full flex-col items-center gap-2 font-sans">
      <div class="flex w-full items-center justify-between">
        <span class="chip bg-marigold-soft text-marigold-dark">${icon("timer", "text-base")} ${minutes} min</span>
        <span class="text-xs font-semibold text-muted">sitting</span>
      </div>
      <div data-float-buddy>${buddyHtml({ size: 72 })}</div>
      <p class="speech w-full text-center text-sm">${due ? `Eda, ${minutes} min sitting! 1-min desk snack?` : "I'm here. Tap a bubble to log."}</p>
      <div class="flex w-full justify-between">
        ${["water", "chai", "snack", "fruit", "meal", "walk"].map(
          (id) => html`<button class="grid size-10 place-items-center rounded-full border-2 border-line bg-white text-teal" data-float-log="${id}" title="${LOG_ITEMS[id].label}">${icon(LOG_ITEMS[id].icon, "text-xl")}</button>`,
        )}
      </div>
      <div class="flex w-full gap-2">
        <button class="btn-primary h-11 text-sm" data-float-start>Start</button>
        <button class="btn-ghost h-11 text-sm" data-float-later>Later</button>
      </div>
    </div>`,
  );
  if (due) bounce(body.querySelector("[data-float-buddy]"), 1.5);
  for (const b of body.querySelectorAll("[data-float-log]")) {
    b.onclick = () => {
      const r = store.logItem(b.dataset.floatLog);
      sfx.pop();
      updateFloatingBuddy();
      const p = pip.document.querySelector(".speech");
      if (p) p.textContent = r.reply;
      bounce(pip.document.querySelector("[data-float-buddy]"), 1.2);
    };
  }
  body.querySelector("[data-float-start]").onclick = () => {
    window.focus();
    location.hash = "#/setup?mode=desk";
  };
  body.querySelector("[data-float-later]").onclick = () => {
    // Snooze: the sitting clock re-nudges in 10 minutes.
    pip.document.querySelector(".speech").textContent = "Okay! I'll ask again in 10 min.";
  };
}
