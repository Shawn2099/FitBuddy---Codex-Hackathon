import { describe, expect, it } from "vitest";
import { buildPlan, nextNudge } from "../src/plan/plan.js";

const base = { level: "sometimes", pain: [] };

describe("buildPlan (desk)", () => {
  it("neck pain + long sitting gives a Neck Saver led by neck work", () => {
    const plan = buildPlan({ ...base, pain: ["neck"] }, { mode: "desk", energy: "okay", minutesSitting: 52 });
    expect(plan.title).toBe("Neck Saver");
    expect(plan.exercises.map((e) => e.id)).toContain("neckTilt");
    expect(plan.exercises.map((e) => e.id)).toContain("shrug");
    expect(plan.reason).toBe("Picked for you: neck pain + 52 min sitting");
    expect(plan.exercises).toHaveLength(3);
  });

  it("low energy gives a shorter, easier routine", () => {
    const okay = buildPlan(base, { mode: "desk", energy: "okay", minutesSitting: 0 });
    const sleepy = buildPlan(base, { mode: "desk", energy: "sleepy", minutesSitting: 0 });
    expect(sleepy.exercises).toHaveLength(2);
    expect(sleepy.exercises[0].target).toBeLessThan(okay.exercises[0].target);
    expect(sleepy.seconds).toBeLessThan(okay.seconds);
  });

  it("three clean sessions in a row raise the reps", () => {
    const plain = buildPlan(base, { mode: "desk", energy: "okay", minutesSitting: 0 });
    const id = plain.exercises[0].id;
    const levelled = buildPlan(base, {
      mode: "desk",
      energy: "okay",
      minutesSitting: 0,
      history: { [id]: { cleanStreak: 3 } },
    });
    expect(levelled.exercises.find((e) => e.id === id).target).toBe(plain.exercises[0].target + 2);
  });

  it("swaps out an exercise the user keeps skipping", () => {
    const plain = buildPlan({ ...base, pain: ["neck"] }, { mode: "desk", energy: "okay", minutesSitting: 0 });
    const skipped = buildPlan(
      { ...base, pain: ["neck"] },
      { mode: "desk", energy: "okay", minutesSitting: 0, history: { neckTilt: { skips: 3 } } },
    );
    expect(plain.exercises.map((e) => e.id)).toContain("neckTilt");
    expect(skipped.exercises.map((e) => e.id)).not.toContain("neckTilt");
  });

  it("is deterministic", () => {
    const a = buildPlan({ ...base, pain: ["lowerBack"] }, { mode: "desk", energy: "pumped", minutesSitting: 95 });
    const b = buildPlan({ ...base, pain: ["lowerBack"] }, { mode: "desk", energy: "pumped", minutesSitting: 95 });
    expect(a).toEqual(b);
    expect(a.title).toBe("Back Unlock");
  });
});

describe("buildPlan (home)", () => {
  it("squats and sit-ups, slightly fewer sit-ups", () => {
    const plan = buildPlan(base, { mode: "home", energy: "okay" });
    expect(plan.exercises.map((e) => e.id)).toEqual(["squat", "situp"]);
    expect(plan.exercises[1].target).toBeLessThan(plan.exercises[0].target);
    expect(plan.title).toMatch(/Sit-up/);
  });

  it("sleepy home plan is squats only", () => {
    const plan = buildPlan(base, { mode: "home", energy: "sleepy" });
    expect(plan.exercises.map((e) => e.id)).toEqual(["squat"]);
  });

  it("health screening flag keeps it gentle and adds a note", () => {
    const plan = buildPlan({ ...base, screeningFlag: true }, { mode: "home", energy: "pumped" });
    expect(plan.exercises.map((e) => e.id)).toEqual(["squat"]);
    expect(plan.safetyNote).toMatch(/doctor/);
  });

  it("never asks for fewer than 4 reps", () => {
    const plan = buildPlan({ level: "starting", pain: [] }, { mode: "home", energy: "okay" });
    expect(plan.exercises.every((e) => e.target >= 4)).toBe(true);
  });
});

describe("nextNudge", () => {
  it("long sit beats everything", () => {
    expect(nextNudge({ hour: 16, minutesSitting: 55, logs: {} }).kind).toBe("move");
  });
  it("water nudge after 3 PM when under 3 glasses", () => {
    expect(nextNudge({ hour: 15, minutesSitting: 10, logs: { water: 2 } }).kind).toBe("water");
    expect(nextNudge({ hour: 15, minutesSitting: 10, logs: { water: 3 } })).toBeNull();
  });
  it("after a snack, suggests moving, kindly", () => {
    expect(nextNudge({ hour: 11, minutesSitting: 5, logs: {}, lastLog: "snack" }).text).toMatch(/10 squats/);
  });
});

describe("chair stands in the desk plan", () => {
  const ids = (profile, ctx) => buildPlan(profile, { mode: "desk", minutesSitting: 0, ...ctx }).exercises.map((e) => e.id);

  it("is suggested for knee pain, low energy and older users", () => {
    expect(ids({ ...base, pain: ["knees"] }, { energy: "okay" })).toContain("sitToStand");
    expect(ids(base, { energy: "sleepy" })).toContain("sitToStand");
    expect(ids({ ...base, age: 64 }, { energy: "okay" })).toContain("sitToStand");
  });

  it("is not in a plain plan, and sessions stay at 3 moves or fewer", () => {
    expect(ids(base, { energy: "okay" })).not.toContain("sitToStand");
    const p = buildPlan({ ...base, pain: ["knees", "neck", "lowerBack"], age: 70 }, { mode: "desk", energy: "pumped", minutesSitting: 120 });
    expect(p.exercises.length).toBeLessThanOrEqual(3);
    expect(p.exercises.map((e) => e.id)).toContain("sitToStand");
  });
});
