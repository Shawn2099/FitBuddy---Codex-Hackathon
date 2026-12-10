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
import { buildPlan } from "../plan/plan.js";

const COPY = {
  desk: {
    needs: [LM.NOSE, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_EAR, LM.RIGHT_EAR],
  },
  home: {
    needs: [LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE],
    needsAlt: [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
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

  view(app, mode === "desk" ? deskTpl : homeTpl, { energy_sleepy: false, energy_okay: true, energy_pumped: false });
  $("[data-back]", app).onclick = () => (location.hash = "#/today");
  $$("[data-energy]", app).forEach(
    (b) =>
      (b.onclick = () => {
        energy = b.dataset.energy;
        select($$("[data-energy]", app), b);
      }),
  );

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
    $("[data-msg]", app).hidden = true;
    let pose;
    try {
      pose = await getPoseEstimator();
    } catch (err) {
      console.error(err);
      $("[data-hint]", app).textContent = "Pose model failed to load. You can still start; reps may not count.";
      setReady(true);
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
        setReady(found);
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
