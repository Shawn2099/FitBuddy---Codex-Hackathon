import { afterEach, describe, expect, it, vi } from "vitest";

// On Cloudflare (navigator.userAgent "Cloudflare-Workers") the server's own key is never used.
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("openaiKey on Workers", () => {
  it("ignores OPENAI_API_KEY and uses only the user's key", async () => {
    vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" });
    vi.stubEnv("OPENAI_API_KEY", "sk-server-key-0000000000000");
    vi.resetModules();
    const { openaiKey, serverKey, KEY_HEADER } = await import("../server/openai-key.js");
    const req = (h = {}) => ({ headers: { host: "fit.example", ...h } });
    expect(serverKey()).toBeNull();
    expect(openaiKey(req())).toBeNull();
    expect(openaiKey(req({ [KEY_HEADER]: "sk-proj-user1234567890abcdefXYZ" }))).toBe("sk-proj-user1234567890abcdefXYZ");
  });
});
