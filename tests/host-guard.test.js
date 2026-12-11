import { describe, expect, it } from "vitest";
import { allowedHost } from "../server.js";

const opts = { lan: ["192.168.1.20"], publicUrl: "https://fitbuddy.example.com" };

describe("laptop host guard (DNS rebinding)", () => {
  it("allows names the laptop really answers to, any port", () => {
    for (const h of ["localhost:3000", "localhost", "127.0.0.1:3443", "[::1]:3000", "192.168.1.20:3443", "fitbuddy.example.com"]) {
      expect(allowedHost(h, {}, opts)).toBe(true);
    }
  });
  it("allows quick tunnels only when the request came through Cloudflare", () => {
    expect(allowedHost("abc-def.trycloudflare.com", { "cf-connecting-ip": "1.2.3.4" }, opts)).toBe(true);
    expect(allowedHost("abc-def.trycloudflare.com", {}, opts)).toBe(false);
  });
  it("blocks other hostnames and a missing Host", () => {
    for (const h of ["evil.example:3000", "rebind.attacker.net", "localhost.evil.com", "", undefined]) expect(allowedHost(h, {}, opts)).toBe(false);
  });
});
