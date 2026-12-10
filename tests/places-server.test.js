import { describe, it, expect } from "vitest";
import { lookup, queryOverpass } from "../server/places.js";

const kochi = { lat: 9.9312, lng: 76.2673 };
describe("server places", () => {
  it("offline mode serves the bundled Kochi list near Kochi", async () => {
    const r = await lookup(kochi.lat, kochi.lng, 3000, { offline: true });
    expect(r.source).toBe("fallback");
    expect(r.places.length).toBeGreaterThan(0);
    expect(r.places.every((p) => p.dist <= 3000)).toBe(true);
  });
  it("offline mode far from Kochi gives none", async () => {
    const r = await lookup(28.6, 77.2, 3000, { offline: true });
    expect(r.source).toBe("none");
  });
  it("skips mirrors that answer 200 with an error body", async () => {
    let n = 0;
    const fetchImpl = async () => {
      n++;
      const good = n === 3;
      return { ok: true, json: async () => (good ? { elements: [{ type: "node", id: 1 }] } : { error: "banned" }) };
    };
    const els = await queryOverpass(kochi.lat, kochi.lng, { fetchImpl });
    expect(els).toHaveLength(1);
  });
});
