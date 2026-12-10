import { describe, expect, it } from "vitest";
import { addSession, anglesOf, compareMetrics, metricsFromFrames, previousFor, previousPayload, progressByGame } from "../src/state/coachProgress.js";
import { checkCoachBody, checkPrevious, checkReferenceBody, cleanCoach, referencePrompt } from "../server/ai.js";

const fr = (kneeL, kneeR, trunkLean, shoulderL = 80) => ({ summary: `Pose (deg): kneeL ${kneeL}, kneeR ${kneeR}, shoulderL ${shoulderL}, trunkLean ${trunkLean}; visibility 90%.` });

describe("coach progress metrics", () => {
  it("parses angles from the summary text and prefers numeric angles", () => {
    expect(anglesOf(fr(140, 150, 12))).toMatchObject({ kneeL: 140, kneeR: 150, trunkLean: 12 });
    expect(anglesOf({ angles: { kneeL: 99 }, summary: "kneeL 1" }).kneeL).toBe(99);
  });
  it("takes medians and needs 3 frames", () => {
    const m = metricsFromFrames([fr(150, 160, 10), fr(120, 160, 14), fr(130, 170, 30), { summary: "Pose: no person detected." }]);
    expect(m.knee).toBe(130);
    expect(m.trunk).toBe(14);
    expect(m.arm).toBe(80);
    expect(m.elbow).toBeNull();
    expect(metricsFromFrames([fr(100, 100, 5)]).knee).toBeNull();
  });
  it("compares with arrows and verdicts", () => {
    const rows = compareMetrics({ knee: 142, trunk: 20, arm: 80, elbow: 100 }, { knee: 118, trunk: 22, arm: 70, elbow: 120 });
    expect(rows.find((r) => r.key === "knee").text).toBe("Knee bend 142° → 118°, better");
    expect(rows.find((r) => r.key === "trunk").verdict).toBe("same");
    expect(rows.find((r) => r.key === "arm").verdict).toBe("worse");
    expect(rows.find((r) => r.key === "elbow").verdict).toBe("changed");
    expect(compareMetrics({ knee: 100 }, { trunk: 5 })).toEqual([]);
  });
  it("finds the previous session of the same game, case-insensitively", () => {
    let list = addSession([], { at: 1, game: "Badminton", summary: "a", fixes: [], metrics: { knee: 140 } });
    list = addSession(list, { at: 2, game: "Cricket", summary: "b", fixes: [], metrics: {} });
    list = addSession(list, { at: 3, game: "badminton ", summary: "c", fixes: [], metrics: { knee: 120 } });
    expect(previousFor(list, "BADMINTON").summary).toBe("c");
    expect(previousFor(list, "kabaddi")).toBeNull();
    const g = progressByGame(list);
    expect(g[0].game).toBe("badminton");
    expect(g[0].count).toBe(2);
    expect(g[0].rows[0].text).toBe("Knee bend 140° → 120°, better");
  });
  it("builds a small previous payload the server accepts", () => {
    const p = previousPayload({ summary: "x".repeat(900), fixes: [{ title: "t", how_to_fix: "h" }], metrics: { knee: 120 } });
    expect(p.summary).toHaveLength(300);
    expect(checkPrevious(p)).toBeNull();
    expect(previousPayload(null)).toBeUndefined();
  });
});

describe("coach server validation", () => {
  const jpeg = "data:image/jpeg;base64,AAAA";
  const body = (previous) => ({ game: "Badminton", frames: [0, 1, 2].map((t) => ({ t, image: jpeg, summary: "x" })), previous });
  it("accepts an optional previous and rejects a bad one", () => {
    expect(checkCoachBody(body(undefined))).toBeNull();
    expect(checkCoachBody(body({ summary: "ok", fixes: [], metrics: { knee: 120 } }))).toBeNull();
    expect(checkCoachBody(body({ summary: 5, fixes: [] }))).toBe("Bad previous session.");
    expect(checkCoachBody(body({ summary: "ok", fixes: [1, 2, 3, 4] }))).toBe("Bad previous session.");
    expect(checkCoachBody(body({ summary: "ok", fixes: [], metrics: { knee: "x" } }))).toBe("Bad previous session.");
  });
  it("cleans progress_note", () => {
    expect(cleanCoach({ progress_note: "n".repeat(500), fixes: [], drill: {} }, 3).progress_note).toHaveLength(300);
  });
  it("validates the reference request", () => {
    expect(checkReferenceBody({ image: jpeg, how_to_fix: "Bend your knees more" })).toBeNull();
    expect(checkReferenceBody({ image: "nope", how_to_fix: "Bend your knees more" })).toBeTruthy();
    expect(checkReferenceBody({ image: jpeg, how_to_fix: "no" })).toBeTruthy();
    expect(checkReferenceBody({ image: jpeg, how_to_fix: "x".repeat(401) })).toBeTruthy();
    expect(referencePrompt("Bend your knees")).toContain("same place, now with correct form: Bend your knees");
  });
});
