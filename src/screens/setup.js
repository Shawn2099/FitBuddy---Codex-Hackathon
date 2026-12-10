// Setup guide: desk ("sit facing your laptop") or home ("phone on the floor, side-on"), with a live
// body check and a one-tap energy check that tunes the plan.
import { html, icon, mount, $, $$ } from "../ui/html.js";
import * as store from "../store.js";
import { openCamera, stopCamera } from "../camera.js";
import { getPoseEstimator } from "../pose/estimator.js";
import { drawSkeleton } from "../pose/skeleton.js";
import { visible, LM } from "../pose/geometry.js";
import { buildPlan } from "../plan/plan.js";

const COPY = {
  desk: {
    title: "Sit facing your laptop",
    checks: [
      ["laptop_mac", "Laptop at eye level"],
      ["person", "Head, shoulders, elbows in view"],
      ["light_mode", "Light in front of you"],
    ],
    needs: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_EAR, LM.RIGHT_EAR],
    found: "Upper body found!",
  },
  home: {
    title: "Set up your phone",
    checks: [
      ["smartphone", "Phone on the floor, side-on, ~2 m away"],
      ["accessibility_new", "Whole body in view, head to feet"],
      ["light_mode", "Good light"],
    ],
    needs: [LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE],
    needsAlt: [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
    found: "Body found!",
  },
};

export function render(app, params) {
  const mode = params.mode === "home" ? "home" : "desk";
  const copy = COPY[mode];
  let energy = "okay";
  let stream = null;
  let raf = 0;
  let foundFrames = 0;
  let keepStream = false;

  mount(
    app,
    html`<main class="screen pb-8">
      <header class="mb-4 flex items-center gap-3">
        <a href="#/today" class="grid size-11 place-items-center rounded-full border-2 border-line bg-white" aria-label="Back">${icon("arrow_back")}</a>
        <h1 class="text-2xl font-extrabold">${copy.title}</h1>
      </header>
      <div class="card relative aspect-[4/3] overflow-hidden bg-ink">
        <video class="h-full w-full scale-x-[-1] object-cover" data-video playsinline muted></video>
        <canvas class="pointer-events-none absolute inset-0 h-full w-full scale-x-[-1]" data-canvas></canvas>
        <div class="absolute inset-0 grid place-items-center text-center text-white" data-msg>
          <p class="flex items-center gap-2 font-semibold">${icon("progress_activity", "animate-spin")} Waking up the camera…</p>
        </div>
        <span class="chip absolute bottom-3 left-1/2 hidden -translate-x-1/2 border-b-4 border-teal-dark bg-teal text-white" data-found>${icon("check_circle", "text-base")} ${copy.found}</span>
      </div>
      <ul class="mt-4 flex flex-col gap-2">
        ${copy.checks.map(([ic, text]) => html`<li class="card flex items-center gap-3 px-4 py-3 font-semibold">${icon(ic, "rounded-xl bg-teal-soft p-2 text-teal-deep")}${text}</li>`)}
      </ul>
      <h2 class="mt-5 font-bold">How's your energy?</h2>
      <div class="mt-2 grid grid-cols-3 gap-2">
        ${[
          ["sleepy", "Sleepy", "bedtime"],
          ["okay", "Okay", "sentiment_satisfied"],
          ["pumped", "Pumped", "bolt"],
        ].map(([id, label, ic]) => html`<button class="choice flex-col justify-center py-3" data-energy="${id}" aria-pressed="${energy === id}">${icon(ic, "text-3xl text-marigold")}${label}</button>`)}
      </div>
      <button class="btn-primary mt-6" data-ready disabled>${icon("play_arrow")} I'm ready</button>
      <p class="mt-2 text-center text-xs text-muted" data-hint>Get into view so I can see you</p>
      <button class="mx-auto mt-2 hidden text-sm font-semibold text-teal-deep underline" data-anyway>Start anyway</button>
    </main>`,
  );

  $$("[data-energy]", app).forEach(
    (b) =>
      (b.onclick = () => {
        energy = b.dataset.energy;
        $$("[data-energy]", app).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      }),
  );

  const video = $("[data-video]", app);
  const canvas = $("[data-canvas]", app);
  const ready = $("[data-ready]", app);

  // If detection struggles (odd light, unusual angle), let the user start anyway after a few seconds.
  const anywayTimer = setTimeout(() => $("[data-anyway]", app)?.classList.remove("hidden"), 8000);
  $("[data-anyway]", app).onclick = () => ready.onclick();

  ready.onclick = () => {
    const s = store.get();
    store.runtime.plan = buildPlan(s.profile, {
      mode,
      energy,
      minutesSitting: store.minutesSitting(),
      history: s.history,
    });
    store.runtime.stream = stream;
    keepStream = true;
    location.hash = "#/workout";
  };

  (async () => {
    try {
      stream = store.runtime.stream?.active ? store.runtime.stream : await openCamera(video, "user");
      if (video.srcObject !== stream) {
        video.srcObject = stream;
        await video.play();
      }
    } catch (err) {
      location.hash = `#/help?kind=${err.kind ?? "unknown"}`;
      return;
    }
    $("[data-msg]", app).innerHTML = "";
    let pose;
    try {
      pose = await getPoseEstimator();
    } catch (err) {
      console.error(err);
      $("[data-hint]", app).textContent = "Pose model failed to load. You can still start; reps may not count.";
      ready.disabled = false;
      return;
    }
    const ctx = canvas.getContext("2d");
    const loop = () => {
      if (video.readyState >= 2) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const lms = pose.detect(video);
        drawSkeleton(ctx, lms, { upperOnly: mode === "desk" });
        const ok = lms && (visible(lms, copy.needs, 0.5) || (copy.needsAlt && visible(lms, copy.needsAlt, 0.5)));
        foundFrames = ok ? foundFrames + 1 : Math.max(0, foundFrames - 2);
        const found = foundFrames > 10;
        $("[data-found]", app).classList.toggle("hidden", !found);
        ready.disabled = !found;
        $("[data-hint]", app).textContent = found ? "Looking good! Tap when ready." : "Get into view so I can see you";
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
  })();

  return () => {
    clearTimeout(anywayTimer);
    cancelAnimationFrame(raf);
    if (!keepStream) {
      stopCamera(stream);
      store.runtime.stream = null;
    }
  };
}
