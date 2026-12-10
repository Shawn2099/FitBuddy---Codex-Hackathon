import { describe, expect, it } from "vitest";
import { classifyMediaError, detectPlatform, permissionCopy } from "../src/ui/permission.js";

describe("classifyMediaError", () => {
  it("maps getUserMedia errors", () => {
    expect(classifyMediaError({ name: "NotAllowedError" }, true)).toBe("blocked");
    expect(classifyMediaError({ name: "NotFoundError" }, true)).toBe("missing");
    expect(classifyMediaError({ name: "NotReadableError" }, true)).toBe("busy");
    expect(classifyMediaError({ name: "Weird" }, true)).toBe("unknown");
  });
  it("insecure context wins; CameraError kinds pass through", () => {
    expect(classifyMediaError({ name: "NotAllowedError" }, false)).toBe("insecure");
    expect(classifyMediaError({ kind: "busy" }, true)).toBe("busy");
  });
});

describe("detectPlatform", () => {
  it("detects android, ios and desktop", () => {
    expect(detectPlatform("Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120", 5)).toBe("android");
    expect(detectPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari", 5)).toBe("ios");
    expect(detectPlatform("Mozilla/5.0 (X11; Linux x86_64) Chrome/120", 0)).toBe("desktop");
  });
});

describe("permissionCopy", () => {
  it("gives 3 steps per platform and mentions the right device", () => {
    for (const p of ["android", "ios", "desktop"]) {
      const c = permissionCopy("blocked", "camera", p);
      expect(c.steps).toHaveLength(3);
      expect(c.title).toMatch(/Camera/);
    }
    expect(permissionCopy("blocked", "microphone", "ios").steps[2]).toMatch(/Microphone/);
    expect(permissionCopy("insecure", "camera", "android").steps).toHaveLength(3);
  });
});
