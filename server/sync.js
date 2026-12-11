// Bridge between the browser app (localStorage) and ChatGPT (MCP tools on this server).
// The browser pushes a compact snapshot; ChatGPT-side actions go into a pending queue the browser drains.
// Single user, one JSON file, atomic writes. See src/sync.js for the browser half.
import path from "node:path";
import crypto from "node:crypto";
import express from "express";
import { LOG_ITEMS, dayKey, levelFor } from "../src/state/progress.js";
import { parseDue } from "../src/state/promises.js";
import { readJson, writeText } from "./store.js";
import { userFile } from "./user.js";

export const LOG_IDS = Object.keys(LOG_ITEMS);
export const WATER_GOAL = 8;
const MAX_PENDING = 200;
const MAX_COUNT = 20;

const num = (v, max = 1e6) => (Number.isFinite(Number(v)) ? Math.max(0, Math.min(max, Math.round(Number(v)))) : 0);
const str = (v, n) => String(v ?? "").slice(0, n);

/** Keep only the fields we expect, with sane sizes. */
export function sanitizeSnapshot(raw) {
  const s = raw && typeof raw === "object" ? raw : {};
  const today = s.today && typeof s.today === "object" ? s.today : {};
  const counts = Object.fromEntries(LOG_IDS.map((id) => [id, num(today[id], 999)]));
  return {
    name: str(s.name, 40),
    streak: num(s.streak, 9999),
    xp: num(s.xp, 1e7),
    level: num(s.level, 9999) || levelFor(num(s.xp, 1e7)),
    day: /^\d{4}-\d{2}-\d{2}$/.test(s.day) ? s.day : dayKey(),
    lastActiveDay: /^\d{4}-\d{2}-\d{2}$/.test(s.lastActiveDay) ? s.lastActiveDay : null,
    today: { ...counts, workouts: num(today.workouts, 999), reps: num(today.reps, 99999) },
    week: (Array.isArray(s.week) ? s.week : []).slice(-7).map((d) => ({ day: str(d?.day, 10), xp: num(d?.xp), reps: num(d?.reps) })),
    promises: (Array.isArray(s.promises) ? s.promises : [])
      .filter((p) => p && typeof p.text === "string")
      .slice(-30)
      .map((p) => ({ id: str(p.id, 40), text: str(p.text, 140), due: str(p.due, 40), madeAt: str(p.madeAt, 40), status: ["open", "kept", "broken"].includes(p.status) ? p.status : "open" })),
    updatedAt: num(s.updatedAt, 9e15) || Date.now(),
  };
}

