import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import express from "express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHealthRouter } from "../server/health.js";

const env = { GOOGLE_CLIENT_ID: "cid", GOOGLE_CLIENT_SECRET: "sec", PUBLIC_URL: "https://fb.example.com/" };
let dir, file, server, base, calls;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const realFetch = globalThis.fetch;

async function start(e = env) {
  const app = express();
  app.use("/api/health-data", createHealthRouter({ file, env: e }));
  await new Promise((r) => (server = app.listen(0, "127.0.0.1", r)));
  base = `http://127.0.0.1:${server.address().port}/api/health-data`;
}
const get = (p, init) => realFetch(base + p, { redirect: "manual", ...init });

function stubGoogle() {
  calls = [];
  globalThis.fetch = vi.fn(async (url, init = {}) => {
    const u = String(url);
    if (u.startsWith(base.slice(0, 22))) return realFetch(url, init);
    calls.push({ u, init });
    if (u === "https://oauth2.googleapis.com/token") {
      const b = new URLSearchParams(String(init.body));
      return b.get("grant_type") === "refresh_token"
        ? json({ access_token: "at2", expires_in: 3600 })
        : json({ access_token: "at1", refresh_token: "rt1", expires_in: 3600, scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly https://www.googleapis.com/auth/googlehealth.sleep.readonly https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly" });
    }
    if (u === "https://oauth2.googleapis.com/revoke") return json({});
    if (u.endsWith("/identity")) return json({ name: "users/me/identity", healthUserId: "1" });
    if (u.includes("/steps/dataPoints:dailyRollUp")) return json({ rollupDataPoints: [{ civilStartTime: { date: { year: 2026, month: 12, day: 11 } }, steps: { countSum: "2140" } }] });
    if (u.includes("/sleep/dataPoints")) return json({ dataPoints: [{ sleep: { interval: { civilEndTime: { date: { year: 2026, month: 12, day: 11 } } }, summary: { minutesAsleep: "366" } } }] });
    if (u.includes("/daily-resting-heart-rate/")) return json({ dataPoints: [{ dailyRestingHeartRate: { date: { year: 2026, month: 12, day: 11 }, beatsPerMinute: "62" } }] });
    return json({ rollupDataPoints: [] });
  });
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "gh-"));
  file = path.join(dir, "google-health.json");
});
afterEach(async () => {
  globalThis.fetch = realFetch;
  await new Promise((r) => server.close(r));
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("health-data routes", () => {
  it("reports not configured without env keys", async () => {
    await start({});
    expect(await (await get("/status")).json()).toMatchObject({ configured: false, connected: false });
    expect((await get("/connect")).status).toBe(503);
    expect(await (await get("/today")).json()).toMatchObject({ configured: false, connected: false });
  });

  it("full flow: connect -> callback -> today -> disconnect", async () => {
    await start();
    stubGoogle();
    expect(await (await get("/status")).json()).toMatchObject({ configured: true, connected: false, redirectUri: "https://fb.example.com/api/health-data/callback" });

    const c = await get("/connect");
    expect(c.status).toBe(302);
    const loc = new URL(c.headers.get("location"));
    expect(loc.origin + loc.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(loc.searchParams.get("access_type")).toBe("offline");
    expect(loc.searchParams.get("code_challenge_method")).toBe("S256");
    expect(loc.searchParams.get("redirect_uri")).toBe("https://fb.example.com/api/health-data/callback");
    expect(loc.searchParams.get("scope").split(" ")).toHaveLength(3);
    const state = loc.searchParams.get("state");
    const cookie = c.headers.get("set-cookie").split(";")[0];

    // wrong state / missing cookie is rejected
    expect((await get(`/callback?code=x&state=${state}`)).status).toBe(400);
    const c2 = await get("/connect");
    const st2 = new URL(c2.headers.get("location")).searchParams.get("state");
    const ok = await get(`/callback?code=abc&state=${st2}`, { headers: { cookie: c2.headers.get("set-cookie").split(";")[0] } });
    expect(ok.status).toBe(302);
    expect(ok.headers.get("location")).toBe("/#/settings");
    const tokenCall = calls.find((x) => x.u.endsWith("/token"));
    const form = new URLSearchParams(String(tokenCall.init.body));
    expect(form.get("code")).toBe("abc");
    expect(form.get("code_verifier")).toBeTruthy();
    expect(form.get("client_secret")).toBe("sec");
    expect(JSON.parse(fs.readFileSync(file, "utf8")).refresh_token).toBe("rt1");
    expect(cookie).toContain("fb_health_state");

    expect(await (await get("/status")).json()).toMatchObject({ connected: true, scopes: { steps: true, sleep: true, heart: true } });
    const today = await (await get("/today?date=2026-12-11")).json();
    expect(today.today).toMatchObject({ date: "2026-12-11", steps: 2140, sleepHours: 6.1, restingHr: 62 });
    expect(today.days).toHaveLength(7);
    expect(JSON.stringify(today)).not.toContain("at1");
    const rollup = calls.find((x) => x.u.includes("/steps/dataPoints:dailyRollUp"));
    expect(rollup.init.headers.Authorization).toBe("Bearer at1");
    expect(JSON.parse(rollup.init.body).range.start.date).toEqual({ year: 2026, month: 12, day: 5 });

    const d = await get("/disconnect", { method: "POST" });
    expect(await d.json()).toMatchObject({ ok: true });
    expect(fs.existsSync(file)).toBe(false);
    expect(calls.some((x) => x.u.endsWith("/revoke"))).toBe(true);
    expect(await (await get("/today")).json()).toMatchObject({ configured: true, connected: false });
  });

  it("refreshes an expired access token", async () => {
    await start();
    stubGoogle();
    fs.writeFileSync(file, JSON.stringify({ access_token: "old", refresh_token: "rt1", expires_at: 1, scope: "https://www.googleapis.com/auth/googlehealth.sleep.readonly" }));
    const r = await get("/today?date=2026-12-11");
    expect(r.status).toBe(200);
    expect(JSON.parse(fs.readFileSync(file, "utf8")).access_token).toBe("at2");
    expect(calls.filter((x) => x.u.includes("/steps/"))).toHaveLength(0); // steps scope was not granted
    expect(calls.some((x) => x.u.includes("/sleep/dataPoints") && x.init.headers.Authorization === "Bearer at2")).toBe(true);
  });

  it("cross-origin disconnect is refused", async () => {
    await start();
    const r = await get("/disconnect", { method: "POST", headers: { origin: "https://evil.example" } });
    expect(r.status).toBe(403);
  });
});
