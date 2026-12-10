// Onboarding (Stitch screens): selfie wobble head -> about your day -> goal, name and safety check. No password.
import { $, $$ } from "../ui/html.js";
import { view, select, syncSelected } from "../ui/tpl.js";
import { bounce, buddyPhoto } from "../ui/buddy.js";
import * as store from "../store.js";
import { markTourPending } from "../ui/tour.js";
import { openCamera, stopCamera } from "../camera.js";
import { captureHead } from "../face/selfie.js";
import selfieTpl from "../templates/onboarding-selfie.tpl?raw";
import aboutTpl from "../templates/onboarding-about.tpl?raw";
import goalTpl from "../templates/onboarding-goal.tpl?raw";

const JOBS = [
  ["developer", "Developer", "code"],
  ["student", "Student", "school"],
  ["founder", "Founder", "rocket_launch"],
  ["office", "Office job", "laptop_mac"],
  ["other", "Other", "auto_awesome"],
];
const LEVELS = [
  ["starting", "Just starting"],
  ["sometimes", "Sometimes"],
  ["regular", "Regular"],
];
const GOALS = [
  ["move", "Move more", "directions_walk"],
  ["strong", "Get stronger", "fitness_center"],
  ["match", "Match fit", "sports_soccer"],
  ["calm", "Less stress", "eco"],
];
const PAINS = ["eyes", "neck", "upperBack", "lowerBack", "wrists"];

export function render(app) {
  const draft = {
    name: "",
    photo: null,
    job: "developer",
    sittingHours: 9,
    pain: [],
    level: "starting",
    goal: "move",
    dailyMinutes: 2,
    screeningFlag: false,
  };
  let step = 1;
  let stream = null;
  const photo = () => draft.photo || buddyPhoto();

  function draw() {
    if (step !== 1) {
      stopCamera(stream);
      stream = null;
    }
    if (step === 1) {
      view(app, selfieTpl, {
        photo: photo(),
        snapLabel: draft.photo ? "RETAKE" : "TAKE SELFIE",
        nextLabel: draft.photo ? "Looks good!" : "Skip for now",
      });
      if (draft.photo) promoteNext();
      startSelfieCam();
    } else if (step === 2) {
      view(app, aboutTpl, {
        jobs: JOBS.map(([id, label, icon]) => ({ id, label, icon, on: draft.job === id })),
        hours: draft.sittingHours,
        pain: Object.fromEntries(PAINS.map((p) => [p, draft.pain.includes(p)])),
        levels: LEVELS.map(([id, label]) => ({ id, label, on: draft.level === id })),
      });
      // The Stitch mock has a stock face here: show the user's own buddy instead.
      const head = $(".wobble-head img", app);
      if (head) head.src = photo();
    } else {
      view(app, goalTpl, {
        photo: photo(),
        name: draft.name,
        goalQ: draft.name.trim() ? `What's your goal, ${draft.name.trim()}?` : "What's your goal?",
        goals: GOALS.map(([id, label, icon]) => ({ id, label, icon, on: draft.goal === id })),
        dailies: [2, 5, 10].map((minutes) => ({ minutes, on: draft.dailyMinutes === minutes })),
      });
      $("[data-screen]", app).checked = draft.screeningFlag;
    }
    wire();
    window.scrollTo(0, 0);
  }

  function wire() {
    $("[data-back]", app)?.addEventListener("click", () => {
      step--;
      draw();
    });
    const pick = (attr, apply) =>
      $$(`[${attr}]`, app).forEach((b) =>
        b.addEventListener("click", () => {
          apply(b.getAttribute(attr));
          select($$(`[${attr}]`, app), b);
        }),
      );
    pick("data-job", (v) => (draft.job = v));
    pick("data-level", (v) => (draft.level = v));
    pick("data-goal", (v) => (draft.goal = v));
    pick("data-minutes", (v) => (draft.dailyMinutes = Number(v)));
    $$("[data-pain]", app).forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.dataset.pain;
        draft.pain = draft.pain.includes(id) ? draft.pain.filter((p) => p !== id) : [...draft.pain, id];
        b.dataset.sel = String(draft.pain.includes(id));
        syncSelected(b.parentElement);
      }),
    );
    const hours = $("[data-hours]", app);
    hours?.addEventListener("input", () => {
      draft.sittingHours = Number(hours.value);
      $("[data-hours-label]", app).textContent = `${hours.value} hrs`;
    });
    const name = $("[data-name]", app);
    name?.addEventListener("input", () => {
      draft.name = name.value;
      $("[data-goal-q]", app).textContent = name.value.trim() ? `What's your goal, ${name.value.trim()}?` : "What's your goal?";
    });
    name?.addEventListener("keydown", (e) => e.key === "Enter" && name.blur());
    $("[data-screen]", app)?.addEventListener("change", (e) => (draft.screeningFlag = e.target.checked));
    $("[data-next]", app)?.addEventListener("click", next);
    $("[data-finish]", app)?.addEventListener("click", finish);
  }

  // Once there is a selfie, "Looks good!" becomes the main button and Retake the quiet one.
  function promoteNext() {
    const snap = $("[data-snap]", app);
    const nextBtn = $("[data-next]", app);
    if (!snap || !nextBtn || nextBtn.dataset.promoted) return;
    nextBtn.dataset.promoted = "1";
    const primary = snap.className;
    snap.className = "w-full h-12 rounded-2xl border-2 border-outline-variant border-b-4 bg-surface-container-lowest text-primary font-headline font-bold text-sm flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-100";
    nextBtn.className = primary;
    snap.before(nextBtn);
  }

  async function startSelfieCam() {
    const video = $("[data-video]", app);
    const msg = $("[data-cam-msg]", app);
    const snap = $("[data-snap]", app);
    snap.disabled = true;
    snap.classList.add("opacity-50");
    try {
      const pendingStream = await openCamera(video, "user");
      if (step !== 1 || !video.isConnected) {
        stopCamera(pendingStream);
        return;
      }
      stream = pendingStream;
      snap.disabled = false;
      snap.classList.remove("opacity-50");
      $$("[data-cam-guide]", app).forEach((g) => g.classList.add("opacity-60"));
    } catch {
      if (step !== 1 || !video.isConnected) return;
      msg.textContent = "Camera off · skip for now";
      return;
    }
    snap.onclick = async () => {
      const { dataUrl } = await captureHead(video);
      draft.photo = dataUrl;
      $("[data-preview] img", app).src = dataUrl;
      bounce($("[data-preview]", app), 2);
      $("[data-next]", app).textContent = "Looks good!";
      snap.lastElementChild.textContent = "RETAKE";
      promoteNext();
    };
  }

  function next() {
    step++;
    draw();
  }

  function finish() {
    const name = $("[data-name]", app);
    if (!draft.name.trim()) {
      name.focus();
      name.classList.add("border-error");
      name.placeholder = "Tell me your name first";
      return;
    }
    const profile = { ...draft, name: draft.name.trim().slice(0, 24) };
    store.set({ ...store.get(), profile: { ...profile, createdAt: Date.now() } });
    store.markMoved();
    markTourPending();
    location.hash = "#/today";
  }

  draw();
  return () => stopCamera(stream);
}
