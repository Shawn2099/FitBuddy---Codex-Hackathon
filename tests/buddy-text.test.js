import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { queueSummary } from "../src/notify-text.js";

const ctx = { self: {} };
vm.runInNewContext(readFileSync(new URL("../public/buddy-text.js", import.meta.url), "utf8"), ctx);
const { buddyText, bump, dayKey } = ctx.self.buddyText;
const now = new Date(2026, 5, 3, 10);

describe("buddy notification text", () => {
  it("shows today's counts", () => {
    const snap = { water: 4, chai: 2, snack: 1, day: dayKey(now) };
    expect(buddyText(snap, now).body).toMatch(/^\u{1F4A7} 4\/8 · ☕ 2 · \u{1F36A} 1 · .+/u);
    expect(buddyText(snap, now)).toEqual(buddyText(snap, now)); // deterministic
  });
  it("rotates the closing line as counts change and celebrates the goal", () => {
    const tails = new Set();
    for (let w = 0; w < 5; w++) tails.add(buddyText({ water: w, chai: 0, snack: 0, day: dayKey(now) }, now).body.split(" · ").pop());
    expect(tails.size).toBeGreaterThanOrEqual(4);
    expect(buddyText({ water: 8, chai: 0, snack: 0, day: dayKey(now) }, now).body).toMatch(/goal|Goal|Hydrated/);
  });
  it("treats an old or missing snapshot as zero", () => {
    expect(buddyText(undefined, now).body).toContain("0/8");
    expect(buddyText({ water: 5, chai: 1, snack: 1, day: "2026-06-02" }, now).body).toContain("0/8");
  });
  it("bumps counts and rolls the day", () => {
    const old = { water: 5, chai: 1, snack: 1, day: "2026-06-02" };
    expect(bump(old, "water", now)).toEqual({ water: 1, chai: 0, snack: 0, day: "2026-06-03" });
    expect(bump({ water: 1, chai: 0, snack: 0, day: "2026-06-03" }, "snack", now).snack).toBe(1);
  });
});

describe("queueSummary", () => {
  it("summarises queued taps", () => {
    expect(queueSummary(["water", "snack", "water"])).toBe("Logged from notification: 2 water, 1 snack");
    expect(queueSummary([])).toBe("");
  });
});
