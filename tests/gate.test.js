import { describe, expect, it } from "vitest";
import { cloudPin, createGate, createLimiter, gatePage, isExempt, isTunnelled, lockedMessage, safeEqual, safeNext, sign, verifyCookie } from "../server/gate.js";

const TOKEN = "0123456789abcdef0123456789abcdef";

describe("gate", () => {
  it("detects tunnelled requests", () => {
    expect(isTunnelled({ "cf-ray": "x" })).toBe(true);
    expect(isTunnelled({ "cf-connecting-ip": "1.1.1.1" })).toBe(true);
    expect(isTunnelled({ host: "localhost" })).toBe(false);
  });
  it("exempts the right paths", () => {
    for (const p of ["/mcp", "/mcp/abc", "/api/health", `/p/${TOKEN}`, `/api/partner/${TOKEN}/status`, `/api/partner/${TOKEN}/nudge`, "/__gate"]) expect(isExempt(p)).toBe(true);
    for (const p of ["/", "/sw.js", "/api/ai/verdict", "/mcpx", "/pp/1", "/p/abc", "/api/health/x"]) expect(isExempt(p)).toBe(false);
  });
  it("keeps the app's own partner routes behind the passcode", () => {
    for (const p of ["/api/partner/invite", "/api/partner/inbox", "/api/partner/ack", "/api/partner/x", `/api/partner/${TOKEN}/other`, `/api/partner/${TOKEN}`]) {
      expect(isExempt(p)).toBe(false);
    }
  });
  it("signs and verifies the cookie", () => {
    const c = `a=1; fb_gate=${sign("s", "123456")}`;
    expect(verifyCookie(c, "s", "123456")).toBe(true);
    expect(verifyCookie(c, "other", "123456")).toBe(false);
    expect(verifyCookie("fb_gate=abc", "s")).toBe(false);
    expect(verifyCookie(undefined, "s")).toBe(false);
  });
  it("signs everyone out when the passcode changes", () => {
    const c = `fb_gate=${sign("s", "123456")}`;
    expect(verifyCookie(c, "s", "654321")).toBe(false);
    expect(sign("s", "123456")).not.toBe(sign("s", "654321"));
  });
  it("needs a 6-8 digit passcode on Cloudflare", () => {
    expect(cloudPin({ FITBUDDY_PIN: "12345" })).toBe(null);
    expect(cloudPin({ FITBUDDY_PIN: "123456" })).toBe("123456");
    expect(cloudPin({ FITBUDDY_PIN: "123456789" })).toBe(null);
    expect(cloudPin({})).toBe(null);
    expect(lockedMessage({ FITBUDDY_PIN: "1234" })).toMatch(/6-8 digits/);
    expect(lockedMessage({})).toMatch(/set the FITBUDDY_PIN/);
  });
  it("a gate without a passcode refuses everything with 503", () => {
    const gate = createGate({ pin: null, secret: "s", locked: "locked: use 6-8 digits" });
    let status;
    let body;
    const res = { status: (c) => ((status = c), res), type: () => res, send: (b) => (body = b) };
    gate({}, res, () => {
      throw new Error("must not pass");
    });
    expect(status).toBe(503);
    expect(body).toMatch(/6-8 digits/);
  });
  it("compares safely", () => {
    expect(safeEqual("123456", "123456")).toBe(true);
    expect(safeEqual("123456", "12345")).toBe(false);
  });
  it("rate limits 5 fails per window", () => {
    let t = 0;
    const l = createLimiter(5, 1000, () => t);
    for (let i = 0; i < 5; i++) { expect(l.blocked("a")).toBe(false); l.fail("a"); }
    expect(l.blocked("a")).toBe(true);
    expect(l.blocked("b")).toBe(false);
    t = 1001;
    expect(l.blocked("a")).toBe(false);
  });
  it("caps wrong tries from all IPs together", () => {
    let t = 0;
    const l = createLimiter(5, 1000, () => t, null, 30);
    for (let i = 0; i < 30; i++) {
      expect(l.blocked(`ip${i}`)).toBe(false);
      l.fail(`ip${i}`);
    }
    expect(l.blocked("fresh-ip")).toBe(true);
    l.reset("ip0"); // a right passcode clears that IP, not the global count
    expect(l.blocked("ip0")).toBe(true);
    t = 1001;
    expect(l.blocked("fresh-ip")).toBe(false);
  });
  it("keeps tries in the store when given a file (shared by all isolates)", async () => {
    const { useMemoryStore, readJson } = await import("../server/store.js");
    useMemoryStore(true);
    try {
      let t = 0;
      createLimiter(5, 1000, () => t, "data/gate-tries.json").fail("1.2.3.4");
      const again = createLimiter(5, 1000, () => t, "data/gate-tries.json");
      for (let i = 0; i < 4; i++) again.fail("1.2.3.4");
      expect(again.blocked("1.2.3.4")).toBe(true);
      expect(readJson("data/gate-tries.json")["*"]).toHaveLength(5);
    } finally {
      useMemoryStore(false);
    }
  });
  it("only allows local redirects and escapes html", () => {
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("https://evil.com")).toBe("/");
    expect(safeNext("/today?a=1")).toBe("/today?a=1");
    expect(gatePage({ next: '/"><script>' })).not.toContain("<script>");
  });
  it("shows the passcode hint only when given one", () => {
    expect(gatePage({ hint: "381369" })).toContain("Hint: the passcode is");
    expect(gatePage({ hint: "381369" })).toContain("381369");
    expect(gatePage({})).not.toContain("Hint:");
  });
});
