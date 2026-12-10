import { describe, it, expect } from "vitest";
import { haversine, buildQuery, parseElements, fmtDist, buddyLine, filterPlaces } from "../src/map/places.js";

const o = { lat: 9.9312, lng: 76.2673 };
describe("places", () => {
  it("haversine ~111km per degree lat", () => {
    expect(Math.round(haversine({ lat: 0, lng: 0 }, { lat: 1, lng: 0 }) / 1000)).toBe(111);
  });
  it("query has all tags and out center", () => {
    const q = buildQuery(9.9, 76.2);
    for (const t of ["fitness_centre", "gym", "park", "pitch", "sports_centre"]) expect(q).toContain(t);
    expect(q).toContain("out center 60;");
  });
  it("parses, names, sorts, dedupes", () => {
    const json = { elements: [
      { type: "way", id: 1, center: { lat: 9.94, lon: 76.27 }, tags: { leisure: "park" } },
      { type: "node", id: 2, lat: 9.932, lon: 76.268, tags: { leisure: "pitch", sport: "cricket", name: "Nets" } },
      { type: "node", id: 2, lat: 9.932, lon: 76.268, tags: { leisure: "pitch" } },
      { type: "node", id: 3, lat: 9.93, lon: 76.26, tags: { shop: "x" } },
    ] };
    const r = parseElements(json, o);
    expect(r.map((p) => p.name)).toEqual(["Nets", "Unnamed park"]);
    expect(filterPlaces(r, "parks")).toHaveLength(1);
    expect(buddyLine(r)).toMatch(/turf/);
  });
  it("formats distance", () => {
    expect(fmtDist(654)).toBe("650 m");
    expect(fmtDist(1432)).toBe("1.4 km");
  });
});
