import { describe, expect, it } from "vitest";
import { createLimiter, gatePage, isExempt, isTunnelled, safeEqual, safeNext, sign, verifyCookie } from "../server/gate.js";

describe("gate", () => {
  it("detects tunnelled requests", () => {
    expect(isTunnelled({ "cf-ray": "x" })).toBe(true);
    expect(isTunnelled({ "cf-connecting-ip": "1.1.1.1" })).toBe(true);
    expect(isTunnelled({ host: "localhost" })).toBe(false);
  });
  it("exempts the right paths", () => {
    for (const p of ["/mcp", "/mcp/abc", "/api/health", "/p/abc", "/api/partner/x", "/__gate"]) expect(isExempt(p)).toBe(true);
    for (const p of ["/", "/sw.js", "/api/ai/verdict", "/mcpx", "/pp/1"]) expect(isExempt(p)).toBe(false);
  });
  it("signs and verifies the cookie", () => {
    const c = `a=1; fb_gate=${sign("s")}`;
    expect(verifyCookie(c, "s")).toBe(true);
    expect(verifyCookie(c, "other")).toBe(false);
    expect(verifyCookie("fb_gate=abc", "s")).toBe(false);
    expect(verifyCookie(undefined, "s")).toBe(false);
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
  it("only allows local redirects and escapes html", () => {
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("https://evil.com")).toBe("/");
    expect(safeNext("/today?a=1")).toBe("/today?a=1");
    expect(gatePage({ next: '/"><script>' })).not.toContain("<script>");
  });
});
