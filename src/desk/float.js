// Floating desk buddy: an always-on-top mini window (Chrome Document Picture-in-Picture).
// Pattern from kashav/chrome-ext-document-pip (MIT) and MDN: requestWindow, then copy styles in.
// The window content is the Stitch #desk-buddy-window markup (src/templates/floating.tpl).
import * as store from "../store.js";
import { bounce, buddyPhoto } from "../ui/buddy.js";
import { renderTpl } from "../ui/tpl.js";
import { sfx } from "../audio/sfx.js";
import tpl from "../templates/floating.tpl?raw";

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
  const body = pip.document.body;
  body.className = "bg-surface-container-lowest";
  body.style.cssText = "margin:0;height:100vh;overflow:hidden";
  pip.addEventListener("pagehide", () => (pip = null));
  updateFloatingBuddy();
  return true;
}

export function updateFloatingBuddy() {
  if (!pip || pip.closed) return;
  const minutes = Math.round(store.minutesSitting());
  const due = minutes >= 50;
  const body = pip.document.body;
  body.innerHTML = renderTpl(tpl, {
    minutes,
    photo: buddyPhoto(),
    bubble: due ? `Eda, ${minutes} min sitting! 1-min desk snack?` : "I'm here. Tap a bubble to log.",
  });
  const head = body.querySelector("[data-buddy-head]");
  if (due) bounce(head, 1.5);
  const say = (text) => {
    const p = body.querySelector("[data-bubble-text]");
    if (p) p.textContent = text;
  };
  for (const b of body.querySelectorAll("[data-float-log]")) {
    b.onclick = () => {
      const r = store.logItem(b.dataset.floatLog);
      sfx.pop();
      updateFloatingBuddy();
      pip?.document.querySelector("[data-bubble-text]")?.replaceChildren(r.reply);
      bounce(pip?.document.querySelector("[data-buddy-head]"), 1.2);
    };
  }
  body.querySelector("[data-float-start]").onclick = () => {
    window.focus();
    location.hash = "#/setup?mode=desk";
  };
  body.querySelector("[data-float-later]").onclick = () => say("Okay! I'll ask again in 10 min.");
}
