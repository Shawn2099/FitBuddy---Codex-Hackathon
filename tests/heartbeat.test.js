import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

vi.mock("../server/webpush.js", () => ({
  sendNotification: vi.fn(async () => ({ statusCode: 201 })),
  setVapidDetails: vi.fn(),
  generateVAPIDKeys: () => ({ publicKey: "p", privateKey: "k" }),
}));
const web = await import("../server/webpush.js");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fb-push-"));
process.env.PUSH_SUBS_FILE = path.join(dir, "push.json");
const push = await import("../server/push.js");

const sub = (n, extra = {}) => ({ subscription: { endpoint: `https://push.example/${n}`, keys: { p256dh: "a", auth: "b" } }, time: null, tz: "Asia/Kolkata", ...extra });
const write = (subs) => fs.writeFileSync(process.env.PUSH_SUBS_FILE, JSON.stringify(subs));
const read = () => JSON.parse(fs.readFileSync(process.env.PUSH_SUBS_FILE, "utf8"));
const NOON = Date.parse("2026-03-02T12:00:00+05:30");
const calm = { day: "2026-03-02", water: 3, lastWaterAt: NOON - 600000, lastMoveAt: NOON - 600000, steps: 6000, meals: 3 };

beforeEach(() => {
  push._resetBackoff();
  write([]);
});
afterEach(() => vi.useRealTimers());

describe("heartbeat interval", () => {
  it("defaults to 15 s and never goes below 10", () => {
    expect(push.heartbeatSeconds(undefined)).toBe(15);
    expect(push.heartbeatSeconds("30")).toBe(30);
    expect(push.heartbeatSeconds("3")).toBe(10);
    expect(push.heartbeatSeconds("abc")).toBe(15);
  });
});

describe("heartbeatTick", () => {
  it("sends only to sticky subscriptions, short TTL, collapsing topic", async () => {
    write([sub(1, { sticky: true, state: calm }), sub(2, { sticky: false })]);
    const send = vi.fn().mockResolvedValue({});
    await push.heartbeatTick(NOON, send);
    expect(send).toHaveBeenCalledTimes(1);
    const [s, payload, opts] = send.mock.calls[0];
    expect(s.endpoint).toBe("https://push.example/1");
    expect(JSON.parse(payload)).toEqual({ type: "buddy-heartbeat" });
    expect(opts).toMatchObject({ TTL: 30, topic: "buddy-heartbeat" });
  });

  it("sends a real nudge instead when the rules say so, and remembers it", async () => {
    write([sub(1, { sticky: true, state: { ...calm, lastMoveAt: NOON - 50 * 60000 } })]);
    const send = vi.fn().mockResolvedValue({});
    await push.heartbeatTick(NOON, send);
    expect(JSON.parse(send.mock.calls[0][1])).toMatchObject({ type: "nudge", kind: "sitting" });
    expect(send.mock.calls[0][2].urgency).toBe("high");
    expect(read()[0].mem.sitting.n).toBe(1);
    await push.heartbeatTick(NOON + 15000, send); // next beat: back to the silent heartbeat
    expect(JSON.parse(send.mock.calls[1][1]).type).toBe("buddy-heartbeat");
  });

  it("drops a subscription the push service says is gone (404/410)", async () => {
    write([sub(1, { sticky: true }), sub(2, { sticky: true })]);
    const send = vi.fn(async (s) => {
      if (s.endpoint.endsWith("/1")) throw Object.assign(new Error("gone"), { statusCode: 410 });
      return {};
    });
    await push.heartbeatTick(NOON, send);
    expect(read().map((s) => s.subscription.endpoint)).toEqual(["https://push.example/2"]);
  });

  it("backs off on 429 (Retry-After honoured, otherwise exponential) and recovers", async () => {
    write([sub(1, { sticky: true })]);
    const ep = "https://push.example/1";
    const send = vi.fn().mockRejectedValueOnce(Object.assign(new Error("slow"), { statusCode: 429, headers: { "retry-after": "60" } }));
    await push.heartbeatTick(NOON, send);
    expect(push._backoffFor(ep).until).toBe(NOON + 60000);
    await push.heartbeatTick(NOON + 15000, send); // still backing off: no request
    expect(send).toHaveBeenCalledTimes(1);
    send.mockRejectedValueOnce(Object.assign(new Error("slow"), { statusCode: 429 }));
    await push.heartbeatTick(NOON + 61000, send);
    expect(push._backoffFor(ep)).toMatchObject({ fails: 2, until: NOON + 61000 + 60000 }); // 30 s * 2^1
    send.mockResolvedValue({});
    await push.heartbeatTick(NOON + 130000, send);
    expect(push._backoffFor(ep)).toBeUndefined();
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("keeps the subscription on a 429 or a network error", async () => {
    write([sub(1, { sticky: true })]);
    await push.heartbeatTick(NOON, vi.fn().mockRejectedValue(Object.assign(new Error("x"), { statusCode: 429 })));
    expect(read()).toHaveLength(1);
  });
});

describe("scheduler timing", () => {
  it("startScheduler fires the heartbeat on the interval (fake timers)", async () => {
    vi.useFakeTimers();
    write([sub(1, { sticky: true })]);
    web.sendNotification.mockClear();
    push.startScheduler();
    await vi.advanceTimersByTimeAsync(15000 * 3 + 100);
    expect(web.sendNotification.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(web.sendNotification.mock.calls[0][2]).toMatchObject({ TTL: 30 });
  });
});
