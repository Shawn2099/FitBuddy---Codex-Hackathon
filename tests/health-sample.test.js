import { describe, expect, it } from "vitest";
import { sampleHealth } from "../src/health/sample.js";
import { nextStep } from "../src/screens/next-step.js";

const at = (h, m = 0) => new Date(2026, 11, 11, h, m);

describe("sampleHealth", () => {
  it("is deterministic per date", () => {
    expect(sampleHealth(at(18))).toEqual(sampleHealth(at(18)));
  });
  it("stays in believable ranges", () => {
    const { days, today } = sampleHealth(at(21));
    expect(days).toHaveLength(7);
    for (const d of days.slice(0, 6)) {
      expect(d.steps).toBeGreaterThanOrEqual(2800);
      expect(d.steps).toBeLessThanOrEqual(9500);
    }
    for (const d of days) {
      expect(d.sleepHours).toBeGreaterThanOrEqual(5.8);
      expect(d.sleepHours).toBeLessThanOrEqual(7.6);
      expect(d.restingHr).toBeGreaterThanOrEqual(64);
      expect(d.restingHr).toBeLessThanOrEqual(72);
      expect(d.activeMinutes).toBeGreaterThanOrEqual(12);
      expect(d.activeMinutes).toBeLessThanOrEqual(48);
    }
    expect(today).toBe(days[6]);
  });
  it("today is about 2,140 steps by 6 pm and grows through the day", () => {
    const s6 = sampleHealth(at(18)).today.steps;
    expect(s6).toBeGreaterThan(2000);
    expect(s6).toBeLessThan(2300);
    expect(sampleHealth(at(9)).today.steps).toBeLessThan(s6);
    expect(sampleHealth(at(5)).today.steps).toBe(sampleHealth(at(12)).today.steps); // night owl: never an empty day
  });
  it("fires the low-steps rule in the evening demo", () => {
    const now = at(18).getTime();
    const water = { t: now - 600000, kind: "water" };
    const step = nextStep({ minutesSitting: 10, timeline: [water], promises: [], health: sampleHealth(at(18)).today }, now);
    expect(step.id).toBe("steps");
    expect(step.title).toMatch(/^Only [\d,]+ steps today\. 10-min walk\?$/);
  });
});
