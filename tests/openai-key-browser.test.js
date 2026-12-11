import { beforeEach, describe, expect, it } from "vitest";

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
const keys = await import("../src/openai-key.js");
const KEY = "sk-test-0123456789abcdefghij";

function fakeWindow() {
  const calls = [];
  const win = {
    location: { origin: "https://fitbuddy.example" },
    fetch: async (input, init) => {
      calls.push({ input, init });
      return new Response("{}");
    },
  };
  keys._resetInstall();
  keys.installKeyHeader(win);
  return { win, calls };
}
const sent = (c) => (c.input instanceof Request && !c.init ? c.input.headers.get(keys.HEADER) : new Headers(c.init?.headers).get(keys.HEADER));

beforeEach(() => mem.clear());

describe("browser openai-key storage", () => {
  it("sets, gets and clears the key", () => {
    expect(keys.getKey()).toBe("");
    expect(keys.hasKey()).toBe(false);
    keys.setKey(`  ${KEY} `);
    expect(keys.getKey()).toBe(KEY);
    expect(mem.get("fitbuddy.openaiKey")).toBe(KEY);
    expect(keys.hasKey()).toBe(true);
    keys.clearKey();
    expect(keys.getKey()).toBe("");
  });

  it("checks the key shape", () => {
    expect(keys.looksLikeKey(KEY)).toBe(true);
    expect(keys.looksLikeKey("sk-short")).toBe(false);
    expect(keys.looksLikeKey("pk-0123456789abcdefghijkl")).toBe(false);
    expect(keys.looksLikeKey("sk-0123456789 abcdefghij")).toBe(false);
    expect(keys.looksLikeKey("sk-" + "a".repeat(400))).toBe(false);
    expect(keys.looksLikeKey(undefined)).toBe(false);
  });
});

describe("installKeyHeader", () => {
  it("adds the key to same-origin /api/ calls (string, URL, Request)", async () => {
    keys.setKey(KEY);
    const { win, calls } = fakeWindow();
    await win.fetch("/api/ai/meal", { method: "POST", headers: { "Content-Type": "application/json" } });
    await win.fetch(new URL("https://fitbuddy.example/api/session"));
    await win.fetch(new Request("https://fitbuddy.example/api/voice/say", { method: "POST", body: "x" }));
    expect(calls.map(sent)).toEqual([KEY, KEY, KEY]);
    expect(new Headers(calls[0].init.headers).get("Content-Type")).toBe("application/json");
  });

  it("never sends the key cross-origin or outside /api/", async () => {
    keys.setKey(KEY);
    const { win, calls } = fakeWindow();
    await win.fetch("https://api.openai.com/api/v1/models");
    await win.fetch("https://evil.example/api/ai/meal");
    await win.fetch("/stitch/logo.png");
    await win.fetch("/apiary");
    expect(calls.map(sent)).toEqual([null, null, null, null]);
  });

  it("sends nothing when no key is set, and wraps only once", async () => {
    const { win, calls } = fakeWindow();
    const wrapped = win.fetch;
    keys.installKeyHeader(win);
    expect(win.fetch).toBe(wrapped);
    await win.fetch("/api/health");
    expect(sent(calls[0])).toBe(null);
  });
});
