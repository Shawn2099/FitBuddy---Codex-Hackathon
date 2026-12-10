import { describe, expect, it } from "vitest";
import { clock12, nextCallLabel } from "../src/state/callLabel.js";

describe("nextCallLabel", () => {
  const at = (h, m) => new Date(2026, 0, 5, h, m);
  it("is off when calls are off", () => expect(nextCallLabel(false, "19:00", at(9, 0))).toBe("Calls are off"));
  it("says today before the time", () => expect(nextCallLabel(true, "19:00", at(9, 0))).toBe("Next call today at 7:00 pm"));
  it("says tomorrow after the time", () => expect(nextCallLabel(true, "07:30", at(9, 0))).toBe("Next call tomorrow at 7:30 am"));
  it("formats noon and midnight", () => {
    expect(clock12("12:00")).toBe("12:00 pm");
    expect(clock12("00:05")).toBe("12:05 am");
  });
});
