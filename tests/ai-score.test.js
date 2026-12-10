import { describe, expect, it } from "vitest";
import { dayScore, promiseTally } from "../src/ai/score.js";
import { buildStats } from "../src/ai/verdict.js";
import { emptyDay, initialState } from "../src/state/progress.js";
import { mealsOn, totalKcal } from "../src/state/meals.js";
import { logItemFor } from "../src/ai/meal.js";
import { cleanMeal } from "../server/ai.js";

const base = { water: 0, sessions: 0, sitMinutes: 480, deskBreaks: 0, promises: { kept: 0, missed: 0 } };

describe("dayScore", () => {
  it("is low for a lazy day and perfect for a great one", () => {
    expect(dayScore({ ...base, promises: { kept: 0, missed: 1 } })).toBe(0);
    expect(dayScore({ water: 8, sessions: 2, sitMinutes: 100, deskBreaks: 3, promises: { kept: 2, missed: 0 } })).toBe(100);
  });
  it("rewards water proportionally and caps at the goal", () => {
    expect(dayScore({ ...base, water: 4, promises: { kept: 0, missed: 1 } })).toBe(13);
    expect(dayScore({ ...base, water: 20 })).toBe(dayScore({ ...base, water: 8 }));
  });
  it("breaks buy back sitting time", () => {
    expect(dayScore({ ...base, deskBreaks: 4 })).toBeGreaterThan(dayScore(base));
  });
  it("counts no promises as nothing broken, missed ones against you", () => {
    expect(dayScore({ ...base, water: 8 })).toBe(50);
    expect(dayScore({ ...base, promises: { kept: 1, missed: 1 } })).toBe(13);
  });
  it("scores a fresh user with zero activity 0 to 10", () => {
    expect(dayScore({ water: 0, sessions: 0, sitMinutes: 0, deskBreaks: 0, promises: { kept: 0, missed: 0 } })).toBeLessThanOrEqual(10);
    expect(dayScore({ water: 0, sessions: 0, sitMinutes: 0, deskBreaks: 0 })).toBe(0);
    // Sitting tracked but nothing done yet: still low.
    expect(dayScore({ water: 0, sessions: 0, sitMinutes: 30, deskBreaks: 0 })).toBeLessThanOrEqual(10);
  });
  it("stays within 0-100", () => {
    const s = dayScore({ water: -3, sessions: 0, sitMinutes: 9999, deskBreaks: 0 });
    expect(s).toBeGreaterThanOrEqual(0);
    expect(s).toBeLessThanOrEqual(100);
  });
});

describe("promiseTally", () => {
  const now = new Date("2026-12-10T12:00:00");
  it("tolerates missing or junk input", () => {
    expect(promiseTally(undefined, now)).toEqual({ kept: 0, missed: 0, pending: 0 });
    expect(promiseTally([null, 5, "x"], now)).toEqual({ kept: 0, missed: 0, pending: 0 });
  });
  it("counts only today's promises by status", () => {
    const list = [
      { text: "a", due: "2026-12-10T09:00:00", status: "kept" },
      { text: "b", due: "2026-12-10T18:00:00", status: "missed" },
      { text: "c", due: "2026-12-10T20:00:00", status: "pending" },
      { text: "old", due: "2026-12-08T09:00:00", status: "missed" },
    ];
    expect(promiseTally(list, now)).toEqual({ kept: 1, missed: 1, pending: 1 });
  });
});

describe("buildStats", () => {
  it("assembles stats and a deterministic score", () => {
    const day = { ...emptyDay(), logs: { water: 8, chai: 2 }, sessions: 1, reps: 30, sitMinutes: 120 };
    const { score, stats } = buildStats({ ...initialState(), streak: 4 }, day, { meals: [{ total_kcal: 500, items: [{ name: "Appam" }] }], promises: [] });
    expect(stats).toMatchObject({ water_glasses: 8, chai: 2, workouts_done: 1, streak_days: 4, meals_kcal: 500 });
    expect(score).toBe(25 + 24 + 25 + 20);
  });
});

describe("meals + logging", () => {
  it("filters meals to a day and sums kcal", () => {
    const d = new Date("2026-12-10T12:00:00");
    const list = [{ at: d.getTime(), total_kcal: 300 }, { at: d.getTime() - 86400000 * 2, total_kcal: 900 }];
    expect(mealsOn(d, list)).toHaveLength(1);
    expect(totalKcal(mealsOn(d, list))).toBe(300);
  });
  it("maps meals to quick-log counters", () => {
    expect(logItemFor({ kind: "drink", items: [{ name: "Masala chai" }] })).toBe("chai");
    expect(logItemFor({ kind: "snack", items: [{ name: "Banana fry" }] })).toBe("snack");
    expect(logItemFor({ kind: "drink", items: [{ name: "Lime soda" }] })).toBeNull();
  });
});

describe("server cleanMeal", () => {
  it("recomputes totals and trims the verdict", () => {
    const m = cleanMeal({ items: [{ name: "Puttu", portion: "2", kcal: 200.4, protein_g: 4 }, { name: "Kadala", portion: "1 cup", kcal: 250, protein_g: 12 }], total_kcal: 1, protein_g: 1, verdict: "word ".repeat(40), kind: "meal", healthy_score: 4 });
    expect(m.total_kcal).toBe(450);
    expect(m.protein_g).toBe(16);
    expect(m.verdict.split(" ").length).toBe(24);
  });
});
