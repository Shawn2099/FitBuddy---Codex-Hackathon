// Quick log (Stitch screen): tap the buddy, six bubbles around it; one tap logs one item.
import { $, $$ } from "./html.js";
import { view } from "./tpl.js";
import { bounce, buddyPhoto } from "./buddy.js";
import * as store from "../store.js";
import { sfx } from "../audio/sfx.js";
import tpl from "../templates/quicklog.tpl?raw";

const { dayStats } = store.progress;

export function openQuickLog(onLogged) {
  const overlay = document.getElementById("overlay");
  const logs = () => {
    const l = dayStats(store.get()).logs;
    return { water: l.water ?? 0, chai: l.chai ?? 0, snack: l.snack ?? 0, fruit: l.fruit ?? 0 };
  };
  view(overlay, tpl, { photo: buddyPhoto(), logs: logs() });

  let toastTimer;
  const close = () => {
    clearTimeout(toastTimer);
    overlay.innerHTML = "";
    document.removeEventListener("keydown", onKey);
  };
  function onKey(e) {
    if (e.key === "Escape") close();
  }
  document.addEventListener("keydown", onKey);
  $("[data-ql-close]", overlay).onclick = close;
  $("[data-ql-backdrop]", overlay).onclick = close;
  $("[data-ql-close]", overlay).focus();

  for (const btn of $$("[data-ql-item]", overlay)) {
    btn.onclick = () => {
      const id = btn.dataset.qlItem;
      const r = store.logItem(id);
      sfx.pop();
      bounce($("[data-buddy-head]", overlay), 1.2);
      const counts = logs();
      for (const el of $$("[data-count]", overlay)) el.textContent = counts[el.dataset.count];
      // "+1" pops on the tapped bubble.
      const plus = $("[data-plus]", btn);
      plus.classList.remove("hidden");
      setTimeout(() => plus.classList.add("hidden"), 900);
      // Stitch's toast banner at the bottom; restart its slide-up animation.
      const banner = $("[data-ql-toast]", overlay);
      $("[data-ql-toast-text]", overlay).textContent = r.reply;
      $("[data-ql-toast-badge]", overlay).textContent = r.hpGain ? `+${r.hpGain} HP` : "Logged";
      banner.classList.remove("invisible", "animate-toast");
      void banner.offsetWidth;
      banner.classList.add("animate-toast");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => banner.classList.add("invisible"), 2600);
      onLogged?.(id, r);
    };
  }
}
