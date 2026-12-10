import { describe, expect, it } from "vitest";
import { nextStep } from "../src/screens/next-step.js";

const at = (h, m = 0) => new Date(2026, 5, 10, h, m).getTime();
const base = { minutesSitting: 10, timeline: [], promises: [] };
const water = (now) => ({ t: now - 30 * 60000, kind: "water" });

describe("nextStep", () => {
  it("sitting 45+ min wins", () => {
    const now = at(15);
    expect(nextStep({ ...base, minutesSitting: 50, timeline: [] }, now).id).toBe("desk");
  });
  it("asks for water after 2 h", () => {
    const now = at(11);
    expect(nextStep(base, now).id).toBe("water");
    expect(nextStep({ ...base, timeline: [{ t: now - 3 * 3600000, kind: "water" }] }, now).id).toBe("water");
    expect(nextStep({ ...base, timeline: [water(now)] }, now).id).toBe("ontrack");
  });
  it("suggests a meal snap at meal time only if none logged", () => {
    const now = at(13);
    expect(nextStep({ ...base, timeline: [water(now)] }, now).id).toBe("meal");
    expect(nextStep({ ...base, timeline: [water(now), { t: now - 1000, kind: "meal" }] }, now).id).toBe("ontrack");
  });
  it("reminds of a promise due within 3 h", () => {
    const now = at(16);
    const due = new Date(at(19)).toISOString();
    const s = nextStep({ ...base, timeline: [water(now)], promises: [{ text: "10 squats", due }] }, now);
    expect(s.id).toBe("promise");
    expect(s.title).toContain("7 pm");
    const far = new Date(at(23)).toISOString();
    expect(nextStep({ ...base, timeline: [water(now)], promises: [{ text: "x", due: far }] }, now).id).toBe("ontrack");
  });
  it("shows today's coach drill after the promise rule", () => {
    const now = at(16);
    const coachDrill = { title: "Badminton drill: half-speed smash (5 min)", day: 2 };
    const s = nextStep({ ...base, timeline: [water(now)], coachDrill }, now);
    expect(s.id).toBe("coach");
    expect(s.title).toContain("half-speed smash");
    expect(s.label).toBe("Start drill");
    const due = new Date(at(18)).toISOString();
    expect(nextStep({ ...base, timeline: [water(now)], coachDrill, promises: [{ text: "10 squats", due }] }, now).id).toBe("promise");
    expect(nextStep({ ...base, timeline: [water(now)], coachDrill, minutesSitting: 50 }, now).id).toBe("desk");
  });
  it("evening without a workout suggests one", () => {
    const now = at(18, 30);
    expect(nextStep({ ...base, timeline: [water(now)] }, now).id).toBe("home");
    expect(nextStep({ ...base, timeline: [water(now), { t: now - 5000, kind: "session:desk" }] }, now).id).toBe("ontrack");
  });
  it("otherwise on track with minutes to the next snack", () => {
    const now = at(10, 30);
    const s = nextStep({ ...base, minutesSitting: 20, timeline: [water(now)] }, now);
    expect(s.id).toBe("ontrack");
    expect(s.why).toContain("25 min");
  });
});

describe("nextStep with Google Health steps", () => {
  const w = (now) => ({ ...base, timeline: [{ t: now - 30 * 60000, kind: "water" }] });
  it("suggests a walk after 17:00 when steps are under 3000", () => {
    const now = at(17, 30);
    const s = nextStep({ ...w(now), health: { steps: 2140 } }, now);
    expect(s.id).toBe("steps");
    expect(s.title).toBe("Only 2,140 steps today. 10-min walk?");
    expect(s.action).toBe("walk");
  });
  it("stops asking once a walk is logged today", () => {
    const now = at(17, 30);
    const withWalk = { ...w(now), timeline: [...w(now).timeline, { t: now - 1000, kind: "walk" }], health: { steps: 2140 } };
    expect(nextStep(withWalk, now).id).not.toBe("steps");
  });
  it("stays quiet before 17:00, with enough steps, or when not connected", () => {
    expect(nextStep({ ...w(at(16)), health: { steps: 500 } }, at(16)).id).toBe("ontrack");
    expect(nextStep({ ...w(at(17, 30)), health: { steps: 3000 } }, at(17, 30)).id).not.toBe("steps");
    expect(nextStep({ ...w(at(17, 30)) }, at(17, 30)).id).not.toBe("steps");
    expect(nextStep({ ...w(at(17, 30)), health: { steps: null } }, at(17, 30)).id).not.toBe("steps");
  });
  it("sitting too long still wins", () => {
    const now = at(18);
    expect(nextStep({ ...w(now), minutesSitting: 60, health: { steps: 100 } }, now).id).toBe("desk");
  });
});