export function createSyncStore(file) {
  // Read on every call: on Cloudflare several isolates share one D1 copy, so a long-lived in-memory copy goes stale.
  let data = { snapshot: null, pending: [] };
  const load = () => {
    const parsed = readJson(file, null);
    data = { snapshot: parsed?.snapshot ?? null, pending: Array.isArray(parsed?.pending) ? parsed.pending : [] };
    return data;
  };
  function save() {
    writeText(file, JSON.stringify(data));
  }
  const newId = () => crypto.randomBytes(6).toString("hex");

  return {
    /** Replace the snapshot; entries the browser says it applied are dropped from the queue. */
    setSnapshot(raw, applied = []) {
      load();
      data.snapshot = sanitizeSnapshot(raw);
      if (Array.isArray(applied) && applied.length) data.pending = data.pending.filter((e) => !applied.includes(e.id));
      save();
    },
    pending: () => load().pending,
    ack(ids) {
      load();
      const before = data.pending.length;
      data.pending = data.pending.filter((e) => !ids.includes(e.id));
      if (data.pending.length !== before) save();
    },
    queueLog(item, count = 1, now = Date.now()) {
      load();
      if (!Object.hasOwn(LOG_ITEMS, item)) throw new Error(`Unknown item "${item}". Use one of: ${LOG_IDS.join(", ")}`);
      const n = Math.max(1, Math.min(MAX_COUNT, Math.round(Number(count) || 1)));
      data.pending = [...data.pending, { id: newId(), type: "log", item, count: n, at: now }].slice(-MAX_PENDING);
      save();
      return n;
    },
    queuePromise({ text, due }, now = Date.now()) {
      load();
      const clean = str(text, 140).trim();
      if (!clean) throw new Error("A promise needs some text");
      const dueMs = parseDue(due, now) ?? now + 4 * 3600 * 1000;
      const p = {
        id: `p${now.toString(36)}${crypto.randomBytes(2).toString("hex")}`,
        text: clean,
        due: new Date(dueMs).toISOString(),
        madeAt: new Date(now).toISOString(),
        status: "open",
      };
      data.pending = [...data.pending, { id: newId(), type: "promise", promise: p, at: now }].slice(-MAX_PENDING);
      save();
      return p;
    },
    /** What ChatGPT sees: the last snapshot with not-yet-applied logs and promises layered on top. */
    view(now = Date.now()) {
      load();
      const snap = data.snapshot;
      const key = dayKey(new Date(now));
      const stale = !snap || snap.day !== key;
      const today = stale ? { ...Object.fromEntries(LOG_IDS.map((id) => [id, 0])), workouts: 0, reps: 0 } : { ...snap.today };
      let { streak = 0, xp = 0, lastActiveDay = null } = snap ?? {};
      const promises = (snap?.promises ?? []).filter((p) => p.status === "open");
      let pendingLogs = 0;
      for (const e of data.pending) {
        if (e.type === "log") {
          today[e.item] = (today[e.item] ?? 0) + e.count;
          xp += LOG_ITEMS[e.item].xp * e.count;
          pendingLogs += e.count;
          if (lastActiveDay !== key) {
            const yesterday = dayKey(new Date(now - 86400000));
            streak = lastActiveDay === yesterday ? streak + 1 : 1;
            lastActiveDay = key;
          }
        } else if (e.type === "promise" && !promises.some((p) => p.id === e.promise.id)) promises.push(e.promise);
      }
      return {
        name: snap?.name ?? "",
        streak,
        xp,
        level: levelFor(xp),
        today,
        waterGoal: WATER_GOAL,
        week: snap?.week ?? [],
        openPromises: promises.slice(-5),
        pendingLogs,
        synced: Boolean(snap),
        updatedAt: snap?.updatedAt ?? null,
      };
    },
  };
}

export const dataFile = (name) => path.resolve(process.env.FITBUDDY_DATA_DIR ?? "data", name);
/** One user's sync store (data/users/<uid>/fitbuddy.json). */
export const syncStoreFor = (uid) => createSyncStore(userFile(uid, "fitbuddy.json"));

/** Browser-only guard: the Origin (or Sec-Fetch-Site) must be this same host. */
export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (origin) {
    try {
      return new URL(origin).host === req.headers.host;
    } catch {
      return false;
    }
  }
  return req.headers["sec-fetch-site"] === "same-origin";
}

const router = express.Router();
router.use((req, res, next) => {
  if (!sameOrigin(req)) return res.status(403).json({ error: "Unexpected request origin" });
  next();
});
router.use(express.json({ limit: "64kb" }));

router.post("/snapshot", (req, res) => {
  const applied = Array.isArray(req.body?.applied) ? req.body.applied.map(String).slice(0, 200) : [];
  syncStoreFor(req.userId).setSnapshot(req.body?.snapshot ?? req.body, applied);
  res.json({ ok: true });
});
router.get("/pending", (req, res) => {
  res.json({ pending: syncStoreFor(req.userId).pending() });
});
router.post("/ack", (req, res) => {
  syncStoreFor(req.userId).ack(Array.isArray(req.body?.ids) ? req.body.ids.map(String) : []);
  res.json({ ok: true });
});

export default router;
