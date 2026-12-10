// Buddy call by Web Push: the laptop wakes the phone at the user's call time, even with the app closed.
// VAPID keys live in data/vapid.json, subscriptions in data/push.json (both gitignored).
import fs from "node:fs";
import express from "express";
import * as webpush from "web-push";

const VAPID_FILE = "data/vapid.json";
const SUBS_FILE = "data/push.json";
const SNOOZE_MS = 15 * 60 * 1000;
const GRACE_MIN = 180; // do not ring more than 3 hours late (e.g. the laptop was off)

const readJson = (file, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
};
const writeJson = (file, value) => {
  fs.mkdirSync("data", { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2), { mode: 0o600 });
};

export function loadVapid() {
  let keys = readJson(VAPID_FILE, null);
  if (!keys?.publicKey || !keys?.privateKey) {
    keys = webpush.generateVAPIDKeys();
    writeJson(VAPID_FILE, keys);
  }
  return keys;
}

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

const load = () => readJson(SUBS_FILE, []);
const save = (subs) => writeJson(SUBS_FILE, subs);

async function ring(sub, subs) {
  try {
    const r = await webpush.sendNotification(sub.subscription, JSON.stringify(CALL_PAYLOAD), { TTL: 600, urgency: "high" });
    return { ok: true, status: r.statusCode };
  } catch (err) {
    if (err.statusCode === 404 || err.statusCode === 410) {
      const i = subs.indexOf(sub);
      if (i >= 0) subs.splice(i, 1);
    }
    return { ok: false, status: err.statusCode ?? 0 };
  }
}

export async function tick(now = Date.now()) {
  const subs = load();
  let changed = false;
  for (const sub of [...subs]) {
    if (!isDue(sub, now)) continue;
    if (sub.fireAt) delete sub.fireAt;
    else sub.lastFired = localParts(now, sub.tz).date;
    changed = true;
    await ring(sub, subs);
  }
  if (changed) save(subs);
}

const sameOrigin = (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host) return res.status(403).json({ error: "Unexpected request origin" });
  next();
};

const validSub = (s) => typeof s?.endpoint === "string" && s.endpoint.startsWith("https://") && s.keys?.p256dh && s.keys?.auth;

export function createPushRouter() {
  const keys = loadVapid();
  webpush.setVapidDetails("mailto:fitbuddy@localhost.invalid", keys.publicKey, keys.privateKey);
  const router = express.Router();

  router.get("/key", (_req, res) => res.json({ key: keys.publicKey }));

  router.post("/subscribe", sameOrigin, (req, res) => {
    const { subscription, time, tz } = req.body ?? {};
    if (!validSub(subscription)) return res.status(400).json({ error: "Bad subscription" });
    const at = parseTime(time ?? "19:00");
    if (at === null) return res.status(400).json({ error: "Time must be HH:MM" });
    const zone = typeof tz === "string" && tz.length < 60 ? tz : "UTC";
    const subs = load().filter((s) => s.subscription.endpoint !== subscription.endpoint);
    const t = time ?? "19:00";
    const now = localParts(Date.now(), zone);
    // Already past today's time when subscribing: the first call is tomorrow.
    subs.push({ subscription, time: t, tz: zone, lastFired: now.minutes >= at ? now.date : null });
    save(subs);
    res.json({ ok: true });
  });

  router.post("/unsubscribe", sameOrigin, (req, res) => {
    const endpoint = req.body?.endpoint;
    save(load().filter((s) => s.subscription.endpoint !== endpoint));
    res.json({ ok: true });
  });

  const setFire = (endpoint, ms) => {
    const subs = load();
    const sub = subs.find((s) => s.subscription.endpoint === endpoint);
    if (!sub) return false;
    sub.fireAt = Date.now() + ms;
    save(subs);
    return true;
  };
  router.post("/snooze", sameOrigin, (req, res) =>
    setFire(req.body?.endpoint, SNOOZE_MS) ? res.json({ ok: true }) : res.status(404).json({ error: "Unknown subscription" }),
  );
  router.post("/test", sameOrigin, (req, res) => {
    const endpoint = req.body?.endpoint;
    if (!load().some((s) => s.subscription.endpoint === endpoint)) return res.status(404).json({ error: "Unknown subscription" });
    setTimeout(async () => {
      const subs = load();
      const sub = subs.find((s) => s.subscription.endpoint === endpoint);
      if (!sub) return;
      const r = await ring(sub, subs);
      console.log("[push] test call", r.status);
      save(subs);
    }, 5000).unref?.();
    res.json({ ok: true, inSeconds: 5 });
  });
  return router;
}

let timer = null;
export function startScheduler() {
  if (timer) return;
  timer = setInterval(() => tick().catch((e) => console.warn("[push] tick failed", e.message)), 30000);
  timer.unref?.();
}
