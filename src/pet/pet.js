// Desktop buddy: lives on top of every app with no window around it (desktop/main.cjs).
// Tap the head for quick log, drag the body to move it, right-click for the menu.
// It shares storage with the app window and reacts live to workout events (src/bus.js).
import "../styles.css";
import "./pet.css";
import { html, mount, $, $$ } from "../ui/html.js";
import { buddyHtml, bounce } from "../ui/buddy.js";
import * as store from "../store.js";
import * as bus from "../bus.js";
import { nextNudge } from "../plan/plan.js";
import { PET_TEXT, pickVariant } from "../notify-text.js";
import { sfx } from "../audio/sfx.js";
import { openCamera, stopCamera } from "../camera.js";
import { getPoseEstimator } from "../pose/estimator.js";
import * as posture from "../desk/posture.js";

const desk = window.fitbuddyDesktop ?? null;
const { LOG_ITEMS, dayStats } = store.progress;
const RING = ["water", "chai", "snack", "fruit", "meal", "walk"];
// One accent per item: the chip colour, the badge and the 3D bottom edge.
const RING_TINT = {
  water: "#0FB5A3",
  chai: "#E8862A",
  snack: "#D9A21B",
  fruit: "#4CAF50",
  meal: "#E2654B",
  walk: "#5B6EE1",
};
const SIT_LIMIT = 50;

const root = document.getElementById("pet");
// Load the icon font up front so the quick-log ring shows its icons the first time it opens.
document.fonts?.load('24px "Material Symbols Outlined"', "water_drop local_cafe cookie nutrition restaurant directions_walk").catch(() => {});
let ringOpen = false;
let sayTimer = 0;
let ringTimer = 0;
let nudgedAt = { move: 0, water: 0 };
let slump = false;
const PW_KEY = "fitbuddy:posture-watch";
const demo = new URLSearchParams(location.search).get("posture") === "demo";
let lastRep = 0;
let postureState = ""; // "", "ok", "bad", "cal"
let postureN = 0;
let slumpTimer = 0;

function frame() {
  const s = store.get();
  const minutes = Math.round(store.minutesSitting());
  mount(
    root,
    html`<div class="pet-buddy" data-pet-buddy>${buddyHtml({ size: 104 })}</div>
      <div class="pet-pill flex items-center gap-1.5 rounded-full border-2 border-b-4 px-3 py-1 font-label-md text-label-md ${minutes >= SIT_LIMIT ? "border-secondary bg-secondary-fixed text-on-secondary-fixed" : "border-outline-variant bg-surface-container-lowest text-on-surface"}" data-pet-pill>
        <span class="material-symbols-outlined text-base" aria-hidden="true">timer</span><span data-pet-minutes>${minutes} min</span>
        <span class="pet-posture" data-pet-posture hidden></span>
      </div>
      <div data-pet-say-slot></div>
      <div data-pet-ring></div>`,
  );
  root.classList.toggle("pet-sleepy", minutes >= SIT_LIMIT || slump);
  showPosture();
  if (!s.profile) say("Set me up in the FitBuddy window first!", { hold: true });
  wireBuddy();
  reshape();
}

