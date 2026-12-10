// Onboarding: name -> selfie (wobble head) -> about your day -> goal + safety check. No password.
import { html, icon, mount, $, $$ } from "../ui/html.js";
import { buddyHtml, bounce } from "../ui/buddy.js";
import * as store from "../store.js";
import { openCamera, stopCamera } from "../camera.js";
import { captureHead } from "../face/selfie.js";

const JOBS = [
  ["developer", "Developer", "code"],
  ["student", "Student", "school"],
  ["founder", "Founder", "rocket_launch"],
  ["office", "Office job", "work"],
  ["other", "Other", "more_horiz"],
];
const PAINS = [
  ["neck", "Neck"],
  ["upperBack", "Upper back"],
  ["lowerBack", "Lower back"],
  ["wrists", "Wrists"],
  ["eyes", "Eyes"],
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
  ["calm", "Less stress", "spa"],
];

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

  const progressBar = () =>
    html`<div class="mb-6 flex items-center gap-3">
      ${step > 1 ? html`<button class="grid size-10 place-items-center rounded-full border-2 border-line bg-white" data-back aria-label="Back">${icon("arrow_back")}</button>` : ""}
      <div class="flex flex-1 gap-2">${[1, 2, 3, 4].map((i) => html`<span class="h-3 flex-1 rounded-full ${i <= step ? "bg-teal" : "bg-line"}"></span>`)}</div>
      <span class="chip bg-gold-soft text-gold-dark">${step}/4</span>
    </div>`;

  const views = {
    1: () => html`<div class="flex flex-1 flex-col items-center text-center">
        <div class="mt-6">${buddyHtml({ size: 120 })}</div>
        <h1 class="mt-6 text-3xl font-extrabold">Hi! I'm your FitBuddy.</h1>
        <p class="mt-2 text-lg text-muted">Tiny workouts at your desk. Bigger ones at home. I'll watch, count and cheer.</p>
        <label class="mt-8 w-full text-left font-semibold" for="name">What should I call you?</label>
        <input id="name" class="card mt-2 h-14 w-full px-4 text-lg font-semibold outline-none focus:border-teal" maxlength="24" autocomplete="given-name" placeholder="Your name" value="${draft.name}" />
      </div>
      <button class="btn-primary mt-6" data-next ${draft.name.trim() ? "" : "disabled"}>Next</button>`,

    2: () => html`<h1 class="text-3xl font-extrabold">Snap your buddy face!</h1>
      <p class="mt-1 text-muted">Your selfie becomes your wobble-head cheerleader.</p>
      <div class="relative mx-auto mt-6 aspect-square w-64 overflow-hidden rounded-full border-4 border-dashed border-teal bg-white">
        <video class="h-full w-full scale-x-[-1] object-cover" data-video playsinline muted></video>
        <div class="absolute inset-0 grid place-items-center text-muted" data-cam-msg>${icon("photo_camera", "text-5xl")}</div>
      </div>
      <div class="mt-4 flex items-center justify-center gap-4" data-preview>${draft.photo ? buddyHtml({ size: 80, photo: draft.photo }) : ""}</div>
      <p class="chip mx-auto mt-4 border-2 border-line bg-white">${icon("lock", "text-base text-teal")} Your photo stays on your phone</p>
      <div class="mt-auto flex flex-col gap-3 pt-6">
        <button class="btn-primary" data-snap>${icon("photo_camera")} ${draft.photo ? "Retake" : "Take selfie"}</button>
        <button class="btn-ghost" data-next>${draft.photo ? "Looks good!" : "Skip for now"}</button>
      </div>`,

    3: () => html`<h1 class="text-3xl font-extrabold">About your day</h1>
      <p class="mt-1 text-muted">So I can pick the right moves. No judging!</p>
      <h2 class="mt-6 font-bold">What do you do?</h2>
      <div class="mt-2 flex flex-wrap gap-2">${JOBS.map(([id, label, ic]) => html`<button class="choice py-2" data-job="${id}" aria-pressed="${draft.job === id}">${icon(ic, "text-teal")}${label}</button>`)}</div>
      <h2 class="mt-6 flex items-center justify-between font-bold">Hours sitting a day <span class="chip bg-gold-soft text-gold-dark" data-hours-label>${draft.sittingHours} hrs</span></h2>
      <input type="range" min="1" max="16" value="${draft.sittingHours}" class="mt-3 w-full accent-[#0fb5a3]" data-hours aria-label="Hours sitting a day" />
      <h2 class="mt-6 font-bold">Anything aching?</h2>
      <div class="mt-2 flex flex-wrap gap-2">${PAINS.map(([id, label]) => html`<button class="choice py-2" data-pain="${id}" aria-pressed="${draft.pain.includes(id)}">${label}</button>`)}</div>
      <h2 class="mt-6 font-bold">Fitness level</h2>
      <div class="mt-2 grid grid-cols-3 gap-2">${LEVELS.map(([id, label]) => html`<button class="choice justify-center py-2 text-sm" data-level="${id}" aria-pressed="${draft.level === id}">${label}</button>`)}</div>
      <button class="btn-primary mt-8" data-next>Next</button>`,

    4: () => html`<div class="flex items-center gap-3">
        ${buddyHtml({ size: 64, photo: draft.photo })}
        <p class="speech">What's your goal, ${draft.name || "eda"}?</p>
      </div>
      <div class="mt-6 grid grid-cols-2 gap-3">${GOALS.map(
        ([id, label, ic]) => html`<button class="choice flex-col py-5" data-goal="${id}" aria-pressed="${draft.goal === id}">${icon(ic, "text-4xl text-teal")}${label}</button>`,
      )}</div>
      <h2 class="mt-6 font-bold">Daily goal</h2>
      <div class="mt-2 grid grid-cols-3 gap-2">${[2, 5, 10].map((m) => html`<button class="choice justify-center" data-minutes="${m}" aria-pressed="${draft.dailyMinutes === m}">${m} min</button>`)}</div>
      <label class="card mt-6 flex items-start gap-3 p-4">
        <input type="checkbox" class="mt-1 size-5 accent-[#ff8a1f]" data-screen ${draft.screeningFlag ? "checked" : ""} />
        <span class="text-sm"><b>Safety check:</b> I have chest pain, dizziness, a heart condition, recent surgery, or I'm pregnant. <span class="text-muted">(I'll keep things gentle. Please check with a doctor first.)</span></span>
      </label>
      <button class="btn-primary mt-6" data-finish>Let's go!</button>`,
  };

  function draw() {
    if (step !== 2) {
      stopCamera(stream);
      stream = null;
    }
    mount(app, html`<main class="screen pb-8">${progressBar()}${views[step]()}</main>`);
    wire();
  }

  function wire() {
    $("[data-back]", app)?.addEventListener("click", () => {
      step--;
      draw();
    });
    if (step === 1) {
      const input = $("#name", app);
      input.focus();
      input.addEventListener("input", () => {
        draft.name = input.value;
        $("[data-next]", app).disabled = !input.value.trim();
      });
      input.addEventListener("keydown", (e) => e.key === "Enter" && input.value.trim() && next());
    }
    if (step === 2) startSelfieCam();
    $$("[data-job]", app).forEach((b) => (b.onclick = () => ((draft.job = b.dataset.job), draw())));
    $$("[data-pain]", app).forEach(
      (b) =>
        (b.onclick = () => {
          const id = b.dataset.pain;
          draft.pain = draft.pain.includes(id) ? draft.pain.filter((p) => p !== id) : [...draft.pain, id];
          b.setAttribute("aria-pressed", String(draft.pain.includes(id)));
        }),
    );
    $$("[data-level]", app).forEach((b) => (b.onclick = () => ((draft.level = b.dataset.level), draw())));
    $$("[data-goal]", app).forEach((b) => (b.onclick = () => ((draft.goal = b.dataset.goal), draw())));
    $$("[data-minutes]", app).forEach((b) => (b.onclick = () => ((draft.dailyMinutes = Number(b.dataset.minutes)), draw())));
    const hours = $("[data-hours]", app);
    hours?.addEventListener("input", () => {
      draft.sittingHours = Number(hours.value);
      $("[data-hours-label]", app).textContent = `${hours.value} hrs`;
    });
    $("[data-screen]", app)?.addEventListener("change", (e) => (draft.screeningFlag = e.target.checked));
    $("[data-next]", app)?.addEventListener("click", next);
    $("[data-finish]", app)?.addEventListener("click", finish);
  }

  async function startSelfieCam() {
    const video = $("[data-video]", app);
    const msg = $("[data-cam-msg]", app);
    try {
      stream = await openCamera(video, "user");
      msg.remove();
    } catch {
      msg.innerHTML = "";
      mount(msg, html`<p class="px-6 text-sm">Camera is off. You can skip and add a selfie later.</p>`);
      $("[data-snap]", app).disabled = true;
      return;
    }
    $("[data-snap]", app).onclick = async () => {
      const { dataUrl } = await captureHead(video);
      draft.photo = dataUrl;
      mount($("[data-preview]", app), buddyHtml({ size: 80, photo: dataUrl }));
      bounce($("[data-preview]", app), 2);
      $("[data-next]", app).textContent = "Looks good!";
      $("[data-snap]", app).lastChild.textContent = " Retake";
    };
  }

  function next() {
    step++;
    draw();
  }

  function finish() {
    const profile = { ...draft };
    profile.name = profile.name.trim().slice(0, 24) || "Friend";
    store.set({ ...store.get(), profile: { ...profile, createdAt: Date.now() } });
    store.markMoved();
    location.hash = "#/today";
  }

  draw();
  return () => stopCamera(stream);
}
