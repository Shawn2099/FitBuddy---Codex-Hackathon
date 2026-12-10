// Always-on buddy: deterministic nudge rules. Pure functions, no I/O, so they are unit-tested.
// The app syncs a small state (POST /api/push/state); the server asks `evaluateNudge` every heartbeat.
import { normalizeTone } from "./persona.js";

export const WATER_GOAL = 8;
export const INTENSITY_MIN = { gentle: 60, normal: 45, coach: 30 };
export const DEFAULT_INTENSITY = "normal";
export const REPEAT_MS = 10 * 60 * 1000; // ignored nudge comes back after 10 min
export const MAX_REPEATS = 4; // then it stops until the situation changes
export const WATER_GAP_MIN = 90;
export const WATER_FROM = 8 * 60;
export const WATER_TO = 22 * 60;
export const MEALS = [
  { id: "breakfast", at: 9 * 60, label: "breakfast" },
  { id: "lunch", at: 13 * 60 + 30, label: "lunch" },
  { id: "dinner", at: 20 * 60 + 30, label: "dinner" },
];
export const MEAL_WINDOW_MIN = 120;
export const EVENING_FROM = 18 * 60;
export const LOW_STEPS = 4000;
export const DEFAULT_QUIET = { start: "22:30", end: "07:00" };

