import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createPartnerStore, publicStatus, validateNudge } from "../server/partner.js";
import { dayKey } from "../src/state/progress.js";

let file;
beforeEach(() => {
  file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "fb-partner-")), "partners.json");
});

describe("validateNudge", () => {
  it("accepts kinds, defaults text, clamps and strips markup", () => {
    expect(validateNudge({ from: "Arjun", kind: "nudge" }).entry).toMatchObject({ from: "Arjun", kind: "nudge", text: "Time to move!" });
    expect(validateNudge({ kind: "cheer" }).entry.from).toBe("A friend");
    const e = validateNudge({ from: "<b>X</b>".repeat(10), kind: "message", text: `<script>${"a".repeat(200)}` }).entry;
    expect(e.text.length).toBeLessThanOrEqual(80);
    expect(e.text + e.from).not.toMatch(/[<>]/);
    expect(e.from.length).toBeLessThanOrEqual(24);
  });
  it("rejects unknown kinds and empty messages", () => {
    expect(validateNudge({ kind: "hack" }).ok).toBe(false);
    expect(validateNudge({ kind: "message", text: "  " }).ok).toBe(false);
  });
});

describe("partner store", () => {
  it("creates a 128-bit token once, persists and revokes it", () => {
    const s = createPartnerStore(file);
    const t = s.create();
    expect(t).toMatch(/^[0-9a-f]{32}$/);
    expect(s.create()).toBe(t);
    expect(createPartnerStore(file).isActive(t)).toBe(true);
    expect(s.isActive("0".repeat(32))).toBe(false);
    s.revoke();
    expect(s.isActive(t)).toBe(false);
    expect(createPartnerStore(file).token()).toBe(null);
  });
  it("rate limits to 10 per hour and acks into recent", () => {
    const s = createPartnerStore(file);
    s.create();
    const now = 1_000_000;
    for (let i = 0; i < 10; i++) expect(s.add(validateNudge({ from: "A", kind: "nudge" }, now).entry, now + i)).toBeTruthy();
    expect(s.add(validateNudge({ from: "A", kind: "nudge" }, now).entry, now + 20)).toBe(null);
    expect(s.add(validateNudge({ from: "A", kind: "nudge" }, now).entry, now + 3600_001 + 9)).toBeTruthy();
    const st = s.state();
    expect(st.partnerName).toBe("A");
    s.ack([st.inbox[0].id]);
    expect(s.state().recent).toHaveLength(1);
    expect(s.state().inbox).toHaveLength(st.inbox.length - 1);
  });
  it("keeps the hourly limit in the stored invite, so a fresh store (another isolate) still enforces it", () => {
    createPartnerStore(file).create();
    const now = 5_000_000;
    for (let i = 0; i < 10; i++) expect(createPartnerStore(file).add(validateNudge({ kind: "cheer" }, now).entry, now + i)).toBeTruthy();
    expect(createPartnerStore(file).add(validateNudge({ kind: "cheer" }, now).entry, now + 50)).toBe(null);
    const stored = JSON.parse(fs.readFileSync(file, "utf8")).invite.hits;
    expect(stored).toHaveLength(10);
    expect(createPartnerStore(file).state()).not.toHaveProperty("hits");
  });
});

describe("publicStatus", () => {
  const snap = { name: "Asha", streak: 4, day: dayKey(), today: { water: 3, workouts: 1, reps: 20, chai: 2 }, promises: [{ text: "Squats", due: "x", madeAt: new Date().toISOString(), status: "open", id: "secret" }], updatedAt: 5 };
  it("exposes only the shared fields", () => {
    const s = publicStatus(snap);
    expect(s).toMatchObject({ name: "Asha", streak: 4, water: 3, workouts: 1, reps: 20 });
    expect(s.promises[0]).toEqual({ text: "Squats", due: "x", status: "open" });
    expect(JSON.stringify(s)).not.toMatch(/chai|secret/);
  });
  it("zeroes a stale day and handles no snapshot", () => {
    expect(publicStatus({ ...snap, day: "2000-01-01" }).water).toBe(0);
    expect(publicStatus(null).synced).toBe(false);
  });
});
