// Pure progress rules: XP, HP, levels, streaks, daily logs. The store wraps these with localStorage.

export const XP_PER_LEVEL = 200;
export const MAX_HP = 100;
export const LOG_ITEMS = {
  water: { label: "Water", icon: "water_drop", hp: 5, xp: 5, reply: "Poli! Hydrated" },
  chai: { label: "Chai", icon: "local_cafe", hp: 0, xp: 2, reply: "Chaya time! Enjoy, eda" },
  snack: { label: "Snack", icon: "cookie", hp: 0, xp: 2, reply: "Enjoy! 10 squats later?" },
  fruit: { label: "Fruit", icon: "nutrition", hp: 5, xp: 5, reply: "Kidu! Fruit power" },
  meal: { label: "Meal", icon: "restaurant", hp: 3, xp: 3, reply: "Good food, good mood" },
  walk: { label: "Walk", icon: "directions_walk", hp: 5, xp: 10, reply: "Adipoli! Legs say thanks" },
};

export function dayKey(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function emptyDay() {
  return { logs: {}, timeline: [], reps: 0, sessions: 0, deskBreaks: 0, sitMinutes: 0, xp: 0, cleanReps: 0 };
}

export function initialState() {
  return {
    profile: null,
    xp: 0,
    hp: 80,
    streak: 0,
    lastActiveDay: null,
    history: {}, // per exercise: {cleanStreak, skips, best}
    days: {},
    settings: { voice: true, language: "manglish", tone: "chill", sound: true, vibration: true, nudges: true },
  };
}

export const levelFor = (xp) => Math.floor(xp / XP_PER_LEVEL) + 1;
export const hearts = (hp) => Math.max(0, Math.min(5, Math.ceil(hp / 20)));

function today(state, now) {
  const key = dayKey(now);
  const days = { ...state.days, [key]: state.days[key] ?? emptyDay() };
  return { key, days };
}

/** Streak counts days with at least one session or log; a missed day restarts it (kindly, at 1). */
function touchStreak(state, now) {
  const key = dayKey(now);
  if (state.lastActiveDay === key) return state;
  const yesterday = dayKey(new Date(new Date(now).getTime() - 86400000));
  const streak = state.lastActiveDay === yesterday ? state.streak + 1 : 1;
  return { ...state, streak, lastActiveDay: key };
}

function gainXp(state, amount) {
  const before = levelFor(state.xp);
  const xp = state.xp + amount;
  return { state: { ...state, xp }, leveledUp: levelFor(xp) > before };
}

/** One-tap quick log. Kind replies only; snacks never cost HP. */
export function logItem(state, item, now = new Date()) {
  const def = LOG_ITEMS[item];
  if (!def) throw new Error(`unknown log item ${item}`);
  const { key, days } = today(state, now);
  const day = days[key];
  const nextDay = {
    ...day,
    logs: { ...day.logs, [item]: (day.logs[item] ?? 0) + 1 },
    timeline: [...day.timeline, { t: new Date(now).getTime(), kind: item }],
    xp: day.xp + def.xp,
  };
  let next = { ...state, days: { ...days, [key]: nextDay }, hp: Math.min(MAX_HP, state.hp + def.hp) };
  next = touchStreak(next, now);
  const gained = gainXp(next, def.xp);
  return { state: gained.state, reply: def.reply, leveledUp: gained.leveledUp, hpGain: def.hp };
}

/**
 * Record a finished session.
 * @param {{mode:string, results:{id:string, reps:number, clean:number, target:number}[], seconds:number}} session
 */
export function completeSession(state, session, now = new Date()) {
  const { key, days } = today(state, now);
  const day = days[key];
  const reps = session.results.reduce((s, r) => s + r.reps, 0);
  const clean = session.results.reduce((s, r) => s + r.clean, 0);
  const xpGain = reps * 5 + (session.results.every((r) => r.reps >= r.target) ? 20 : 0);
  const history = { ...state.history };
  for (const r of session.results) {
    const h = history[r.id] ?? { cleanStreak: 0, skips: 0, best: 0 };
    const done = r.reps >= r.target;
    const cleanSession = done && r.reps > 0 && r.clean / r.reps >= 0.8;
    history[r.id] = {
      cleanStreak: cleanSession ? h.cleanStreak + 1 : 0,
      skips: r.reps === 0 ? h.skips + 1 : Math.max(0, h.skips - 1),
      best: Math.max(h.best, r.reps),
    };
  }
  const nextDay = {
    ...day,
    reps: day.reps + reps,
    cleanReps: day.cleanReps + clean,
    // Only sessions with at least one rep count as a session or a sitting break.
    sessions: day.sessions + (reps > 0 ? 1 : 0),
    deskBreaks: day.deskBreaks + (session.mode === "desk" && reps > 0 ? 1 : 0),
    timeline: [...day.timeline, { t: new Date(now).getTime(), kind: `session:${session.mode}`, reps }],
    xp: day.xp + xpGain,
  };
  let next = {
    ...state,
    history,
    days: { ...days, [key]: nextDay },
    hp: Math.min(MAX_HP, state.hp + Math.floor(reps / 5) * 2),
  };
  next = touchStreak(next, now);
  const gained = gainXp(next, xpGain);
  return {
    state: gained.state,
    xpGain,
    reps,
    formScore: reps ? Math.round((clean / reps) * 100) : 0,
    leveledUp: gained.leveledUp,
  };
}

/** Add sitting minutes to today's total. */
export function addSitMinutes(state, minutes, now = new Date()) {
  const { key, days } = today(state, now);
  return { ...state, days: { ...days, [key]: { ...days[key], sitMinutes: days[key].sitMinutes + minutes } } };
}

export function dayStats(state, now = new Date()) {
  return state.days[dayKey(now)] ?? emptyDay();
}
