import { describe, expect, it } from "vitest";
import { DRILLS, drillById, drillsFor } from "../src/drill/drills.js";
import { pose } from "../src/drill/fake.js";
import { DrillTracker, balanceScore, bodyScale, framingIssue } from "../src/drill/metrics.js";

const run = (tracker, frames, fps = 20) => {
  const events = [];
  frames.forEach((f, i) => events.push(...tracker.step(1000 + (i * 1000) / fps, f)));
  return events;
};
const repeat = (n, make) => Array.from({ length: n }, (_, i) => make(i));

describe("drill catalogue", () => {
  it("has 4 to 6 drills of 60 to 120 s across the sports", () => {
    expect(DRILLS.length).toBeGreaterThanOrEqual(4);
    expect(DRILLS.length).toBeLessThanOrEqual(6);
    for (const d of DRILLS) expect(d.seconds >= 60 && d.seconds <= 120).toBe(true);
    expect(drillsFor("badminton")).toHaveLength(2);
    expect(drillById("any-ready")).toBeTruthy();
  });
});

describe("helpers", () => {
  it("measures the torso scale and framing", () => {
    expect(bodyScale(pose())).toBeCloseTo(0.25, 2);
    expect(bodyScale(null)).toBeNull();
    expect(framingIssue(drillById("badminton-footwork"), pose())).toBeNull();
    expect(framingIssue(drillById("badminton-footwork"), null)).toMatch(/Step into/);
    const noLegs = pose();
    for (const i of [25, 26, 27, 28]) noLegs[i].visibility = 0.1;
    expect(framingIssue(drillById("badminton-footwork"), noLegs)).toMatch(/whole body/);
    expect(framingIssue(drillById("badminton-swing"), noLegs)).toBeNull();
  });
  it("scores a steady trunk high and a wobbly one low", () => {
    const steady = repeat(10, () => ({ lean: 1, x: 2 }));
    const wobble = repeat(10, (i) => ({ lean: i % 2 ? 15 : -15, x: 2 }));
    expect(balanceScore(steady)).toBeGreaterThan(95);
    expect(balanceScore(wobble)).toBeLessThan(30);
    expect(balanceScore([{ lean: 0, x: 0 }])).toBeNull();
  });
});

describe("badminton footwork", () => {
  const lunge = (ang) => [...repeat(8, () => pose({ kneeL: ang, hipX: 0.62 })), ...repeat(8, () => pose())];
  it("counts forgiving lunges and reports depth and recovery", () => {
    const t = new DrillTracker(drillById("badminton-footwork"));
    const ev = run(t, [...repeat(10, () => pose()), ...lunge(110), ...lunge(115), ...lunge(120), ...repeat(20, () => pose())]);
    expect(t.reps).toBe(3);
    expect(ev.filter((e) => e.type === "rep")[0].depth).toBeLessThanOrEqual(112);
    expect(ev.some((e) => e.type === "detail" && e.recovery > 0)).toBe(true);
    expect(t.summary().reps).toBe(3);
    expect(t.coachLine()).toMatch(/lunges 3/);
  });
  it("flags a shallow lunge", () => {
    const t = new DrillTracker(drillById("badminton-footwork"));
    const ev = run(t, [...repeat(10, () => pose()), ...lunge(138), ...repeat(10, () => pose())]);
    expect(t.reps).toBe(1);
    expect(ev.some((e) => e.type === "fault" && /lower/.test(e.cue))).toBe(true);
    expect(t.summary().cleanReps).toBe(0);
  });
  it("ignores standing still", () => {
    const t = new DrillTracker(drillById("badminton-footwork"));
    run(t, repeat(60, () => pose()));
    expect(t.reps).toBe(0);
  });
});

