import { describe, expect, it } from "vitest";
import { healthLine, mapHealth } from "../src/health/googleHealth.js";

const D = (year, month, day) => ({ date: { year, month, day } });
const raw = {
  steps: { rollupDataPoints: [
    { civilStartTime: D(2026, 12, 10), civilEndTime: D(2026, 12, 11), steps: { countSum: "8120" } },
    { civilStartTime: D(2026, 12, 11), civilEndTime: D(2026, 12, 12), steps: { countSum: "2140" } },
  ] },
  activeMinutes: { rollupDataPoints: [
    { civilStartTime: D(2026, 12, 11), activeMinutes: { activeMinutesRollupByActivityLevel: [
      { activityLevel: "LIGHT", activeMinutesSum: "40" }, { activityLevel: "MODERATE", activeMinutesSum: "12" }, { activityLevel: "VIGOROUS", activeMinutesSum: "3" },
    ] } },
  ] },
  heartRate: { rollupDataPoints: [{ civilStartTime: D(2026, 12, 11), heartRate: { beatsPerMinuteAvg: 71.6, beatsPerMinuteMax: 130, beatsPerMinuteMin: 52 } }] },
  restingHr: { dataPoints: [{ name: "x", dailyRestingHeartRate: { date: { year: 2026, month: 12, day: 11 }, beatsPerMinute: "62" } }] },
  sleep: { dataPoints: [
    { sleep: { interval: { civilEndTime: D(2026, 12, 11) }, summary: { minutesAsleep: "366", minutesAwake: "30" } } },
    { sleep: { interval: { civilEndTime: D(2026, 12, 9) }, summary: { minutesAsleep: "420" } } },
  ] },
};

describe("mapHealth", () => {
  const days = mapHealth(raw, "2026-12-11");
  it("returns 7 days ending today, oldest first", () => {
    expect(days).toHaveLength(7);
    expect(days[0].date).toBe("2026-12-05");
    expect(days[6].date).toBe("2026-12-11");
  });
  it("maps today", () => {
    expect(days[6]).toEqual({ date: "2026-12-11", steps: 2140, sleepHours: 6.1, restingHr: 62, avgHr: 72, activeMinutes: 15 });
  });
  it("maps other days and leaves gaps null", () => {
    expect(days[5].steps).toBe(8120);
    expect(days[4].sleepHours).toBe(7);
    expect(days[3].steps).toBeNull();
  });
  it("copes with empty or missing responses", () => {
    expect(mapHealth({}, "2026-12-11")[6].steps).toBeNull();
    expect(mapHealth({ steps: {} }, "2026-12-11")).toHaveLength(7);
  });
});

describe("healthLine", () => {
  it("summarises for the buddy", () => {
    expect(healthLine({ steps: 2140, sleepHours: 6.1, restingHr: null, avgHr: null, activeMinutes: null })).toBe("Health: 2,140 steps, 6.1 h sleep");
    expect(healthLine(null)).toBe("");
    expect(healthLine({ steps: null, sleepHours: null, restingHr: null, avgHr: null, activeMinutes: null })).toBe("");
  });
});
