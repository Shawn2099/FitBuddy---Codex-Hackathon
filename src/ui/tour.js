// Welcome tour: spotlight + buddy speech bubble, shown once after onboarding.
import { buddyPhoto } from "./buddy.js";
import "../styles/tour.css";

const DONE_KEY = "fitbuddy:tour-done";
const PENDING_KEY = "fitbuddy:tour-pending";

export const STEPS = [
  { target: "[data-buddy]", also: "[data-buddy-hint]", text: "This is your buddy. Tap me to log water, chai or a snack in one tap." },
  { target: "[data-next-step]", text: "I'll always show your next step here. Just tap the button." },
  { target: '[data-tab="coach"]', text: "Workouts for the office and home, and lessons to play your sport better, live here." },
  { target: '[data-tab="buddy"]', text: "I'll call you every evening to check in. Promises, your partner and calls live here." },
  { target: null, text: "That's it! Let's start with a 1-minute desk snack.", last: true },
];

/** Pure: should the tour auto-start? */
export function shouldStart({ search = "", done = false, pending = false } = {}) {
  if (new URLSearchParams(search).get("tour") === "1") return true;
  return pending && !done;
}

/** Pure: keep steps whose target exists (no target = always). */
export function availableSteps(steps, exists) {
  return steps.filter((s) => !s.target || exists(s.target));
}

/** Pure: bubble top/left (px) next to a target rect, clamped to the viewport. rect null = centered. */
export function placeBubble(rect, vw, vh, bw, bh, gap = 14, pad = 12) {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  if (!rect) return { top: Math.round((vh - bh) / 2), left: Math.round((vw - bw) / 2), side: "center" };
  const cx = rect.left + rect.width / 2;
  const left = clamp(cx - bw / 2, pad, Math.max(pad, vw - bw - pad));
  const below = rect.bottom + gap + bh <= vh - pad;
  const top = below ? rect.bottom + gap : Math.max(pad + 30, rect.top - gap - bh);
  return { top: Math.round(top), left: Math.round(left), side: below ? "below" : "above", arrow: Math.round(clamp(cx - left, 24, bw - 24)) };
}

export function markTourPending() {
  try {
    localStorage.setItem(PENDING_KEY, "1");
  } catch {
    /* private mode */
  }
}

let active = null;

export function startTour() {
  if (active) return;
  const steps = availableSteps(STEPS, (sel) => document.querySelector(sel));
  if (steps.length < 2) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const prevFocus = document.activeElement;
  const root = document.createElement("div");
  root.className = "tour";
  root.innerHTML = `<div class="tour-block"></div><div class="tour-spot"></div>
    <div class="tour-bubble" role="dialog" aria-modal="true" aria-live="polite" aria-label="Welcome tour" tabindex="-1">
      <img class="tour-face" alt="" src="${buddyPhoto().replace(/"/g, "&quot;")}">
      <p class="tour-text"></p>
      <div class="tour-dots" aria-hidden="true">${steps.map(() => "<i></i>").join("")}</div>
      <div class="tour-actions"><button type="button" class="tour-skip">Skip</button><button type="button" class="tour-next"></button></div>
      <span class="tour-arrow"></span>
    </div>`;
  if (reduce) root.classList.add("tour-still");
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const spot = $(".tour-spot");
  const bubble = $(".tour-bubble");
  const nextBtn = $(".tour-next");
  let i = 0;

  const target = () => (steps[i].target ? document.querySelector(steps[i].target) : null);

  function place() {
    const el = target();
    const vw = innerWidth;
    const vh = innerHeight;
    let rect = null;
    if (el) {
      let r = el.getBoundingClientRect();
      const extra = steps[i].also && document.querySelector(steps[i].also);
      if (extra) {
        const e = extra.getBoundingClientRect();
        const l = Math.min(r.left, e.left);
        const t = Math.min(r.top, e.top);
        r = { top: t, left: l, width: Math.max(r.right, e.right) - l, height: Math.max(r.bottom, e.bottom) - t };
      }
      const p = 8;
      rect = { top: r.top - p, left: r.left - p, width: r.width + p * 2, height: r.height + p * 2 };
      rect.bottom = rect.top + rect.height;
      Object.assign(spot.style, { top: `${rect.top}px`, left: `${rect.left}px`, width: `${rect.width}px`, height: `${rect.height}px`, opacity: 1 });
    } else {
      Object.assign(spot.style, { top: `${vh / 2}px`, left: `${vw / 2}px`, width: "0px", height: "0px", opacity: 1 });
    }
    const bw = Math.min(340, vw - 24);
    bubble.style.width = `${bw}px`;
    const pos = placeBubble(rect, vw, vh, bw, bubble.offsetHeight);
    bubble.style.top = `${pos.top}px`;
    bubble.style.left = `${pos.left}px`;
    bubble.dataset.side = pos.side;
    if (pos.arrow != null) bubble.style.setProperty("--arrow", `${pos.arrow}px`);
  }

  function show() {
    const s = steps[i];
    $(".tour-text").textContent = s.text;
    nextBtn.textContent = s.last ? "Let's go" : "Next";
    root.querySelectorAll(".tour-dots i").forEach((d, k) => d.classList.toggle("on", k === i));
    const el = target();
    el?.scrollIntoView({ block: "center", behavior: "auto" });
    place();
    requestAnimationFrame(place);
    nextBtn.focus({ preventScroll: true });
  }

  function close(go) {
    try {
      localStorage.setItem(DONE_KEY, "1");
      localStorage.removeItem(PENDING_KEY);
    } catch {
      /* ignore */
    }
    removeEventListener("resize", place);
    removeEventListener("scroll", place, true);
    document.removeEventListener("keydown", onKey, true);
    root.remove();
    active = null;
    if (go) document.querySelector("[data-next-step-action]")?.click();
    else prevFocus?.focus?.({ preventScroll: true });
  }

  function onKey(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      close(false);
    } else if (e.key === "Tab") {
      const f = [...root.querySelectorAll("button")];
      const at = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(at + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    }
  }

  nextBtn.addEventListener("click", () => {
    if (steps[i].last) return close(true);
    i++;
    show();
  });
  $(".tour-skip").addEventListener("click", () => close(false));
  addEventListener("resize", place);
  addEventListener("scroll", place, true);
  document.addEventListener("keydown", onKey, true);
  active = { close };
  show();
}

/** Auto-start on the Today screen: ?tour=1, or right after onboarding. Waits for the screen to render. */
export function initTour() {
  const check = () => {
    if (active || !/^#\/(today)?(\?|$)/.test(location.hash || "#/today")) return;
    let done = false;
    let pending = false;
    try {
      done = !!localStorage.getItem(DONE_KEY);
      pending = !!localStorage.getItem(PENDING_KEY);
    } catch {
      /* ignore */
    }
    if (!shouldStart({ search: location.search, done, pending })) return;
    const u = new URL(location.href);
    if (u.searchParams.has("tour")) {
      u.searchParams.delete("tour");
      history.replaceState(null, "", u);
    }
    const t0 = Date.now();
    const wait = () => {
      if (active) return;
      if (document.querySelector("[data-buddy], [data-next-step]")) return startTour();
      if (Date.now() - t0 < 4000) setTimeout(wait, 150);
    };
    setTimeout(wait, 300);
  };
  addEventListener("hashchange", check);
  check();
}
