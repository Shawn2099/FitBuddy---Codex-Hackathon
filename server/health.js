// Optional "Connect Google Health": read-only steps, sleep, heart rate and active minutes for accountability.
// Mounted at /api/health-data/* (NOT /api/health, which is the health-check route). Tokens stay on the server
// in data/google-health.json (gitignored) and are never sent to the browser.
//
// Docs used (Google Health API, successor of the Fitbit Web API; base https://health.googleapis.com/v4):
//   Overview/setup   https://developers.google.com/health  and  https://developers.google.com/health/setup
//   Scopes           https://developers.google.com/health/scopes
//   Data types       https://developers.google.com/health/data-types
//   Endpoints        https://developers.google.com/health/endpoints
//   dataPoints ref   https://developers.google.com/health/reference/rest/v4/users.dataTypes.dataPoints
//
// OAuth 2.0 (Google, authorization-code + PKCE S256, offline access, state):
//   auth   GET  https://accounts.google.com/o/oauth2/v2/auth  (access_type=offline, prompt=consent, code_challenge_method=S256)
//   token  POST https://oauth2.googleapis.com/token           (grant_type=authorization_code | refresh_token)
//   revoke POST https://oauth2.googleapis.com/revoke
// Scopes (read-only):
//   https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly           steps, active-minutes
//   https://www.googleapis.com/auth/googlehealth.sleep.readonly                          sleep
//   https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly heart-rate, daily-resting-heart-rate
// Requests (all with Authorization: Bearer <token>):
//   GET  /v4/users/me/identity                                         right after the code exchange (ACCOUNT_NOT_LINKED => 400)
//   POST /v4/users/me/dataTypes/{steps|active-minutes|heart-rate}/dataPoints:dailyRollUp
//        body { range: { start: {date:{year,month,day}}, end: {date:{...}} }, windowSizeDays: 1 }   (closed-open civil range)
//        -> { rollupDataPoints: [{ civilStartTime, steps.countSum | heartRate.beatsPerMinuteAvg | activeMinutes.activeMinutesRollupByActivityLevel[] }] }
//   GET  /v4/users/me/dataTypes/sleep/dataPoints?filter=sleep.interval.civil_end_time >= "YYYY-MM-DD" AND sleep.interval.civil_end_time < "YYYY-MM-DD"&pageSize=25
//        -> { dataPoints: [{ sleep: { interval.civilEndTime, summary.minutesAsleep } }] }
//   GET  /v4/users/me/dataTypes/daily-resting-heart-rate/dataPoints?filter=daily_resting_heart_rate.date >= "YYYY-MM-DD"
//        -> { dataPoints: [{ dailyRestingHeartRate: { date, beatsPerMinute } }] }
import crypto from "node:crypto";
import express from "express";
import { lastDays, localDayKey, mapHealth } from "../src/health/googleHealth.js";
import { readJson as readStored, removeText, writeJson } from "./store.js";
import { userFile } from "./user.js";

const API = "https://health.googleapis.com/v4";
const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const SCOPE_BASE = "https://www.googleapis.com/auth/googlehealth.";
export const SCOPES = {
  activity: `${SCOPE_BASE}activity_and_fitness.readonly`,
  sleep: `${SCOPE_BASE}sleep.readonly`,
  heart: `${SCOPE_BASE}health_metrics_and_measurements.readonly`,
};
const STATE_COOKIE = "fb_health_state";
const STATE_TTL = 10 * 60 * 1000;

const b64url = (buf) => Buffer.from(buf).toString("base64url");
const getFetch = () => globalThis.fetch; // looked up per call so tests can stub it

