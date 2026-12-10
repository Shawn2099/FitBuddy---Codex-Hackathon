// Desktop buddy: lives on top of every app with no window around it (desktop/main.cjs).
// Tap the head for quick log, drag the body to move it, right-click for the menu.
// It shares storage with the app window and reacts live to workout events (src/bus.js).
import "../styles.css";
import "./pet.css";
import { html, mount, raw, $, $$ } from "../ui/html.js";
import { buddyHtml, bounce } from "../ui/buddy.js";
import * as store from "../store.js";
import * as bus from "../bus.js";
import { nextNudge } from "../plan/plan.js";
import { sfx } from "../audio/sfx.js";

const desk = window.fitbuddyDesktop ?? null;
const { LOG_ITEMS, dayStats } = store.progress;
const RING = ["water", "chai", "snack", "fruit", "meal", "walk"];
const RING_COLORS = {
  water: "bg-primary-container text-on-primary border-primary",
  chai: "bg-secondary-container text-on-secondary border-secondary",
  snack: "bg-tertiary-fixed-dim text-on-tertiary-fixed border-tertiary",
  fruit: "bg-surface-container-lowest text-primary border-outline-variant",
  meal: "bg-surface-container-lowest text-secondary border-outline-variant",
  walk: "bg-primary-fixed text-on-primary-fixed border-primary-container",
};
const SIT_LIMIT = 50;

const root = document.getElementById("pet");
let ringOpen = false;
let sayTimer = 0;
let ringTimer = 0;
let nudgedAt = { move: 0, water: 0 };

function frame() {
  const s = store.get();
  const minutes = Math.round(store.minutesSitting());
  mount(
    root,
    html`<div class="pet-buddy" data-pet-buddy>${buddyHtml({ size: 104 })}</div>
      <div class="pet-pill flex items-center gap-1.5 rounded-full border-2 border-b-4 px-3 py-1 font-label-md text-label-md ${minutes >= SIT_LIMIT ? "border-secondary bg-secondary-fixed text-on-secondary-fixed" : "border-outline-variant bg-surface-container-lowest text-on-surface"}" data-pet-pill>
        <span class="material-symbols-outlined text-base" aria-hidden="true">timer</span><span data-pet-minutes>${minutes} min</span>
      </div>
      <div data-pet-say-slot></div>
      <div data-pet-ring></div>`,
  );
  root.classList.toggle("pet-sleepy", minutes >= SIT_LIMIT);
  if (!s.profile) say("Set me up in the FitBuddy window first!", { hold: true });
  wireBuddy();
  reshape();
}

/** Tell the desktop shell which pixels are the buddy, so clicks elsewhere fall through to other apps. */
function reshape() {
  if (!desk) return;
  requestAnimationFrame(() => {
    const pad = 10;
    const rects = $$("[data-pet-buddy], [data-pet-pill], [data-pet-say], [data-pet-item]", root).map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - pad, y: r.top - pad, width: r.width + pad * 2, height: r.height + pad * 2 };
    });
    desk.setShape(rects);
  });
}

function say(text, { actions = [], hold = false, ms = 6000 } = {}) {
  clearTimeout(sayTimer);
  const slot = $("[data-pet-say-slot]", root);
  if (!slot) return;
  if (!text) {
    slot.innerHTML = "";
    reshape();
    return;
  }
  mount(
    slot,
    html`<div class="pet-say rounded-xl border-2 border-b-4 border-outline-variant bg-surface-container-lowest px-4 py-3 text-center shadow-lg" data-pet-say>
      <p class="font-title-md text-title-md text-on-surface">${text}</p>
      ${actions.length
        ? html`<div class="mt-2.5 flex justify-center gap-2">
            ${actions.map(
              (a, i) =>
                html`<button type="button" data-pet-action="${i}" class="rounded-lg border-2 border-b-4 px-3 py-1.5 font-label-md text-label-md uppercase active:translate-y-0.5 active:border-b-2 ${a.primary ? "border-primary bg-primary-container text-on-primary" : "border-outline-variant bg-surface-container-lowest text-on-surface"}">${a.label}</button>`,
            )}
          </div>`
        : ""}
      <div class="absolute -bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-outline-variant bg-surface-container-lowest"></div>
    </div>`,
  );
  $$("[data-pet-action]", slot).forEach((b) => {
    b.onclick = () => {
      actions[Number(b.dataset.petAction)].run();
      say(null);
    };
  });
  reshape();
  if (!hold && !actions.length) sayTimer = setTimeout(() => say(null), ms);
  if (actions.length) sayTimer = setTimeout(() => say(null), 60000);
}

function toggleRing(open = !ringOpen) {
  ringOpen = open;
  clearTimeout(ringTimer);
  const slot = $("[data-pet-ring]", root);
  if (!open) {
    slot.innerHTML = "";
    reshape();
    return;
  }
  say(null);
  // Fan the six bubbles over the arc above the head.
  const head = $(".buddy-head", root).getBoundingClientRect();
  const cx = head.left + head.width / 2;
  const cy = head.top + head.height / 2;
  const radius = 118;
  const logs = dayStats(store.get()).logs;
  mount(
    slot,
    html`${RING.map((id, i) => {
      const a = Math.PI + (i / (RING.length - 1)) * Math.PI; // 180°..360°: the upper half
      const x = cx + Math.cos(a) * radius;
      const y = cy + Math.sin(a) * radius * 0.95;
      const n = logs[id] ?? 0;
      return html`<button type="button" class="pet-ring-item flex flex-col items-center justify-center rounded-full border-2 border-b-4 font-label-md text-label-md shadow-md active:translate-y-0.5 active:border-b-2 ${RING_COLORS[id]}"
        style="left:${x}px;top:${y}px;animation-delay:${i * 35}ms" data-pet-item="${id}" aria-label="Log ${LOG_ITEMS[id].label}">
        <span class="material-symbols-outlined text-2xl" aria-hidden="true">${LOG_ITEMS[id].icon}</span>
        <span class="text-[11px] leading-none">${LOG_ITEMS[id].label}${n ? raw(` ·${n}`) : ""}</span>
      </button>`;
    })}`,
  );
  $$("[data-pet-item]", slot).forEach((b) => (b.onclick = () => logIt(b.dataset.petItem)));
  reshape();
  ringTimer = setTimeout(() => toggleRing(false), 8000);
}

