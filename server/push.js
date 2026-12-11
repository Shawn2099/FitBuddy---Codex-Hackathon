// Buddy call by Web Push: the server wakes the phone at the user's call time, even with the app closed.
// VAPID keys live in data/vapid.json, subscriptions in data/push.json (both gitignored; D1 on Cloudflare).
// Node runs the timers below; on Cloudflare a cron trigger calls tick/heartbeatTick (worker/index.js).
import express from "express";
import * as webpush from "./webpush.js";
import { cleanState, evaluateNudge, localParts } from "./nudges.js";
import { readJson, writeJson } from "./store.js";
import { background, sleep } from "./runtime.js";

const VAPID_FILE = "data/vapid.json";
const SUBS_FILE = process.env.PUSH_SUBS_FILE || "data/push.json";
const SNOOZE_MS = 15 * 60 * 1000;
const GRACE_MIN = 180; // do not ring more than 3 hours late (e.g. the laptop was off)

/** VAPID keys, made on first use (never at import time: Workers forbid random values in global scope). */
export async function loadVapid() {
  let keys = readJson(VAPID_FILE, null);
  if (!keys?.publicKey || !keys?.privateKey) {
    keys = await webpush.generateVAPIDKeys();
    writeJson(VAPID_FILE, keys, { mode: 0o600 });
  }
  webpush.setVapidDetails("mailto:fitbuddy@localhost.invalid", keys.publicKey, keys.privateKey);
  return keys;
}

export { localParts };

export const parseTime = (t) => {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(t ?? ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** Should this subscription ring now? Pure, so it can be tested. */
export function isDue(sub, nowMs) {
  if (sub.fireAt) return nowMs >= sub.fireAt;
  const at = parseTime(sub.time);
  if (at === null) return false;
  const { date, minutes } = localParts(nowMs, sub.tz);
  return sub.lastFired !== date && minutes >= at && minutes - at <= GRACE_MIN;
}

export const CALL_PAYLOAD = { type: "call", title: "📞 FitBuddy is calling", body: "Time for your check-in. Pick up, eda!" };

export const HEARTBEAT_PAYLOAD = { type: "buddy-heartbeat" };
export const HEARTBEAT_TTL = 30; // seconds: a stale heartbeat is worthless
export const BACKOFF_BASE_MS = 30000;
export const BACKOFF_MAX_MS = 10 * 60000;

/** BUDDY_HEARTBEAT_SEC: default 15, never below 10. */
export function heartbeatSeconds(env = process.env.BUDDY_HEARTBEAT_SEC) {
  const n = Number(env);
  return Number.isFinite(n) && n > 0 ? Math.max(10, Math.floor(n)) : 15;
}

const load = () => readJson(SUBS_FILE, []);
const save = (subs) => writeJson(SUBS_FILE, subs, { mode: 0o600 });
/** Synchronous read-modify-write of one subscription, so concurrent timers never overwrite each other. */
function patchSub(endpoint, fn) {
  const subs = load();
  const sub = subs.find((s) => s.subscription.endpoint === endpoint);
  if (!sub) return null;
  fn(sub);
  save(subs);
  return sub;
}
function dropSub(endpoint) {
  save(load().filter((s) => s.subscription.endpoint !== endpoint));
}

const gone = (status) => status === 404 || status === 410;

async function ring(sub) {
  try {
    await loadVapid();
    const r = await webpush.sendNotification(sub.subscription, JSON.stringify(CALL_PAYLOAD), { TTL: 600, urgency: "high" });
    return { ok: true, status: r.statusCode };
  } catch (err) {
    if (gone(err.statusCode)) dropSub(sub.subscription.endpoint);
    return { ok: false, status: err.statusCode ?? 0 };
  }
}

export async function tick(now = Date.now()) {
  if (!load().some((s) => isDue(s, now))) return;
  for (const sub of load()) {
    if (!isDue(sub, now)) continue;
    patchSub(sub.subscription.endpoint, (s) => {
      if (s.fireAt) delete s.fireAt;
      else s.lastFired = localParts(now, s.tz).date;
    });
    await ring(sub);
  }
}

// --- Always-on buddy: heartbeat + nudges ----------------------------------------------------------
const backoff = new Map(); // endpoint -> {fails, until}

/** Seconds from a Retry-After header (number of seconds), else null. */
const retryAfterMs = (err) => {
  const v = Number(err.headers?.["retry-after"]);
  return Number.isFinite(v) && v > 0 ? v * 1000 : null;
};

export function _backoffFor(endpoint) {
  return backoff.get(endpoint);
}
export function _resetBackoff() {
  backoff.clear();
}

/**
 * One heartbeat round: for every sticky subscription send either a real nudge (buzzes) or the silent
 * heartbeat that makes the service worker re-show the buddy notification.
 * @param {number} now
 * @param {(sub:object, payload:string, opts:object)=>Promise<any>} send  injectable for tests
 */
export async function heartbeatTick(now = Date.now(), send = (sub, payload, opts) => webpush.sendNotification(sub, payload, opts)) {
  const subs = load().filter((s) => s.sticky);
  if (!subs.length) return;
  await loadVapid();
  await Promise.all(
    subs.map(async (sub) => {
      const endpoint = sub.subscription.endpoint;
      const b = backoff.get(endpoint);
      if (b && b.until > now) return;
      const nudge = sub.state ? evaluateNudge(sub.state, now, sub.mem ?? {}, sub.tz) : null;
      const payload = nudge
        ? { type: "nudge", kind: nudge.kind, level: nudge.level, title: nudge.title, body: nudge.body, actions: nudge.actions }
        : HEARTBEAT_PAYLOAD;
      const opts = nudge ? { TTL: 300, urgency: "high", topic: `nudge${nudge.kind}` } : { TTL: HEARTBEAT_TTL, urgency: "high", topic: "buddy-heartbeat" };
      try {
        await send(sub.subscription, JSON.stringify(payload), opts);
        backoff.delete(endpoint);
        if (nudge) patchSub(endpoint, (s) => ((s.mem ??= {})[nudge.kind] = nudge.mem));
      } catch (err) {
        if (gone(err.statusCode)) {
          dropSub(endpoint);
          backoff.delete(endpoint);
        } else if (err.statusCode === 429 || err.statusCode >= 500) {
          const fails = (b?.fails ?? 0) + 1;
          const wait = retryAfterMs(err) ?? Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** (fails - 1));
          backoff.set(endpoint, { fails, until: now + Math.min(wait, BACKOFF_MAX_MS) });
        }
      }
    }),
  );
}

const sameOrigin = (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host) return res.status(403).json({ error: "Unexpected request origin" });
  next();
};

