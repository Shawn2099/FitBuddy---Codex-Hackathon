import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import express from "express";

vi.mock("../server/webpush.js", () => ({
  sendNotification: vi.fn(async () => ({ statusCode: 201 })),
  setVapidDetails: vi.fn(),
  generateVAPIDKeys: () => ({ publicKey: "p", privateKey: "k" }),
}));

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fb-push-owner-"));
process.env.PUSH_SUBS_FILE = path.join(dir, "push.json");
const push = await import("../server/push.js");
const read = () => JSON.parse(fs.readFileSync(process.env.PUSH_SUBS_FILE, "utf8"));

let server;
let base;
beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => ((req.userId = req.headers["x-test-user"]), next()));
  app.use("/api/push", push.createPushRouter());
  await new Promise((r) => (server = app.listen(0, "127.0.0.1", r)));
  base = `http://127.0.0.1:${server.address().port}/api/push`;
});
afterAll(() => server.close());
beforeEach(() => fs.writeFileSync(process.env.PUSH_SUBS_FILE, "[]"));

const ep = (n) => `https://fcm.googleapis.com/fcm/send/${n}`;
const sub = (n) => ({ endpoint: ep(n), keys: { p256dh: "BAA", auth: "xyz" } });
const post = (route, user, body) =>
  fetch(`${base}/${route}`, { method: "POST", headers: { "Content-Type": "application/json", "x-test-user": user }, body: JSON.stringify(body) });

describe("push endpoint allow-list", () => {
  it("accepts real push services only", () => {
    for (const ok of [ep(1), "https://updates.push.services.mozilla.com/wpush/v2/x", "https://web.push.apple.com/abc", "https://api.push.apple.com/x", "https://wns2-par02p.notify.windows.com/w/?token=x"]) {
      expect(push.isPushEndpoint(ok), ok).toBe(true);
    }
    for (const bad of [
      "http://fcm.googleapis.com/x",
      "https://fcm.googleapis.com:8443/x",
      "https://user:pw@fcm.googleapis.com/x",
      "https://evil.example/x",
      "https://fcm.googleapis.com.evil.example/x",
      "https://notify.windows.com/x",
      "https://127.0.0.1/x",
      "not a url",
    ]) {
      expect(push.isPushEndpoint(bad), bad).toBe(false);
    }
  });
  it("refuses a subscription to another host", async () => {
    const r = await post("subscribe", "u1", { subscription: { endpoint: "https://evil.example/hook", keys: { p256dh: "a", auth: "b" } }, tz: "UTC" });
    expect(r.status).toBe(400);
    expect(read()).toEqual([]);
  });
});

describe("push ownership", () => {
  it("only the owner can change or remove a subscription", async () => {
    expect((await post("subscribe", "u1", { subscription: sub(1), tz: "UTC", sticky: true })).status).toBe(200);
    expect(read()[0].owner).toBe("u1");
    expect((await post("subscribe", "u2", { subscription: sub(1), tz: "UTC" })).status).toBe(409);
    for (const route of ["state", "ack", "snooze", "test"]) {
      expect((await post(route, "u2", { endpoint: ep(1), state: {}, kind: "water" })).status, route).toBe(404);
    }
    await post("unsubscribe", "u2", { endpoint: ep(1) });
    expect(read()).toHaveLength(1);
    expect((await post("state", "u1", { endpoint: ep(1), state: {} })).status).toBe(200);
    await post("unsubscribe", "u1", { endpoint: ep(1) });
    expect(read()).toHaveLength(0);
  });
  it("lets the first user claim a subscription saved before owners existed", async () => {
    fs.writeFileSync(process.env.PUSH_SUBS_FILE, JSON.stringify([{ subscription: sub(9), time: null, tz: "UTC" }]));
    expect((await post("state", "u1", { endpoint: ep(9), state: {} })).status).toBe(404);
    expect((await post("subscribe", "u1", { subscription: sub(9), tz: "UTC" })).status).toBe(200);
    expect(read()[0].owner).toBe("u1");
  });
  it("keeps at most 5 subscriptions per user, dropping the oldest", async () => {
    for (let i = 1; i <= 7; i++) await post("subscribe", "u1", { subscription: sub(i), tz: "UTC" });
    await post("subscribe", "u2", { subscription: sub(100), tz: "UTC" });
    const subs = read();
    expect(subs.filter((s) => s.owner === "u1").map((s) => s.subscription.endpoint)).toEqual([3, 4, 5, 6, 7].map(ep));
    expect(subs.filter((s) => s.owner === "u2")).toHaveLength(1);
  });
});
