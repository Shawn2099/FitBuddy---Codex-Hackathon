import { describe, expect, it, beforeEach } from "vitest";
import { parseDue, expireOverdue, promiseSummary, buildCallContext, addPromise, markPromise, listPromises, openPromises, recordCall, listCalls } from "../src/state/promises.js";
import { initialState, dayKey } from "../src/state/progress.js";

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  clear: () => mem.clear(),
};

const now = new Date("2026-12-10T15:00:00").getTime();

describe("parseDue", () => {
  it("reads clock times, rolling past ones to tomorrow", () => {
    expect(new Date(parseDue("8 pm", now)).getHours()).toBe(20);
    expect(new Date(parseDue("20:30", now)).getMinutes()).toBe(30);
    expect(new Date(parseDue("10am", now)).getDate()).toBe(11);
  });
  it("reads ISO and rejects junk", () => {
    expect(parseDue("2026-12-10T21:00:00", now)).toBe(new Date("2026-12-10T21:00:00").getTime());
    expect(parseDue("whenever", now)).toBeNull();
    expect(parseDue("25:00", now)).toBeNull();
  });
});

describe("expireOverdue", () => {
  it("breaks only open promises past due", () => {
    const list = [
      { id: "a", status: "open", due: new Date(now - 1000).toISOString() },
      { id: "b", status: "open", due: new Date(now + 1000).toISOString() },
      { id: "c", status: "kept", due: new Date(now - 1000).toISOString() },
    ];
    expect(expireOverdue(list, now).map((p) => p.status)).toEqual(["broken", "open", "kept"]);
  });
});

describe("storage", () => {
  beforeEach(() => localStorage.clear());
  it("adds, marks and auto-breaks", () => {
    const p = addPromise({ text: "10 squats", due: "20:00" }, now);
    expect(openPromises(now)).toHaveLength(1);
    expect(markPromise(p.id, "kept").status).toBe("kept");
    expect(openPromises(now)).toHaveLength(0);
    const q = addPromise({ text: "walk", due: "16:00" }, now);
    expect(listPromises(now + 2 * 3600000).find((x) => x.id === q.id).status).toBe("broken");
    expect(markPromise("nope", "kept")).toBeNull();
  });
  it("summarises and records calls", () => {
    expect(promiseSummary(now, [], [])).toBe("No promises today.");
    const p = addPromise({ text: "10 squats", due: "20:00" }, now);
    recordCall("declined");
    expect(listCalls()).toHaveLength(1);
    expect(promiseSummary(now, [p], [{ at: new Date(now).toISOString(), outcome: "declined" }])).toMatch(/still open: 10 squats.*declined the buddy's call 1x/);
  });
});

describe("buildCallContext", () => {
  it("names the facts", () => {
    const s = { ...initialState(), streak: 4, profile: { name: "Asha" } };
    s.days[dayKey(new Date(now))] = { logs: { water: 3 }, sessions: 0, deskBreaks: 0, reps: 0, sitMinutes: 240, timeline: [] };
    const t = buildCallContext(s, [{ id: "p1", text: "10 squats", due: new Date(now + 3600000).toISOString(), status: "open" }], now);
    expect(t).toMatch(/Asha/);
    expect(t).toMatch(/water x3/);
    expect(t).toMatch(/NO workout done yet/);
    expect(t).toMatch(/id p1/);
  });
});
