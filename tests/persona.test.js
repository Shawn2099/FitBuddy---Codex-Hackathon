import { describe, it, expect } from "vitest";
import { DEFAULT_TONE, TONES, buildInstructions, normalizeTone, personaLine } from "../server/persona.js";
import { coachInstructions } from "../server.js";
import { NUDGE_TEXT, NUDGE_TITLES, PET_TEXT, cycler, nudgeText, pickVariant } from "../src/notify-text.js";
import { nextNudge } from "../src/plan/plan.js";

describe("persona tone", () => {
  it("validates tone and defaults to chill", () => {
    expect(DEFAULT_TONE).toBe("chill");
    for (const t of TONES) expect(normalizeTone(t)).toBe(t);
    expect(normalizeTone("STRICT")).toBe("strict");
    for (const bad of [undefined, null, 7, "", "rude", {}]) expect(normalizeTone(bad)).toBe("chill");
  });
  it("each tone gives a different instruction with the shared persona", () => {
    const lines = TONES.map((t) => personaLine(t));
    expect(new Set(lines).size).toBe(3);
    for (const l of lines) expect(l).toMatch(/Buddy.*Kochi/);
  });
  it("builds call and workout instructions with the tone", () => {
    const call = buildInstructions("call", { name: "Asha", tone: "strict", context: "water 1" });
    expect(call).toMatch(/Strict coach/);
    expect(call).toMatch(/Asha/);
    expect(call).toMatch(/make_promise/);
    expect(coachInstructions({ mode: "workout", tone: "manglish" })).toMatch(/Full Manglish/);
    expect(coachInstructions({ mode: "workout" })).toMatch(/Tone: Chill/);
  });
});

describe("buddy copy rotation", () => {
  it("pickVariant is deterministic and wraps", () => {
    const l = ["a", "b", "c"];
    expect(pickVariant(l, 4)).toBe("b");
    expect(pickVariant(l, 4)).toBe("b");
    expect(pickVariant(l, -2)).toBe("c");
    expect(pickVariant(l, NaN)).toBe("a");
  });
  it("cycler walks the list in order", () => {
    const next = cycler(["x", "y"]);
    expect([next(), next(), next()]).toEqual(["x", "y", "x"]);
  });
  it("every situation has 3 to 5 variants", () => {
    for (const l of [...Object.values(NUDGE_TITLES), ...Object.values(NUDGE_TEXT), PET_TEXT.praise, PET_TEXT.later, PET_TEXT.combo, PET_TEXT.done, PET_TEXT.last, PET_TEXT.hi]) {
      expect(l.length).toBeGreaterThanOrEqual(3);
      expect(l.length).toBeLessThanOrEqual(5);
    }
  });
  it("nudges rotate with the seed and keep the facts", () => {
    const texts = new Set([0, 1, 2, 3].map((s) => nudgeText("water", 2, s)));
    expect(texts.size).toBe(4);
    for (const t of texts) expect(t).toContain("2");
    expect(nextNudge({ hour: 16, minutesSitting: 55, logs: {}, seed: 1 }).text).toContain("55");
    expect(nextNudge({ hour: 16, minutesSitting: 55, logs: {}, seed: 1 })).toEqual(nextNudge({ hour: 16, minutesSitting: 55, logs: {}, seed: 1 }));
  });
});
