import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { customVoice, liveVoice, voiceOptions, defaultVoice } from "../server/voice.js";

describe("buddy voice allow-list", () => {
  it("reads a custom voice id only from a valid file", () => {
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "voice-")), "voice.json");
    expect(customVoice(f)).toBeNull();
    fs.writeFileSync(f, JSON.stringify({ id: "voice_abc" }));
    expect(customVoice(f).id).toBe("voice_abc");
  });
  it("never passes unknown names through", () => {
    expect(voiceOptions()).toContain("meridian");
    expect(liveVoice("../../etc")).toEqual(liveVoice(undefined));
    expect(["kochi", "meridian"]).toContain(defaultVoice());
    expect(liveVoice("stone")).toBe("stone");
  });
});