/** Tell the desktop shell which pixels are the buddy, so clicks elsewhere fall through to other apps. */
function reshape() {
  if (!desk) return;
  requestAnimationFrame(() => {
    const pad = 10;
    const rects = $$("[data-pet-buddy], [data-pet-pill], [data-pet-say]", root).map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - pad, y: r.top - pad, width: r.width + pad * 2, height: r.height + pad * 2 };
    });
    // Ring bubbles spring out with a transform animation: measure their final layout box
    // (offset*, which ignores transforms), not where they are mid-animation, or the window
    // shape would clip them until the next reshape.
    for (const el of $$("[data-pet-item]", root)) {
      rects.push({ x: el.offsetLeft - pad, y: el.offsetTop - pad, width: el.offsetWidth + pad * 2, height: el.offsetHeight + pad * 2 });
    }
    desk.setShape(rects.map((r) => ({ x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) })));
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
  // The bubble pops in from 40% scale: measure the window shape again once it is full size,
  // or Electron clips the reply to the small mid-animation box.
  $("[data-pet-say]", slot)?.addEventListener("animationend", reshape, { once: true });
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

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function toggleRing(open = !ringOpen) {
  ringOpen = open;
  clearTimeout(ringTimer);
  const slot = $("[data-pet-ring]", root);
  if (!open) {
    const items = $$("[data-pet-item]", slot);
    if (!items.length || reducedMotion()) {
      slot.innerHTML = "";
      reshape();
      return;
    }
    items.forEach((el) => el.classList.contains("picked") || el.classList.add("leaving"));
    setTimeout(() => {
      if (ringOpen) return;
      slot.innerHTML = "";
      reshape();
    }, 260);
    return;
  }
  say(null);
  // Fan the six bubbles evenly over an arc above the head; they spring out from the buddy.
  const head = $(".buddy-head", root).getBoundingClientRect();
  const cx = head.left + head.width / 2;
  const cy = head.top + head.height / 2;
  const radius = 140;
  const from = 196; // degrees: just left of 9 o'clock ...
  const to = 344; // ... to just right of 3 o'clock, through 12
  const logs = dayStats(store.get()).logs;
  mount(
    slot,
    html`${RING.map((id, i) => {
      const a = ((from + (i / (RING.length - 1)) * (to - from)) * Math.PI) / 180;
      const dx = Math.cos(a) * radius;
      const dy = Math.sin(a) * radius;
      const n = logs[id] ?? 0;
      return html`<button type="button" class="pet-ring-item${dx < 0 ? " left" : ""}" data-pet-item="${id}" aria-label="Log ${LOG_ITEMS[id].label}"
        style="left:${cx + dx}px;top:${cy + dy}px;--tint:${RING_TINT[id]};--dx:${-dx}px;--dy:${-dy}px;animation-delay:${i * 40}ms">
        <span class="pet-ring-disc">
          <span class="pet-ring-chip"><span class="material-symbols-outlined" aria-hidden="true">${LOG_ITEMS[id].icon}</span></span>
          ${n ? html`<span class="pet-ring-count">${n}</span>` : ""}
        </span>
        <span class="pet-ring-label">${LOG_ITEMS[id].label}</span>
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
  const btn = $(`[data-pet-item="${id}"]`, root);
  if (btn && !reducedMotion()) {
    btn.classList.add("picked");
    const plus = document.createElement("span");
    plus.className = "pet-ring-plus";
    plus.textContent = "+1";
    btn.append(plus);
  }
  setTimeout(() => bounce($("[data-pet-buddy]", root), 1.3), reducedMotion() ? 0 : 300);
  bus.post({ type: "log", item: id });
  toggleRing(false);
  // Speak once the ring has folded away, so the bubble doesn't land on top of it.
  setTimeout(() => say(`${r.reply}${r.hpGain ? `  +${r.hpGain} HP` : ""}`, { ms: 3500 }), reducedMotion() ? 0 : 320);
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
  root.classList.toggle("pet-sleepy", long || slump);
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
  const later = { label: "Later", run: () => say(pickVariant(PET_TEXT.later, nudgedAt.move / 60000), { ms: 3000 }) };
  if (nudge.kind === "move") {
    say(nudge.text, { actions: [{ label: "Let's go", primary: true, run: () => desk?.open("#/setup?mode=desk") }, later] });
  } else {
    say(nudge.text, { actions: [{ label: "+1 Water", primary: true, run: () => logIt("water") }, later] });
  }
}

// Live reactions to the workout in the app window.
const PRAISE = PET_TEXT.praise;
bus.on((m) => {
  const b = $("[data-pet-buddy]", root);
  if (!b || !m) return;
  if (m.type === "rep") {
    bounce(b, m.clean === false ? 0.7 : 1.1);
    const left = (m.target ?? 0) - (m.count ?? 0);
    say(left > 0 && left <= 2 ? pickVariant(PET_TEXT.last, m.count)(left) : `${PRAISE[(m.count ?? 0) % PRAISE.length]} ${m.count}/${m.target}`, { ms: 1600 });
  } else if (m.type === "combo") {
    bounce(b, 1.8);
    say(pickVariant(PET_TEXT.combo, m.combo)(m.combo), { ms: 2000 });
  } else if (m.type === "done") {
    bounce(b, 2.6);
    sfx.melam?.();
    say(pickVariant(PET_TEXT.done, m.reps ?? 0)(m.reps ?? "", m.xp ? `, +${m.xp} XP` : ""), { ms: 5000 });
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
if (name) setTimeout(() => say(pickVariant(PET_TEXT.hi, new Date().getDate())(name), { ms: 5000 }), 600);
setInterval(() => {
  refreshPill();
  checkNudge();
}, 30000);
setTimeout(checkNudge, 5000);

// Posture watch: every N minutes the webcam is opened for ~2 s, scored against the calibrated baseline, then closed.
bus.on((m) => {
  if (m?.type === "rep" || m?.type === "combo") lastRep = Date.now();
});

const watch = posture.createWatch({
  intervalMs: demo ? 20000 : 20 * 60000,
  isBusy: () => Date.now() - lastRep < 2 * 60000 || ringOpen,
  run: (ms) => posture.sample({ openCamera, stopCamera, getEstimator: getPoseEstimator, ms }),
  onCalibrated: () => {
    setPostureState("ok");
    say("Done, eda! I'll peek now and then. Camera on only 2 seconds 👀", { ms: 5000 });
  },
  onResult: (r) => {
    postureN += 1;
    clearTimeout(slumpTimer);
    if (!r.ok) {
      slump = true;
      slumpTimer = setTimeout(() => ((slump = false), refreshPill()), 60000);
      setPostureState("bad");
      bounce($("[data-pet-buddy]", root), 1.4);
      say(posture.lineFor(r.issues, postureN), { ms: 7000 });
    } else {
      slump = false;
      setPostureState("ok");
      if (r.streak >= 3 && r.streak % 3 === 0) say(posture.lineFor([], postureN), { ms: 4000 });
    }
    refreshPill();
  },
  onSkip: (why) => {
    if (why === "uncalibrated") startCalibration();
  },
});

function showPosture() {
  const el = $("[data-pet-posture]", root);
  if (!el) return;
  const on = localStorage.getItem(PW_KEY) === "on" || demo;
  el.hidden = !on;
  el.dataset.state = postureState;
  el.textContent = postureState === "bad" ? "· posture!" : postureState === "cal" ? "· calibrating" : postureState === "ok" ? "· posture ✓" : "· posture";
}
function setPostureState(s) {
  postureState = s;
  showPosture();
  reshape();
}

async function startCalibration() {
  if (postureState === "cal") return;
  setPostureState("cal");
  say("Sit up nicely for 3 seconds 🙆", { hold: true });
  await new Promise((r) => setTimeout(r, 800));
  await watch.calibrate();
  if (postureState === "cal") {
    setPostureState("");
    say("I couldn't see your head and shoulders. Try again from the menu!", { ms: 5000 });
  }
}

function setPostureWatch(on) {
  localStorage.setItem(PW_KEY, on ? "on" : "off");
  if (on) {
    watch.start();
    if (!posture.loadBaseline()) startCalibration();
    else {
      setPostureState("ok");
      say("Posture watch on. I'll peek every 20 min, eda 👀", { ms: 4000 });
    }
  } else {
    watch.stop();
    slump = false;
    setPostureState("");
    refreshPill();
    say("Posture watch off.", { ms: 2500 });
  }
}
// The desktop menu flips it (desktop/main.cjs dispatches this event).
window.addEventListener("fitbuddy:posture-toggle", () => setPostureWatch(localStorage.getItem(PW_KEY) !== "on"));

if (demo) {
  watch.start();
  if (!posture.loadBaseline()) setTimeout(startCalibration, 1500);
  else setTimeout(() => watch.checkNow(), 3000);
} else if (localStorage.getItem(PW_KEY) === "on") {
  watch.start();
  showPosture();
}
