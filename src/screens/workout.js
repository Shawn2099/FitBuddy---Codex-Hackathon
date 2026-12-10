// Live workout: camera + skeleton, rep counter per exercise, form cues, buddy bounce, chenda beat, voice coach.
// Everything visual runs on the device; the coach only ever receives short text like "rep 7 of 10".
import { html, icon, mount, $ } from "../ui/html.js";
import { buddyHtml, bounce } from "../ui/buddy.js";
import * as store from "../store.js";
import { openCamera, stopCamera } from "../camera.js";
import { getPoseEstimator } from "../pose/estimator.js";
import { drawSkeleton } from "../pose/skeleton.js";
import { RepEngine } from "../reps/engine.js";
import { EXERCISES, formIssue } from "../reps/exercises.js";
import { sfx, vibrate } from "../audio/sfx.js";
import { coach } from "../coach/coach.js";
import { sittingState } from "../desk/sitting.js";

const BAD_FRAMES_FOR_CUE = 3; // cue only after a few bad frames in a row (PRD: smoothing)
const STALL_MS = 9000;

export function render(app) {
  const plan = store.runtime.plan;
  if (!plan) {
    location.hash = "#/today";
    return;
  }
  const isDesk = plan.mode === "desk";
  const results = plan.exercises.map((e) => ({ id: e.id, target: e.target, reps: 0, clean: 0 }));
  let idx = 0;
  let engine = new RepEngine(EXERCISES[plan.exercises[0].id]);
  let stream = null;
  let raf = 0;
  let pulseUntil = 0;
  let badStreak = 0;
  let repHadIssue = false;
  let cueUntil = 0;
  let lastProgressAt = performance.now();
  let peak = null;
  let remaining = plan.seconds;
  let finished = false;
  let advancing = false;
  sittingState.inWorkout = true;

  mount(
    app,
    html`<main class="mx-auto flex min-h-dvh max-w-6xl flex-col gap-4 p-3 lg:flex-row lg:p-6">
      <section class="relative flex-1 overflow-hidden rounded-3xl bg-ink lg:min-h-[80vh]">
        <video class="absolute inset-0 h-full w-full scale-x-[-1] object-cover" data-video playsinline muted></video>
        <canvas class="pointer-events-none absolute inset-0 h-full w-full scale-x-[-1] object-cover" data-canvas></canvas>
        <div class="absolute inset-x-3 top-3 flex items-center gap-3">
          <button class="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/90 text-ink" data-quit aria-label="End workout">${icon("close")}</button>
          <div class="flex-1 rounded-2xl bg-white/90 px-3 py-2">
            <div class="h-3 overflow-hidden rounded-full bg-line"><div class="h-full rounded-full bg-teal transition-all" data-bar style="width:0%"></div></div>
            <p class="mt-1 text-center text-xs font-bold" data-time></p>
          </div>
          <div class="rounded-2xl border-b-4 border-line bg-white px-4 py-2 text-center" data-counter-box>
            <p class="text-3xl leading-none font-extrabold" data-counter>0 / 0</p>
            <p class="text-[10px] font-bold tracking-widest text-muted uppercase" data-ex-label></p>
          </div>
        </div>
        <div class="absolute inset-0 grid place-items-center" data-overlay-msg>
          <p class="rounded-2xl bg-ink/70 px-5 py-3 font-semibold text-white" data-overlay-text>Starting camera…</p>
        </div>
        <div class="absolute inset-x-3 bottom-3 flex items-end gap-3">
          <div class="flex flex-1 items-center gap-3 rounded-2xl bg-white/95 px-4 py-3" data-tip-card>
            ${icon("tips_and_updates", "text-2xl text-marigold")}
            <div><p class="font-bold" data-tip>Get ready…</p><p class="text-xs text-muted" data-subtip></p></div>
          </div>
          <button class="grid size-14 shrink-0 place-items-center rounded-2xl border-b-4 border-teal-dark bg-teal text-white" data-mic aria-label="Voice coach">${icon("mic")}</button>
        </div>
      </section>

      <aside class="flex flex-col gap-3 lg:w-80">
        <div class="card flex items-center gap-3 p-4">
          <div data-buddy-wrap>${buddyHtml({ size: 64, idle: false })}</div>
          <p class="speech flex-1 text-sm" data-buddy-say>Ready, eda?</p>
        </div>
        <div class="card p-4">
          <p class="mb-2 flex items-center justify-between font-bold">Up next <span class="chip bg-gold-soft text-gold-dark" data-xp>${icon("diamond", "text-base")} +0 XP</span></p>
          <ul class="flex flex-col gap-2" data-list></ul>
          <p class="mt-3 flex items-start gap-1 text-xs text-muted">${icon("auto_awesome", "text-sm text-gold-dark")} ${plan.reason}</p>
        </div>
        <button class="btn-ghost h-12 text-sm" data-skip>${icon("skip_next")} Skip this one</button>
        <button class="btn-secondary h-12 text-sm" data-finish>${icon("flag")} Finish now</button>
      </aside>
    </main>`,
  );

  const video = $("[data-video]", app);
  const canvas = $("[data-canvas]", app);
  const ctx = canvas.getContext("2d");
  const buddyWrap = $("[data-buddy-wrap]", app);

  function say(text) {
    $("[data-buddy-say]", app).textContent = text;
  }
  function setTip(text, sub = "") {
    $("[data-tip]", app).textContent = text;
    $("[data-subtip]", app).textContent = sub;
  }
  function overlay(text) {
    $("[data-overlay-msg]", app).classList.toggle("hidden", !text);
    if (text) $("[data-overlay-text]", app).textContent = text;
  }

  function drawList() {
    const list = $("[data-list]", app);
    mount(
      list,
      html`${plan.exercises.map((e, i) => {
        const r = results[i];
        const state = i < idx ? "done" : i === idx ? "now" : "next";
        return html`<li class="flex items-center gap-2 rounded-2xl px-3 py-2 ${state === "now" ? "border-2 border-teal bg-teal-soft" : "bg-cream"}">
          ${icon(state === "done" ? "check_circle" : EXERCISES[e.id].icon, state === "done" ? "text-good" : "text-teal")}
          <span class="flex-1 text-sm font-semibold ${state === "done" ? "text-muted line-through" : ""}">${e.label} x${e.target}</span>
          <span class="text-xs font-bold text-muted">${state === "now" ? "NOW" : state === "done" ? `${r.reps}` : ""}</span>
        </li>`;
      })}`,
    );
    $("[data-xp]", app).lastChild.textContent = ` +${results.reduce((s, r) => s + r.reps * 5, 0)} XP`;
  }

  function updateCounter() {
    const r = results[idx];
    $("[data-counter]", app).textContent = `${r.reps} / ${r.target}`;
    $("[data-ex-label]", app).textContent = plan.exercises[idx].label;
  }

  function startExercise() {
    const ex = plan.exercises[idx];
    engine = new RepEngine(EXERCISES[ex.id]);
    badStreak = 0;
    repHadIssue = false;
    peak = null;
    lastProgressAt = performance.now();
    drawList();
    updateCounter();
    setTip(EXERCISES[ex.id].cue, engine.state === "CALIBRATING" ? "Hold still a second so I can measure you" : "");
    say(`${ex.label}! ${ex.target} reps, eda.`);
    coach.begin(ex.label, ex.target);
  }

  function onRep(count) {
    const r = results[idx];
    r.reps = count;
    if (!repHadIssue) r.clean++;
    repHadIssue = false;
    lastProgressAt = performance.now();
    pulseUntil = performance.now() + 350;
    sfx.rep();
    vibrate(30);
    bounce(buddyWrap, 1);
    const box = $("[data-counter-box]", app);
    box.classList.remove("rep-pulse");
    void box.offsetWidth;
    box.classList.add("rep-pulse");
    updateCounter();
    drawList();
    const praise = ["Kidu!", "Poli!", "Adipoli!", "Super, eda!", "Nice!"][count % 5];
    say(count >= r.target ? "Done! Adipoli!" : praise);
    coach.rep({ count, target: r.target, label: plan.exercises[idx].label, tip: null });
    if (count >= r.target && !advancing) {
      advancing = true;
      setTimeout(() => {
        advancing = false;
        next();
      }, 900);
    }
  }

  function next() {
    if (finished) return;
    if (idx < plan.exercises.length - 1) {
      idx++;
      startExercise();
    } else finish();
  }

  function finish() {
    if (finished) return;
    finished = true;
    const session = { mode: plan.mode, seconds: plan.seconds - remaining, results };
    const before = store.get();
    const r = store.completeSession(session);
    store.runtime.lastResult = { ...r, session, before, plan };
    coach.done(`${r.reps} reps, ${r.formScore}% clean`);
    location.hash = "#/summary";
  }

  function handleForm(lms, now) {
    const exId = plan.exercises[idx].id;
    let issue = null;
    if (!isDesk) issue = formIssue(exId, lms);
    badStreak = issue ? badStreak + 1 : 0;
    const showIssue = badStreak >= BAD_FRAMES_FOR_CUE ? issue : null;
    if (showIssue && cueUntil < now) {
      repHadIssue = true;
      cueUntil = now + 2500;
      setTip(showIssue.cue, "Small fix, you're doing great");
      vibrate([20, 40, 20]);
      coach.tip(showIssue.cue);
    }
    // Desk: a half movement (went past halfway, came back without reaching the target) gets the exercise cue.
    const def = EXERCISES[exId];
    const v = engine.snapshot().value;
    if (v !== null && engine.state === "READY") {
      const above = def.activeWhen === "above";
      peak = peak === null ? v : above ? Math.max(peak, v) : Math.min(peak, v);
      const half = (def.restAt + def.activeAt) / 2;
      const wentHalf = above ? peak > half : peak < half;
      if (wentHalf && engine.isRest(v)) {
        if (cueUntil < now) {
          cueUntil = now + 2500;
          setTip(def.cue, "Almost! A bit more next time");
          coach.tip(def.cue);
        }
        peak = null;
      }
    } else if (engine.state !== "READY") peak = null;
    if (now - lastProgressAt > STALL_MS && cueUntil < now) {
      cueUntil = now + 4000;
      setTip(def.cue, "Take your time. Fewer reps is fine");
    }
    return showIssue;
  }

  function drawTime() {
    const total = plan.seconds;
    $("[data-bar]", app).style.width = `${((total - remaining) / total) * 100}%`;
    $("[data-time]", app).textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")} left`;
  }
  drawTime();
  // The clock waits while the engine calibrates on your rest pose.
  const timer = setInterval(() => {
    if (finished || engine.state === "CALIBRATING") return;
    remaining = Math.max(0, remaining - 1);
    drawTime();
    if (remaining === 0) finish();
  }, 1000);

  $("[data-quit]", app).onclick = () => {
    if (results.some((r) => r.reps > 0)) finish();
    else location.hash = "#/today";
  };
  $("[data-finish]", app).onclick = finish;
  $("[data-skip]", app).onclick = next;
  $("[data-mic]", app).onclick = async () => {
    const s = store.get();
    const on = coach.mode === "off";
    store.set({ ...s, settings: { ...s.settings, voice: on } });
    if (on) await coach.start({ name: s.profile.name });
    else coach.stop();
    $("[data-mic]", app).classList.toggle("opacity-40", coach.mode === "off");
  };

  (async () => {
    try {
      stream = store.runtime.stream?.active ? store.runtime.stream : await openCamera(video, "user");
      video.srcObject = stream;
      await video.play();
    } catch (err) {
      location.hash = `#/help?kind=${err.kind ?? "unknown"}`;
      return;
    }
    overlay("Loading your coach…");
    const [pose] = await Promise.all([
      getPoseEstimator(),
      coach.start({ name: store.get().profile.name }).then((m) => $("[data-mic]", app)?.classList.toggle("opacity-40", m === "off")),
    ]);
    overlay(null);
    startExercise();
    const loop = (now) => {
      if (finished) return;
      if (video.readyState >= 2) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const lms = pose.detect(video, now);
        const events = engine.step({ t: now, landmarks: lms });
        for (const ev of events) {
          if (ev.type === "rep") onRep(ev.count);
          if (ev.type === "calibrated") setTip(EXERCISES[plan.exercises[idx].id].cue, "Go!");
          if (ev.type === "warning") setTip(isDesk ? "Move back into view" : "Step back so I see your whole body", "I lost you for a second");
        }
        const issue = lms ? handleForm(lms, now) : null;
        drawSkeleton(ctx, lms, {
          badJoint: issue?.joint ?? null,
          pulse: pulseUntil > now ? 1 - (pulseUntil - now) / 350 : 0,
          upperOnly: isDesk,
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  })();

  return () => {
    finished = true;
    sittingState.inWorkout = false;
    cancelAnimationFrame(raf);
    clearInterval(timer);
    stopCamera(stream);
    store.runtime.stream = null;
    coach.stop();
  };
}
