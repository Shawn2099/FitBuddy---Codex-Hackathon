// Accountability partner: a friend opens /p/<token> (no app, no login) to see the streak, today and open promises,
// and can send a nudge / cheer / short message that shows up in the app. See src/partner.js for the browser half.
// Tokens are random 128-bit values kept per user in data/users/<uid>/partners.json, indexed in data/idx/partner/<token>.
// The page only ever gets name, streak,
// today's counts and promise texts.
import crypto from "node:crypto";
import express from "express";
import { dayKey } from "../src/state/progress.js";
import { WATER_GOAL, sameOrigin } from "./sync.js";
import { dropToken, setTokenOwner, userFile, userForToken } from "./user.js";
import { readJson, writeText } from "./store.js";
import { PARTNER_PAGE } from "./pages.gen.js";
import { onWorkers } from "./runtime.js";

export const KINDS = ["nudge", "cheer", "message"];
const DEFAULT_TEXT = { nudge: "Time to move!", cheer: "Great going!" };
const MAX_INBOX = 50;
const MAX_RECENT = 20;
const RATE_PER_HOUR = 10;
const TOKEN_RE = /^[0-9a-f]{32}$/;
// eslint-disable-next-line no-control-regex
const clean = (v, n) => String(v ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

/** Validate a partner's note. Returns { ok, entry } or { ok: false, error }. */
export function validateNudge(body, now = Date.now()) {
  const kind = KINDS.includes(body?.kind) ? body.kind : null;
  if (!kind) return { ok: false, error: "kind must be nudge, cheer or message" };
  const from = clean(body?.from, 24) || "A friend";
  const text = clean(body?.text, 80) || DEFAULT_TEXT[kind] || "";
  if (!text) return { ok: false, error: "Write a short message first" };
  return { ok: true, entry: { id: crypto.randomBytes(6).toString("hex"), from, kind, text, at: now } };
}

/**
 * One user's partner invite. The hourly nudge limit is kept in the stored invite (`invite.hits`), so it holds
 * across Cloudflare isolates; `onToken(newToken, oldToken)` keeps the token -> owner index in step.
 */
export function createPartnerStore(file, { onToken = () => {} } = {}) {
  let data = { invite: null };
  const load = () => {
    const parsed = readJson(file, null);
    data = parsed?.invite && TOKEN_RE.test(parsed.invite.token) ? { invite: parsed.invite } : { invite: null };
    return data;
  };
  function save() {
    writeText(file, JSON.stringify(data));
  }
  const active = (token) => typeof token === "string" && TOKEN_RE.test(token) && load().invite?.token === token;
  return {
    token: () => load().invite?.token ?? null,
    isActive: active,
    create(now = Date.now()) {
      load();
      if (!data.invite) {
        data.invite = { token: crypto.randomBytes(16).toString("hex"), createdAt: now, openedAt: null, partnerName: "", inbox: [], recent: [], hits: [] };
        save();
        onToken(data.invite.token, null);
      }
      return data.invite.token;
    },
    revoke() {
      load();
      const old = data.invite?.token ?? null;
      data.invite = null;
      if (old) onToken(null, old);
      save();
    },
    opened(now = Date.now()) {
      load();
      if (data.invite && !data.invite.openedAt) {
        data.invite.openedAt = now;
        save();
      }
    },
    /** Returns the stored entry, or null when over the hourly limit. */
    add(entry, now = Date.now()) {
      load();
      const inv = data.invite;
      const hits = (Array.isArray(inv.hits) ? inv.hits : []).filter((t) => Number.isFinite(t) && now - t < 3600_000 && t <= now);
      if (hits.length >= RATE_PER_HOUR) return null;
      inv.hits = [...hits, now];
      inv.inbox = [...inv.inbox, entry].slice(-MAX_INBOX);
      if (entry.from !== "A friend") inv.partnerName = entry.from;
      inv.openedAt ??= now;
      save();
      return entry;
    },
    ack(ids) {
      load();
      const inv = data.invite;
      if (!inv) return;
      const done = inv.inbox.filter((e) => ids.includes(e.id));
      if (!done.length) return;
      inv.inbox = inv.inbox.filter((e) => !ids.includes(e.id));
      inv.recent = [...inv.recent, ...done].slice(-MAX_RECENT);
      save();
    },
    /** What the app sees. */
    state() {
      load();
      const inv = data.invite;
      return inv
        ? { active: true, token: inv.token, openedAt: inv.openedAt, partnerName: inv.partnerName, inbox: inv.inbox, recent: inv.recent.slice().reverse() }
        : { active: false, inbox: [], recent: [] };
    },
  };
}

const readSnapshot = (uid) => readJson(userFile(uid, "fitbuddy.json"), null)?.snapshot ?? null;

/** One user's partner store; its token is indexed so /p/<token> finds the owner. */
export function partnerStoreFor(uid) {
  return createPartnerStore(userFile(uid, "partners.json"), {
    onToken(token, old) {
      if (old) dropToken("partner", old);
      if (token) setTokenOwner("partner", token, uid);
    },
  });
}

/** The only user data a partner may see. */
export function publicStatus(snap, now = Date.now()) {
  if (!snap) return { synced: false, name: "", streak: 0, water: 0, waterGoal: WATER_GOAL, workouts: 0, reps: 0, promises: [], updatedAt: null };
  const fresh = snap.day === dayKey(new Date(now));
  const t = fresh ? snap.today : {};
  const cutoff = now - 36 * 3600_000;
  const promises = (snap.promises ?? [])
    .filter((p) => p.status === "open" || !(Date.parse(p.madeAt) < cutoff))
    .slice(-8)
    .map((p) => ({ text: p.text, due: p.due, status: p.status }));
  return {
    synced: true,
    name: snap.name,
    streak: snap.streak,
    water: t.water ?? 0,
    waterGoal: WATER_GOAL,
    workouts: t.workouts ?? 0,
    reps: t.reps ?? 0,
    promises,
    updatedAt: snap.updatedAt,
  };
}

const publicBase = (req) =>
  (process.env.PUBLIC_URL ?? "").replace(/\/+$/, "") ||
  `${req.headers["x-forwarded-proto"]?.split(",")[0] ?? (onWorkers ? "https" : req.protocol) ?? "http"}://${req.headers.host ?? "localhost:3000"}`;

const NOT_FOUND = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>FitBuddy</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6fbfa;font-family:Lexend,system-ui,sans-serif;color:#1f2a2e;text-align:center;padding:24px}h1{font-size:22px;margin:12px 0 6px}p{color:#5b6b70;margin:0}.f{font-size:64px}</style></head>
<body><div><div class="f">&#128564;</div><h1>This link has stopped sharing</h1><p>Ask your friend for a fresh FitBuddy link.</p></div></body></html>`;

/**
 * storeFor(uid) gives a user's partner store; snapshotFor(uid) their last synced day.
 * App routes use the caller's own id (req.userId); friend routes find the owner from the link token.
 */
export function createPartnerRouters(storeFor = partnerStoreFor, snapshotFor = readSnapshot) {
  const readHeaders = (res) => {
    res.set({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" });
  };
  // The owner's store when the token is that owner's live link, else null.
  const byToken = (token) => {
    const uid = userForToken("partner", token);
    if (!uid) return null;
    const store = storeFor(uid);
    return store.isActive(token) ? { uid, store } : null;
  };

  // /p/<token>: the public page.
  const page = express.Router();
  page.get("/:token", (req, res) => {
    readHeaders(res);
    const hit = byToken(req.params.token);
    if (!hit) return res.status(404).type("html").send(NOT_FOUND);
    hit.store.opened();
    res.type("html").send(PARTNER_PAGE);
  });

  const api = express.Router();
  api.use(express.json({ limit: "8kb" }));
  const appOnly = (req, res, next) => (sameOrigin(req) ? next() : res.status(403).json({ error: "Unexpected request origin" }));

  // From the app (same origin only), for the caller's own link.
  api.post("/invite", appOnly, (req, res) => {
    res.json({ url: `${publicBase(req)}/p/${storeFor(req.userId).create()}` });
  });
  api.delete("/invite", appOnly, (req, res) => {
    storeFor(req.userId).revoke();
    res.json({ ok: true });
  });
  api.get("/inbox", appOnly, (req, res) => {
    readHeaders(res);
    const s = storeFor(req.userId).state();
    res.json({ ...s, token: undefined, url: s.active ? `${publicBase(req)}/p/${s.token}` : null });
  });
  api.post("/ack", appOnly, (req, res) => {
    storeFor(req.userId).ack(Array.isArray(req.body?.ids) ? req.body.ids.map(String).slice(0, 100) : []);
    res.json({ ok: true });
  });

  // From the friend's browser: token is the credential.
  api.get("/:token/status", (req, res) => {
    readHeaders(res);
    const hit = byToken(req.params.token);
    if (!hit) return res.status(404).json({ error: "Link not found" });
    hit.store.opened();
    res.json(publicStatus(snapshotFor(hit.uid)));
  });
  api.post("/:token/nudge", (req, res) => {
    readHeaders(res);
    const hit = byToken(req.params.token);
    if (!hit) return res.status(404).json({ error: "Link not found" });
    const v = validateNudge(req.body);
    if (!v.ok) return res.status(400).json({ error: v.error });
    if (!hit.store.add(v.entry)) return res.status(429).json({ error: "That's plenty for now. Try again in a bit." });
    res.json({ ok: true });
  });

  return { page, api };
}

export const { page: partnerPage, api: partnerApi } = createPartnerRouters();
