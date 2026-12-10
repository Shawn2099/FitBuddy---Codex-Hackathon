// Accountability promises and the call log. Pure rules take data in; thin wrappers use localStorage (key fitbuddy:promises).
import { dayKey } from "./progress.js";

const KEY = "fitbuddy:promises";
const CALLS_KEY = "fitbuddy:calls";

/**
 * Turn what the buddy heard ("20:00", "8 pm", "8:30pm", or an ISO date) into a time in ms.
 * A clock time that has already passed today means tomorrow. Returns null when it cannot tell.
 */
export function parseDue(due, now = Date.now()) {
  const s = String(due ?? "").trim().toLowerCase();
  if (!s) return null;
  const clock = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (clock) {
    let h = Number(clock[1]);
    const m = Number(clock[2] ?? 0);
    if (clock[3] === "pm" && h < 12) h += 12;
    if (clock[3] === "am" && h === 12) h = 0;
    if (h > 23 || m > 59) return null;
    const d = new Date(now);
    d.setHours(h, m, 0, 0);
    if (d.getTime() <= now) d.setDate(d.getDate() + 1);
    return d.getTime();
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : t;
}

/** Open promises past their due time become "broken". Pure. */
export function expireOverdue(list, now = Date.now()) {
  return list.map((p) => (p.status === "open" && new Date(p.due).getTime() < now ? { ...p, status: "broken" } : p));
}

function read(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function write(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Storage full or blocked: promises just won't persist.
  }
}

/** All promises, newest last. Overdue ones are marked broken (and saved) on the way out. */
export function listPromises(now = Date.now()) {
  const list = read(KEY);
  const swept = expireOverdue(list, now);
  if (swept.some((p, i) => p.status !== list[i].status)) write(KEY, swept);
  return swept;
}

export function openPromises(now = Date.now()) {
  return listPromises(now).filter((p) => p.status === "open");
}

/** Save a new promise. `due` may be a time string the buddy heard; with no usable time it is due in 4 hours. */
export function addPromise({ text, due }, now = Date.now()) {
  const dueMs = parseDue(due, now) ?? now + 4 * 3600 * 1000;
  const p = {
    id: `p${now.toString(36)}${Math.random().toString(36).slice(2, 5)}`,
    text: String(text ?? "").slice(0, 140),
    due: new Date(dueMs).toISOString(),
    madeAt: new Date(now).toISOString(),
    status: "open",
  };
  write(KEY, [...listPromises(now), p]);
  return p;
}

export function markPromise(id, status) {
  if (!["open", "kept", "broken"].includes(status)) return null;
  const list = listPromises();
  const hit = list.find((p) => p.id === id);
  if (!hit) return null;
  write(KEY, list.map((p) => (p.id === id ? { ...p, status } : p)));
  return { ...hit, status };
}

export function listCalls() {
  return read(CALLS_KEY);
}

/** outcome: "declined" | "answered" | "missed" */
export function recordCall(outcome, extra = {}) {
  write(CALLS_KEY, [...listCalls().slice(-49), { at: new Date().toISOString(), outcome, ...extra }]);
}

const clock = (iso) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });

/** One short text for the daily verdict and the call prompt. */
export function promiseSummary(now = Date.now(), list = listPromises(now), calls = listCalls()) {
  const today = dayKey(new Date(now));
  const mine = list.filter((p) => dayKey(new Date(p.madeAt)) === today || p.status === "open");
  const kept = mine.filter((p) => p.status === "kept");
  const broken = list.filter((p) => p.status === "broken" && dayKey(new Date(p.due)) === today);
  const open = mine.filter((p) => p.status === "open");
  const declined = calls.filter((c) => c.outcome === "declined" && dayKey(new Date(c.at)) === today).length;
  const parts = [];
  if (kept.length) parts.push(`kept ${kept.length}: ${kept.map((p) => p.text).join("; ")}`);
  if (broken.length) parts.push(`broke ${broken.length}: ${broken.map((p) => p.text).join("; ")}`);
  if (open.length) parts.push(`still open: ${open.map((p) => `${p.text} by ${clock(p.due)}`).join("; ")}`);
  if (declined) parts.push(`declined the buddy's call ${declined}x`);
  return parts.length ? `Promises today: ${parts.join(". ")}.` : "No promises today.";
}

const DAY = 86400000;

/** Facts about the user for the call prompt. Pure: state + promises in, text out. */
export function buildCallContext(state, promises, now = Date.now()) {
  const dKey = dayKey(new Date(now));
  const day = state.days?.[dKey] ?? { logs: {}, sessions: 0, deskBreaks: 0, reps: 0, sitMinutes: 0 };
  const week = [...Array(7)].map((_, i) => state.days?.[dayKey(new Date(now - i * DAY))]).filter(Boolean);
  const weekSessions = week.reduce((s, d) => s + (d.sessions ?? 0), 0);
  const weekReps = week.reduce((s, d) => s + (d.reps ?? 0), 0);
  const logs = day.logs ?? {};
  const logText = Object.entries(logs).map(([k, n]) => `${k} x${n}`).join(", ") || "nothing logged yet";
  const skips = Object.entries(state.history ?? {}).filter(([, h]) => h.skips > 0).map(([id, h]) => `${id} (skipped ${h.skips}x)`);
  const open = promises.filter((p) => p.status === "open");
  const broken = promises.filter((p) => p.status === "broken").slice(-3);
  const kept = promises.filter((p) => p.status === "kept").slice(-3);
  const fmt = (p) => `[id ${p.id}] "${p.text}" due ${new Date(p.due).toLocaleString("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit" })}`;
  return [
    `Name: ${state.profile?.name || "not given (don't use a name)"}. Streak: ${state.streak ?? 0} days. Local time now: ${new Date(now).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}.`,
    `Today: ${logText}. Workout sessions today: ${day.sessions} (desk breaks ${day.deskBreaks}, ${day.reps} reps). Sitting today: about ${Math.round(day.sitMinutes ?? 0)} minutes.${day.sessions === 0 ? " NO workout done yet today." : ""}`,
    `This week: ${weekSessions} sessions, ${weekReps} reps over ${week.length} active days.${skips.length ? ` Exercises often skipped: ${skips.join(", ")}.` : ""}`,
    open.length ? `Open promises (ask about these first): ${open.map(fmt).join("; ")}.` : "Open promises: none.",
    broken.length ? `Recently broken promises: ${broken.map((p) => `"${p.text}"`).join("; ")}.` : "",
    kept.length ? `Recently kept promises: ${kept.map((p) => `"${p.text}"`).join("; ")}.` : "",
  ].filter(Boolean).join("\n");
}
