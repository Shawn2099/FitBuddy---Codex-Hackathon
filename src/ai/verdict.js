// Buddy's verdict: stats -> deterministic score -> /api/ai/verdict (words only). Cached per day.
import { postAi } from "./api.js";
import { dayScore, promiseTally } from "./score.js";
import { loadMeals, mealsOn, totalKcal } from "../state/meals.js";
import { dayKey } from "../state/progress.js";

const CACHE = "fitbuddy:verdict:";

export function loadPromises() {
  try {
    const list = JSON.parse(localStorage.getItem("fitbuddy:promises") ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** Everything the verdict needs, from the app state (pure given its inputs). */
export function buildStats(state, day, { meals = mealsOn(new Date(), loadMeals()), promises = loadPromises(), now = new Date() } = {}) {
  const tally = promiseTally(promises, now);
  const stats = {
    water_glasses: day.logs.water ?? 0,
    water_goal: 8,
    chai: day.logs.chai ?? 0,
    snacks: day.logs.snack ?? 0,
    workouts_done: day.sessions,
    workout_skipped: day.sessions === 0,
    reps: day.reps,
    streak_days: state.streak,
    sitting_minutes: day.sitMinutes,
    desk_breaks: day.deskBreaks,
    meals: meals.slice(0, 8).map((m) => ({ items: (m.items ?? []).map((i) => i.name).slice(0, 5), kcal: m.total_kcal })),
    meals_kcal: totalKcal(meals),
    promises_kept: tally.kept,
    promises_missed: tally.missed,
    promises_pending: tally.pending,
  };
  const score = dayScore({ water: stats.water_glasses, sessions: day.sessions, sitMinutes: day.sitMinutes, deskBreaks: day.deskBreaks, promises: tally });
  return { score, stats };
}

export function cachedVerdict(now = new Date()) {
  try {
    return JSON.parse(localStorage.getItem(CACHE + dayKey(now)) ?? "null");
  } catch {
    return null;
  }
}

export async function fetchVerdict(payload, now = new Date()) {
  const v = await postAi("verdict", payload, 45000);
  const entry = { ...v, at: Date.now() };
  localStorage.setItem(CACHE + dayKey(now), JSON.stringify(entry));
  // Keep only the last week of verdicts.
  for (const k of Object.keys(localStorage)) {
    if (k.startsWith(CACHE) && k < CACHE + dayKey(new Date(now.getTime() - 7 * 86400000))) localStorage.removeItem(k);
  }
  return entry;
}
