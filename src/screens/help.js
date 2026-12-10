// Camera help: kind, step-by-step fixes per failure kind.
import { html, icon, mount } from "../ui/html.js";
import { buddyHtml } from "../ui/buddy.js";

const STEPS = {
  blocked: [
    ["lock", "Tap the lock icon next to the address"],
    ["tune", "Tap Permissions (or Site settings)"],
    ["videocam", "Turn Camera and Mic on, then try again"],
  ],
  insecure: [
    ["https", "The camera needs a secure link (https or localhost)"],
    ["link", "Open the https tunnel link from the laptop"],
    ["refresh", "Then try again"],
  ],
  missing: [
    ["videocam_off", "I couldn't find a camera on this device"],
    ["usb", "Plug in a webcam, or open FitBuddy on your phone"],
    ["refresh", "Then try again"],
  ],
  busy: [
    ["videocam", "Another app is using the camera"],
    ["close", "Close Zoom, Meet or other camera apps"],
    ["refresh", "Then try again"],
  ],
};

export function render(app, params) {
  const steps = STEPS[params.kind] ?? STEPS.blocked;
  mount(
    app,
    html`<main class="screen pb-10 text-center">
      <header class="flex justify-between">
        <a href="#/today" class="grid size-11 place-items-center rounded-full border-2 border-line bg-white" aria-label="Back">${icon("arrow_back")}</a>
        <span class="chip bg-gold-soft text-gold-dark">Camera help</span>
      </header>
      <div class="mt-6 flex justify-center">${buddyHtml({ size: 110 })}</div>
      <h1 class="mt-4 text-3xl font-extrabold">I can't see you yet!</h1>
      <p class="mt-2 text-muted">Let FitBuddy use the camera so I can count your reps.</p>
      <ol class="mt-6 flex flex-col gap-3 text-left">
        ${steps.map(
          ([ic, text], i) => html`<li class="card flex items-center gap-3 p-4">
            <span class="grid size-8 place-items-center rounded-full bg-gold text-sm font-bold">${i + 1}</span>
            ${icon(ic, "text-teal")}<span class="font-semibold">${text}</span>
          </li>`,
        )}
      </ol>
      <a href="#/today" class="btn-primary mt-8">${icon("refresh")} Try again</a>
    </main>`,
  );
}
