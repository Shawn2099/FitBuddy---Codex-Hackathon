import { describe, it, expect } from "vitest";

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };
const { shouldStart, availableSteps, placeBubble, STEPS } = await import("../src/ui/tour.js");

describe("tour logic", () => {
  it("starts on ?tour=1 or pending-and-not-done", () => {
    expect(shouldStart({ search: "?tour=1", done: true })).toBe(true);
    expect(shouldStart({ pending: true })).toBe(true);
    expect(shouldStart({ pending: true, done: true })).toBe(false);
    expect(shouldStart({})).toBe(false);
  });
  it("skips steps whose target is missing", () => {
    const s = availableSteps(STEPS, (sel) => sel === "[data-buddy]");
    expect(s.map((x) => x.target)).toEqual(["[data-buddy]", null]);
  });
  it("places bubble below, above or centered within the viewport", () => {
    const below = placeBubble({ top: 100, left: 10, width: 60, height: 60, bottom: 160 }, 400, 800, 340, 150);
    expect(below.side).toBe("below");
    expect(below.left).toBeGreaterThanOrEqual(12);
    const above = placeBubble({ top: 700, left: 300, width: 60, height: 60, bottom: 760 }, 400, 800, 340, 150);
    expect(above.side).toBe("above");
    expect(above.left + 340).toBeLessThanOrEqual(388);
    expect(placeBubble(null, 400, 800, 340, 150).side).toBe("center");
  });
});
