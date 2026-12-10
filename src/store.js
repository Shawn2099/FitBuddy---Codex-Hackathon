// App state in localStorage (everything stays on this device). Pure rules live in state/progress.js.
import * as progress from "./state/progress.js";

const KEY = "fitbuddy:v1";
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return progress.initialState();
    return { ...progress.initialState(), ...JSON.parse(raw) };
  } catch {
    return progress.initialState();
  }
}

let state = load();

/** Ephemeral, not persisted: current plan, live session results, sitting clock. */
export const runtime = {
  plan: null,
  lastResult: null,
  lastMoveAt: Number(sessionStorage.getItem("fitbuddy:lastMoveAt")) || Date.now(),
  lastLog: null,
};

export function get() {
  return state;
}

export function set(next) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: keep working in memory.
  }
  for (const fn of listeners) fn(state);
}

export function update(fn) {
  set(fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function minutesSitting(now = Date.now()) {
  return Math.max(0, (now - runtime.lastMoveAt) / 60000);
}

export function markMoved(now = Date.now()) {
  runtime.lastMoveAt = now;
  sessionStorage.setItem("fitbuddy:lastMoveAt", String(now));
}

export function logItem(item) {
  const r = progress.logItem(state, item);
  set(r.state);
  runtime.lastLog = item;
  if (item === "walk") markMoved();
  return r;
}

export function completeSession(session) {
  const r = progress.completeSession(state, session);
  set(r.state);
  markMoved();
  return r;
}

export function reset() {
  localStorage.removeItem(KEY);
  state = progress.initialState();
  for (const fn of listeners) fn(state);
}

export { progress };
