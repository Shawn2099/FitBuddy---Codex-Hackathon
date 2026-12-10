// Setup guide: desk ("sit facing your laptop") or home ("phone on the floor, side-on"), with a live
// body check and a one-tap energy check that tunes the plan.
import { $, $$ } from "../ui/html.js";
import { view, select } from "../ui/tpl.js";
import deskTpl from "../templates/setup-desk.tpl?raw";
import homeTpl from "../templates/setup-home.tpl?raw";
import * as store from "../store.js";
import { openCamera, stopCamera } from "../camera.js";
import { getPoseEstimator } from "../pose/estimator.js";
import { drawSkeleton } from "../pose/skeleton.js";
import { visible, LM } from "../pose/geometry.js";
import { EXERCISES } from "../reps/exercises.js";
import { buildPlan } from "../plan/plan.js";
import { showPermission } from "../ui/permission.js";

const COPY = {
  desk: {
    needs: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_EAR, LM.RIGHT_EAR],
  },
  home: {
    needs: [LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE],
    needsAlt: [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
  },
};

/** The 1-minute desk snack: two easy moves with short targets. */
export function quickPlan() {
  const exercises = [
    { id: "shrug", label: EXERCISES.shrug.label, target: 3 },
    { id: "neckTilt", label: EXERCISES.neckTilt.label, target: 3 },
  ];
  return { mode: "desk", title: "1-min desk snack", exercises, seconds: exercises.reduce((s, e) => s + e.target * 3 + 10, 0), reason: "A quick loosen-up after sitting.", safetyNote: null };
}

export function render(app, params) {
  const mode = params.mode === "home" ? "home" : "desk";
  const copy = COPY[mode];
  let energy = "okay";
  let stream = null;
  let raf = 0;
  let foundFrames = 0;
  let keepStream = false;

  view(app, mode === "desk" ? deskTpl : homeTpl, { energy_sleepy: false, energy_okay: true, energy_pumped: false });
  $("[data-back]", app).onclick = () => (location.hash = params.from === "hub" ? "#/coach-hub" : "#/today");
  $$("[data-energy]", app).forEach(
    (b) =>
      (b.onclick = () => {
        energy = b.dataset.energy;
        select($$("[data-energy]", app), b);
      }),
  );

  // Chair stands need hips and knees in view: show a heads-up card and wait for the lower body too.
  const wantsChair = () =>
    mode === "desk" &&
    buildPlan(store.get().profile, { mode, energy, minutesSitting: store.minutesSitting(), history: store.get().history }).exercises.some(
      (e) => e.id === "sitToStand",
    );
  const chairCard = document.createElement("section");
  chairCard.className = "hidden bg-surface-container-lowest rounded-2xl border-2 border-outline-variant border-b-4 p-3.5 flex items-center gap-3.5";
  chairCard.dataset.chairNote = "";
  chairCard.innerHTML = `<div class="w-11 h-11 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed-variant flex items-center justify-center shrink-0"><span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">chair</span></div><div class="min-w-0"><p class="font-title-md text-title-md text-on-surface">Chair stands today</p><p class="font-body-md text-body-md text-on-surface-variant">Tilt the laptop back a little (or sit side-on) so I see you from head to knees. Sturdy chair, go slow.</p></div>`;
  $("[data-energy-section]", app)?.before(chairCard);
  const refreshChair = () => chairCard.classList.toggle("hidden", !wantsChair());
  refreshChair();
  $$("[data-energy]", app).forEach((b) => b.addEventListener("click", refreshChair));

  const video = $("[data-video]", app);
  const canvas = $("[data-canvas]", app);
  const ready = $("[data-ready]", app);
  const setReady = (on) => {
    ready.disabled = !on;
    ready.classList.toggle("opacity-50", !on);
  };
  setReady(false);

  // If detection struggles (odd light, unusual angle), let the user start anyway after a few seconds.
  const anywayTimer = setTimeout(() => $("[data-anyway]", app)?.classList.remove("hidden"), 8000);
  $("[data-anyway]", app).onclick = () => ready.onclick();

  // quick=1: a 1-minute desk snack (2 easy moves), starts by itself once the camera is ready.
  const quick = mode === "desk" && params.quick === "1";
  const makePlan = (s) => (quick ? quickPlan() : buildPlan(s.profile, { mode, energy, minutesSitting: store.minutesSitting(), history: s.history }));
  if (quick) {
    $$("section", app).forEach((el) => el.classList.add("hidden"));
    $("[data-hint]", app).textContent = "1-minute desk snack. Starting in a moment...";
  }
  let autoTimer = 0;
  let gone = false;

  ready.onclick = () => {
    clearTimeout(autoTimer);
    store.runtime.plan = makePlan(store.get());
    store.runtime.stream = stream;
    keepStream = true;
    location.hash = "#/workout";
  };

  const boot = async () => {
    try {
      stream = store.runtime.stream?.active ? store.runtime.stream : await openCamera(video, "user");
      if (video.srcObject !== stream) {
        video.srcObject = stream;
        await video.play();
      }
    } catch (err) {
      showPermission({
        error: err,
        device: "camera",
        onRetry: boot,
        fallback: {
          label: "Do it without camera",
          icon: "timer",
          onClick: () => {
            store.runtime.plan = makePlan(store.get());
            store.runtime.noCamera = true;
            location.hash = "#/workout";
          },
        },
      });
      return;
    }
    if (gone) return;
    $("[data-msg]", app).hidden = true;
    let pose;
    try {
      pose = await getPoseEstimator();
    } catch (err) {
      if (gone) return;
      console.error(err);
      $("[data-hint]", app).textContent = "Pose model failed to load. You can still start; reps may not count.";
      setReady(true);
      if (quick) autoTimer = setTimeout(() => ready.onclick(), 1200);
      return;
    }
    if (gone) return;
    if (quick) autoTimer = setTimeout(() => ready.onclick(), 2500);
    const ctx = canvas.getContext("2d");
    const loop = () => {
      if (gone) return;
      if (video.readyState >= 2) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const lms = pose.detect(video);
        drawSkeleton(ctx, lms, { upperOnly: mode === "desk" && chairCard.classList.contains("hidden") });
        let ok = lms && (visible(lms, copy.needs, 0.5) || (copy.needsAlt && visible(lms, copy.needsAlt, 0.5)));
        if (ok && !chairCard.classList.contains("hidden")) {
          ok = visible(lms, [LM.LEFT_HIP, LM.LEFT_KNEE], 0.4) || visible(lms, [LM.RIGHT_HIP, LM.RIGHT_KNEE], 0.4);
        }
        foundFrames = ok ? foundFrames + 1 : Math.max(0, foundFrames - 2);
        const found = foundFrames > 10;
        $("[data-found]", app).classList.toggle("hidden", !found);
        setReady(found);
        $("[data-hint]", app).textContent = found ? "Looking good! Tap when ready." : "Get into view so I can see you";
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
  };
  boot();

  return () => {
    gone = true;
    clearTimeout(autoTimer);
    clearTimeout(anywayTimer);
    cancelAnimationFrame(raf);
    if (!keepStream) {
      stopCamera(stream);
      store.runtime.stream = null;
    }
  };
}
