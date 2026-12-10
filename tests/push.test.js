import { describe, expect, it } from "vitest";
import { isDue, localParts, parseTime } from "../server/push.js";

const utc = (iso) => Date.parse(iso);
describe("buddy call schedule", () => {
  it("parses HH:MM", () => {
    expect(parseTime("19:00")).toBe(1140);
    expect(parseTime("7:00")).toBeNull();
    expect(parseTime("25:00")).toBeNull();
  });
  it("converts to the subscription time zone", () => {
    expect(localParts(utc("2026-01-01T13:30:00Z"), "Asia/Kolkata")).toEqual({ date: "2026-01-01", minutes: 19 * 60 });
  });
  it("rings once after the call time, not before, not twice", () => {
    const sub = { time: "19:00", tz: "Asia/Kolkata", lastFired: null };
    expect(isDue(sub, utc("2026-01-01T13:29:00Z"))).toBe(false);
    expect(isDue(sub, utc("2026-01-01T13:31:00Z"))).toBe(true);
    expect(isDue({ ...sub, lastFired: "2026-01-01" }, utc("2026-01-01T13:31:00Z"))).toBe(false);
    expect(isDue({ ...sub, lastFired: "2026-01-01" }, utc("2026-01-02T13:31:00Z"))).toBe(true);
  });
  it("skips a call that is hours late and honours snooze", () => {
    expect(isDue({ time: "19:00", tz: "UTC", lastFired: null }, utc("2026-01-01T23:30:00Z"))).toBe(false);
    expect(isDue({ time: "19:00", tz: "UTC", lastFired: "2026-01-01", fireAt: 1000 }, 999)).toBe(false);
    expect(isDue({ time: "19:00", tz: "UTC", lastFired: "2026-01-01", fireAt: 1000 }, 1000)).toBe(true);
  });
});
