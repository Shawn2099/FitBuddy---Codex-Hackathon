// Camera help: Stitch layout, copy and steps depend on why the camera failed.
import { $ } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { isDemo, loadDemo, resetEverything } from "../demo.js";
import { startTour } from "../ui/tour.js";
import tpl from "../templates/help.tpl?raw";

const COPY = {
  blocked: {
    steps: [
      ["lock", "Tap the lock icon next to the address"],
      ["tune", "Tap Permissions (or Site settings)"],
      ["videocam", "Turn Camera and Mic on, then try again"],
    ],
  },
  insecure: {
    steps: [
      ["https", "The camera needs a secure link (https or localhost)"],
      ["link", "Open the https tunnel link from the laptop"],
      ["refresh", "Then try again"],
    ],
  },
  missing: {
    steps: [
      ["videocam_off", "I couldn't find a camera on this device"],
      ["usb", "Plug in a webcam, or open FitBuddy on your phone"],
      ["refresh", "Then try again"],
    ],
  },
  busy: {
    steps: [
      ["videocam", "Another app is using the camera"],
      ["close", "Close Zoom, Meet or other camera apps"],
      ["refresh", "Then try again"],
    ],
  },
};
COPY.unknown = COPY.blocked;

export function render(app, params) {
  const { steps } = COPY[params.kind] ?? COPY.blocked;
  view(app, tpl, {
    title: "I can't see you yet!",
    lead: "Let FitBuddy use the camera so I can count your reps.",
    steps: steps.map(([icon, text], i) => ({ icon, text, n: i + 1 })),
  });
  $("[data-back]", app).onclick = () => (location.hash = params.from === "profile" ? "#/profile" : "#/today");
  // Try again: go back to the screen that asked for the camera (setup or workout).
  $("[data-retry]", app).onclick = () => (history.length > 1 ? history.back() : (location.hash = "#/setup"));
  // Tour lives on Today: go there, wait for the screen to draw, then start it.
  $("[data-tour]", app).onclick = () => {
    location.hash = "#/today";
    const t0 = Date.now();
    const tryStart = () => {
      if (document.querySelector("[data-buddy]") || Date.now() - t0 > 4000) startTour();
      else setTimeout(tryStart, 100);
    };
    setTimeout(tryStart, 150);
  };
  // Demo tools are for judges and testers only: ?demo=1 in the URL (or the hash), or demo mode already on.
  const tools = $("[data-demo-tools]", app);
  const demoUrl = /[?&]demo=1\b/.test(location.search) || /[?&]demo=1\b/.test(location.hash);
  if (!demoUrl && !isDemo()) {
    tools.remove();
    return;
  }
  const chip = $("[data-demo-chip]", app);
  chip.classList.toggle("hidden", !isDemo());
  $("[data-demo-load]", app).onclick = () => {
    loadDemo();
    chip.classList.remove("hidden");
    location.hash = "#/today";
  };
  $("[data-demo-reset]", app).onclick = () => {
    if (confirm("Reset everything? This clears your profile, progress, meals and promises on this device.")) resetEverything();
  };
}
