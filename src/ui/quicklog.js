// Quick log (Stitch screen): tap the buddy, six bubbles around it; one tap logs one item.
import { $, $$ } from "./html.js";
import { view } from "./tpl.js";
import { bounce, buddyPhoto } from "./buddy.js";
import * as store from "../store.js";
import { sfx } from "../audio/sfx.js";
import "../styles/quicklog.css";
import tpl from "../templates/quicklog.tpl?raw";

const { dayStats } = store.progress;

const ORDER = ["water", "chai", "snack", "fruit", "meal", "walk"];
// Same accents as the desktop buddy ring (src/pet/pet.js).
const TINT = { water: "#0FB5A3", chai: "#E8862A", snack: "#D9A21B", fruit: "#4CAF50", meal: "#E2654B", walk: "#5B6EE1" };
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function openQuickLog(onLogged) {
  const overlay = document.getElementById("overlay");
  const logs = () => {
    const l = dayStats(store.get()).logs;
    return Object.fromEntries(ORDER.map((k) => [k, l[k] ?? 0]));
  };
  view(overlay, tpl, { photo: buddyPhoto(), logs: logs(), tint: TINT });
  const ring = $("[data-ql-ring]", overlay);
  const items = () => $$("[data-ql-item]", overlay);

  let toastTimer;
  let regrow;
  const close = () => {
    clearTimeout(toastTimer);
    clearTimeout(regrow);
    removeEventListener("resize", layout);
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

  const paintCounts = () => {
    const counts = logs();
    for (const el of $$("[data-count]", overlay)) el.textContent = counts[el.dataset.count];
    for (const b of items()) {
      const n = counts[b.dataset.qlItem];
      const badge = $("[data-ql-badge]", b);
      badge.hidden = !n;
      badge.textContent = n;
    }
  };

  // Six bubbles evenly on a circle (a pointy-top hexagon), sized to fit the screen without clipping.
  function layout() {
    const w = ring.clientWidth;
    const h = ring.clientHeight;
    const r = Math.max(96, Math.min(132, (w / 2 - 46) / 0.866, (h / 2 - 60)));
    items().forEach((b, i) => {
      const a = ((-90 + i * 60) * Math.PI) / 180;
      const dx = Math.cos(a) * r;
      const dy = Math.sin(a) * r;
      b.style.left = `${w / 2 + dx}px`;
      b.style.top = `${h / 2 + dy}px`;
      b.style.setProperty("--dx", `${-dx}px`);
      b.style.setProperty("--dy", `${-dy}px`);
      b.classList.toggle("left", dx < -1);
      b.style.animationDelay = `${i * 40}ms`;
    });
  }
  layout();
  addEventListener("resize", layout);
  paintCounts();

  for (const btn of items()) {
    btn.onclick = () => {
      const id = btn.dataset.qlItem;
      const r = store.logItem(id);
      sfx.pop();
      const still = reducedMotion();
      const buddy = $(".ql-buddy", overlay);
      if (!still) {
        // The tapped bubble flies into the buddy with "+1"; the rest fold back, then spring out again.
        for (const b of items()) {
          b.style.animationDelay = "0ms";
          b.classList.add(b === btn ? "picked" : "leaving");
        }
        const plus = document.createElement("span");
        plus.className = "ql-plus";
        plus.textContent = "+1";
        btn.append(plus);
        setTimeout(() => {
          buddy.classList.remove("cheer");
          void buddy.offsetWidth;
          buddy.classList.add("cheer");
          bounce($("[data-buddy-head]", overlay), 1.2);
          paintCounts();
          const pill = $(`[data-count="${id}"]`, overlay)?.closest(".ql-pill");
          pill?.classList.remove("bump");
          void pill?.offsetWidth;
          pill?.classList.add("bump");
        }, 300);
        clearTimeout(regrow);
        regrow = setTimeout(() => {
          for (const b of items()) {
            b.classList.remove("picked", "leaving");
            $(".ql-plus", b)?.remove();
          }
          layout();
        }, 650);
      } else paintCounts();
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
