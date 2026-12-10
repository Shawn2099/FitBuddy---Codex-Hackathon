import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { queueSummary } from "../src/notify-text.js";

const ctx = { self: {} };
vm.runInNewContext(readFileSync(new URL("../public/buddy-text.js", import.meta.url), "utf8"), ctx);
const { buddyText, bump, dayKey } = ctx.self.buddyText;
const now = new Date(2026, 5, 3, 10);

describe("buddy notification text", () => {
  const day = dayKey(now);
  it("shows live status: water, steps, sitting", () => {
    const snap = { water: 3, chai: 2, snack: 1, day, steps: 2140, sitStart: now.getTime() - 47 * 60000 };
    expect(buddyText(snap, now).body.split("\n")[0]).toBe("\u{1F4A7} 3/8 · \u{1F6B6} 2,140 steps · \u{1FA91} 47 min sitting");
    expect(buddyText(snap, now)).toEqual(buddyText(snap, now)); // deterministic
  });
  it("leaves out what it does not know", () => {
    expect(buddyText({ water: 4, chai: 0, snack: 0, day }, now).body.split("\n")[0]).toBe("\u{1F4A7} 4/8");
  });
  it("rotates the closing line as counts change and celebrates the goal", () => {
    const tails = new Set();
    for (let w = 0; w < 5; w++) tails.add(buddyText({ water: w, chai: 0, snack: 0, day }, now).body.split("\n").pop());
    expect(tails.size).toBeGreaterThanOrEqual(4);
    expect(buddyText({ water: 8, chai: 0, snack: 0, day }, now).body).toMatch(/goal|Goal|Hydrated/);
  });
  it("treats an old or missing snapshot as zero", () => {
    expect(buddyText(undefined, now).body).toContain("0/8");
    expect(buddyText({ water: 5, chai: 1, snack: 1, day: "2026-06-02" }, now).body).toContain("0/8");
  });
  it("bumps counts, keeps steps and sit start, and rolls the day", () => {
    const old = { water: 5, chai: 1, snack: 1, day: "2026-06-02" };
    expect(bump(old, "water", now)).toMatchObject({ water: 1, chai: 0, snack: 0, day: "2026-06-03" });
    expect(bump({ water: 1, chai: 0, snack: 0, day: "2026-06-03", steps: 90, sitStart: 5 }, "snack", now)).toMatchObject({ snack: 1, steps: 90, sitStart: 5 });
  });
});

describe("queueSummary", () => {
  it("summarises queued taps", () => {
    expect(queueSummary(["water", "snack", "water"])).toBe("Logged from notification: 2 water, 1 snack");
    expect(queueSummary([])).toBe("");
  });
});
