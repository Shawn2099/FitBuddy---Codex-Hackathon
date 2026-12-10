import { describe, expect, it } from "vitest";
import { patterns, memoryBrief, rememberLine, formatTranscript } from "../src/state/memory.js";

const mon = (n, extra = {}) => ({ kind: "call", at: new Date(2026, 10, 2 + 7 * n, 20, 0).toISOString(), excuses: [], made: 0, kept: 0, broken: 0, ...extra });
const busy = { text: "too busy", category: "busy" };

describe("patterns", () => {
  const list = [mon(0, { excuses: [busy], broken: 1 }), mon(1, { excuses: [busy], broken: 1, summary: "Busy again" }), mon(2, { kept: 1 }), mon(3, { excuses: [{ text: "so tired", category: "tired" }], kept: 1 })];
  it("finds the worst weekday, time, keep rate and top excuse", () => {
    const p = patterns(list);
    expect(p.worstDay).toEqual({ day: "Mondays", skipped: 3, seen: 4 });
    expect(p.skipTime).toBe("evening");
    expect(p.keepRate).toBe(50);
    expect(p.topExcuse).toEqual({ category: "busy", count: 2 });
  });
  it("stays quiet with little data", () => {
    const p = patterns([mon(0, { excuses: [busy] })]);
    expect(p.worstDay).toBeNull();
    expect(p.keepRate).toBeNull();
    expect(rememberLine([])).toBe("");
  });
  it("brief is short and rememberLine reads well", () => {
    expect(memoryBrief(list).length).toBeLessThanOrEqual(600);
    expect(memoryBrief(list)).toMatch(/Mondays/);
    expect(rememberLine(list)).toBe("Buddy remembers: you skip Mondays 3/4 times");
    expect(memoryBrief([])).toBe("");
  });
  it("formats transcripts", () => {
    expect(formatTranscript([{ side: "buddy", text: " Hi " }, { side: "user", text: "" }, { side: "user", text: "Hey" }])).toBe("Buddy: Hi\nUser: Hey");
  });
});
