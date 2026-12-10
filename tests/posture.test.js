import { describe, expect, it } from "vitest";
import { measure, summarize, score, lineFor, createWatch, PRAISE } from "../src/desk/posture.js";
import { deskPose } from "./helpers/poses.js";

const pt = (x, y) => ({ x, y, z: 0, visibility: 0.99 });
const base = summarize(Array(5).fill(measure(deskPose())));

describe("posture scoring", () => {
  it("accepts the calibrated pose", () => expect(score(base, base)).toEqual({ ok: true, issues: [] }));
  it("flags a slouch (ears sink toward the shoulders)", () => {
    const m = summarize(Array(5).fill(measure(deskPose({ LEFT_EAR: pt(0.45, 0.46), RIGHT_EAR: pt(0.55, 0.46), NOSE: pt(0.5, 0.45) }))));
    expect(score(base, m).issues).toEqual(["slouch"]);
  });
  it("flags leaning in (shoulders wider)", () => {
    const m = summarize(Array(5).fill(measure(deskPose({ LEFT_SHOULDER: pt(0.3, 0.55), RIGHT_SHOULDER: pt(0.7, 0.55) }))));
    expect(score(base, m).issues).toContain("forward");
  });
  it("flags a tilted shoulder line", () => {
    const m = summarize(Array(5).fill(measure(deskPose({ LEFT_SHOULDER: pt(0.38, 0.48), RIGHT_SHOULDER: pt(0.62, 0.62) }))));
    expect(score(base, m).issues).toContain("lean");
  });
  it("ignores small wobble", () => {
    const m = summarize(Array(5).fill(measure(deskPose({ LEFT_EAR: pt(0.45, 0.365), RIGHT_EAR: pt(0.55, 0.365) }))));
    expect(score(base, m).ok).toBe(true);
  });
  it("needs visible head and shoulders", () => {
    expect(measure(deskPose({ NOSE: { x: 0, y: 0, z: 0, visibility: 0 } }))).toBeNull();
    expect(summarize([null, null, measure(deskPose())])).toBeNull();
  });
  it("speaks kindly and praises when fine", () => {
    expect(lineFor(["slouch"])).toMatch(/Shoulders back/);
    expect(PRAISE).toContain(lineFor([]));
  });
});

describe("watch", () => {
  const mem = () => {
    const d = {};
    return { getItem: (k) => d[k] ?? null, setItem: (k, v) => (d[k] = v), removeItem: (k) => delete d[k] };
  };
  it("calibrates, skips when busy, then reports", async () => {
    globalThis.localStorage = mem();
    const results = [];
    const skips = [];
    let busy = true;
    const w = createWatch({ run: async () => base, isBusy: () => busy, onResult: (r) => results.push(r), onSkip: (s) => skips.push(s) });
    await w.checkNow();
    expect(skips).toEqual(["busy"]);
    busy = false;
    await w.checkNow();
    expect(skips).toEqual(["busy", "uncalibrated"]);
    await w.calibrate();
    await w.checkNow();
    expect(results[0]).toMatchObject({ ok: true, streak: 1 });
    delete globalThis.localStorage;
  });
});
