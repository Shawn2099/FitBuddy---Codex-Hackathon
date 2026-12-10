import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createSyncStore, sanitizeSnapshot, sameOrigin, LOG_IDS } from "../server/sync.js";
import { loadToken, tokenMatches, createMcpServer } from "../server/mcp.js";
import { LOG_ITEMS, dayKey } from "../src/state/progress.js";

let dir;
let file;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "fb-"));
  file = path.join(dir, "fitbuddy.json");
});

const snap = (over = {}) => ({ name: "Asha", streak: 3, xp: 100, day: dayKey(), lastActiveDay: dayKey(), today: { water: 2, chai: 1 }, ...over });

describe("sync queue", () => {
  it("LOG_IDS mirrors LOG_ITEMS", () => {
    expect(LOG_IDS).toEqual(Object.keys(LOG_ITEMS));
  });

  it("rejects unknown items and clamps counts", () => {
    const s = createSyncStore(file);
    expect(() => s.queueLog("pizza", 1)).toThrow(/Unknown item/);
    expect(() => s.queueLog("__proto__", 1)).toThrow();
    expect(s.queueLog("chai", 999)).toBe(20);
    expect(s.queueLog("chai", 0)).toBe(1);
  });

  it("overlays pending logs on the snapshot and drops them once applied", () => {
    const s = createSyncStore(file);
    s.setSnapshot(snap());
    s.queueLog("chai", 2);
    const v = s.view();
    expect(v.today.chai).toBe(3);
    expect(v.xp).toBe(100 + 2 * LOG_ITEMS.chai.xp);
    const [{ id }] = s.pending();
    s.setSnapshot(snap({ today: { water: 2, chai: 3 } }), [id]);
    expect(s.pending()).toHaveLength(0);
    expect(s.view().today.chai).toBe(3);
  });

  it("bumps the streak for the first log of a new day and resets stale counts", () => {
    const s = createSyncStore(file);
    const yesterday = dayKey(new Date(Date.now() - 86400000));
    s.setSnapshot(snap({ day: yesterday, lastActiveDay: yesterday, streak: 4 }));
    s.queueLog("water", 1);
    const v = s.view();
    expect(v.streak).toBe(5);
    expect(v.today.water).toBe(1);
    expect(v.today.chai).toBe(0);
  });

  it("queues promises in the browser shape and shows them as open", () => {
    const s = createSyncStore(file);
    const p = s.queuePromise({ text: "stretch", due: "8 pm" });
    expect(p).toMatchObject({ text: "stretch", status: "open" });
    expect(new Date(p.due).getTime()).toBeGreaterThan(Date.now() - 1000);
    expect(s.view().openPromises[0].id).toBe(p.id);
    expect(() => s.queuePromise({ text: "  " })).toThrow();
  });

  it("persists to disk atomically and reloads", () => {
    const s = createSyncStore(file);
    s.queueLog("walk", 1);
    expect(fs.readdirSync(dir)).toEqual(["fitbuddy.json"]);
    expect(createSyncStore(file).pending()).toHaveLength(1);
  });

  it("ack removes entries", () => {
    const s = createSyncStore(file);
    s.queueLog("water", 1);
    s.ack([s.pending()[0].id]);
    expect(s.pending()).toHaveLength(0);
  });

  it("sanitizes junk snapshots", () => {
    const c = sanitizeSnapshot({ streak: "x", today: { water: -4, chai: "7" }, promises: [{ text: 5 }, { text: "ok", status: "weird" }] });
    expect(c.streak).toBe(0);
    expect(c.today.water).toBe(0);
    expect(c.today.chai).toBe(7);
    expect(c.promises).toHaveLength(1);
    expect(c.promises[0].status).toBe("open");
  });
});

describe("guards", () => {
  it("sameOrigin checks Origin against Host", () => {
    expect(sameOrigin({ headers: { origin: "http://a.com", host: "a.com" } })).toBe(true);
    expect(sameOrigin({ headers: { origin: "http://evil.com", host: "a.com" } })).toBe(false);
    expect(sameOrigin({ headers: { "sec-fetch-site": "same-origin", host: "a.com" } })).toBe(true);
    expect(sameOrigin({ headers: { host: "a.com" } })).toBe(false);
  });

  it("generates a stable token and compares safely", () => {
    const f = path.join(dir, "t.txt");
    const t = loadToken(f);
    expect(t.length).toBeGreaterThanOrEqual(16);
    expect(loadToken(f)).toBe(t);
    expect(tokenMatches(t, t)).toBe(true);
    expect(tokenMatches("nope", t)).toBe(false);
    expect(tokenMatches(undefined, t)).toBe(false);
  });

  it("registers the four tools, each with the widget template", () => {
    const tools = createMcpServer({ base: "http://x" })._registeredTools;
    expect(Object.keys(tools).sort()).toEqual(["get_today", "log_item", "make_promise", "start_workout"]);
    for (const t of Object.values(tools)) expect(t._meta.ui.resourceUri).toMatch(/^ui:\/\//);
  });
});
