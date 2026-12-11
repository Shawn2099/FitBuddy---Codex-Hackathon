import "./styles.css";
import { installKeyHeader } from "./openai-key.js";
import * as store from "./store.js";
import { sfx } from "./audio/sfx.js";
import { startSittingClock } from "./desk/sitting.js";
import { registerServiceWorker } from "./notify.js";
import "./push-state.js"; // always-on buddy: keeps the server nudge state fresh
import { initSync } from "./sync.js";
import "./demo.js"; // ?demo=1 loads demo data
import { initPartner } from "./partner.js";
import { initTour } from "./ui/tour.js";

installKeyHeader(); // before any /api call: the user's own OpenAI key rides along (src/openai-key.js)

const routes = {
  onboarding: () => import("./screens/onboarding.js"),
  today: () => import("./screens/today.js"),
  setup: () => import("./screens/setup.js"),
  workout: () => import("./screens/workout.js"),
  summary: () => import("./screens/summary.js"),
  day: () => import("./screens/day.js"),
  map: () => import("./screens/map.js"),
  profile: () => import("./screens/profile.js"),
  settings: () => import("./screens/settings.js"),
  help: () => import("./screens/help.js"),
  call: () => import("./screens/call.js"),
  snap: () => import("./screens/snap.js"),
  future: () => import("./screens/future.js"),
  buddy: () => import("./screens/buddy.js"),
  "coach-hub": () => import("./screens/coachhub.js"),
  coach: () => import("./screens/coach.js"),
  drill: () => import("./screens/drill.js"),
};

let cleanup = null;

export function go(path) {
  location.hash = `#/${path}`;
}

async function render() {
  const [path, query = ""] = location.hash.replace(/^#\/?/, "").split("?");
  let name = path || "today";
  if (!store.get().profile && name !== "onboarding") name = "onboarding";
  if (!routes[name]) name = "today";
  const params = Object.fromEntries(new URLSearchParams(query));
  if (typeof cleanup === "function") {
    try {
      cleanup();
    } catch (err) {
      console.error(err);
    }
  }
  cleanup = null;
  document.getElementById("overlay").innerHTML = "";
  const app = document.getElementById("app");
  const mod = await routes[name]();
  cleanup = (await mod.render(app, params)) ?? null;
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", render);
// Unlock Web Audio on the first tap (mobile autoplay rules).
window.addEventListener("pointerdown", () => sfx.unlock(), { once: true });

render();
startSittingClock();
registerServiceWorker();
initSync();
initTour();
initPartner();
