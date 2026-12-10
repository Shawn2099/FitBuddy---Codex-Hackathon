import { describe, expect, it } from "vitest";
import {
  initialState,
  logItem,
  completeSession,
  levelFor,
  hearts,
  dayStats,
  addSitMinutes,
  XP_PER_LEVEL,
} from "../src/state/progress.js";

const day1 = new Date("2026-12-10T10:00:00");
const day2 = new Date("2026-12-11T10:00:00");
const day4 = new Date("2026-12-13T10:00:00");

describe("quick log", () => {
  it("water adds HP and a count; snack never costs HP", () => {
    let s = { ...initialState(), hp: 50 };
    const w = logItem(s, "water", day1);
    expect(w.state.hp).toBe(55);
    expect(dayStats(w.state, day1).logs.water).toBe(1);
    const sn = logItem(w.state, "snack", day1);
    expect(sn.state.hp).toBe(55);
    expect(sn.reply).toMatch(/Enjoy/);
  });

  it("HP is capped", () => {
    let s = { ...initialState(), hp: 98 };
    expect(logItem(s, "water", day1).state.hp).toBe(100);
  });

  it("rejects unknown items", () => {
    expect(() => logItem(initialState(), "beer", day1)).toThrow();
  });
});

describe("sessions", () => {
  const session = {
    mode: "desk",
    seconds: 60,
    results: [
      { id: "shrug", reps: 10, clean: 9, target: 10 },
      { id: "neckTilt", reps: 8, clean: 8, target: 8 },
    ],
  };

  it("earns XP with a completion bonus and a form score", () => {
    const r = completeSession(initialState(), session, day1);
    expect(r.reps).toBe(18);
    expect(r.xpGain).toBe(18 * 5 + 20);
    expect(r.formScore).toBe(94);
    expect(dayStats(r.state, day1).deskBreaks).toBe(1);
  });

  it("a session with no reps is not a sitting break", () => {
    const empty = { mode: "desk", seconds: 20, results: [{ id: "shrug", reps: 0, clean: 0, target: 10 }] };
    const r = completeSession(initialState(), empty, day1);
    expect(dayStats(r.state, day1).deskBreaks).toBe(0);
    expect(dayStats(r.state, day1).sessions).toBe(0);
  });

  it("levels up past the XP threshold", () => {
    const s = { ...initialState(), xp: XP_PER_LEVEL - 10 };
    expect(completeSession(s, session, day1).leveledUp).toBe(true);
    expect(levelFor(XP_PER_LEVEL)).toBe(2);
  });

  it("tracks clean streaks and skips per exercise", () => {
    let s = initialState();
    for (let i = 0; i < 3; i++) s = completeSession(s, session, day1).state;
    expect(s.history.shrug.cleanStreak).toBe(3);
    s = completeSession(s, { mode: "desk", seconds: 30, results: [{ id: "shrug", reps: 0, clean: 0, target: 10 }] }, day1)
      .state;
    expect(s.history.shrug.cleanStreak).toBe(0);
    expect(s.history.shrug.skips).toBe(1);
  });
});

describe("streaks", () => {
  it("grows on consecutive days and restarts at 1 after a gap", () => {
    let s = logItem(initialState(), "water", day1).state;
    expect(s.streak).toBe(1);
    s = logItem(s, "water", day1).state;
    expect(s.streak).toBe(1);
    s = logItem(s, "water", day2).state;
    expect(s.streak).toBe(2);
    s = logItem(s, "water", day4).state;
    expect(s.streak).toBe(1);
  });
});

describe("misc", () => {
  it("hearts maps HP to 0..5", () => {
    expect(hearts(80)).toBe(4);
    expect(hearts(100)).toBe(5);
    expect(hearts(0)).toBe(0);
  });
  it("sit minutes accumulate per day", () => {
    let s = addSitMinutes(initialState(), 30, day1);
    s = addSitMinutes(s, 15, day1);
    expect(dayStats(s, day1).sitMinutes).toBe(45);
    expect(dayStats(s, day2).sitMinutes).toBe(0);
  });
});
