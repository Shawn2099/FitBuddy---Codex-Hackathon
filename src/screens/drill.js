// Live drill: practise a sport in front of the phone camera; the buddy watches the pose, talks in real time
// (GPT-Live voice, text-only fallback) and gives a short summary. Video never leaves the device; the voice
// coach only gets compact text like "lunges 6 · pace 24/min · recovery 0.9 s · balance 82".
import { $, esc } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { bounce, buddyPhoto } from "../ui/buddy.js";
import { toast } from "../ui/shell.js";
import tpl from "../templates/drill.tpl?raw";
import * as store from "../store.js";
import { openCamera, stopCamera } from "../camera.js";
import { getPoseEstimator } from "../pose/estimator.js";
import { drawSkeleton } from "../pose/skeleton.js";
import { sfx, vibrate } from "../audio/sfx.js";
import { coach } from "../coach/coach.js";
import { SPORTS, drillById, drillsFor, sportById } from "../drill/drills.js";
import { DrillTracker, framingIssue } from "../drill/metrics.js";
import { fakeLandmarks } from "../drill/fake.js";

const HISTORY_KEY = "fitbuddy:coach-history";
const SPORT_KEY = "fitbuddy:drill-sport";
const READY_SECONDS = 6;
const UPDATE_EVERY_MS = 4000; // periodic text update to the voice coach
const HEARTBEAT_MS = 12000; // send even if nothing changed
const EVENT_GAP_MS = 2500; // minimum gap between event-driven updates
const BUBBLE_GAP_MS = 2500; // a pause this long starts a new spoken line

const PRAISE = ["Kidu!", "Poli!", "Adipoli!", "Super, eda!", "Nice one!"];
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

function readHistory() {
  try {
    const h = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
    return Array.isArray(h) ? h : [];
  } catch {
    return [];
  }
}

const chipClass = (on) =>
  `rounded-xl border-2 border-b-4 p-2 flex flex-col items-center justify-center gap-1 min-h-[76px] font-label-md text-label-md text-center active:translate-y-0.5 active:border-b-2 transition-all duration-150 ${
    on ? "bg-primary-container border-primary text-on-primary" : "bg-surface-container-lowest border-outline-variant text-on-surface-variant"
  }`;
const drillClass = (on) =>
  `w-full text-left rounded-xl border-2 border-b-4 p-3 flex items-center gap-3 active:translate-y-0.5 active:border-b-2 transition-all duration-150 ${
    on ? "bg-primary-fixed border-primary" : "bg-surface-container-lowest border-outline-variant"
  }`;

