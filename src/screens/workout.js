// Live workout: camera + skeleton, rep counter per exercise, form cues, buddy bounce, chenda beat, voice coach.
// Everything visual runs on the device; the coach only ever receives short text like "rep 7 of 10".
import { $ } from "../ui/html.js";
import { view, renderTpl } from "../ui/tpl.js";
import { bounce, buddyPhoto } from "../ui/buddy.js";
import deskTpl from "../templates/workout-desk.tpl?raw";
import homeTpl from "../templates/workout-home.tpl?raw";
import rowTpl from "../templates/workout-row.tpl?raw";
import * as store from "../store.js";
import { openCamera, stopCamera } from "../camera.js";
import { showPermission } from "../ui/permission.js";
import { getPoseEstimator } from "../pose/estimator.js";
import { drawSkeleton } from "../pose/skeleton.js";
import { RepEngine } from "../reps/engine.js";
import { EXERCISES, formIssue } from "../reps/exercises.js";
import { sfx, vibrate } from "../audio/sfx.js";
import { coach } from "../coach/coach.js";
import { sittingState } from "../desk/sitting.js";
import * as bus from "../bus.js";
import { turnCollector, recordSession } from "../state/memory.js";
import { createJuice } from "../fx/juice.js";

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
  let noCam = false;
  sittingState.inWorkout = true;

  view(app, isDesk ? deskTpl : homeTpl, {
    photo: buddyPhoto(),
    name: store.get().profile.name,
    readyLine: store.get().profile.name ? `Ready, ${store.get().profile.name}?` : "Ready?",
    plan,
    hearts: store.progress.hearts(store.get().hp),
  });

  const video = $("[data-video]", app);
  const canvas = $("[data-canvas]", app);
  const ctx = canvas.getContext("2d");
  const buddyWrap = $("[data-buddy-head]", app);
  const fx = createJuice({
    container: canvas.parentElement,
    video,
    xpEl: $("[data-xp]", app),
    boxEl: $("[data-counter-box]", app),
    counterEl: $("[data-counter]", app) ?? $("[data-count]", app),
  });
  // Dev only: #/workout?juice=demo fakes a rep every 1.2 s so the effects can be seen without a person on camera.
  const demo = /[?&]juice=demo/.test(location.hash);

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
    const xp = results.reduce((sum, r) => sum + r.reps * 5, 0);
    const shown = xp + fx.bonusXp; // combo bonus is display only; stored XP math is unchanged
    $("[data-xp]", app).textContent = isDesk ? `XP +${shown}` : `+${shown} XP`;
    const list = $("[data-list]", app);
    if (!list) return;
    list.innerHTML = renderTpl(rowTpl, {
      rows: plan.exercises.map((e, i) => ({
        ...e,
        reps: results[i].reps,
        icon: EXERCISES[e.id].icon,
        done: i < idx,
        now: i === idx,
        next: i > idx,
      })),
    });
  }

  function updateCounter() {
    const r = results[idx];
    const label = plan.exercises[idx].label;
    if (isDesk) {
      $("[data-counter]", app).textContent = `${r.reps} / ${r.target} · ${label.toUpperCase()}`;
    } else {
      $("[data-count]", app).textContent = r.reps;
      $("[data-target]", app).textContent = `/ ${r.target}`;
      $("[data-ex-label]", app).textContent = label.toUpperCase();
    }
  }

  function micUi(on) {
    const mic = $("[data-mic]", app);
    if (!mic) return;
    mic.classList.toggle("opacity-50", !on);
    mic.setAttribute("aria-pressed", String(on));
    const label = $("[data-mic-label]", app);
    if (label) label.textContent = on ? "VOICE ON" : "VOICE OFF";
    const ic = $("[data-mic-icon]", app);
    if (ic) ic.textContent = on ? "mic" : "mic_off";
    $("[data-mic-ripple]", app)?.classList.toggle("hidden", !on);
  }

  function startExercise() {
    const ex = plan.exercises[idx];
    engine = new RepEngine(EXERCISES[ex.id]);
    badStreak = 0;
    repHadIssue = false;
    peak = null;
    lastProgressAt = performance.now();
    fx.setExercise(ex.id);
    drawList();
    updateCounter();
    setTip(EXERCISES[ex.id].cue, engine.state === "CALIBRATING" ? "Hold still a second so I can measure you" : "");
    say(`${ex.label}! ${ex.target} reps, eda.`);
    coach.begin(ex.label, ex.target);
  }

  function onRep(count) {
    const r = results[idx];
    r.reps = count;
    const clean = !repHadIssue;
    if (clean) r.clean++;
    repHadIssue = false;
    lastProgressAt = performance.now();
    pulseUntil = performance.now() + 350;
    sfx.rep();
    vibrate(30);
    bounce(buddyWrap, 1);
    fx.rep({ count, target: r.target, clean, label: plan.exercises[idx].label });
    updateCounter();
    drawList();
    const praise = ["Kidu!", "Poli!", "Adipoli!", "Super, eda!", "Nice!"][count % 5];
    say(count >= r.target ? "Done! Adipoli!" : praise);
    coach.rep({ count, target: r.target, label: plan.exercises[idx].label, tip: null });
    if (count >= r.target && !advancing) {
      advancing = true;
      fx.exerciseDone({ label: plan.exercises[idx].label, perfect: r.clean === r.target });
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
    bus.post({ type: "done", reps: r.reps, xp: r.xpGain });
    coach.done(`${r.reps} reps, ${r.formScore}% clean`);
    location.hash = "#/summary";
  }

  // Things you can say to the buddy mid-workout; GPT-Live asks the browser to run these.
  const voiceTools = {
    reps_left() {
      const r = results[idx];
      const later = plan.exercises.slice(idx + 1).reduce((sum, e) => sum + e.target, 0);
      return { exercise: plan.exercises[idx].label, left_in_exercise: Math.max(0, r.target - r.reps), left_in_workout: Math.max(0, r.target - r.reps) + later };
    },
    skip_exercise() {
      const skipped = plan.exercises[idx].label;
      advancing = false;
      next();
      return { skipped, now: finished ? "workout finished" : plan.exercises[idx].label };
    },
    log_item({ item }) {
      if (!store.progress.LOG_ITEMS[item]) throw new Error(`unknown item ${item}`);
      const r = store.logItem(item);
      return { logged: item, reply: r.reply };
    },
    end_workout() {
      setTimeout(() => $("[data-quit]", app).click(), 1500); // let the buddy say goodbye first
      return { ending: true };
    },
  };
  const talk = turnCollector();
  const coachOpts = () => ({ name: store.get().profile.name, mode: "workout", tools: voiceTools, onTranscript: (side, d) => talk.add(side, d) });

  function handleForm(lms, now) {
    const exId = plan.exercises[idx].id;
    let issue = null;
    if (!isDesk) issue = formIssue(exId, lms);
    badStreak = issue ? badStreak + 1 : 0;
    const showIssue = badStreak >= BAD_FRAMES_FOR_CUE ? issue : null;
    if (showIssue && cueUntil < now) {
      repHadIssue = true;
      fx.issue();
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
    if (finished || (engine.state === "CALIBRATING" && !noCam)) return;
    remaining = Math.max(0, remaining - 1);
    drawTime();
    if (remaining === 0) finish();
  }, 1000);

  $("[data-quit]", app).onclick = () => {
    if (results.some((r) => r.reps > 0)) finish();
    else location.hash = "#/today";
  };
  $("[data-finish]", app)?.addEventListener("click", finish);
  $("[data-skip]", app)?.addEventListener("click", next);
  $("[data-mic]", app).onclick = async () => {
    const s = store.get();
    const on = coach.mode === "off";
    store.set({ ...s, settings: { ...s.settings, voice: on } });
    if (on) await coach.start(coachOpts());
    else coach.stop();
    micUi(coach.mode !== "off");
  };

  let demoTimer = 0;
  if (demo) {
    let n = 0;
    overlay(null);
    startExercise();
    demoTimer = setInterval(() => {
      if (finished || advancing) return;
      const r = results[idx];
      n++;
      if (n % 9 === 0) {
        repHadIssue = true;
        fx.issue();
      }
      onRep(Math.min(r.target, r.reps + 1));
    }, 1200);
  }

  // No camera: the clock runs and you tap the counter once per rep you do (nothing is judged).
  function startWithoutCamera() {
    noCam = true;
    overlay(null);
    startExercise();
    setTip(EXERCISES[plan.exercises[idx].id].cue, "No camera: tap the counter after each rep");
    const box = $("[data-counter-box]", app);
    box.style.cursor = "pointer";
    box.onclick = () => {
      const r = results[idx];
      if (!finished && !advancing && r.reps < r.target) onRep(r.reps + 1);
    };
  }

  const boot = async () => {
    if (store.runtime.noCamera) {
      store.runtime.noCamera = false;
      startWithoutCamera();
      return;
    }
    try {
      stream = store.runtime.stream?.active ? store.runtime.stream : await openCamera(video, "user");
      video.srcObject = stream;
      await video.play();
    } catch (err) {
      overlay(null);
      showPermission({
        error: err,
        device: "camera",
        onRetry: () => {
          overlay("Starting camera…");
          boot();
        },
        fallback: { label: "Do it without camera", icon: "timer", onClick: startWithoutCamera },
      });
      return;
    }
    if (demo) return; // demo: fake reps only, skip the (heavy) pose model
    overlay("Loading your coach…");
    const [pose] = await Promise.all([
      getPoseEstimator(),
      coach.start(coachOpts()).then((m) => micUi(m !== "off")),
    ]);
    overlay(null);
    startExercise();
    const loop = (now) => {
      if (finished) return;
      if (video.readyState >= 2) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const lms = pose.detect(video, now);
        fx.setLandmarks(lms);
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
          upperOnly: isDesk && plan.exercises[idx].id !== "sitToStand",
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  };
  boot();

  return () => {
    finished = true;
    sittingState.inWorkout = false;
    cancelAnimationFrame(raf);
    clearInterval(timer);
    clearInterval(demoTimer);
    fx.dispose();
    stopCamera(stream);
    store.runtime.stream = null;
    coach.stop();
    recordSession({ kind: "workout", turns: talk.turns, skipped: results.every((r) => r.reps === 0) });
  };
}
