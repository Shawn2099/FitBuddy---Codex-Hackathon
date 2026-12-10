import { describe, expect, it } from "vitest";
import { bonusForRep, milestoneFor, multiplier, tierName, xpForRep } from "../src/fx/combo.js";

describe("combo math", () => {
  it("steps the multiplier at 3, 6 and 10", () => {
    const m = [0, 2, 3, 5, 6, 9, 10, 30].map(multiplier);
    expect(m).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
  });
  it("names tiers and scales displayed XP", () => {
    expect(tierName(2)).toBe("KIDU");
    expect(tierName(4)).toBe("ADIPOLI");
    expect(xpForRep(3)).toBe(15);
    expect(bonusForRep(1)).toBe(0);
    expect(bonusForRep(4)).toBe(15);
  });
  it("picks Manglish milestones", () => {
    expect(milestoneFor({ count: 1, target: 10 })).toBe("Here we go!");
    expect(milestoneFor({ count: 5, target: 10 })).toMatch(/Pakuthi/);
    expect(milestoneFor({ count: 9, target: 10 })).toBe("Last two, eda!");
    expect(milestoneFor({ count: 10, target: 10 })).toBeNull();
    expect(milestoneFor({ count: 2, target: 3 })).toBeNull();
  });
});