/** file: one fixed tokens file (tests, single user); default: per user, data/users/<uid>/google-health.json. */
export function createHealthRouter({ file = null, env = process.env, now = Date.now } = {}) {
  const router = express.Router();
  const cfg = () => {
    const id = (env.GOOGLE_CLIENT_ID || "").trim();
    const secret = (env.GOOGLE_CLIENT_SECRET || "").trim();
    const base = (env.PUBLIC_URL || "http://localhost:3000").trim().replace(/\/+$/, "");
    return { id, secret, redirect: `${base}/api/health-data/callback`, configured: Boolean(id && secret) };
  };
  const scopeFlags = (scope = "") => ({
    steps: scope.includes(SCOPES.activity),
    sleep: scope.includes(SCOPES.sleep),
    heart: scope.includes(SCOPES.heart),
  });

  async function tokenRequest(params) {
    const c = cfg();
    const r = await getFetch()(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: c.id, client_secret: c.secret, ...params }),
      signal: AbortSignal.timeout(15000),
    });
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(body.error || "token request failed"), { code: body.error, status: r.status });
    return body;
  }

  // Per-request view of one user's Google Health files: tokens + OAuth state (`file` fixed = single-user, e.g. tests).
  function ctxFor(f) {
    // OAuth state -> { verifier, at }. Stored, because on Cloudflare /connect and /callback may hit different isolates.
    const pendingFile = String(f).replace(/\.json$/, "") + "-oauth.json";
    const pending = {
      all: () => readStored(pendingFile, {}) ?? {},
      get(k) {
        return this.all()[k];
      },
      set(k, v) {
        writeJson(pendingFile, { ...this.all(), [k]: v }, { mode: 0o600 });
      },
      delete(k) {
        const all = this.all();
        if (!(k in all)) return;
        delete all[k];
        writeJson(pendingFile, all, { mode: 0o600 });
      },
      *[Symbol.iterator]() {
        yield* Object.entries(this.all());
      },
    };
    const load = () => readStored(f, null);
    const save = (tokens) => writeJson(f, tokens, { mode: 0o600 });
    const wipe = () => removeText(f);
    async function accessToken() {
      const t = load();
      if (!t?.refresh_token && !t?.access_token) return null;
      if (t.access_token && t.expires_at > now() + 60000) return t;
      if (!t.refresh_token) return null;
      try {
        const b = await tokenRequest({ grant_type: "refresh_token", refresh_token: t.refresh_token });
        const next = { ...t, access_token: b.access_token, expires_at: now() + (b.expires_in ?? 3600) * 1000, scope: b.scope || t.scope };
        save(next);
        return next;
      } catch (err) {
        if (err.code === "invalid_grant") wipe(); // revoked or expired on Google's side: start over
        return null;
      }
    }
    return { pending, load, save, wipe, accessToken };
  }
  router.use((req, _res, next) => {
    req.health = ctxFor(file ?? userFile(req.userId, "google-health.json"));
    next();
  });

  const api = (t, url, init = {}) =>
    getFetch()(url, {
      ...init,
      headers: { Authorization: `Bearer ${t.access_token}`, Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}) },
      signal: AbortSignal.timeout(15000),
    });
  const civil = (key) => {
    const [year, month, day] = key.split("-").map(Number);
    return { date: { year, month, day } };
  };
  const dayAfter = (key) => {
    const [y, m, d] = key.split("-").map(Number);
    return localDayKey(new Date(y, m - 1, d + 1));
  };

  async function readJson(t, url, init) {
    const r = await api(t, url, init);
    if (!r.ok) throw new Error(`google health ${r.status}`);
    return r.json();
  }

  router.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  router.get("/status", (req, res) => {
    const c = cfg();
    if (!c.configured) return res.json({ configured: false, connected: false, redirectUri: c.redirect });
    const t = req.health.load();
    res.json({ configured: true, connected: Boolean(t?.refresh_token || t?.access_token), scopes: scopeFlags(t?.scope), redirectUri: c.redirect });
  });

  router.get("/connect", (req, res) => {
    const c = cfg();
    if (!c.configured) return res.status(503).type("text").send("Google Health is not set up: add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env");
    for (const [k, v] of req.health.pending) if (now() - v.at > STATE_TTL) req.health.pending.delete(k);
    const state = b64url(crypto.randomBytes(24));
    const verifier = b64url(crypto.randomBytes(48));
    req.health.pending.set(state, { verifier, at: now() });
    const url = new URL(AUTH_URL);
    url.search = new URLSearchParams({
      client_id: c.id,
      redirect_uri: c.redirect,
      response_type: "code",
      scope: Object.values(SCOPES).join(" "),
      access_type: "offline",
      prompt: "consent",
      state,
      code_challenge: b64url(crypto.createHash("sha256").update(verifier).digest()),
      code_challenge_method: "S256",
    }).toString();
    res.setHeader("Set-Cookie", `${STATE_COOKIE}=${state}; HttpOnly; SameSite=Lax; Max-Age=600; Path=/api/health-data${/^https:/.test(c.redirect) ? "; Secure" : ""}`);
    res.redirect(302, url.toString());
  });

  const fail = (res, msg) =>
    res
      .status(400)
      .type("html")
      .send(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:system-ui;padding:24px;max-width:420px;margin:auto"><h2>Google Health did not connect</h2><p>${msg.replace(/[<>&]/g, "")}</p><p><a href="/#/settings">Back to FitBuddy</a></p></body>`);

  router.get("/callback", async (req, res) => {
    const { code, state, error } = req.query;
    const cookie = String(req.headers.cookie || "").match(new RegExp(`(?:^|;\\s*)${STATE_COOKIE}=([\\w-]+)`))?.[1];
    const entry = typeof state === "string" ? req.health.pending.get(state) : null;
    res.setHeader("Set-Cookie", `${STATE_COOKIE}=; Max-Age=0; Path=/api/health-data`);
    if (typeof state === "string") req.health.pending.delete(state);
    if (error) return fail(res, error === "access_denied" ? "You said no, no problem. You can try again any time." : `Google said: ${error}`);
    if (!entry || now() - entry.at > STATE_TTL || cookie !== state) return fail(res, "That sign-in link expired. Tap Connect again.");
    if (typeof code !== "string" || !code) return fail(res, "Google did not send a code.");
    const c = cfg();
    if (!c.configured) return fail(res, "Google Health is not set up on this server.");
    try {
      const b = await tokenRequest({ grant_type: "authorization_code", code, code_verifier: entry.verifier, redirect_uri: c.redirect });
      const tokens = { access_token: b.access_token, refresh_token: b.refresh_token ?? req.health.load()?.refresh_token, expires_at: now() + (b.expires_in ?? 3600) * 1000, scope: b.scope || "", connectedAt: now() };
      const idr = await api(tokens, `${API}/users/me/identity`);
      if (!idr.ok) {
        const body = await idr.json().catch(() => ({}));
        const notLinked = JSON.stringify(body).includes("ACCOUNT_NOT_LINKED");
        return fail(res, notLinked ? "This Google account is not linked to Google Health yet. Open the Fitbit or Google Health app once, then retry." : "Could not read your Google Health profile.");
      }
      const flags = scopeFlags(tokens.scope);
      if (!flags.steps && !flags.sleep && !flags.heart) return fail(res, "No permissions were granted. Tick the boxes on the Google screen and retry.");
      req.health.save(tokens);
      res.redirect(302, "/#/settings");
    } catch {
      fail(res, "Could not finish the Google sign-in. Try Connect again.");
    }
  });

  router.get("/today", async (req, res) => {
    // Not set up / not connected is a normal state, not an error: answer 200 so the browser console stays clean.
    if (!cfg().configured) return res.json({ configured: false, connected: false });
    const t = await req.health.accessToken();
    if (!t) return res.json({ configured: true, connected: false });
    const today = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date)) ? String(req.query.date) : localDayKey(new Date(now()));
    const days = lastDays(today, 7);
    const range = { start: civil(days[0]), end: civil(dayAfter(today)) };
    const roll = (type) => readJson(t, `${API}/users/me/dataTypes/${type}/dataPoints:dailyRollUp`, { method: "POST", body: JSON.stringify({ range, windowSizeDays: 1 }) });
    const list = (type, filter, pageSize) => readJson(t, `${API}/users/me/dataTypes/${type}/dataPoints?${new URLSearchParams({ filter, pageSize: String(pageSize) })}`);
    const flags = scopeFlags(t.scope);
    const jobs = {
      steps: flags.steps && roll("steps"),
      activeMinutes: flags.steps && roll("active-minutes"),
      heartRate: flags.heart && roll("heart-rate"),
      restingHr: flags.heart && list("daily-resting-heart-rate", `daily_resting_heart_rate.date >= "${days[0]}"`, 14),
      sleep: flags.sleep && list("sleep", `sleep.interval.civil_end_time >= "${days[0]}" AND sleep.interval.civil_end_time < "${dayAfter(today)}"`, 25),
    };
    const keys = Object.keys(jobs);
    const settled = await Promise.allSettled(keys.map((k) => jobs[k] || Promise.reject(new Error("no scope"))));
    const raw = {};
    let allDenied = true;
    settled.forEach((s, i) => {
      if (s.status === "fulfilled") {
        raw[keys[i]] = s.value;
        allDenied = false;
      } else if (jobs[keys[i]]) allDenied = false;
    });
    if (allDenied) return res.status(403).json({ configured: true, connected: true, error: "no permissions granted" });
    const mapped = mapHealth(raw, today, 7);
    res.json({ configured: true, connected: true, fetchedAt: now(), today: mapped[mapped.length - 1], days: mapped, partial: settled.some((s, i) => s.status === "rejected" && jobs[keys[i]]) });
  });

  router.post("/disconnect", async (req, res) => {
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) return res.status(403).json({ error: "Unexpected request origin" });
    const t = req.health.load();
    req.health.wipe();
    const token = t?.refresh_token || t?.access_token;
    if (token) {
      try {
        await getFetch()(REVOKE_URL, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ token }),
          signal: AbortSignal.timeout(10000),
        });
      } catch {
        /* the local tokens are already deleted */
      }
    }
    res.json({ ok: true, connected: false });
  });

  return router;
}

export default createHealthRouter;