export function render(app, params = {}) {
  view(app, tpl, { photo: buddyPhoto() });
  const q = (s) => $(s, app);
  const fake = params.fake === "1" || /[?&]fake=1/.test(location.hash);

  const views = ["pick", "run", "summary"];
  const showView = (name) => {
    for (const v of views) q(`[data-view="${v}"]`).classList.toggle("hidden", v !== name);
    window.scrollTo(0, 0);
  };

  let sport = localStorage.getItem(SPORT_KEY) || "badminton";
  if (!sportById(sport)) sport = "badminton";
  let drill = params.drill ? drillById(params.drill) : null;
  if (drill) sport = drill.sport;
  let alive = true;
  let phase = "pick"; // pick | loading | ready | run | summary
  let stream = null;
  let raf = 0;
  let clockTimer = 0;
  let tracker = null;
  let pose = null;
  let summary = null;
  let saved = false;
  let endsAt = 0;
  let startedAt = 0;
  let voiceOn = true;
  let lastSent = 0;
  let lastSentReps = -1;
  let lastBuddyDelta = 0;
  let pendingEvent = false;
  let bubbleText = "";
  let closing = "";
  let cueTimer = 0;
  let pulseUntil = 0;
  let lastHud = "";
  const canvas = q("[data-canvas]");
  const ctx2d = canvas.getContext("2d");
  const video = q("[data-video]");

  // ---------- pick ----------
  function paintPick() {
    q("[data-sports]").innerHTML = SPORTS.map(
      (s) =>
        `<button class="${chipClass(s.id === sport)}" data-sport="${s.id}" aria-pressed="${s.id === sport}" type="button"><span class="material-symbols-outlined text-[28px]">${s.icon}</span>${esc(s.label)}</button>`,
    ).join("");
    for (const b of q("[data-sports]").querySelectorAll("[data-sport]")) {
      b.onclick = () => {
        sport = b.dataset.sport;
        localStorage.setItem(SPORT_KEY, sport);
        if (drill?.sport !== sport) drill = null;
        paintPick();
      };
    }
    q("[data-drills]").innerHTML = drillsFor(sport)
      .map(
        (d) =>
          `<button class="${drillClass(d.id === drill?.id)}" data-drill="${d.id}" aria-pressed="${d.id === drill?.id}" type="button">
            <span class="w-12 h-12 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center shrink-0 font-label-lg text-label-lg tabular-nums">${d.seconds}s</span>
            <span class="flex flex-col min-w-0"><span class="font-title-md text-title-md">${esc(d.label)}</span><span class="font-body-md text-body-md text-on-surface-variant">${esc(d.blurb)}</span></span>
          </button>`,
      )
      .join("");
    for (const b of q("[data-drills]").querySelectorAll("[data-drill]")) {
      b.onclick = () => {
        drill = drillById(b.dataset.drill);
        paintPick();
      };
    }
    q("[data-start]").disabled = !drill;
    q("[data-start-label]").textContent = drill ? `Start ${drill.label}` : "Pick a drill first";
  }

  function showError(msg) {
    const el = q("[data-error]");
    el.textContent = msg ?? "";
    el.classList.toggle("hidden", !msg);
  }

  // ---------- live helpers ----------
  const overlay = ({ title = "", big = "", sub = "" } = {}) => {
    const on = Boolean(title || big || sub);
    q("[data-overlay]").classList.toggle("hidden", !on);
    q("[data-overlay-title]").textContent = title;
    q("[data-overlay-big]").textContent = big;
    q("[data-overlay-sub]").textContent = sub;
  };
  const setBubble = (text) => {
    bubbleText = text;
    q("[data-bubble]").textContent = text;
  };
  const showCue = (text) => {
    q("[data-cue]").classList.toggle("hidden", !text);
    q("[data-cue-text]").textContent = text ?? "";
    clearTimeout(cueTimer);
    if (text) cueTimer = setTimeout(() => showCue(null), 5000);
  };
  const isLive = () => coach.mode === "live";

  function drawHud() {
    const snap = tracker.snapshot();
    const key = `${snap.reps}|${snap.pace}|${snap.balance}`;
    if (key === lastHud) return;
    lastHud = key;
    q("[data-reps]").textContent = snap.reps;
    q("[data-pace]").textContent = snap.pace;
    q("[data-balance]").textContent = snap.balance ?? "--";
  }

  /** One compact text update to the voice coach (live) or a short spoken cue (browser speech). */
  function pushUpdate(now, reason) {
    if (!tracker || !voiceOn) return;
    const left = Math.max(0, Math.round((endsAt - now) / 1000));
    if (isLive()) {
      const ok = coach.sendCommentary(`${reason} · ${left}s left · ${tracker.coachLine()}`);
      if (!ok) return;
    }
    lastSent = now;
    lastSentReps = tracker.reps;
    pendingEvent = false;
  }

  function onTranscript(side, delta) {
    if (side !== "buddy" || !delta) return;
    const now = performance.now();
    if (phase === "summary") {
      closing += delta;
      const el = q("[data-sum-line]");
      if (el) el.textContent = closing.trim();
      return;
    }
    if (now - lastBuddyDelta > BUBBLE_GAP_MS) bubbleText = "";
    lastBuddyDelta = now;
    setBubble(`${bubbleText}${delta}`.trim());
  }

  function handleEvents(events, now) {
    for (const ev of events) {
      if (ev.type === "rep") {
        pulseUntil = now + 350;
        sfx.rep();
        vibrate(25);
        bounce(q("[data-counter-box]"), 1);
        if (!isLive() && voiceOn) {
          if (ev.count % 5 === 0) {
            setBubble(PRAISE[ev.count % PRAISE.length]);
            coach.speak(`${ev.count}! ${PRAISE[ev.count % PRAISE.length]}`);
          }
        } else if (ev.count % 3 === 0) pendingEvent = true;
      } else if (ev.type === "fault") {
        showCue(ev.cue);
        vibrate([20, 40, 20]);
        if (isLive()) pendingEvent = "fault";
        else {
          setBubble(ev.cue);
          if (voiceOn) coach.speak(ev.cue, { force: true });
        }
      } else if (ev.type === "lost") {
        showCue("Step back so I see your whole body");
      }
    }
  }

  function tickCoach(now) {
    if (phase !== "run" || !isLive()) return;
    const quiet = now - lastBuddyDelta > 2200; // do not pile updates onto a line the buddy is still saying
    const since = now - lastSent;
    if (pendingEvent === "fault" && since >= EVENT_GAP_MS) pushUpdate(now, "form fault");
    else if (pendingEvent && since >= EVENT_GAP_MS + 1000 && quiet) pushUpdate(now, "rep update");
    else if (since >= UPDATE_EVERY_MS && quiet && (tracker.reps !== lastSentReps || since >= HEARTBEAT_MS)) pushUpdate(now, "update");
  }

  // ---------- run ----------
  async function startDrill() {
    if (!drill || phase !== "pick") return;
    showError(null);
    phase = "loading";
    tracker = new DrillTracker(drill);
    showView("run");
    q("[data-drill-name]").textContent = drill.label;
    q("[data-time]").textContent = clock(drill.seconds);
    q("[data-reps-label]").textContent = drill.repLabel;
    q("[data-pace-label]").textContent = drill.paceUnit.trim().replace(/^\//, "per ");
    setBubble("Getting ready...");
    lastHud = "";
    drawHud();
    overlay({ title: "Loading your coach", big: "", sub: "Allow the camera and microphone if asked." });
    try {
      stream = store.runtime.stream?.active ? store.runtime.stream : await openCamera(video, "user");
      video.srcObject = stream;
      await video.play();
    } catch (err) {
      location.hash = `#/help?kind=${err.kind ?? "unknown"}`;
      return;
    }
    const context = [`Drill: ${drill.label} (${sportById(drill.sport)?.label}), ${drill.seconds} seconds.`, `Watch: ${drill.focus}.`].join("\n");
    const voiceTools = {
      end_drill() {
        setTimeout(() => alive && phase === "run" && finish(), 1500);
        return { ending: true };
      },
    };
    const [estimator] = await Promise.all([
      fake ? null : getPoseEstimator().catch(() => null),
      coach.start({ name: store.get().profile?.name, mode: "drill", context, tools: voiceTools, onTranscript }).catch(() => "off"),
    ]);
    if (!alive) return;
    pose = estimator;
    if (!fake && !pose) {
      phase = "pick";
      stopCamera(stream);
      stream = null;
      showView("pick");
      showError("The pose model did not load. Check your connection and try again.");
      return;
    }
    updateMuteUi();
    phase = "ready";
    const readyStart = performance.now();
    setBubble(isLive() ? "Hi! I am watching. Get in position." : "Voice is off, so I will show tips on screen. Get in position.");
    startLoop();
    const readyTick = () => {
      if (!alive || phase !== "ready") return;
      const left = READY_SECONDS - Math.floor((performance.now() - readyStart) / 1000);
      if (left <= 0) return beginRun();
      overlay({ title: "Get in position", big: String(left), sub: framingMessage() || "I can see you. Hold the ready stance." });
      clockTimer = setTimeout(readyTick, 250);
    };
    readyTick();
  }

  let lastFraming = null;
  const framingMessage = () => (fake ? null : framingIssue(drill, lastFraming));

  function beginRun() {
    phase = "run";
    startedAt = performance.now();
    endsAt = startedAt + drill.seconds * 1000;
    tracker = new DrillTracker(drill);
    lastHud = "";
    drawHud();
    overlay({ title: "", big: "GO", sub: "" });
    q("[data-overlay]").classList.remove("hidden");
    setTimeout(() => phase === "run" && overlay(), 700);
    sfx.rep();
    setBubble(`${drill.label}. Go!`);
    if (isLive()) coach.sendCommentary(`Drill starts now: ${drill.label}, ${drill.seconds} seconds. Watch: ${drill.focus}. Say a quick go line.`);
    else if (voiceOn) coach.speak(`${drill.label}. Go!`, { force: true });
    lastSent = performance.now();
    lastSentReps = 0;
    const tick = () => {
      if (!alive || phase !== "run") return;
      const now = performance.now();
      const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
      q("[data-time]").textContent = clock(left);
      tickCoach(now);
      if (left <= 0) return finish();
      clockTimer = setTimeout(tick, 250);
    };
    tick();
  }

  function startLoop() {
    const loop = (now) => {
      if (!alive || (phase !== "ready" && phase !== "run")) return;
      if (video.readyState >= 2) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const lms = fake ? fakeLandmarks(drill.kind, now) : pose.detect(video, now);
        lastFraming = lms;
        if (phase === "run") {
          handleEvents(tracker.step(now, lms), now);
          drawHud();
        }
        drawSkeleton(ctx2d, lms, { pulse: pulseUntil > now ? 1 - (pulseUntil - now) / 350 : 0 });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  function updateMuteUi() {
    const btn = q("[data-mute]");
    btn.setAttribute("aria-pressed", String(!voiceOn));
    q("[data-mute-icon]").textContent = voiceOn ? "volume_up" : "volume_off";
    q("[data-mute-label]").textContent = voiceOn ? "Mute" : "Unmute";
    btn.setAttribute("aria-label", voiceOn ? "Mute coach" : "Unmute coach");
  }
  q("[data-mute]").onclick = () => {
    voiceOn = !voiceOn;
    coach.setMuted(!voiceOn);
    if (coach.audio) coach.audio.muted = !voiceOn;
    if (!voiceOn && "speechSynthesis" in window) speechSynthesis.cancel();
    updateMuteUi();
  };

  // ---------- summary ----------
  function localLine(s) {
    if (!tracker.seen || s.reps === 0) return "I could not count much. Lean the phone lower, step back and try once more, machane.";
    if (s.balance >= 85) return `${s.reps} ${drill.repLabel} and steady as a rock. Kidu!`;
    return `${s.reps} ${drill.repLabel} done. Fix the three things below and it gets easier.`;
  }

  function finish() {
    if (phase === "summary" || phase === "pick") return;
    const wasRunning = phase === "run";
    phase = "summary";
    cancelAnimationFrame(raf);
    clearTimeout(clockTimer);
    clearTimeout(cueTimer);
    summary = tracker.summary();
    const secs = wasRunning ? Math.round((performance.now() - startedAt) / 1000) : 0;
    summary.seconds = secs;
    closing = "";
    if (isLive()) coach.sendCommentary(`Drill done: ${drill.label}, ${summary.reps} ${drill.repLabel}, best pace ${summary.bestPace}${drill.paceUnit}, balance ${summary.balance}/100. Say one closing line.`);
    else if (voiceOn) coach.speak(localLine(summary), { force: true });
    stopCamera(stream);
    stream = null;
    paintSummary();
    showView("summary");
  }

  const xpFor = (s) => s.reps * 5 + (s.reps >= drill.target ? 20 : 0);

  function paintSummary() {
    const s = summary;
    q("[data-sum-drill]").textContent = `${sportById(drill.sport)?.label} · ${drill.label}`;
    q("[data-sum-reps]").textContent = s.reps;
    q("[data-sum-reps-label]").textContent = drill.repLabel;
    q("[data-sum-pace]").textContent = s.bestPace;
    q("[data-sum-pace-label]").textContent = drill.kind === "ready" ? "% in position" : `best ${drill.paceUnit.trim().replace(/^\//, "per ")}`;
    q("[data-sum-balance]").textContent = s.balance;
    q("[data-sum-line]").textContent = localLine(s);
    q("[data-sum-fixes]").innerHTML = s.fixes
      .map(
        (f, i) =>
          `<article class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3 flex flex-col gap-1" data-fix="">
            <div class="flex items-center gap-2"><span class="w-7 h-7 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center font-label-lg text-label-lg shrink-0">${i + 1}</span><h4 class="font-title-md text-title-md">${esc(f.title)}</h4></div>
            <p class="font-body-md text-body-md text-on-surface-variant">${esc(f.tip)}</p>
          </article>`,
      )
      .join("");
    const xp = xpFor(s);
    q("[data-save-label]").textContent = xp > 0 ? `Save and collect +${xp} XP` : "Save to my history";
    q("[data-save]").disabled = false;
  }

  q("[data-save]").onclick = () => {
    if (saved || !summary) return;
    saved = true;
    const s = summary;
    const line = (closing.trim() || q("[data-sum-line]").textContent || "").trim();
    const entry = {
      at: Date.now(),
      type: "live",
      game: sportById(drill.sport)?.label ?? "Drill",
      summary: `${drill.label}: ${s.reps} ${drill.repLabel}, balance ${s.balance}/100. ${line}`.trim(),
      fixes: s.fixes.map((f) => f.title),
      drill: { name: drill.label, steps: [], reps_or_time: `${drill.seconds} s` },
      live: { drillId: drill.id, reps: s.reps, bestPace: s.bestPace, balance: s.balance },
    };
    localStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...readHistory()].slice(0, 20)));
    let xp = 0;
    if (s.reps > 0) {
      const r = store.completeSession({ mode: "drill", seconds: s.seconds, results: [{ id: drill.id, reps: s.reps, clean: s.cleanReps, target: drill.target }] });
      xp = r.xpGain;
    }
    q("[data-save]").disabled = true;
    q("[data-save-label]").textContent = xp ? `Saved, +${xp} XP` : "Saved";
    toast("Saved to your coach history", { iconName: "bookmark_added", sub: xp ? `+${xp} XP` : "" });
  };
  q("[data-again]").onclick = () => {
    coach.stop();
    summary = null;
    saved = false;
    tracker = null;
    phase = "pick";
    showError(null);
    paintPick();
    showView("pick");
  };
  q("[data-done]").onclick = () => (location.hash = "#/today");
  q("[data-end]").onclick = () => finish();
  q("[data-start]").onclick = () => startDrill();
  q("[data-close]").onclick = () => (history.length > 1 ? history.back() : (location.hash = "#/coach"));

  paintPick();
  showView("pick");

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    clearTimeout(clockTimer);
    clearTimeout(cueTimer);
    stopCamera(stream);
    store.runtime.stream = null;
    coach.stop();
  };
}
