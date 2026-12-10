// Pure mapping of Google Health API v4 responses to FitBuddy day rows. No network, no DOM.
// Response shapes (https://developers.google.com/health/reference/rest/v4/users.dataTypes.dataPoints and
// .../users.dataTypes.dataPoints/dailyRollUp):
//   dailyRollUp -> { rollupDataPoints: [{ civilStartTime: { date: {year,month,day}, time? }, civilEndTime,
//     steps: { countSum: "int64 string" } | heartRate: { beatsPerMinuteAvg, ... } |
//     activeMinutes: { activeMinutesRollupByActivityLevel: [{ activityLevel, activeMinutesSum: "string" }] } }] }
//   list sleep  -> { dataPoints: [{ sleep: { interval: { civilEndTime: { date } }, summary: { minutesAsleep: "string" } } }] }
//   list daily-resting-heart-rate -> { dataPoints: [{ dailyRestingHeartRate: { date: {year,month,day}, beatsPerMinute: "string" } }] }

const pad = (n) => String(n).padStart(2, "0");

/** google.type.Date {year,month,day} -> "YYYY-MM-DD" (or null). */
export function dateKey(d) {
  if (!d || !d.year || !d.month || !d.day) return null;
  return `${d.year}-${pad(d.month)}-${pad(d.day)}`;
}

const num = (v) => {
  const n = typeof v === "string" ? Number(v) : v;
  return Number.isFinite(n) ? n : null;
};

/** Local calendar date key for a JS Date. */
export function localDayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The last `n` local day keys ending at `today` (oldest first). */
export function lastDays(today, n = 7) {
  const [y, m, d] = today.split("-").map(Number);
  return [...Array(n)].map((_, i) => localDayKey(new Date(y, m - 1, d - (n - 1 - i))));
}

/**
 * @param {{steps?:object, activeMinutes?:object, heartRate?:object, sleep?:object, restingHr?:object}} raw  parsed API bodies (any may be missing)
 * @param {string} today "YYYY-MM-DD"
 * @param {number} n number of days
 * @returns {{date:string, steps:number|null, sleepHours:number|null, restingHr:number|null, avgHr:number|null, activeMinutes:number|null}[]}
 */
export function mapHealth(raw = {}, today = localDayKey(), n = 7) {
  const byDay = Object.fromEntries(lastDays(today, n).map((date) => [date, { date, steps: null, sleepHours: null, restingHr: null, avgHr: null, activeMinutes: null }]));
  const put = (date, patch) => {
    if (byDay[date]) Object.assign(byDay[date], patch);
  };

  for (const p of raw.steps?.rollupDataPoints ?? []) {
    const c = num(p.steps?.countSum);
    if (c != null) put(dateKey(p.civilStartTime?.date), { steps: c });
  }
  for (const p of raw.activeMinutes?.rollupDataPoints ?? []) {
    const levels = p.activeMinutes?.activeMinutesRollupByActivityLevel;
    if (!Array.isArray(levels)) continue;
    // Moderate + vigorous count as "active"; light activity is just walking around.
    const total = levels.filter((l) => l.activityLevel !== "LIGHT").reduce((s, l) => s + (num(l.activeMinutesSum) ?? 0), 0);
    put(dateKey(p.civilStartTime?.date), { activeMinutes: total });
  }
  for (const p of raw.heartRate?.rollupDataPoints ?? []) {
    const a = num(p.heartRate?.beatsPerMinuteAvg);
    if (a != null) put(dateKey(p.civilStartTime?.date), { avgHr: Math.round(a) });
  }
  for (const p of raw.restingHr?.dataPoints ?? []) {
    const r = p.dailyRestingHeartRate;
    const bpm = num(r?.beatsPerMinute);
    if (bpm != null) put(dateKey(r.date), { restingHr: Math.round(bpm) });
  }
  const mins = {};
  for (const p of raw.sleep?.dataPoints ?? []) {
    const s = p.sleep;
    const m = num(s?.summary?.minutesAsleep);
    const date = dateKey(s?.interval?.civilEndTime?.date);
    if (m != null && date) mins[date] = (mins[date] ?? 0) + m; // night + naps ending that day
  }
  for (const [date, m] of Object.entries(mins)) put(date, { sleepHours: Math.round((m / 60) * 10) / 10 });

  return Object.values(byDay);
}

/** One-line summary for the voice buddy, e.g. "Health: 2,140 steps, 6.1 h sleep, resting HR 62". "" if nothing known. */
export function healthLine(today) {
  if (!today) return "";
  const parts = [];
  if (today.steps != null) parts.push(`${today.steps.toLocaleString("en-US")} steps`);
  if (today.sleepHours != null) parts.push(`${today.sleepHours} h sleep`);
  if (today.restingHr != null) parts.push(`resting HR ${today.restingHr}`);
  else if (today.avgHr != null) parts.push(`avg HR ${today.avgHr}`);
  if (today.activeMinutes != null) parts.push(`${today.activeMinutes} active min`);
  return parts.length ? `Health: ${parts.join(", ")}` : "";
}
