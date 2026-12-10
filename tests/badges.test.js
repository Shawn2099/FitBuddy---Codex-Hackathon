import { describe, expect, it } from "vitest";
import { earnedBadges, newBadges } from "../src/state/badges.js";
import { initialState, completeSession, logItem } from "../src/state/progress.js";

const now = new Date("2026-12-10T11:00:00");
const desk = { mode: "desk", seconds: 60, results: [{ id: "shrug", reps: 10, clean: 10, target: 10 }] };

describe("badges", () => {
  it("first session earns Chaya Earned", () => {
    const before = initialState();
    const after = completeSession(before, desk, now).state;
    expect(newBadges(before, after).map((b) => b.id)).toEqual(["chaya"]);
  });

  it("three desk snacks in a day earn Spine Saver", () => {
    let s = initialState();
    for (let i = 0; i < 3; i++) s = completeSession(s, desk, now).state;
    expect(earnedBadges(s).has("spine")).toBe(true);
  });

  it("eight waters earn Hydration Hero", () => {
    let s = initialState();
    for (let i = 0; i < 8; i++) s = logItem(s, "water", now).state;
    expect(earnedBadges(s).has("hydration")).toBe(true);
  });
});
