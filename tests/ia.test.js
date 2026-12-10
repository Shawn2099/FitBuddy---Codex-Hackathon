import { describe, expect, it } from "vitest";

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };
globalThis.document = { addEventListener() {} };
const { todayPanel, bodyStrip } = await import("../src/screens/today.js");
const { sampleOn } = await import("../src/health/client.js");
const { sampleHealth } = await import("../src/health/sample.js");
const { planSummary } = await import("../src/screens/coachhub.js");
const { weekTrend } = await import("../src/screens/day.js");

describe("today panel", () => {
  it("summarises move and intake, with steps when known", () => {
    const p = todayPanel({ deskBreaks: 2, sessions: 1, logs: { meal: 1, chai: 2 } }, { steps: 4200 }, 47);
    expect(p.moveLine).toBe("2 desk breaks · 1 workout · 4,200 steps");
    expect(p.intakeLine).toBe("1 meal · 2 chai");
    expect(p.movePct).toBe(100);
    expect(p.sitNote).toMatch(/stretch/i);
  });
  it("shows logged walks in the Move line", () => {
    const p = todayPanel({ deskBreaks: 0, sessions: 0, logs: { walk: 2 } }, null, 3);
    expect(p.moveLine).toBe("0 desk breaks · 0 workouts · 2 walks");
    expect(p.movePct).toBe(50);
  });
  it("handles an empty day", () => {
    const p = todayPanel({ deskBreaks: 0, sessions: 0, logs: {} }, null, 3);
    expect(p.movePct).toBe(0);
    expect(p.intakeLine).toMatch(/Nothing logged/);
  });
});

describe("google health default and body strip", () => {
  it("sample is on unless explicitly turned off", () => {
    expect(sampleOn(null)).toBe(true);
    expect(sampleOn("1")).toBe(true);
    expect(sampleOn("0")).toBe(false);
  });
  it("shows steps, sleep, heart rate and active minutes with the sample label", () => {
    const html = bodyStrip(sampleHealth(new Date(2026, 11, 11, 18)));
    expect(html).toMatch(/Google Health · sample/);
    for (const k of ["steps", "sleep", "resting bpm", "active min"]) expect(html).toContain(`data-body-tile="${k}"`);
    expect(html).toContain("href=\"#/day\"");
  });
  it("is empty without numbers; steps lift the Move bar", () => {
    expect(bodyStrip(null)).toBe("");
    expect(todayPanel({ deskBreaks: 0, sessions: 0, logs: {} }, { steps: 4000 }, 3).movePct).toBe(50);
  });
});

describe("coach hub plan", () => {
  it("is null without a plan", () => expect(planSummary(null, "2026-12-11")).toBeNull());
  it("offers today's drill", () => {
    const days = Array.from({ length: 7 }, (_, i) => ({ day: i + 1, kind: i === 3 || i === 6 ? "rest" : "drill", name: "smash", focus: "grip", minutes: 5, doneAt: null }));
    const s = planSummary({ game: "badminton", start: "2026-12-11", days }, "2026-12-11");
    expect(s.canStart).toBe(true);
    expect(s.total).toBe(5);
    expect(s.game).toBe("Badminton");
  });
});

describe("week trend", () => {
  it("returns 7 bars for water, move, intake", () => {
    const t = weekTrend({}, (d) => d.toISOString().slice(0, 10), new Date("2026-12-11T10:00:00"));
    expect(t.map((x) => x.key)).toEqual(["water", "move", "intake"]);
    expect(t[0].bars).toHaveLength(7);
  });
});