function logIt(id) {
  const r = store.logItem(id);
  sfx.pop();
  bounce($("[data-pet-buddy]", root), 1.3);
  bus.post({ type: "log", item: id });
  toggleRing(false);
  say(`${r.reply}${r.hpGain ? `  +${r.hpGain} HP` : ""}`, { ms: 3500 });
  refreshPill();
}

function refreshPill() {
  const minutes = Math.round(store.minutesSitting());
  const el = $("[data-pet-minutes]", root);
  if (el) el.textContent = `${minutes} min`;
  const pill = $("[data-pet-pill]", root);
  const long = minutes >= SIT_LIMIT;
  pill?.classList.toggle("border-secondary", long);
  pill?.classList.toggle("bg-secondary-fixed", long);
  pill?.classList.toggle("border-outline-variant", !long);
  pill?.classList.toggle("bg-surface-container-lowest", !long);
  root.classList.toggle("pet-sleepy", long);
}

// Drag the buddy to move the whole window; a tap (no real movement) opens quick log.
function wireBuddy() {
  const el = $("[data-pet-buddy]", root);
  let start = null;
  let last = null;
  let dragged = false;
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    sfx.unlock();
    start = last = { x: e.screenX, y: e.screenY };
    dragged = false;
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener("pointermove", (e) => {
    if (!start) return;
    if (!dragged && Math.hypot(e.screenX - start.x, e.screenY - start.y) > 5) {
      dragged = true;
      toggleRing(false);
      say(null);
    }
    if (dragged) {
      desk?.move(e.screenX - last.x, e.screenY - last.y);
      last = { x: e.screenX, y: e.screenY };
    }
  });
  el.addEventListener("pointerup", () => {
    if (start && !dragged) {
      bounce(el, 0.8);
      toggleRing();
    }
    start = null;
  });
  // The buddy markup is a button; keep its own click from doing anything else.
  el.addEventListener("click", (e) => e.preventDefault());
  el.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    desk?.menu();
  });
}

function checkNudge() {
  const s = store.get();
  if (!s.profile || !s.settings?.nudges || ringOpen) return;
  const nudge = nextNudge({
    hour: new Date().getHours(),
    minutesSitting: store.minutesSitting(),
    logs: dayStats(s).logs,
    lastLog: store.runtime.lastLog,
  });
  if (!nudge) return;
  const now = Date.now();
  if (nudge.kind === "move" && now - nudgedAt.move < 10 * 60000) return;
  if (nudge.kind === "water" && now - nudgedAt.water < 60 * 60000) return;
  nudgedAt[nudge.kind] = now;
  bounce($("[data-pet-buddy]", root), 1.6);
  sfx.pop();
  const later = { label: "Later", run: () => say("Okay, 10 more minutes. I'm watching!", { ms: 3000 }) };
  if (nudge.kind === "move") {
    say(nudge.text, { actions: [{ label: "Let's go", primary: true, run: () => desk?.open("#/setup?mode=desk") }, later] });
  } else {
    say(nudge.text, { actions: [{ label: "+1 Water", primary: true, run: () => logIt("water") }, later] });
  }
}

// Live reactions to the workout in the app window.
const PRAISE = ["Kidu!", "Poli!", "Adipoli!", "Super, eda!", "Nice one!"];
bus.on((m) => {
  const b = $("[data-pet-buddy]", root);
  if (!b || !m) return;
  if (m.type === "rep") {
    bounce(b, m.clean === false ? 0.7 : 1.1);
    const left = (m.target ?? 0) - (m.count ?? 0);
    say(left > 0 && left <= 2 ? `Last ${left}, eda!` : `${PRAISE[(m.count ?? 0) % PRAISE.length]} ${m.count}/${m.target}`, { ms: 1600 });
  } else if (m.type === "combo") {
    bounce(b, 1.8);
    say(`x${m.combo} combo! Theeyaa! 🔥`, { ms: 2000 });
  } else if (m.type === "done") {
    bounce(b, 2.6);
    sfx.melam?.();
    say(`Adipoli! ${m.reps ?? ""} reps${m.xp ? `, +${m.xp} XP` : ""} 🎉`, { ms: 5000 });
    refreshPill();
  }
});

// Profile created, selfie changed or buddy reset in the app window: redraw everything.
let shown = store.get().profile;
store.subscribe((s) => {
  if (s.profile?.photo !== shown?.photo || Boolean(s.profile) !== Boolean(shown)) {
    shown = s.profile;
    frame();
  } else refreshPill();
});

frame();
const name = store.get().profile?.name;
if (name) setTimeout(() => say(`Hi ${name}! I'm right here. Tap me to log water or chai.`, { ms: 5000 }), 600);
setInterval(() => {
  refreshPill();
  checkNudge();
}, 30000);
setTimeout(checkNudge, 5000);
