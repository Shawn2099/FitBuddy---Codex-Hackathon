import { describe, expect, it } from "vitest";
import { buildPlan, dayNumber, drillMinutes, drillTitle, markDone, todaysDrill } from "../src/state/coachPlan.js";

const result = {
  game: "Badminton",
  fixes: [
    { title: "Bend knees", how_to_fix: "Sit lower" },
    { title: "Elbow high", how_to_fix: "Lift elbow" },
    { title: "Follow through", how_to_fix: "Finish across" },
  ],
  drill: { name: "Half-speed smash", steps: ["a", "b"], reps_or_time: "5 minutes" },
};

describe("coach 7-day plan", () => {
  it("reads minutes", () => {
    expect(drillMinutes("5 minutes")).toBe(5);
    expect(drillMinutes("3 sets of 10")).toBe(5);
    expect(drillMinutes("90 sec")).toBe(3);
    expect(drillMinutes("40 min")).toBe(10);
  });
  it("makes 7 days with rest on 4 and 7 and one fix per day 1-3", () => {
    const p = buildPlan(result, "2026-12-11");
    expect(p.days).toHaveLength(7);
    expect(p.days.filter((d) => d.kind === "rest").map((d) => d.day)).toEqual([4, 7]);
    expect(p.days.slice(0, 3).map((d) => d.focus)).toEqual(["Bend knees", "Elbow high", "Follow through"]);
    expect(p.days[4].focus).toMatch(/all three/i);
    expect(p.days[5].focus).toBe("Bend knees");
    expect(p.days[3].minutes).toBe(0);
    expect(p.days.every((d) => d.kind === "rest" || (d.minutes >= 3 && d.minutes <= 10))).toBe(true);
    expect(p.days[0].name).toBe("half-speed smash");
  });
  it("finds today's open drill by date", () => {
    const p = buildPlan(result, "2026-12-30");
    expect(dayNumber(p, "2026-12-30")).toBe(1);
    expect(dayNumber(p, "2027-01-02")).toBe(4); // across the year boundary
    expect(dayNumber(p, "2027-01-06")).toBe(0);
    expect(todaysDrill(p, "2026-12-31").day).toBe(2);
    expect(todaysDrill(p, "2027-01-02")).toBeNull(); // rest day
    expect(todaysDrill(p, "2026-12-29")).toBeNull();
    expect(drillTitle(p, p.days[0])).toBe("Badminton drill: half-speed smash (5 min)");
  });
  it("marks a day done", () => {
    const p = markDone(buildPlan(result, "2026-12-11"), 1, 123);
    expect(p.days[0].doneAt).toBe(123);
    expect(todaysDrill(p, "2026-12-11")).toBeNull();
    expect(todaysDrill(p, "2026-12-12").day).toBe(2);
  });
});
