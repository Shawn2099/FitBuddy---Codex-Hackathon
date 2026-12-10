import { describe, expect, it } from "vitest";
import { evaluateNudge, inQuietHours, cleanState } from "../server/nudges.js";

const TZ = "Asia/Kolkata";
// 2026-03-02 at HH:MM IST
const at = (h, m = 0) => Date.parse(`2026-03-02T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00+05:30`);
const base = (now, over = {}) => ({ day: "2026-03-02", water: 3, lastWaterAt: now - 10 * 60000, lastMoveAt: now - 10 * 60000, steps: 6000, meals: 3, ...over });

describe("quiet hours", () => {
  it("wraps midnight", () => {
    expect(inQuietHours(23 * 60)).toBe(true);
    expect(inQuietHours(3 * 60)).toBe(true);
    expect(inQuietHours(7 * 60)).toBe(false);
    expect(inQuietHours(22 * 60 + 29)).toBe(false);
    expect(inQuietHours(22 * 60 + 30)).toBe(true);
  });
  it("never buzzes in quiet hours", () => {
    const now = at(23, 0);
    expect(evaluateNudge(base(now, { day: "2026-03-02", lastMoveAt: now - 300 * 60000 }), now, {}, TZ)).toBeNull();
  });
});

describe("sitting nudge", () => {
  it("fires at 45 min (normal) with the two actions", () => {
    const now = at(11);
    expect(evaluateNudge(base(now, { lastMoveAt: now - 44 * 60000 }), now, {}, TZ)).toBeNull();
    const n = evaluateNudge(base(now, { lastMoveAt: now - 45 * 60000 }), now, {}, TZ);
    expect(n.kind).toBe("sitting");
    expect(n.body).toBe("45 min sitting, machane. Stand up for 1 minute 💪");
    expect(n.actions.map((a) => a.title)).toEqual(["Start 1-min snack", "Done"]);
  });
  it("respects intensity", () => {
    const now = at(11);
    const s = (intensity, min) => evaluateNudge(base(now, { intensity, lastMoveAt: now - min * 60000 }), now, {}, TZ);
    expect(s("gentle", 50)).toBeNull();
    expect(s("gentle", 60)?.kind).toBe("sitting");
    expect(s("coach", 30)?.kind).toBe("sitting");
  });
  it("escalates after 10 min of being ignored, stops after the cap, resets on a new stretch", () => {
    const t0 = at(11);
    const st = (now) => base(now, { lastMoveAt: t0 - 45 * 60000 });
    let mem = {};
    const seen = [];
    for (let i = 0; i < 8; i++) {
      const now = t0 + i * 5 * 60000; // check every 5 min
      const n = evaluateNudge(st(now), now, mem, TZ);
      if (n) {
        mem = { ...mem, [n.kind]: n.mem };
        seen.push([i * 5, n.level]);
      }
    }
    expect(seen).toEqual([[0, 0], [10, 1], [20, 2], [30, 2]]); // 4 repeats max
    const later = t0 + 3 * 3600000;
    expect(evaluateNudge(st(later), later, mem, TZ)).toBeNull();
    const moved = { ...st(later), lastMoveAt: later - 50 * 60000 };
    expect(evaluateNudge(moved, later, mem, TZ).level).toBe(0); // new stretch, friendly again
  });
  it("strict tone starts firmer", () => {
    const now = at(11);
    expect(evaluateNudge(base(now, { tone: "strict", lastMoveAt: now - 50 * 60000 }), now, {}, TZ).level).toBe(1);
  });
});

describe("water nudge", () => {
  it("fires after 90 min without water, 8:00 to 22:00", () => {
    const now = at(14);
    expect(evaluateNudge(base(now, { lastWaterAt: now - 89 * 60000 }), now, {}, TZ)).toBeNull();
    const n = evaluateNudge(base(now, { lastWaterAt: now - 90 * 60000 }), now, {}, TZ);
    expect(n.kind).toBe("water");
    expect(n.actions[0].title).toBe("Log water");
  });
  it("counts from 8:00 when nothing was logged yet, not before", () => {
    expect(evaluateNudge(base(at(9), { lastWaterAt: null, water: 0 }), at(9), {}, TZ)).toBeNull();
    expect(evaluateNudge(base(at(9, 31), { lastWaterAt: null, water: 0 }), at(9, 31), {}, TZ)?.kind).toBe("water");
  });
  it("is silent after logging water", () => {
    const now = at(14);
    const mem = { water: { at: now - 11 * 60000, n: 1, key: `w${now - 100 * 60000}` } };
    expect(evaluateNudge(base(now, { lastWaterAt: now - 1000 }), now, mem, TZ)).toBeNull();
  });
});

describe("other rules", () => {
  it("meal time nudge fires once", () => {
    const now = at(13, 45);
    const n = evaluateNudge(base(now, { meals: 1 }), now, {}, TZ);
    expect(n.kind).toBe("meal");
    expect(evaluateNudge(base(now + 20 * 60000, { meals: 1 }), now + 20 * 60000, { meal: n.mem }, TZ)).toBeNull();
    expect(evaluateNudge(base(now, { meals: 2 }), now, {}, TZ)).toBeNull();
  });
  it("evening low steps", () => {
    const now = at(18, 30);
    expect(evaluateNudge(base(now, { steps: 2140 }), now, {}, TZ).kind).toBe("steps");
    expect(evaluateNudge(base(now, { steps: 5200 }), now, {}, TZ)).toBeNull();
    expect(evaluateNudge(base(now, { steps: null }), now, {}, TZ)).toBeNull();
    expect(evaluateNudge(base(at(15), { steps: 2140 }), at(15), {}, TZ)).toBeNull();
  });
  it("promise due beats everything", () => {
    const now = at(11);
    const n = evaluateNudge(base(now, { promiseDueAt: now - 60000, lastMoveAt: now - 90 * 60000 }), now, {}, TZ);
    expect(n.kind).toBe("promise");
  });
  it("ignores state from another day", () => {
    const now = at(11);
    expect(evaluateNudge(base(now, { day: "2026-03-01", lastMoveAt: now - 90 * 60000 }), now, {}, TZ)).toBeNull();
  });
  it("cleans junk input", () => {
    const s = cleanState({ water: "x", intensity: "evil", quiet: { start: "99:99" }, tone: "??" });
    expect(s).toMatchObject({ water: 0, intensity: "normal", tone: "chill", quiet: { start: "22:30", end: "07:00" } });
  });
});