// Only real browser push services: otherwise anyone with the passcode could make the server POST to any host.
const PUSH_HOSTS = ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"];
const PUSH_SUFFIXES = [".push.services.mozilla.com", ".push.apple.com", ".notify.windows.com"];
export function isPushEndpoint(endpoint) {
  let u;
  try {
    u = new URL(String(endpoint));
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.port || u.username || u.password) return false;
  const host = u.hostname.toLowerCase();
  return PUSH_HOSTS.includes(host) || PUSH_SUFFIXES.some((sfx) => host.endsWith(sfx) && host.length > sfx.length);
}
const keyStr = (v) => typeof v === "string" && v.length > 0 && v.length <= 200;
export const validSub = (s) => typeof s?.endpoint === "string" && s.endpoint.length <= 1000 && isPushEndpoint(s.endpoint) && keyStr(s.keys?.p256dh) && keyStr(s.keys?.auth);

export const MAX_SUBS_PER_OWNER = 5;
const ownerOf = (req) => req.userId ?? null;
/** The caller's own subscription for this endpoint, or null. */
const mine = (req, endpoint) => load().find((s) => s.subscription.endpoint === endpoint && s.owner && s.owner === ownerOf(req)) ?? null;

export function createPushRouter() {
  const router = express.Router();

  router.get("/key", async (_req, res) => res.json({ key: (await loadVapid()).publicKey }));

  // Body: {subscription, tz, time?, call?, sticky?, prefs?}. Fields that are not sent keep their old value.
  router.post("/subscribe", sameOrigin, (req, res) => {
    const { subscription, time, tz, call, sticky, prefs } = req.body ?? {};
    if (!validSub(subscription)) return res.status(400).json({ error: "Bad subscription" });
    const owner = ownerOf(req);
    if (!owner) return res.status(400).json({ error: "No user" });
    const found = load().find((s) => s.subscription.endpoint === subscription.endpoint);
    if (found?.owner && found.owner !== owner) return res.status(409).json({ error: "Subscription belongs to someone else" });
    const old = found; // an entry with no owner (made before owners existed) is claimed by this user
    let t = old?.time ?? null;
    if (call === false) t = null;
    else if (time !== undefined) t = time;
    else if (!old) t = "19:00"; // legacy clients always sent a time; keep the default
    const at = t === null ? null : parseTime(t);
    if (t !== null && at === null) return res.status(400).json({ error: "Time must be HH:MM" });
    const zone = typeof tz === "string" && tz.length < 60 ? tz : (old?.tz ?? "UTC");
    const now = localParts(Date.now(), zone);
    const entry = {
      ...(old ?? {}),
      subscription,
      owner,
      createdAt: old?.createdAt ?? Date.now(),
      time: t,
      tz: zone,
      sticky: sticky === undefined ? !!old?.sticky : sticky === true,
    };
    // Already past today's time when (re)subscribing: the first call is tomorrow.
    if (t !== null && (!old || old.time !== t)) entry.lastFired = now.minutes >= at ? now.date : null;
    if (prefs && typeof prefs === "object") entry.state = { ...cleanState({ ...(old?.state ?? {}), ...prefs }), updatedAt: old?.state?.updatedAt ?? null };
    let subs = load().filter((s) => s.subscription.endpoint !== subscription.endpoint);
    // Keep at most MAX_SUBS_PER_OWNER per user: drop that user's oldest.
    const theirs = subs.filter((s) => s.owner === owner).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
    const extra = new Set(theirs.slice(0, Math.max(0, theirs.length - (MAX_SUBS_PER_OWNER - 1))).map((s) => s.subscription.endpoint));
    subs = subs.filter((s) => !extra.has(s.subscription.endpoint));
    subs.push(entry);
    save(subs);
    res.json({ ok: true });
  });

  router.post("/unsubscribe", sameOrigin, (req, res) => {
    if (mine(req, req.body?.endpoint)) dropSub(req.body.endpoint);
    res.json({ ok: true });
  });

  // The app syncs what the nudge rules need: counts, last move/water time, steps, quiet hours.
  router.post("/state", sameOrigin, (req, res) => {
    const { endpoint, state } = req.body ?? {};
    const sub = mine(req, endpoint) && patchSub(endpoint, (s) => {
      s.state = { ...cleanState(state), updatedAt: Date.now() };
    });
    sub ? res.json({ ok: true }) : res.status(404).json({ error: "Unknown subscription" });
  });

  // A notification button was tapped while the app was closed: apply it so the nudge stops right away.
  router.post("/ack", sameOrigin, (req, res) => {
    const { endpoint, kind } = req.body ?? {};
    const now = Date.now();
    const sub = mine(req, endpoint) && patchSub(endpoint, (s) => {
      const st = cleanState(s.state ?? {});
      if (kind === "water") {
        st.water += 1;
        st.lastWaterAt = now;
      }
      if (kind === "done") st.lastMoveAt = now;
      s.state = { ...st, updatedAt: now };
    });
    sub ? res.json({ ok: true }) : res.status(404).json({ error: "Unknown subscription" });
  });

  const setFire = (endpoint, ms) => !!patchSub(endpoint, (s) => (s.fireAt = Date.now() + ms));
  router.post("/snooze", sameOrigin, (req, res) =>
    mine(req, req.body?.endpoint) && setFire(req.body?.endpoint, SNOOZE_MS) ? res.json({ ok: true }) : res.status(404).json({ error: "Unknown subscription" }),
  );
  router.post("/test", sameOrigin, (req, res) => {
    const endpoint = req.body?.endpoint;
    if (!mine(req, endpoint)) return res.status(404).json({ error: "Unknown subscription" });
    background(
      sleep(5000).then(async () => {
        const sub = load().find((s) => s.subscription.endpoint === endpoint);
        if (!sub) return;
        const r = await ring(sub);
        console.log("[push] test call", r.status);
      }),
    );
    res.json({ ok: true, inSeconds: 5 });
  });
  return router;
}

let timer = null;
let beat = null;
let beating = false;
export function startScheduler() {
  if (timer) return;
  timer = setInterval(() => tick().catch((e) => console.warn("[push] tick failed", e.message)), 30000);
  timer.unref?.();
  beat = setInterval(() => {
    if (beating) return; // a slow round never overlaps the next one
    beating = true;
    heartbeatTick()
      .catch((e) => console.warn("[push] heartbeat failed", e.message))
      .finally(() => (beating = false));
  }, heartbeatSeconds() * 1000);
  beat.unref?.();
}
