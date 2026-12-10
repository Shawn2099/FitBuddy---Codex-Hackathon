// Picks the ONE thing Today tells the user to do next. Pure: state in, a step out.
const H = 3600 * 1000;
const MEALS = [
  [12 * 60, 14.5 * 60],
  [19.5 * 60, 21.5 * 60],
];
const MEAL_KINDS = ["meal", "snap", "snack"];

function clock(ms) {
  const d = new Date(ms);
  const h = d.getHours();
  const m = d.getMinutes();
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}

/**
 * @param {{minutesSitting:number, timeline?:{t:number,kind:string}[], promises?:{text:string,due:string}[], health?:{steps:number}, mealsSnapped?:number, coachDrill?:{title:string,day:number}}} state
 *   timeline is today's log/session entries; promises are the open ones.
 * @param {number|Date} now
 * @returns {{id:string, icon:string, title:string, why:string, action:string, label:string}}
 */
export function nextStep(state, now = Date.now()) {
  const t = new Date(now).getTime();
  const d = new Date(t);
  const hour = d.getHours() + d.getMinutes() / 60;
  const minuteOfDay = d.getHours() * 60 + d.getMinutes();
  const timeline = state.timeline ?? [];
  const sitting = Math.round(state.minutesSitting ?? 0);
  const awake = hour >= 7 && hour < 22;

  if (sitting >= 45) {
    return { id: "desk", icon: "self_improvement", title: "Time for a 1-min desk snack", why: `You've been sitting ${sitting} min. Let's loosen up.`, action: "desk", label: "Start desk snack" };
  }

  const lastWater = Math.max(0, ...timeline.filter((e) => e.kind === "water").map((e) => e.t));
  if (awake && hour >= 9 && (!lastWater || t - lastWater >= 2 * H)) {
    return { id: "water", icon: "water_drop", title: "Drink a glass of water", why: lastWater ? "No water for 2 hours now." : "No water logged yet today.", action: "water", label: "Log water" };
  }

  const inMeal = MEALS.some(([a, b]) => minuteOfDay >= a && minuteOfDay <= b);
  const mealLogged = timeline.some((e) => MEAL_KINDS.includes(e.kind)) || (state.mealsSnapped ?? 0) > 0;
  if (inMeal && !mealLogged) {
    const dinner = minuteOfDay >= 17 * 60;
    return { id: "meal", icon: "photo_camera", title: dinner ? "Snap your dinner" : "Snap your lunch", why: "One photo and I count the calories.", action: "snap", label: "Snap meal" };
  }

  const due = (state.promises ?? [])
    .map((p) => ({ ...p, ms: new Date(p.due).getTime() }))
    .filter((p) => p.ms > t && p.ms - t <= 3 * H)
    .sort((a, b) => a.ms - b.ms)[0];
  if (due) {
    const text = due.text.replace(/[.!\s]+$/, "");
    return { id: "promise", icon: "handshake", title: `Your promise: ${text} before ${clock(due.ms)}`, why: "You told me you would. I believe in you!", action: /desk|neck|stretch/i.test(text) ? "desk" : "home", label: "Do it now" };
  }

  // Google Health (optional): few steps by evening -> a short walk. Only with fresh numbers for today.
  const steps = state.health?.steps;
  const walked = timeline.some((e) => e.kind === "walk"); // a logged walk answers this card
  if (hour >= 17 && awake && !walked && Number.isFinite(steps) && steps < 3000) {
    return { id: "steps", icon: "directions_walk", title: `Only ${Math.round(steps).toLocaleString("en-US")} steps today. 10-min walk?`, why: "A short walk now and the day still counts.", action: "walk", label: "Log my walk" };
  }

  if (state.coachDrill) {
    return { id: "coach", icon: "sports", title: state.coachDrill.title, why: `Day ${state.coachDrill.day} of your 7-day plan. A few minutes only.`, action: "coach", label: "Start drill" };
  }

  const worked = timeline.some((e) => e.kind.startsWith("session:"));
  if (hour >= 18 && !worked) {
    return { id: "home", icon: "fitness_center", title: "Home workout: squats + sit-ups", why: "Evening is a good time to move. Only a few minutes.", action: "home", label: "Start" };
  }

  const inMin = Math.max(1, 45 - sitting);
  return { id: "ontrack", icon: "check_circle", title: "You're on track!", why: `Next desk snack in ${inMin} min.`, action: "desk", label: "Start anyway" };
}
