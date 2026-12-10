import { describe, expect, it } from "vitest";
import { frameTimes, mergeTimes, peakIndex, summarizeFrame, jointAngles, formatClock } from "../src/ai/video.js";
import { checkCoachBody, cleanCoach } from "../server/ai.js";

const jpeg = "data:image/jpeg;base64,AAAA";
const frames = (n) => Array.from({ length: n }, (_, i) => ({ t: i, image: jpeg, summary: "x" }));

describe("video helpers", () => {
  it("spaces 12 frames inside the first 30 s", () => {
    const t = frameTimes(45);
    expect(t).toHaveLength(12);
    expect(t[0]).toBeGreaterThan(0);
    expect(t.at(-1)).toBeLessThan(30);
    expect(frameTimes(0)).toEqual([]);
  });
  it("finds the peak and merges extra frames", () => {
    expect(peakIndex([1, 5, 2])).toBe(1);
    expect(peakIndex([])).toBe(-1);
    const m = mergeTimes(frameTimes(30), 10, 30);
    expect(m.length).toBeGreaterThan(12);
    expect(m.length).toBeLessThanOrEqual(16);
    expect([...m].sort((a, b) => a - b)).toEqual(m);
  });
  it("formats clock", () => expect(formatClock(72)).toBe("1:12"));
  it("summarises landmarks", () => {
    expect(summarizeFrame(null)).toMatch(/no person/);
    const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 }));
    lm[11] = { x: 0.5, y: 0.3, visibility: 0.9 };
    lm[12] = { x: 0.5, y: 0.3, visibility: 0.9 };
    lm[23] = { x: 0.5, y: 0.6, visibility: 0.9 };
    lm[24] = { x: 0.5, y: 0.6, visibility: 0.9 };
    lm[25] = { x: 0.5, y: 0.8, visibility: 0.9 };
    lm[27] = { x: 0.5, y: 1, visibility: 0.9 };
    expect(jointAngles(lm).kneeL).toBe(180);
    expect(jointAngles(lm).trunkLean).toBe(0);
    expect(summarizeFrame(lm)).toMatch(/kneeL 180/);
  });
});

describe("coach server validation", () => {
  it("accepts a good body", () => expect(checkCoachBody({ game: "Cricket", frames: frames(12) })).toBeNull());
  it("rejects bad bodies", () => {
    expect(checkCoachBody({ game: "", frames: frames(12) })).toBeTruthy();
    expect(checkCoachBody({ game: "x", frames: frames(2) })).toBeTruthy();
    expect(checkCoachBody({ game: "x", frames: frames(30) })).toBeTruthy();
    expect(checkCoachBody({ game: "x", frames: [...frames(3).slice(1), { t: 1, image: "http://evil" }] })).toBeTruthy();
  });
  it("cleans model output", () => {
    const out = cleanCoach({ game: "Cricket", level_guess: "beginner", summary: Array(40).fill("w").join(" "), strengths: [], fixes: [{ title: "a", what_we_saw: "b", how_to_fix: "c", timestamp_s: 3.04, frame_index: 99 }, {}, {}, {}], drill: { name: "d", steps: [1, 2, 3, 4, 5], reps_or_time: "x" }, safety_note: "" }, 12, []);
    expect(out.summary.split(" ")).toHaveLength(25);
    expect(out.fixes).toHaveLength(3);
    expect(out.fixes[0].frame_index).toBe(11);
    expect(out.drill.steps).toHaveLength(4);
  });
});
