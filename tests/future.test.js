import { describe, expect, it } from "vitest";
import { FUTURE_SCENES, futurePrompt } from "../server/ai.js";
import { SCENES, captionFor, isScene } from "../src/ai/future.js";

describe("future you", () => {
  it("client scenes match server scenes", () => {
    expect(SCENES.map((s) => s.id).sort()).toEqual(Object.keys(FUTURE_SCENES).sort());
  });
  it("prompt keeps identity and stays respectful", () => {
    const p = futurePrompt("marine");
    expect(p).toMatch(/SAME person/);
    expect(p).toMatch(/no exaggerated muscles/);
    expect(p).toMatch(/Marine Drive/);
  });
  it("captions and scene guard", () => {
    expect(isScene("turf")).toBe(true);
    expect(isScene("__proto__")).toBe(false);
    expect(captionFor("nope")).toBe(captionFor("marine"));
  });
});