describe("badminton swing", () => {
  it("counts arm-up swings and cues a low elbow", () => {
    const t = new DrillTracker(drillById("badminton-swing"));
    const swing = (elbow) => [...repeat(6, () => pose({ wristL: 0.7, elbowL: elbow })), ...repeat(8, () => pose({ wristL: -0.5, elbowL: -0.4 }))];
    const ev = run(t, [...swing(0.5), ...swing(0.5), ...swing(-0.1), ...repeat(5, () => pose())]);
    expect(t.reps).toBe(3);
    expect(ev.filter((e) => e.type === "detail")).toHaveLength(3);
    expect(ev.some((e) => e.type === "fault" && /elbow/i.test(e.cue))).toBe(true);
  });
});

describe("cricket drive", () => {
  it("counts hand swings and reads front knee and head position", () => {
    const t = new DrillTracker(drillById("cricket-drive"));
    const drive = () => [...repeat(6, () => pose({ handsX: 0.22, kneeL: 125, noseX: 0.3 })), ...repeat(8, () => pose())];
    const ev = run(t, [...repeat(5, () => pose()), ...drive(), ...drive()]);
    expect(t.reps).toBe(2);
    const d = ev.find((e) => e.type === "detail");
    expect(d.knee).toBeLessThan(135);
    expect(d.head).toBeLessThan(0.45);
    expect(t.summary().fixes).toHaveLength(3);
  });
  it("cues a straight front knee", () => {
    const t = new DrillTracker(drillById("cricket-drive"));
    const ev = run(t, [...repeat(5, () => pose()), ...repeat(6, () => pose({ handsX: 0.22 })), ...repeat(8, () => pose())]);
    expect(ev.some((e) => e.type === "fault" && /knee/.test(e.cue))).toBe(true);
  });
});

describe("football drills", () => {
  it("counts alternating high knees as steps per minute", () => {
    const t = new DrillTracker(drillById("football-quick-feet"));
    const step = (i) => [...repeat(3, () => pose(i % 2 ? { liftL: 0.17 } : { liftR: 0.17 })), ...repeat(3, () => pose())];
    run(t, repeat(20, step).flat(), 20);
    expect(t.reps).toBe(20);
    expect(t.snapshot().pace).toBeGreaterThan(100);
  });
  it("counts squat jumps", () => {
    const t = new DrillTracker(drillById("football-squat-jump"));
    const jump = () => [...repeat(5, () => pose({ kneeL: 100, kneeR: 100, hipY: 0.62 })), ...repeat(3, () => pose({ hipY: 0.4 })), ...repeat(12, () => pose())];
    const ev = run(t, [...repeat(30, () => pose()), ...jump(), ...jump()]);
    expect(t.reps).toBe(2);
    expect(ev.filter((e) => e.type === "rep")[0].depth).toBeLessThan(110);
  });
});

describe("ready position", () => {
  it("counts a 5 s hold in a good stance and cues a narrow one", () => {
    const t = new DrillTracker(drillById("any-ready"));
    run(t, repeat(120, () => pose({ kneeL: 140, kneeR: 140, stance: 0 })), 20);
    expect(t.reps).toBe(1);
    expect(t.snapshot().pace).toBe(100);
    const n = new DrillTracker(drillById("any-ready"));
    const ev = run(n, repeat(60, () => pose({ stance: 0 })), 20);
    expect(ev.some((e) => e.type === "fault" && /wider/.test(e.cue))).toBe(true);
    expect(n.summary().fixes[0].title).toMatch(/ready stance/i);
  });
});

describe("summary", () => {
  it("always gives exactly 3 fixes, even for an empty drill", () => {
    const t = new DrillTracker(drillById("badminton-swing"));
    const s = t.summary();
    expect(s.fixes).toHaveLength(3);
    expect(s.reps).toBe(0);
  });
  it("does not crash when the person leaves the frame", () => {
    const t = new DrillTracker(drillById("badminton-swing"));
    const ev = run(t, [...repeat(5, () => pose()), ...repeat(60, () => null)], 20);
    expect(ev.some((e) => e.type === "lost")).toBe(true);
  });
});
