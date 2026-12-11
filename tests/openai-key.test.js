import { afterEach, describe, expect, it, vi } from "vitest";
import { BAD_KEY, KEY_HEADER, NO_KEY, looksLikeKey, openaiKey, redact, requireKey } from "../server/openai-key.js";

const USER_KEY = "sk-proj-user1234567890abcdefXYZ";
const req = (headers = {}) => ({ headers: { host: "fit.example", ...headers } });
const res = () => {
  const r = { statusCode: 200, body: undefined };
  r.status = (c) => ((r.statusCode = c), r);
  r.json = (b) => ((r.body = b), r);
  return r;
};

afterEach(() => vi.unstubAllEnvs());

describe("looksLikeKey", () => {
  it("accepts sk- keys of sane length without whitespace", () => {
    expect(looksLikeKey(USER_KEY)).toBe(true);
    expect(looksLikeKey("sk-short")).toBe(false);
    expect(looksLikeKey("pk-" + "a".repeat(30))).toBe(false);
    expect(looksLikeKey("sk-" + "a".repeat(400))).toBe(false);
    expect(looksLikeKey("sk-abc def ghi jkl mno pqr")).toBe(false);
    expect(looksLikeKey("sk-abcdefghijklmnopqrs\n")).toBe(false);
    expect(looksLikeKey(undefined)).toBe(false);
    expect(looksLikeKey(["sk-" + "a".repeat(30)])).toBe(false);
  });
});

describe("openaiKey", () => {
  it("prefers the user's header key over the server key", () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-server-key-0000000000000");
    expect(openaiKey(req({ [KEY_HEADER]: USER_KEY }))).toBe(USER_KEY);
  });
  it("falls back to the server key, else null", () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-server-key-0000000000000");
    expect(openaiKey(req())).toBe("sk-server-key-0000000000000");
    expect(openaiKey(req({ [KEY_HEADER]: "garbage" }))).toBe("sk-server-key-0000000000000");
    vi.stubEnv("OPENAI_API_KEY", "");
    expect(openaiKey(req())).toBeNull();
  });
  it("ignores the header on cross-origin requests", () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    expect(openaiKey(req({ [KEY_HEADER]: USER_KEY, origin: "https://evil.example" }))).toBeNull();
    expect(openaiKey(req({ [KEY_HEADER]: USER_KEY, origin: "https://fit.example" }))).toBe(USER_KEY);
  });
  it("never swaps a cross-origin key for the server key", () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-server-key-0000000000000");
    expect(openaiKey(req({ [KEY_HEADER]: USER_KEY, origin: "https://evil.example" }))).toBeNull();
  });
});

describe("requireKey", () => {
  it("answers 401 no_key without a key", () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    const r = res();
    const next = vi.fn();
    requireKey(req(), r, next);
    expect(next).not.toHaveBeenCalled();
    expect(r.statusCode).toBe(401);
    expect(r.body).toEqual({ error: "Add your OpenAI API key in Settings to use this.", code: "no_key" });
    expect(r.body).toBe(NO_KEY);
  });
  it("passes the key on req.openaiKey", () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    const rq = req({ [KEY_HEADER]: USER_KEY });
    const next = vi.fn();
    requireKey(rq, res(), next);
    expect(next).toHaveBeenCalled();
    expect(rq.openaiKey).toBe(USER_KEY);
  });
});

describe("redact", () => {
  it("hides key-shaped text in log lines", () => {
    expect(redact("Incorrect API key provided: sk-proj-abc***xyz. See docs")).toBe("Incorrect API key provided: sk-[hidden]. See docs");
    expect(BAD_KEY.code).toBe("bad_key");
  });
});
