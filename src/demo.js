// Demo mode: fills FitBuddy with a believable week so judges never see empty screens.
// buildDemoState(now) is pure; loadDemo()/resetEverything() touch localStorage + the store.
import { dayKey, emptyDay, initialState } from "./state/progress.js";
import * as store from "./store.js";

export const DEMO_KEY = "fitbuddy:demo";
const DAY = 86400000;
const MIN = 60000;

const at = (base, h, m = 0) => new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m, 0, 0).getTime();
const ago = (now, days) => new Date(now - days * DAY);

// Tiny inline thumbnails (plain colour + simple shapes) so meals look lived-in without photos.
const thumb = (bg, fg) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="${bg}"/><ellipse cx="48" cy="52" rx="34" ry="22" fill="${fg}"/><ellipse cx="48" cy="46" rx="26" ry="14" fill="#fff" fill-opacity=".25"/></svg>`)}`;

// Past days, index = days ago. [water, chai, snack, deskSessions, reps, sitMinutes, workedOut]
const PAST = [
  null, // 0 = today, built separately
  [7, 2, 1, 3, 54, 310, true], // yesterday
  [5, 3, 2, 2, 36, 360, true],
  [8, 1, 0, 3, 62, 280, true],
  [6, 2, 1, 2, 40, 330, true],
  [4, 3, 2, 1, 20, 400, true],
  null, // 6 days ago: before the streak started, left empty
];
const WEAK = [3, 4, 3, 0, 0, 470, false]; // a Monday where the workout was skipped

function pastDay(now, ago_, row) {
  const [water, chai, snack, sessions, reps, sitMinutes, worked] = row;
  const base = ago(now, ago_);
  const timeline = [];
  for (let i = 0; i < water; i++) timeline.push({ t: at(base, 9 + Math.round((i * 9) / Math.max(1, water)), (i * 17) % 60), kind: "water" });
  for (let i = 0; i < chai; i++) timeline.push({ t: at(base, 10 + i * 3, 30), kind: "chai" });
  for (let i = 0; i < snack; i++) timeline.push({ t: at(base, 11 + i * 4, 45), kind: "snack" });
  const per = sessions ? Math.round(reps / sessions) : 0;
  for (let i = 0; i < sessions; i++) timeline.push({ t: at(base, 10 + i * 3, 10 + i * 7), kind: "session:desk", reps: per });
  timeline.sort((a, b) => a.t - b.t);
  const logs = {};
  if (water) logs.water = water;
  if (chai) logs.chai = chai;
  if (snack) logs.snack = snack;
  return {
    ...emptyDay(),
    logs,
    timeline,
    reps,
    sessions,
    deskBreaks: sessions,
    sitMinutes,
    xp: water * 5 + (chai + snack) * 2 + reps * 5 + (worked ? 20 : 0),
    cleanReps: Math.round(reps * 0.82),
  };
}

/** Everything the demo writes, as plain data. Nothing is stored here. */
export function buildDemoState(now = Date.now(), existing = null) {
  const nowD = new Date(now);
  const profile = existing?.profile ?? {
    name: "Shawn", job: "Developer", hoursSitting: 9, level: "sometimes", pain: ["neck"], goal: "move", dailyMinutes: 2, createdAt: now - 9 * DAY,
  };
  // Clock time today, but never in the future: clamp to just before now.
  const clampBack = (h, m, back) => Math.min(at(nowD, h, m), now - back * MIN);
  const timeline = [
    { t: clampBack(9, 5, 300), kind: "water" },
    { t: clampBack(10, 20, 270), kind: "chai" },
    { t: clampBack(11, 0, 240), kind: "session:desk", reps: 24 },
    { t: clampBack(11, 40, 200), kind: "water" },
    { t: clampBack(13, 30, 150), kind: "water" },
    { t: clampBack(16, 10, 110), kind: "snack" },
    { t: clampBack(16, 15, 100), kind: "chai" },
    { t: clampBack(17, 0, 60), kind: "water" },
  ].map((e, i) => ({ ...e, t: Math.max(e.t, at(nowD, 0, 1 + i)) })).sort((x, y) => x.t - y.t);
  const todayDay = {
    ...emptyDay(),
    logs: { water: 4, chai: 2, snack: 1 },
    timeline,
    reps: 24,
    sessions: 1,
    deskBreaks: 1,
    sitMinutes: 55,
    xp: 4 * 5 + 3 * 2 + 24 * 5,
    cleanReps: 20,
  };
  const days = { [dayKey(nowD)]: todayDay };
  const mon = mondayAgo(now);
  for (let i = 1; i <= 5; i++) days[dayKey(ago(now, i))] = pastDay(now, i, i === mon ? WEAK : PAST[i]);

  const state = {
    ...initialState(),
    ...(existing ?? {}),
    profile,
    xp: 1240,
    hp: 75,
    streak: 6,
    lastActiveDay: dayKey(nowD),
    days,
    history: {
      "neck-tilt": { cleanStreak: 3, skips: 0, best: 12 },
      shrug: { cleanStreak: 2, skips: 0, best: 15 },
      squat: { cleanStreak: 0, skips: 2, best: 14 },
    },
  };

  const meals0 = [
    {
      at: clampBack(13, 10, 150), kind: "lunch", total_kcal: 880, protein_g: 34,
      items: [{ name: "Porotta (2)", kcal: 520 }, { name: "Beef fry", kcal: 360 }],
      verdict: "Heavy but tasty, eda. Walk 10 minutes after.", photoThumb: thumb("#f3d9a4", "#b5651d"),
    },
    {
      at: clampBack(16, 15, 100), kind: "snack", total_kcal: 240, protein_g: 4,
      items: [{ name: "Chai", kcal: 90 }, { name: "Banana fry", kcal: 150 }],
      verdict: "Kerala evening classic. Enjoy it!", photoThumb: thumb("#f6e7c1", "#d9a441"),
    },
  ];

  const meals = meals0.map((m, i) => ({ ...m, at: Math.max(m.at, at(nowD, 0, 30 + i)) }));
  const dueTonight = at(nowD, 20, 0) > now + 30 * MIN ? at(nowD, 20, 0) : now + 90 * MIN;
  const iso = (daysAgo, h, m = 0) => new Date(at(ago(now, daysAgo), h, m)).toISOString();
  const promises = [
    { id: "demo-p1", text: "15 minute walk after work", due: iso(mon, 20), madeAt: iso(mon, 12), status: "broken" },
    { id: "demo-p2", text: "10 squats before 8 pm", due: iso(1, 20), madeAt: iso(1, 18, 30), status: "kept" },
    { id: "demo-p3", text: "10 squats before 8 pm", due: new Date(dueTonight).toISOString(), madeAt: new Date(now - 20 * MIN).toISOString(), status: "open" },
  ];

  const calls = [
    { at: iso(1, 18, 30), outcome: "answered" },
    { at: iso(mon, 19, 40), outcome: "declined" },
  ];

  const memory = buildMemory(now);
  return { state, meals, promises, calls, memory };
}

