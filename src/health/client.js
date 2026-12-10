// Browser side of the optional Google Health link. Talks only to /api/health-data/* (tokens never reach the browser).
// Keeps the last numbers in localStorage so Today and the buddy call can use them without waiting on the network.
import { localDayKey } from "./googleHealth.js";
import { sampleHealth } from "./sample.js";

const KEY = "fitbuddy:health";
const FRESH_MS = 3 * 3600 * 1000; // older numbers are not trusted for nudges

export const SAMPLE_KEY = "fitbuddy:health-sample";
/** Pure: sample numbers are on unless someone turned them off ("0": disconnected, or real Google took over). */
export const sampleOn = (flag) => flag !== "0";
export const isSample = () => sampleOn(localStorage.getItem(SAMPLE_KEY));
export function setSample(on) {
  localStorage.setItem(SAMPLE_KEY, on ? "1" : "0");
}
let statusChecked = false;

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
};

export async function fetchStatus() {
  try {
    const r = await fetch("/api/health-data/status", { cache: "no-store" });
    if (!r.ok) return { configured: false, connected: false };
    return await r.json();
  } catch {
    return { configured: false, connected: false, offline: true };
  }
}

/** Last fetched numbers if they are from today and recent, else null. */
export function cachedHealth(now = Date.now()) {
  if (isSample()) return sampleHealth(new Date(now));
  const c = read();
  if (!c?.today || c.date !== localDayKey(new Date(now)) || now - c.at > FRESH_MS) return null;
  return c;
}

/** Fetch today + 7 days. Returns the data, or null when not connected / unreachable. maxAge skips the call if the cache is that fresh. */
export async function refreshHealth({ maxAge = 0, timeout = 8000 } = {}) {
  if (isSample() && localStorage.getItem(SAMPLE_KEY) === null && !statusChecked) {
    // Default sample mode: switch to the real numbers as soon as the server says Google is connected.
    statusChecked = true;
    if ((await fetchStatus()).connected) setSample(false);
  }
  if (isSample()) return sampleHealth();
  const hit = read();
  if (maxAge && hit && Date.now() - hit.at < maxAge && hit.date === localDayKey()) return hit;
  try {
    const r = await fetch(`/api/health-data/today?date=${localDayKey()}`, { cache: "no-store", signal: AbortSignal.timeout(timeout) });
    if (r.status === 401 || r.status === 404) {
      localStorage.removeItem(KEY);
      return null;
    }
    if (!r.ok) return null;
    const d = await r.json();
    if (d.connected === false) {
      localStorage.removeItem(KEY);
      return null;
    }
    const c = { at: Date.now(), date: localDayKey(), today: d.today, days: d.days };
    localStorage.setItem(KEY, JSON.stringify(c));
    return c;
  } catch {
    return null;
  }
}

export async function disconnectHealth() {
  localStorage.removeItem(KEY);
  if (isSample()) return setSample(false);
  try {
    await fetch("/api/health-data/disconnect", { method: "POST" });
  } catch {
    /* server unreachable: nothing more to do here */
  }
}
