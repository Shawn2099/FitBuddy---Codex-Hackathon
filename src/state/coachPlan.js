// Games coach: a deterministic 7-day drill plan from the 3 fixes + the drill. Pure, no AI.
const KEY = "fitbuddy:coach-plan";
export const REST_DAYS = [4, 7];

/** Minutes from text like "3 sets of 10" (5), "8 minutes" (8). Clamped 3..10. */
export function drillMinutes(text) {
  const m = String(text ?? "").match(/(\d+)\s*(min|sec|s\b)/i);
  if (!m) return 5;
  const mins = /^m/i.test(m[2]) ? Number(m[1]) : Number(m[1]) / 60;
  return Math.min(10, Math.max(3, Math.round(mins)));
}

const lowerFirst = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);

/**
 * Day 1-3: the drill with one fix each, day 4 rest, day 5 all fixes at the full time,
 * day 6 the weakest fix again (fix 1 = highest impact), day 7 rest.
 */
export function buildPlan(result, startKey) {
  const fixes = (result.fixes ?? []).slice(0, 3);
  const base = drillMinutes(result.drill?.reps_or_time);
  const drill = String(result.drill?.name ?? "").trim() || "Your drill";
  const focusFor = { 1: 0, 2: 1, 3: 2, 6: 0 };
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = i + 1;
    if (REST_DAYS.includes(day)) return { day, kind: "rest", name: "Rest day", focus: "", minutes: 0, steps: [], doneAt: null };
    const fix = day === 5 ? null : fixes[focusFor[day]];
    const minutes = day === 5 ? Math.min(10, base + 3) : day === 6 ? base : Math.max(3, base - (day === 1 ? 0 : 1));
    return {
      day,
      kind: "drill",
      name: lowerFirst(drill),
      focus: fix ? fix.title : "All three fixes together",
      tip: fix ? fix.how_to_fix : fixes.map((f) => f.title).join(", "),
      minutes,
      steps: result.drill?.steps ?? [],
      doneAt: null,
    };
  });
  return { game: result.game, start: startKey, days };
}

const toUtc = (key) => Date.UTC(...key.split("-").map((x, i) => (i === 1 ? Number(x) - 1 : Number(x))));

/** 1-based plan day for a YYYY-MM-DD key, or 0 if outside the 7 days. */
export function dayNumber(plan, todayKey) {
  const n = Math.round((toUtc(todayKey) - toUtc(plan.start)) / 86400000) + 1;
  return n >= 1 && n <= 7 ? n : 0;
}

/** Today's drill day if there is one and it is not done yet, else null. */
export function todaysDrill(plan, todayKey) {
  if (!plan?.days) return null;
  const n = dayNumber(plan, todayKey);
  const d = plan.days[n - 1];
  return d && d.kind === "drill" && !d.doneAt ? d : null;
}

export function markDone(plan, day, at = Date.now()) {
  return { ...plan, days: plan.days.map((d) => (d.day === day && d.kind === "drill" ? { ...d, doneAt: at } : d)) };
}

/** Short next-step title: "Badminton drill: half-speed smash (5 min)". */
export function drillTitle(plan, d) {
  return `${plan.game} drill: ${d.name} (${d.minutes} min)`;
}

export function loadPlan() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return p && Array.isArray(p.days) && p.days.length === 7 ? p : null;
  } catch {
    return null;
  }
}

export function savePlan(plan) {
  try {
    if (plan) localStorage.setItem(KEY, JSON.stringify(plan));
    else localStorage.removeItem(KEY);
  } catch {
    // storage full or blocked
  }
}

/** For Today: {title, plan day} of today's open drill, or null. */
export function todaysCoachDrill(todayKey) {
  const plan = loadPlan();
  const d = todaysDrill(plan, todayKey);
  return d ? { title: drillTitle(plan, d), day: d.day, minutes: d.minutes } : null;
}