/** Days ago of the most recent Monday that is at least 2 days back (so it sits in the past week). */
function mondayAgo(now) {
  const dow = new Date(now).getDay();
  const back = (dow + 6) % 7; // days since Monday
  return back >= 2 ? back : back + 7;
}

function buildMemory(now) {
  const m1 = mondayAgo(now);
  const entry = (daysAgo, h, m, o) => ({
    kind: "call", at: new Date(at(ago(now, daysAgo), h, m)).toISOString(), mood: "neutral", made: 0, kept: 0, broken: 0, skipped: false, excuses: [], ...o,
  });
  const busy = (t) => ({ text: t, category: "busy" });
  const list = [
    entry(m1 + 14, 20, 0, { transcript: "Buddy: Workout done? User: Yes eda, did my shrugs.", made: 1, kept: 1, mood: "good", summary: "Monday done, kept the promise." }),
    entry(m1 + 7, 20, 5, { transcript: "Buddy: Any squats today? User: Too busy with the release, meetings till 9.", excuses: [busy("too busy with the release")], skipped: true, broken: 1, mood: "stressed", summary: "Busy Monday, skipped workout." }),
    entry(m1, 19, 40, { transcript: "Buddy: Evening walk? User: Busy again, back-to-back meetings.", excuses: [busy("back-to-back meetings")], skipped: true, broken: 1, mood: "stressed", summary: "Busy again, no walk." }),
    entry(m1 + 4, 20, 10, { transcript: "Buddy: How was today? User: Very tired, will do tomorrow.", excuses: [{ text: "very tired", category: "tired" }], skipped: true, broken: 1, mood: "tired", summary: "Tired, skipped." }),
    entry(m1 + 3, 19, 20, { transcript: "Buddy: Evening walk? User: Heavy rain da, not going out.", excuses: [{ text: "heavy rain outside", category: "weather" }], skipped: true, broken: 1, mood: "meh", summary: "Rain stopped the walk." }),
    entry(1, 18, 30, { kind: "workout", transcript: "Buddy: Promise for tonight? User: 10 squats before 8 pm.", made: 1, kept: 1, mood: "good", summary: "Promised 10 squats and kept it." }),
  ];
  return list.sort((a, b) => new Date(a.at) - new Date(b.at));
}

const KEYS = { promises: "fitbuddy:promises", calls: "fitbuddy:calls", memory: "fitbuddy:memory", meals: "fitbuddy:meals" };

/** Write the demo into localStorage and the live store. Returns the built data. */
export function loadDemo(now = Date.now()) {
  const built = buildDemoState(now, store.get());
  store.set(built.state);
  localStorage.setItem(KEYS.promises, JSON.stringify(built.promises));
  localStorage.setItem(KEYS.calls, JSON.stringify(built.calls));
  localStorage.setItem(KEYS.memory, JSON.stringify(built.memory));
  localStorage.setItem(KEYS.meals, JSON.stringify(built.meals));
  localStorage.setItem(DEMO_KEY, "1");
  localStorage.setItem("fitbuddy:health-sample", "1"); // labelled sample Google Health numbers
  // Sitting clock: 55 minutes since the last move, so the nudge shows.
  const lastMove = now - 55 * MIN;
  localStorage.setItem("fitbuddy:lastMoveAt", String(lastMove));
  store.runtime.lastMoveAt = lastMove;
  return built;
}

export const isDemo = () => localStorage.getItem(DEMO_KEY) === "1";

/** Remove every fitbuddy:* key (after the caller confirmed). */
export function clearAll(storage = localStorage) {
  for (const k of Object.keys(storage).filter((x) => x.startsWith("fitbuddy:"))) storage.removeItem(k);
}

export function resetEverything() {
  clearAll();
  location.hash = "#/onboarding";
  location.reload();
}

// ?demo=1 in the URL loads the demo synchronously at startup, before the first screen renders.
if (typeof location !== "undefined" && new URLSearchParams(location.search).get("demo") === "1") loadDemo();
