import { describe, expect, it } from "vitest";
import { dayKey } from "../src/state/progress.js";
import { patterns, rememberLine, memoryBrief } from "../src/state/memory.js";
import { promiseSummary } from "../src/state/promises.js";

// store.js touches localStorage/window at import time: stub them, then import demo.js.
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };
const { buildDemoState, clearAll } = await import("../src/demo.js");

const NOW = new Date(2026, 11, 11, 15, 30).getTime(); // Fri 15:30 local
const DAY = 86400000;

describe("buildDemoState", () => {
  const d = buildDemoState(NOW);
  it("has a 6 day streak ending today with ~1240 XP", () => {
    expect(d.state.streak).toBe(6);
    expect(d.state.xp).toBe(1240);
    expect(d.state.lastActiveDay).toBe(dayKey(new Date(NOW)));
    for (let i = 0; i < 6; i++) expect(d.state.days[dayKey(new Date(NOW - i * DAY))]).toBeTruthy();
  });
  it("keys days by local date and fills today as asked", () => {
    const t = d.state.days[dayKey(new Date(NOW))];
    expect(t.logs).toEqual({ water: 4, chai: 2, snack: 1 });
    expect(t.deskBreaks).toBe(1);
    expect(t.sitMinutes).toBe(55);
    expect(t.timeline.every((e) => e.t <= NOW)).toBe(true);
  });
  it("keeps an existing profile, else defaults to Shawn", () => {
    expect(d.state.profile.name).toBe("Shawn");
    expect(buildDemoState(NOW, { profile: { name: "Anu", selfie: "x" } }).state.profile.name).toBe("Anu");
  });
  it("has the promises and meals", () => {
    expect(d.promises.map((p) => p.status).sort()).toEqual(["broken", "kept", "open"]);
    expect(d.meals.reduce((s, m) => s + m.total_kcal, 0)).toBe(1120);
    expect(promiseSummary(NOW, d.promises, d.calls)).toContain("10 squats before 8 pm");
  });
  it("memory produces the Monday pattern, a brief and 5+ entries", () => {
    expect(d.memory.length).toBeGreaterThanOrEqual(5);
    expect(rememberLine(d.memory)).toBe("Buddy remembers: you skip Mondays 2/3 times");
    expect(memoryBrief(d.memory)).toContain("Mondays");
    expect(patterns(d.memory).topExcuse.category).toBe("busy");
  });
  it("works on any weekday", () => {
    for (let i = 0; i < 7; i++) {
      const m = buildDemoState(NOW + i * DAY);
      expect(rememberLine(m.memory)).toContain("Mondays 2/3");
      expect(m.memory.every((e) => new Date(e.at).getTime() < NOW + i * DAY)).toBe(true);
    }
  });
});

describe("clearAll", () => {
  it("removes only fitbuddy keys", () => {
    // Object.keys on a real Storage lists its keys; mimic that with own enumerable props.
    const storage = { "fitbuddy:a": "1", other: "2", removeItem(k) { delete this[k]; } };
    clearAll(storage);
    expect(Object.keys(storage).filter((k) => k !== "removeItem")).toEqual(["other"]);
  });
});