export const parseHM = (t) => {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(t ?? ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** Local date (YYYY-MM-DD) and minutes since midnight in a time zone. */
export function localParts(ms, tz) {
  let parts;
  try {
    parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(ms);
  } catch {
    return localParts(ms, "UTC");
  }
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

/** Quiet window may wrap midnight (22:30 -> 07:00). */
export function inQuietHours(minutes, quiet = DEFAULT_QUIET) {
  const s = parseHM(quiet?.start) ?? parseHM(DEFAULT_QUIET.start);
  const e = parseHM(quiet?.end) ?? parseHM(DEFAULT_QUIET.end);
  if (s === e) return false;
  return s < e ? minutes >= s && minutes < e : minutes >= s || minutes < e;
}

const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : null);

/** Keep only known, sane fields from whatever the browser sent. */
export function cleanState(raw = {}) {
  const intensity = raw.intensity in INTENSITY_MIN ? raw.intensity : DEFAULT_INTENSITY;
  const q = raw.quiet ?? {};
  return {
    day: typeof raw.day === "string" ? raw.day.slice(0, 10) : null,
    water: Math.max(0, Math.min(99, num(raw.water) ?? 0)),
    lastWaterAt: num(raw.lastWaterAt),
    lastMoveAt: num(raw.lastMoveAt),
    lastActivityAt: num(raw.lastActivityAt),
    steps: num(raw.steps),
    meals: Math.max(0, Math.min(20, num(raw.meals) ?? 0)),
    promiseDueAt: num(raw.promiseDueAt),
    tone: normalizeTone(raw.tone),
    intensity,
    quiet: { start: parseHM(q.start) != null ? q.start : DEFAULT_QUIET.start, end: parseHM(q.end) != null ? q.end : DEFAULT_QUIET.end },
    updatedAt: num(raw.updatedAt),
  };
}

// Copy by level: 0 friendly, 1 firmer, 2+ strict. "strict" tone starts one level higher.
const COPY = {
  sitting: [
    (min) => `${min} min sitting, machane. Stand up for 1 minute 💪`,
    (min) => `Still sitting, ${min} min now. One minute, eda. Just stand and stretch.`,
    (min) => `${min} min on the chair. No excuses, stand up now. 1 minute, that's all.`,
  ],
  water: [
    (_m, n) => `No water for a while, eda. You're at ${n}/${WATER_GOAL}. One glass now? 💧`,
    (_m, n) => `Still ${n}/${WATER_GOAL} glasses. Sip now, machane, it takes 10 seconds.`,
    (_m, n) => `Water ${n}/${WATER_GOAL} and nothing new. Drink a glass now, then tell me.`,
  ],
  meal: [(_m, _n, label) => `${label} time, eda. Snap it so I can log it 🍽️`, (_m, _n, label) => `Haven't seen your ${label} yet. Log it, machane.`, (_m, _n, label) => `${label}: log it now, even a quick one.`],
  steps: [
    (_m, _n, _l, steps) => `Only ${steps.toLocaleString("en-US")} steps today. A 10 min evening walk, machane? 🚶`,
    (_m, _n, _l, steps) => `${steps.toLocaleString("en-US")} steps so far. Walk 10 min, eda, scene illa.`,
    (_m, _n, _l, steps) => `${steps.toLocaleString("en-US")} steps is low. Put your shoes on and walk 10 min now.`,
  ],
  promise: [
    () => "Your promise is due, eda. Done? Tell me 👀",
    () => "That promise is still open, machane. Do it or tell me the smaller version.",
    () => "Promise overdue. Tell me what you did, no vague answers.",
  ],
};
const TITLES = {
  sitting: ["Time to move", "Stand up, eda!", "Move now"],
  water: ["Water break", "Sip time, machane", "Drink water"],
  meal: ["Meal time", "Meal check", "Log your meal"],
  steps: ["Evening walk?", "Walk time, eda", "Walk now"],
  promise: ["Promise due", "Promise still open", "Promise overdue"],
};
const ACTIONS = {
  sitting: [
    { action: "snack1", title: "Start 1-min snack" },
    { action: "done", title: "Done" },
  ],
  water: [{ action: "water", title: "Log water" }],
  meal: [{ action: "snap", title: "Snap meal" }],
  steps: [{ action: "open", title: "Open" }],
  promise: [{ action: "open", title: "Open" }],
};

const ORDER = ["promise", "sitting", "water", "steps", "meal"];

/**
 * Decide which nudge (if any) should buzz now.
 * @param {object} rawState synced app state (see cleanState)
 * @param {number} now ms
 * @param {object} mem per-kind memory `{kind: {at, n, key}}` kept by the caller
 * @param {string} tz IANA time zone of the phone
 * @returns {null | {kind, title, body, actions, level, mem: {at, n, key}}} `mem` is what the caller must store under `kind` after sending
 */
export function evaluateNudge(rawState, now, mem = {}, tz = "UTC") {
  const s = cleanState(rawState);
  const { date, minutes } = localParts(now, tz);
  if (inQuietHours(minutes, s.quiet)) return null;
  if (s.day && s.day !== date) return null; // stale state from another day: wait for the app to sync
  const intervalMin = INTENSITY_MIN[s.intensity];

  const sitMin = s.lastMoveAt ? Math.floor((now - s.lastMoveAt) / 60000) : 0;
  const waterSince = Math.max(s.lastWaterAt ?? 0, now - minutes * 60000 + WATER_FROM * 60000); // clock starts at 08:00
  const waterGap = Math.floor((now - waterSince) / 60000);
  const mealDue = MEALS.find((m, i) => minutes >= m.at && minutes < m.at + MEAL_WINDOW_MIN && s.meals <= i);

  // A kind is "due" when its condition holds. `key` identifies one episode; a new key resets escalation.
  const due = {
    promise: s.promiseDueAt && s.promiseDueAt <= now && now - s.promiseDueAt < 6 * 3600000 ? { key: `p${s.promiseDueAt}` } : null,
    sitting: s.lastMoveAt && sitMin >= intervalMin ? { key: `s${s.lastMoveAt}` } : null,
    water: minutes >= WATER_FROM && minutes < WATER_TO && s.water < WATER_GOAL * 2 && waterGap >= WATER_GAP_MIN ? { key: `w${s.lastWaterAt ?? date}` } : null,
    steps: s.steps != null && minutes >= EVENING_FROM && s.steps < LOW_STEPS ? { key: `t${date}`, once: true } : null,
    meal: mealDue ? { key: `m${date}${mealDue.id}`, once: true, label: mealDue.label } : null,
  };

  for (const kind of ORDER) {
    const d = due[kind];
    if (!d) continue;
    const m = mem[kind];
    let n = 0;
    if (m && m.key === d.key) {
      if (d.once || m.n >= MAX_REPEATS) continue;
      if (now - m.at < REPEAT_MS) continue;
      n = m.n;
    }
    const boost = s.tone === "strict" ? 1 : 0;
    const level = Math.min(2, n + boost);
    const label = d.label ? d.label[0].toUpperCase() + d.label.slice(1) : "";
    return {
      kind,
      level,
      title: TITLES[kind][level],
      body: COPY[kind][level](sitMin, s.water, label, s.steps ?? 0),
      actions: ACTIONS[kind],
      mem: { at: now, n: n + 1, key: d.key },
    };
  }
  return null;
}
